import {
  extractTikTokVideoId,
  parseTikTokUtcTimestamp,
  type TikTokCommentRecord,
  type TikTokDataset,
  type TikTokDroppedPiiCategory,
  type TikTokLikeRecord,
  type TikTokSchemaVariant,
  type TikTokSearchRecord,
  type TikTokShareRecord,
  type TikTokWatchRecord,
} from "./tiktok-analysis.ts"
import { ZipReaderError, inspectZipArchive, readZipEntryUtf8, type ZipSource } from "./zip-reader.ts"

export const TIKTOK_ZIP_LIMITS = {
  archiveBytes: 2 * 1024 * 1024 * 1024,
  fileCount: 10_000,
  entryBytes: 300 * 1024 * 1024,
  totalExtractedBytes: 1024 * 1024 * 1024,
} as const

export type TikTokImportErrorCode =
  | "txt_export_not_supported"
  | "wrong_platform"
  | "malformed_json"
  | "empty_history"
  | "unsupported_format"
  | "memory_exhaustion"
  | "browser_failure"

export type TikTokImportErrorReason =
  | "txt_file_detected"
  | "youtube_export"
  | "spotify_export"
  | "invalid_json"
  | "no_json_in_zip"
  | "empty_watch_history"
  | "empty_file"
  | "invalid_zip"
  | "out_of_memory"
  | "read_failed"

export interface TikTokImportErrorDiagnostics {
  schemaHint?: string
  hasOtherActivity?: boolean
}

export type TikTokImportProgressStage =
  | "reading_files"
  | "extracting_zip"
  | "parsing_json"
  | "merging_records"
  | "analyzing"

export interface TikTokImportProgressEvent {
  progress: number
  stage: TikTokImportProgressStage
  fileName?: string
}

export interface TikTokFileEntryInput {
  name: string
  path?: string
  size: number
  file: Blob
}

export interface TikTokFileBatchInput {
  files: TikTokFileEntryInput[]
}

export class TikTokImportError extends Error {
  readonly code: TikTokImportErrorCode
  readonly reason: TikTokImportErrorReason
  readonly diagnostics?: TikTokImportErrorDiagnostics

  constructor(
    code: TikTokImportErrorCode,
    reason: TikTokImportErrorReason,
    message: string,
    diagnostics?: TikTokImportErrorDiagnostics,
  ) {
    super(message)
    this.name = "TikTokImportError"
    this.code = code
    this.reason = reason
    this.diagnostics = diagnostics
  }
}

type JsonObj = Record<string, unknown>

function isRecord(value: unknown): value is JsonObj {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value)
}

function getNested(root: JsonObj, path: readonly string[]): unknown {
  let cursor: unknown = root
  for (const key of path) {
    if (!isRecord(cursor)) return undefined
    if (key in cursor) {
      cursor = cursor[key]
      continue
    }
    const lower = key.toLowerCase()
    const matchedKey = Object.keys(cursor).find((k) => k.toLowerCase() === lower)
    if (!matchedKey) return undefined
    cursor = cursor[matchedKey]
  }
  return cursor
}

function getFirstArray(root: JsonObj, candidatePaths: ReadonlyArray<readonly string[]>): unknown[] {
  for (const path of candidatePaths) {
    const value = getNested(root, path)
    if (Array.isArray(value) && value.length > 0) return value
  }
  return []
}

function pickString(obj: JsonObj, keys: readonly string[]): string {
  for (const key of keys) {
    const val = obj[key]
    if (typeof val === "string" && val.trim()) return val.trim()
  }
  const lowerKeys = new Set(keys.map((k) => k.toLowerCase()))
  for (const [k, v] of Object.entries(obj)) {
    if (lowerKeys.has(k.toLowerCase()) && typeof v === "string" && v.trim()) {
      return v.trim()
    }
  }
  return ""
}

const NON_WATCH_FALLBACK_KEY_RE =
  /(?:direct\s*message|chat|tako|profile|login|status|ads?|like|favorite|share|post|comment|search|follow|block|contact|sound|effect|live|shop|order|payment|income|wallet)/i

function isLikelyWatchRecordArray(value: unknown): value is unknown[] {
  if (!Array.isArray(value) || value.length === 0) return false
  const sample = value.slice(0, 5)
  let valid = 0
  for (const item of sample) {
    if (!isRecord(item)) continue
    const ts = parseTikTokUtcTimestamp(pickString(item, ["Date", "date", "DateTime", "time"]))
    const link = pickString(item, ["Link", "link", "VideoLink", "url"])
    if (ts !== null && extractTikTokVideoId(link) !== null) {
      valid += 1
    }
  }
  return valid > 0
}

function findFallbackWatchArray(root: JsonObj): unknown[] {
  let best: unknown[] = []
  const walk = (node: JsonObj, depth: number) => {
    if (depth > 3) return
    for (const [key, value] of Object.entries(node)) {
      if (NON_WATCH_FALLBACK_KEY_RE.test(key)) continue
      if (Array.isArray(value)) {
        if (value.length > best.length && isLikelyWatchRecordArray(value)) {
          best = value
        }
      } else if (isRecord(value)) {
        walk(value, depth + 1)
      }
    }
  }
  walk(root, 0)
  return best
}

const LARGE_JSON_STRIP_THRESHOLD_CHARS = 8_000_000
const SKIP_LARGE_JSON_KEYS = new Set([
  "direct message",
  "direct messages",
  "tako chat history",
  "ads and data",
  "app settings",
  "tiktok shop",
  "income+ wallet",
  "login history",
  "status",
  "profile info",
  "profile information",
])

function skipJsonString(text: string, startQuoteIdx: number): number {
  let i = startQuoteIdx + 1
  const len = text.length
  while (i < len) {
    const ch = text.charCodeAt(i)
    if (ch === 92) {
      i += 2
      continue
    }
    if (ch === 34) return i + 1
    i += 1
  }
  return len
}

function skipJsonValue(text: string, startIdx: number): number {
  const len = text.length
  let i = startIdx
  while (i < len && text.charCodeAt(i) <= 32) i += 1
  if (i >= len) return len
  const ch = text.charCodeAt(i)
  if (ch === 34) return skipJsonString(text, i)
  if (ch === 123 || ch === 91) {
    let depth = 0
    while (i < len) {
      const c = text.charCodeAt(i)
      if (c === 34) {
        i = skipJsonString(text, i)
        continue
      }
      if (c === 123 || c === 91) depth += 1
      else if (c === 125 || c === 93) {
        depth -= 1
        if (depth === 0) return i + 1
      }
      i += 1
    }
    return len
  }
  while (i < len) {
    const c = text.charCodeAt(i)
    if (c === 44 || c === 125 || c === 93 || c <= 32) break
    i += 1
  }
  return i
}

/**
 * Strips heavy non-allowlisted PII sections (Direct Messages, Tako Chat, Ads,
 * Login History, Device Status, Profile Info) from large TikTok JSON strings
 * before `JSON.parse()` so mobile browsers avoid OOM spikes on 50MB–150MB exports.
 */
export function stripHeavyPiiFromTikTokJsonText(text: string): string {
  const len = text.length
  let i = 0
  while (i < len && text.charCodeAt(i) <= 32) i += 1
  if (i >= len || text.charCodeAt(i) !== 123) return text

  const chunks: string[] = []
  let copyFrom = 0
  let depth = 0
  let expectKey = false

  while (i < len) {
    const c = text.charCodeAt(i)
    if (c <= 32) {
      i += 1
      continue
    }
    if (c === 123) {
      depth += 1
      expectKey = depth <= 2
      i += 1
      continue
    }
    if (c === 125) {
      depth -= 1
      expectKey = false
      i += 1
      continue
    }
    if (c === 44) {
      expectKey = depth <= 2
      i += 1
      continue
    }
    if (c === 34 && expectKey && depth <= 2) {
      const keyEnd = skipJsonString(text, i)
      const rawKey = text.slice(i + 1, keyEnd - 1).toLowerCase()
      let colon = keyEnd
      while (colon < len && text.charCodeAt(colon) <= 32) colon += 1
      if (colon < len && text.charCodeAt(colon) === 58) {
        expectKey = false
        if (SKIP_LARGE_JSON_KEYS.has(rawKey)) {
          const valStart = colon + 1
          const valEnd = skipJsonValue(text, valStart)
          chunks.push(text.slice(copyFrom, valStart), "null")
          copyFrom = valEnd
          i = valEnd
          continue
        }
        i = colon + 1
        continue
      }
      i = keyEnd
      continue
    }
    if (c === 34) {
      i = skipJsonString(text, i)
      continue
    }
    if (c === 91) {
      i = skipJsonValue(text, i)
      continue
    }
    i += 1
  }

  if (copyFrom === 0) return text
  chunks.push(text.slice(copyFrom))
  return chunks.join("")
}

function parseTikTokJsonText(text: string): unknown {
  const prepared =
    text.length > LARGE_JSON_STRIP_THRESHOLD_CHARS ? stripHeavyPiiFromTikTokJsonText(text) : text
  return JSON.parse(prepared)
}

function countObjectOrArray(value: unknown): number {
  if (Array.isArray(value)) return value.length
  if (isRecord(value)) return Object.keys(value).length
  return 0
}

function detectWrongPlatformJson(data: unknown): "youtube" | "spotify" | null {
  if (!Array.isArray(data) || data.length === 0) return null
  const sample = data.slice(0, 5)
  for (const item of sample) {
    if (!isRecord(item)) continue
    if (typeof item.titleUrl === "string" && /(?:youtube\.com|youtu\.be)/i.test(item.titleUrl)) {
      return "youtube"
    }
    if (typeof item.header === "string" && /youtube/i.test(item.header)) {
      return "youtube"
    }
    if (
      typeof item.ms_played === "number" ||
      typeof item.msPlayed === "number" ||
      typeof item.spotify_track_uri === "string"
    ) {
      return "spotify"
    }
  }
  return null
}

type TikTokTxtEntryKind =
  | "watch"
  | "likes"
  | "searches"
  | "comments"
  | "shares"
  | "posts"
  | "hashtags"
  | "following"
  | "combined"
  | "pii_profile"
  | "pii_login"
  | "pii_status"
  | "pii_dm"
  | "pii_tako"
  | "pii_ads"

function normalizeTxtPath(name: string): string {
  return name.replace(/\\/g, "/").replace(/^\/+/, "").toLowerCase()
}

function classifyTikTokTxtPath(name: string): TikTokTxtEntryKind | null {
  const norm = normalizeTxtPath(name)
  if (!norm.endsWith(".txt") || norm.startsWith("__macosx/")) return null
  const base = norm.split("/").pop() ?? norm

  // Strictly skip sensitive PII files without ever reading their contents
  if (norm.includes("direct message") || base === "chat history.txt" || base === "direct messages.txt") {
    return "pii_dm"
  }
  if (base.includes("tako") || norm.includes("tako chat")) {
    return "pii_tako"
  }
  if (base === "profile info.txt" || base === "profile information.txt") {
    return "pii_profile"
  }
  if (base === "login history.txt") {
    return "pii_login"
  }
  if (base === "status list.txt" || base === "status.txt") {
    return "pii_status"
  }
  if (norm.includes("ads and data/") || base.includes("off-tiktok") || base.includes("ad interests")) {
    return "pii_ads"
  }

  // Allowlisted activity files
  if (base === "user_data_tiktok.txt" || base === "user_data.txt") return "combined"
  if (/^(?:watch[\s_-]*history|video[\s_-]*browsing[\s_-]*history|browsing[\s_-]*history)\.txt$/.test(base)) {
    return "watch"
  }
  if (/^(?:like[\s_-]*list|liked[\s_-]*videos)\.txt$/.test(base)) return "likes"
  if (/^(?:search[\s_-]*history|searches)\.txt$/.test(base)) return "searches"
  if (/^comments?\.txt$/.test(base)) return "comments"
  if (/^share[\s_-]*history\.txt$/.test(base)) return "shares"
  if (/^(?:posts?|videos?)\.txt$/.test(base) && (norm.includes("post/") || norm.includes("video/") || norm === base)) {
    return "posts"
  }
  if (/^hashtags?\.txt$/.test(base)) return "hashtags"
  if (/^following(?:\s*list)?\.txt$/.test(base)) return "following"
  return null
}

function looksLikeTikTokTxtPath(name: string): boolean {
  if (classifyTikTokTxtPath(name) !== null) return true
  const lower = name.toLowerCase()
  return (
    lower.endsWith(".txt") &&
    (lower.includes("tiktok") ||
      lower.includes("browsing") ||
      lower.includes("watch") ||
      lower.includes("activity") ||
      lower.includes("user_data") ||
      lower.includes("like list"))
  )
}

const TXT_TIMESTAMP_VALUE_RE =
  /^\d{4}-\d{2}-\d{2}[T\s]\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:\s*(?:UTC|GMT|Z|[+-]\d{2}:?\d{2}))?$/i
const TXT_URL_VALUE_RE = /^https?:\/\/\S+$/i
const TXT_TIKTOK_URL_RE = /^https?:\/\/(?:[\w-]+\.)?(?:tiktokv?\.com|vm\.tiktok\.com|vt\.tiktok\.com)\//i
const TXT_KV_LINE_RE = /^([^:\n]{1,48}):\s*(.*)$/
const TXT_SEARCH_KEY_RE = /^(?:search\s*term|term|query|keyword|suche|recherche|b[uú]squeda|検索)/i
const TXT_COMMENT_KEY_RE = /^(?:comment|text|kommentar|commentaire|comentario|コメント)/i
const TXT_HASHTAG_KEY_RE = /^(?:hashtag\s*name|hashtag|name)/i

type TxtSectionKind = "watch" | "likes" | "searches" | "comments" | "shares" | "posts" | "hashtags" | "following" | "ignore"

function detectCombinedTxtSectionHeading(line: string): TxtSectionKind | null {
  const cleaned = line
    .trim()
    .replace(/^[-=#*\s]+|[-=#*:\s]+$/g, "")
    .toLowerCase()
  if (!cleaned || cleaned.length > 64) return null

  if (cleaned === "watch history" || cleaned === "video browsing history" || cleaned === "browsing history") {
    return "watch"
  }
  if (cleaned === "like list" || cleaned === "liked videos") return "likes"
  if (cleaned === "search history" || cleaned === "searches") return "searches"
  if (cleaned === "comments" || cleaned === "comment") return "comments"
  if (cleaned === "share history") return "shares"
  if (cleaned === "posts" || cleaned === "post" || cleaned === "videos") return "posts"
  if (cleaned === "hashtag" || cleaned === "hashtags") return "hashtags"
  if (cleaned === "following" || cleaned === "following list") return "following"
  if (
    cleaned.includes("direct message") ||
    cleaned.includes("chat history") ||
    cleaned.includes("profile info") ||
    cleaned.includes("login history") ||
    cleaned.includes("status list") ||
    cleaned.includes("tako") ||
    cleaned.includes("ads and data") ||
    cleaned.includes("favorite") ||
    cleaned.includes("follower") ||
    cleaned.includes("block list")
  ) {
    return "ignore"
  }
  return null
}

function createEmptyParsedTikTokExport(
  schemaVariant: "2026-modernized" | "legacy-activity" | "txt-export",
): ParsedSingleTikTokJson {
  return {
    watchHistory: [],
    searches: [],
    likes: [],
    comments: [],
    shares: [],
    postTimestamps: [],
    hashtags: [],
    followingCount: 0,
    liveWatchCount: 0,
    schemaVariant,
    droppedPii: new Map(),
  }
}

interface TxtBlockRecord {
  timestamp: number | null
  link: string
  searchTerm: string
  commentText: string
  hashtagName: string
  fallbackText: string
  hasAnyField: boolean
}

function createEmptyTxtBlock(): TxtBlockRecord {
  return {
    timestamp: null,
    link: "",
    searchTerm: "",
    commentText: "",
    hashtagName: "",
    fallbackText: "",
    hasAnyField: false,
  }
}

function commitTxtBlock(
  target: ParsedSingleTikTokJson,
  section: Exclude<TxtSectionKind, "ignore">,
  block: TxtBlockRecord,
  requireTikTokUrl: boolean,
): void {
  if (!block.hasAnyField) return

  if (section === "watch") {
    if (block.timestamp === null || !block.link) return
    if (requireTikTokUrl && !TXT_TIKTOK_URL_RE.test(block.link) && !extractTikTokVideoId(block.link)) return
    target.watchHistory.push({
      timestamp: block.timestamp,
      videoId: extractTikTokVideoId(block.link),
      link: block.link,
    })
    return
  }

  if (section === "likes") {
    if (block.timestamp === null || !block.link) return
    target.likes.push({
      timestamp: block.timestamp,
      videoId: extractTikTokVideoId(block.link),
      link: block.link,
    })
    return
  }

  if (section === "shares") {
    if (block.timestamp === null) return
    target.shares.push({
      timestamp: block.timestamp,
      link: block.link || undefined,
    })
    return
  }

  if (section === "searches") {
    const term = block.searchTerm || block.fallbackText
    if (block.timestamp !== null && term) {
      target.searches.push({ timestamp: block.timestamp, term })
    }
    return
  }

  if (section === "comments") {
    const text = block.commentText || block.fallbackText
    if (block.timestamp !== null && text) {
      target.comments.push({ timestamp: block.timestamp, text })
    }
    return
  }

  if (section === "posts") {
    if (block.timestamp !== null) {
      target.postTimestamps.push(block.timestamp)
    }
    if (block.link) {
      addDropped(target.droppedPii, "post_signed_urls", "Signed Post CDN URLs", 1)
    }
    return
  }

  if (section === "hashtags") {
    const tag = block.hashtagName || block.fallbackText
    if (tag) {
      target.hashtags.push(tag.startsWith("#") ? tag : `#${tag}`)
    }
    return
  }

  if (section === "following") {
    if (block.timestamp !== null || block.fallbackText) {
      target.followingCount += 1
    }
  }
}

/**
 * Parses a TikTok plain-text export section (e.g. `Watch History.txt`, `Video Browsing History.txt`,
 * `Like List.txt`, `Search History.txt`, `Comments.txt`, or combined `user_data_tiktok.txt`)
 * 100% locally in the browser while honoring the same strict PII allowlist as JSON exports.
 */
export function parseTikTokTxtContent(
  text: string,
  kind: Exclude<TikTokTxtEntryKind, "pii_profile" | "pii_login" | "pii_status" | "pii_dm" | "pii_tako" | "pii_ads"> | "auto",
  target: ParsedSingleTikTokJson = createEmptyParsedTikTokExport("txt-export"),
): ParsedSingleTikTokJson {
  const lines = text.replace(/\r\n?/g, "\n").split("\n")
  let activeSection: TxtSectionKind =
    kind === "combined" ? "ignore" : kind === "auto" ? "watch" : kind
  const requireTikTokUrl = kind === "auto"
  let block = createEmptyTxtBlock()

  const flush = () => {
    if (activeSection !== "ignore") {
      commitTxtBlock(target, activeSection, block, requireTikTokUrl)
    }
    block = createEmptyTxtBlock()
  }

  for (const rawLine of lines) {
    const trimmed = rawLine.trim()
    if (!trimmed) {
      flush()
      continue
    }

    if (kind === "combined" || kind === "auto") {
      const heading = detectCombinedTxtSectionHeading(trimmed)
      if (heading !== null) {
        flush()
        activeSection = heading
        continue
      }
    }

    if (activeSection === "ignore") continue

    const kv = TXT_KV_LINE_RE.exec(trimmed)
    if (!kv) continue

    const key = kv[1].trim()
    const value = kv[2].trim()
    if (!value) continue

    if (TXT_TIMESTAMP_VALUE_RE.test(value)) {
      const ts = parseTikTokUtcTimestamp(value)
      if (ts !== null) {
        if (block.timestamp !== null) {
          flush()
        }
        block.timestamp = ts
        block.hasAnyField = true
        continue
      }
    }

    if (TXT_URL_VALUE_RE.test(value)) {
      if (block.link) {
        flush()
      }
      block.link = value
      block.hasAnyField = true
      continue
    }

    if (TXT_SEARCH_KEY_RE.test(key)) {
      block.searchTerm = value
      block.hasAnyField = true
      continue
    }

    if (TXT_COMMENT_KEY_RE.test(key)) {
      block.commentText = value
      block.hasAnyField = true
      continue
    }

    if (TXT_HASHTAG_KEY_RE.test(key)) {
      block.hashtagName = value
      block.hasAnyField = true
      continue
    }

    if (!block.fallbackText) {
      block.fallbackText = value
      block.hasAnyField = true
    }
  }

  flush()
  return target
}

function recordSkippedPiiTxtEntry(
  target: ParsedSingleTikTokJson,
  kind: "pii_profile" | "pii_login" | "pii_status" | "pii_dm" | "pii_tako" | "pii_ads",
): void {
  if (kind === "pii_profile") {
    addDropped(target.droppedPii, "profile_info", "Profile Info (email, phone, DOB)", 1)
  } else if (kind === "pii_login") {
    addDropped(target.droppedPii, "login_history", "Login History & IP addresses", 1)
  } else if (kind === "pii_status") {
    addDropped(target.droppedPii, "device_status", "Device & Ad IDs (IDFA / GAID / UID)", 1)
  } else if (kind === "pii_dm") {
    addDropped(target.droppedPii, "direct_messages", "Direct Messages", 1)
  } else if (kind === "pii_tako") {
    addDropped(target.droppedPii, "tako_chat", "Tako AI Chat History", 1)
  } else if (kind === "pii_ads") {
    addDropped(target.droppedPii, "ads_activity", "Ads & Off-TikTok Activity", 1)
  }
}

export interface ParsedSingleTikTokJson {
  watchHistory: TikTokWatchRecord[]
  searches: TikTokSearchRecord[]
  likes: TikTokLikeRecord[]
  comments: TikTokCommentRecord[]
  shares: TikTokShareRecord[]
  postTimestamps: number[]
  hashtags: string[]
  followingCount: number
  liveWatchCount: number
  schemaVariant: "2026-modernized" | "legacy-activity" | "txt-export"
  droppedPii: Map<TikTokDroppedPiiCategory["id"], { label: string; count: number }>
}

function addDropped(
  map: Map<TikTokDroppedPiiCategory["id"], { label: string; count: number }>,
  id: TikTokDroppedPiiCategory["id"],
  label: string,
  count: number,
): void {
  if (count <= 0) return
  const existing = map.get(id)
  if (existing) existing.count += count
  else map.set(id, { label, count })
}

/**
 * Strictly allowlist-parses a single TikTok JSON export object.
 * Sensitive sections (Profile Info, Login IPs, Device Status IDs, Direct Messages,
 * Tako AI Chat History, Ads/Off-TikTok Activity, signed Post CDN URLs) are counted
 * for privacy transparency and immediately discarded.
 */
export function parseTikTokExportObject(raw: unknown): ParsedSingleTikTokJson {
  const wrong = detectWrongPlatformJson(raw)
  if (wrong === "youtube") {
    throw new TikTokImportError(
      "wrong_platform",
      "youtube_export",
      "This looks like a YouTube Takeout file rather than a TikTok export. Open the YouTube analyzer instead.",
    )
  }
  if (wrong === "spotify") {
    throw new TikTokImportError(
      "wrong_platform",
      "spotify_export",
      "This looks like a Spotify Streaming History file rather than a TikTok export. Open the Spotify analyzer instead.",
    )
  }

  if (!isRecord(raw)) {
    throw new TikTokImportError(
      "malformed_json",
      "invalid_json",
      "Expected a TikTok user_data_tiktok.json object.",
    )
  }

  const schemaVariant: "2026-modernized" | "legacy-activity" =
    "Your Activity" in raw || "Likes and Favorites" in raw || "Profile And Settings" in raw
      ? "2026-modernized"
      : "legacy-activity"

  // 1. Watch History (2026 + Legacy + regional variant paths)
  let rawWatches = getFirstArray(raw, [
    ["Your Activity", "Watch History", "VideoList"],
    ["Your Activity", "Video Browsing History", "VideoList"],
    ["Your Activity", "Watch History", "WatchHistoryList"],
    ["Your Activity", "Video Browsing History", "WatchHistoryList"],
    ["Activity", "Video Browsing History", "VideoList"],
    ["Activity", "Watch History", "VideoList"],
    ["Activity", "Watch History", "WatchHistoryList"],
    ["Video Browsing History", "VideoList"],
    ["Watch History", "VideoList"],
    ["Watch History", "WatchHistoryList"],
    ["VideoList"],
  ])

  if (rawWatches.length === 0) {
    rawWatches = findFallbackWatchArray(raw)
  }

  const watchHistory: TikTokWatchRecord[] = []
  for (const entry of rawWatches) {
    if (!isRecord(entry)) continue
    const ts = parseTikTokUtcTimestamp(pickString(entry, ["Date", "date", "DateTime", "time"]))
    if (ts === null) continue
    const link = pickString(entry, ["Link", "link", "VideoLink", "url"])
    watchHistory.push({
      timestamp: ts,
      videoId: extractTikTokVideoId(link),
      link,
    })
  }

  // 2. Searches
  const rawSearches = getFirstArray(raw, [
    ["Your Activity", "Searches", "SearchList"],
    ["Activity", "Search History", "SearchList"],
    ["Searches", "SearchList"],
    ["Search History", "SearchList"],
  ])

  const searches: TikTokSearchRecord[] = []
  for (const entry of rawSearches) {
    if (!isRecord(entry)) continue
    const ts = parseTikTokUtcTimestamp(pickString(entry, ["Date", "date"]))
    const term = pickString(entry, ["SearchTerm", "searchTerm", "Query", "query"])
    if (ts !== null && term) {
      searches.push({ timestamp: ts, term })
    }
  }

  // 3. Likes (lowercase date/link in 2026!)
  const rawLikes = getFirstArray(raw, [
    ["Likes and Favorites", "Like List", "ItemFavoriteList"],
    ["Activity", "Like List", "ItemFavoriteList"],
    ["Like List", "ItemFavoriteList"],
  ])

  const likes: TikTokLikeRecord[] = []
  for (const entry of rawLikes) {
    if (!isRecord(entry)) continue
    const ts = parseTikTokUtcTimestamp(pickString(entry, ["date", "Date"]))
    if (ts === null) continue
    const link = pickString(entry, ["link", "Link"])
    likes.push({
      timestamp: ts,
      videoId: extractTikTokVideoId(link),
      link,
    })
  }

  // 4. Comments
  const rawComments = getFirstArray(raw, [
    ["Comment", "Comments", "CommentsList"],
    ["Comments", "CommentsList"],
    ["Comment", "CommentsList"],
  ])

  const comments: TikTokCommentRecord[] = []
  for (const entry of rawComments) {
    if (!isRecord(entry)) continue
    const ts = parseTikTokUtcTimestamp(pickString(entry, ["date", "Date"]))
    const text = pickString(entry, ["comment", "Comment", "text"])
    if (ts !== null && text) {
      comments.push({ timestamp: ts, text })
    }
  }

  // 5. Shares
  const rawShares = getFirstArray(raw, [
    ["Your Activity", "Share History", "ShareHistoryList"],
    ["Activity", "Share History", "ShareHistoryList"],
    ["Share History", "ShareHistoryList"],
  ])

  const shares: TikTokShareRecord[] = []
  for (const entry of rawShares) {
    if (!isRecord(entry)) continue
    const ts = parseTikTokUtcTimestamp(pickString(entry, ["Date", "date"]))
    if (ts === null) continue
    const link = pickString(entry, ["Link", "link"])
    shares.push({ timestamp: ts, link: link || undefined })
  }

  // 6. Posts: keep ONLY timestamps for self-watch detection; DROP signed CDN URLs!
  const rawPosts = getFirstArray(raw, [
    ["Post", "Posts", "VideoList"],
    ["Video", "Videos", "VideoList"],
  ])
  const postTimestamps: number[] = []
  let droppedSignedPostUrls = 0
  for (const entry of rawPosts) {
    if (!isRecord(entry)) continue
    const ts = parseTikTokUtcTimestamp(pickString(entry, ["Date", "date"]))
    if (ts !== null) postTimestamps.push(ts)
    if (pickString(entry, ["Link", "link"])) droppedSignedPostUrls += 1
  }

  // 7. Hashtags
  const rawHashtags = getFirstArray(raw, [
    ["Your Activity", "Hashtag", "HashtagList"],
    ["Activity", "Hashtag", "HashtagList"],
  ])
  const hashtags: string[] = []
  for (const entry of rawHashtags) {
    if (!isRecord(entry)) continue
    const name = pickString(entry, ["HashtagName", "hashtagName", "Name"])
    if (name) hashtags.push(name.startsWith("#") ? name : `#${name}`)
  }

  // 8. Following count & Watch Live count (counts only, zero handles/IDs stored)
  const rawFollowing = getFirstArray(raw, [
    ["Profile And Settings", "Following", "Following"],
    ["Activity", "Following List", "Following"],
    ["Profile", "Following List", "Following"],
  ])
  const followingCount = rawFollowing.length

  const liveMap =
    getNested(raw, ["TikTok Live", "Watch Live History", "WatchLiveMap"]) ??
    getNested(raw, ["Tiktok Live", "Watch Live History", "WatchLiveMap"])
  const liveWatchCount = countObjectOrArray(liveMap)

  // 9. Track dropped PII sections (never copied into returned dataset!)
  const droppedPii = new Map<TikTokDroppedPiiCategory["id"], { label: string; count: number }>()
  const profileMap =
    getNested(raw, ["Profile And Settings", "Profile Info", "ProfileMap"]) ??
    getNested(raw, ["Profile", "Profile Information", "ProfileMap"])
  addDropped(droppedPii, "profile_info", "Profile Info (email, phone, DOB)", countObjectOrArray(profileMap))

  const loginList =
    getNested(raw, ["Your Activity", "Login History", "LoginHistoryList"]) ??
    getNested(raw, ["Activity", "Login History", "LoginHistoryList"])
  addDropped(droppedPii, "login_history", "Login History & IP addresses", countObjectOrArray(loginList))

  const statusList =
    getNested(raw, ["Your Activity", "Status", "Status List"]) ??
    getNested(raw, ["Activity", "Status", "Status List"])
  addDropped(droppedPii, "device_status", "Device & Ad IDs (IDFA / GAID / UID)", countObjectOrArray(statusList))

  const dmObj =
    getNested(raw, ["Direct Message", "Direct Messages", "ChatHistory"]) ??
    getNested(raw, ["Direct Messages", "Chat History", "ChatHistory"])
  addDropped(droppedPii, "direct_messages", "Direct Messages", countObjectOrArray(dmObj))

  const takoObj = getNested(raw, ["Tako Chat History"])
  addDropped(droppedPii, "tako_chat", "Tako AI Chat History", countObjectOrArray(takoObj))

  addDropped(droppedPii, "post_signed_urls", "Signed Post CDN URLs", droppedSignedPostUrls)

  const adsObj = getNested(raw, ["Ads and data"]) ?? getNested(raw, ["Ads and Data"])
  addDropped(droppedPii, "ads_activity", "Ads & Off-TikTok Activity", countObjectOrArray(adsObj))

  return {
    watchHistory,
    searches,
    likes,
    comments,
    shares,
    postTimestamps,
    hashtags,
    followingCount,
    liveWatchCount,
    schemaVariant,
    droppedPii,
  }
}

export function mergeParsedTikTokExports(
  exportsList: ParsedSingleTikTokJson[],
  meta: { sourceFiles: string[]; ignoredFiles: number },
): TikTokDataset {
  const watchSeen = new Set<string>()
  const watchHistory: TikTokWatchRecord[] = []
  let duplicateWatchesRemoved = 0

  const searchSeen = new Set<string>()
  const searches: TikTokSearchRecord[] = []

  const likeSeen = new Set<string>()
  const likes: TikTokLikeRecord[] = []

  const commentSeen = new Set<string>()
  const comments: TikTokCommentRecord[] = []

  const shareSeen = new Set<string>()
  const shares: TikTokShareRecord[] = []

  const postTimestampSet = new Set<number>()
  const hashtagSet = new Set<string>()
  let followingCount = 0
  let liveWatchCount = 0

  const mergedDropped = new Map<TikTokDroppedPiiCategory["id"], { label: string; count: number }>()
  const variants = new Set<string>()

  for (const item of exportsList) {
    variants.add(item.schemaVariant)
    for (const w of item.watchHistory) {
      const key = `${w.timestamp}|${w.videoId ?? w.link}`
      if (watchSeen.has(key)) {
        duplicateWatchesRemoved += 1
        continue
      }
      watchSeen.add(key)
      watchHistory.push(w)
    }
    for (const s of item.searches) {
      const key = `${s.timestamp}|${s.term.toLowerCase()}`
      if (searchSeen.has(key)) continue
      searchSeen.add(key)
      searches.push(s)
    }
    for (const l of item.likes) {
      const key = `${l.timestamp}|${l.videoId ?? l.link}`
      if (likeSeen.has(key)) continue
      likeSeen.add(key)
      likes.push(l)
    }
    for (const c of item.comments) {
      const key = `${c.timestamp}|${c.text}`
      if (commentSeen.has(key)) continue
      commentSeen.add(key)
      comments.push(c)
    }
    for (const sh of item.shares) {
      const key = `${sh.timestamp}|${sh.link ?? ""}`
      if (shareSeen.has(key)) continue
      shareSeen.add(key)
      shares.push(sh)
    }
    for (const pTs of item.postTimestamps) postTimestampSet.add(pTs)
    for (const tag of item.hashtags) hashtagSet.add(tag)
    followingCount = Math.max(followingCount, item.followingCount)
    liveWatchCount = Math.max(liveWatchCount, item.liveWatchCount)

    for (const [id, info] of item.droppedPii.entries()) {
      addDropped(mergedDropped, id, info.label, info.count)
    }
  }

  watchHistory.sort((a, b) => a.timestamp - b.timestamp)
  searches.sort((a, b) => a.timestamp - b.timestamp)
  likes.sort((a, b) => a.timestamp - b.timestamp)
  comments.sort((a, b) => a.timestamp - b.timestamp)

  const schemaVariant: TikTokSchemaVariant =
    exportsList.length > 1 && variants.size > 1
      ? "merged"
      : exportsList[0]?.schemaVariant ?? "2026-modernized"

  const droppedPii: TikTokDroppedPiiCategory[] = [...mergedDropped.entries()].map(([id, info]) => ({
    id,
    label: info.label,
    count: info.count,
  }))

  return {
    watchHistory,
    searches,
    likes,
    comments,
    shares,
    postTimestamps: [...postTimestampSet].sort((a, b) => a - b),
    hashtags: [...hashtagSet],
    followingCount,
    liveWatchCount,
    schemaVariant,
    sourceFiles: meta.sourceFiles,
    mergedExportCount: exportsList.length,
    ignoredFiles: meta.ignoredFiles,
    droppedPii,
    duplicateWatchesRemoved,
  }
}

export async function extractTikTokJsonFromZip(
  source: ZipSource,
  fileName: string,
): Promise<{
  jsonTexts: Array<{ entryName: string; text: string }>
  txtExport: ParsedSingleTikTokJson | null
  sawTxtExport: boolean
}> {
  const inspected = await inspectZipArchive(source, {
    archiveBytes: TIKTOK_ZIP_LIMITS.archiveBytes,
    fileCount: TIKTOK_ZIP_LIMITS.fileCount,
    entryBytes: TIKTOK_ZIP_LIMITS.entryBytes,
  })

  const jsonEntries = inspected.filter(
    (entry) =>
      !entry.name.endsWith("/") &&
      !entry.name.startsWith("__MACOSX/") &&
      entry.name.toLowerCase().endsWith(".json"),
  )

  const txtEntries = inspected.filter(
    (entry) =>
      !entry.name.endsWith("/") &&
      !entry.name.startsWith("__MACOSX/") &&
      entry.name.toLowerCase().endsWith(".txt"),
  )

  const sawTxtExport = txtEntries.some((entry) => looksLikeTikTokTxtPath(entry.name))

  // Prefer user_data_tiktok.json if multiple JSONs exist
  jsonEntries.sort((a, b) => {
    const aMain = a.name.toLowerCase().includes("user_data_tiktok") ? 0 : 1
    const bMain = b.name.toLowerCase().includes("user_data_tiktok") ? 0 : 1
    return aMain - bMain || b.uncompressedSize - a.uncompressedSize
  })

  const jsonTexts: Array<{ entryName: string; text: string }> = []
  let totalBytes = 0
  for (const entry of jsonEntries) {
    totalBytes += entry.uncompressedSize
    if (totalBytes > TIKTOK_ZIP_LIMITS.totalExtractedBytes) {
      throw new TikTokImportError(
        "memory_exhaustion",
        "out_of_memory",
        `Extracted JSON data from ${fileName} exceeds safe browser memory limits.`,
      )
    }
    const text = await readZipEntryUtf8(source, entry, TIKTOK_ZIP_LIMITS.entryBytes)
    jsonTexts.push({ entryName: entry.name, text })
  }

  let txtExport: ParsedSingleTikTokJson | null = null
  if (jsonTexts.length === 0 && txtEntries.length > 0) {
    const parsedTxt = createEmptyParsedTikTokExport("txt-export")
    let txtExtractedBytes = 0

    for (const entry of txtEntries) {
      const kind = classifyTikTokTxtPath(entry.name)
      if (!kind) continue
      if (
        kind === "pii_profile" ||
        kind === "pii_login" ||
        kind === "pii_status" ||
        kind === "pii_dm" ||
        kind === "pii_tako" ||
        kind === "pii_ads"
      ) {
        recordSkippedPiiTxtEntry(parsedTxt, kind)
        continue
      }

      txtExtractedBytes += entry.uncompressedSize
      if (txtExtractedBytes > TIKTOK_ZIP_LIMITS.totalExtractedBytes) {
        throw new TikTokImportError(
          "memory_exhaustion",
          "out_of_memory",
          `Extracted TXT data from ${fileName} exceeds safe browser memory limits.`,
        )
      }
      const text = await readZipEntryUtf8(source, entry, TIKTOK_ZIP_LIMITS.entryBytes)
      parseTikTokTxtContent(text, kind, parsedTxt)
    }

    if (parsedTxt.watchHistory.length === 0) {
      const SENSITIVE_TXT_PATH_RE =
        /(?:direct\s*message|chat|profile|login|status|tako|ads|billing|contact|block|device|phone|email|address|password|cookie|token)/i
      const fallbackEntries = txtEntries
        .filter((entry) => classifyTikTokTxtPath(entry.name) === null && !SENSITIVE_TXT_PATH_RE.test(entry.name))
        .sort((a, b) => b.uncompressedSize - a.uncompressedSize)
        .slice(0, 12)
      for (const entry of fallbackEntries) {
        if (entry.uncompressedSize > TIKTOK_ZIP_LIMITS.entryBytes) continue
        txtExtractedBytes += entry.uncompressedSize
        if (txtExtractedBytes > TIKTOK_ZIP_LIMITS.totalExtractedBytes) break
        const text = await readZipEntryUtf8(source, entry, TIKTOK_ZIP_LIMITS.entryBytes)
        parseTikTokTxtContent(text, "auto", parsedTxt)
        if (parsedTxt.watchHistory.length > 0) break
      }
    }

    if (parsedTxt.watchHistory.length > 0) {
      txtExport = parsedTxt
    }
  }

  return { jsonTexts, txtExport, sawTxtExport }
}

export async function processTikTokFileBatch(
  batch: TikTokFileBatchInput,
  options: {
    onProgress?: (event: TikTokImportProgressEvent) => void
    yieldStep?: () => Promise<void>
  } = {},
): Promise<TikTokDataset> {
  if (!batch.files || batch.files.length === 0) {
    throw new TikTokImportError("empty_history", "empty_watch_history", "Select at least one TikTok ZIP or JSON file.")
  }

  const parsedExports: ParsedSingleTikTokJson[] = []
  const sourceFiles: string[] = []
  let ignoredFiles = 0
  let sawTxtFile = false
  let sawInvalidJson = false
  let sawZipWithoutJson = false

  const standaloneTxtExports: ParsedSingleTikTokJson = createEmptyParsedTikTokExport("txt-export")
  let hasStandaloneTxtData = false

  const total = batch.files.length
  for (let i = 0; i < total; i += 1) {
    const item = batch.files[i]
    const lowerName = (item.path || item.name).toLowerCase()
    const baseProgress = Math.round((i / total) * 75)

    if (item.size === 0 || item.file.size === 0) {
      throw new TikTokImportError(
        "unsupported_format",
        "empty_file",
        "That file is 0 bytes. If it is saved in iCloud Drive or cloud storage, tap to finish downloading it to your device first, then select the ZIP again.",
      )
    }

    options.onProgress?.({
      progress: Math.max(5, baseProgress),
      stage: lowerName.endsWith(".zip") ? "extracting_zip" : "reading_files",
      fileName: item.name,
    })

    if (lowerName.endsWith(".txt")) {
      sawTxtFile = true
      const kind = classifyTikTokTxtPath(item.path || item.name)
      if (
        kind === "pii_profile" ||
        kind === "pii_login" ||
        kind === "pii_status" ||
        kind === "pii_dm" ||
        kind === "pii_tako" ||
        kind === "pii_ads"
      ) {
        recordSkippedPiiTxtEntry(standaloneTxtExports, kind)
        ignoredFiles += 1
        continue
      }

      options.onProgress?.({
        progress: Math.min(82, baseProgress + Math.round(35 / total)),
        stage: "parsing_json",
        fileName: item.name,
      })
      const beforeCount =
        standaloneTxtExports.watchHistory.length +
        standaloneTxtExports.likes.length +
        standaloneTxtExports.searches.length +
        standaloneTxtExports.comments.length +
        standaloneTxtExports.shares.length +
        standaloneTxtExports.postTimestamps.length +
        standaloneTxtExports.hashtags.length +
        standaloneTxtExports.followingCount
      const text = await item.file.text()
      parseTikTokTxtContent(text, kind ?? "auto", standaloneTxtExports)
      const afterCount =
        standaloneTxtExports.watchHistory.length +
        standaloneTxtExports.likes.length +
        standaloneTxtExports.searches.length +
        standaloneTxtExports.comments.length +
        standaloneTxtExports.shares.length +
        standaloneTxtExports.postTimestamps.length +
        standaloneTxtExports.hashtags.length +
        standaloneTxtExports.followingCount
      if (afterCount > beforeCount) {
        hasStandaloneTxtData = true
        sourceFiles.push(item.name)
      } else {
        ignoredFiles += 1
      }
      await options.yieldStep?.()
      continue
    }

    if (lowerName.endsWith(".zip")) {
      try {
        const extracted = await extractTikTokJsonFromZip(item.file, item.name)
        if (extracted.jsonTexts.length === 0) {
          if (extracted.txtExport) {
            options.onProgress?.({
              progress: Math.min(82, baseProgress + Math.round(40 / total)),
              stage: "parsing_json",
              fileName: item.name,
            })
            await options.yieldStep?.()
            parsedExports.push(extracted.txtExport)
            sourceFiles.push(item.name)
            continue
          }
          if (extracted.sawTxtExport) {
            sawTxtFile = true
            ignoredFiles += 1
            continue
          }
          sawZipWithoutJson = true
          ignoredFiles += 1
          continue
        }

        options.onProgress?.({
          progress: Math.min(82, baseProgress + Math.round(40 / total)),
          stage: "parsing_json",
          fileName: item.name,
        })
        await options.yieldStep?.()

        let matchedInZip = false
        for (let entryIdx = 0; entryIdx < extracted.jsonTexts.length; entryIdx += 1) {
          const jsonEntry = extracted.jsonTexts[entryIdx]
          let parsedObj: unknown
          try {
            parsedObj = parseTikTokJsonText(jsonEntry.text)
          } catch {
            sawInvalidJson = true
            continue
          } finally {
            // Release raw uncompressed text promptly so mobile browsers can GC before merging
            jsonEntry.text = ""
          }
          const single = parseTikTokExportObject(parsedObj)
          if (
            single.watchHistory.length > 0 ||
            single.searches.length > 0 ||
            single.likes.length > 0 ||
            single.comments.length > 0
          ) {
            parsedExports.push(single)
            matchedInZip = true
          }
        }
        if (matchedInZip) {
          sourceFiles.push(item.name)
        } else {
          ignoredFiles += 1
        }
      } catch (error) {
        if (error instanceof TikTokImportError) throw error
        if (error instanceof ZipReaderError) {
          throw new TikTokImportError(
            error.code === "memory_exhaustion" ? "memory_exhaustion" : "unsupported_format",
            error.code === "memory_exhaustion" ? "out_of_memory" : "invalid_zip",
            error.message,
          )
        }
        throw new TikTokImportError(
          "browser_failure",
          "read_failed",
          error instanceof Error ? error.message : "Could not read the TikTok ZIP archive.",
        )
      }
      continue
    }

    if (lowerName.endsWith(".json")) {
      options.onProgress?.({
        progress: Math.min(82, baseProgress + Math.round(35 / total)),
        stage: "parsing_json",
        fileName: item.name,
      })
      const text = await item.file.text()
      let parsedObj: unknown
      try {
        parsedObj = parseTikTokJsonText(text)
      } catch {
        sawInvalidJson = true
        ignoredFiles += 1
        continue
      }
      const single = parseTikTokExportObject(parsedObj)
      parsedExports.push(single)
      sourceFiles.push(item.name)
      await options.yieldStep?.()
      continue
    }

    ignoredFiles += 1
  }

  if (hasStandaloneTxtData) {
    parsedExports.push(standaloneTxtExports)
  }

  if (parsedExports.length === 0) {
    if (sawTxtFile) {
      throw new TikTokImportError(
        "txt_export_not_supported",
        "txt_file_detected",
        "No readable watch history was found in that TXT file. Upload your full TikTok .zip archive (or Watch History.txt) — or request a fresh JSON export in TikTok Settings → Account → Download your data.",
        { schemaHint: "txt_no_watch_file", hasOtherActivity: false },
      )
    }
    if (sawInvalidJson) {
      throw new TikTokImportError(
        "malformed_json",
        "invalid_json",
        "The selected JSON file could not be parsed. Please re-download your TikTok JSON export.",
        { schemaHint: "invalid_json", hasOtherActivity: false },
      )
    }
    if (sawZipWithoutJson) {
      throw new TikTokImportError(
        "empty_history",
        "no_json_in_zip",
        "No TikTok JSON file (user_data_tiktok.json) was found inside that ZIP archive.",
        { schemaHint: "no_json_in_zip", hasOtherActivity: false },
      )
    }
    throw new TikTokImportError(
      "empty_history",
      "empty_watch_history",
      "No TikTok watch history was found in the selected file(s).",
      { schemaHint: "unknown_schema", hasOtherActivity: false },
    )
  }

  options.onProgress?.({ progress: 88, stage: "merging_records" })
  const merged = mergeParsedTikTokExports(parsedExports, { sourceFiles, ignoredFiles })

  if (merged.watchHistory.length === 0) {
    const hasOtherActivity =
      merged.likes.length > 0 ||
      merged.searches.length > 0 ||
      merged.comments.length > 0 ||
      merged.shares.length > 0 ||
      merged.followingCount > 0 ||
      merged.postTimestamps.length > 0

    if (sawTxtFile && merged.schemaVariant === "txt-export") {
      throw new TikTokImportError(
        "txt_export_not_supported",
        "txt_file_detected",
        "No readable watch history entries were found in this TikTok TXT export. Upload the full .zip archive containing Watch History.txt, or request a JSON export in TikTok Settings → Account → Download your data.",
        { schemaHint: "txt_empty_watch", hasOtherActivity },
      )
    }
    throw new TikTokImportError(
      "empty_history",
      "empty_watch_history",
      "Your TikTok JSON loaded cleanly, but Watch History is empty (0 watched videos). Make sure Activity / Watch History was selected when requesting your export.",
      { schemaHint: merged.schemaVariant, hasOtherActivity },
    )
  }

  options.onProgress?.({ progress: 100, stage: "analyzing" })
  return merged
}

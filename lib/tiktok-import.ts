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
  | "invalid_zip"
  | "out_of_memory"
  | "read_failed"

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

  constructor(code: TikTokImportErrorCode, reason: TikTokImportErrorReason, message: string) {
    super(message)
    this.name = "TikTokImportError"
    this.code = code
    this.reason = reason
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

function looksLikeTikTokTxtPath(name: string): boolean {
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
  schemaVariant: "2026-modernized" | "legacy-activity"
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

  // 1. Watch History (2026 + Legacy paths)
  const rawWatches = getFirstArray(raw, [
    ["Your Activity", "Watch History", "VideoList"],
    ["Activity", "Video Browsing History", "VideoList"],
    ["Activity", "Watch History", "VideoList"],
    ["Video Browsing History", "VideoList"],
    ["Watch History", "VideoList"],
  ])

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
): Promise<{ jsonTexts: Array<{ entryName: string; text: string }>; sawTxtExport: boolean }> {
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

  const sawTxtExport = inspected.some(
    (entry) => !entry.name.endsWith("/") && looksLikeTikTokTxtPath(entry.name),
  )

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

  return { jsonTexts, sawTxtExport }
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

  const total = batch.files.length
  for (let i = 0; i < total; i += 1) {
    const item = batch.files[i]
    const lowerName = (item.path || item.name).toLowerCase()
    const baseProgress = Math.round((i / total) * 75)

    options.onProgress?.({
      progress: Math.max(5, baseProgress),
      stage: lowerName.endsWith(".zip") ? "extracting_zip" : "reading_files",
      fileName: item.name,
    })

    if (lowerName.endsWith(".txt")) {
      sawTxtFile = true
      ignoredFiles += 1
      continue
    }

    if (lowerName.endsWith(".zip")) {
      try {
        const extracted = await extractTikTokJsonFromZip(item.file, item.name)
        if (extracted.sawTxtExport && extracted.jsonTexts.length === 0) {
          sawTxtFile = true
          ignoredFiles += 1
          continue
        }
        if (extracted.jsonTexts.length === 0) {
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
        for (const jsonEntry of extracted.jsonTexts) {
          let parsedObj: unknown
          try {
            parsedObj = JSON.parse(jsonEntry.text)
          } catch {
            sawInvalidJson = true
            continue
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
        parsedObj = JSON.parse(text)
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

  if (parsedExports.length === 0) {
    if (sawTxtFile) {
      throw new TikTokImportError(
        "txt_export_not_supported",
        "txt_file_detected",
        "TikTok TXT exports change layout across app languages and omit structured JSON fields. Re-request your export in TikTok Settings → Account → Download your data and choose JSON format.",
      )
    }
    if (sawInvalidJson) {
      throw new TikTokImportError(
        "malformed_json",
        "invalid_json",
        "The selected JSON file could not be parsed. Please re-download your TikTok JSON export.",
      )
    }
    if (sawZipWithoutJson) {
      throw new TikTokImportError(
        "empty_history",
        "no_json_in_zip",
        "No TikTok JSON file (user_data_tiktok.json) was found inside that ZIP archive.",
      )
    }
    throw new TikTokImportError(
      "empty_history",
      "empty_watch_history",
      "No TikTok watch history was found in the selected file(s).",
    )
  }

  options.onProgress?.({ progress: 88, stage: "merging_records" })
  const merged = mergeParsedTikTokExports(parsedExports, { sourceFiles, ignoredFiles })

  if (merged.watchHistory.length === 0) {
    throw new TikTokImportError(
      "empty_history",
      "empty_watch_history",
      "Your TikTok JSON loaded cleanly, but Watch History is empty (0 watched videos). Make sure Activity / Watch History was selected when requesting your export.",
    )
  }

  options.onProgress?.({ progress: 100, stage: "analyzing" })
  return merged
}

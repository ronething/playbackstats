import type {
  AppleMusicDataset,
  AppleMusicDeviceType,
  AppleMusicFavoriteItem,
  AppleMusicGenreSession,
  AppleMusicImportSourceFormat,
  AppleMusicLyricEvent,
  AppleMusicPlayEvent,
  AppleMusicSubscriptionOrder,
} from "./apple-music-analysis.ts"
import {
  ZipReaderError,
  extractZipEntryBytes,
  inspectZipArchive,
  readZipEntryUtf8,
  streamZipEntryUtf8,
  type ZipEntry,
  type ZipLimits,
  type ZipSource,
} from "./zip-reader.ts"

export type AppleMusicImportErrorCode =
  | "unsupported_format"
  | "game_center_part2"
  | "no_music_data"
  | "memory_exhaustion"
  | "corrupt_archive"

export class AppleMusicImportError extends Error {
  readonly code: AppleMusicImportErrorCode
  readonly reason: string

  constructor(code: AppleMusicImportErrorCode, reason: string, message: string) {
    super(message)
    this.name = "AppleMusicImportError"
    this.code = code
    this.reason = reason
  }
}

export interface AppleMusicImportProgressEvent {
  progress: number
  stage: "unzipping" | "indexing" | "streaming" | "finalizing"
  fileName?: string
  detail?: string
}

export interface AppleMusicFileEntryInput {
  file: Blob & { name?: string }
  path?: string
}

export interface AppleMusicFileBatchInput {
  entries: AppleMusicFileEntryInput[]
  timezoneOffsetMinutes?: number // JS Date.getTimezoneOffset(): e.g. -480 for UTC+8
}

export const APPLE_MUSIC_ZIP_LIMITS: ZipLimits = {
  archiveBytes: 2 * 1024 * 1024 * 1024, // 2GB archive cap
  fileCount: 12_000,
  entryBytes: 800 * 1024 * 1024, // 800MB Play Activity.csv cap
}

const NESTED_ZIP_MAX_BYTES = 512 * 1024 * 1024
const SMALL_ENTRY_MAX_BYTES = 80 * 1024 * 1024

// Strict allowlist of files we ever read inside an Apple Media Services export.
// Deliberately skips Click Activity.csv (19.8MB), Stores Activity, Billing History, TestFlight, and Game Center.
type MatchedFileKind =
  | "play_activity"
  | "daily_tracks"
  | "track_play_history"
  | "library_tracks_zip"
  | "library_tracks_json"
  | "library_activity_zip"
  | "library_activity_json"
  | "container_details"
  | "favorites"
  | "subscription_lifecycle"
  | "nested_media_zip"
  | "game_center"

function normalizePath(path: string): string {
  return path.replace(/\\/g, "/").replace(/^\/+/, "")
}

export function classifyAppleMusicPath(rawPath: string): MatchedFileKind | null {
  const norm = normalizePath(rawPath)
  const lower = norm.toLowerCase()
  const base = lower.split("/").pop() ?? lower

  if (lower.includes("__macosx/") || base.startsWith("._")) return null
  if (base === "apple_media_services.zip" || (base.endsWith(".zip") && base.includes("apple_media_services"))) {
    return "nested_media_zip"
  }
  if (base === "game center data.json" || lower.includes("game center/")) {
    return "game_center"
  }
  if (base === "apple music play activity.csv") return "play_activity"
  if (base === "apple music - play history daily tracks.csv") return "daily_tracks"
  if (base === "apple music - track play history.csv") return "track_play_history"
  if (base === "apple music library tracks.json.zip") return "library_tracks_zip"
  if (base === "apple music library tracks.json") return "library_tracks_json"
  if (base === "apple music library activity.json.zip") return "library_activity_zip"
  if (base === "apple music library activity.json") return "library_activity_json"
  if (base === "apple music - container details.csv") return "container_details"
  if (base === "apple music - favorites.csv") return "favorites"
  if (base === "subscription state life cycle.csv") return "subscription_lifecycle"
  return null
}

/**
 * Lightweight RFC-4180 streaming CSV parser that consumes arbitrary UTF-8 chunks
 * without materializing a 100MB+ CSV string in memory.
 */
export function createCsvStreamParser(onRow: (row: string[]) => void): {
  push: (chunk: string) => void
  finish: () => void
} {
  let row: string[] = []
  let field = ""
  let inQuotes = false
  let justClosedQuote = false
  let pendingCR = false
  let sawAnyChar = false

  const emitRow = () => {
    row.push(field)
    field = ""
    if (row.length > 1 || (row.length === 1 && row[0] !== "")) {
      onRow(row)
    }
    row = []
  }

  const push = (rawChunk: string) => {
    let chunk = rawChunk
    if (!sawAnyChar && chunk.length > 0 && chunk.charCodeAt(0) === 0xfeff) {
      chunk = chunk.slice(1)
    }
    if (chunk.length === 0) return
    sawAnyChar = true

    for (let i = 0; i < chunk.length; i += 1) {
      const ch = chunk[i]
      if (pendingCR) {
        pendingCR = false
        if (ch === "\n") continue
      }

      if (inQuotes) {
        if (ch === '"') {
          inQuotes = false
          justClosedQuote = true
        } else {
          field += ch
        }
        continue
      }

      if (justClosedQuote) {
        justClosedQuote = false
        if (ch === '"') {
          field += '"'
          inQuotes = true
          continue
        }
      }

      if (ch === '"' && field.length === 0) {
        inQuotes = true
      } else if (ch === ",") {
        row.push(field)
        field = ""
      } else if (ch === "\n") {
        emitRow()
      } else if (ch === "\r") {
        pendingCR = true
        emitRow()
      } else {
        field += ch
      }
    }
  }

  const finish = () => {
    if (field.length > 0 || row.length > 0) {
      emitRow()
    }
  }

  return { push, finish }
}

export function normalizeSongTitle(title: string): string {
  if (!title) return ""
  return title
    .trim()
    .toLowerCase()
    .replace(/\s*[\(\[（【][^)\]）】]*[\)\]）】]/g, "")
    .replace(/\s+/g, " ")
    .trim()
}

function splitArtistSong(description: string): { artist: string; song: string } | null {
  const trimmed = description.trim()
  const idx = trimmed.indexOf(" - ")
  if (idx <= 0) return null
  const artist = trimmed.slice(0, idx).trim()
  const song = trimmed.slice(idx + 3).trim()
  if (!artist || !song) return null
  return { artist, song }
}

function incrementNestedMap(map: Map<string, Map<string, number>>, outerKey: string, innerKey: string): void {
  let inner = map.get(outerKey)
  if (!inner) {
    inner = new Map<string, number>()
    map.set(outerKey, inner)
  }
  inner.set(innerKey, (inner.get(innerKey) ?? 0) + 1)
}

function topKey(counts: Map<string, number> | undefined): string {
  if (!counts) return ""
  let best = ""
  let bestCount = -1
  for (const [key, cnt] of counts.entries()) {
    if (cnt > bestCount) {
      bestCount = cnt
      best = key
    }
  }
  return best
}

function classifyDevice(deviceType: string, buildVersion: string, clientDevice: string, sourceType: string): AppleMusicDeviceType {
  const dt = deviceType.trim().toUpperCase()
  if (
    dt === "IPHONE" ||
    dt === "HOMEPOD" ||
    dt === "MACINTOSH" ||
    dt === "IPAD" ||
    dt === "WINDOWS" ||
    dt === "ANDROID" ||
    dt === "WATCH"
  ) {
    return dt
  }
  const combined = `${buildVersion} ${clientDevice}`.toLowerCase()
  if (combined.includes("audioaccessory") || combined.includes("airmusic") || combined.includes("homepod")) {
    return "HOMEPOD"
  }
  if (combined.includes("iphone")) return "IPHONE"
  if (combined.includes("ipad")) return "IPAD"
  if (combined.includes("watch")) return "WATCH"
  if (combined.includes("macintosh") || combined.includes("macos") || combined.includes("os x") || combined.includes("macbook")) {
    return "MACINTOSH"
  }
  if (combined.includes("windows") || combined.includes("win32") || combined.includes("win64")) return "WINDOWS"
  if (combined.includes("android")) return "ANDROID"
  if (sourceType.trim().toUpperCase() === "WEB_APP") return "WEB"
  return "OTHER"
}

function classifyFeatureGroup(featureName: string): string {
  const f = featureName.trim().toLowerCase()
  if (!f) return "other"
  if (f.startsWith("siri")) return "siri"
  if (f.startsWith("search")) return "search"
  if (f === "now_playing") return "now_playing"
  if (f.startsWith("library")) return "library"
  if (f.startsWith("listen_now") || f.startsWith("for_you") || f.startsWith("browse")) return "listen_now"
  return "other"
}

function computeLocalParts(utcMs: number, utcOffsetSeconds: number): {
  localYear: number
  localMonth: number
  localDate: string
  localWeekday: number
  localHour: number
} {
  const shifted = new Date(utcMs + utcOffsetSeconds * 1000)
  const y = shifted.getUTCFullYear()
  const m = shifted.getUTCMonth() + 1
  const d = shifted.getUTCDate()
  // JS getUTCDay(): 0 = Sun .. 6 = Sat -> convert to 0 = Mon .. 6 = Sun
  const dow = (shifted.getUTCDay() + 6) % 7
  const h = shifted.getUTCHours()
  return {
    localYear: y,
    localMonth: m,
    localDate: `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`,
    localWeekday: dow,
    localHour: h,
  }
}

interface DataSourceHandle {
  kind: MatchedFileKind
  name: string
  readText: () => Promise<string>
  readBytes?: () => Promise<Uint8Array>
  streamText: (onChunk: (chunk: string) => void) => Promise<void>
}

async function streamBlobUtf8(blob: Blob, onChunk: (chunk: string) => void): Promise<void> {
  const chunkSize = 2 * 1024 * 1024
  const decoder = new TextDecoder("utf-8", { fatal: false })
  for (let offset = 0; offset < blob.size; offset += chunkSize) {
    const slice = new Uint8Array(await blob.slice(offset, Math.min(blob.size, offset + chunkSize)).arrayBuffer())
    const text = decoder.decode(slice, { stream: true })
    if (text) onChunk(text)
  }
  const trailing = decoder.decode()
  if (trailing) onChunk(trailing)
}

async function collectHandlesFromZip(
  source: ZipSource,
  archiveName: string,
  depth: number,
  handles: DataSourceHandle[],
  flags: { sawGameCenter: boolean },
): Promise<void> {
  if (depth > 3) return
  let entries: ZipEntry[]
  try {
    entries = await inspectZipArchive(source, APPLE_MUSIC_ZIP_LIMITS)
  } catch (error) {
    if (error instanceof ZipReaderError) {
      throw new AppleMusicImportError(
        error.code === "memory_exhaustion" ? "memory_exhaustion" : "corrupt_archive",
        error.reason,
        error.message,
      )
    }
    throw new AppleMusicImportError("corrupt_archive", "invalid_zip", `Could not read ${archiveName}.`)
  }

  for (const entry of entries) {
    if (entry.name.endsWith("/")) continue
    const kind = classifyAppleMusicPath(entry.name)
    if (!kind) continue
    if (kind === "game_center") {
      flags.sawGameCenter = true
      continue
    }
    if (kind === "nested_media_zip") {
      if (entry.uncompressedSize > NESTED_ZIP_MAX_BYTES) {
        throw new AppleMusicImportError(
          "memory_exhaustion",
          "nested_zip_too_large",
          "The embedded Apple_Media_Services.zip exceeds browser memory bounds. Unzip it once and drop Play Activity.csv + Daily Tracks.csv directly.",
        )
      }
      const nestedBytes = await extractZipEntryBytes(source, entry, NESTED_ZIP_MAX_BYTES)
      await collectHandlesFromZip(nestedBytes, entry.name, depth + 1, handles, flags)
      continue
    }

    handles.push({
      kind,
      name: entry.name,
      readText: () => readZipEntryUtf8(source, entry, SMALL_ENTRY_MAX_BYTES),
      readBytes: () => extractZipEntryBytes(source, entry, SMALL_ENTRY_MAX_BYTES),
      streamText: (onChunk) => streamZipEntryUtf8(source, entry, onChunk, APPLE_MUSIC_ZIP_LIMITS.entryBytes),
    })
  }
}

async function parseJsonFromZipBytes(bytes: Uint8Array): Promise<unknown> {
  const entries = await inspectZipArchive(bytes, APPLE_MUSIC_ZIP_LIMITS)
  const jsonEntry = entries.find((e) => !e.name.endsWith("/") && e.name.toLowerCase().endsWith(".json"))
  if (!jsonEntry) return null
  const text = await readZipEntryUtf8(bytes, jsonEntry, SMALL_ENTRY_MAX_BYTES)
  return JSON.parse(text)
}

interface DailyTrackRaw {
  ymd: string
  hours: number[]
  durationMs: number
  playCount: number
  skipCount: number
  endReason: string
  sourceType: string
  country: string
  trackId: string
  artist: string
  song: string
}

export async function processAppleMusicFileBatch(
  input: AppleMusicFileBatchInput,
  options: {
    onProgress?: (event: AppleMusicImportProgressEvent) => void
    yieldStep?: () => Promise<void>
  } = {},
): Promise<AppleMusicDataset> {
  const { entries } = input
  if (!entries || entries.length === 0) {
    throw new AppleMusicImportError("no_music_data", "empty_batch", "Select an Apple Media Services ZIP or CSV file.")
  }

  // Default fallback offset from caller's browser (JS getTimezoneOffset is minutes behind UTC, so negate)
  const browserUtcOffsetSec =
    typeof input.timezoneOffsetMinutes === "number"
      ? -input.timezoneOffsetMinutes * 60
      : typeof Date !== "undefined"
        ? -new Date().getTimezoneOffset() * 60
        : 0

  const handles: DataSourceHandle[] = []
  const flags = { sawGameCenter: false }
  let zipCount = 0

  options.onProgress?.({ progress: 5, stage: "unzipping", detail: "Inspecting archive structure…" })

  for (const item of entries) {
    const file = item.file
    const fileName = file.name || "archive.zip"
    const path = item.path || fileName
    const lower = path.toLowerCase()

    if (lower.endsWith(".zip") && !lower.endsWith(".json.zip")) {
      zipCount += 1
      options.onProgress?.({ progress: 10, stage: "unzipping", fileName })
      await collectHandlesFromZip(file, fileName, 0, handles, flags)
      continue
    }

    const kind = classifyAppleMusicPath(path)
    if (!kind) continue
    if (kind === "game_center") {
      flags.sawGameCenter = true
      continue
    }
    handles.push({
      kind,
      name: path,
      readText: () => file.text(),
      readBytes: async () => new Uint8Array(await file.arrayBuffer()),
      streamText: (onChunk) => streamBlobUtf8(file, onChunk),
    })
  }

  const playActivityHandles = handles.filter((h) => h.kind === "play_activity")
  const dailyTracksHandles = handles.filter((h) => h.kind === "daily_tracks")
  const tphHandles = handles.filter((h) => h.kind === "track_play_history")
  const libTrackHandles = handles.filter((h) => h.kind === "library_tracks_zip" || h.kind === "library_tracks_json")
  const libActivityHandles = handles.filter((h) => h.kind === "library_activity_zip" || h.kind === "library_activity_json")
  const containerHandles = handles.filter((h) => h.kind === "container_details")
  const favoriteHandles = handles.filter((h) => h.kind === "favorites")
  const subHandles = handles.filter((h) => h.kind === "subscription_lifecycle")

  if (playActivityHandles.length === 0 && dailyTracksHandles.length === 0) {
    if (flags.sawGameCenter) {
      throw new AppleMusicImportError(
        "game_center_part2",
        "game_center_only",
        "This archive only contains Game Center data (Part 2). Upload Part 1 (the larger ZIP) — or select both ZIPs together.",
      )
    }
    throw new AppleMusicImportError(
      "no_music_data",
      "missing_play_files",
      "No Apple Music listening history CSV was found. Drop Part 1 of your Apple Media Services export ZIP, Play Activity.csv, or Play History Daily Tracks.csv.",
    )
  }

  // =========================================================================
  // STAGE 1: Parse Daily Tracks, Track Play History, Library Tracks, Extras
  // Builds the 7-tier local join index before streaming Play Activity.csv
  // =========================================================================
  options.onProgress?.({ progress: 22, stage: "indexing", detail: "Building 7-tier local artist & track ID index…" })

  const dtDateExact = new Map<string, Map<string, number>>()
  const dtDateNorm = new Map<string, Map<string, number>>()
  const dtDateDur = new Map<string, Array<{ artist: string; song: string; trackId: string }>>()
  const dtGlobalExact = new Map<string, Map<string, number>>()
  const dtGlobalNorm = new Map<string, Map<string, number>>()
  const dtArtistSongTid = new Map<string, Map<string, number>>()
  const dtSongTid = new Map<string, Map<string, number>>()
  const dailyTrackRaws: DailyTrackRaw[] = []
  let dailyTracksRowCount = 0
  const storefrontCounts = new Map<string, number>()

  for (const h of dailyTracksHandles) {
    let headers: string[] | null = null
    let idxDate = -1
    let idxHours = -1
    let idxDur = -1
    let idxEnd = -1
    let idxSrc = -1
    let idxPlay = -1
    let idxSkip = -1
    let idxTid = -1
    let idxDesc = -1
    let idxCountry = -1

    const parser = createCsvStreamParser((cols) => {
      if (!headers) {
        headers = cols.map((c) => c.trim())
        idxDate = headers.indexOf("Date Played")
        idxHours = headers.indexOf("Hours")
        idxDur = headers.indexOf("Play Duration Milliseconds")
        idxEnd = headers.indexOf("End Reason Type")
        idxSrc = headers.indexOf("Source Type")
        idxPlay = headers.indexOf("Play Count")
        idxSkip = headers.indexOf("Skip Count")
        idxTid = headers.indexOf("Track Identifier")
        idxDesc = headers.indexOf("Track Description")
        idxCountry = headers.indexOf("Country")
        return
      }
      dailyTracksRowCount += 1
      const ymd = (cols[idxDate] ?? "").trim()
      const desc = (cols[idxDesc] ?? "").trim()
      const tid = (cols[idxTid] ?? "").trim()
      const dur = Math.max(0, Math.round(Number(cols[idxDur] ?? 0) || 0))
      const country = (cols[idxCountry] ?? "").trim()
      if (country) storefrontCounts.set(country, (storefrontCounts.get(country) ?? 0) + 1)

      const parsedDesc = splitArtistSong(desc)
      if (parsedDesc) {
        const sl = parsedDesc.song.toLowerCase()
        const sn = normalizeSongTitle(parsedDesc.song)
        if (ymd) {
          incrementNestedMap(dtDateExact, `${ymd}|${sl}`, parsedDesc.artist)
          if (sn) incrementNestedMap(dtDateNorm, `${ymd}|${sn}`, parsedDesc.artist)
          if (dur >= 5000) {
            const dk = `${ymd}|${dur}`
            const arr = dtDateDur.get(dk) ?? []
            if (arr.length < 4) {
              arr.push({ artist: parsedDesc.artist, song: parsedDesc.song, trackId: tid })
              dtDateDur.set(dk, arr)
            }
          }
        }
        incrementNestedMap(dtGlobalExact, sl, parsedDesc.artist)
        if (sn) incrementNestedMap(dtGlobalNorm, sn, parsedDesc.artist)
        if (tid) {
          incrementNestedMap(dtArtistSongTid, `${parsedDesc.artist}|${sl}`, tid)
          incrementNestedMap(dtSongTid, sl, tid)
        }
      }

      // Only store raw rows if we might need Daily Tracks as primary source
      if (playActivityHandles.length === 0) {
        const hoursRaw = (cols[idxHours] ?? "").trim()
        const hours = hoursRaw
          ? hoursRaw
              .split(",")
              .map((v) => Number(v.trim()))
              .filter((v) => Number.isFinite(v) && v >= 0 && v <= 23)
          : [12]
        dailyTrackRaws.push({
          ymd,
          hours: hours.length > 0 ? hours : [12],
          durationMs: dur,
          playCount: Math.max(0, Math.round(Number(cols[idxPlay] ?? 0) || 0)),
          skipCount: Math.max(0, Math.round(Number(cols[idxSkip] ?? 0) || 0)),
          endReason: (cols[idxEnd] ?? "").trim(),
          sourceType: (cols[idxSrc] ?? "").trim(),
          country,
          trackId: tid,
          artist: parsedDesc?.artist ?? "Unknown Artist",
          song: parsedDesc?.song ?? desc,
        })
      }
    })

    await h.streamText((chunk) => parser.push(chunk))
    parser.finish()
    await options.yieldStep?.()
  }

  // Track Play History fallback index
  const tphExact = new Map<string, Map<string, number>>()
  const tphNorm = new Map<string, Map<string, number>>()
  for (const h of tphHandles) {
    let headers: string[] | null = null
    let idxName = -1
    const parser = createCsvStreamParser((cols) => {
      if (!headers) {
        headers = cols.map((c) => c.trim())
        idxName = headers.indexOf("Track Name")
        return
      }
      const parsedDesc = splitArtistSong(cols[idxName] ?? "")
      if (!parsedDesc) return
      const sl = parsedDesc.song.toLowerCase()
      const sn = normalizeSongTitle(parsedDesc.song)
      incrementNestedMap(tphExact, sl, parsedDesc.artist)
      if (sn) incrementNestedMap(tphNorm, sn, parsedDesc.artist)
    })
    await h.streamText((chunk) => parser.push(chunk))
    parser.finish()
  }

  // Library Tracks fallback index (3rd-level nested .json.zip supported!)
  const libSongAlbum = new Map<string, string>()
  const libExact = new Map<string, Map<string, number>>()
  const libNorm = new Map<string, Map<string, number>>()
  for (const h of libTrackHandles) {
    try {
      const parsed =
        h.kind === "library_tracks_zip" && h.readBytes
          ? await parseJsonFromZipBytes(await h.readBytes())
          : JSON.parse(await h.readText())
      if (Array.isArray(parsed)) {
        for (const item of parsed as Array<Record<string, unknown>>) {
          const title = String(item.Title ?? "").trim()
          const artist = String(item.Artist ?? "").trim()
          const album = String(item.Album ?? "").trim().toLowerCase()
          if (!title || !artist) continue
          const sl = title.toLowerCase()
          const sn = normalizeSongTitle(title)
          if (album) libSongAlbum.set(`${sl}|${album}`, artist)
          incrementNestedMap(libExact, sl, artist)
          if (sn) incrementNestedMap(libNorm, sn, artist)
        }
      }
    } catch {
      // Optional enrichment table: skip malformed library JSON safely
    }
  }

  // Optional Library Activity -> earliest Subscription Start Date
  let firstSubscriptionDate: string | undefined
  for (const h of libActivityHandles) {
    try {
      const parsed =
        h.kind === "library_activity_zip" && h.readBytes
          ? await parseJsonFromZipBytes(await h.readBytes())
          : JSON.parse(await h.readText())
      if (Array.isArray(parsed)) {
        for (const item of parsed as Array<Record<string, unknown>>) {
          const subStart = String(item["Subscription Start Date"] ?? "").slice(0, 10)
          if (/^\d{4}-\d{2}-\d{2}$/.test(subStart)) {
            if (!firstSubscriptionDate || subStart < firstSubscriptionDate) {
              firstSubscriptionDate = subStart
            }
          }
        }
      }
    } catch {
      // Optional
    }
  }

  // Optional Container Details (12m Genres)
  const genreSessions: AppleMusicGenreSession[] = []
  for (const h of containerHandles) {
    let headers: string[] | null = null
    let idxDate = -1
    let idxDur = -1
    let idxGenres = -1
    const parser = createCsvStreamParser((cols) => {
      if (!headers) {
        headers = cols.map((c) => c.trim())
        idxDate = headers.indexOf("Date Created")
        idxDur = headers.indexOf("Play Duration Milliseconds")
        idxGenres = headers.indexOf("Genres")
        return
      }
      const rawGenres = (cols[idxGenres] ?? "").trim()
      const dur = Math.max(0, Math.round(Number(cols[idxDur] ?? 0) || 0))
      if (!rawGenres || dur <= 0) return
      const list = rawGenres
        .split(",")
        .map((g) => g.trim())
        .filter((g) => g && g.toLowerCase() !== "music")
      if (list.length > 0) {
        genreSessions.push({ date: (cols[idxDate] ?? "").trim(), durationMs: dur, genres: list })
      }
    })
    await h.streamText((chunk) => parser.push(chunk))
    parser.finish()
  }

  // Optional Favorites
  const favorites: AppleMusicFavoriteItem[] = []
  for (const h of favoriteHandles) {
    let headers: string[] | null = null
    let idxRef = -1
    let idxDesc = -1
    let idxMod = -1
    let idxPref = -1
    const parser = createCsvStreamParser((cols) => {
      if (!headers) {
        headers = cols.map((c) => c.trim())
        idxRef = headers.indexOf("Item Reference")
        idxDesc = headers.indexOf("Item Description")
        idxMod = headers.indexOf("Last Modified")
        idxPref = headers.indexOf("Preference")
        return
      }
      const desc = (cols[idxDesc] ?? "").trim()
      if (!desc) return
      const pref = (cols[idxPref] ?? "").trim().toUpperCase() === "DISLIKE" ? "DISLIKE" : "LIKE"
      favorites.push({
        description: desc,
        trackId: (cols[idxRef] ?? "").trim() || undefined,
        preference: pref,
        date: (cols[idxMod] ?? "").trim().slice(0, 10),
      })
    })
    await h.streamText((chunk) => parser.push(chunk))
    parser.finish()
  }

  // Optional Subscription State Life Cycle -> STRICT allowlist: Product Type === "AppleMusic" & 6 non-PII fields only!
  const subscriptions: AppleMusicSubscriptionOrder[] = []
  const seenOrderHashes = new Set<string>()
  for (const h of subHandles) {
    let headers: string[] | null = null
    let idxProd = -1
    let idxContent = -1
    let idxEv = -1
    let idxType = -1
    let idxDesc = -1
    let idxCur = -1
    let idxTaxPrice = -1
    let idxPrice = -1
    let idxPurchaseDate = -1
    let idxStartDate = -1
    let idxOrder = -1

    const parser = createCsvStreamParser((cols) => {
      if (!headers) {
        headers = cols.map((c) => c.trim())
        idxProd = headers.indexOf("Product Type")
        idxContent = headers.indexOf("Content Type")
        idxEv = headers.indexOf("Subscription Event Name")
        idxType = headers.indexOf("Subscription Type")
        idxDesc = headers.indexOf("Item Description")
        idxCur = headers.indexOf("Currency Code")
        idxTaxPrice = headers.indexOf("Tax Inclusive Purchase Price")
        idxPrice = headers.indexOf("Purchase Price")
        idxPurchaseDate = headers.indexOf("Subscription Purchased Date")
        idxStartDate = headers.indexOf("Subscription State Start Time")
        idxOrder = headers.indexOf("Order Number")
        return
      }
      const prod = (cols[idxProd] ?? "").trim().toLowerCase()
      const content = (cols[idxContent] ?? "").trim().toLowerCase()
      if (prod !== "applemusic" && !content.includes("apple music")) return

      const dateRaw = ((cols[idxPurchaseDate] ?? "").trim() || (cols[idxStartDate] ?? "").trim()).slice(0, 10)
      if (!/^\d{4}-\d{2}-\d{2}$/.test(dateRaw)) return
      const year = Number(dateRaw.slice(0, 4))
      const price = Number(cols[idxTaxPrice] || cols[idxPrice] || 0) || 0
      const desc = (cols[idxDesc] ?? "").trim()
      const ev = (cols[idxEv] ?? "").trim()
      // Deduplicate by transient order key in memory without storing order IDs
      const dedupeKey = (cols[idxOrder] ?? "").trim() || `${dateRaw}|${ev}|${price}`
      if (price > 0) {
        if (seenOrderHashes.has(dedupeKey)) return
        seenOrderHashes.add(dedupeKey)
      }
      if (!firstSubscriptionDate || dateRaw < firstSubscriptionDate) {
        firstSubscriptionDate = dateRaw
      }
      subscriptions.push({
        date: dateRaw,
        year,
        eventName: ev,
        planType: (cols[idxType] ?? "").trim().toLowerCase(),
        description: desc,
        currency: ((cols[idxCur] ?? "").trim() || "USD").toUpperCase(),
        price: Math.max(0, price),
      })
    })
    await h.streamText((chunk) => parser.push(chunk))
    parser.finish()
  }

  options.onProgress?.({ progress: 42, stage: "streaming", detail: "Streaming playback telemetry…" })

  // =========================================================================
  // STAGE 2: Stream Play Activity.csv (or fallback to Daily Tracks-only mode)
  // =========================================================================
  const plays: AppleMusicPlayEvent[] = []
  const lyrics: AppleMusicLyricEvent[] = []
  let playActivityRows = 0
  let joinMatchedCount = 0
  let joinCatalogCount = 0
  let timezoneAssumed = false

  if (playActivityHandles.length > 0) {
    // Track dominant UTC offset across non-zero rows so rows with UTC offset 0 don't misplace user
    const offsetCounts = new Map<number, number>()

    for (const h of playActivityHandles) {
      let headers: string[] | null = null
      let idxEventType = -1
      let idxSong = -1
      let idxAlbum = -1
      let idxContainerArtist = -1
      let idxDur = -1
      let idxMediaDur = -1
      let idxEndReason = -1
      let idxStartTs = -1
      let idxEndTs = -1
      let idxEventTs = -1
      let idxReceivedTs = -1
      let idxUtcOffset = -1
      let idxDeviceType = -1
      let idxBuild = -1
      let idxClientDev = -1
      let idxSourceType = -1
      let idxFeature = -1
      let idxContainerType = -1
      let idxSiri = -1
      let idxFormat = -1
      let idxShuffle = -1
      let idxRepeat = -1
      let idxAutoPlay = -1
      let idxOffline = -1
      let idxItemType = -1
      let idxStorefront = -1

      const parser = createCsvStreamParser((cols) => {
        if (!headers) {
          headers = cols.map((c) => c.trim())
          idxEventType = headers.indexOf("Event Type")
          idxSong = headers.indexOf("Song Name")
          idxAlbum = headers.indexOf("Album Name")
          idxContainerArtist = headers.indexOf("Container Artist Name")
          idxDur = headers.indexOf("Play Duration Milliseconds")
          idxMediaDur = headers.indexOf("Media Duration In Milliseconds")
          idxEndReason = headers.indexOf("End Reason Type")
          idxStartTs = headers.indexOf("Event Start Timestamp")
          idxEndTs = headers.indexOf("Event End Timestamp")
          idxEventTs = headers.indexOf("Event Timestamp")
          idxReceivedTs = headers.indexOf("Event Received Timestamp")
          idxUtcOffset = headers.indexOf("UTC Offset In Seconds")
          idxDeviceType = headers.indexOf("Device Type")
          idxBuild = headers.indexOf("Build Version")
          idxClientDev = headers.indexOf("Client Device Name")
          idxSourceType = headers.indexOf("Source Type")
          idxFeature = headers.indexOf("Feature Name")
          idxContainerType = headers.indexOf("Container Type")
          idxSiri = headers.indexOf("Siri Request")
          idxFormat = headers.indexOf("Provided Playback Format")
          idxShuffle = headers.indexOf("Shuffle Play")
          idxRepeat = headers.indexOf("Repeat Play")
          idxAutoPlay = headers.indexOf("Auto Play")
          idxOffline = headers.indexOf("Offline")
          idxItemType = headers.indexOf("Item Type")
          idxStorefront = headers.indexOf("Store Front Name")
          return
        }

        playActivityRows += 1
        const eventType = idxEventType >= 0 ? (cols[idxEventType] ?? "").trim() : "PLAY_END"
        if (eventType !== "PLAY_END" && eventType !== "LYRIC_DISPLAY") {
          return // Strictly skip PLAY_START to avoid 0ms row inflation!
        }

        const startStr = (cols[idxStartTs] ?? "").trim()
        const endStr = (cols[idxEndTs] ?? "").trim()
        const rawTs = startStr || endStr || (cols[idxEventTs] ?? "").trim() || (cols[idxReceivedTs] ?? "").trim()
        const utcMs = Date.parse(rawTs)
        if (!Number.isFinite(utcMs)) return

        const durMs = Math.max(0, Math.round(Number(cols[idxDur] ?? 0) || 0))
        const song = (cols[idxSong] ?? "").trim()
        const album = (cols[idxAlbum] ?? "").trim()
        const rawOff = Number(cols[idxUtcOffset] ?? "")
        const hasValidOff = Number.isFinite(rawOff) && rawOff !== 0
        if (hasValidOff) {
          offsetCounts.set(rawOff, (offsetCounts.get(rawOff) ?? 0) + 1)
        }
        const effectiveOff = hasValidOff ? rawOff : browserUtcOffsetSec
        const local = computeLocalParts(utcMs, effectiveOff)

        const ymdStart = rawTs.slice(0, 10).replace(/-/g, "")
        const ymdEnd = (endStr || rawTs).slice(0, 10).replace(/-/g, "")
        const sl = song.toLowerCase()
        const sn = normalizeSongTitle(song)
        const al = album.toLowerCase()

        // 7-Tier Local Join to recover Artist Name + Apple Music Track ID
        let artist = ""
        let trackId = ""
        if (song) {
          artist =
            topKey(dtDateExact.get(`${ymdEnd}|${sl}`)) ||
            topKey(dtDateExact.get(`${ymdStart}|${sl}`)) ||
            (sn ? topKey(dtDateNorm.get(`${ymdEnd}|${sn}`)) || topKey(dtDateNorm.get(`${ymdStart}|${sn}`)) : "")
          if (!artist && durMs >= 5000) {
            const cands = dtDateDur.get(`${ymdEnd}|${durMs}`) ?? dtDateDur.get(`${ymdStart}|${durMs}`)
            if (cands && cands.length > 0) {
              artist = cands[0].artist
              trackId = cands[0].trackId
            }
          }
          if (!artist) {
            artist =
              topKey(dtGlobalExact.get(sl)) ||
              (sn ? topKey(dtGlobalNorm.get(sn)) : "") ||
              topKey(tphExact.get(sl)) ||
              (sn ? topKey(tphNorm.get(sn)) : "") ||
              (al ? libSongAlbum.get(`${sl}|${al}`) ?? "" : "") ||
              topKey(libExact.get(sl)) ||
              (sn ? topKey(libNorm.get(sn)) : "") ||
              (cols[idxContainerArtist] ?? "").trim()
          }
          if (!trackId) {
            trackId =
              (artist ? topKey(dtArtistSongTid.get(`${artist}|${sl}`)) : "") || topKey(dtSongTid.get(sl))
          }
        }

        if (eventType === "LYRIC_DISPLAY") {
          if (song) {
            lyrics.push({
              songName: song,
              artistName: artist || "Unknown Artist",
              durationMs: durMs,
              localDate: local.localDate,
              localYear: local.localYear,
              trackId: trackId || undefined,
            })
          }
          return
        }

        const itemType = (cols[idxItemType] ?? "").trim()
        const isNonCatalog = itemType === "AGGREGATE_NON_CATALOG_PLAY_TIME"
        if (song && !isNonCatalog) {
          joinCatalogCount += 1
          if (artist) joinMatchedCount += 1
        }

        const storefront = (cols[idxStorefront] ?? "").trim()
        if (storefront) storefrontCounts.set(storefront, (storefrontCounts.get(storefront) ?? 0) + 1)

        const mediaDur = Math.max(0, Math.round(Number(cols[idxMediaDur] ?? 0) || 0))
        const device = classifyDevice(
          cols[idxDeviceType] ?? "",
          cols[idxBuild] ?? "",
          cols[idxClientDev] ?? "",
          cols[idxSourceType] ?? "",
        )

        const repVal = (cols[idxRepeat] ?? "").trim().toUpperCase()

        plays.push({
          timestamp: utcMs,
          utcOffsetSeconds: effectiveOff,
          localYear: local.localYear,
          localMonth: local.localMonth,
          localDate: local.localDate,
          localWeekday: local.localWeekday,
          localHour: local.localHour,
          durationMs: durMs,
          mediaDurationMs: mediaDur > 0 ? mediaDur : undefined,
          songName: song,
          artistName: artist || "Unknown Artist",
          artistMatched: Boolean(artist),
          albumName: album,
          trackId: trackId || undefined,
          endReason: (cols[idxEndReason] ?? "").trim(),
          device,
          siri: (cols[idxSiri] ?? "").trim().toLowerCase() === "true",
          spatial: (cols[idxFormat] ?? "").trim().toUpperCase() === "SPATIAL",
          containerType: (cols[idxContainerType] ?? "").trim().toUpperCase() || "UNKNOWN",
          featureGroup: classifyFeatureGroup(cols[idxFeature] ?? ""),
          shuffle: (cols[idxShuffle] ?? "").trim().toUpperCase() === "SHUFFLE_ON",
          repeat: repVal === "REPEAT_ALL" || repVal === "REPEAT_ONE",
          autoPlay: (cols[idxAutoPlay] ?? "").trim().toUpperCase() === "AUTO_ON",
          offline: (cols[idxOffline] ?? "").trim().toLowerCase() === "true",
          isNonCatalog: isNonCatalog || undefined,
          storefront: storefront || undefined,
        })
      })

      let chunkCounter = 0
      await h.streamText((chunk) => {
        parser.push(chunk)
        chunkCounter += 1
        if (chunkCounter % 16 === 0) {
          const estPct = Math.min(90, 44 + Math.round((chunkCounter / 80) * 44))
          options.onProgress?.({
            progress: estPct,
            stage: "streaming",
            fileName: h.name,
            detail: `${playActivityRows.toLocaleString("en-US")} telemetry rows scanned…`,
          })
        }
      })
      parser.finish()
      await options.yieldStep?.()
    }
  } else {
    // Graceful Single-File Mode: Daily Tracks.csv alone (with UTC -> Local timezone conversion!)
    timezoneAssumed = true
    for (const raw of dailyTrackRaws) {
      if (!/^\d{8}$/.test(raw.ymd)) continue
      const y = Number(raw.ymd.slice(0, 4))
      const m = Number(raw.ymd.slice(4, 6))
      const d = Number(raw.ymd.slice(6, 8))
      const utcHour = raw.hours[0] ?? 12
      const utcMs = Date.UTC(y, m - 1, d, utcHour, 0, 0)
      const local = computeLocalParts(utcMs, browserUtcOffsetSec)
      const srcFirst = raw.sourceType.split(",")[0]?.trim() ?? ""
      const device = classifyDevice(srcFirst, "", "", "")
      const matched = Boolean(raw.artist && raw.artist !== "Unknown Artist")
      if (raw.song) {
        joinCatalogCount += 1
        if (matched) joinMatchedCount += 1
      }

      plays.push({
        timestamp: utcMs,
        utcOffsetSeconds: browserUtcOffsetSec,
        localYear: local.localYear,
        localMonth: local.localMonth,
        localDate: local.localDate,
        localWeekday: local.localWeekday,
        localHour: local.localHour,
        durationMs: raw.durationMs,
        songName: raw.song,
        artistName: raw.artist,
        artistMatched: matched,
        albumName: "",
        trackId: raw.trackId || undefined,
        endReason: raw.endReason,
        device,
        siri: false,
        spatial: false,
        containerType: "UNKNOWN",
        featureGroup: "other",
        shuffle: false,
        repeat: false,
        autoPlay: false,
        offline: false,
        storefront: raw.country || undefined,
        playCount: raw.playCount,
        skipCount: raw.skipCount,
      })
    }
  }

  if (plays.length === 0) {
    throw new AppleMusicImportError(
      "no_music_data",
      "zero_play_events",
      "The uploaded Apple Music export did not contain any valid playback events.",
    )
  }

  const dominantStorefront =
    Array.from(storefrontCounts.entries()).sort((a, b) => b[1] - a[1])[0]?.[0] || "United States"

  let format: AppleMusicImportSourceFormat = "multi_file"
  if (zipCount > 0 && playActivityHandles.length > 0) format = "full_zip"
  else if (playActivityHandles.length > 0 && dailyTracksHandles.length === 0) format = "play_activity_csv"
  else if (dailyTracksHandles.length > 0 && playActivityHandles.length === 0) format = "daily_tracks_csv"

  options.onProgress?.({ progress: 96, stage: "finalizing", detail: "Computing lifetime insights…" })

  return {
    plays,
    lyrics,
    genreSessions,
    favorites,
    subscriptions,
    firstSubscriptionDate,
    isSample: false,
    source: {
      format,
      fileCount: handles.length,
      playActivityRows,
      dailyTracksRows: dailyTracksRowCount,
      joinMatchedCount,
      joinCatalogCount,
      ignoredGameCenterPart2: flags.sawGameCenter || undefined,
      hasSubscriptionRoi: subscriptions.some((s) => s.price > 0),
      storefront: dominantStorefront,
      timezoneAssumed,
    },
  }
}

import type {
  ParsedSpotifyExport,
  SpotifyDataset,
  SpotifySourceFormat,
  SpotifyStream,
} from "./spotify-analysis.ts"
import { ZipReaderError, inspectZipArchive, readZipEntryUtf8, type ZipSource } from "./zip-reader.ts"

export const SPOTIFY_ZIP_LIMITS = {
  archiveBytes: 2 * 1024 * 1024 * 1024,
  fileCount: 50_000,
  entryBytes: 250 * 1024 * 1024,
  totalExtractedBytes: 1536 * 1024 * 1024,
} as const

export const SPOTIFY_EXCLUDED_FILE_PATTERN =
  /(?:^|\/)(?:spotify[\s_-]*)?technical[\s_-]*log|streaming[_-]?history[_-]?(?:video|podcast)/i

export const SPOTIFY_STREAMING_FILE_PATTERN =
  /(?:streaming[_-]?history(?:[_-]?(?:audio|music))?(?:[_-]?\d+|\b)|endsong)/i

const YOUTUBE_TAKEOUT_PATH_PATTERN =
  /(?:^|\/)takeout\/.*youtube|(?:^|\/)(?:watch|search)-history\.(?:json|html?)$|(?:^|\/)(?:再生履歴|検索履歴|wiedergabeverlauf|suchverlauf|historique-des-vid[^/]*|historial-de-reproducciones[^/]*)\.(?:json|html?)$/i

export interface SpotifyEmptyUploadSignals {
  hasYoutubeExport: boolean
  hasTechnicalLogs: boolean
  hasInvalidJson: boolean
  hasStreamingCandidate: boolean
  validJsonFiles: number
  hasZip: boolean
}

export type SpotifyEmptyUploadReason =
  | "youtube_export_in_spotify"
  | "technical_logs_only"
  | "invalid_json"
  | "no_match_in_zip"
  | "empty_records"

export type SpotifyEmptyUploadCode =
  | "incorrect_takeout_path"
  | "malformed_json"
  | "empty_history"

export interface SpotifyEmptyUploadClassification {
  code: SpotifyEmptyUploadCode
  reason: SpotifyEmptyUploadReason
}

export interface ExtractedSpotifyZip {
  extended: SpotifyStream[]
  standard: SpotifyStream[]
  recognizedFiles: number
  ignoredFiles: number
  diagnostics: SpotifyEmptyUploadSignals
}

export function isYoutubeTakeoutPath(path: string): boolean {
  return YOUTUBE_TAKEOUT_PATH_PATTERN.test(path.replace(/\\/g, "/"))
}

export function isYoutubeTakeoutJson(data: unknown): boolean {
  if (!Array.isArray(data)) return false
  const limit = Math.min(data.length, 5)
  for (let index = 0; index < limit; index += 1) {
    const entry = data[index]
    if (!isRecord(entry)) continue
    if (typeof entry.header === "string" && /youtube/i.test(entry.header)) return true
    if (typeof entry.titleUrl === "string" && /(?:youtube\.com|youtu\.be)/i.test(entry.titleUrl)) return true
  }
  return false
}

export function classifySpotifyEmptyUpload(
  signals: SpotifyEmptyUploadSignals,
): SpotifyEmptyUploadClassification {
  if (signals.hasYoutubeExport) {
    return { code: "incorrect_takeout_path", reason: "youtube_export_in_spotify" }
  }
  if (signals.hasInvalidJson && signals.validJsonFiles === 0) {
    return { code: "malformed_json", reason: "invalid_json" }
  }
  if (signals.hasTechnicalLogs && !signals.hasStreamingCandidate) {
    return { code: "empty_history", reason: "technical_logs_only" }
  }
  if (signals.hasZip && !signals.hasStreamingCandidate) {
    return { code: "empty_history", reason: "no_match_in_zip" }
  }
  return { code: "empty_history", reason: "empty_records" }
}

interface MergeSpotifyOptions {
  recognizedFiles: number
  ignoredFiles: number
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value)
}

function stringValue(value: unknown): string | undefined {
  if (typeof value !== "string") return undefined
  const normalized = value.trim()
  return normalized || undefined
}

function booleanValue(value: unknown): boolean | undefined {
  return typeof value === "boolean" ? value : undefined
}

function numberValue(value: unknown): number | undefined {
  if (typeof value !== "number" && typeof value !== "string") return undefined
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : undefined
}

function parseTimestamp(value: unknown): number | undefined {
  if (typeof value !== "string") return undefined

  // Spotify's standard export omits a timezone and uses a space separator.
  const normalized = /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}$/.test(value)
    ? `${value.replace(" ", "T")}:00Z`
    : value
  const timestamp = new Date(normalized).getTime()
  return Number.isFinite(timestamp) ? timestamp : undefined
}

function normalizeExtendedRecord(record: Record<string, unknown>): SpotifyStream | null {
  if (!("ts" in record) || !("ms_played" in record)) return null

  const timestamp = parseTimestamp(record.ts)
  const msPlayed = numberValue(record.ms_played)
  const artist = stringValue(record.master_metadata_album_artist_name)
  const track = stringValue(record.master_metadata_track_name)

  // Podcast episodes and audiobook chapters share the extended export schema.
  // The music analyzer intentionally keeps only records with track metadata.
  if (timestamp === undefined || msPlayed === undefined || !artist || !track) return null

  return {
    timestamp,
    msPlayed: Math.max(0, msPlayed),
    artist,
    track,
    album: stringValue(record.master_metadata_album_album_name),
    trackUri: stringValue(record.spotify_track_uri),
    platform: stringValue(record.platform),
    reasonStart: stringValue(record.reason_start),
    reasonEnd: stringValue(record.reason_end),
    shuffle: booleanValue(record.shuffle),
    skipped: booleanValue(record.skipped),
    offline: booleanValue(record.offline),
    source: "extended",
  }
}

function normalizeStandardRecord(record: Record<string, unknown>): SpotifyStream | null {
  if (!("endTime" in record) || !("msPlayed" in record)) return null

  const timestamp = parseTimestamp(record.endTime)
  const msPlayed = numberValue(record.msPlayed)
  const artist = stringValue(record.artistName)
  const track = stringValue(record.trackName)
  if (timestamp === undefined || msPlayed === undefined || !artist || !track) return null

  return {
    timestamp,
    msPlayed: Math.max(0, msPlayed),
    artist,
    track,
    source: "standard",
  }
}

export function parseSpotifyExport(data: unknown): ParsedSpotifyExport {
  const records = Array.isArray(data)
    ? data
    : isRecord(data) && Array.isArray(data.items)
      ? data.items
      : []

  const extended: SpotifyStream[] = []
  const standard: SpotifyStream[] = []

  records.forEach((value) => {
    if (!isRecord(value)) return

    const extendedStream = normalizeExtendedRecord(value)
    if (extendedStream) {
      extended.push(extendedStream)
      return
    }

    const standardStream = normalizeStandardRecord(value)
    if (standardStream) standard.push(standardStream)
  })

  return { extended, standard }
}

function appendStreams(target: SpotifyStream[], source: SpotifyStream[]): void {
  for (let index = 0; index < source.length; index += 1) {
    target.push(source[index])
  }
}

export async function extractSpotifyStreamsFromZip(source: ZipSource): Promise<ExtractedSpotifyZip> {
  const entries = await inspectZipArchive(source, SPOTIFY_ZIP_LIMITS)
  const nonMacEntries = entries.filter((entry) => !entry.name.startsWith("__MACOSX/"))
  let hasYoutubeExport = nonMacEntries.some((entry) => isYoutubeTakeoutPath(entry.name))
  const hasTechnicalLogs = nonMacEntries.some((entry) => SPOTIFY_EXCLUDED_FILE_PATTERN.test(entry.name))
  const jsonEntries = nonMacEntries.filter(
    (entry) =>
      entry.name.toLowerCase().endsWith(".json") &&
      !SPOTIFY_EXCLUDED_FILE_PATTERN.test(entry.name),
  )
  const likelyStreaming = jsonEntries.filter((entry) => SPOTIFY_STREAMING_FILE_PATTERN.test(entry.name))
  const hasStreamingCandidate = likelyStreaming.length > 0
  const candidates = hasStreamingCandidate ? likelyStreaming : jsonEntries

  const extended: SpotifyStream[] = []
  const standard: SpotifyStream[] = []
  let recognizedFiles = 0
  let ignoredFiles = entries.length - candidates.length
  let extractedBytes = 0
  let hasInvalidJson = false
  let validJsonFiles = 0

  if (hasYoutubeExport && !hasStreamingCandidate) {
    return {
      extended,
      standard,
      recognizedFiles,
      ignoredFiles: entries.length,
      diagnostics: {
        hasYoutubeExport: true,
        hasTechnicalLogs,
        hasInvalidJson: false,
        hasStreamingCandidate: false,
        validJsonFiles: 0,
        hasZip: true,
      },
    }
  }

  for (const entry of candidates) {
    if (entry.uncompressedSize > SPOTIFY_ZIP_LIMITS.entryBytes) {
      ignoredFiles += 1
      continue
    }
    extractedBytes += entry.uncompressedSize
    if (extractedBytes > SPOTIFY_ZIP_LIMITS.totalExtractedBytes) {
      throw new ZipReaderError(
        "memory_exhaustion",
        "The Spotify streaming-history files inside the ZIP exceed the local safety limit.",
        "entry_too_large",
      )
    }
    try {
      const text = await readZipEntryUtf8(source, entry, SPOTIFY_ZIP_LIMITS.entryBytes)
      let data: unknown
      try {
        data = JSON.parse(text)
      } catch {
        hasInvalidJson = true
        ignoredFiles += 1
        continue
      }
      validJsonFiles += 1
      if (!hasYoutubeExport && isYoutubeTakeoutJson(data)) {
        hasYoutubeExport = true
        ignoredFiles += 1
        continue
      }
      const parsed = parseSpotifyExport(data)
      if (parsed.extended.length + parsed.standard.length === 0) {
        ignoredFiles += 1
      } else {
        recognizedFiles += 1
        appendStreams(extended, parsed.extended)
        appendStreams(standard, parsed.standard)
      }
    } catch {
      ignoredFiles += 1
    }
  }

  return {
    extended,
    standard,
    recognizedFiles,
    ignoredFiles,
    diagnostics: {
      hasYoutubeExport,
      hasTechnicalLogs,
      hasInvalidJson,
      hasStreamingCandidate,
      validJsonFiles,
      hasZip: true,
    },
  }
}

export function mergeSpotifyStreams(
  extendedInput: SpotifyStream[],
  standardInput: SpotifyStream[],
  options: MergeSpotifyOptions,
): SpotifyDataset {
  const seenStreams = new Set<string>()
  const deduplicate = (streams: SpotifyStream[]) => streams.filter((stream) => {
    const identity = [
      stream.source,
      stream.timestamp,
      stream.msPlayed,
      stream.artist.toLocaleLowerCase(),
      stream.track.toLocaleLowerCase(),
      stream.album?.toLocaleLowerCase() || "",
      stream.trackUri || "",
      stream.platform?.toLocaleLowerCase() || "",
      stream.reasonStart?.toLocaleLowerCase() || "",
      stream.reasonEnd?.toLocaleLowerCase() || "",
      String(stream.shuffle),
      String(stream.skipped),
      String(stream.offline),
    ].join("|")
    if (seenStreams.has(identity)) return false
    seenStreams.add(identity)
    return true
  })
  const extended = deduplicate(extendedInput)
  const standard = deduplicate(standardInput)
  const duplicateRecordsOmitted = extendedInput.length + standardInput.length - extended.length - standard.length
  let retainedStandard = standard
  let overlapRecordsOmitted = 0

  // The standard export normally overlaps the complete extended export. Keep
  // standard records only when they extend beyond the imported extended range.
  if (extended.length > 0 && retainedStandard.length > 0) {
    const { firstExtended, lastExtended } = extended.reduce(
      (range, stream) => ({
        firstExtended: Math.min(range.firstExtended, stream.timestamp),
        lastExtended: Math.max(range.lastExtended, stream.timestamp),
      }),
      { firstExtended: Number.POSITIVE_INFINITY, lastExtended: Number.NEGATIVE_INFINITY },
    )
    retainedStandard = standard.filter(
      (stream) => stream.timestamp < firstExtended || stream.timestamp > lastExtended,
    )
    overlapRecordsOmitted = standard.length - retainedStandard.length
  }

  const streams = [...extended, ...retainedStandard].sort(
    (left, right) => left.timestamp - right.timestamp,
  )
  const format: SpotifySourceFormat =
    extended.length > 0 && retainedStandard.length > 0
      ? "mixed"
      : extended.length > 0
        ? "extended"
        : "standard"

  return {
    streams,
    source: {
      format,
      recognizedFiles: options.recognizedFiles,
      ignoredFiles: options.ignoredFiles,
      inputRecords: extendedInput.length + standardInput.length,
      retainedRecords: streams.length,
      extendedRecords: extended.length,
      standardRecords: retainedStandard.length,
      duplicateRecordsOmitted,
      overlapRecordsOmitted,
    },
  }
}

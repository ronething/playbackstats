import {
  ZipReaderError,
  inspectZipArchive,
  readZipEntryUtf8,
  type ZipEntry,
  type ZipReaderErrorReason,
  type ZipSource,
} from "./zip-reader.ts"

export const YOUTUBE_IMPORT_LIMITS = {
  jsonBytes: 250 * 1024 * 1024,
  archiveBytes: 4 * 1024 * 1024 * 1024,
  fileCount: 100_000,
  entryBytes: 250 * 1024 * 1024,
} as const

export type YoutubeInputFormat = "youtube_json" | "takeout_zip"
export type YoutubeImportErrorCode =
  | "html_format"
  | "unsupported_format"
  | "malformed_json"
  | "incorrect_takeout_path"
  | "empty_history"
  | "memory_exhaustion"
  | "browser_failure"

export type YoutubeImportErrorReason =
  | ZipReaderErrorReason
  | "html_file"
  | "html_in_zip"
  | "bad_extension"
  | "invalid_json"
  | "unsupported_json_root"
  | "no_history_collection"
  | "no_match_in_zip"
  | "empty_records"
  | "json_too_large"
  | "storage_quota"
  | "read_failed"

export interface ParsedYoutubeImport {
  records: Record<string, unknown>[]
  inputFormat: YoutubeInputFormat
}

export interface ImportErrorGuidance {
  title: string
  message: string
  action: string
}

const JSON_FILE_PATH = /\.json$/i
const HTML_FILE_PATH = /\.html?$/i
const WATCH_HISTORY_FILENAME =
  /(^|\/)(watch-history|wiedergabeverlauf|historique[-_\s]des[-_\s]vid[eé]os[-_\s]regard[eé]es|historial[-_\s]de[-_\s]reproducciones|cronologia[-_\s]di[-_\s]visualizzazione|hist[oó]rico[-_\s]de[-_\s](visualiza[cç][aã]o|exibi[cç][aã]o)|kijkgeschiedenis|historia[-_\s]ogl[aą]dania|история[-_\s]просмотров|izleme[-_\s]ge[cç]mi[sş]i|再生履歴|观看记录|觀看記錄|시청[-_\s]기록|histori[-_\s]tontonan)\.json$/i
const SEARCH_HISTORY_FILENAME =
  /(^|\/)(search-history|suchverlauf|historique[-_\s]des[-_\s]recherches|historial[-_\s]de[-_\s]b[uú]squedas|zoekgeschiedenis|検索履歴|搜索记录|검색[-_\s]기록|история[-_\s]поиска)\.json$/i
const WATCH_HISTORY_HTML_FILENAME =
  /(^|\/)(watch-history|wiedergabeverlauf|historique[^/]*|historial[-_\s]de[-_\s]reproducciones|cronologia[^/]*|hist[oó]rico[^/]*|kijkgeschiedenis|historia[-_\s]ogl[aą]dania|история[-_\s]просмотров|izleme[-_\s]ge[cç]mi[sş]i|再生履歴|观看记录|觀看記錄|시청[-_\s]기록|histori[-_\s]tontonan)\.html?$/i
const YOUTUBE_PATH = /(^|\/)[^/]*youtube[^/]*(\/|$)/i
const HISTORY_HINT_PATH = /(^|\/)[^/]*(youtube|history|verlauf|historique|historial|activity|актив|истор|履歴|记录)[^/]*(\/|$)/i

export class YoutubeImportError extends Error {
  readonly code: YoutubeImportErrorCode
  readonly reason: YoutubeImportErrorReason
  readonly hasHtmlInZip: boolean

  constructor(
    code: YoutubeImportErrorCode,
    message: string,
    options?: { hasHtmlInZip?: boolean; reason?: YoutubeImportErrorReason },
  ) {
    super(message)
    this.name = "YoutubeImportError"
    this.code = code
    this.reason = options?.reason ?? "read_failed"
    this.hasHtmlInZip = Boolean(options?.hasHtmlInZip)
  }
}

export const IMPORT_ERROR_GUIDANCE: Record<YoutubeImportErrorCode, ImportErrorGuidance> = {
  html_format: {
    title: "This export is in HTML format instead of JSON",
    message: "Google Takeout defaults to watch-history.html, which does not include structured JSON timestamps.",
    action: "In Google Takeout, open Multiple formats under YouTube and YouTube Music, switch history from HTML to JSON, then export again.",
  },
  unsupported_format: {
    title: "This file type is not supported",
    message: "Choose a Google Takeout viewing-history JSON file or the original Takeout ZIP archive.",
    action: "Use a .json or .zip file and keep the export unmodified.",
  },
  malformed_json: {
    title: "The history JSON is damaged",
    message: "The file could not be decoded as valid JSON.",
    action: "Download the Takeout export again, or choose the original ZIP so Playback Stats can locate the file.",
  },
  incorrect_takeout_path: {
    title: "YouTube watch history was not found",
    message: "This looks like a different export file, or the ZIP does not contain recognizable YouTube viewing history.",
    action: "In Takeout, include YouTube and YouTube Music history, then import the ZIP or its viewing-history JSON file.",
  },
  empty_history: {
    title: "No viewing records were found",
    message: "The selected history is empty or contains no supported YouTube viewing events.",
    action: "Check that watch history was enabled and that the export contains the dates you expect.",
  },
  memory_exhaustion: {
    title: "This export is too large to process safely",
    message: "The history file exceeds the local browser safety limit, or this device ran out of memory.",
    action: "Unzip the archive and select watch-history.json directly, close other tabs, or try a desktop browser.",
  },
  browser_failure: {
    title: "The browser could not read this export",
    message: "A local browser or storage operation failed before the dashboard was ready.",
    action: "Try again in an up-to-date browser. Your selected file was not uploaded.",
  },
}

function mapZipReaderError(error: unknown): YoutubeImportError {
  if (error instanceof YoutubeImportError) return error
  if (error instanceof ZipReaderError) {
    if (error.code === "invalid_utf8") {
      return new YoutubeImportError("malformed_json", error.message, { reason: error.reason })
    }
    return new YoutubeImportError(error.code, error.message, { reason: error.reason })
  }
  if (error instanceof RangeError) {
    return new YoutubeImportError("memory_exhaustion", "The browser ran out of memory while expanding the ZIP.", {
      reason: "out_of_memory",
    })
  }
  return new YoutubeImportError("unsupported_format", "A JSON entry in the ZIP could not be decompressed.", {
    reason: "inflate_failed",
  })
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value)
}

function containsYoutubeFields(record: Record<string, unknown>): boolean {
  return ["title", "titleUrl", "time", "subtitles", "header", "products"].some((key) => key in record)
}

export function parseYoutubeJson(text: string): ParsedYoutubeImport {
  let data: unknown
  try {
    data = JSON.parse(text)
  } catch (error) {
    if (error instanceof RangeError) {
      throw new YoutubeImportError("memory_exhaustion", "The browser ran out of memory while decoding the JSON.", {
        reason: "out_of_memory",
      })
    }
    throw new YoutubeImportError("malformed_json", "The selected file is not valid JSON.", {
      reason: "invalid_json",
    })
  }

  let candidate: unknown[] | undefined
  if (Array.isArray(data)) {
    candidate = data
  } else if (isRecord(data)) {
    const possibleCollections = [data.items, data.watchHistory, data.videos]
    candidate = possibleCollections.find(Array.isArray)
    if (!candidate) {
      throw new YoutubeImportError(
        "incorrect_takeout_path",
        "The selected JSON does not contain a supported YouTube watch-history collection.",
        { reason: "no_history_collection" },
      )
    }
  } else {
    throw new YoutubeImportError("unsupported_format", "The selected JSON has an unsupported root value.", {
      reason: "unsupported_json_root",
    })
  }

  const records = candidate.filter(isRecord)
  if (records.length === 0 || !records.some(containsYoutubeFields)) {
    throw new YoutubeImportError("empty_history", "No supported YouTube viewing records were found.", {
      reason: "empty_records",
    })
  }

  return { records, inputFormat: "youtube_json" }
}

export async function inspectTakeoutZip(source: ZipSource): Promise<ZipEntry[]> {
  try {
    return await inspectZipArchive(source, YOUTUBE_IMPORT_LIMITS)
  } catch (error) {
    throw mapZipReaderError(error)
  }
}

function isYoutubeWatchUrl(value: unknown): boolean {
  if (typeof value !== "string") return false

  try {
    const url = new URL(value)
    const hostname = url.hostname.toLowerCase().replace(/\.$/, "")
    if (hostname === "youtu.be") return url.pathname.length > 1
    if (hostname !== "youtube.com" && !hostname.endsWith(".youtube.com")) return false

    return url.pathname === "/watch"
      || url.pathname.startsWith("/shorts/")
      || url.pathname.startsWith("/live/")
  } catch {
    return false
  }
}

function hasWatchHistorySignal(record: Record<string, unknown>): boolean {
  if (isYoutubeWatchUrl(record.titleUrl)) return true
  if (!Array.isArray(record.subtitles)) return false

  return record.subtitles.some((subtitle) => {
    if (!isRecord(subtitle)) return false
    return (typeof subtitle.name === "string" && subtitle.name.trim().length > 0)
      || isYoutubeWatchUrl(subtitle.url)
  })
}

function looksLikeWatchHistory(text: string): boolean {
  try {
    const records = parseYoutubeJson(text).records
    let datedRecords = 0
    let watchRecords = 0

    for (const record of records) {
      if (typeof record.time !== "string" || !Number.isFinite(Date.parse(record.time))) continue
      datedRecords += 1
      if (hasWatchHistorySignal(record)) watchRecords += 1
    }

    return watchRecords > 0 && watchRecords * 2 >= datedRecords
  } catch {
    return false
  }
}

function archiveContainsYoutubeHtml(entries: ZipEntry[]): boolean {
  return entries.some(
    (entry) =>
      WATCH_HISTORY_HTML_FILENAME.test(entry.name) ||
      (YOUTUBE_PATH.test(entry.name) && HTML_FILE_PATH.test(entry.name)),
  )
}

function bySizeDesc(left: ZipEntry, right: ZipEntry): number {
  return right.uncompressedSize - left.uncompressedSize
}

export async function extractWatchHistoryJsonFromZip(source: ZipSource): Promise<string> {
  const entries = await inspectTakeoutZip(source)
  const jsonEntries = entries.filter(
    (entry) =>
      JSON_FILE_PATH.test(entry.name) &&
      !entry.name.startsWith("__MACOSX/") &&
      !SEARCH_HISTORY_FILENAME.test(entry.name),
  )

  // Tier 1: Exact watch-history filename (English and localized Takeout names).
  // Sorted largest-first so multi-channel or duplicate-folder archives pick the primary history.
  const exactEntries = jsonEntries
    .filter((entry) => WATCH_HISTORY_FILENAME.test(entry.name))
    .sort(bySizeDesc)

  if (exactEntries.length > 0) {
    let lastError: YoutubeImportError | undefined
    for (const entry of exactEntries) {
      try {
        return await readZipEntryUtf8(source, entry, YOUTUBE_IMPORT_LIMITS.entryBytes)
      } catch (error) {
        lastError = mapZipReaderError(error)
      }
    }
    if (lastError) throw lastError
  }

  // Tier 2: Other JSON files inside YouTube-named folders, then Tier 3: remaining JSON files.
  const exactNames = new Set(exactEntries.map((entry) => entry.name))
  const youtubeEntries = jsonEntries
    .filter((entry) => !exactNames.has(entry.name) && YOUTUBE_PATH.test(entry.name))
    .sort(bySizeDesc)
  const youtubeNames = new Set(youtubeEntries.map((entry) => entry.name))
  const fallbackEntries = jsonEntries
    .filter((entry) => !exactNames.has(entry.name) && !youtubeNames.has(entry.name))
    .sort((left, right) => {
      const leftHint = HISTORY_HINT_PATH.test(left.name) ? 1 : 0
      const rightHint = HISTORY_HINT_PATH.test(right.name) ? 1 : 0
      return rightHint - leftHint || right.uncompressedSize - left.uncompressedSize
    })

  let sawOversizedCandidate = false
  let firstReadError: YoutubeImportError | undefined

  for (const tier of [youtubeEntries, fallbackEntries]) {
    for (const entry of tier) {
      if (entry.uncompressedSize > YOUTUBE_IMPORT_LIMITS.entryBytes) {
        sawOversizedCandidate = true
        continue
      }
      try {
        const text = await readZipEntryUtf8(source, entry, YOUTUBE_IMPORT_LIMITS.entryBytes)
        if (looksLikeWatchHistory(text)) return text
      } catch (error) {
        const mapped = mapZipReaderError(error)
        if (!firstReadError) firstReadError = mapped
      }
    }
  }

  if (archiveContainsYoutubeHtml(entries)) {
    throw new YoutubeImportError(
      "html_format",
      "The archive contains YouTube history in HTML format instead of JSON.",
      { hasHtmlInZip: true, reason: "html_in_zip" },
    )
  }

  if (sawOversizedCandidate) {
    throw new YoutubeImportError(
      "memory_exhaustion",
      "The history JSON inside the ZIP exceeds the local size limit.",
      { reason: "entry_too_large" },
    )
  }

  if (firstReadError && youtubeEntries.length > 0) {
    throw firstReadError
  }

  throw new YoutubeImportError(
    "incorrect_takeout_path",
    "The archive does not contain recognizable YouTube viewing-history JSON.",
    { reason: "no_match_in_zip" },
  )
}

export function getYoutubeInputFormat(file: Pick<File, "name" | "type">): YoutubeInputFormat {
  const lowerName = file.name.toLowerCase()
  if (lowerName.endsWith(".zip")) return "takeout_zip"
  if (lowerName.endsWith(".json")) return "youtube_json"
  if (lowerName.endsWith(".html") || lowerName.endsWith(".htm")) {
    throw new YoutubeImportError(
      "html_format",
      "HTML history exports need to be re-exported as JSON in Google Takeout.",
      { reason: "html_file" },
    )
  }
  if (file.type === "application/zip" || file.type === "application/x-zip-compressed") return "takeout_zip"
  if (file.type === "application/json") return "youtube_json"
  if (file.type === "text/html") {
    throw new YoutubeImportError(
      "html_format",
      "HTML history exports need to be re-exported as JSON in Google Takeout.",
      { reason: "html_file" },
    )
  }
  throw new YoutubeImportError("unsupported_format", "Choose a JSON file or ZIP archive.", {
    reason: "bad_extension",
  })
}

export async function readYoutubeHistoryFile(file: File): Promise<ParsedYoutubeImport> {
  const inputFormat = getYoutubeInputFormat(file)
  const maximumBytes = inputFormat === "takeout_zip"
    ? YOUTUBE_IMPORT_LIMITS.archiveBytes
    : YOUTUBE_IMPORT_LIMITS.jsonBytes
  if (file.size > maximumBytes) {
    throw new YoutubeImportError(
      "memory_exhaustion",
      "The selected file exceeds the local processing limit.",
      { reason: inputFormat === "takeout_zip" ? "archive_too_large" : "json_too_large" },
    )
  }

  try {
    if (inputFormat === "takeout_zip") {
      // Pass the File Blob directly so inspectZipArchive/readZipEntryUtf8 slice only the
      // Central Directory and the single watch-history entry instead of loading the entire ZIP.
      const json = await extractWatchHistoryJsonFromZip(file)
      return { ...parseYoutubeJson(json), inputFormat }
    }
    return parseYoutubeJson(await file.text())
  } catch (error) {
    if (error instanceof YoutubeImportError) throw error
    if (error instanceof RangeError) {
      throw new YoutubeImportError("memory_exhaustion", "The browser ran out of memory while processing the export.", {
        reason: "out_of_memory",
      })
    }
    throw new YoutubeImportError("browser_failure", "The browser could not read the selected file.", {
      reason: "read_failed",
    })
  }
}

export function asYoutubeImportError(error: unknown): YoutubeImportError {
  if (error instanceof YoutubeImportError) return error
  if (error instanceof RangeError) {
    return new YoutubeImportError("memory_exhaustion", "The browser ran out of memory while processing the export.", {
      reason: "out_of_memory",
    })
  }
  return new YoutubeImportError("browser_failure", "An unexpected browser error interrupted processing.", {
    reason: "read_failed",
  })
}

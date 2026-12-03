import {
  YoutubeHtmlStreamParser,
  parseYoutubeHtml,
  type YoutubeHtmlParseResult,
} from "./youtube-html-parser.ts"
import {
  ZipReaderError,
  inspectZipArchive,
  readZipEntryUtf8,
  streamZipEntryUtf8,
  type ZipEntry,
  type ZipReaderErrorReason,
  type ZipSource,
} from "./zip-reader.ts"

export const YOUTUBE_IMPORT_LIMITS = {
  jsonBytes: 250 * 1024 * 1024,
  htmlBytes: 512 * 1024 * 1024,
  archiveBytes: 4 * 1024 * 1024 * 1024,
  fileCount: 100_000,
  entryBytes: 250 * 1024 * 1024,
  htmlEntryBytes: 512 * 1024 * 1024,
} as const

const FILE_STREAM_SLICE_BYTES = 2 * 1024 * 1024

export type YoutubeInputFormat = "youtube_json" | "youtube_html" | "takeout_zip"
export type YoutubeSourceFormat = "json" | "html"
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
  | "html_unparsed_dates"
  | "bad_extension"
  | "folder_drop"
  | "invalid_json"
  | "unsupported_json_root"
  | "no_history_collection"
  | "no_match_in_zip"
  | "empty_records"
  | "json_too_large"
  | "html_too_large"
  | "storage_quota"
  | "read_failed"

export interface ParsedYoutubeImport {
  records: Record<string, unknown>[]
  inputFormat: YoutubeInputFormat
  sourceFormat: YoutubeSourceFormat
}

export interface ImportErrorGuidance {
  title: string
  message: string
  action: string
}

const JSON_FILE_PATH = /\.json$/i
const HTML_FILE_PATH = /\.html?$/i
const ARCHIVE_BROWSER_HTML = /(^|\/)archive_browser\.html?$/i

const WATCH_HISTORY_BASENAME =
  "(?:watch-history|wiedergabeverlauf|historique[-_\\s]des[-_\\s]vid[eé]os[-_\\s]regard[eé]es|historial[-_\\s]de[-_\\s]reproducciones|cronologia[-_\\s]di[-_\\s]visualizzazione|hist[oó]rico[-_\\s]de[-_\\s](?:visualiza[cç][aã]o|exibi[cç][aã]o)|kijkgeschiedenis|historia[-_\\s]ogl[aą]dania|история[-_\\s]просмотров|історія[-_\\s]переглядів|izleme[-_\\s]ge[cç]mi[sş]i|再生履歴|观看记录|觀看記錄|시청[-_\\s]기록|(?:histori|riwayat)[-_\\s]tontonan|megtekint[eé]si[-_\\s]el[oő]zm[eé]nyek|ιστορικ[oό][-_\\s]παρακολο[uυ]θησης|katseluhistoria|seerlogg|visningslogg|istoricul[-_\\s]vizion[aă]rilor|historie[-_\\s]sledov[aá]n[ií])"

const SEARCH_HISTORY_BASENAME =
  "(?:search-history|suchverlauf|historique[-_\\s]des[-_\\s]recherches|historial[-_\\s]de[-_\\s]b[uú]squedas|cronologia[-_\\s]delle[-_\\s]ricerche|hist[oó]rico[-_\\s]de[-_\\s]pesquisa|zoekgeschiedenis|historia[-_\\s]wyszukiwania|история[-_\\s]поиска|історія[-_\\s]пошуку|arama[-_\\s]ge[cç]mi[sş]i|検索履歴|搜索记录|搜尋記錄|검색[-_\\s]기록|hakuhistoria|keres[eé]si[-_\\s]el[oő]zm[eé]nyek|s[oøö]kelogg|s[oö]khistorik)"

const WATCH_HISTORY_FILENAME = new RegExp(`(^|/)${WATCH_HISTORY_BASENAME}\\.json$`, "i")
const WATCH_HISTORY_HTML_FILENAME = new RegExp(`(^|/)${WATCH_HISTORY_BASENAME}\\.html?$`, "i")
const SEARCH_HISTORY_FILENAME = new RegExp(`(^|/)${SEARCH_HISTORY_BASENAME}\\.(?:json|html?)$`, "i")
const YOUTUBE_PATH = /(^|\/)[^/]*youtube[^/]*(\/|$)/i
const HISTORY_HINT_PATH =
  /(^|\/)[^/]*(youtube|history|verlauf|historique|historial|cronologia|hist[oó]rico|geschiedenis|historia|activity|актив|истор|істор|履歴|记录|記錄|기록)[^/]*(\/|$)/i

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
    title: "We could not read the timestamps in this HTML export",
    message: "Google Takeout HTML exports use localized dates, and this file's date format could not be recognized reliably.",
    action: "In Google Takeout, open Multiple formats under YouTube and YouTube Music, switch history from HTML to JSON, then export again.",
  },
  unsupported_format: {
    title: "This file type is not supported",
    message: "Choose a Google Takeout ZIP archive, watch-history.json, or watch-history.html file.",
    action: "Use a .zip, .json, or .html file (if you unzipped Takeout into a folder, pick the file inside it or upload the original .zip).",
  },
  malformed_json: {
    title: "The history JSON is damaged",
    message: "The file could not be decoded as valid JSON.",
    action: "Download the Takeout export again, or choose the original ZIP so Playback Stats can locate the file.",
  },
  incorrect_takeout_path: {
    title: "YouTube watch history was not found",
    message: "This looks like a different export file, or the ZIP does not contain recognizable YouTube viewing history.",
    action: "In Takeout, include YouTube and YouTube Music history, then import the ZIP or its watch-history file.",
  },
  empty_history: {
    title: "No viewing records were found",
    message: "The selected history is empty or contains no supported YouTube viewing events.",
    action: "Check that watch history was enabled and that the export contains the dates you expect.",
  },
  memory_exhaustion: {
    title: "This export is too large to process safely",
    message: "The history file exceeds the local browser safety limit, or this device ran out of memory.",
    action: "Unzip the archive and select watch-history.json or watch-history.html directly, close other tabs, or try a desktop browser.",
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
  return new YoutubeImportError("unsupported_format", "An entry in the ZIP could not be decompressed.", {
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

  return { records, inputFormat: "youtube_json", sourceFormat: "json" }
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

function hasWatchHistoryRecords(records: Record<string, unknown>[]): boolean {
  let datedRecords = 0
  let watchRecords = 0

  for (const record of records) {
    if (typeof record.time !== "string" || !Number.isFinite(Date.parse(record.time))) continue
    datedRecords += 1
    if (hasWatchHistorySignal(record)) watchRecords += 1
  }

  return watchRecords > 0 && watchRecords * 2 >= datedRecords
}

function looksLikeWatchHistory(text: string): boolean {
  try {
    return hasWatchHistoryRecords(parseYoutubeJson(text).records)
  } catch {
    return false
  }
}

function validateParsedHtml(
  result: YoutubeHtmlParseResult,
  options: { inputFormat: YoutubeInputFormat; hasHtmlInZip: boolean },
): ParsedYoutubeImport {
  if (result.records.length > 0) {
    const hasAnyUrl = result.records.some((record) => typeof record.titleUrl === "string")
    if (!hasAnyUrl || hasWatchHistoryRecords(result.records)) {
      return {
        records: result.records,
        inputFormat: options.inputFormat,
        sourceFormat: "html",
      }
    }
    throw new YoutubeImportError(
      "incorrect_takeout_path",
      "The selected HTML file does not appear to be YouTube viewing history.",
      { hasHtmlInZip: options.hasHtmlInZip, reason: "no_history_collection" },
    )
  }

  if (result.totalCards > 0) {
    throw new YoutubeImportError(
      "html_format",
      "The localized timestamps in this Google Takeout HTML export could not be parsed.",
      { hasHtmlInZip: options.hasHtmlInZip, reason: "html_unparsed_dates" },
    )
  }

  throw new YoutubeImportError(
    "incorrect_takeout_path",
    "The selected HTML file does not contain Google Takeout YouTube viewing history.",
    { hasHtmlInZip: options.hasHtmlInZip, reason: "no_history_collection" },
  )
}

export function parseYoutubeHtmlExport(text: string): ParsedYoutubeImport {
  return validateParsedHtml(parseYoutubeHtml(text), {
    inputFormat: "youtube_html",
    hasHtmlInZip: false,
  })
}

function bySizeDesc(left: ZipEntry, right: ZipEntry): number {
  return right.uncompressedSize - left.uncompressedSize
}

async function parseHtmlZipEntry(source: ZipSource, entry: ZipEntry): Promise<YoutubeHtmlParseResult> {
  const parser = new YoutubeHtmlStreamParser()
  await streamZipEntryUtf8(
    source,
    entry,
    (chunk) => parser.push(chunk),
    YOUTUBE_IMPORT_LIMITS.htmlEntryBytes,
  )
  return parser.finish()
}

export async function extractWatchHistoryFromZip(source: ZipSource): Promise<ParsedYoutubeImport> {
  const entries = await inspectTakeoutZip(source)
  const jsonEntries = entries.filter(
    (entry) =>
      JSON_FILE_PATH.test(entry.name) &&
      !entry.name.startsWith("__MACOSX/") &&
      !SEARCH_HISTORY_FILENAME.test(entry.name),
  )

  // Tier 1: Exact watch-history.json (English and localized Takeout names).
  // Sorted largest-first so multi-channel or duplicate-folder archives pick the primary history.
  const exactJsonEntries = jsonEntries
    .filter((entry) => WATCH_HISTORY_FILENAME.test(entry.name))
    .sort(bySizeDesc)

  let firstReadError: YoutubeImportError | undefined
  if (exactJsonEntries.length > 0) {
    for (const entry of exactJsonEntries) {
      try {
        const text = await readZipEntryUtf8(source, entry, YOUTUBE_IMPORT_LIMITS.entryBytes)
        return { ...parseYoutubeJson(text), inputFormat: "takeout_zip" }
      } catch (error) {
        firstReadError = mapZipReaderError(error)
      }
    }
    if (firstReadError) throw firstReadError
  }

  // Tier 2: Other JSON files inside YouTube-named folders, then remaining JSON files.
  const exactJsonNames = new Set(exactJsonEntries.map((entry) => entry.name))
  const youtubeJsonEntries = jsonEntries
    .filter((entry) => !exactJsonNames.has(entry.name) && YOUTUBE_PATH.test(entry.name))
    .sort(bySizeDesc)
  const youtubeJsonNames = new Set(youtubeJsonEntries.map((entry) => entry.name))
  const fallbackJsonEntries = jsonEntries
    .filter((entry) => !exactJsonNames.has(entry.name) && !youtubeJsonNames.has(entry.name))
    .sort((left, right) => {
      const leftHint = HISTORY_HINT_PATH.test(left.name) ? 1 : 0
      const rightHint = HISTORY_HINT_PATH.test(right.name) ? 1 : 0
      return rightHint - leftHint || right.uncompressedSize - left.uncompressedSize
    })

  let sawOversizedCandidate = false
  for (const tier of [youtubeJsonEntries, fallbackJsonEntries]) {
    for (const entry of tier) {
      if (entry.uncompressedSize > YOUTUBE_IMPORT_LIMITS.entryBytes) {
        sawOversizedCandidate = true
        continue
      }
      try {
        const text = await readZipEntryUtf8(source, entry, YOUTUBE_IMPORT_LIMITS.entryBytes)
        if (looksLikeWatchHistory(text)) {
          return { ...parseYoutubeJson(text), inputFormat: "takeout_zip" }
        }
      } catch (error) {
        const mapped = mapZipReaderError(error)
        if (!firstReadError) firstReadError = mapped
      }
    }
  }

  // Tier 3 & 4: Google Takeout HTML watch history (streamed directly from the ZIP).
  const htmlEntries = entries.filter(
    (entry) =>
      HTML_FILE_PATH.test(entry.name) &&
      !entry.name.startsWith("__MACOSX/") &&
      !ARCHIVE_BROWSER_HTML.test(entry.name) &&
      !SEARCH_HISTORY_FILENAME.test(entry.name),
  )

  const exactHtmlEntries = htmlEntries
    .filter((entry) => WATCH_HISTORY_HTML_FILENAME.test(entry.name))
    .sort(bySizeDesc)

  let sawUnparsedHtmlDates = false
  if (exactHtmlEntries.length > 0) {
    let lastHtmlError: YoutubeImportError | undefined
    for (const entry of exactHtmlEntries) {
      try {
        const parsed = await parseHtmlZipEntry(source, entry)
        if (parsed.records.length > 0) {
          return {
            records: parsed.records,
            inputFormat: "takeout_zip",
            sourceFormat: "html",
          }
        }
        if (parsed.totalCards > 0) {
          sawUnparsedHtmlDates = true
        }
      } catch (error) {
        lastHtmlError = mapZipReaderError(error)
      }
    }
    if (sawUnparsedHtmlDates) {
      throw new YoutubeImportError(
        "html_format",
        "The localized timestamps in this Google Takeout HTML archive could not be parsed.",
        { hasHtmlInZip: true, reason: "html_unparsed_dates" },
      )
    }
    if (lastHtmlError) throw lastHtmlError
  }

  const exactHtmlNames = new Set(exactHtmlEntries.map((entry) => entry.name))
  const youtubeHtmlEntries = htmlEntries
    .filter((entry) => !exactHtmlNames.has(entry.name) && YOUTUBE_PATH.test(entry.name))
    .sort(bySizeDesc)
  const youtubeHtmlNames = new Set(youtubeHtmlEntries.map((entry) => entry.name))
  const fallbackHtmlEntries = htmlEntries
    .filter((entry) => !exactHtmlNames.has(entry.name) && !youtubeHtmlNames.has(entry.name))
    .sort((left, right) => {
      const leftHint = HISTORY_HINT_PATH.test(left.name) ? 1 : 0
      const rightHint = HISTORY_HINT_PATH.test(right.name) ? 1 : 0
      return rightHint - leftHint || right.uncompressedSize - left.uncompressedSize
    })

  for (const tier of [youtubeHtmlEntries, fallbackHtmlEntries]) {
    for (const entry of tier) {
      if (entry.uncompressedSize > YOUTUBE_IMPORT_LIMITS.htmlEntryBytes) {
        sawOversizedCandidate = true
        continue
      }
      try {
        const parsed = await parseHtmlZipEntry(source, entry)
        if (parsed.records.length > 0 && hasWatchHistoryRecords(parsed.records)) {
          return {
            records: parsed.records,
            inputFormat: "takeout_zip",
            sourceFormat: "html",
          }
        }
        if (parsed.totalCards > 0 && parsed.records.length === 0) {
          sawUnparsedHtmlDates = true
        }
      } catch (error) {
        const mapped = mapZipReaderError(error)
        if (!firstReadError) firstReadError = mapped
      }
    }
  }

  if (sawUnparsedHtmlDates) {
    throw new YoutubeImportError(
      "html_format",
      "The localized timestamps in this Google Takeout HTML archive could not be parsed.",
      { hasHtmlInZip: true, reason: "html_unparsed_dates" },
    )
  }

  if (sawOversizedCandidate) {
    throw new YoutubeImportError(
      "memory_exhaustion",
      "The history file inside the ZIP exceeds the local size limit.",
      { reason: "entry_too_large" },
    )
  }

  if (firstReadError && (youtubeJsonEntries.length > 0 || youtubeHtmlEntries.length > 0)) {
    throw firstReadError
  }

  throw new YoutubeImportError(
    "incorrect_takeout_path",
    "The archive does not contain recognizable YouTube viewing history.",
    { reason: "no_match_in_zip" },
  )
}

export async function extractWatchHistoryJsonFromZip(source: ZipSource): Promise<string> {
  const entries = await inspectTakeoutZip(source)
  const jsonEntries = entries.filter(
    (entry) =>
      JSON_FILE_PATH.test(entry.name) &&
      !entry.name.startsWith("__MACOSX/") &&
      !SEARCH_HISTORY_FILENAME.test(entry.name),
  )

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
  if (lowerName.endsWith(".html") || lowerName.endsWith(".htm")) return "youtube_html"
  if (file.type === "application/zip" || file.type === "application/x-zip-compressed") return "takeout_zip"
  if (file.type === "application/json") return "youtube_json"
  if (file.type === "text/html") return "youtube_html"
  throw new YoutubeImportError("unsupported_format", "Choose a ZIP archive, JSON file, or HTML file.", {
    reason: "bad_extension",
  })
}

export function getYoutubeFileSizeLimit(inputFormat: YoutubeInputFormat): number {
  if (inputFormat === "takeout_zip") return YOUTUBE_IMPORT_LIMITS.archiveBytes
  if (inputFormat === "youtube_html") return YOUTUBE_IMPORT_LIMITS.htmlBytes
  return YOUTUBE_IMPORT_LIMITS.jsonBytes
}

/**
 * Ranks a candidate file path inside an unzipped Takeout folder.
 * Higher positive values are preferred; 0 means ignore.
 */
export function rankYoutubeHistoryPath(path: string): number {
  const normalized = path.replaceAll("\\", "/")
  if (
    normalized.startsWith("__MACOSX/") ||
    ARCHIVE_BROWSER_HTML.test(normalized) ||
    SEARCH_HISTORY_FILENAME.test(normalized)
  ) {
    return 0
  }
  if (WATCH_HISTORY_FILENAME.test(normalized)) return 4
  if (WATCH_HISTORY_HTML_FILENAME.test(normalized)) return 3
  if (YOUTUBE_PATH.test(normalized) && JSON_FILE_PATH.test(normalized)) return 2
  if (YOUTUBE_PATH.test(normalized) && HTML_FILE_PATH.test(normalized)) return 1
  return 0
}

async function readYoutubeHtmlFileStreaming(file: Blob): Promise<ParsedYoutubeImport> {
  const parser = new YoutubeHtmlStreamParser()
  const decoder = new TextDecoder("utf-8", { fatal: false })

  for (let offset = 0; offset < file.size; offset += FILE_STREAM_SLICE_BYTES) {
    const slice = file.slice(offset, Math.min(file.size, offset + FILE_STREAM_SLICE_BYTES))
    const buffer = await slice.arrayBuffer()
    const text = decoder.decode(new Uint8Array(buffer), { stream: true })
    if (text) parser.push(text)
  }

  const trailing = decoder.decode()
  if (trailing) parser.push(trailing)

  return validateParsedHtml(parser.finish(), {
    inputFormat: "youtube_html",
    hasHtmlInZip: false,
  })
}

export async function readYoutubeHistoryFile(file: File): Promise<ParsedYoutubeImport> {
  const inputFormat = getYoutubeInputFormat(file)
  const maximumBytes = getYoutubeFileSizeLimit(inputFormat)
  if (file.size > maximumBytes) {
    const reason: YoutubeImportErrorReason =
      inputFormat === "takeout_zip"
        ? "archive_too_large"
        : inputFormat === "youtube_html"
          ? "html_too_large"
          : "json_too_large"
    throw new YoutubeImportError(
      "memory_exhaustion",
      "The selected file exceeds the local processing limit.",
      { reason },
    )
  }

  try {
    if (inputFormat === "takeout_zip") {
      // Pass the File Blob directly so inspectZipArchive/streamZipEntryUtf8 slice only the
      // Central Directory and the single watch-history entry instead of loading the entire ZIP.
      return await extractWatchHistoryFromZip(file)
    }
    if (inputFormat === "youtube_html") {
      return await readYoutubeHtmlFileStreaming(file)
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

import {
  ZipReaderError,
  inspectZipArchive,
  readZipEntryUtf8,
  type ZipEntry,
} from "./zip-reader.ts"

export const YOUTUBE_IMPORT_LIMITS = {
  jsonBytes: 100 * 1024 * 1024,
  archiveBytes: 100 * 1024 * 1024,
  fileCount: 5_000,
  entryBytes: 100 * 1024 * 1024,
  totalUncompressedBytes: 250 * 1024 * 1024,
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
const WATCH_HISTORY_FILENAME = /(^|\/)watch-history\.json$/i
const WATCH_HISTORY_HTML_FILENAME =
  /(^|\/)(watch-history|wiedergabeverlauf|historique[^/]*|再生履歴|观看记录|kijkgeschiedenis)\.html?$/i
const YOUTUBE_PATH = /(^|\/)[^/]*youtube[^/]*(\/|$)/i

export class YoutubeImportError extends Error {
  readonly code: YoutubeImportErrorCode
  readonly hasHtmlInZip: boolean

  constructor(code: YoutubeImportErrorCode, message: string, options?: { hasHtmlInZip?: boolean }) {
    super(message)
    this.name = "YoutubeImportError"
    this.code = code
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
    message: "The file or archive exceeds a local safety limit, or this browser ran out of memory.",
    action: "Create a smaller Takeout export, close other tabs, or use a desktop browser with more available memory.",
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
      return new YoutubeImportError("malformed_json", error.message)
    }
    return new YoutubeImportError(error.code, error.message)
  }
  if (error instanceof RangeError) {
    return new YoutubeImportError("memory_exhaustion", "The browser ran out of memory while expanding the ZIP.")
  }
  return new YoutubeImportError("unsupported_format", "A JSON entry in the ZIP could not be decompressed.")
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
      throw new YoutubeImportError("memory_exhaustion", "The browser ran out of memory while decoding the JSON.")
    }
    throw new YoutubeImportError("malformed_json", "The selected file is not valid JSON.")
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
      )
    }
  } else {
    throw new YoutubeImportError("unsupported_format", "The selected JSON has an unsupported root value.")
  }

  const records = candidate.filter(isRecord)
  if (records.length === 0 || !records.some(containsYoutubeFields)) {
    throw new YoutubeImportError("empty_history", "No supported YouTube viewing records were found.")
  }

  return { records, inputFormat: "youtube_json" }
}

export function inspectTakeoutZip(bytes: Uint8Array): ZipEntry[] {
  try {
    return inspectZipArchive(bytes, YOUTUBE_IMPORT_LIMITS)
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

async function readZipEntryText(bytes: Uint8Array, entry: ZipEntry): Promise<string> {
  try {
    return await readZipEntryUtf8(bytes, entry)
  } catch (error) {
    throw mapZipReaderError(error)
  }
}

async function findWatchHistoryText(bytes: Uint8Array, entries: ZipEntry[]): Promise<string | undefined> {
  const matches: string[] = []
  for (const entry of entries) {
    const text = await readZipEntryText(bytes, entry)
    if (WATCH_HISTORY_FILENAME.test(entry.name) || looksLikeWatchHistory(text)) matches.push(text)
  }

  if (matches.length > 1) {
    throw new YoutubeImportError(
      "incorrect_takeout_path",
      "The archive contains multiple possible YouTube viewing-history JSON files.",
    )
  }
  return matches[0]
}

function archiveContainsYoutubeHtml(entries: ZipEntry[]): boolean {
  return entries.some(
    (entry) =>
      WATCH_HISTORY_HTML_FILENAME.test(entry.name) ||
      (YOUTUBE_PATH.test(entry.name) && HTML_FILE_PATH.test(entry.name)),
  )
}

export async function extractWatchHistoryJsonFromZip(bytes: Uint8Array): Promise<string> {
  const entries = inspectTakeoutZip(bytes)
  const jsonEntries = entries.filter((entry) => JSON_FILE_PATH.test(entry.name))
  const preferredEntries = jsonEntries.filter(
    (entry) => WATCH_HISTORY_FILENAME.test(entry.name) || YOUTUBE_PATH.test(entry.name),
  )
  const preferred = await findWatchHistoryText(bytes, preferredEntries)
  if (preferred) return preferred

  const preferredNames = new Set(preferredEntries.map((entry) => entry.name))
  const fallback = await findWatchHistoryText(
    bytes,
    jsonEntries.filter((entry) => !preferredNames.has(entry.name)),
  )
  if (fallback) return fallback

  if (archiveContainsYoutubeHtml(entries)) {
    throw new YoutubeImportError(
      "html_format",
      "The archive contains YouTube history in HTML format instead of JSON.",
      { hasHtmlInZip: true },
    )
  }

  throw new YoutubeImportError(
    "incorrect_takeout_path",
    "The archive does not contain recognizable YouTube viewing-history JSON.",
  )
}

export function getYoutubeInputFormat(file: Pick<File, "name" | "type">): YoutubeInputFormat {
  const lowerName = file.name.toLowerCase()
  if (lowerName.endsWith(".zip")) return "takeout_zip"
  if (lowerName.endsWith(".json")) return "youtube_json"
  if (lowerName.endsWith(".html") || lowerName.endsWith(".htm")) {
    throw new YoutubeImportError("html_format", "HTML history exports need to be re-exported as JSON in Google Takeout.")
  }
  if (file.type === "application/zip" || file.type === "application/x-zip-compressed") return "takeout_zip"
  if (file.type === "application/json") return "youtube_json"
  if (file.type === "text/html") {
    throw new YoutubeImportError("html_format", "HTML history exports need to be re-exported as JSON in Google Takeout.")
  }
  throw new YoutubeImportError("unsupported_format", "Choose a JSON file or ZIP archive.")
}

export async function readYoutubeHistoryFile(file: File): Promise<ParsedYoutubeImport> {
  const inputFormat = getYoutubeInputFormat(file)
  const maximumBytes = inputFormat === "takeout_zip"
    ? YOUTUBE_IMPORT_LIMITS.archiveBytes
    : YOUTUBE_IMPORT_LIMITS.jsonBytes
  if (file.size > maximumBytes) {
    throw new YoutubeImportError("memory_exhaustion", "The selected file exceeds the 100 MB limit.")
  }

  try {
    if (inputFormat === "takeout_zip") {
      const json = await extractWatchHistoryJsonFromZip(new Uint8Array(await file.arrayBuffer()))
      return { ...parseYoutubeJson(json), inputFormat }
    }
    return parseYoutubeJson(await file.text())
  } catch (error) {
    if (error instanceof YoutubeImportError) throw error
    if (error instanceof RangeError) {
      throw new YoutubeImportError("memory_exhaustion", "The browser ran out of memory while processing the export.")
    }
    throw new YoutubeImportError("browser_failure", "The browser could not read the selected file.")
  }
}

export function asYoutubeImportError(error: unknown): YoutubeImportError {
  if (error instanceof YoutubeImportError) return error
  if (error instanceof RangeError) {
    return new YoutubeImportError("memory_exhaustion", "The browser ran out of memory while processing the export.")
  }
  return new YoutubeImportError("browser_failure", "An unexpected browser error interrupted processing.")
}

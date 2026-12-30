import {
  classifyNetflixDevice,
  parseNetflixTitle,
  refineSeriesClassification,
  type NetflixBillingRecord,
  type NetflixDataset,
  type NetflixMyListItem,
  type NetflixWatchEvent,
} from "./netflix-analysis.ts"
import {
  ZipReaderError,
  inspectZipArchive,
  readZipEntryUtf8,
  streamZipEntryUtf8,
  type ZipEntry,
  type ZipLimits,
  type ZipSource,
} from "./zip-reader.ts"

export type NetflixImportErrorCode =
  | "unsupported_format"
  | "wrong_platform"
  | "no_netflix_data"
  | "memory_exhaustion"
  | "corrupt_archive"

export class NetflixImportError extends Error {
  readonly code: NetflixImportErrorCode
  readonly reason: string

  constructor(code: NetflixImportErrorCode, reason: string, message: string) {
    super(message)
    this.name = "NetflixImportError"
    this.code = code
    this.reason = reason
  }
}

export interface NetflixImportProgressEvent {
  progress: number
  stage: "unzipping" | "parsing" | "analyzing" | "finalizing"
  fileName?: string
  detail?: string
}

export interface NetflixFileEntryInput {
  file: Blob & { name?: string }
  path?: string
}

export interface NetflixFileBatchInput {
  entries: NetflixFileEntryInput[]
  timezoneOffsetMinutes?: number // JS Date.getTimezoneOffset(), e.g. -480 for UTC+8
}

export const NETFLIX_ZIP_LIMITS: ZipLimits = {
  archiveBytes: 2 * 1024 * 1024 * 1024, // 2GB safety cap
  fileCount: 8_000,
  entryBytes: 400 * 1024 * 1024, // 400MB ViewingActivity.csv cap
}

const SMALL_CSV_MAX_BYTES = 40 * 1024 * 1024

// Strict allowlist of files we ever read inside a Netflix privacy archive.
// Deliberately skips Clickstream.csv, IP_ADDRESSES, ACCOUNT, DEVICES, PAYMENT_METHODS, and MESSAGES.
type MatchedNetflixKind =
  | "viewing_activity"
  | "quick_history"
  | "billing_history"
  | "my_list"
  | "wrong_platform"

function normalizePath(path: string): string {
  return path.replace(/\\/g, "/").replace(/^\/+/, "")
}

export function classifyNetflixPath(rawPath: string): MatchedNetflixKind | null {
  const norm = normalizePath(rawPath)
  const lower = norm.toLowerCase()
  const base = lower.split("/").pop() ?? lower

  if (lower.includes("__macosx/") || base.startsWith("._")) return null

  // Wrong-platform detection so users dropping YouTube/Spotify/TikTok/Apple exports get instant guidance
  if (
    base === "watch-history.json" ||
    base === "watch-history.html" ||
    base.startsWith("streaming_history_") ||
    base.startsWith("streaminghistory_") ||
    base === "user_data_tiktok.json" ||
    base === "apple music play activity.csv"
  ) {
    return "wrong_platform"
  }

  if (base === "viewingactivity.csv" || lower.endsWith("/viewingactivity.csv")) {
    return "viewing_activity"
  }
  if (base === "billinghistory.csv" || lower.endsWith("/billinghistory.csv")) {
    return "billing_history"
  }
  if (base === "mylist.csv" || lower.endsWith("/mylist.csv")) {
    return "my_list"
  }
  if (
    base === "netflixviewinghistory.csv" ||
    (base.endsWith(".csv") &&
      (base.includes("netflix") || base.includes("viewinghistory") || base.includes("viewing_history")))
  ) {
    return "quick_history"
  }
  return null
}

/**
 * Lightweight RFC-4180 streaming CSV parser handling UTF-8 BOM, quoted commas,
 * escaped double quotes, and arbitrary chunk splits.
 */
export function createNetflixCsvStreamParser(onRow: (row: string[]) => void): {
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

/**
 * Parse Netflix GDPR Duration string ("HH:MM:SS" or "MM:SS") to exact integer seconds.
 */
export function parseNetflixDurationSeconds(raw: string): number {
  const trimmed = raw.trim()
  if (!trimmed) return 0
  const parts = trimmed.split(":").map((part) => Number(part))
  if (parts.some((n) => !Number.isFinite(n) || n < 0)) return 0
  if (parts.length === 3) return Math.round(parts[0] * 3600 + parts[1] * 60 + parts[2])
  if (parts.length === 2) return Math.round(parts[0] * 60 + parts[1])
  if (parts.length === 1) return Math.round(parts[0])
  return 0
}

/**
 * Convert a Netflix UTC Start Time ("YYYY-MM-DD HH:MM:SS" or ISO string) into
 * true local calendar fields using JS timezoneOffsetMinutes (e.g. -480 for UTC+8, 300 for UTC-5).
 */
export function parseNetflixUtcTimestamp(
  raw: string,
  timezoneOffsetMinutes: number,
): {
  localDate: string
  localYear: number
  localMonth: string
  localHour: number
  localWeekday: number // 0=Mon .. 6=Sun
  epochMs: number
} | null {
  const trimmed = raw.trim()
  if (!trimmed) return null
  const normalized = /^\d{4}-\d{2}-\d{2}\s+\d{2}:\d{2}/.test(trimmed)
    ? `${trimmed.replace(/\s+/, "T")}Z`
    : trimmed.endsWith("Z") || /[+-]\d{2}:?\d{2}$/.test(trimmed)
      ? trimmed
      : `${trimmed}Z`

  const utcMs = Date.parse(normalized)
  if (!Number.isFinite(utcMs)) return null

  const localMs = utcMs - timezoneOffsetMinutes * 60_000
  const d = new Date(localMs)
  const y = d.getUTCFullYear()
  const m = d.getUTCMonth() + 1
  const day = d.getUTCDate()
  const hour = d.getUTCHours()
  const weekday = (d.getUTCDay() + 6) % 7 // Mon=0 .. Sun=6
  const mm = String(m).padStart(2, "0")
  const dd = String(day).padStart(2, "0")

  return {
    localDate: `${y}-${mm}-${dd}`,
    localYear: y,
    localMonth: `${y}-${mm}`,
    localHour: hour,
    localWeekday: weekday,
    epochMs: utcMs,
  }
}

type SlashDateOrder = "MDY" | "DMY" | "YMD"

function expandYear(rawYear: number): number {
  if (rawYear >= 100) return rawYear
  return rawYear >= 70 ? 1900 + rawYear : 2000 + rawYear
}

/**
 * Auto-detect whether a Quick CSV Date column uses YYYY-MM-DD, YYYY/MM/DD,
 * DD.MM.YY (German/EU), DD/MM/YY (UK/FR/ES), or MM/DD/YY (US) across the whole column.
 */
export function detectQuickDateOrder(rawDates: string[]): { order: SlashDateOrder; label: string } {
  let ymdHits = 0
  let dotHits = 0
  let firstGt12 = 0
  let secondGt12 = 0

  for (const raw of rawDates) {
    const trimmed = raw.trim()
    if (!trimmed) continue
    if (/^\d{4}[-/.]\d{1,2}[-/.]\d{1,2}/.test(trimmed)) {
      ymdHits += 1
      continue
    }
    if (/^\d{1,2}\.\d{1,2}\.\d{2,4}$/.test(trimmed)) {
      dotHits += 1
    }
    const match = trimmed.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{2,4})$/)
    if (!match) continue
    const a = Number(match[1])
    const b = Number(match[2])
    if (a > 12) firstGt12 += 1
    if (b > 12) secondGt12 += 1
  }

  if (ymdHits > 0 && ymdHits >= firstGt12 + secondGt12) {
    return { order: "YMD", label: "YYYY-MM-DD" }
  }
  if (firstGt12 > secondGt12) {
    return { order: "DMY", label: dotHits > 0 ? "DD.MM.YY" : "DD/MM/YY" }
  }
  if (secondGt12 > firstGt12) {
    return { order: "MDY", label: "MM/DD/YY" }
  }
  if (dotHits > 0) {
    return { order: "DMY", label: "DD.MM.YY" }
  }
  return { order: "MDY", label: "MM/DD/YY" }
}

export function parseQuickDateString(
  raw: string,
  order: SlashDateOrder,
): { localDate: string; localYear: number; localMonth: string; localWeekday: number; epochMs: number } | null {
  const trimmed = raw.trim()
  if (!trimmed) return null

  let y = 0
  let m = 0
  let d = 0

  const ymd = trimmed.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})/)
  if (ymd) {
    y = Number(ymd[1])
    m = Number(ymd[2])
    d = Number(ymd[3])
  } else {
    const parts = trimmed.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{2,4})$/)
    if (!parts) return null
    const p1 = Number(parts[1])
    const p2 = Number(parts[2])
    const p3 = expandYear(Number(parts[3]))
    if (order === "DMY") {
      d = p1
      m = p2
      y = p3
    } else {
      m = p1
      d = p2
      y = p3
    }
  }

  if (m < 1 || m > 12 || d < 1 || d > 31 || y < 2005 || y > 2035) return null
  const epochMs = Date.UTC(y, m - 1, d, 12, 0, 0)
  const dateObj = new Date(epochMs)
  if (dateObj.getUTCMonth() + 1 !== m || dateObj.getUTCDate() !== d) return null

  const mm = String(m).padStart(2, "0")
  const dd = String(d).padStart(2, "0")
  return {
    localDate: `${y}-${mm}-${dd}`,
    localYear: y,
    localMonth: `${y}-${mm}`,
    localWeekday: (dateObj.getUTCDay() + 6) % 7,
    epochMs,
  }
}

function normalizeHeader(name: string): string {
  return name.trim().toLowerCase().replace(/[^a-z0-9\u3040-\u30ff\u4e00-\u9fff]+/g, "")
}

function isViewingActivityHeader(headers: string[]): boolean {
  const set = new Set(headers.map(normalizeHeader))
  return (set.has("starttime") && set.has("duration") && set.has("title")) || (set.has("profilename") && set.has("starttime"))
}

function isQuickHistoryHeader(headers: string[]): boolean {
  if (headers.length < 2 || headers.length > 4) return false
  const set = new Set(headers.map(normalizeHeader))
  const hasTitle =
    set.has("title") || set.has("titel") || set.has("titre") || set.has("titulo") || set.has("タイトル")
  const hasDate =
    set.has("date") || set.has("datum") || set.has("fecha") || set.has("日付")
  return hasTitle && hasDate
}

function parseViewingActivityCsv(
  feedCsv: (onRow: (row: string[]) => void) => Promise<void>,
  timezoneOffsetMinutes: number,
): Promise<{
  events: Array<NetflixWatchEvent & { _colonPrefix?: string | null }>
  rawRows: number
  skippedRows: number
  supplementalRows: number
  profiles: Set<string>
}> {
  return (async () => {
    let headerMap: Record<string, number> | null = null
    let rawRows = 0
    let skippedRows = 0
    let supplementalRows = 0
    const profiles = new Set<string>()
    const events: Array<NetflixWatchEvent & { _colonPrefix?: string | null }> = []

    await feedCsv((row) => {
      if (!headerMap) {
        headerMap = {}
        row.forEach((col, idx) => {
          headerMap![normalizeHeader(col)] = idx
        })
        return
      }

      rawRows += 1
      const get = (key: string) => {
        const idx = headerMap![key]
        return idx !== undefined ? (row[idx] ?? "").trim() : ""
      }

      const title = get("title")
      const startTime = get("starttime")
      if (!title || !startTime) {
        skippedRows += 1
        return
      }

      const parsedTime = parseNetflixUtcTimestamp(startTime, timezoneOffsetMinutes)
      if (!parsedTime) {
        skippedRows += 1
        return
      }

      const profileName = get("profilename") || "Default Profile"
      profiles.add(profileName)

      const durationSeconds = parseNetflixDurationSeconds(get("duration"))
      const attributes = get("attributes")
      let supplementalType = get("supplementalvideotype").toUpperCase()
      if (
        !supplementalType &&
        durationSeconds <= 15 &&
        /autoplayed:\s*user action:\s*none/i.test(attributes)
      ) {
        supplementalType = "AUTOPLAY_PREVIEW"
      }
      const isSupplemental = supplementalType.length > 0
      if (isSupplemental) supplementalRows += 1

      const deviceRaw = get("devicetype")
      const country = get("country")
      const parsedTitle = parseNetflixTitle(title)

      events.push({
        title,
        showTitle: parsedTitle.showTitle,
        seasonLabel: parsedTitle.seasonLabel,
        episodeTitle: parsedTitle.episodeTitle,
        isSeries: parsedTitle.isSeries,
        profileName,
        localDate: parsedTime.localDate,
        localYear: parsedTime.localYear,
        localMonth: parsedTime.localMonth,
        localHour: parsedTime.localHour,
        localWeekday: parsedTime.localWeekday,
        startEpochMs: parsedTime.epochMs,
        durationSeconds,
        hasDuration: true,
        hasTimeOfDay: true,
        supplementalType,
        isSupplemental,
        deviceCategory: classifyNetflixDevice(deviceRaw),
        deviceRaw,
        country,
        _colonPrefix: parsedTitle.colonPrefix,
      })
    })

    return { events, rawRows, skippedRows, supplementalRows, profiles }
  })()
}

function parseQuickHistoryCsvText(csvText: string): {
  events: Array<NetflixWatchEvent & { _colonPrefix?: string | null }>
  rawRows: number
  skippedRows: number
  dateFormatDetected: string
} {
  const rows: string[][] = []
  const parser = createNetflixCsvStreamParser((row) => rows.push(row))
  parser.push(csvText)
  parser.finish()

  if (rows.length < 2) {
    return { events: [], rawRows: 0, skippedRows: 0, dateFormatDetected: "unknown" }
  }

  const headers = rows[0].map(normalizeHeader)
  let titleIdx = headers.findIndex((h) =>
    ["title", "titel", "titre", "titulo", "タイトル"].includes(h),
  )
  let dateIdx = headers.findIndex((h) => ["date", "datum", "fecha", "日付"].includes(h))
  if (titleIdx < 0) titleIdx = 0
  if (dateIdx < 0) dateIdx = 1

  const rawDateStrings: string[] = []
  for (let i = 1; i < rows.length; i += 1) {
    const rawDate = (rows[i][dateIdx] ?? "").trim()
    if (rawDate) rawDateStrings.push(rawDate)
  }

  const { order, label } = detectQuickDateOrder(rawDateStrings)
  const events: Array<NetflixWatchEvent & { _colonPrefix?: string | null }> = []
  let rawRows = 0
  let skippedRows = 0

  for (let i = 1; i < rows.length; i += 1) {
    rawRows += 1
    const title = (rows[i][titleIdx] ?? "").trim()
    const rawDate = (rows[i][dateIdx] ?? "").trim()
    if (!title || !rawDate) {
      skippedRows += 1
      continue
    }
    const parsedDate = parseQuickDateString(rawDate, order)
    if (!parsedDate) {
      skippedRows += 1
      continue
    }
    const parsedTitle = parseNetflixTitle(title)
    events.push({
      title,
      showTitle: parsedTitle.showTitle,
      seasonLabel: parsedTitle.seasonLabel,
      episodeTitle: parsedTitle.episodeTitle,
      isSeries: parsedTitle.isSeries,
      profileName: "My Profile",
      localDate: parsedDate.localDate,
      localYear: parsedDate.localYear,
      localMonth: parsedDate.localMonth,
      localHour: 0,
      localWeekday: parsedDate.localWeekday,
      startEpochMs: parsedDate.epochMs,
      durationSeconds: 0,
      hasDuration: false,
      hasTimeOfDay: false,
      supplementalType: "",
      isSupplemental: false,
      deviceCategory: "OTHER",
      deviceRaw: "",
      country: "",
      _colonPrefix: parsedTitle.colonPrefix,
    })
  }

  return { events, rawRows, skippedRows, dateFormatDetected: label }
}

/**
 * Strictly extracts only settled subscription date, paid amount, and currency from
 * PAYMENT_AND_BILLING/BillingHistory.csv. Deliberately ignores card last-4, billing address,
 * payment token, and personal contact fields.
 */
function parseBillingHistoryCsvText(csvText: string): NetflixBillingRecord[] {
  const rows: string[][] = []
  const parser = createNetflixCsvStreamParser((row) => rows.push(row))
  parser.push(csvText)
  parser.finish()

  if (rows.length < 2) return []
  const headerMap: Record<string, number> = {}
  rows[0].forEach((col, idx) => {
    headerMap[normalizeHeader(col)] = idx
  })

  const dateIdx = headerMap.transactiondate ?? headerMap.date ?? -1
  const amountIdx = headerMap.grosssaleamt ?? headerMap.itempriceamt ?? headerMap.amount ?? -1
  const currencyIdx = headerMap.currency ?? -1
  const descriptionIdx = headerMap.description ?? -1
  const txnTypeIdx = headerMap.pmttxntype ?? -1
  const pmtStatusIdx = headerMap.pmtstatus ?? -1
  const finalResultIdx = headerMap.finalinvoiceresult ?? -1
  const periodStartIdx = headerMap.serviceperiodstartdate ?? -1
  const periodEndIdx = headerMap.serviceperiodenddate ?? -1

  if (dateIdx < 0 || amountIdx < 0) return []

  const extractIsoDate = (raw: string): string => {
    const trimmed = raw.trim()
    if (!trimmed) return ""
    const isoMatch = trimmed.match(/^(\d{4})-(\d{2})-(\d{2})/)
    if (isoMatch) return `${isoMatch[1]}-${isoMatch[2]}-${isoMatch[3]}`
    return parseQuickDateString(trimmed, "MDY")?.localDate ?? ""
  }

  const deduped = new Map<
    string,
    { record: NetflixBillingRecord; score: number }
  >()

  for (let i = 1; i < rows.length; i += 1) {
    const row = rows[i]
    const description = descriptionIdx >= 0 ? (row[descriptionIdx] ?? "").trim().toUpperCase() : ""
    // Netflix emits duplicate processor-level payment_transaction rows alongside SUBSCRIPTION invoices.
    if (description === "PAYMENT_TRANSACTION") continue

    const txnType = txnTypeIdx >= 0 ? (row[txnTypeIdx] ?? "").trim().toUpperCase() : ""
    if (
      txnType === "VALIDATE" ||
      txnType === "VERIFY" ||
      txnType === "INIT_SALE" ||
      txnType === "REFUND" ||
      txnType === "CREDIT" ||
      txnType === "CHARGEBACK"
    ) {
      continue
    }

    const pmtStatus = pmtStatusIdx >= 0 ? (row[pmtStatusIdx] ?? "").trim().toUpperCase() : ""
    if (
      pmtStatus === "DECLINED" ||
      pmtStatus === "FAILED" ||
      pmtStatus === "REVERSED" ||
      pmtStatus === "VOID" ||
      pmtStatus === "CANCELLED"
    ) {
      continue
    }

    const finalResult =
      finalResultIdx >= 0 ? (row[finalResultIdx] ?? "").trim().toUpperCase() : ""
    if (finalResultIdx >= 0) {
      if (finalResult !== "SETTLED" && finalResult !== "RECOVERY") continue
    } else if (
      pmtStatus &&
      pmtStatus !== "APPROVED" &&
      pmtStatus !== "SETTLED" &&
      pmtStatus !== "PAID" &&
      pmtStatus !== "COMPLETED"
    ) {
      continue
    }

    const rawAmount = (row[amountIdx] ?? "").trim().replace(/[^0-9.-]/g, "")
    const amount = Number(rawAmount)
    if (!Number.isFinite(amount) || amount <= 0) continue

    const dateStr = extractIsoDate(row[dateIdx] ?? "")
    if (!dateStr) continue

    const currency = (currencyIdx >= 0 ? row[currencyIdx] : "")?.trim().toUpperCase() || "USD"
    const periodStart = periodStartIdx >= 0 ? extractIsoDate(row[periodStartIdx] ?? "") : ""
    const periodEnd = periodEndIdx >= 0 ? extractIsoDate(row[periodEndIdx] ?? "") : ""

    // Dedupe same-cycle NEW+APPROVED or CHARGE+CAPTURE pairs emitted by Netflix GDPR exports.
    const dedupeKey = periodStart
      ? `${periodStart}|${periodEnd}|${description}|${currency}`
      : `${dateStr}|${description}|${amount}|${currency}`
    const score =
      (finalResult === "SETTLED" ? 2 : 1) + (pmtStatus === "APPROVED" ? 2 : 0)

    const existing = deduped.get(dedupeKey)
    if (!existing || score > existing.score) {
      deduped.set(dedupeKey, {
        score,
        record: {
          date: dateStr,
          year: Number(dateStr.slice(0, 4)),
          month: dateStr.slice(0, 7),
          amount,
          currency,
        },
      })
    }
  }
  return Array.from(deduped.values(), (entry) => entry.record)
}

function parseMyListCsvText(csvText: string): NetflixMyListItem[] {
  const rows: string[][] = []
  const parser = createNetflixCsvStreamParser((row) => rows.push(row))
  parser.push(csvText)
  parser.finish()

  if (rows.length < 2) return []
  const headerMap: Record<string, number> = {}
  rows[0].forEach((col, idx) => {
    headerMap[normalizeHeader(col)] = idx
  })

  const profileIdx = headerMap.profilename ?? -1
  const titleIdx = headerMap.titlename ?? headerMap.title ?? -1
  const dateIdx =
    headerMap.utctitleadddate ?? headerMap.utcaddeddate ?? headerMap.addeddate ?? headerMap.date ?? -1
  if (titleIdx < 0) return []

  const items: NetflixMyListItem[] = []
  for (let i = 1; i < rows.length; i += 1) {
    const title = (rows[i][titleIdx] ?? "").trim()
    if (!title) continue
    const rawDate = dateIdx >= 0 ? (rows[i][dateIdx] ?? "").trim() : ""
    const iso = rawDate.match(/^(\d{4}-\d{2}-\d{2})/)?.[1] ?? ""
    items.push({
      profileName: profileIdx >= 0 ? (rows[i][profileIdx] ?? "").trim() : "",
      title,
      addedDate: iso,
    })
  }
  return items
}

async function readBlobHeadText(blob: Blob, maxBytes = 4096): Promise<string> {
  const slice = blob.slice(0, maxBytes)
  const buf = await slice.arrayBuffer()
  return new TextDecoder("utf-8", { fatal: false }).decode(buf)
}

async function streamBlobUtf8(blob: Blob, onChunk: (chunk: string) => void): Promise<void> {
  if (typeof blob.stream === "function") {
    const reader = blob.stream().getReader()
    const decoder = new TextDecoder("utf-8", { fatal: false })
    try {
      while (true) {
        const { done, value } = await reader.read()
        if (done) break
        if (value) onChunk(decoder.decode(value, { stream: true }))
      }
      const tail = decoder.decode()
      if (tail) onChunk(tail)
      return
    } finally {
      reader.releaseLock()
    }
  }
  onChunk(await blob.text())
}

function detectFirstCsvRow(sampleText: string): string[] {
  let firstRow: string[] | null = null
  const parser = createNetflixCsvStreamParser((row) => {
    if (!firstRow) firstRow = row
  })
  parser.push(sampleText)
  parser.finish()
  return firstRow ?? []
}

interface CandidateCsvSource {
  kind: "viewing_activity" | "quick_history" | "billing_history" | "my_list"
  name: string
  zipSource?: ZipSource
  zipEntry?: ZipEntry
  blob?: Blob
}

export async function processNetflixFileBatch(
  input: NetflixFileBatchInput,
  options: {
    onProgress?: (event: NetflixImportProgressEvent) => void
    yieldStep?: () => Promise<void>
  } = {},
): Promise<NetflixDataset> {
  const tzOffset = input.timezoneOffsetMinutes ?? 0
  const emit = (event: NetflixImportProgressEvent) => options.onProgress?.(event)

  emit({ progress: 5, stage: "unzipping", detail: "Inspecting local Netflix files…" })

  const candidates: CandidateCsvSource[] = []
  let sawWrongPlatform = false

  for (const item of input.entries) {
    const rawName = item.path || item.file.name || "file"
    const lower = rawName.toLowerCase()

    if (lower.endsWith(".zip")) {
      let entries: ZipEntry[]
      try {
        entries = await inspectZipArchive(item.file, NETFLIX_ZIP_LIMITS)
      } catch (err) {
        if (err instanceof ZipReaderError) {
          throw new NetflixImportError("corrupt_archive", err.code, err.message)
        }
        throw new NetflixImportError("corrupt_archive", "zip_read_failed", "Could not open this ZIP archive.")
      }

      for (const entry of entries) {
        const kind = classifyNetflixPath(entry.name)
        if (!kind) continue
        if (kind === "wrong_platform") {
          sawWrongPlatform = true
          continue
        }
        candidates.push({
          kind,
          name: entry.name,
          zipSource: item.file,
          zipEntry: entry,
        })
      }
      continue
    }

    const pathKind = classifyNetflixPath(rawName)
    if (pathKind === "wrong_platform") {
      sawWrongPlatform = true
      continue
    }

    if (lower.endsWith(".csv") || pathKind !== null) {
      let resolvedKind = pathKind
      if (!resolvedKind) {
        // Content-sniff CSV headers so renamed files like "history-2026.csv" work seamlessly
        const head = await readBlobHeadText(item.file)
        const headers = detectFirstCsvRow(head)
        if (isViewingActivityHeader(headers)) {
          resolvedKind = "viewing_activity"
        } else if (isQuickHistoryHeader(headers)) {
          resolvedKind = "quick_history"
        }
      }
      if (resolvedKind) {
        candidates.push({
          kind: resolvedKind,
          name: rawName,
          blob: item.file,
        })
      }
    }
  }

  const viewingActivity = candidates.find((c) => c.kind === "viewing_activity")
  const quickHistory = candidates.find((c) => c.kind === "quick_history")
  const billingHistory = candidates.find((c) => c.kind === "billing_history")
  const myList = candidates.find((c) => c.kind === "my_list")

  if (!viewingActivity && !quickHistory) {
    if (sawWrongPlatform) {
      throw new NetflixImportError(
        "wrong_platform",
        "non_netflix_export",
        "This looks like an export from another platform (YouTube, Spotify, TikTok, or Apple Music). Drop your NetflixViewingHistory.csv or Netflix GDPR ZIP (ViewingActivity.csv) here.",
      )
    }
    throw new NetflixImportError(
      "no_netflix_data",
      "missing_netflix_csv",
      "No Netflix viewing history found. Drop either your 1-click NetflixViewingHistory.csv or your official Netflix privacy ZIP containing CONTENT_INTERACTION/ViewingActivity.csv.",
    )
  }

  const usedFileNames: string[] = []
  let billingRecords: NetflixBillingRecord[] = []
  let myListItems: NetflixMyListItem[] = []

  const readSmallCandidateText = async (src: CandidateCsvSource): Promise<string> => {
    if (src.zipSource && src.zipEntry) {
      if (src.zipEntry.uncompressedSize > SMALL_CSV_MAX_BYTES) return ""
      return readZipEntryUtf8(src.zipSource, src.zipEntry, SMALL_CSV_MAX_BYTES)
    }
    if (src.blob) {
      if (src.blob.size > SMALL_CSV_MAX_BYTES) return ""
      return src.blob.text()
    }
    return ""
  }

  // Track B: Deep GDPR ViewingActivity.csv takes priority when available
  if (viewingActivity) {
    usedFileNames.push(viewingActivity.name)
    emit({
      progress: 24,
      stage: "parsing",
      fileName: viewingActivity.name,
      detail: "Streaming ViewingActivity.csv with exact duration & device telemetry…",
    })

    const feedCsv = async (onRow: (row: string[]) => void) => {
      const csvParser = createNetflixCsvStreamParser(onRow)
      if (viewingActivity.zipSource && viewingActivity.zipEntry) {
        await streamZipEntryUtf8(
          viewingActivity.zipSource,
          viewingActivity.zipEntry,
          (chunk) => csvParser.push(chunk),
          NETFLIX_ZIP_LIMITS.entryBytes,
        )
      } else if (viewingActivity.blob) {
        await streamBlobUtf8(viewingActivity.blob, (chunk) => csvParser.push(chunk))
      }
      csvParser.finish()
    }

    const parsed = await parseViewingActivityCsv(feedCsv, tzOffset)
    if (options.yieldStep) await options.yieldStep()

    if (billingHistory) {
      emit({
        progress: 68,
        stage: "parsing",
        fileName: billingHistory.name,
        detail: "Reading BillingHistory.csv amounts for optional Cost-Per-Hour…",
      })
      const billingText = await readSmallCandidateText(billingHistory)
      if (billingText) {
        billingRecords = parseBillingHistoryCsvText(billingText)
        if (billingRecords.length > 0) usedFileNames.push(billingHistory.name)
      }
    }

    if (myList) {
      emit({
        progress: 78,
        stage: "parsing",
        fileName: myList.name,
        detail: "Cross-checking MyList.csv for unwatched backlog…",
      })
      const myListText = await readSmallCandidateText(myList)
      if (myListText) {
        myListItems = parseMyListCsvText(myListText)
        if (myListItems.length > 0) usedFileNames.push(myList.name)
      }
    }

    emit({ progress: 88, stage: "analyzing", detail: "Grouping series, stripping trailers, and detecting DNF…" })
    refineSeriesClassification(parsed.events)

    if (parsed.events.length === 0) {
      throw new NetflixImportError(
        "no_netflix_data",
        "empty_viewing_activity",
        "ViewingActivity.csv was found, but it contained no valid viewing rows.",
      )
    }

    const profileList = Array.from(parsed.profiles)
    const hasDevices = parsed.events.some((ev) => ev.deviceRaw.length > 0)
    emit({ progress: 100, stage: "finalizing", detail: "Ready" })

    return {
      events: parsed.events,
      billingRecords,
      myListItems,
      profiles: profileList,
      source: {
        mode: "deep_gdpr",
        fileNames: usedFileNames,
        rawRowCount: parsed.rawRows,
        skippedRowCount: parsed.skippedRows,
        supplementalRowCount: parsed.supplementalRows,
        hasExactDuration: true,
        hasTimeOfDay: true,
        hasDevices,
        hasBillingRoi: billingRecords.length > 0,
        hasMyList: myListItems.length > 0,
        primaryCurrency: billingRecords[0]?.currency || "USD",
      },
    }
  }

  // Track A: 1-Click Quick NetflixViewingHistory.csv (Title, Date)
  const quick = quickHistory!
  usedFileNames.push(quick.name)
  emit({
    progress: 35,
    stage: "parsing",
    fileName: quick.name,
    detail: "Parsing 1-click NetflixViewingHistory.csv locally…",
  })

  const csvText = await readSmallCandidateText(quick)
  const parsedQuick = parseQuickHistoryCsvText(csvText)
  if (options.yieldStep) await options.yieldStep()

  emit({ progress: 82, stage: "analyzing", detail: "Grouping series episodes & computing binge streaks…" })
  refineSeriesClassification(parsedQuick.events)

  if (parsedQuick.events.length === 0) {
    throw new NetflixImportError(
      "no_netflix_data",
      "empty_quick_csv",
      "This CSV did not contain valid Title + Date rows from NetflixViewingHistory.csv.",
    )
  }

  emit({ progress: 100, stage: "finalizing", detail: "Ready" })

  return {
    events: parsedQuick.events,
    billingRecords: [],
    myListItems: [],
    profiles: ["My Profile"],
    source: {
      mode: "quick_csv",
      fileNames: usedFileNames,
      rawRowCount: parsedQuick.rawRows,
      skippedRowCount: parsedQuick.skippedRows,
      supplementalRowCount: 0,
      hasExactDuration: false,
      hasTimeOfDay: false,
      hasDevices: false,
      hasBillingRoi: false,
      hasMyList: false,
      primaryCurrency: "USD",
      dateFormatDetected: parsedQuick.dateFormatDetected,
    },
  }
}

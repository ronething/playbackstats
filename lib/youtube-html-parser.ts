const OUTER_CELL_MARKER = '<div class="outer-cell'
const HEADER_TITLE_MARKER = '<p class="mdl-typography--title"'
const BODY_CELL_CLASS = "mdl-typography--body-1"
const BODY_RIGHT_CELL_CLASS = "mdl-typography--text-right"
const CAPTION_CELL_CLASS = "mdl-typography--caption"

const GOOGLE_ADS_CAPTION_PATTERN =
  /\bgoogle\s+ads\b|google\s*(?:广告|広告)|google-anzeigen|annonces\s+google|anuncios\s+de\s+google|anúncios\s+do\s+google|реклам\w*\s+google|reklamy\s+google|إعلانات\s+google/i

const LINK_TAG_PATTERN = /<a\s+[^>]*href=(?:"([^"]+)"|'([^']+)')[^>]*>([\s\S]*?)<\/a>/gi
const HTML_TAG_PATTERN = /<[^>]+>/g
const BR_SPLIT_PATTERN = /<br\s*\/?>/gi
const HTML_ENTITY_PATTERN = /&(?:#x([0-9a-f]+)|#(\d+)|([a-z]+));/gi

const NAMED_ENTITIES: Record<string, string> = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  nbsp: " ",
  emsp: " ",
  ensp: " ",
  thinsp: " ",
}

const DIGIT_MAP_RE = /[\u0660-\u0669\u06f0-\u06f9\uff10-\uff19]/g

function normalizeDigits(value: string): string {
  return value.replace(DIGIT_MAP_RE, (char) => {
    const code = char.charCodeAt(0)
    if (code >= 0x0660 && code <= 0x0669) return String(code - 0x0660)
    if (code >= 0x06f0 && code <= 0x06f9) return String(code - 0x06f0)
    return String(code - 0xff10)
  })
}

export function decodeHtmlEntities(value: string): string {
  if (!value.includes("&")) return value
  return value.replace(HTML_ENTITY_PATTERN, (match, hex: string | undefined, dec: string | undefined, name: string | undefined) => {
    if (hex) {
      const code = Number.parseInt(hex, 16)
      return Number.isFinite(code) && code >= 0 && code <= 0x10ffff ? String.fromCodePoint(code) : match
    }
    if (dec) {
      const code = Number.parseInt(dec, 10)
      return Number.isFinite(code) && code >= 0 && code <= 0x10ffff ? String.fromCodePoint(code) : match
    }
    if (name) {
      const resolved = NAMED_ENTITIES[name.toLowerCase()]
      if (resolved !== undefined) return resolved
    }
    return match
  })
}

function normalizeText(value: string): string {
  return decodeHtmlEntities(value)
    .replace(/[\u00a0\u202f\u2009\u2007]+/g, " ")
    .replace(/[\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, "")
    .replace(/\s+/g, " ")
    .trim()
}

function normalizeMonthToken(token: string): string {
  return token
    .trim()
    .replace(/\.+$/, "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
}

const RAW_MONTHS: ReadonlyArray<readonly [number, readonly string[]]> = [
  [1, ["jan", "january", "januar", "jän", "jänner", "janv", "janvier", "ene", "enero", "janeiro", "gen", "gennaio", "januari", "sty", "styczen", "stycznia", "янв", "января", "январь", "січ", "січня", "січень", "ιαν", "ιανουαρίου", "ιανουάριος", "január", "tammi", "tammik", "tammikuuta", "oca", "ocak", "ian", "ianuarie", "led", "ledna", "januára"]],
  [2, ["feb", "february", "februar", "févr", "février", "febrero", "fev", "fevereiro", "febbraio", "februari", "lut", "luty", "lutego", "фев", "февр", "февраля", "февраль", "лют", "лютого", "лютий", "φεβ", "φεβρουαρίου", "φεβρουάριος", "febr", "február", "helmi", "helmik", "helmikuuta", "şub", "şubat", "februarie", "úno", "února", "februára"]],
  [3, ["mar", "march", "mär", "märz", "mrz", "mars", "marzo", "março", "mrt", "maart", "marca", "marzec", "мар", "марта", "март", "бер", "берез", "березня", "березень", "μαρ", "μαρτίου", "μάρτιος", "márc", "március", "maalis", "maalisk", "maaliskuuta", "marts", "mart", "martie", "bře", "března", "maret", "mac"]],
  [4, ["apr", "april", "avr", "avril", "abr", "abril", "aprile", "kwi", "kwiecien", "kwietnia", "апр", "апреля", "апрель", "квіт", "кві", "квітня", "квітень", "απρ", "απριλίου", "απρίλιος", "ápr", "április", "huhti", "huhtik", "huhtikuuta", "nis", "nisan", "aprilie", "dub", "dubna", "apríla"]],
  [5, ["may", "mai", "mayo", "maio", "mag", "maggio", "mei", "maj", "maja", "май", "мая", "трав", "тра", "травня", "травень", "μαΐ", "μαΐου", "μάιος", "máj", "május", "touko", "toukok", "toukokuuta", "mayıs", "kvě", "května", "mája"]],
  [6, ["jun", "june", "juni", "juin", "junio", "junho", "giu", "giugno", "cze", "czerwiec", "czerwca", "июн", "июня", "июнь", "черв", "чер", "червня", "червень", "ιουν", "ιουνίου", "ιούνιος", "jún", "június", "kesä", "kesäk", "kesäkuuta", "haz", "haziran", "iun", "iunie", "čvn", "června", "júna"]],
  [7, ["jul", "july", "juli", "juil", "juill", "juillet", "julio", "julho", "lug", "luglio", "lip", "lipiec", "lipca", "июл", "июля", "июль", "лип", "липня", "липень", "ιουλ", "ιουλίου", "ιούλιος", "júl", "július", "heinä", "heinäk", "heinäkuuta", "tem", "temmuz", "iul", "iulie", "čvc", "července", "júla"]],
  [8, ["aug", "august", "août", "aout", "ago", "agosto", "augustus", "sie", "sierpien", "sierpnia", "авг", "августа", "август", "серп", "сер", "серпня", "серпень", "αυγ", "αυγούστου", "αύγουστος", "augusztus", "elo", "elok", "elokuuta", "augusti", "ağu", "ağustos", "srp", "srpna", "augusta", "agu", "agt", "agustus", "ogos"]],
  [9, ["sep", "sept", "september", "septembre", "set", "septiembre", "setiembre", "setembro", "sett", "settembre", "wrz", "wrzesien", "wrzesnia", "сен", "сент", "сентября", "сентябрь", "вер", "верес", "вересня", "вересень", "σεπ", "σεπτ", "σεπτεμβρίου", "σεπτέμβριος", "szept", "szeptember", "syys", "syysk", "syyskuuta", "eyl", "eylül", "septembrie", "zář", "září", "septembra"]],
  [10, ["oct", "october", "okt", "oktober", "octobre", "octubre", "out", "outubro", "ott", "ottobre", "paz", "październik", "października", "окт", "октября", "октябрь", "жовт", "жов", "жовтня", "жовтень", "οκτ", "οκτωβρίου", "οκτώβριος", "október", "loka", "lokak", "lokakuuta", "eki", "ekim", "octombrie", "říj", "října", "októbra"]],
  [11, ["nov", "november", "novembre", "noviembre", "novembro", "lis", "listopad", "listopada", "ноя", "нояб", "ноября", "ноябрь", "лист", "листопада", "листопад", "νοε", "νοεμ", "νοεμβρίου", "νοέμβριος", "marras", "marrask", "marraskuuta", "kas", "kasım", "noi", "noiem", "noiembrie", "listopadu", "novembra"]],
  [12, ["dec", "december", "dez", "dezember", "déc", "décembre", "dic", "diciembre", "dezembro", "dicembre", "gru", "grudzien", "grudnia", "дек", "декабря", "декабрь", "груд", "гру", "грудня", "грудень", "δεκ", "δεκεμβρίου", "δεκέμβριος", "joulu", "jouluk", "joulukuuta", "des", "desember", "ara", "aralık", "decembrie", "pro", "prosince", "decembra", "dis", "desember", "disember"]],
]

const MONTH_MAP = new Map<string, number>()
for (const [month, names] of RAW_MONTHS) {
  for (const name of names) {
    MONTH_MAP.set(normalizeMonthToken(name), month)
  }
}

const TIMEZONE_OFFSETS: Record<string, number> = {
  UTC: 0,
  GMT: 0,
  Z: 0,
  WET: 0,
  WEZ: 0,
  WEST: 60,
  WESZ: 60,
  BST: 60,
  CET: 60,
  MEZ: 60,
  HEC: 60,
  WAT: 60,
  CEST: 120,
  MESZ: 120,
  HAEC: 120,
  EET: 120,
  OEZ: 120,
  SAST: 120,
  CAT: 120,
  EEST: 180,
  OESZ: 180,
  MSK: 180,
  МСК: 180,
  TRT: 180,
  EAT: 180,
  IRST: 210,
  GST: 240,
  GET: 240,
  AZT: 240,
  AMT: 240,
  PKT: 300,
  IST: 330,
  NPT: 345,
  BDT: 360,
  ICT: 420,
  WIB: 420,
  WITA: 480,
  SGT: 480,
  HKT: 480,
  PHT: 480,
  MYT: 480,
  AWST: 480,
  WIT: 540,
  JST: 540,
  KST: 540,
  ACST: 570,
  AEST: 600,
  ACDT: 630,
  AEDT: 660,
  NZST: 720,
  NZDT: 780,
  HST: -600,
  AKST: -540,
  AKDT: -480,
  PST: -480,
  HNP: -480,
  PDT: -420,
  MST: -420,
  HAP: -420,
  MDT: -360,
  CST: -360,
  HNC: -360,
  CDT: -300,
  EST: -300,
  HNE: -300,
  COT: -300,
  PET: -300,
  EDT: -240,
  AST: -240,
  HAE: -240,
  CLT: -240,
  VET: -240,
  NST: -210,
  ADT: -180,
  BRT: -180,
  ART: -180,
  CLST: -180,
  NDT: -150,
  BRST: -120,
}

const CJK_CHAR_PATTERN = /[\u4e00-\u9fff\u3040-\u30ff\uac00-\ud7af]/
const AM_MARKER = /^(?:am|a\.?\s*m\.?|上午|午前|오전|v\.?m\.?|π\.?μ\.?|de\.?|ص)$/i
const PM_MARKER = /^(?:pm|p\.?\s*m\.?|下午|午後|오후|n\.?m\.?|μ\.?μ\.?|du\.?|م)$/i

// Matches time-of-day across global Google Takeout formats without regex lookbehind:
// 1) Optional pre-meridiem (上午/下午/午前/午後/오전/오후/de./du.)
// 2) HH:MM(:SS)? OR HH h MM (min SS s) (fr-CA) OR HH.MM.SS (fi/it/id, guarded against DD.MM.YYYY)
// 3) Optional post-meridiem (AM/PM/a. m./p. m./v.m./n.m./π.μ./μ.μ./ص/م)
const TIME_OF_DAY_PATTERN =
  /(?:^|[\s,])(?:(上午|下午|午前|午後|오전|오후|de\.|du\.)\s*)?(?:(\d{1,2}):(\d{2})(?::(\d{2}))?|(\d{1,2})\s*h\s*(\d{2})(?:\s*min\s*(\d{2})\s*s?)?|(\d{1,2})\.(\d{2})\.(\d{2})(?=$|[\s,]))(?:\s*(a\.?\s*m\.?|p\.?\s*m\.?|v\.?m\.?|n\.?m\.?|π\.?μ\.?|μ\.?μ\.?|ص|م)(?=$|[\s,]))?/i

const EXPLICIT_TZ_PATTERN = /^(?:(?:UTC|GMT)\s*)?([+-−])\s*(\d{1,2})(?::?(\d{2}))?$/i
const CJK_DATE_PATTERN = /^(\d{4})\s*[年년]\s*(\d{1,2})\s*[月월]\s*(\d{1,2})\s*[日일]?$/
const NUMERIC_YMD_PATTERN = /^(\d{4})\s*[-/.]\s*(\d{1,2})\s*[-/.]\s*(\d{1,2})\.?$/
const NUMERIC_DOT_DMY_PATTERN = /^(\d{1,2})\.\s*(\d{1,2})\.\s*(\d{4})\.?$/
const NUMERIC_SLASH_PATTERN = /^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/
const VIETNAMESE_DATE_PATTERN = /^(\d{1,2})\s+th(?:g|áng)\.?\s*(\d{1,2})(?:,|\s+năm)?\s*(\d{4})$/i
const NAMED_YMD_PATTERN = /^(\d{4})\.?\s+([^\d\s,./-]+)\.?\s+(\d{1,2})\.?$/
const NAMED_MDY_PATTERN = /^([^\d\s,./-]+)\.?\s+(\d{1,2})(?:st|nd|rd|th)?,?\s+(\d{4})$/i
const NAMED_DMY_PATTERN =
  /^(\d{1,2})\.?(?:st|nd|rd|th)?\s+(?:(?:de|of)\s+|d['’])?([^\d\s,./-]+)\.?(?:\s+(?:de|of))?,?\s+(\d{4})$/i

const TRAILING_CONNECTOR_PATTERN =
  /(?:[\s,]+|(?:^|[\s,])(?:at|um|à|a\s+las|alle|om|в|o|kl\.?|klo|às|г\.?|р\.?|r\.?))+$/gi
const LEADING_WEEKDAY_PATTERN = /^[^\d\s,./-]+\.?\s*,\s*/

function parseTimezoneOffsetMinutes(tzText: string, fullText: string): number | null {
  const cleaned = tzText.replace(/^[\s,]+|[\s,.]+$/g, "")
  if (!cleaned) return null

  const explicit = EXPLICIT_TZ_PATTERN.exec(cleaned)
  if (explicit) {
    const sign = explicit[1] === "+" ? 1 : -1
    const hours = Number(explicit[2])
    const minutes = explicit[3] ? Number(explicit[3]) : 0
    if (hours <= 14 && minutes < 60) {
      return sign * (hours * 60 + minutes)
    }
    return null
  }

  const upper = cleaned.toUpperCase()
  if (upper === "CST" && CJK_CHAR_PATTERN.test(fullText)) {
    return 480
  }
  if (upper in TIMEZONE_OFFSETS) {
    return TIMEZONE_OFFSETS[upper]
  }
  return null
}

function parseDatePart(rawDate: string): { year: number; month: number; day: number } | null {
  let cleaned = rawDate
    .replace(TRAILING_CONNECTOR_PATTERN, "")
    .replace(/^[\s,]+|[\s,]+$/g, "")

  if (!cleaned) return null

  const tryMatch = (candidate: string): { year: number; month: number; day: number } | null => {
    let match = CJK_DATE_PATTERN.exec(candidate)
    if (match) {
      return { year: Number(match[1]), month: Number(match[2]), day: Number(match[3]) }
    }

    match = NUMERIC_YMD_PATTERN.exec(candidate)
    if (match) {
      return { year: Number(match[1]), month: Number(match[2]), day: Number(match[3]) }
    }

    match = NUMERIC_DOT_DMY_PATTERN.exec(candidate)
    if (match) {
      return { year: Number(match[3]), month: Number(match[2]), day: Number(match[1]) }
    }

    match = NUMERIC_SLASH_PATTERN.exec(candidate)
    if (match) {
      const first = Number(match[1])
      const second = Number(match[2])
      const year = Number(match[3])
      if (first > 12 && second <= 12) return { year, month: second, day: first }
      if (second > 12 && first <= 12) return { year, month: first, day: second }
      return { year, month: second, day: first }
    }

    match = VIETNAMESE_DATE_PATTERN.exec(candidate)
    if (match) {
      return { year: Number(match[3]), month: Number(match[2]), day: Number(match[1]) }
    }

    match = NAMED_YMD_PATTERN.exec(candidate)
    if (match) {
      const month = MONTH_MAP.get(normalizeMonthToken(match[2]))
      if (month) return { year: Number(match[1]), month, day: Number(match[3]) }
    }

    match = NAMED_MDY_PATTERN.exec(candidate)
    if (match) {
      const month = MONTH_MAP.get(normalizeMonthToken(match[1]))
      if (month) return { year: Number(match[3]), month, day: Number(match[2]) }
    }

    match = NAMED_DMY_PATTERN.exec(candidate)
    if (match) {
      const month = MONTH_MAP.get(normalizeMonthToken(match[2]))
      if (month) return { year: Number(match[3]), month, day: Number(match[1]) }
    }

    return null
  }

  const direct = tryMatch(cleaned)
  if (direct) return direct

  // Retry after stripping an optional leading weekday (e.g. "Mon, Dec 2, 2026")
  const withoutWeekday = cleaned.replace(LEADING_WEEKDAY_PATTERN, "")
  if (withoutWeekday !== cleaned) {
    cleaned = withoutWeekday
    return tryMatch(cleaned)
  }

  return null
}

function isValidCalendarDate(year: number, month: number, day: number): boolean {
  if (year < 2005 || year > 2100 || month < 1 || month > 12 || day < 1 || day > 31) {
    return false
  }
  const check = new Date(Date.UTC(year, month - 1, day))
  return (
    check.getUTCFullYear() === year &&
    check.getUTCMonth() === month - 1 &&
    check.getUTCDate() === day
  )
}

export function parseTakeoutHtmlTimestamp(raw: string): string | null {
  const normalized = normalizeDigits(normalizeText(raw))
  if (!normalized || normalized.length < 8) return null

  const timeMatch = TIME_OF_DAY_PATTERN.exec(normalized)
  if (timeMatch && timeMatch.index !== undefined) {
    const preMeridiem = timeMatch[1]
    const postMeridiem = timeMatch[11]
    let hour = Number(timeMatch[2] ?? timeMatch[5] ?? timeMatch[8])
    const minute = Number(timeMatch[3] ?? timeMatch[6] ?? timeMatch[9])
    const second = Number(timeMatch[4] ?? timeMatch[7] ?? timeMatch[10] ?? "0")

    const meridiem = preMeridiem || postMeridiem
    if (meridiem) {
      if (PM_MARKER.test(meridiem) && hour < 12) hour += 12
      else if (AM_MARKER.test(meridiem) && hour === 12) hour = 0
    }

    if (hour >= 0 && hour <= 23 && minute >= 0 && minute <= 59 && second >= 0 && second <= 59) {
      const beforeTime = normalized.slice(0, timeMatch.index).trim()
      const afterTime = normalized.slice(timeMatch.index + timeMatch[0].length).trim()

      let dateCandidate = beforeTime
      let tzCandidate = afterTime

      // Handle locales that place time before date (e.g. "15:45:12 2 thg 12, 2026 GMT+7")
      if (!dateCandidate && afterTime) {
        const trailingTz = /\s+((?:UTC|GMT)(?:\s*[+-−]\s*\d{1,2}(?::?\d{2})?)?|[A-Z]{2,5})$/i.exec(afterTime)
        if (trailingTz && trailingTz.index !== undefined) {
          dateCandidate = afterTime.slice(0, trailingTz.index).trim()
          tzCandidate = trailingTz[1]
        } else {
          dateCandidate = afterTime
          tzCandidate = ""
        }
      }

      const parsedDate = parseDatePart(dateCandidate)
      if (parsedDate && isValidCalendarDate(parsedDate.year, parsedDate.month, parsedDate.day)) {
        const offsetMinutes = parseTimezoneOffsetMinutes(tzCandidate, normalized)
        const epochMs =
          offsetMinutes !== null
            ? Date.UTC(parsedDate.year, parsedDate.month - 1, parsedDate.day, hour, minute, second) -
              offsetMinutes * 60_000
            : new Date(parsedDate.year, parsedDate.month - 1, parsedDate.day, hour, minute, second).getTime()

        if (Number.isFinite(epochMs)) {
          return new Date(epochMs).toISOString()
        }
      }
    }
  }

  // Last-resort fallback for standard English/ISO dates handled natively by Date.parse
  const fallbackMs = Date.parse(normalized)
  if (Number.isFinite(fallbackMs)) {
    const year = new Date(fallbackMs).getUTCFullYear()
    if (year >= 2005 && year <= 2100) {
      return new Date(fallbackMs).toISOString()
    }
  }

  return null
}

/**
 * Breaks JS engine SlicedString retention on short substrings extracted from
 * multi-megabyte streaming HTML chunks so processed chunks can be garbage-collected.
 */
function detachString(value: string): string {
  return value.length > 0 ? ` ${value}`.slice(1) : ""
}

function extractFirstLink(segment: string): { href: string; text: string } | null {
  LINK_TAG_PATTERN.lastIndex = 0
  const match = LINK_TAG_PATTERN.exec(segment)
  if (!match) return null
  return {
    href: detachString(decodeHtmlEntities(match[1] ?? match[2] ?? "").trim()),
    text: detachString(normalizeText((match[3] ?? "").replace(HTML_TAG_PATTERN, ""))),
  }
}

function findBodyCellRange(block: string): { markerPos: number; start: number; end: number } | null {
  let searchFrom = 0
  while (true) {
    const markerPos = block.indexOf(BODY_CELL_CLASS, searchFrom)
    if (markerPos === -1) return null
    const tagEnd = block.indexOf(">", markerPos)
    if (tagEnd === -1) return null
    const attrsAfterMarker = block.slice(markerPos, tagEnd)
    if (!attrsAfterMarker.includes(BODY_RIGHT_CELL_CLASS)) {
      const start = tagEnd + 1
      const end = block.indexOf("</div>", start)
      if (end === -1) return null
      return { markerPos, start, end }
    }
    searchFrom = tagEnd + 1
  }
}

function parseOuterCell(block: string): { record: Record<string, unknown> | null; hadCard: boolean } {
  const bodyRange = findBodyCellRange(block)
  if (!bodyRange) return { record: null, hadCard: false }

  const { markerPos: bodyMarkerPos, start: bodyStart, end: bodyEnd } = bodyRange

  const bodyHtml = block.slice(bodyStart, bodyEnd)
  const rawLines = bodyHtml.split(BR_SPLIT_PATTERN)
  const lines: string[] = []
  for (const rawLine of rawLines) {
    if (rawLine.trim()) lines.push(rawLine)
  }
  if (lines.length < 2) return { record: null, hadCard: true }

  // Timestamp is the final non-empty line (fall back to penultimate line if needed)
  let timestampIndex = lines.length - 1
  let parsedTime = parseTakeoutHtmlTimestamp(lines[timestampIndex].replace(HTML_TAG_PATTERN, ""))
  if (!parsedTime && lines.length >= 3) {
    const candidateTime = parseTakeoutHtmlTimestamp(lines[timestampIndex - 1].replace(HTML_TAG_PATTERN, ""))
    if (candidateTime) {
      parsedTime = candidateTime
      timestampIndex -= 1
    }
  }
  if (!parsedTime) return { record: null, hadCard: true }

  // Header ("YouTube" or "YouTube Music")
  let header: string | undefined
  const headerMarkerPos = block.indexOf(HEADER_TITLE_MARKER)
  if (headerMarkerPos !== -1 && headerMarkerPos < bodyMarkerPos) {
    const headerTagEnd = block.indexOf(">", headerMarkerPos)
    if (headerTagEnd !== -1 && headerTagEnd < bodyMarkerPos) {
      const headerStart = headerTagEnd + 1
      const headerEnd = block.indexOf("</p>", headerStart)
      if (headerEnd !== -1) {
        const text = normalizeText(block.slice(headerStart, headerEnd).replace(HTML_TAG_PATTERN, ""))
        if (text === "YouTube") header = "YouTube"
        else if (text === "YouTube Music") header = "YouTube Music"
        else if (text) header = detachString(text)
      }
    }
  }

  // First line: video title + URL (or plain text for removed/unavailable videos)
  const titleLine = lines[0]
  const titleLink = extractFirstLink(titleLine)
  const titleUrl = titleLink?.href || undefined
  const title = titleLink?.text || detachString(normalizeText(titleLine.replace(HTML_TAG_PATTERN, "")))
  if (!title && !titleUrl) return { record: null, hadCard: true }

  // Middle lines (between title line and timestamp line): channel link
  let subtitle: { name: string } | undefined
  for (let index = 1; index < timestampIndex; index += 1) {
    const channelLink = extractFirstLink(lines[index])
    if (channelLink?.text) {
      subtitle = { name: channelLink.text }
      break
    }
  }

  // Caption cell: detect YouTube Music and Google Ads language-agnostically
  let isAd = false
  let isYoutubeMusicCaption = false
  const captionMarkerPos = block.indexOf(CAPTION_CELL_CLASS, bodyEnd)
  if (captionMarkerPos !== -1) {
    const captionTagEnd = block.indexOf(">", captionMarkerPos)
    if (captionTagEnd !== -1) {
      const captionStart = captionTagEnd + 1
      const captionEnd = block.indexOf("</div>", captionStart)
      const captionSlice = captionEnd !== -1 ? block.slice(captionStart, captionEnd) : block.slice(captionStart)
      if (captionSlice.includes("YouTube Music")) {
        isYoutubeMusicCaption = true
      }
      if (GOOGLE_ADS_CAPTION_PATTERN.test(captionSlice)) {
        isAd = true
      }
    }
  }

  const record: Record<string, unknown> = {
    title: title || titleUrl,
    time: parsedTime,
  }
  if (titleUrl) record.titleUrl = titleUrl
  if (header) record.header = header
  if (subtitle) record.subtitles = [subtitle]
  if (isYoutubeMusicCaption && header?.toLowerCase() !== "youtube music") {
    record.products = ["YouTube Music"]
  }
  if (isAd) {
    record.details = [{ name: "From Google Ads" }]
  }

  return { record, hadCard: true }
}

export interface YoutubeHtmlParseResult {
  records: Record<string, unknown>[]
  totalCards: number
  unparsedDateCards: number
}

/**
 * Streaming, zero-DOM parser for Google Takeout `watch-history.html`.
 * Processes one `outer-cell` card at a time and discards raw HTML chunks immediately
 * so large multi-hundred-MB exports stay within mobile and Web Worker memory budgets.
 */
const MAX_SINGLE_CARD_CHARS = 512 * 1024

export class YoutubeHtmlStreamParser {
  private carry = ""
  private sawOuterCell = false
  private readonly records: Record<string, unknown>[] = []
  private totalCards = 0
  private unparsedDateCards = 0

  push(chunk: string): void {
    if (!chunk) return
    this.carry += chunk

    if (!this.sawOuterCell) {
      const firstMarker = this.carry.indexOf(OUTER_CELL_MARKER)
      if (firstMarker === -1) {
        // Keep only a tiny overlap tail in case the marker is split across chunks.
        const keep = OUTER_CELL_MARKER.length - 1
        if (this.carry.length > keep) {
          this.carry = this.carry.slice(this.carry.length - keep)
        }
        return
      }
      this.sawOuterCell = true
      this.carry = this.carry.slice(firstMarker)
    }

    let start = 0
    while (true) {
      const next = this.carry.indexOf(OUTER_CELL_MARKER, start + OUTER_CELL_MARKER.length)
      if (next === -1) break
      this.consumeBlock(this.carry.slice(start, next))
      start = next
    }

    if (start > 0) {
      this.carry = detachString(this.carry.slice(start))
    } else if (this.carry.length > MAX_SINGLE_CARD_CHARS) {
      // Guard against malformed non-Takeout HTML with a single unclosed outer-cell marker.
      this.consumeBlock(this.carry.slice(0, MAX_SINGLE_CARD_CHARS))
      const keep = OUTER_CELL_MARKER.length - 1
      this.carry = detachString(this.carry.slice(this.carry.length - keep))
      this.sawOuterCell = false
    }
  }

  finish(): YoutubeHtmlParseResult {
    if (this.sawOuterCell && this.carry.length > 0) {
      this.consumeBlock(this.carry)
    }
    this.carry = ""
    return {
      records: this.records,
      totalCards: this.totalCards,
      unparsedDateCards: this.unparsedDateCards,
    }
  }

  private consumeBlock(block: string): void {
    const parsed = parseOuterCell(block)
    if (!parsed.hadCard) return
    this.totalCards += 1
    if (parsed.record) {
      this.records.push(parsed.record)
    } else {
      this.unparsedDateCards += 1
    }
  }
}

export function parseYoutubeHtml(text: string): YoutubeHtmlParseResult {
  const parser = new YoutubeHtmlStreamParser()
  parser.push(text)
  return parser.finish()
}

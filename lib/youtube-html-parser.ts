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

const DIGIT_MAP_RE = /[\u0660-\u0669\u06f0-\u06f9\uff10-\uff19\u0e50-\u0e59\u0966-\u096f\u09e6-\u09ef\u1040-\u1049]/g

function normalizeDigits(value: string): string {
  return value.replace(DIGIT_MAP_RE, (char) => {
    const code = char.charCodeAt(0)
    if (code >= 0x0660 && code <= 0x0669) return String(code - 0x0660)
    if (code >= 0x06f0 && code <= 0x06f9) return String(code - 0x06f0)
    if (code >= 0x0e50 && code <= 0x0e59) return String(code - 0x0e50)
    if (code >= 0x0966 && code <= 0x096f) return String(code - 0x0966)
    if (code >= 0x09e6 && code <= 0x09ef) return String(code - 0x09e6)
    if (code >= 0x1040 && code <= 0x1049) return String(code - 0x1040)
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
    .replace(/[.׳'॰,]+$/g, "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
}

const RAW_MONTHS: ReadonlyArray<readonly [number, readonly string[]]> = [
  [1, ["jan", "january", "januar", "jän", "jänner", "janv", "janvier", "ene", "enero", "janeiro", "gen", "gennaio", "januari", "sty", "styczen", "stycznia", "янв", "января", "январь", "яну", "януари", "січ", "січня", "січень", "ιαν", "ιανουαρίου", "ιανουάριος", "január", "tammi", "tammik", "tammikuuta", "oca", "ocak", "ian", "ianuarie", "led", "ledna", "januára", "sij", "siječnja", "siječanj", "jaan", "jaanuar", "janvāris", "saus", "sausio", "gener", "enero", "ม.ค", "มกราคม", "يناير", "جانفي", "ינו", "ינואר", "जन", "जनवरी", "জানু", "জানুয়ারী", "জানুয়ারি", "جنوری", "yan", "yanvar", "қаң", "қаңтар", "იან", "იანვარი", "հնվ", "հունվարի", "មករា", "ဇန်", "ဇန်နဝါရီ"]],
  [2, ["feb", "february", "februar", "févr", "février", "febrero", "fev", "fevereiro", "febbraio", "februari", "lut", "luty", "lutego", "фев", "февр", "февраля", "февраль", "февруари", "лют", "лютого", "лютий", "φεβ", "φεβρουαρίου", "φεβρουάριος", "febr", "február", "helmi", "helmik", "helmikuuta", "şub", "şubat", "februarie", "úno", "února", "februára", "velj", "veljače", "veljača", "veebr", "veebruar", "februāris", "vas", "vasario", "febrer", "peb", "pebrero", "ก.พ", "กุมภาพันธ์", "فبراير", "فيفري", "פבר", "פברואר", "फ़र", "फर", "फ़रवरी", "फरवरी", "ফেব", "ফেব্রুয়ারী", "ফেব্রুয়ারি", "فروری", "fevral", "ақп", "ақпан", "თებ", "თებერვალი", "փտվ", "փետրվարի", "កុម្ភៈ", "ဖေ", "ဖေဖော်ဝါရီ"]],
  [3, ["mar", "march", "mär", "märz", "mrz", "mars", "marzo", "março", "mrt", "maart", "marca", "marzec", "мар", "марта", "март", "март", "бер", "берез", "березня", "березень", "μαρ", "μαρτίου", "μάρτιος", "márc", "március", "maalis", "maalisk", "maaliskuuta", "marts", "mart", "martie", "bře", "března", "maret", "mac", "ožu", "ožujka", "ožujak", "märts", "kov", "kovo", "març", "marso", "มี.ค", "มีนาคม", "مارس", "מרץ", "מרס", "मार्च", "মার্চ", "مارچ", "нау", "наурыз", "მარ", "მარტი", "մրտ", "մարտի", "មីនា", "မတ်"]],
  [4, ["apr", "april", "avr", "avril", "abr", "abril", "aprile", "kwi", "kwiecien", "kwietnia", "апр", "апреля", "апрель", "април", "квіт", "кві", "квітня", "квітень", "απρ", "απριλίου", "απρίλιος", "ápr", "április", "huhti", "huhtik", "huhtikuuta", "nis", "nisan", "aprilie", "dub", "dubna", "apríla", "tra", "travnja", "travanj", "aprill", "aprīlis", "bal", "balandžio", "เม.ย", "เมษายน", "أبريل", "ابريل", "أفريل", "אפר", "אפריל", "अप्रैल", "अप्रै", "এপ্রিল", "এপ্রি", "اپریل", "aprel", "сәу", "сәуір", "აპრ", "აპრილი", "ապր", "ապրիլի", "មេសា", "ဧ", "ဧပြီ"]],
  [5, ["may", "mai", "mayo", "maio", "mag", "maggio", "mei", "maj", "maja", "май", "мая", "трав", "тра", "травня", "травень", "μαΐ", "μαΐου", "μάιος", "máj", "május", "touko", "toukok", "toukokuuta", "mayıs", "kvě", "května", "mája", "svi", "svibnja", "svibanj", "maijs", "geg", "gegužės", "maig", "พ.ค", "พฤษภาคม", "مايو", "ماي", "מאי", "मई", "মে", "مئی", "мам", "мамыр", "მაი", "მაისი", "մյս", "մայիսի", "ឧសភា", "မေ"]],
  [6, ["jun", "june", "juni", "juin", "junio", "junho", "giu", "giugno", "cze", "czerwiec", "czerwca", "июн", "июня", "июнь", "юни", "черв", "чер", "червня", "червень", "ιουν", "ιουνίου", "ιούνιος", "jún", "június", "kesä", "kesäk", "kesäkuuta", "haz", "haziran", "iun", "iunie", "čvn", "června", "júna", "lipnja", "lipanj", "juuni", "jūnijs", "birž", "birželio", "juny", "hun", "hunyo", "มิ.ย", "มิถุนายน", "يونيو", "جوان", "יוני", "יונ", "जून", "জুন", "جون", "iyun", "мау", "маусым", "ივნ", "ივნისი", "հնս", "հունիսի", "មិថុនា", "ဇွန်"]],
  [7, ["jul", "july", "juli", "juil", "juill", "juillet", "julio", "julho", "lug", "luglio", "lip", "lipiec", "lipca", "июл", "июля", "июль", "юли", "лип", "липня", "липень", "ιουλ", "ιουλίου", "ιούλιος", "júl", "július", "heinä", "heinäk", "heinäkuuta", "tem", "temmuz", "iul", "iulie", "čvc", "července", "júla", "srpnja", "srpanj", "juuli", "jūlijs", "liep", "liepos", "juliol", "hul", "hulyo", "ก.ค", "กรกฎาคม", "يوليو", "جويلية", "יולי", "יול", "जुल", "जुलाई", "জুলাই", "জুল", "جولائی", "iyul", "шіл", "шілде", "ივლ", "ივლისი", "հլս", "հուլիսի", "កក្កដា", "ဇူ", "ဇူလိုင်"]],
  [8, ["aug", "august", "août", "aout", "ago", "agosto", "augustus", "sie", "sierpien", "sierpnia", "авг", "августа", "август", "серп", "сер", "серпня", "серпень", "αυγ", "αυγούστου", "αύγουστος", "augusztus", "elo", "elok", "elokuuta", "augusti", "ağu", "ağustos", "srp", "srpna", "augusta", "agu", "agt", "agustus", "ogo", "ogos", "kol", "kolovoza", "kolovoz", "avg", "avgust", "rugp", "rugpjūčio", "ag", "agost", "ส.ค", "สิงหาคม", "أغسطس", "اغسطس", "أوت", "אוג", "אוגוסט", "अग", "अगस्त", "আগস্ট", "আগ", "اگست", "avq", "avqust", "там", "тамыз", "აგვ", "აგვისტო", "օգս", "օգոստոսի", "សីហា", "ဩ", "ဩဂုတ်"]],
  [9, ["sep", "sept", "september", "septembre", "set", "septiembre", "setiembre", "setembro", "sett", "settembre", "wrz", "wrzesien", "wrzesnia", "сен", "сент", "сентября", "сентябрь", "септ", "септември", "вер", "верес", "вересня", "вересень", "σεπ", "σεπτ", "σεπτεμβρίου", "σεπτέμβριος", "szept", "szeptember", "syys", "syysk", "syyskuuta", "eyl", "eylül", "septembrie", "zář", "září", "septembra", "ruj", "rujna", "rujan", "septembris", "rugs", "rugsėjo", "setembre", "setyembre", "ก.ย", "กันยายน", "سبتمبر", "ספט", "ספטמבר", "सित", "सितंबर", "सितम्बर", "সেপ", "সেপ্টে", "সেপ্টেম্বর", "ستمبر", "sentyabr", "қыр", "қыркүйек", "სექ", "სექტემბერი", "սպտ", "սեպտեմբերի", "កញ្ញា", "စက်", "စက်တင်ဘာ"]],
  [10, ["oct", "october", "okt", "oktober", "octobre", "octubre", "out", "outubro", "ott", "ottobre", "paz", "październik", "października", "окт", "октября", "октябрь", "октомври", "жовт", "жов", "жовтня", "жовтень", "οκτ", "οκτωβρίου", "οκτώβριος", "október", "loka", "lokak", "lokakuuta", "eki", "ekim", "octombrie", "říj", "října", "októbra", "listopada", "oktoober", "oktobris", "spal", "spalio", "oktubre", "ต.ค", "ตุลาคม", "أكتوبر", "اكتوبر", "אוק", "אוקטובר", "अक्तू", "अक्तूबर", "अक्टू", "अक्टूबर", "অক্টো", "অক্টোবর", "اکتوبر", "oktyabr", "қаз", "қазан", "ოქტ", "ოქტომბერი", "հկտ", "հոկտեմբերի", "តុលា", "အောက်", "အောက်တိုဘာ"]],
  [11, ["nov", "november", "novembre", "noviembre", "novembro", "lis", "listopad", "listopada", "ноя", "нояб", "ноября", "ноябрь", "ноем", "ноември", "лист", "листопада", "листопад", "νοε", "νοεμ", "νοεμβρίου", "νοέμβριος", "marras", "marrask", "marraskuuta", "kas", "kasım", "noi", "noiem", "noiembrie", "listopadu", "novembra", "stu", "studenoga", "studeni", "novembris", "lapkr", "lapkričio", "nob", "nobyembre", "พ.ย", "พฤศจิกายน", "نوفمبر", "נוב", "נובמבר", "नव", "नवंबर", "नवम्बर", "নভে", "নভেম্বর", "نومبر", "noy", "noyabr", "қар", "қараша", "ნოე", "ნოემბერი", "նյմ", "նոյեմբերի", "វិច្ឆិកា", "နို", "နိုဝင်ဘာ"]],
  [12, ["dec", "december", "dez", "dezember", "déc", "décembre", "dic", "diciembre", "dezembro", "dicembre", "gru", "grudzien", "grudnia", "дек", "декабря", "декабрь", "декември", "груд", "гру", "грудня", "грудень", "δεκ", "δεκεμβρίου", "δεκέμβριος", "joulu", "jouluk", "joulukuuta", "des", "desember", "ara", "aralık", "decembrie", "pro", "prosince", "prosinca", "prosinac", "decembra", "dis", "disember", "dets", "detsember", "decembris", "gruod", "gruodžio", "desembre", "disyembre", "ธ.ค", "ธันวาคม", "ديسمبر", "דצמ", "דצמבר", "दिस", "दिसंबर", "दिसम्बर", "ডিসে", "ডিসেম্বর", "دسمبر", "dek", "dekabr", "жел", "желтоқсан", "დეკ", "დეკემბერი", "դեկ", "դեկտեմբերի", "ធ្នូ", "ဒီ", "ဒီဇင်ဘာ"]],
]

const MONTH_MAP = new Map<string, number>()
for (const [month, names] of RAW_MONTHS) {
  for (const name of names) {
    MONTH_MAP.set(normalizeMonthToken(name), month)
  }
}

function lookupMonth(token: string): number | undefined {
  const normalized = normalizeMonthToken(token)
  if (!normalized) return undefined
  const direct = MONTH_MAP.get(normalized)
  if (direct !== undefined) return direct
  // Hebrew ICU medium/long dates prefix the month token with "ב" (e.g. "בדצמ׳", "בדצמבר")
  if (normalized.startsWith("ב") && normalized.length > 2) {
    return MONTH_MAP.get(normalized.slice(1))
  }
  return undefined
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
const THAI_CHAR_PATTERN = /[\u0e00-\u0e7f]/
const AM_MARKER = /^(?:am|a\.?\s*m\.?|凌晨|清晨|早上|上午|午前|오전|v\.?m\.?|π\.?μ\.?|de\.?|pg|ص)$/i
const PM_MARKER = /^(?:pm|p\.?\s*m\.?|中午|下午|傍晚|晚上|午後|오후|n\.?m\.?|μ\.?μ\.?|du\.?|ptg|م)$/i

// Matches time-of-day across global Google Takeout formats without regex lookbehind:
// 1) Optional pre-meridiem (上午/下午/晚上/午前/午後/오전/오후/de./du.)
// 2) HH:MM(:SS)? | HH h MM (fr-CA) | HH시 MM분 SS초 (ko-KR) | HH นาฬิกา MM นาที SS วินาที (th-TH) | HH.MM.SS (fi/it/id)
// 3) Optional post-meridiem (AM/PM/a. m./p. m./v.m./n.m./π.μ./μ.μ./PG/PTG/ص/م) + optional unit suffix (น./ч./बजे)
const TIME_OF_DAY_PATTERN =
  /(?:^|[\s,])(?:(凌晨|清晨|早上|上午|中午|下午|傍晚|晚上|午前|午後|오전|오후|de\.|du\.)\s*)?(?:(\d{1,2}):(\d{2})(?::(\d{2}))?|(\d{1,2})\s*h\s*(\d{2})(?:\s*min\s*(\d{2})\s*s?)?|(\d{1,2})\s*시\s*(\d{1,2})\s*분(?:\s*(\d{1,2})\s*초)?|(\d{1,2})\s*นาฬิกา\s*(\d{1,2})\s*นาที(?:\s*(\d{1,2})\s*วินาที)?|(\d{1,2})\.(\d{2})\.(\d{2})(?=$|[\s,]))(?:\s*(a\.?\s*m\.?|p\.?\s*m\.?|v\.?m\.?|n\.?m\.?|π\.?μ\.?|μ\.?μ\.?|pg|ptg|ص|م)(?=$|[\s,]))?(?:\s*(?:น\.|ч\.|बजे)(?=$|[\s,]))?/i

const EXPLICIT_TZ_PATTERN = /^(?:(?:UTC|GMT|غرينتش|Гринуич)\s*)?([+\-\u2212])\s*(\d{1,2})(?::?(\d{2}))?$/i
const TRAILING_TZ_TOKEN_PATTERN = /\s+((?:UTC|GMT|غرينتش|Гринуич)(?:\s*[+\-\u2212]\s*\d{1,2}(?::?\d{2})?)?|[A-Z]{2,5})$/i
const LEADING_TZ_TOKEN_PATTERN = /^((?:UTC|GMT|غرينتش|Гринуич)(?:\s*[+\-\u2212]\s*\d{1,2}(?::?\d{2})?)?|[A-Z]{2,5})\s+(.+)$/i
const LEADING_TIME_ONLY_CONNECTOR = /^(?:lúc|เวลา|at|um|à|в|о|o|la|v|u|ob|kell|pukul|pada|nang|في|בשעה|को|এ|کو|ساعت|នៅ\s*ម៉ោង)$/i

const CJK_DATE_PATTERN = /^(\d{4})\s*[年년]\s*(\d{1,2})\s*[月월]\s*(\d{1,2})\s*[日일]?$/
const NUMERIC_YMD_PATTERN = /^(\d{4})\s*[-/.]\s*(\d{1,2})\s*[-/.]\s*(\d{1,2})\.?$/
const NUMERIC_DOT_DMY_PATTERN = /^(\d{1,2})\.\s*(\d{1,2})\.\s*(\d{4})\.?$/
const NUMERIC_SLASH_PATTERN = /^(\d{1,2})[/-](\d{1,2})[/-](\d{4})\.?$/
const VIETNAMESE_DATE_PATTERN = /^(\d{1,2})\s+th(?:g|áng)\.?\s*(\d{1,2})(?:,|\s+năm)?\s*(\d{4})$/i
const BALTIC_YMD_PATTERN = /^(\d{4})\s*m\.\s+([^\d\s,/-]+)\s+(\d{1,2})\s*d\.?$/i
const LATVIAN_KAZAKH_YMD_PATTERN = /^(\d{4})(?:\.?\s+gada|\s*ж\.)\s+(\d{1,2})\.?\s+([^\d\s,/-]+)$/i
const NAMED_YMD_PATTERN = /^(\d{4})\.?\s+([^\d\s,/-]+)\s+(\d{1,2})\.?$/
const NAMED_MDY_PATTERN = /^([^\d\s,/-]+)\s+(\d{1,2})(?:st|nd|rd|th)?,?\s+(\d{4})\.?$/i
const NAMED_DMY_PATTERN =
  /^(\d{1,2})\.?(?:st|nd|rd|th)?(?:[\s-]+)(?:(?:de|of)\s+|d['’])?([^\d\s,/-]+),?(?:\s+(?:de|del|of|พ\.ศ\.))?,?\s+(\d{4})\.?$/i

const TRAILING_PAREN_WEEKDAY_PATTERN = /\s*[(\uff08][^)\uff09]{1,8}[)\uff09]\s*$/
const TRAILING_CONNECTOR_PATTERN =
  /(?:[\s,]+|(?:^|[\s,])(?:at|um|à|a\s+las|a\s+les|alle\s+ore|alle|om|в|о|o|kl\.?|klo|às|г\.?|р\.?|r\.?|թ\.?|στις|la|v|u|ob|kell|pukul|pada|เวลา|في|בשעה|को|এ|کو|nang|នៅ\s*ម៉ោង|ساعت))+$/gi
const LEADING_WEEKDAY_PATTERN = /^[^\d\s,./-]+\.?\s*,\s*/

function parseTimezoneOffsetMinutes(tzText: string, fullText: string): number | null {
  const cleaned = tzText
    .replace(/\s*(?:น\.|ч\.|बजे)\s*$/g, "")
    .replace(/^[\s,(\[]+|[\s,.)\]]+$/g, "")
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

function normalizeYearForLocale(year: number, fullText: string): number {
  // Convert Thai Buddhist Era years (พ.ศ., Gregorian + 543) when Thai script is present
  if (year >= 2548 && year <= 2643 && THAI_CHAR_PATTERN.test(fullText)) {
    return year - 543
  }
  return year
}

function parseDatePart(
  rawDate: string,
  fullText: string,
): { year: number; month: number; day: number } | null {
  let cleaned = rawDate
    .replace(TRAILING_CONNECTOR_PATTERN, "")
    .replace(TRAILING_PAREN_WEEKDAY_PATTERN, "")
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
      const year = normalizeYearForLocale(Number(match[3]), fullText)
      if (first > 12 && second <= 12) return { year, month: second, day: first }
      if (second > 12 && first <= 12) return { year, month: first, day: second }
      return { year, month: second, day: first }
    }

    match = VIETNAMESE_DATE_PATTERN.exec(candidate)
    if (match) {
      return { year: Number(match[3]), month: Number(match[2]), day: Number(match[1]) }
    }

    match = BALTIC_YMD_PATTERN.exec(candidate)
    if (match) {
      const month = lookupMonth(match[2])
      if (month) return { year: Number(match[1]), month, day: Number(match[3]) }
    }

    match = LATVIAN_KAZAKH_YMD_PATTERN.exec(candidate)
    if (match) {
      const month = lookupMonth(match[3])
      if (month) return { year: Number(match[1]), month, day: Number(match[2]) }
    }

    match = NAMED_YMD_PATTERN.exec(candidate)
    if (match) {
      const month = lookupMonth(match[2])
      if (month) {
        return {
          year: normalizeYearForLocale(Number(match[1]), fullText),
          month,
          day: Number(match[3]),
        }
      }
    }

    match = NAMED_MDY_PATTERN.exec(candidate)
    if (match) {
      const month = lookupMonth(match[1])
      if (month) {
        return {
          year: normalizeYearForLocale(Number(match[3]), fullText),
          month,
          day: Number(match[2]),
        }
      }
    }

    match = NAMED_DMY_PATTERN.exec(candidate)
    if (match) {
      const month = lookupMonth(match[2])
      if (month) {
        return {
          year: normalizeYearForLocale(Number(match[3]), fullText),
          month,
          day: Number(match[1]),
        }
      }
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
    .replace(/[\u060c\uff0c]/g, ",")
    .replace(/\u200b/g, "")
  if (!normalized || normalized.length < 8) return null

  const timeMatch = TIME_OF_DAY_PATTERN.exec(normalized)
  if (timeMatch && timeMatch.index !== undefined) {
    const preMeridiem = timeMatch[1]
    const postMeridiem = timeMatch[17]
    let hour = Number(timeMatch[2] ?? timeMatch[5] ?? timeMatch[8] ?? timeMatch[11] ?? timeMatch[14])
    const minute = Number(timeMatch[3] ?? timeMatch[6] ?? timeMatch[9] ?? timeMatch[12] ?? timeMatch[15])
    const second = Number(timeMatch[4] ?? timeMatch[7] ?? timeMatch[10] ?? timeMatch[13] ?? timeMatch[16] ?? "0")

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

      // Handle locales that place time before date (e.g. "15:45:12 UTC 27 thg 12, 2026" or "15:45:12 2 thg 12, 2026 GMT+7")
      if ((!dateCandidate || LEADING_TIME_ONLY_CONNECTOR.test(dateCandidate)) && afterTime) {
        const leadingTz = LEADING_TZ_TOKEN_PATTERN.exec(afterTime)
        if (leadingTz && parseTimezoneOffsetMinutes(leadingTz[1], normalized) !== null) {
          tzCandidate = leadingTz[1]
          dateCandidate = leadingTz[2].trim()
        } else {
          const trailingTz = TRAILING_TZ_TOKEN_PATTERN.exec(afterTime)
          if (trailingTz && trailingTz.index !== undefined) {
            dateCandidate = afterTime.slice(0, trailingTz.index).trim()
            tzCandidate = trailingTz[1]
          } else {
            dateCandidate = afterTime
            tzCandidate = ""
          }
        }
      } else if (dateCandidate && parseTimezoneOffsetMinutes(tzCandidate, normalized) === null) {
        // Handle locales that place timezone between date and time (e.g. "2026年12月27日 UTC 15:45:12")
        const midTz = TRAILING_TZ_TOKEN_PATTERN.exec(dateCandidate)
        if (midTz && midTz.index !== undefined && parseTimezoneOffsetMinutes(midTz[1], normalized) !== null) {
          tzCandidate = midTz[1]
          dateCandidate = dateCandidate.slice(0, midTz.index).trim()
        }
      }

      const parsedDate = parseDatePart(dateCandidate, normalized)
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
  let subtitle: { name: string; url?: string } | undefined
  for (let index = 1; index < timestampIndex; index += 1) {
    const channelLink = extractFirstLink(lines[index])
    if (channelLink?.text) {
      subtitle = channelLink.href
        ? { name: channelLink.text, url: channelLink.href }
        : { name: channelLink.text }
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

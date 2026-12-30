export type NetflixImportMode = "deep_gdpr" | "quick_csv"

export type NetflixAnalysisRange = "all" | "last12Months" | `year:${number}`

export type NetflixDeviceCategory =
  | "SMART_TV"
  | "STREAMING_BOX"
  | "WEB_BROWSER"
  | "PHONE"
  | "TABLET"
  | "GAME_CONSOLE"
  | "OTHER"

export interface NetflixWatchEvent {
  title: string
  showTitle: string
  seasonLabel: string
  episodeTitle: string
  isSeries: boolean
  profileName: string
  localDate: string // YYYY-MM-DD
  localYear: number
  localMonth: string // YYYY-MM
  localHour: number // 0-23 (0 when hasTimeOfDay is false)
  localWeekday: number // 0=Mon .. 6=Sun
  startEpochMs: number
  durationSeconds: number // 0 when hasDuration is false
  hasDuration: boolean
  hasTimeOfDay: boolean
  supplementalType: string // "" for real title, or HOOK / TRAILER / TEASER_TRAILER / RECAP / PROMOTIONAL / PREVIEW
  isSupplemental: boolean
  deviceCategory: NetflixDeviceCategory
  deviceRaw: string
  country: string
}

export interface NetflixBillingRecord {
  date: string // YYYY-MM-DD
  year: number
  month: string // YYYY-MM
  amount: number
  currency: string
}

export interface NetflixMyListItem {
  profileName: string
  title: string
  addedDate: string // YYYY-MM-DD
}

export interface NetflixDatasetSource {
  mode: NetflixImportMode
  fileNames: string[]
  rawRowCount: number
  skippedRowCount: number
  supplementalRowCount: number
  hasExactDuration: boolean
  hasTimeOfDay: boolean
  hasDevices: boolean
  hasBillingRoi: boolean
  hasMyList: boolean
  primaryCurrency: string
  dateFormatDetected?: string
}

export interface NetflixDataset {
  events: NetflixWatchEvent[]
  billingRecords: NetflixBillingRecord[]
  myListItems: NetflixMyListItem[]
  profiles: string[]
  source: NetflixDatasetSource
}

export interface NetflixShowSummary {
  title: string
  isSeries: boolean
  plays: number
  hours: number
  sharePct: number
  uniqueEpisodes: number
  seasonsCount: number
  activeDays: number
  maxEpisodesInOneDay: number
  firstDate: string
  lastDate: string
  rewatchCount: number
}

export interface NetflixTitleRepeat {
  title: string
  showTitle: string
  isSeries: boolean
  plays: number
  hours: number
  firstDate: string
  lastDate: string
}

export interface NetflixDnfItem {
  title: string
  isSeries: boolean
  minutesWatched: number
  episodesTried: number
  lastTriedDate: string
  reason: "short_movie_bail" | "early_series_drop"
}

export interface NetflixBingeSession {
  showTitle: string
  date: string
  episodes: number
  hours: number
}

export interface NetflixDeviceStat {
  category: NetflixDeviceCategory
  label: string
  plays: number
  hours: number
  sharePct: number
}

export interface NetflixMonthlyPoint {
  month: string // YYYY-MM
  label: string
  plays: number
  hours: number
  seriesPlays: number
  moviePlays: number
}

export interface NetflixYearlyPoint {
  year: number
  plays: number
  hours: number
  uniqueShows: number
}

export interface NetflixRoiSummary {
  mode: "exact_billing" | "estimated_plan"
  currency: string
  totalSpent: number
  monthsBilled: number
  avgMonthlyPrice: number
  costPerHour: number
  costPerPlay: number
  bestValueMonth: { month: string; hours: number; costPerHour: number } | null
  priciestMonth: { month: string; hours: number; costPerHour: number } | null
}

export interface NetflixTrailerTax {
  count: number
  hours: number
  minutes: number
  shareOfRawRowsPct: number
  topTypes: Array<{ type: string; label: string; count: number; minutes: number }>
}

export interface NetflixArchetype {
  id: string
  title: string
  tagline: string
  traits: string[]
}

export interface NetflixAnalysis {
  mode: NetflixImportMode
  range: NetflixAnalysisRange
  rangeLabel: string
  activeProfile: string | null // null = All Profiles
  profiles: Array<{ name: string; plays: number; hours: number }>
  hasExactDuration: boolean
  hasTimeOfDay: boolean
  hasDevices: boolean
  includeSupplemental: boolean

  totalPlays: number
  totalHours: number
  totalDaysEquiv: number
  uniqueShows: number
  seriesCount: number
  moviesCount: number
  seriesPlays: number
  moviePlays: number
  seriesHours: number
  movieHours: number
  seriesSharePct: number
  activeDays: number
  dailyAveragePlays: number
  dailyAverageHours: number
  earliestDate: string
  latestDate: string

  longestStreak: { days: number; startDate: string; endDate: string }
  busiestDay: {
    date: string
    plays: number
    hours: number
    topShow: string
    topShowPlays: number
  } | null

  topShows: NetflixShowSummary[]
  topSeries: NetflixShowSummary[]
  topMovies: NetflixShowSummary[]
  topRepeats: NetflixTitleRepeat[]

  trailerTax: NetflixTrailerTax
  dnfRadar: {
    items: NetflixDnfItem[]
    totalCount: number
    totalMinutesSampled: number
  }
  bingeStats: {
    sessionCount: number
    topSessions: NetflixBingeSession[]
    fastestShow: { title: string; episodesPerActiveDay: number; plays: number } | null
  }
  myListGraveyard: {
    totalSaved: number
    unwatchedCount: number
    oldestUnwatched: NetflixMyListItem[]
  }

  devices: NetflixDeviceStat[]
  monthly: NetflixMonthlyPoint[]
  yearly: NetflixYearlyPoint[]
  hourlyValues: number[] // 24 buckets: hours in deep mode, 0s in quick mode
  weekdayValues: number[] // 7 buckets Mon..Sun: hours in deep mode, plays in quick mode
  weekdayHours: number[][] // 7x24 matrix (hours in deep mode)
  peakHour: number
  peakWeekdayIndex: number
  nightOwlPct: number
  weekendPct: number

  subscriptionRoi: NetflixRoiSummary | null
  archetype: NetflixArchetype
}

const WEEKDAY_NAMES = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
] as const

const DEVICE_LABELS: Record<NetflixDeviceCategory, string> = {
  SMART_TV: "Smart TV",
  STREAMING_BOX: "Streaming Box / Stick",
  WEB_BROWSER: "Web Browser",
  PHONE: "Phone",
  TABLET: "Tablet",
  GAME_CONSOLE: "Game Console",
  OTHER: "Other Device",
}

const SUPPLEMENTAL_LABELS: Record<string, string> = {
  HOOK: "Autoplay Hooks",
  TRAILER: "Trailers",
  TEASER_TRAILER: "Teasers",
  RECAP: "Recaps",
  PROMOTIONAL: "Promos",
  PREVIEW: "Previews",
  AUTOPLAY_PREVIEW: "Autoplay Previews",
}

// Explicit series-level segment markers across EN / DE / FR / ES / JA / PT / IT / KO
const SERIES_SEGMENT_RE =
  /^(?:season|series|part|volume|vol\.?|book|collection|limited\s+series|miniseries|mini-series|mini-s[eé]rie|miniss?[eé]rie|staffel|teil|saison|partie|temporada|parte|stagione|s[eé]rie\s+limit[eé]e|episode|ep\.?|chapter|folge|[eé]pisode|episodio|cap[ií]tulo|シーズン|パート|リミテッドシリーズ|第\s*\d+\s*シーズン|시즌)\b/i

const EPISODE_MARKER_RE =
  /\b(?:episode\s+\d+|ep\.?\s*\d+|chapter\s+(?:\d+|one|two|three|four|five|six|seven|eight|nine|ten)|folge\s+\d+|[eé]pisode\s+\d+|episodio\s+\d+|cap[ií]tulo\s+\d+|第\s*\d+\s*話)\b/i

export interface ParsedNetflixTitle {
  showTitle: string
  seasonLabel: string
  episodeTitle: string
  isSeries: boolean
  colonPrefix: string | null
}

/**
 * Splits a Netflix title string into show / season / episode without misclassifying
 * standalone movies that merely contain a subtitle colon (e.g. "Glass Onion: A Knives Out Mystery").
 */
export function parseNetflixTitle(rawTitle: string): ParsedNetflixTitle {
  const cleaned = rawTitle.trim().replace(/\s+/g, " ")
  if (!cleaned) {
    return {
      showTitle: "Unknown Title",
      seasonLabel: "",
      episodeTitle: "",
      isSeries: false,
      colonPrefix: null,
    }
  }

  const parts = cleaned.split(/\s*:\s*/).filter(Boolean)
  if (parts.length <= 1) {
    return {
      showTitle: cleaned,
      seasonLabel: "",
      episodeTitle: "",
      isSeries: false,
      colonPrefix: null,
    }
  }

  // Case 1: Explicit season/part/limited-series marker in segment 1 or 2
  const markerIdx = parts.findIndex((segment, idx) => idx > 0 && SERIES_SEGMENT_RE.test(segment))
  if (markerIdx > 0) {
    const showTitle = parts.slice(0, markerIdx).join(": ").trim()
    const seasonLabel = parts[markerIdx].trim()
    const episodeTitle = parts.slice(markerIdx + 1).join(": ").trim()
    return {
      showTitle: showTitle || cleaned,
      seasonLabel,
      episodeTitle,
      isSeries: true,
      colonPrefix: showTitle || null,
    }
  }

  // Case 2: 3+ colon-separated segments typically indicate Show: Arc/Sub-series: Episode
  if (parts.length >= 3) {
    const showTitle = parts[0].trim()
    const seasonLabel = parts[1].trim()
    const episodeTitle = parts.slice(2).join(": ").trim()
    return {
      showTitle,
      seasonLabel,
      episodeTitle,
      isSeries: true,
      colonPrefix: showTitle,
    }
  }

  // Case 3: Exactly 2 segments — only treat as series now if episode marker is explicit.
  // Otherwise keep as movie tentatively, and let refineSeriesClassification upgrade it
  // if the user watched >= 2 distinct episodes under the exact same colon prefix.
  if (EPISODE_MARKER_RE.test(parts[1])) {
    return {
      showTitle: parts[0].trim(),
      seasonLabel: "",
      episodeTitle: parts[1].trim(),
      isSeries: true,
      colonPrefix: parts[0].trim(),
    }
  }

  return {
    showTitle: cleaned,
    seasonLabel: "",
    episodeTitle: "",
    isSeries: false,
    colonPrefix: parts[0].trim(),
  }
}

/**
 * Second-pass heuristic: if a user watched >= 2 distinct full titles sharing the same
 * "Prefix: EpisodeName" colon prefix (common for K-dramas, anime, and docuseries),
 * promote those entries into a unified TV series grouped under that prefix.
 */
export function refineSeriesClassification(
  events: Array<NetflixWatchEvent & { _colonPrefix?: string | null }>,
): void {
  const prefixDistinctTitles = new Map<string, Set<string>>()
  for (const ev of events) {
    if (ev.isSupplemental) continue
    const prefix = ev._colonPrefix
    if (!prefix || prefix.length < 2) continue
    const key = prefix.toLowerCase()
    let set = prefixDistinctTitles.get(key)
    if (!set) {
      set = new Set<string>()
      prefixDistinctTitles.set(key, set)
    }
    set.add(ev.title.toLowerCase())
  }

  for (const ev of events) {
    const prefix = ev._colonPrefix
    if (!ev.isSeries && prefix) {
      const distinct = prefixDistinctTitles.get(prefix.toLowerCase())
      if (distinct && distinct.size >= 2) {
        const colonIdx = ev.title.indexOf(":")
        ev.isSeries = true
        ev.showTitle = prefix
        ev.episodeTitle = colonIdx > 0 ? ev.title.slice(colonIdx + 1).trim() : ev.title
      }
    }
    delete ev._colonPrefix
  }
}

export function classifyNetflixDevice(rawDevice: string): NetflixDeviceCategory {
  const lower = rawDevice.trim().toLowerCase()
  if (!lower) return "OTHER"
  if (
    lower.includes("playstation") ||
    lower.includes("ps4") ||
    lower.includes("ps5") ||
    lower.includes("xbox") ||
    lower.includes("nintendo") ||
    lower.includes("switch")
  ) {
    return "GAME_CONSOLE"
  }
  if (
    lower.includes("apple tv") ||
    lower.includes("roku") ||
    lower.includes("fire tv") ||
    lower.includes("firetv") ||
    lower.includes("chromecast") ||
    lower.includes("shield") ||
    lower.includes("set top") ||
    lower.includes("stb") ||
    lower.includes("mibox")
  ) {
    return "STREAMING_BOX"
  }
  if (lower.includes("ipad") || lower.includes("tablet") || lower.includes("kindle fire")) {
    return "TABLET"
  }
  if (
    lower.includes("iphone") ||
    lower.includes("android") && (lower.includes("phone") || lower.includes("mobile") || lower.includes("pixel") || lower.includes("galaxy") || lower.includes("samsung sm-") || lower.includes("oneplus") || lower.includes("xiaomi")) ||
    lower.includes("ios") && !lower.includes("ipad") && !lower.includes("apple tv")
  ) {
    return "PHONE"
  }
  if (
    lower.includes("chrome") ||
    lower.includes("safari") ||
    lower.includes("firefox") ||
    lower.includes("edge") ||
    lower.includes("pc") ||
    lower.includes("mac") ||
    lower.includes("windows") ||
    lower.includes("linux") ||
    lower.includes("browser") ||
    lower.includes("desktop") ||
    lower.includes("html5")
  ) {
    return "WEB_BROWSER"
  }
  if (
    lower.includes("tv") ||
    lower.includes("lg ") ||
    lower.includes("samsung") ||
    lower.includes("sony") ||
    lower.includes("vizio") ||
    lower.includes("hisense") ||
    lower.includes("tcl") ||
    lower.includes("philips") ||
    lower.includes("panasonic") ||
    lower.includes("webos") ||
    lower.includes("tizen") ||
    lower.includes("bravia")
  ) {
    return "SMART_TV"
  }
  return "OTHER"
}

export function getNetflixWeekdayName(index: number): string {
  return WEEKDAY_NAMES[index] ?? "Saturday"
}

export function formatNetflixHourLabel(hour: number): string {
  const normalized = ((Math.floor(hour) % 24) + 24) % 24
  return `${String(normalized).padStart(2, "0")}:00`
}

export function formatNetflixRangeLabel(range: NetflixAnalysisRange): string {
  if (range === "all") return "All time"
  if (range === "last12Months") return "Latest 12 months"
  return range.replace("year:", "")
}

export function formatNetflixCurrency(amount: number, currency: string): string {
  const code = (currency || "USD").trim().toUpperCase()
  try {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: code,
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(amount)
  } catch {
    return `${code} ${amount.toFixed(2)}`
  }
}

export function getNetflixAvailableYears(dataset: NetflixDataset, profile?: string | null): number[] {
  const years = new Set<number>()
  for (const ev of dataset.events) {
    if (ev.isSupplemental) continue
    if (profile && ev.profileName !== profile) continue
    if (ev.localYear >= 2005 && ev.localYear <= 2035) {
      years.add(ev.localYear)
    }
  }
  return Array.from(years).sort((a, b) => b - a)
}

function dayDiff(dateA: string, dateB: string): number {
  const a = Date.parse(`${dateA}T00:00:00Z`)
  const b = Date.parse(`${dateB}T00:00:00Z`)
  if (!Number.isFinite(a) || !Number.isFinite(b)) return 0
  return Math.round((b - a) / 86_400_000)
}

function computeLongestStreak(sortedUniqueDates: string[]): { days: number; startDate: string; endDate: string } {
  if (sortedUniqueDates.length === 0) return { days: 0, startDate: "", endDate: "" }
  let bestLen = 1
  let bestStart = sortedUniqueDates[0]
  let bestEnd = sortedUniqueDates[0]

  let runLen = 1
  let runStart = sortedUniqueDates[0]
  for (let i = 1; i < sortedUniqueDates.length; i += 1) {
    const prev = sortedUniqueDates[i - 1]
    const curr = sortedUniqueDates[i]
    if (dayDiff(prev, curr) === 1) {
      runLen += 1
      if (runLen > bestLen) {
        bestLen = runLen
        bestStart = runStart
        bestEnd = curr
      }
    } else {
      runLen = 1
      runStart = curr
    }
  }
  return { days: bestLen, startDate: bestStart, endDate: bestEnd }
}

function resolveCutoffDateForLast12Months(latestDate: string): string {
  const [yStr, mStr, dStr] = latestDate.split("-")
  const y = Number(yStr)
  const m = Number(mStr)
  const d = Number(dStr)
  if (!Number.isFinite(y) || !Number.isFinite(m) || !Number.isFinite(d)) return "1970-01-01"
  const prevYear = y - 1
  const padM = String(m).padStart(2, "0")
  const padD = String(Math.min(d, 28)).padStart(2, "0")
  return `${prevYear}-${padM}-${padD}`
}

function computeArchetype(input: {
  hasExactDuration: boolean
  hasTimeOfDay: boolean
  nightOwlPct: number
  weekendPct: number
  seriesSharePct: number
  bingeSessionCount: number
  dnfCount: number
  uniqueShows: number
  topShowSharePct: number
  rewatchTotal: number
}): NetflixArchetype {
  const {
    hasExactDuration,
    hasTimeOfDay,
    nightOwlPct,
    weekendPct,
    seriesSharePct,
    bingeSessionCount,
    dnfCount,
    uniqueShows,
    topShowSharePct,
    rewatchTotal,
  } = input

  if (hasTimeOfDay && nightOwlPct >= 28) {
    return {
      id: "midnight-binge-architect",
      title: "Midnight Binge Architect",
      tagline: "Your 'just one more episode' promise rarely survives past midnight.",
      traits: ["Late-night peak", "Auto-next regular", "Deep-hour focus"],
    }
  }
  if (topShowSharePct >= 18 || rewatchTotal >= 12) {
    return {
      id: "comfort-rewatch-devotee",
      title: "Comfort Rewatch Devotee",
      tagline: "You know every line already — and press play anyway because it feels like home.",
      traits: ["Loyalty loops", "Comfort canon", "Zero decision fatigue"],
    }
  }
  if (hasExactDuration && dnfCount >= 8 && uniqueShows > 0 && dnfCount / uniqueShows >= 0.22) {
    return {
      id: "ruthless-pilot-critic",
      title: "Ruthless Pilot Critic",
      tagline: "Ten minutes to hook you, or it goes straight to the abandoned pile.",
      traits: ["Fast drop reflex", "High standards", "Pilot tester"],
    }
  }
  if (seriesSharePct < 45) {
    return {
      id: "feature-film-purist",
      title: "Feature Film Purist",
      tagline: "You prefer a complete two-hour story arc over a five-season commitment.",
      traits: ["Movie-first queue", "Complete arcs", "Weekend cinema"],
    }
  }
  if (bingeSessionCount >= 8) {
    return {
      id: "marathon-season-sprinter",
      title: "Marathon Season Sprinter",
      tagline: "Why stretch a season across a month when a single weekend exists?",
      traits: ["Multi-episode sprints", "Series devourer", "Cliffhanger magnet"],
    }
  }
  if (weekendPct >= 42) {
    return {
      id: "weekend-couch-curator",
      title: "Weekend Couch Curator",
      tagline: "Disciplined all week, fully booked on the sofa by Friday night.",
      traits: ["Weekend ritual", "Balanced queue", "Intentional viewer"],
    }
  }
  return {
    id: "eclectic-queue-explorer",
    title: "Eclectic Queue Explorer",
    tagline: "Part prestige drama, part comfort film, always chasing the next great story.",
    traits: ["Genre hopper", "Steady cadence", "Curious catalog"],
  }
}

export interface AnalyzeNetflixOptions {
  profile?: string | null
  includeSupplemental?: boolean
  estimatedMonthlyPlan?: number | null
}

export function analyzeNetflixDataset(
  dataset: NetflixDataset,
  range: NetflixAnalysisRange = "all",
  options: AnalyzeNetflixOptions = {},
): NetflixAnalysis {
  const activeProfile = options.profile && dataset.profiles.includes(options.profile) ? options.profile : null
  const includeSupplemental = Boolean(options.includeSupplemental)

  // Profile summary across entire dataset (non-supplemental)
  const profileMap = new Map<string, { plays: number; seconds: number }>()
  for (const name of dataset.profiles) {
    profileMap.set(name, { plays: 0, seconds: 0 })
  }
  for (const ev of dataset.events) {
    if (ev.isSupplemental) continue
    const entry = profileMap.get(ev.profileName) ?? { plays: 0, seconds: 0 }
    entry.plays += 1
    entry.seconds += ev.durationSeconds
    profileMap.set(ev.profileName, entry)
  }
  const profiles = Array.from(profileMap.entries())
    .map(([name, st]) => ({
      name,
      plays: st.plays,
      hours: Math.round((st.seconds / 3600) * 10) / 10,
    }))
    .sort((a, b) => (b.hours || b.plays) - (a.hours || a.plays))

  // Filter by profile first
  const profileEvents = activeProfile
    ? dataset.events.filter((ev) => ev.profileName === activeProfile)
    : dataset.events

  // Determine dataset latest non-supplemental date for last12Months cutoff & DNF staleness check
  let globalLatestDate = ""
  for (const ev of profileEvents) {
    if (!ev.isSupplemental && (!globalLatestDate || ev.localDate > globalLatestDate)) {
      globalLatestDate = ev.localDate
    }
  }
  const last12Cutoff = globalLatestDate ? resolveCutoffDateForLast12Months(globalLatestDate) : ""
  const targetYear = range.startsWith("year:") ? Number(range.slice(5)) : null

  const matchesRange = (ev: NetflixWatchEvent): boolean => {
    if (range === "all") return true
    if (range === "last12Months") return ev.localDate >= last12Cutoff
    return targetYear !== null && ev.localYear === targetYear
  }

  const rangedAll = profileEvents.filter(matchesRange)

  // Separate supplemental (hooks/trailers/teasers/recaps) from real feature/episode plays
  const supplementalEvents: NetflixWatchEvent[] = []
  const coreEvents: NetflixWatchEvent[] = []
  for (const ev of rangedAll) {
    if (ev.isSupplemental) {
      supplementalEvents.push(ev)
      if (includeSupplemental) coreEvents.push(ev)
    } else {
      coreEvents.push(ev)
    }
  }

  // Trailer tax breakdown
  const suppTypeMap = new Map<string, { count: number; seconds: number }>()
  let suppSeconds = 0
  for (const ev of supplementalEvents) {
    suppSeconds += ev.durationSeconds
    const key = ev.supplementalType || "TRAILER"
    const prev = suppTypeMap.get(key) ?? { count: 0, seconds: 0 }
    prev.count += 1
    prev.seconds += ev.durationSeconds
    suppTypeMap.set(key, prev)
  }
  const trailerTax: NetflixTrailerTax = {
    count: supplementalEvents.length,
    hours: Math.round((suppSeconds / 3600) * 10) / 10,
    minutes: Math.round(suppSeconds / 60),
    shareOfRawRowsPct:
      rangedAll.length > 0 ? Math.round((supplementalEvents.length / rangedAll.length) * 1000) / 10 : 0,
    topTypes: Array.from(suppTypeMap.entries())
      .map(([type, st]) => ({
        type,
        label: SUPPLEMENTAL_LABELS[type] ?? type.replace(/_/g, " "),
        count: st.count,
        minutes: Math.round(st.seconds / 60),
      }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 5),
  }

  const hasExactDuration = dataset.source.hasExactDuration
  const hasTimeOfDay = dataset.source.hasTimeOfDay
  const hasDevices = dataset.source.hasDevices

  // Aggregate core metrics
  let totalSeconds = 0
  let seriesPlays = 0
  let moviePlays = 0
  let seriesSeconds = 0
  let movieSeconds = 0
  let earliestDate = ""
  let latestDate = ""

  const uniqueDates = new Set<string>()
  const hourlyValues = Array<number>(24).fill(0)
  const weekdayValues = Array<number>(7).fill(0)
  const weekdayHours: number[][] = Array.from({ length: 7 }, () => Array<number>(24).fill(0))

  const showAcc = new Map<
    string,
    {
      title: string
      isSeries: boolean
      plays: number
      seconds: number
      episodes: Set<string>
      seasons: Set<string>
      days: Map<string, number>
      firstDate: string
      lastDate: string
      titleCounts: Map<string, number>
    }
  >()

  const titleRepeatAcc = new Map<
    string,
    {
      title: string
      showTitle: string
      isSeries: boolean
      plays: number
      seconds: number
      firstDate: string
      lastDate: string
    }
  >()

  const dayAcc = new Map<
    string,
    { plays: number; seconds: number; showCounts: Map<string, number>; showSeconds: Map<string, number> }
  >()
  const monthAcc = new Map<
    string,
    { plays: number; seconds: number; seriesPlays: number; moviePlays: number }
  >()
  const yearAcc = new Map<number, { plays: number; seconds: number; shows: Set<string> }>()
  const deviceAcc = new Map<NetflixDeviceCategory, { plays: number; seconds: number }>()

  for (const ev of coreEvents) {
    totalSeconds += ev.durationSeconds
    if (ev.isSeries) {
      seriesPlays += 1
      seriesSeconds += ev.durationSeconds
    } else {
      moviePlays += 1
      movieSeconds += ev.durationSeconds
    }

    if (!earliestDate || ev.localDate < earliestDate) earliestDate = ev.localDate
    if (!latestDate || ev.localDate > latestDate) latestDate = ev.localDate
    uniqueDates.add(ev.localDate)

    const weight = hasExactDuration ? ev.durationSeconds / 3600 : 1
    if (hasTimeOfDay) {
      hourlyValues[ev.localHour] += weight
      weekdayHours[ev.localWeekday][ev.localHour] += weight
    }
    weekdayValues[ev.localWeekday] += weight

    // Show rollup
    const showKey = ev.showTitle.toLowerCase()
    let s = showAcc.get(showKey)
    if (!s) {
      s = {
        title: ev.showTitle,
        isSeries: ev.isSeries,
        plays: 0,
        seconds: 0,
        episodes: new Set<string>(),
        seasons: new Set<string>(),
        days: new Map<string, number>(),
        firstDate: ev.localDate,
        lastDate: ev.localDate,
        titleCounts: new Map<string, number>(),
      }
      showAcc.set(showKey, s)
    }
    s.plays += 1
    s.seconds += ev.durationSeconds
    if (ev.isSeries) s.isSeries = true
    s.episodes.add(ev.title.toLowerCase())
    if (ev.seasonLabel) s.seasons.add(ev.seasonLabel.toLowerCase())
    s.days.set(ev.localDate, (s.days.get(ev.localDate) ?? 0) + 1)
    if (ev.localDate < s.firstDate) s.firstDate = ev.localDate
    if (ev.localDate > s.lastDate) s.lastDate = ev.localDate
    s.titleCounts.set(ev.title.toLowerCase(), (s.titleCounts.get(ev.title.toLowerCase()) ?? 0) + 1)

    // Exact title repeat rollup (ignore ultra-short accidental < 90s starts in deep mode)
    if (!hasExactDuration || ev.durationSeconds >= 90) {
      const tKey = ev.title.toLowerCase()
      let tr = titleRepeatAcc.get(tKey)
      if (!tr) {
        tr = {
          title: ev.title,
          showTitle: ev.showTitle,
          isSeries: ev.isSeries,
          plays: 0,
          seconds: 0,
          firstDate: ev.localDate,
          lastDate: ev.localDate,
        }
        titleRepeatAcc.set(tKey, tr)
      }
      tr.plays += 1
      tr.seconds += ev.durationSeconds
      if (ev.localDate < tr.firstDate) tr.firstDate = ev.localDate
      if (ev.localDate > tr.lastDate) tr.lastDate = ev.localDate
    }

    // Day rollup
    let d = dayAcc.get(ev.localDate)
    if (!d) {
      d = { plays: 0, seconds: 0, showCounts: new Map(), showSeconds: new Map() }
      dayAcc.set(ev.localDate, d)
    }
    d.plays += 1
    d.seconds += ev.durationSeconds
    d.showCounts.set(ev.showTitle, (d.showCounts.get(ev.showTitle) ?? 0) + 1)
    d.showSeconds.set(ev.showTitle, (d.showSeconds.get(ev.showTitle) ?? 0) + ev.durationSeconds)

    // Month rollup
    let m = monthAcc.get(ev.localMonth)
    if (!m) {
      m = { plays: 0, seconds: 0, seriesPlays: 0, moviePlays: 0 }
      monthAcc.set(ev.localMonth, m)
    }
    m.plays += 1
    m.seconds += ev.durationSeconds
    if (ev.isSeries) m.seriesPlays += 1
    else m.moviePlays += 1

    // Year rollup
    let y = yearAcc.get(ev.localYear)
    if (!y) {
      y = { plays: 0, seconds: 0, shows: new Set() }
      yearAcc.set(ev.localYear, y)
    }
    y.plays += 1
    y.seconds += ev.durationSeconds
    y.shows.add(showKey)

    // Device rollup
    if (hasDevices) {
      const prevDev = deviceAcc.get(ev.deviceCategory) ?? { plays: 0, seconds: 0 }
      prevDev.plays += 1
      prevDev.seconds += ev.durationSeconds
      deviceAcc.set(ev.deviceCategory, prevDev)
    }
  }

  const totalPlays = coreEvents.length
  const totalHours = hasExactDuration ? Math.round((totalSeconds / 3600) * 10) / 10 : 0
  const totalDaysEquiv = hasExactDuration ? Math.round((totalHours / 24) * 10) / 10 : 0
  const activeDays = uniqueDates.size

  // Build top shows / series / movies
  const totalWeight = hasExactDuration ? Math.max(totalSeconds, 1) : Math.max(totalPlays, 1)
  const allShows: NetflixShowSummary[] = Array.from(showAcc.values())
    .map((s) => {
      let maxInDay = 0
      for (const cnt of s.days.values()) {
        if (cnt > maxInDay) maxInDay = cnt
      }
      let rewatchCount = 0
      for (const cnt of s.titleCounts.values()) {
        if (cnt > 1) rewatchCount += cnt - 1
      }
      const metricWeight = hasExactDuration ? s.seconds : s.plays
      return {
        title: s.title,
        isSeries: s.isSeries,
        plays: s.plays,
        hours: hasExactDuration ? Math.round((s.seconds / 3600) * 10) / 10 : 0,
        sharePct: Math.round((metricWeight / totalWeight) * 1000) / 10,
        uniqueEpisodes: s.episodes.size,
        seasonsCount: Math.max(s.seasons.size, s.isSeries ? 1 : 0),
        activeDays: s.days.size,
        maxEpisodesInOneDay: maxInDay,
        firstDate: s.firstDate,
        lastDate: s.lastDate,
        rewatchCount,
      }
    })
    .sort((a, b) => (hasExactDuration ? b.hours - a.hours || b.plays - a.plays : b.plays - a.plays))

  const topSeries = allShows.filter((s) => s.isSeries)
  const topMovies = allShows.filter((s) => !s.isSeries)

  const topRepeats: NetflixTitleRepeat[] = Array.from(titleRepeatAcc.values())
    .filter((item) => item.plays >= 2)
    .map((item) => ({
      title: item.title,
      showTitle: item.showTitle,
      isSeries: item.isSeries,
      plays: item.plays,
      hours: hasExactDuration ? Math.round((item.seconds / 3600) * 10) / 10 : 0,
      firstDate: item.firstDate,
      lastDate: item.lastDate,
    }))
    .sort((a, b) => b.plays - a.plays || b.hours - a.hours)
    .slice(0, 30)

  // DNF / Abandoned Show Radar (Deep Mode only — requires verified Duration!)
  const dnfItems: NetflixDnfItem[] = []
  let totalDnfMinutes = 0
  if (hasExactDuration && latestDate) {
    for (const s of showAcc.values()) {
      const minutes = Math.round(s.seconds / 60)
      const idleDays = dayDiff(s.lastDate, globalLatestDate || latestDate)
      if (!s.isSeries) {
        // Movie started (>= 2 min so not accidental click) and abandoned under 15 min total
        if (s.seconds >= 120 && s.seconds < 900 && idleDays >= 14) {
          dnfItems.push({
            title: s.title,
            isSeries: false,
            minutesWatched: minutes,
            episodesTried: 1,
            lastTriedDate: s.lastDate,
            reason: "short_movie_bail",
          })
          totalDnfMinutes += minutes
        }
      } else {
        // Series sampled (<= 2 unique episodes and < 45 min total) and never resumed for >= 30 days
        if (s.episodes.size <= 2 && s.seconds >= 180 && s.seconds < 2700 && idleDays >= 30) {
          dnfItems.push({
            title: s.title,
            isSeries: true,
            minutesWatched: minutes,
            episodesTried: s.episodes.size,
            lastTriedDate: s.lastDate,
            reason: "early_series_drop",
          })
          totalDnfMinutes += minutes
        }
      }
    }
    dnfItems.sort((a, b) => b.lastTriedDate.localeCompare(a.lastTriedDate) || a.minutesWatched - b.minutesWatched)
  }

  // Binge Sessions: >= 3 episodes of the same series on the same calendar day
  const bingeSessions: NetflixBingeSession[] = []
  for (const [date, d] of dayAcc.entries()) {
    for (const [showTitle, cnt] of d.showCounts.entries()) {
      const showEntry = showAcc.get(showTitle.toLowerCase())
      if (showEntry?.isSeries && cnt >= 3) {
        bingeSessions.push({
          showTitle,
          date,
          episodes: cnt,
          hours: hasExactDuration ? Math.round(((d.showSeconds.get(showTitle) ?? 0) / 3600) * 10) / 10 : 0,
        })
      }
    }
  }
  bingeSessions.sort((a, b) => b.episodes - a.episodes || b.hours - a.hours)

  const fastestCandidate = topSeries
    .filter((s) => s.plays >= 4)
    .map((s) => ({
      title: s.title,
      episodesPerActiveDay: Math.round((s.plays / Math.max(s.activeDays, 1)) * 10) / 10,
      plays: s.plays,
    }))
    .sort((a, b) => b.episodesPerActiveDay - a.episodesPerActiveDay || b.plays - a.plays)[0] ?? null

  // Busiest day & streak
  const sortedDates = Array.from(uniqueDates).sort()
  const longestStreak = computeLongestStreak(sortedDates)

  let busiestDay: NetflixAnalysis["busiestDay"] = null
  for (const [date, d] of dayAcc.entries()) {
    const better = !busiestDay
      ? true
      : hasExactDuration
        ? d.seconds > busiestDay.hours * 3600 || (d.seconds === busiestDay.hours * 3600 && d.plays > busiestDay.plays)
        : d.plays > busiestDay.plays
    if (better) {
      let topShow = ""
      let topShowPlays = 0
      for (const [name, cnt] of d.showCounts.entries()) {
        if (cnt > topShowPlays) {
          topShowPlays = cnt
          topShow = name
        }
      }
      busiestDay = {
        date,
        plays: d.plays,
        hours: hasExactDuration ? Math.round((d.seconds / 3600) * 10) / 10 : 0,
        topShow,
        topShowPlays,
      }
    }
  }

  // Peak hour, peak weekday, night owl %, weekend %
  let peakHour = 21
  let bestHourVal = -1
  let nightOwlVal = 0
  let totalHourVal = 0
  for (let h = 0; h < 24; h += 1) {
    const val = hourlyValues[h]
    totalHourVal += val
    if (h >= 23 || h <= 4) nightOwlVal += val
    if (val > bestHourVal) {
      bestHourVal = val
      peakHour = h
    }
  }
  const nightOwlPct = hasTimeOfDay && totalHourVal > 0 ? Math.round((nightOwlVal / totalHourVal) * 100) : 0

  let peakWeekdayIndex = 5
  let bestWeekdayVal = -1
  let weekendVal = 0
  let totalWeekdayVal = 0
  for (let w = 0; w < 7; w += 1) {
    const val = weekdayValues[w]
    totalWeekdayVal += val
    if (w >= 5) weekendVal += val
    if (val > bestWeekdayVal) {
      bestWeekdayVal = val
      peakWeekdayIndex = w
    }
  }
  const weekendPct = totalWeekdayVal > 0 ? Math.round((weekendVal / totalWeekdayVal) * 100) : 0

  // Devices
  const deviceTotalWeight = hasExactDuration ? Math.max(totalSeconds, 1) : Math.max(totalPlays, 1)
  const devices: NetflixDeviceStat[] = Array.from(deviceAcc.entries())
    .map(([category, st]) => ({
      category,
      label: DEVICE_LABELS[category],
      plays: st.plays,
      hours: Math.round((st.seconds / 3600) * 10) / 10,
      sharePct: Math.round(((hasExactDuration ? st.seconds : st.plays) / deviceTotalWeight) * 1000) / 10,
    }))
    .sort((a, b) => b.hours - a.hours || b.plays - a.plays)

  // Monthly & Yearly timelines
  const monthly: NetflixMonthlyPoint[] = Array.from(monthAcc.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([month, m]) => ({
      month,
      label: month,
      plays: m.plays,
      hours: hasExactDuration ? Math.round((m.seconds / 3600) * 10) / 10 : 0,
      seriesPlays: m.seriesPlays,
      moviePlays: m.moviePlays,
    }))

  const yearly: NetflixYearlyPoint[] = Array.from(yearAcc.entries())
    .sort(([a], [b]) => a - b)
    .map(([year, y]) => ({
      year,
      plays: y.plays,
      hours: hasExactDuration ? Math.round((y.seconds / 3600) * 10) / 10 : 0,
      uniqueShows: y.shows.size,
    }))

  // Optional Subscription Cost-Per-Hour ROI (Deep Mode only — requires verified hours!)
  let subscriptionRoi: NetflixRoiSummary | null = null
  if (hasExactDuration && totalHours > 0) {
    const rangedBills = dataset.billingRecords.filter((bill) => {
      if (range === "all") return true
      if (range === "last12Months") return bill.date >= last12Cutoff
      return targetYear !== null && bill.year === targetYear
    })

    if (rangedBills.length > 0) {
      const currency = rangedBills[0].currency || dataset.source.primaryCurrency || "USD"
      const sameCurrencyBills = rangedBills.filter((b) => b.currency === currency)
      const totalSpent = Math.round(sameCurrencyBills.reduce((sum, b) => sum + b.amount, 0) * 100) / 100
      const billByMonth = new Map<string, number>()
      for (const b of sameCurrencyBills) {
        billByMonth.set(b.month, (billByMonth.get(b.month) ?? 0) + b.amount)
      }
      const monthsBilled = billByMonth.size

      let bestValueMonth: NetflixRoiSummary["bestValueMonth"] = null
      let priciestMonth: NetflixRoiSummary["priciestMonth"] = null
      for (const [mKey, spent] of billByMonth.entries()) {
        const hrs = (monthAcc.get(mKey)?.seconds ?? 0) / 3600
        if (hrs < 0.5) continue
        const cph = Math.round((spent / hrs) * 100) / 100
        if (!bestValueMonth || cph < bestValueMonth.costPerHour) {
          bestValueMonth = { month: mKey, hours: Math.round(hrs * 10) / 10, costPerHour: cph }
        }
        if (!priciestMonth || cph > priciestMonth.costPerHour) {
          priciestMonth = { month: mKey, hours: Math.round(hrs * 10) / 10, costPerHour: cph }
        }
      }

      if (totalSpent > 0) {
        subscriptionRoi = {
          mode: "exact_billing",
          currency,
          totalSpent,
          monthsBilled,
          avgMonthlyPrice: Math.round((totalSpent / Math.max(monthsBilled, 1)) * 100) / 100,
          costPerHour: Math.round((totalSpent / totalHours) * 100) / 100,
          costPerPlay: Math.round((totalSpent / Math.max(totalPlays, 1)) * 100) / 100,
          bestValueMonth,
          priciestMonth,
        }
      }
    } else if (options.estimatedMonthlyPlan && options.estimatedMonthlyPlan > 0 && monthly.length > 0) {
      const monthsSpan = Math.max(monthly.length, 1)
      const totalSpent = Math.round(options.estimatedMonthlyPlan * monthsSpan * 100) / 100
      subscriptionRoi = {
        mode: "estimated_plan",
        currency: "USD",
        totalSpent,
        monthsBilled: monthsSpan,
        avgMonthlyPrice: options.estimatedMonthlyPlan,
        costPerHour: Math.round((totalSpent / totalHours) * 100) / 100,
        costPerPlay: Math.round((totalSpent / Math.max(totalPlays, 1)) * 100) / 100,
        bestValueMonth: null,
        priciestMonth: null,
      }
    }
  }

  // My List Graveyard (unwatched saved items)
  const filteredMyList = activeProfile
    ? dataset.myListItems.filter((item) => item.profileName === activeProfile || !item.profileName)
    : dataset.myListItems
  const watchedShowKeys = new Set<string>()
  for (const ev of profileEvents) {
    if (!ev.isSupplemental) {
      watchedShowKeys.add(ev.showTitle.toLowerCase())
      watchedShowKeys.add(ev.title.toLowerCase())
    }
  }
  const unwatchedMyList = filteredMyList
    .filter((item) => !watchedShowKeys.has(item.title.toLowerCase()))
    .sort((a, b) => a.addedDate.localeCompare(b.addedDate))

  const seriesHours = hasExactDuration ? Math.round((seriesSeconds / 3600) * 10) / 10 : 0
  const movieHours = hasExactDuration ? Math.round((movieSeconds / 3600) * 10) / 10 : 0
  const seriesSharePct = hasExactDuration
    ? totalSeconds > 0
      ? Math.round((seriesSeconds / totalSeconds) * 100)
      : 0
    : totalPlays > 0
      ? Math.round((seriesPlays / totalPlays) * 100)
      : 0

  const rewatchTotal = allShows.reduce((sum, s) => sum + s.rewatchCount, 0)
  const archetype = computeArchetype({
    hasExactDuration,
    hasTimeOfDay,
    nightOwlPct,
    weekendPct,
    seriesSharePct,
    bingeSessionCount: bingeSessions.length,
    dnfCount: dnfItems.length,
    uniqueShows: allShows.length,
    topShowSharePct: allShows[0]?.sharePct ?? 0,
    rewatchTotal,
  })

  return {
    mode: dataset.source.mode,
    range,
    rangeLabel: formatNetflixRangeLabel(range),
    activeProfile,
    profiles,
    hasExactDuration,
    hasTimeOfDay,
    hasDevices,
    includeSupplemental,

    totalPlays,
    totalHours,
    totalDaysEquiv,
    uniqueShows: allShows.length,
    seriesCount: topSeries.length,
    moviesCount: topMovies.length,
    seriesPlays,
    moviePlays,
    seriesHours,
    movieHours,
    seriesSharePct,
    activeDays,
    dailyAveragePlays: activeDays > 0 ? Math.round((totalPlays / activeDays) * 10) / 10 : 0,
    dailyAverageHours: hasExactDuration && activeDays > 0 ? Math.round((totalHours / activeDays) * 10) / 10 : 0,
    earliestDate,
    latestDate,

    longestStreak,
    busiestDay,

    topShows: allShows,
    topSeries,
    topMovies,
    topRepeats,

    trailerTax,
    dnfRadar: {
      items: dnfItems.slice(0, 24),
      totalCount: dnfItems.length,
      totalMinutesSampled: totalDnfMinutes,
    },
    bingeStats: {
      sessionCount: bingeSessions.length,
      topSessions: bingeSessions.slice(0, 12),
      fastestShow: fastestCandidate,
    },
    myListGraveyard: {
      totalSaved: filteredMyList.length,
      unwatchedCount: unwatchedMyList.length,
      oldestUnwatched: unwatchedMyList.slice(0, 12),
    },

    devices,
    monthly,
    yearly,
    hourlyValues: hourlyValues.map((v) => Math.round(v * 10) / 10),
    weekdayValues: weekdayValues.map((v) => Math.round(v * 10) / 10),
    weekdayHours: weekdayHours.map((row) => row.map((v) => Math.round(v * 10) / 10)),
    peakHour,
    peakWeekdayIndex,
    nightOwlPct,
    weekendPct,

    subscriptionRoi,
    archetype,
  }
}

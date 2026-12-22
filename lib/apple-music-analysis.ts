export type AppleMusicDeviceType =
  | "IPHONE"
  | "HOMEPOD"
  | "MACINTOSH"
  | "IPAD"
  | "WINDOWS"
  | "ANDROID"
  | "WATCH"
  | "WEB"
  | "OTHER"

export type AppleMusicAnalysisRange = "all" | "last12Months" | `year:${number}`

export interface AppleMusicPlayEvent {
  timestamp: number
  utcOffsetSeconds: number
  localYear: number
  localMonth: number
  localDate: string
  localWeekday: number // 0 = Mon .. 6 = Sun
  localHour: number // 0 .. 23
  durationMs: number
  mediaDurationMs?: number
  songName: string
  artistName: string
  artistMatched: boolean
  albumName: string
  trackId?: string
  endReason: string
  device: AppleMusicDeviceType
  siri: boolean
  spatial: boolean
  containerType: string
  featureGroup: string
  shuffle: boolean
  repeat: boolean
  autoPlay: boolean
  offline: boolean
  isNonCatalog?: boolean
  storefront?: string
  playCount?: number
  skipCount?: number
}

export interface AppleMusicLyricEvent {
  songName: string
  artistName: string
  durationMs: number
  localDate: string
  localYear: number
  trackId?: string
}

export interface AppleMusicGenreSession {
  date: string
  durationMs: number
  genres: string[]
}

export interface AppleMusicFavoriteItem {
  description: string
  trackId?: string
  preference: "LIKE" | "DISLIKE"
  date: string
}

export interface AppleMusicSubscriptionOrder {
  date: string
  year: number
  eventName: string
  planType: string
  description: string
  currency: string
  price: number
}

export type AppleMusicImportSourceFormat =
  | "full_zip"
  | "play_activity_csv"
  | "daily_tracks_csv"
  | "multi_file"
  | "sample"

export interface AppleMusicDatasetSource {
  format: AppleMusicImportSourceFormat
  fileCount: number
  playActivityRows: number
  dailyTracksRows: number
  joinMatchedCount: number
  joinCatalogCount: number
  ignoredGameCenterPart2?: boolean
  hasSubscriptionRoi: boolean
  storefront: string
  timezoneAssumed: boolean
}

export interface AppleMusicDataset {
  plays: AppleMusicPlayEvent[]
  lyrics: AppleMusicLyricEvent[]
  genreSessions: AppleMusicGenreSession[]
  favorites: AppleMusicFavoriteItem[]
  subscriptions: AppleMusicSubscriptionOrder[]
  firstSubscriptionDate?: string
  isSample?: boolean
  sampleArtworkMap?: Record<string, string>
  source: AppleMusicDatasetSource
}

export interface AppleMusicRankedArtist {
  name: string
  hours: number
  plays: number
  uniqueTracks: number
  sharePct: number
  firstDate: string
  lastDate: string
  sampleTrackId?: string
  directPayout?: number
}

export interface AppleMusicRankedTrack {
  songName: string
  artistName: string
  albumName: string
  trackId?: string
  hours: number
  plays: number
  completionPct: number
  skipCount: number
}

export interface AppleMusicRankedAlbum {
  albumName: string
  artistName: string
  trackId?: string
  hours: number
  plays: number
}

export interface AppleMusicSkippedTrack {
  songName: string
  artistName: string
  trackId?: string
  skips: number
  events: number
  skipRatePct: number
}

export interface AppleMusicDeviceStat {
  device: AppleMusicDeviceType
  label: string
  hours: number
  events: number
  sharePct: number
}

export interface AppleMusicYearRow {
  year: number
  hours: number
  qualifiedPlays: number
  activeDays: number
  completionPct: number
  topArtist: string
  topArtistHours: number
  topTrack: string
  topTrackPlays: number
  iphoneHours: number
  homepodHours: number
  macHours: number
  otherHours: number
  siriPct: number
}

export interface AppleMusicLyricSummary {
  totalEvents: number
  totalHours: number
  topSongs: Array<{
    songName: string
    artistName: string
    count: number
    peakDate: string
    peakDateCount: number
    trackId?: string
  }>
}

export interface AppleMusicForgottenGem {
  songName: string
  artistName: string
  earlyPlays: number
  lastPlayedDate: string
  trackId?: string
}

export interface AppleMusicSubscriptionRoi {
  currency: string
  totalSpend: number
  paidMonths: number
  avgCostPerHour: number
  avgCostPerPlay: number
  firstDate: string
  breakGapDays: number
  bestYear: { year: number; costPerHour: number; spend: number; hours: number } | null
  worstYear: { year: number; costPerHour: number; spend: number; hours: number } | null
  priceMilestones: Array<{ date: string; label: string; price: number; planType: string }>
  yearlyRoi: Array<{ year: number; spend: number; months: number; hours: number; costPerHour: number }>
  artistPayouts: Array<{ name: string; sharePct: number; payout: number; sampleTrackId?: string }>
}

export interface AppleMusicArchetype {
  title: string
  tagline: string
  traits: string[]
}

export interface AppleMusicAnalysis {
  range: AppleMusicAnalysisRange
  rangeLabel: string
  totalHours: number
  totalMinutes: number
  totalDaysEquiv: number
  totalEvents: number
  qualifiedPlays: number
  uniqueArtists: number
  uniqueTracks: number
  uniqueAlbums: number
  activeDays: number
  avgDailyMinutes: number
  repeatRatePct: number
  earliestDate: string
  latestDate: string
  longestStreak: { days: number; start: string; end: string }
  biggestDay: { date: string; hours: number; plays: number }
  endReasons: {
    naturalEnd: { count: number; pct: number }
    paused: { count: number; pct: number }
    skippedForward: { count: number; pct: number }
    manualSwitch: { count: number; pct: number }
    suspended: { count: number; pct: number }
    scrub: { count: number; pct: number }
    other: { count: number; pct: number }
  }
  topArtists: AppleMusicRankedArtist[]
  topTracks: AppleMusicRankedTrack[]
  topAlbums: AppleMusicRankedAlbum[]
  mostSkipped: AppleMusicSkippedTrack[]
  heatmap: number[][] // 7 x 24 hours
  hourlyHours: number[] // 24 hours
  peakHour: number
  peakWeekdayIndex: number
  peakSlotHours: number
  nightOwlPct: number
  yearlyChronicle: AppleMusicYearRow[]
  monthlyChronicle: Array<{ ym: string; hours: number; plays: number }>
  devices: AppleMusicDeviceStat[]
  features: Array<{ name: string; hours: number; sharePct: number }>
  habits: {
    siriHours: number
    siriPct: number
    spatialEvents: number
    radioPct: number
    playlistPct: number
    albumPct: number
    shufflePct: number
    repeatPct: number
    autoPlayPct: number
    offlinePct: number
  }
  lyrics: AppleMusicLyricSummary
  forgottenGems: AppleMusicForgottenGem[]
  genres: Array<{ genre: string; hours: number; sessions: number }>
  favorites: AppleMusicFavoriteItem[]
  subscriptionRoi: AppleMusicSubscriptionRoi | null
  archetype: AppleMusicArchetype
}

const MS_PER_HOUR = 3_600_000
const QUALIFIED_PLAY_MS = 30_000
const WEEKDAY_NAMES = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"] as const

export const DEVICE_LABELS: Record<AppleMusicDeviceType, string> = {
  IPHONE: "iPhone",
  HOMEPOD: "HomePod",
  MACINTOSH: "Mac",
  IPAD: "iPad",
  WINDOWS: "Windows",
  ANDROID: "Android",
  WATCH: "Apple Watch",
  WEB: "Web Player",
  OTHER: "Other",
}

const FEATURE_LABELS: Record<string, string> = {
  siri: "Siri Voice",
  search: "Search",
  now_playing: "Autoplay / Now Playing",
  library: "Library & Playlists",
  listen_now: "Listen Now / Browse",
  other: "Other",
}

export function formatAppleMusicHourLabel(hour: number): string {
  const normalized = ((Math.floor(hour) % 24) + 24) % 24
  if (normalized === 0) return "12 AM"
  if (normalized < 12) return `${normalized} AM`
  if (normalized === 12) return "12 PM"
  return `${normalized - 12} PM`
}

export function getAppleMusicWeekdayName(index: number): string {
  return WEEKDAY_NAMES[((index % 7) + 7) % 7] ?? "Friday"
}

export function formatAppleMusicRangeLabel(range: AppleMusicAnalysisRange): string {
  if (range === "all") return "All time"
  if (range === "last12Months") return "Latest 12 months"
  return range.replace("year:", "")
}

export function formatCurrencyAmount(amount: number, currency: string, decimals = 2): string {
  const code = (currency || "USD").toUpperCase()
  const symbols: Record<string, string> = {
    USD: "$",
    CNY: "¥",
    RMB: "¥",
    JPY: "¥",
    EUR: "€",
    GBP: "£",
    CAD: "CA$",
    AUD: "A$",
    HKD: "HK$",
    TWD: "NT$",
    KRW: "₩",
  }
  const sym = symbols[code] ?? `${code} `
  const digits = code === "JPY" || code === "KRW" ? 0 : decimals
  return `${sym}${amount.toLocaleString("en-US", {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  })}`
}

export function getAppleMusicAvailableYears(dataset: AppleMusicDataset): number[] {
  const years = new Set<number>()
  for (const play of dataset.plays) {
    if (play.localYear >= 2015 && play.localYear <= 2035 && play.durationMs > 0) {
      years.add(play.localYear)
    }
  }
  return Array.from(years).sort((a, b) => b - a)
}

function round1(n: number): number {
  return Math.round(n * 10) / 10
}

function round2(n: number): number {
  return Math.round(n * 100) / 100
}

function dateDiffDays(a: string, b: string): number {
  const ta = Date.parse(`${a}T00:00:00Z`)
  const tb = Date.parse(`${b}T00:00:00Z`)
  if (!Number.isFinite(ta) || !Number.isFinite(tb)) return 0
  return Math.round((tb - ta) / 86_400_000)
}

function filterPlaysByRange(
  plays: AppleMusicPlayEvent[],
  range: AppleMusicAnalysisRange,
): AppleMusicPlayEvent[] {
  if (range === "all") return plays
  if (range.startsWith("year:")) {
    const targetYear = Number(range.slice(5))
    return plays.filter((p) => p.localYear === targetYear)
  }
  // last12Months relative to newest play timestamp
  let maxTs = 0
  for (const p of plays) {
    if (p.timestamp > maxTs) maxTs = p.timestamp
  }
  if (!maxTs) return plays
  const cutoff = maxTs - 365 * 86_400_000
  return plays.filter((p) => p.timestamp >= cutoff)
}

function computeSubscriptionRoi(
  dataset: AppleMusicDataset,
  allPlays: AppleMusicPlayEvent[],
  filteredPlays: AppleMusicPlayEvent[],
  range: AppleMusicAnalysisRange,
  topArtists: AppleMusicRankedArtist[],
  totalFilteredHours: number,
): AppleMusicSubscriptionRoi | null {
  if (!dataset.subscriptions || dataset.subscriptions.length === 0) return null

  // Filter subscriptions to active range when a specific year is picked; keep all for all-time
  const allPaid = dataset.subscriptions.filter((s) => s.price > 0)
  if (allPaid.length === 0) return null

  const scopedPaid = range.startsWith("year:")
    ? allPaid.filter((s) => s.year === Number(range.slice(5)))
    : range === "last12Months"
      ? (() => {
          const latest = allPaid.reduce((acc, s) => (s.date > acc ? s.date : acc), "")
          if (!latest) return allPaid
          const cutoffMs = Date.parse(`${latest}T00:00:00Z`) - 365 * 86_400_000
          return allPaid.filter((s) => Date.parse(`${s.date}T00:00:00Z`) >= cutoffMs)
        })()
      : allPaid

  const totalSpend = round2(scopedPaid.reduce((sum, s) => sum + s.price, 0))
  if (totalSpend <= 0) return null

  // Pick dominant currency
  const curCounts = new Map<string, number>()
  for (const s of scopedPaid) {
    curCounts.set(s.currency, (curCounts.get(s.currency) ?? 0) + 1)
  }
  const currency = Array.from(curCounts.entries()).sort((a, b) => b[1] - a[1])[0]?.[0] || "USD"

  const paidMonths = scopedPaid.length
  const qualifiedCount = filteredPlays.reduce(
    (sum, p) => sum + (p.playCount ?? (p.durationMs >= QUALIFIED_PLAY_MS && p.songName ? 1 : 0)),
    0,
  )
  const avgCostPerHour = totalFilteredHours > 0 ? round2(totalSpend / totalFilteredHours) : 0
  const avgCostPerPlay = qualifiedCount > 0 ? Math.round((totalSpend / qualifiedCount) * 1000) / 1000 : 0

  // Chronological milestones & longest break gap across all Apple Music subscription rows
  const sortedAll = [...dataset.subscriptions].sort((a, b) => a.date.localeCompare(b.date))
  const firstDate = dataset.firstSubscriptionDate || sortedAll[0]?.date || ""
  const priceMilestones: Array<{ date: string; label: string; price: number; planType: string }> = []
  let prevKey = ""
  let breakGapDays = 0
  let prevDate = ""
  for (const row of sortedAll) {
    if (prevDate) {
      const gap = dateDiffDays(prevDate, row.date)
      if (gap > 45 && gap > breakGapDays) {
        breakGapDays = gap
      }
    }
    prevDate = row.date
    const planLabel = row.planType
      ? row.planType.charAt(0).toUpperCase() + row.planType.slice(1)
      : "Apple Music"
    const key = `${row.planType}|${row.price}`
    if (key !== prevKey) {
      priceMilestones.push({
        date: row.date.slice(0, 7),
        label:
          row.price === 0
            ? `${planLabel} Trial (${formatCurrencyAmount(0, row.currency, 0)})`
            : `${planLabel} ${formatCurrencyAmount(row.price, row.currency, row.price % 1 === 0 ? 0 : 2)}/mo`,
        price: row.price,
        planType: row.planType || "standard",
      })
      prevKey = key
    }
  }

  // Year-by-year ROI across full lifetime so user sees Best Value Year vs Most Expensive Year
  const yearSpend = new Map<number, { spend: number; months: number }>()
  for (const s of allPaid) {
    const cur = yearSpend.get(s.year) ?? { spend: 0, months: 0 }
    cur.spend += s.price
    cur.months += 1
    yearSpend.set(s.year, cur)
  }
  const yearHours = new Map<number, number>()
  for (const p of allPlays) {
    if (p.localYear >= 2015) {
      yearHours.set(p.localYear, (yearHours.get(p.localYear) ?? 0) + p.durationMs / MS_PER_HOUR)
    }
  }
  const yearlyRoi: Array<{ year: number; spend: number; months: number; hours: number; costPerHour: number }> = []
  let bestYear: AppleMusicSubscriptionRoi["bestYear"] = null
  let worstYear: AppleMusicSubscriptionRoi["worstYear"] = null

  const years = Array.from(yearSpend.keys()).sort((a, b) => a - b)
  for (const year of years) {
    const sp = yearSpend.get(year)!
    const hrs = round1(yearHours.get(year) ?? 0)
    const cph = hrs >= 1 ? round2(sp.spend / hrs) : 0
    yearlyRoi.push({ year, spend: round2(sp.spend), months: sp.months, hours: hrs, costPerHour: cph })
    if (hrs >= 5 && sp.months >= 3) {
      if (!bestYear || cph < bestYear.costPerHour) {
        bestYear = { year, costPerHour: cph, spend: round2(sp.spend), hours: hrs }
      }
      if (!worstYear || cph > worstYear.costPerHour) {
        worstYear = { year, costPerHour: cph, spend: round2(sp.spend), hours: hrs }
      }
    }
  }

  // Direct-to-Artist Payout simulation
  const artistPayouts = topArtists.slice(0, 6).map((a) => ({
    name: a.name,
    sharePct: a.sharePct,
    payout: round2((totalSpend * a.sharePct) / 100),
    sampleTrackId: a.sampleTrackId,
  }))

  return {
    currency,
    totalSpend,
    paidMonths,
    avgCostPerHour,
    avgCostPerPlay,
    firstDate,
    breakGapDays,
    bestYear,
    worstYear,
    priceMilestones: priceMilestones.slice(0, 6),
    yearlyRoi,
    artistPayouts,
  }
}

function classifyArchetype(params: {
  homepodPct: number
  siriPct: number
  completionPct: number
  radioPct: number
  nightOwlPct: number
  repeatRatePct: number
  skipPct: number
}): AppleMusicArchetype {
  const { homepodPct, siriPct, completionPct, radioPct, nightOwlPct, repeatRatePct, skipPct } = params
  if (homepodPct >= 35 || siriPct >= 28) {
    return {
      title: "Ambient Radio Resident",
      tagline: "Hands-free HomePod sessions, Siri cues, and long uninterrupted listening flow.",
      traits: [
        `${Math.round(completionPct)}% completion`,
        `${Math.round(radioPct)}% radio-led`,
        `${Math.round(siriPct)}% Siri-triggered`,
      ],
    }
  }
  if (completionPct >= 75 && skipPct <= 14) {
    return {
      title: "Full-Album Purist",
      tagline: "You let tracks breathe through the final outro instead of chasing the next skip.",
      traits: [
        `${Math.round(completionPct)}% natural end`,
        `Only ${skipPct.toFixed(1)}% skipped`,
        `${Math.round(repeatRatePct)}% repeat depth`,
      ],
    }
  }
  if (nightOwlPct >= 28) {
    return {
      title: "After-Hours Audiophile",
      tagline: "Your loudest Apple Music chapters wake up long after sunset.",
      traits: [
        `${Math.round(nightOwlPct)}% late-night`,
        `${Math.round(completionPct)}% finished`,
        `${Math.round(repeatRatePct)}% replays`,
      ],
    }
  }
  if (skipPct >= 22) {
    return {
      title: "Fast-Skip Curator",
      tagline: "You know within twenty seconds if a track earns the full runtime.",
      traits: [
        `${skipPct.toFixed(1)}% skip rate`,
        `${Math.round(100 - repeatRatePct)}% fresh discovery`,
        `${Math.round(radioPct)}% station mix`,
      ],
    }
  }
  return {
    title: "Catalog Devotee",
    tagline: "Steady daily listening anchored by trusted artists and full-length favorites.",
    traits: [
      `${Math.round(completionPct)}% natural end`,
      `${Math.round(repeatRatePct)}% replay loyalty`,
      `${Math.round(radioPct)}% station flow`,
    ],
  }
}

export function analyzeAppleMusicDataset(
  dataset: AppleMusicDataset,
  range: AppleMusicAnalysisRange = "all",
): AppleMusicAnalysis {
  const plays = filterPlaysByRange(dataset.plays, range)
  let totalDurMs = 0
  let qualifiedPlays = 0

  let naturalEnd = 0
  let paused = 0
  let skippedForward = 0
  let manualSwitch = 0
  let suspended = 0
  let scrub = 0
  let songEventCount = 0

  const artistMap = new Map<
    string,
    { ms: number; plays: number; tracks: Set<string>; first: string; last: string; tidCount: Map<string, number> }
  >()
  const trackMap = new Map<
    string,
    {
      songName: string
      artistName: string
      albumName: string
      trackId?: string
      ms: number
      plays: number
      events: number
      natural: number
      skips: number
    }
  >()
  const albumMap = new Map<
    string,
    {
      albumName: string
      artistMs: Map<string, number>
      trackId?: string
      ms: number
      plays: number
    }
  >()

  const heatmap = Array.from({ length: 7 }, () => Array<number>(24).fill(0))
  const hourlyMs = Array<number>(24).fill(0)
  const dayMap = new Map<string, { ms: number; plays: number }>()
  const monthMap = new Map<string, { ms: number; plays: number }>()
  const deviceMap = new Map<AppleMusicDeviceType, { ms: number; events: number }>()
  const featureMap = new Map<string, number>()

  let siriMs = 0
  let spatialEvents = 0
  let radioMs = 0
  let playlistMs = 0
  let albumMs = 0
  let shuffleCount = 0
  let repeatCount = 0
  let autoPlayCount = 0
  let offlineCount = 0
  let nightMs = 0
  let earliestDate = ""
  let latestDate = ""

  for (const p of plays) {
    const dur = Math.max(0, p.durationMs)
    totalDurMs += dur

    const evPlays = p.playCount ?? (dur >= QUALIFIED_PLAY_MS && p.songName ? 1 : 0)
    qualifiedPlays += evPlays

    if (p.localDate && dur > 0) {
      if (!earliestDate || p.localDate < earliestDate) earliestDate = p.localDate
      if (!latestDate || p.localDate > latestDate) latestDate = p.localDate
    }

    if (!p.songName) continue
    songEventCount += 1

    switch (p.endReason) {
      case "NATURAL_END_OF_TRACK":
        naturalEnd += 1
        break
      case "PLAYBACK_MANUALLY_PAUSED":
        paused += 1
        break
      case "TRACK_SKIPPED_FORWARDS":
        skippedForward += 1
        break
      case "MANUALLY_SELECTED_PLAYBACK_OF_A_DIFF_ITEM":
        manualSwitch += 1
        break
      case "PLAYBACK_SUSPENDED":
        suspended += 1
        break
      case "SCRUB_BEGIN":
      case "SCRUB_END":
        scrub += 1
        break
      default:
        break
    }

    // Artists (only matched catalog artists so "Unknown Artist" doesn't pollute leaderboard)
    if (p.artistMatched && p.artistName && p.artistName !== "Unknown Artist") {
      let a = artistMap.get(p.artistName)
      if (!a) {
        a = { ms: 0, plays: 0, tracks: new Set(), first: p.localDate, last: p.localDate, tidCount: new Map() }
        artistMap.set(p.artistName, a)
      }
      a.ms += dur
      a.plays += evPlays
      a.tracks.add(p.songName)
      if (p.localDate) {
        if (!a.first || p.localDate < a.first) a.first = p.localDate
        if (!a.last || p.localDate > a.last) a.last = p.localDate
      }
      if (p.trackId) {
        a.tidCount.set(p.trackId, (a.tidCount.get(p.trackId) ?? 0) + 1)
      }
    }

    // Tracks
    const tKey = `${p.artistName}\0${p.songName}`
    let t = trackMap.get(tKey)
    if (!t) {
      t = {
        songName: p.songName,
        artistName: p.artistName,
        albumName: p.albumName,
        trackId: p.trackId,
        ms: 0,
        plays: 0,
        events: 0,
        natural: 0,
        skips: 0,
      }
      trackMap.set(tKey, t)
    }
    t.ms += dur
    t.plays += evPlays
    t.events += 1
    if (!t.albumName && p.albumName) t.albumName = p.albumName
    if (!t.trackId && p.trackId) t.trackId = p.trackId
    if (p.endReason === "NATURAL_END_OF_TRACK") t.natural += 1
    t.skips += p.skipCount ?? (p.endReason === "TRACK_SKIPPED_FORWARDS" ? 1 : 0)

    // Albums
    if (p.albumName) {
      let alb = albumMap.get(p.albumName)
      if (!alb) {
        alb = { albumName: p.albumName, artistMs: new Map(), trackId: p.trackId, ms: 0, plays: 0 }
        albumMap.set(p.albumName, alb)
      }
      alb.ms += dur
      alb.plays += evPlays
      if (!alb.trackId && p.trackId) alb.trackId = p.trackId
      if (p.artistMatched && p.artistName) {
        alb.artistMs.set(p.artistName, (alb.artistMs.get(p.artistName) ?? 0) + dur)
      }
    }

    // Heatmap & Clock
    const dow = Math.min(6, Math.max(0, p.localWeekday))
    const hr = Math.min(23, Math.max(0, p.localHour))
    heatmap[dow][hr] += dur
    hourlyMs[hr] += dur
    if (hr >= 23 || hr <= 4) nightMs += dur

    // Daily & Monthly
    if (p.localDate && dur > 0) {
      const dRow = dayMap.get(p.localDate) ?? { ms: 0, plays: 0 }
      dRow.ms += dur
      dRow.plays += evPlays
      dayMap.set(p.localDate, dRow)

      const ym = p.localDate.slice(0, 7)
      const mRow = monthMap.get(ym) ?? { ms: 0, plays: 0 }
      mRow.ms += dur
      mRow.plays += evPlays
      monthMap.set(ym, mRow)
    }

    // Device & Feature & Habits
    const dStat = deviceMap.get(p.device) ?? { ms: 0, events: 0 }
    dStat.ms += dur
    dStat.events += 1
    deviceMap.set(p.device, dStat)

    const fg = FEATURE_LABELS[p.featureGroup] ?? FEATURE_LABELS.other
    featureMap.set(fg, (featureMap.get(fg) ?? 0) + dur)

    if (p.siri) siriMs += dur
    if (p.spatial) spatialEvents += 1
    if (p.containerType === "RADIO") radioMs += dur
    else if (p.containerType === "PLAYLIST") playlistMs += dur
    else if (p.containerType === "ALBUM") albumMs += dur
    if (p.shuffle) shuffleCount += 1
    if (p.repeat) repeatCount += 1
    if (p.autoPlay) autoPlayCount += 1
    if (p.offline) offlineCount += 1
  }

  const totalHours = round1(totalDurMs / MS_PER_HOUR)
  const totalMinutes = Math.round(totalDurMs / 60_000)
  const totalDaysEquiv = round1(totalDurMs / 86_400_000)
  const erDenom = songEventCount || 1
  const otherEr = Math.max(0, songEventCount - (naturalEnd + paused + skippedForward + manualSwitch + suspended + scrub))

  // Top Artists (top 100 for vault)
  const topArtists: AppleMusicRankedArtist[] = Array.from(artistMap.entries())
    .sort((a, b) => b[1].ms - a[1].ms)
    .slice(0, 100)
    .map(([name, info]) => {
      let sampleTrackId: string | undefined
      let bestTidCount = 0
      for (const [tid, count] of info.tidCount.entries()) {
        if (count > bestTidCount) {
          bestTidCount = count
          sampleTrackId = tid
        }
      }
      return {
        name,
        hours: round1(info.ms / MS_PER_HOUR),
        plays: info.plays,
        uniqueTracks: info.tracks.size,
        sharePct: totalDurMs > 0 ? round1((info.ms / totalDurMs) * 100) : 0,
        firstDate: info.first,
        lastDate: info.last,
        sampleTrackId,
      }
    })

  // Top Tracks (top 100)
  const topTracks: AppleMusicRankedTrack[] = Array.from(trackMap.values())
    .sort((a, b) => b.ms - a.ms)
    .slice(0, 100)
    .map((t) => ({
      songName: t.songName,
      artistName: t.artistName,
      albumName: t.albumName,
      trackId: t.trackId,
      hours: round1(t.ms / MS_PER_HOUR),
      plays: t.plays,
      completionPct: t.events > 0 ? round1((t.natural / t.events) * 100) : 0,
      skipCount: t.skips,
    }))

  // Top Albums (top 24)
  const topAlbums: AppleMusicRankedAlbum[] = Array.from(albumMap.values())
    .sort((a, b) => b.ms - a.ms)
    .slice(0, 24)
    .map((alb) => {
      const primaryArtist =
        Array.from(alb.artistMs.entries()).sort((a, b) => b[1] - a[1])[0]?.[0] || "Various Artists"
      return {
        albumName: alb.albumName,
        artistName: primaryArtist,
        trackId: alb.trackId,
        hours: round1(alb.ms / MS_PER_HOUR),
        plays: alb.plays,
      }
    })

  // Most Skipped
  const mostSkipped: AppleMusicSkippedTrack[] = Array.from(trackMap.values())
    .filter((t) => t.events >= 5 && t.skips >= 3)
    .sort((a, b) => b.skips - a.skips || b.skips / b.events - a.skips / a.events)
    .slice(0, 10)
    .map((t) => ({
      songName: t.songName,
      artistName: t.artistName,
      trackId: t.trackId,
      skips: t.skips,
      events: t.events,
      skipRatePct: round1((t.skips / t.events) * 100),
    }))

  // Heatmap hours & Peak
  let peakWeekdayIndex = 0
  let peakSlotMs = -1
  const heatmapHours = heatmap.map((row, di) =>
    row.map((val) => {
      if (val > peakSlotMs) {
        peakSlotMs = val
        peakWeekdayIndex = di
      }
      return round2(val / MS_PER_HOUR)
    }),
  )
  const hourlyHours = hourlyMs.map((ms) => round2(ms / MS_PER_HOUR))
  // Compute overall peak hour by total hourly sum
  let peakClockHour = 0
  let peakClockMs = -1
  for (let h = 0; h < 24; h += 1) {
    if (hourlyMs[h] > peakClockMs) {
      peakClockMs = hourlyMs[h]
      peakClockHour = h
    }
  }

  // Active days, streaks, biggest day
  const sortedDays = Array.from(dayMap.keys()).sort()
  const activeDays = sortedDays.length
  let longestStreakDays = 0
  let streakStart = ""
  let streakEnd = ""
  let curStreak = 0
  let curStart = ""
  let prevDay = ""
  let biggestDay = { date: "", hours: 0, plays: 0 }

  for (const d of sortedDays) {
    const info = dayMap.get(d)!
    const hrs = round1(info.ms / MS_PER_HOUR)
    if (hrs > biggestDay.hours) {
      biggestDay = { date: d, hours: hrs, plays: info.plays }
    }
    if (prevDay && dateDiffDays(prevDay, d) === 1) {
      curStreak += 1
    } else {
      curStreak = 1
      curStart = d
    }
    if (curStreak > longestStreakDays) {
      longestStreakDays = curStreak
      streakStart = curStart
      streakEnd = d
    }
    prevDay = d
  }

  const monthlyChronicle = Array.from(monthMap.entries())
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([ym, info]) => ({ ym, hours: round1(info.ms / MS_PER_HOUR), plays: info.plays }))

  // Yearly Chronicle across full dataset so user can compare every year
  const byYear = new Map<number, AppleMusicPlayEvent[]>()
  for (const p of dataset.plays) {
    if (p.localYear >= 2015 && p.localYear <= 2035 && p.durationMs > 0) {
      const list = byYear.get(p.localYear) ?? []
      list.push(p)
      byYear.set(p.localYear, list)
    }
  }
  const yearlyChronicle: AppleMusicYearRow[] = Array.from(byYear.entries())
    .sort((a, b) => a[0] - b[0])
    .map(([year, list]) => {
      let yMs = 0
      let yQ = 0
      let yNat = 0
      let ySongEv = 0
      let ySiriMs = 0
      let ipMs = 0
      let hpMs = 0
      let macMs = 0
      const yDays = new Set<string>()
      const yArt = new Map<string, number>()
      const yTrk = new Map<string, { ms: number; plays: number }>()
      for (const p of list) {
        yMs += p.durationMs
        yQ += p.playCount ?? (p.durationMs >= QUALIFIED_PLAY_MS && p.songName ? 1 : 0)
        if (p.localDate) yDays.add(p.localDate)
        if (p.songName) {
          ySongEv += 1
          if (p.endReason === "NATURAL_END_OF_TRACK") yNat += 1
          if (p.artistMatched && p.artistName !== "Unknown Artist") {
            yArt.set(p.artistName, (yArt.get(p.artistName) ?? 0) + p.durationMs)
          }
          const tk = p.artistMatched ? `${p.artistName} - ${p.songName}` : p.songName
          const cur = yTrk.get(tk) ?? { ms: 0, plays: 0 }
          cur.ms += p.durationMs
          cur.plays += p.playCount ?? (p.durationMs >= QUALIFIED_PLAY_MS ? 1 : 0)
          yTrk.set(tk, cur)
        }
        if (p.siri) ySiriMs += p.durationMs
        if (p.device === "IPHONE") ipMs += p.durationMs
        else if (p.device === "HOMEPOD") hpMs += p.durationMs
        else if (p.device === "MACINTOSH") macMs += p.durationMs
      }
      const bestArt = Array.from(yArt.entries()).sort((a, b) => b[1] - a[1])[0]
      const bestTrk = Array.from(yTrk.entries()).sort((a, b) => b[1].ms - a[1].ms)[0]
      const yHrs = round1(yMs / MS_PER_HOUR)
      const ipH = round1(ipMs / MS_PER_HOUR)
      const hpH = round1(hpMs / MS_PER_HOUR)
      const macH = round1(macMs / MS_PER_HOUR)
      return {
        year,
        hours: yHrs,
        qualifiedPlays: yQ,
        activeDays: yDays.size,
        completionPct: ySongEv > 0 ? round1((yNat / ySongEv) * 100) : 0,
        topArtist: bestArt?.[0] ?? "—",
        topArtistHours: bestArt ? round1(bestArt[1] / MS_PER_HOUR) : 0,
        topTrack: bestTrk?.[0] ?? "—",
        topTrackPlays: bestTrk?.[1].plays ?? 0,
        iphoneHours: ipH,
        homepodHours: hpH,
        macHours: macH,
        otherHours: Math.max(0, round1(yHrs - ipH - hpH - macH)),
        siriPct: yMs > 0 ? round1((ySiriMs / yMs) * 100) : 0,
      }
    })

  // Devices & Features
  const devices: AppleMusicDeviceStat[] = Array.from(deviceMap.entries())
    .sort((a, b) => b[1].ms - a[1].ms)
    .map(([device, info]) => ({
      device,
      label: DEVICE_LABELS[device] ?? device,
      hours: round1(info.ms / MS_PER_HOUR),
      events: info.events,
      sharePct: totalDurMs > 0 ? round1((info.ms / totalDurMs) * 100) : 0,
    }))

  const features = Array.from(featureMap.entries())
    .sort((a, b) => b[1] - a[1])
    .map(([name, ms]) => ({
      name,
      hours: round1(ms / MS_PER_HOUR),
      sharePct: totalDurMs > 0 ? round1((ms / totalDurMs) * 100) : 0,
    }))

  // Lyrics Obsession (filtered by range when year is chosen)
  const scopedLyrics = range.startsWith("year:")
    ? dataset.lyrics.filter((l) => l.localYear === Number(range.slice(5)))
    : dataset.lyrics
  let lyricDurMs = 0
  const lyricBySong = new Map<
    string,
    { songName: string; artistName: string; count: number; byDate: Map<string, number>; trackId?: string }
  >()
  for (const l of scopedLyrics) {
    lyricDurMs += Math.max(0, l.durationMs)
    const key = `${l.artistName}\0${l.songName}`
    let item = lyricBySong.get(key)
    if (!item) {
      item = { songName: l.songName, artistName: l.artistName, count: 0, byDate: new Map(), trackId: l.trackId }
      lyricBySong.set(key, item)
    }
    item.count += 1
    if (!item.trackId && l.trackId) item.trackId = l.trackId
    if (l.localDate) {
      item.byDate.set(l.localDate, (item.byDate.get(l.localDate) ?? 0) + 1)
    }
  }
  const lyrics: AppleMusicLyricSummary = {
    totalEvents: scopedLyrics.length,
    totalHours: round1(lyricDurMs / MS_PER_HOUR),
    topSongs: Array.from(lyricBySong.values())
      .sort((a, b) => b.count - a.count)
      .slice(0, 8)
      .map((item) => {
        const peak = Array.from(item.byDate.entries()).sort((a, b) => b[1] - a[1])[0]
        return {
          songName: item.songName,
          artistName: item.artistName,
          count: item.count,
          peakDate: peak?.[0] ?? "",
          peakDateCount: peak?.[1] ?? 0,
          trackId: item.trackId,
        }
      }),
  }

  // Forgotten Gems (always computed from full lifetime history: heavily played before last 18 months, 0 in last 18 months)
  const forgottenGems: AppleMusicForgottenGem[] = []
  let maxAllTs = 0
  let minAllTs = Number.MAX_SAFE_INTEGER
  for (const p of dataset.plays) {
    if (p.timestamp > maxAllTs) maxAllTs = p.timestamp
    if (p.timestamp > 0 && p.timestamp < minAllTs) minAllTs = p.timestamp
  }
  if (maxAllTs - minAllTs >= 540 * 86_400_000) {
    const recentCutoff = maxAllTs - 540 * 86_400_000
    const earlyCounts = new Map<string, { songName: string; artistName: string; plays: number; lastDate: string; trackId?: string }>()
    const recentSet = new Set<string>()
    for (const p of dataset.plays) {
      if (!p.songName || !p.artistMatched || p.artistName === "Unknown Artist") continue
      const key = `${p.artistName}\0${p.songName}`
      const q = p.playCount ?? (p.durationMs >= QUALIFIED_PLAY_MS ? 1 : 0)
      if (q <= 0) continue
      if (p.timestamp >= recentCutoff) {
        recentSet.add(key)
      } else {
        let cur = earlyCounts.get(key)
        if (!cur) {
          cur = { songName: p.songName, artistName: p.artistName, plays: 0, lastDate: p.localDate, trackId: p.trackId }
          earlyCounts.set(key, cur)
        }
        cur.plays += q
        if (p.localDate > cur.lastDate) cur.lastDate = p.localDate
        if (!cur.trackId && p.trackId) cur.trackId = p.trackId
      }
    }
    const candidates = Array.from(earlyCounts.entries())
      .filter(([key, val]) => !recentSet.has(key) && val.plays >= 10)
      .sort((a, b) => b[1].plays - a[1].plays)
      .slice(0, 8)
    for (const [, val] of candidates) {
      forgottenGems.push({
        songName: val.songName,
        artistName: val.artistName,
        earlyPlays: val.plays,
        lastPlayedDate: val.lastDate,
        trackId: val.trackId,
      })
    }
  }

  // Genres from Container Details (rolling 12m)
  const genreWeight = new Map<string, { ms: number; sessions: number }>()
  for (const s of dataset.genreSessions) {
    const valid = s.genres.filter((g) => g && g.toLowerCase() !== "music")
    if (valid.length === 0) continue
    const perGenre = s.durationMs / valid.length
    for (const g of valid) {
      const cur = genreWeight.get(g) ?? { ms: 0, sessions: 0 }
      cur.ms += perGenre
      cur.sessions += 1
      genreWeight.set(g, cur)
    }
  }
  const genres = Array.from(genreWeight.entries())
    .sort((a, b) => b[1].ms - a[1].ms)
    .slice(0, 10)
    .map(([genre, info]) => ({
      genre,
      hours: round1(info.ms / MS_PER_HOUR),
      sessions: info.sessions,
    }))

  const subscriptionRoi = computeSubscriptionRoi(
    dataset,
    dataset.plays,
    plays,
    range,
    topArtists,
    totalHours,
  )

  if (subscriptionRoi) {
    const payoutByName = new Map(subscriptionRoi.artistPayouts.map((a) => [a.name, a.payout]))
    for (const artist of topArtists) {
      const p = payoutByName.get(artist.name)
      if (p !== undefined) artist.directPayout = p
    }
  }

  const completionPct = round1((naturalEnd / erDenom) * 100)
  const skipPct = round1((skippedForward / erDenom) * 100)
  const repeatRatePct = qualifiedPlays > 0 ? round1(Math.max(0, (1 - trackMap.size / qualifiedPlays) * 100)) : 0
  const nightOwlPct = totalDurMs > 0 ? round1((nightMs / totalDurMs) * 100) : 0
  const siriPct = totalDurMs > 0 ? round1((siriMs / totalDurMs) * 100) : 0
  const radioPct = totalDurMs > 0 ? round1((radioMs / totalDurMs) * 100) : 0
  const homepodPct = devices.find((d) => d.device === "HOMEPOD")?.sharePct ?? 0

  const archetype = classifyArchetype({
    homepodPct,
    siriPct,
    completionPct,
    radioPct,
    nightOwlPct,
    repeatRatePct,
    skipPct,
  })

  return {
    range,
    rangeLabel: formatAppleMusicRangeLabel(range),
    totalHours,
    totalMinutes,
    totalDaysEquiv,
    totalEvents: plays.length,
    qualifiedPlays,
    uniqueArtists: artistMap.size,
    uniqueTracks: trackMap.size,
    uniqueAlbums: albumMap.size,
    activeDays,
    avgDailyMinutes: activeDays > 0 ? round1(totalMinutes / activeDays) : 0,
    repeatRatePct,
    earliestDate,
    latestDate,
    longestStreak: { days: longestStreakDays, start: streakStart, end: streakEnd },
    biggestDay,
    endReasons: {
      naturalEnd: { count: naturalEnd, pct: completionPct },
      paused: { count: paused, pct: round1((paused / erDenom) * 100) },
      skippedForward: { count: skippedForward, pct: skipPct },
      manualSwitch: { count: manualSwitch, pct: round1((manualSwitch / erDenom) * 100) },
      suspended: { count: suspended, pct: round1((suspended / erDenom) * 100) },
      scrub: { count: scrub, pct: round1((scrub / erDenom) * 100) },
      other: { count: otherEr, pct: round1((otherEr / erDenom) * 100) },
    },
    topArtists,
    topTracks,
    topAlbums,
    mostSkipped,
    heatmap: heatmapHours,
    hourlyHours,
    peakHour: peakClockHour,
    peakWeekdayIndex,
    peakSlotHours: peakSlotMs > 0 ? round1(peakSlotMs / MS_PER_HOUR) : 0,
    nightOwlPct,
    yearlyChronicle,
    monthlyChronicle,
    devices,
    features,
    habits: {
      siriHours: round1(siriMs / MS_PER_HOUR),
      siriPct,
      spatialEvents,
      radioPct,
      playlistPct: totalDurMs > 0 ? round1((playlistMs / totalDurMs) * 100) : 0,
      albumPct: totalDurMs > 0 ? round1((albumMs / totalDurMs) * 100) : 0,
      shufflePct: round1((shuffleCount / erDenom) * 100),
      repeatPct: round1((repeatCount / erDenom) * 100),
      autoPlayPct: round1((autoPlayCount / erDenom) * 100),
      offlinePct: round1((offlineCount / erDenom) * 100),
    },
    lyrics,
    forgottenGems,
    genres,
    favorites: dataset.favorites,
    subscriptionRoi,
    archetype,
  }
}

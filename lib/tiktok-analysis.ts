export type TikTokAnalysisRange = "all" | "last12Months" | `year:${number}`
export type TikTokSessionCutoffSeconds = 180 | 300 | 600
export type TikTokSchemaVariant = "2026-modernized" | "legacy-activity" | "txt-export" | "merged"

export interface TikTokWatchRecord {
  timestamp: number // UTC epoch ms
  videoId: string | null
  link: string
}

export interface TikTokSearchRecord {
  timestamp: number // UTC epoch ms
  term: string
}

export interface TikTokLikeRecord {
  timestamp: number // UTC epoch ms
  videoId: string | null
  link: string
}

export interface TikTokCommentRecord {
  timestamp: number // UTC epoch ms
  text: string
}

export interface TikTokShareRecord {
  timestamp: number // UTC epoch ms
  link?: string
}

export interface TikTokDroppedPiiCategory {
  id:
    | "profile_info"
    | "login_history"
    | "device_status"
    | "direct_messages"
    | "tako_chat"
    | "post_signed_urls"
    | "ads_activity"
  label: string
  count: number
}

export interface TikTokDataset {
  watchHistory: TikTokWatchRecord[]
  searches: TikTokSearchRecord[]
  likes: TikTokLikeRecord[]
  comments: TikTokCommentRecord[]
  shares: TikTokShareRecord[]
  postTimestamps: number[] // UTC epoch ms only (signed CDN URLs dropped)
  hashtags: string[]
  followingCount: number
  liveWatchCount: number
  schemaVariant: TikTokSchemaVariant
  sourceFiles: string[]
  mergedExportCount: number
  ignoredFiles: number
  droppedPii: TikTokDroppedPiiCategory[]
  duplicateWatchesRemoved: number
  sampleVariant?: "heavy" | "lurker"
}

export interface TikTokSwipeBucket {
  id: "instant" | "glimpse" | "standard" | "hooked" | "deep" | "same_sec"
  label: string
  count: number
  pct: number
}

export interface TikTokBingeSession {
  startTimestamp: number
  endTimestamp: number
  videos: number
  estimatedMinutes: number
  localDate: string
  localStartLabel: string
  localEndLabel: string
}

export interface TikTokSnowflakeBucket {
  id: "under_24h" | "days_1_7" | "days_7_30" | "days_30_365" | "over_1yr"
  label: string
  count: number
  pct: number
}

export interface TikTokSnowflakeExtreme {
  videoId: string
  pubDate: string
  ageDays: number
  ageMins: number
  watchedDate: string
}

export interface TikTokSearchTheme {
  id: "ai_tech" | "music_dance" | "comedy_memes" | "food_travel" | "howto_tips" | "other"
  label: string
  count: number
  pct: number
}

export interface TikTokRewatchItem {
  videoId: string
  count: number
  pubDate: string | null
  spanHours: number
  isSelfPost: boolean
  shareUrl: string
}

export interface TikTokDailyPoint {
  date: string
  count: number
  weekday: number // 0 = Mon .. 6 = Sun
}

export interface TikTokArchetype {
  id: "speed_ghost" | "midnight_binger" | "social_commenter" | "rabbit_hole_researcher" | "casual_scroller"
  title: string
  tagline: string
  badge: string
  traits: [string, string]
}

export interface TikTokQuizPrompt {
  question: string
  options: Array<{ id: string; label: string; isCorrect: boolean }>
  revealHeadline: string
  revealDetail: string
}

export interface TikTokAnalysisOptions {
  range?: TikTokAnalysisRange
  cutoffSeconds?: TikTokSessionCutoffSeconds
  /** Optional fixed timezone offset in minutes (e.g. 480 for UTC+8) for deterministic tests. */
  timezoneOffsetMinutes?: number
}

export interface TikTokDashboardData {
  totalWatches: number
  uniqueVideos: number
  rewatchUniqueCount: number
  rewatchExtraWatches: number
  activeDays: number
  spanDays: number
  avgPerActiveDay: number
  oldestWatchIso: string
  newestWatchIso: string
  oldestLocalDate: string
  newestLocalDate: string

  // Session & Estimated Watch Time (honest estimate)
  cutoffSeconds: TikTokSessionCutoffSeconds
  sessionCount: number
  avgVideosPerSession: number
  estimatedWatchMinutes: number
  estimatedWatchHours: number
  topBingeSessions: TikTokBingeSession[]
  longestSession: TikTokBingeSession | null

  // Verified Swipe Pace
  medianSwipeSec: number
  meanSwipeSec: number
  quickSkipPct: number
  sameSecondDupCount: number
  swipeBuckets: TikTokSwipeBucket[]

  // Local Clock & Calendar
  hourlyCounts: number[] // 0..23
  weekdayCounts: number[] // 0=Mon..6=Sun
  weekdayHourMatrix: number[][] // 7 x 24
  peakHour: number
  peakHourCount: number
  favoriteWeekdayIndex: number // 0=Mon..6=Sun
  nightOwlCount: number
  nightOwlPct: number
  pastMidnightDays: number
  longestStreakDays: number
  longestStreakStart: string
  longestStreakEnd: string
  busiestDay: { date: string; count: number } | null
  dailyPoints: TikTokDailyPoint[]

  // Snowflake 64-bit Video Age
  snowflakeDecodedCount: number
  snowflakeBuckets: TikTokSnowflakeBucket[]
  oldestWatchedVideo: TikTokSnowflakeExtreme | null
  freshestExternalVideo: TikTokSnowflakeExtreme | null
  selfWatchCount: number
  selfWatchUniqueVideos: number

  // Searches
  totalSearches: number
  uniqueSearches: number
  topSearches: Array<{ term: string; count: number }>
  searchThemes: TikTokSearchTheme[]

  // Engagement (Adaptive: Social vs Silent Ghost Mode)
  engagementMode: "social" | "silent"
  totalLikesInDataset: number
  likesInWindow: number
  likeRatePct: number
  medianTimeToLikeSec: number | null
  instantLikeMatchCount: number
  throwbackRewatchCount: number
  totalComments: number
  avgCommentLength: number
  topEmojis: Array<{ emoji: string; count: number }>
  sampleComments: string[]
  totalShares: number
  postCount: number
  hashtags: string[]
  followingCount: number
  liveWatchCount: number

  // Rewatches, Archetype & Interactive Quiz
  topRewatches: TikTokRewatchItem[]
  archetype: TikTokArchetype
  quiz: TikTokQuizPrompt
}

export interface TikTokAnalysisResult {
  data: TikTokDashboardData | null
  availableYears: number[]
  range: TikTokAnalysisRange
}

const WEEKDAY_NAMES_EN = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"] as const
const MIN_SNOWFLAKE_SEC = Date.UTC(2016, 0, 1) / 1000
const MAX_SNOWFLAKE_SEC = Date.UTC(2035, 0, 1) / 1000
const SELF_POST_TOLERANCE_SEC = 120
const MAX_INSTANT_LIKE_GAP_MS = 600_000

const VIDEO_ID_PATTERNS = [
  /\/video\/(\d{15,22})/i,
  /\/v\/(\d{15,22})/i,
  /[?&]item_id=(\d{15,22})/i,
]

const SEARCH_THEME_RULES: ReadonlyArray<{
  id: TikTokSearchTheme["id"]
  label: string
  pattern: RegExp
}> = [
  {
    id: "ai_tech",
    label: "AI, Video & Tech",
    pattern:
      /\b(ai|gpt|sora|kling|prompt|runway|veo|midjourney|coding|code|app|iphone|mac|tech|vfx|edit|capcut|workflow|claude|gemini|openai|cursor|automation|saas)\b/i,
  },
  {
    id: "music_dance",
    label: "Music, Audio & Dance",
    pattern:
      /\b(song|music|dance|remix|audio|sound|concert|lyrics|beat|dj|singer|album|choreo|trend|phonk|lofi|playlist|guitar|piano|kpop|rap)\b/i,
  },
  {
    id: "comedy_memes",
    label: "Memes, Viral & Culture",
    pattern:
      /\b(meme|funny|joke|prank|comedy|skit|reaction|fail|viral|roast|pov|drama|podcast|clip|cat|dog|pet|chaos|trend)\b/i,
  },
  {
    id: "food_travel",
    label: "Food, Travel & Lifestyle",
    pattern:
      /\b(recipe|food|cook|coffee|matcha|restaurant|ramen|tokyo|paris|travel|trip|hotel|vlog|gym|workout|outfit|fashion|skincare|room|desk)\b/i,
  },
  {
    id: "howto_tips",
    label: "Tutorials & How-To",
    pattern:
      /\b(how to|tutorial|guide|tips|hack|fix|setup|review|unboxing|explained|learn|template|transition|settings)\b/i,
  },
]

const EMOJI_REGEX = /\p{Extended_Pictographic}(?:\uFE0F|\u200D\p{Extended_Pictographic})*/gu

/**
 * TikTok JSON timestamps look like "2026-12-17 08:29:35" (UTC, missing the trailing "Z").
 * Parsing without "Z" shifts every hour by the viewer's timezone offset.
 */
export function parseTikTokUtcTimestamp(raw: unknown): number | null {
  const minMs = Date.UTC(2015, 0, 1)
  const maxMs = Date.UTC(new Date().getUTCFullYear() + 1, 11, 31, 23, 59, 59)

  if (typeof raw === "number" && Number.isFinite(raw)) {
    const ms = raw > 1e12 ? raw : raw * 1000
    return ms >= minMs && ms <= maxMs ? ms : null
  }
  if (typeof raw !== "string") return null
  const trimmed = raw.trim()
  if (!trimmed) return null

  const utcSuffixStripped = trimmed.replace(/\s+(?:UTC|GMT)$/i, "")
  const normalized = /^\d{4}-\d{2}-\d{2}\s+\d{2}:\d{2}:\d{2}(?:\.\d+)?$/.test(utcSuffixStripped)
    ? `${utcSuffixStripped.replace(/\s+/, "T")}Z`
    : /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?$/.test(utcSuffixStripped)
      ? `${utcSuffixStripped}Z`
      : trimmed

  const parsed = Date.parse(normalized)
  if (!Number.isFinite(parsed) || parsed < minMs || parsed > maxMs) {
    return null
  }
  return parsed
}

export function extractTikTokVideoId(link: unknown): string | null {
  if (typeof link !== "string" || !link.trim()) return null
  for (const pattern of VIDEO_ID_PATTERNS) {
    const match = link.match(pattern)
    if (match?.[1]) return match[1]
  }
  return null
}

/**
 * Decodes TikTok's 64-bit Snowflake video ID into publish epoch seconds using BigInt.
 * Using Number bitwise shifts corrupts 19-digit IDs because they exceed Number.MAX_SAFE_INTEGER.
 */
export function decodeTikTokSnowflakeSec(videoId: string | null | undefined): number | null {
  if (!videoId || !/^\d{15,22}$/.test(videoId)) return null
  try {
    const sec = Number(BigInt(videoId) >> BigInt(32))
    if (!Number.isFinite(sec) || sec < MIN_SNOWFLAKE_SEC || sec > MAX_SNOWFLAKE_SEC) {
      return null
    }
    return sec
  } catch {
    return null
  }
}

export function buildTikTokShareUrl(videoId: string): string {
  return `https://www.tiktokv.com/share/video/${videoId}/`
}

interface LocalDateParts {
  year: number
  month: number
  day: number
  hour: number
  minute: number
  weekday: number // 0 = Monday .. 6 = Sunday
  dateKey: string // YYYY-MM-DD
  hmLabel: string // HH:MM
}

function pad2(value: number): string {
  return value < 10 ? `0${value}` : String(value)
}

function getLocalParts(utcMs: number, timezoneOffsetMinutes?: number): LocalDateParts {
  if (typeof timezoneOffsetMinutes === "number" && Number.isFinite(timezoneOffsetMinutes)) {
    const shifted = new Date(utcMs + timezoneOffsetMinutes * 60_000)
    const year = shifted.getUTCFullYear()
    const month = shifted.getUTCMonth() + 1
    const day = shifted.getUTCDate()
    const hour = shifted.getUTCHours()
    const minute = shifted.getUTCMinutes()
    const jsDay = shifted.getUTCDay()
    const weekday = (jsDay + 6) % 7
    return {
      year,
      month,
      day,
      hour,
      minute,
      weekday,
      dateKey: `${year}-${pad2(month)}-${pad2(day)}`,
      hmLabel: `${pad2(hour)}:${pad2(minute)}`,
    }
  }

  const d = new Date(utcMs)
  const year = d.getFullYear()
  const month = d.getMonth() + 1
  const day = d.getDate()
  const hour = d.getHours()
  const minute = d.getMinutes()
  const weekday = (d.getDay() + 6) % 7
  return {
    year,
    month,
    day,
    hour,
    minute,
    weekday,
    dateKey: `${year}-${pad2(month)}-${pad2(day)}`,
    hmLabel: `${pad2(hour)}:${pad2(minute)}`,
  }
}

function median(sortedAsc: number[]): number {
  if (sortedAsc.length === 0) return 0
  const mid = Math.floor(sortedAsc.length / 2)
  if (sortedAsc.length % 2 === 1) return sortedAsc[mid]
  return (sortedAsc[mid - 1] + sortedAsc[mid]) / 2
}

const MIN_VALID_TIKTOK_YEAR = 2016

export function getTikTokAvailableYears(
  dataset: TikTokDataset,
  timezoneOffsetMinutes?: number,
): number[] {
  const maxValidYear = new Date().getUTCFullYear() + 1
  const years = new Set<number>()
  for (const item of dataset.watchHistory) {
    const year = getLocalParts(item.timestamp, timezoneOffsetMinutes).year
    if (year >= MIN_VALID_TIKTOK_YEAR && year <= maxValidYear) {
      years.add(year)
    }
  }
  return [...years].sort((a, b) => b - a)
}

export function parseTikTokPeriodParam(
  rawParam: string | null,
  availableYears: number[],
): TikTokAnalysisRange {
  if (!rawParam || rawParam === "all") return "all"
  if (rawParam === "last12Months") return "last12Months"
  const year = Number.parseInt(rawParam.replace(/^year:/, ""), 10)
  if (Number.isInteger(year) && availableYears.includes(year)) {
    return `year:${year}`
  }
  return "all"
}

export function formatTikTokRangeLabel(range: TikTokAnalysisRange): string {
  if (range === "all") return "All time"
  if (range === "last12Months") return "Latest 12 months"
  return range.replace("year:", "")
}

export function formatTikTokHourLabel(hour: number): string {
  const normalized = ((Math.round(hour) % 24) + 24) % 24
  return `${pad2(normalized)}:00`
}

export function getTikTokWeekdayName(index: number): string {
  return WEEKDAY_NAMES_EN[index] ?? "Monday"
}

function filterByRange<T extends { timestamp: number }>(
  items: readonly T[],
  range: TikTokAnalysisRange,
  newestAnchorMs: number,
  timezoneOffsetMinutes?: number,
): T[] {
  if (range === "all") return [...items]
  if (range === "last12Months") {
    const cutoff = newestAnchorMs - 365 * 24 * 60 * 60 * 1000
    return items.filter((item) => item.timestamp >= cutoff)
  }
  const targetYear = Number.parseInt(range.replace("year:", ""), 10)
  return items.filter(
    (item) => getLocalParts(item.timestamp, timezoneOffsetMinutes).year === targetYear,
  )
}

function classifySearchTheme(term: string): TikTokSearchTheme["id"] {
  for (const rule of SEARCH_THEME_RULES) {
    if (rule.pattern.test(term)) return rule.id
  }
  return "other"
}

function computeLongestStreak(sortedDateKeys: string[]): {
  days: number
  start: string
  end: string
} {
  if (sortedDateKeys.length === 0) return { days: 0, start: "", end: "" }
  let bestDays = 1
  let bestStart = sortedDateKeys[0]
  let bestEnd = sortedDateKeys[0]
  let curDays = 1
  let curStart = sortedDateKeys[0]

  const toDayNumber = (dateKey: string): number => {
    const [y, m, d] = dateKey.split("-").map(Number)
    return Math.floor(Date.UTC(y, m - 1, d) / 86_400_000)
  }

  let prevDay = toDayNumber(sortedDateKeys[0])
  for (let i = 1; i < sortedDateKeys.length; i += 1) {
    const dayNum = toDayNumber(sortedDateKeys[i])
    if (dayNum === prevDay + 1) {
      curDays += 1
      if (curDays > bestDays) {
        bestDays = curDays
        bestStart = curStart
        bestEnd = sortedDateKeys[i]
      }
    } else if (dayNum > prevDay + 1) {
      curDays = 1
      curStart = sortedDateKeys[i]
    }
    prevDay = dayNum
  }

  return { days: bestDays, start: bestStart, end: bestEnd }
}

function buildArchetype(input: {
  medianSwipeSec: number
  quickSkipPct: number
  nightOwlPct: number
  totalComments: number
  likesInWindow: number
  totalSearches: number
  totalWatches: number
  peakHour: number
}): TikTokArchetype {
  const isSilent = input.totalComments === 0 && input.likesInWindow <= Math.max(3, input.totalWatches * 0.005)
  const isFast = input.medianSwipeSec <= 9 || input.quickSkipPct >= 38
  const isNight = input.nightOwlPct >= 28 || input.peakHour >= 22 || input.peakHour < 4
  const isSearchHeavy = input.totalSearches >= Math.max(35, input.totalWatches * 0.04)

  if (isSilent && isFast) {
    return {
      id: "speed_ghost",
      title: "Speed-Run Ghost Scroller",
      tagline: `${input.medianSwipeSec.toFixed(1)}s to judge a video — and barely a single tap left behind.`,
      badge: "Stealth Pace",
      traits: ["Lightning Thumb", "Zero-Trace Lurker"],
    }
  }
  if (input.totalComments >= 50) {
    return {
      id: "social_commenter",
      title: "Comment-Section Regular",
      tagline: `Lives in the replies — ${input.totalComments.toLocaleString()} comments dropped across the feed.`,
      badge: "High-Signal Social",
      traits: [isNight ? "Late-Night Debater" : "Active Reactor", "Emoji Fluent"],
    }
  }
  if (isNight) {
    return {
      id: "midnight_binger",
      title: "After-Hours Feed Diver",
      tagline: `${Math.round(input.nightOwlPct)}% of your feed happens after 10 PM when sleep becomes optional.`,
      badge: "Night Owl",
      traits: ["Midnight Binger", isFast ? "Rapid Filter" : "Deep Watcher"],
    }
  }
  if (isSearchHeavy) {
    return {
      id: "rabbit_hole_researcher",
      title: "Search Rabbit-Hole Scout",
      tagline: `You don't wait for the For You page — ${input.totalSearches.toLocaleString()} deliberate searches steer the feed.`,
      badge: "Intentional Explorer",
      traits: ["Search Driven", isSilent ? "Silent Observer" : "Curated Taste"],
    }
  }
  return {
    id: "casual_scroller",
    title: "Rhythm-Driven Scroller",
    tagline: `Peaks reliably around ${formatTikTokHourLabel(input.peakHour)} with a ${input.medianSwipeSec.toFixed(1)}s median swipe cadence.`,
    badge: "Steady Cadence",
    traits: ["Routine Peak", isFast ? "Quick Filter" : "Patient Viewer"],
  }
}

function buildDynamicQuiz(input: {
  medianSwipeSec: number
  quickSkipPct: number
  totalWatches: number
  longestSession: TikTokBingeSession | null
}): TikTokQuizPrompt {
  const med = input.medianSwipeSec
  const correctBucket = med < 6 ? "fast" : med <= 15 ? "mid" : "slow"
  const bingeText = input.longestSession
    ? `yet your longest marathon still hit ${input.longestSession.videos.toLocaleString()} videos (~${Math.round(input.longestSession.estimatedMinutes)} min)`
    : "with sharp bursts when a clip actually hooks you"

  return {
    question: "Quick guess before we reveal: how long do you stay on an average TikTok before swiping?",
    options: [
      { id: "fast", label: "Under 6s (Instant filter)", isCorrect: correctBucket === "fast" },
      { id: "mid", label: "6–15s (Hook check)", isCorrect: correctBucket === "mid" },
      { id: "slow", label: "15s+ (Patient watcher)", isCorrect: correctBucket === "slow" },
      { id: "skip", label: "Just show me", isCorrect: false },
    ],
    revealHeadline: `Your verified median swipe pace is ${med.toFixed(1)} seconds.`,
    revealDetail: `Across ${input.totalWatches.toLocaleString()} videos, you swiped past ${Math.round(input.quickSkipPct)}% in 5 seconds or less — ${bingeText}.`,
  }
}

export function analyzeTikTokDataset(
  dataset: TikTokDataset,
  options: TikTokAnalysisOptions = {},
): TikTokAnalysisResult {
  const cutoffSeconds: TikTokSessionCutoffSeconds = options.cutoffSeconds ?? 300
  const tzOffset = options.timezoneOffsetMinutes
  const availableYears = getTikTokAvailableYears(dataset, tzOffset)
  const range: TikTokAnalysisRange = options.range ?? "all"

  if (dataset.watchHistory.length === 0) {
    return { data: null, availableYears, range }
  }

  let newestGlobalMs = dataset.watchHistory[0].timestamp
  for (const w of dataset.watchHistory) {
    if (w.timestamp > newestGlobalMs) newestGlobalMs = w.timestamp
  }

  const watches = filterByRange(dataset.watchHistory, range, newestGlobalMs, tzOffset).sort(
    (a, b) => a.timestamp - b.timestamp,
  )
  if (watches.length === 0) {
    return { data: null, availableYears, range }
  }

  const searches = filterByRange(dataset.searches, range, newestGlobalMs, tzOffset)
  const likesInRange = filterByRange(dataset.likes, range, newestGlobalMs, tzOffset)
  const commentsInRange = filterByRange(dataset.comments, range, newestGlobalMs, tzOffset)
  const sharesInRange = filterByRange(dataset.shares, range, newestGlobalMs, tzOffset)

  const oldestWatchMs = watches[0].timestamp
  const newestWatchMs = watches[watches.length - 1].timestamp
  const oldestLocal = getLocalParts(oldestWatchMs, tzOffset)
  const newestLocal = getLocalParts(newestWatchMs, tzOffset)
  const spanDays = Math.max(1, Math.round((newestWatchMs - oldestWatchMs) / 86_400_000) + 1)

  // Consecutive gaps -> Swipe Pace + Sessions
  const withinSessionGapsSec: number[] = []
  let sameSecondDupCount = 0
  const swipeCounts = {
    instant: 0,
    glimpse: 0,
    standard: 0,
    hooked: 0,
    deep: 0,
    same_sec: 0,
  }

  const rawSessions: Array<{
    startTs: number
    endTs: number
    videos: number
    gapSumSec: number
  }> = []

  let curStart = watches[0].timestamp
  let curEnd = watches[0].timestamp
  let curVideos = 1
  let curGapSumSec = 0

  for (let i = 1; i < watches.length; i += 1) {
    const gapSec = Math.max(0, (watches[i].timestamp - watches[i - 1].timestamp) / 1000)
    if (gapSec === 0) {
      sameSecondDupCount += 1
      swipeCounts.same_sec += 1
    } else if (gapSec <= 5) {
      swipeCounts.instant += 1
      withinSessionGapsSec.push(gapSec)
    } else if (gapSec <= 15) {
      swipeCounts.glimpse += 1
      withinSessionGapsSec.push(gapSec)
    } else if (gapSec <= 30) {
      swipeCounts.standard += 1
      withinSessionGapsSec.push(gapSec)
    } else if (gapSec <= 60) {
      swipeCounts.hooked += 1
      withinSessionGapsSec.push(gapSec)
    } else if (gapSec <= 180) {
      swipeCounts.deep += 1
      withinSessionGapsSec.push(gapSec)
    }

    if (gapSec <= cutoffSeconds) {
      curVideos += 1
      curEnd = watches[i].timestamp
      curGapSumSec += gapSec
    } else {
      rawSessions.push({
        startTs: curStart,
        endTs: curEnd,
        videos: curVideos,
        gapSumSec: curGapSumSec,
      })
      curStart = watches[i].timestamp
      curEnd = watches[i].timestamp
      curVideos = 1
      curGapSumSec = 0
    }
  }
  rawSessions.push({
    startTs: curStart,
    endTs: curEnd,
    videos: curVideos,
    gapSumSec: curGapSumSec,
  })

  withinSessionGapsSec.sort((a, b) => a - b)
  const medianSwipeSec = withinSessionGapsSec.length > 0 ? median(withinSessionGapsSec) : 10
  const meanSwipeSec =
    withinSessionGapsSec.length > 0
      ? withinSessionGapsSec.reduce((acc, v) => acc + v, 0) / withinSessionGapsSec.length
      : 10
  const quickSkipDenom = Math.max(1, withinSessionGapsSec.length + sameSecondDupCount)
  const quickSkipPct = ((swipeCounts.instant + sameSecondDupCount) / quickSkipDenom) * 100

  // Estimate watch minutes: sum of within-session gaps + medianSwipeSec tail per session
  const sessionTailSec = Math.max(3, Math.min(30, medianSwipeSec))
  let totalEstSeconds = 0
  const sessions: TikTokBingeSession[] = rawSessions.map((s) => {
    const estSec = s.gapSumSec + sessionTailSec
    totalEstSeconds += estSec
    const startParts = getLocalParts(s.startTs, tzOffset)
    const endParts = getLocalParts(s.endTs, tzOffset)
    return {
      startTimestamp: s.startTs,
      endTimestamp: s.endTs,
      videos: s.videos,
      estimatedMinutes: Number((estSec / 60).toFixed(1)),
      localDate: startParts.dateKey,
      localStartLabel: startParts.hmLabel,
      localEndLabel: endParts.hmLabel,
    }
  })

  const topBingeSessions = [...sessions]
    .sort((a, b) => b.videos - a.videos || b.estimatedMinutes - a.estimatedMinutes)
    .slice(0, 5)
  const longestSession = topBingeSessions[0] ?? null

  const estimatedWatchMinutes = Math.round(totalEstSeconds / 60)
  const estimatedWatchHours = Number((totalEstSeconds / 3600).toFixed(2))

  const swipeTotal = Math.max(
    1,
    swipeCounts.instant +
      swipeCounts.glimpse +
      swipeCounts.standard +
      swipeCounts.hooked +
      swipeCounts.deep +
      swipeCounts.same_sec,
  )
  const swipeBuckets: TikTokSwipeBucket[] = [
    { id: "instant", label: "1–5s · Instant Skip", count: swipeCounts.instant, pct: (swipeCounts.instant / swipeTotal) * 100 },
    { id: "glimpse", label: "6–15s · Quick Glimpse", count: swipeCounts.glimpse, pct: (swipeCounts.glimpse / swipeTotal) * 100 },
    { id: "standard", label: "16–30s · Standard Watch", count: swipeCounts.standard, pct: (swipeCounts.standard / swipeTotal) * 100 },
    { id: "hooked", label: "31–60s · Hooked", count: swipeCounts.hooked, pct: (swipeCounts.hooked / swipeTotal) * 100 },
    { id: "deep", label: "61–180s · Deep Watch", count: swipeCounts.deep, pct: (swipeCounts.deep / swipeTotal) * 100 },
    { id: "same_sec", label: "0s · Same-Second Log", count: swipeCounts.same_sec, pct: (swipeCounts.same_sec / swipeTotal) * 100 },
  ]

  // Clock, Calendar, Unique videos, Rewatches, Snowflake
  const hourlyCounts = Array<number>(24).fill(0)
  const weekdayCounts = Array<number>(7).fill(0)
  const weekdayHourMatrix = Array.from({ length: 7 }, () => Array<number>(24).fill(0))
  const dailyMap = new Map<string, { count: number; weekday: number }>()
  const pastMidnightDaySet = new Set<string>()
  const videoStatsMap = new Map<
    string,
    { count: number; firstTs: number; lastTs: number; pubSec: number | null; isSelfPost: boolean }
  >()
  const postSecs = dataset.postTimestamps.map((ts) => Math.floor(ts / 1000))

  const sfCounts = {
    under_24h: 0,
    days_1_7: 0,
    days_7_30: 0,
    days_30_365: 0,
    over_1yr: 0,
  }
  let snowflakeDecodedCount = 0
  let oldestWatchedVideo: TikTokSnowflakeExtreme | null = null
  let freshestExternalVideo: TikTokSnowflakeExtreme | null = null
  let selfWatchCount = 0
  const selfVideoIds = new Set<string>()
  let nightOwlCount = 0

  for (const w of watches) {
    const parts = getLocalParts(w.timestamp, tzOffset)
    hourlyCounts[parts.hour] += 1
    weekdayCounts[parts.weekday] += 1
    weekdayHourMatrix[parts.weekday][parts.hour] += 1

    const existingDay = dailyMap.get(parts.dateKey)
    if (existingDay) {
      existingDay.count += 1
    } else {
      dailyMap.set(parts.dateKey, { count: 1, weekday: parts.weekday })
    }

    if (parts.hour >= 22 || parts.hour < 5) {
      nightOwlCount += 1
    }
    if (parts.hour < 5) {
      pastMidnightDaySet.add(parts.dateKey)
    }

    if (w.videoId) {
      const existing = videoStatsMap.get(w.videoId)
      if (existing) {
        existing.count += 1
        if (w.timestamp < existing.firstTs) existing.firstTs = w.timestamp
        if (w.timestamp > existing.lastTs) existing.lastTs = w.timestamp
        if (existing.isSelfPost) selfWatchCount += 1
      } else {
        const pubSec = decodeTikTokSnowflakeSec(w.videoId)
        const isSelfPost =
          pubSec !== null &&
          postSecs.some((postSec) => Math.abs(postSec - pubSec) <= SELF_POST_TOLERANCE_SEC)
        if (isSelfPost) {
          selfWatchCount += 1
          selfVideoIds.add(w.videoId)
        }
        videoStatsMap.set(w.videoId, {
          count: 1,
          firstTs: w.timestamp,
          lastTs: w.timestamp,
          pubSec,
          isSelfPost,
        })
      }

      const info = videoStatsMap.get(w.videoId)!
      if (info.pubSec !== null) {
        snowflakeDecodedCount += 1
        const ageSec = Math.max(0, w.timestamp / 1000 - info.pubSec)
        const ageDays = Math.floor(ageSec / 86_400)
        const ageMins = Math.max(1, Math.round(ageSec / 60))
        if (ageSec < 86_400) sfCounts.under_24h += 1
        else if (ageSec < 7 * 86_400) sfCounts.days_1_7 += 1
        else if (ageSec < 30 * 86_400) sfCounts.days_7_30 += 1
        else if (ageSec < 365 * 86_400) sfCounts.days_30_365 += 1
        else sfCounts.over_1yr += 1

        const pubDate = new Date(info.pubSec * 1000).toISOString().slice(0, 10)
        if (!oldestWatchedVideo || ageDays > oldestWatchedVideo.ageDays) {
          oldestWatchedVideo = {
            videoId: w.videoId,
            pubDate,
            ageDays,
            ageMins,
            watchedDate: parts.dateKey,
          }
        }
        if (!info.isSelfPost && ageSec >= 60) {
          if (!freshestExternalVideo || ageMins < freshestExternalVideo.ageMins) {
            freshestExternalVideo = {
              videoId: w.videoId,
              pubDate,
              ageDays,
              ageMins,
              watchedDate: parts.dateKey,
            }
          }
        }
      }
    }
  }

  let peakHour = 0
  let peakHourCount = 0
  for (let h = 0; h < 24; h += 1) {
    if (hourlyCounts[h] > peakHourCount) {
      peakHourCount = hourlyCounts[h]
      peakHour = h
    }
  }

  let favoriteWeekdayIndex = 0
  let favoriteWeekdayMax = -1
  for (let d = 0; d < 7; d += 1) {
    if (weekdayCounts[d] > favoriteWeekdayMax) {
      favoriteWeekdayMax = weekdayCounts[d]
      favoriteWeekdayIndex = d
    }
  }

  const sortedDateKeys = [...dailyMap.keys()].sort()
  const streak = computeLongestStreak(sortedDateKeys)
  let busiestDay: { date: string; count: number } | null = null
  const dailyPoints: TikTokDailyPoint[] = sortedDateKeys.map((date) => {
    const entry = dailyMap.get(date)!
    if (!busiestDay || entry.count > busiestDay.count) {
      busiestDay = { date, count: entry.count }
    }
    return { date, count: entry.count, weekday: entry.weekday }
  })

  const sfTotal = Math.max(1, snowflakeDecodedCount)
  const snowflakeBuckets: TikTokSnowflakeBucket[] = [
    { id: "under_24h", label: "< 24h · Breaking Viral", count: sfCounts.under_24h, pct: (sfCounts.under_24h / sfTotal) * 100 },
    { id: "days_1_7", label: "1–7d · Trending Now", count: sfCounts.days_1_7, pct: (sfCounts.days_1_7 / sfTotal) * 100 },
    { id: "days_7_30", label: "7–30d · Recent Wave", count: sfCounts.days_7_30, pct: (sfCounts.days_7_30 / sfTotal) * 100 },
    { id: "days_30_365", label: "30–365d · Evergreen", count: sfCounts.days_30_365, pct: (sfCounts.days_30_365 / sfTotal) * 100 },
    { id: "over_1yr", label: "> 1 yr · Deep Archive", count: sfCounts.over_1yr, pct: (sfCounts.over_1yr / sfTotal) * 100 },
  ]

  // Rewatches
  const rewatchesAll: TikTokRewatchItem[] = []
  let rewatchExtraWatches = 0
  for (const [videoId, info] of videoStatsMap.entries()) {
    if (info.count >= 2) {
      rewatchExtraWatches += info.count - 1
      const spanHours = Number(((info.lastTs - info.firstTs) / 3_600_000).toFixed(1))
      rewatchesAll.push({
        videoId,
        count: info.count,
        pubDate: info.pubSec ? new Date(info.pubSec * 1000).toISOString().slice(0, 10) : null,
        spanHours,
        isSelfPost: info.isSelfPost,
        shareUrl: buildTikTokShareUrl(videoId),
      })
    }
  }
  rewatchesAll.sort((a, b) => b.count - a.count || b.spanHours - a.spanHours)

  // Searches & themes
  const searchCountMap = new Map<string, { display: string; count: number }>()
  const themeCountMap = new Map<TikTokSearchTheme["id"], number>()
  for (const s of searches) {
    const clean = s.term.trim()
    if (!clean) continue
    const key = clean.toLowerCase()
    const existing = searchCountMap.get(key)
    if (existing) existing.count += 1
    else searchCountMap.set(key, { display: clean, count: 1 })
    const themeId = classifySearchTheme(clean)
    themeCountMap.set(themeId, (themeCountMap.get(themeId) ?? 0) + 1)
  }
  const topSearches = [...searchCountMap.values()]
    .sort((a, b) => b.count - a.count || a.display.localeCompare(b.display))
    .slice(0, 18)
    .map((entry) => ({ term: entry.display, count: entry.count }))

  const searchTotal = Math.max(1, searches.length)
  const themeLabelMap: Record<TikTokSearchTheme["id"], string> = {
    ai_tech: "AI, Video & Tech",
    music_dance: "Music, Audio & Dance",
    comedy_memes: "Memes, Viral & Culture",
    food_travel: "Food, Travel & Lifestyle",
    howto_tips: "Tutorials & How-To",
    other: "General & Niche",
  }
  const searchThemes: TikTokSearchTheme[] = [...themeCountMap.entries()]
    .map(([id, count]) => ({
      id,
      label: themeLabelMap[id],
      count,
      pct: (count / searchTotal) * 100,
    }))
    .sort((a, b) => b.count - a.count)

  // Watch x Like Guardrail: prevent negative durations from pre-window throwback likes!
  const watchTimesByVideo = new Map<string, number[]>()
  for (const w of watches) {
    if (!w.videoId) continue
    const list = watchTimesByVideo.get(w.videoId)
    if (list) list.push(w.timestamp)
    else watchTimesByVideo.set(w.videoId, [w.timestamp])
  }

  const instantLikeGapsSec: number[] = []
  let throwbackRewatchCount = 0
  for (const like of dataset.likes) {
    if (!like.videoId) continue
    const wTimes = watchTimesByVideo.get(like.videoId)
    if (!wTimes || wTimes.length === 0) continue

    let matchedInstant = false
    for (const wt of wTimes) {
      const diffMs = like.timestamp - wt
      if (diffMs >= 0 && diffMs <= MAX_INSTANT_LIKE_GAP_MS) {
        instantLikeGapsSec.push(diffMs / 1000)
        matchedInstant = true
        break
      }
    }
    if (!matchedInstant && like.timestamp < wTimes[0]) {
      throwbackRewatchCount += 1
    }
  }
  instantLikeGapsSec.sort((a, b) => a - b)
  const medianTimeToLikeSec =
    instantLikeGapsSec.length > 0 ? Number(median(instantLikeGapsSec).toFixed(1)) : null

  // Comments & Emoji DNA
  const emojiMap = new Map<string, number>()
  let totalCommentChars = 0
  const sampleComments: string[] = []
  for (const c of commentsInRange) {
    totalCommentChars += c.text.length
    if (sampleComments.length < 5 && c.text.trim().length > 0) {
      sampleComments.push(c.text.trim().slice(0, 120))
    }
    const matches = c.text.match(EMOJI_REGEX)
    if (matches) {
      for (const em of matches) {
        emojiMap.set(em, (emojiMap.get(em) ?? 0) + 1)
      }
    }
  }
  const topEmojis = [...emojiMap.entries()]
    .map(([emoji, count]) => ({ emoji, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 10)

  const avgCommentLength =
    commentsInRange.length > 0 ? Math.round(totalCommentChars / commentsInRange.length) : 0
  const engagementMode: "social" | "silent" = commentsInRange.length > 0 ? "social" : "silent"

  const activeDays = dailyMap.size
  const avgPerActiveDay = Number((watches.length / Math.max(1, activeDays)).toFixed(1))
  const nightOwlPct = Number(((nightOwlCount / Math.max(1, watches.length)) * 100).toFixed(1))
  const likeRatePct = Number(((likesInRange.length / Math.max(1, watches.length)) * 100).toFixed(1))

  const archetype = buildArchetype({
    medianSwipeSec,
    quickSkipPct,
    nightOwlPct,
    totalComments: commentsInRange.length,
    likesInWindow: likesInRange.length,
    totalSearches: searches.length,
    totalWatches: watches.length,
    peakHour,
  })

  const quiz = buildDynamicQuiz({
    medianSwipeSec,
    quickSkipPct,
    totalWatches: watches.length,
    longestSession,
  })

  return {
    availableYears,
    range,
    data: {
      totalWatches: watches.length,
      uniqueVideos: videoStatsMap.size,
      rewatchUniqueCount: rewatchesAll.length,
      rewatchExtraWatches,
      activeDays,
      spanDays,
      avgPerActiveDay,
      oldestWatchIso: new Date(oldestWatchMs).toISOString(),
      newestWatchIso: new Date(newestWatchMs).toISOString(),
      oldestLocalDate: oldestLocal.dateKey,
      newestLocalDate: newestLocal.dateKey,

      cutoffSeconds,
      sessionCount: sessions.length,
      avgVideosPerSession: Number((watches.length / Math.max(1, sessions.length)).toFixed(1)),
      estimatedWatchMinutes,
      estimatedWatchHours,
      topBingeSessions,
      longestSession,

      medianSwipeSec: Number(medianSwipeSec.toFixed(1)),
      meanSwipeSec: Number(meanSwipeSec.toFixed(1)),
      quickSkipPct: Number(quickSkipPct.toFixed(1)),
      sameSecondDupCount,
      swipeBuckets,

      hourlyCounts,
      weekdayCounts,
      weekdayHourMatrix,
      peakHour,
      peakHourCount,
      favoriteWeekdayIndex,
      nightOwlCount,
      nightOwlPct,
      pastMidnightDays: pastMidnightDaySet.size,
      longestStreakDays: streak.days,
      longestStreakStart: streak.start,
      longestStreakEnd: streak.end,
      busiestDay,
      dailyPoints,

      snowflakeDecodedCount,
      snowflakeBuckets,
      oldestWatchedVideo,
      freshestExternalVideo,
      selfWatchCount,
      selfWatchUniqueVideos: selfVideoIds.size,

      totalSearches: searches.length,
      uniqueSearches: searchCountMap.size,
      topSearches,
      searchThemes,

      engagementMode,
      totalLikesInDataset: dataset.likes.length,
      likesInWindow: likesInRange.length,
      likeRatePct,
      medianTimeToLikeSec,
      instantLikeMatchCount: instantLikeGapsSec.length,
      throwbackRewatchCount,
      totalComments: commentsInRange.length,
      avgCommentLength,
      topEmojis,
      sampleComments,
      totalShares: sharesInRange.length,
      postCount: dataset.postTimestamps.length,
      hashtags: dataset.hashtags.slice(0, 20),
      followingCount: dataset.followingCount,
      liveWatchCount: dataset.liveWatchCount,

      topRewatches: rewatchesAll.slice(0, 12),
      archetype,
      quiz,
    },
  }
}

export interface YoutubeStats {
  totalVideos: number
  oldestDate: string
  newestDate: string
  uniqueChannels: number
  daysDifference: number
}

export interface YoutubeDailyView {
  date: string
  count: number
}

export interface YoutubeHourlyView {
  hour: number
  count: number
}

export interface YoutubeTopVideo {
  id: string
  title: string
  channel?: string
  count: number
}

export interface YoutubeChannelCount {
  name: string
  count: number
}

export interface YoutubeAdvancedStats {
  peakHour: number
  nightOwlScore: number
  earlyBirdScore: number
  middayScore: number
  dailyAverage: number
  weekendWarrior: boolean
  longestStreak: number
  currentStreak: number
  maxDailyViews: number
  maxDailyDate: string
  favoriteDay: string
  favoriteDayPercentage: number
  firstVideo: { title: string; channel?: string; date: string; url: string }
  topChannelPercentage: number
  channelDiversity: number
  loyalChannels: string[]
  weekdayAvg: number
  weekendAvg: number
  weekendRatio: number
  morningCount: number
  afternoonCount: number
  eveningCount: number
  nightCount: number
}

export interface YoutubeDashboardData {
  dailyViews: YoutubeDailyView[]
  hourlyViews: YoutubeHourlyView[]
  topVideos: YoutubeTopVideo[]
  channelCounts: YoutubeChannelCount[]
  stats: YoutubeStats
  advancedStats: YoutubeAdvancedStats
}

export type YoutubeAnalysisRange = "all" | "last12Months" | `year:${number}`

export interface YoutubeFilterOptions {
  range?: YoutubeAnalysisRange
  excludeYoutubeMusic?: boolean
  excludeAdsAndNonVideo?: boolean
  excludeShortsUrl?: boolean
}

export interface YoutubeNormalizedRecord {
  id: string
  title: string
  channel?: string
  time: string
  timestamp: number
  year: number
  isYoutubeMusic: boolean
  isAd: boolean
  isNonVideo: boolean
  isShortsUrl: boolean
}

export interface YoutubeDatasetSummary {
  totalRecords: number
  youtubeMusicCount: number
  adAndNonVideoCount: number
  shortsUrlCount: number
  availableYears: number[]
  oldestTimestamp: number
  newestTimestamp: number
}

export interface YoutubeDataset {
  records: YoutubeNormalizedRecord[]
  summary: YoutubeDatasetSummary
}

export interface YoutubeRangeCounts {
  totalInRange: number
  youtubeMusicCount: number
  adAndNonVideoCount: number
  shortsUrlCount: number
}

export interface YoutubeFilteredAnalysis {
  data: YoutubeDashboardData | null
  counts: YoutubeRangeCounts
  excludedCount: number
}

export const DEFAULT_YOUTUBE_FILTERS: Required<YoutubeFilterOptions> = {
  range: "all",
  excludeYoutubeMusic: false,
  excludeAdsAndNonVideo: true,
  excludeShortsUrl: false,
}

const GOOGLE_ADS_DETAIL_PATTERN = /\bgoogle\s+ads\b|google\s*(?:广告|広告)|google-anzeigen|annonces\s+google/i
const WATCHED_PREFIX_PATTERN = /^Watched (?!(?:a|this) video\b)/
const JAPANESE_WATCHED_SUFFIX_PATTERN = /\s+を視聴しました$/

function pad(value: number): string {
  return String(value).padStart(2, "0")
}

/** Dates and hours intentionally follow the visitor's browser timezone. */
function localDateKey(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

function dayNumber(dateKey: string): number {
  const [year, month, day] = dateKey.split("-").map(Number)
  return Date.UTC(year, month - 1, day) / 86_400_000
}

function normalizedString(value: unknown): string | undefined {
  if (typeof value !== "string") return undefined
  const trimmed = value.trim()
  return trimmed || undefined
}

function cleanVideoTitle(rawTitle: string): string {
  const cleaned = rawTitle
    .replace(WATCHED_PREFIX_PATTERN, "")
    .replace(JAPANESE_WATCHED_SUFFIX_PATTERN, "")
    .trim()
  return cleaned || rawTitle
}

function parseUrl(value: string | undefined): URL | null {
  if (!value) return null
  try {
    return new URL(value)
  } catch {
    return null
  }
}

function isYoutubeDomain(hostname: string): boolean {
  return hostname === "youtube.com" || hostname.endsWith(".youtube.com")
}

function isYoutubeMusicRecord(value: Record<string, unknown>, hostname: string | null): boolean {
  if (hostname === "music.youtube.com") return true
  const header = normalizedString(value.header)?.toLowerCase()
  if (header === "youtube music") return true
  if (Array.isArray(value.products)) {
    return value.products.some(
      (product) => typeof product === "string" && product.trim().toLowerCase() === "youtube music",
    )
  }
  return false
}

function isGoogleAdRecord(value: Record<string, unknown>, url: URL | null): boolean {
  if (url) {
    const hostname = url.hostname.toLowerCase().replace(/\.$/, "")
    if ((hostname === "google.com" || hostname.endsWith(".google.com")) && url.pathname === "/url") {
      return true
    }
  }
  if (!Array.isArray(value.details)) return false
  return value.details.some((detail) => {
    if (!detail || typeof detail !== "object" || Array.isArray(detail)) return false
    const name = (detail as Record<string, unknown>).name
    return typeof name === "string" && GOOGLE_ADS_DETAIL_PATTERN.test(name)
  })
}

function isNonVideoRecord(url: URL | null): boolean {
  if (!url) return false
  const hostname = url.hostname.toLowerCase().replace(/\.$/, "")
  if (!isYoutubeDomain(hostname)) return false
  return url.pathname.startsWith("/post/") || url.pathname.startsWith("/playables/")
}

function isShortsUrlRecord(url: URL | null): boolean {
  if (!url) return false
  const hostname = url.hostname.toLowerCase().replace(/\.$/, "")
  return isYoutubeDomain(hostname) && url.pathname.startsWith("/shorts/")
}

function normalizeRecord(value: Record<string, unknown>): YoutubeNormalizedRecord | null {
  const rawTitle = normalizedString(value.title)
  const titleUrl = normalizedString(value.titleUrl)
  const title = rawTitle ? cleanVideoTitle(rawTitle) : (titleUrl ? "Unknown video" : undefined)
  const time = normalizedString(value.time)
  if (!title || !time) return null
  const timestamp = new Date(time).getTime()
  if (!Number.isFinite(timestamp)) return null

  const subtitles = Array.isArray(value.subtitles) ? value.subtitles : []
  const firstSubtitle = subtitles.find(
    (subtitle): subtitle is Record<string, unknown> => Boolean(subtitle) && typeof subtitle === "object" && !Array.isArray(subtitle),
  )
  const channel = normalizedString(firstSubtitle?.name)
  const parsedUrl = parseUrl(titleUrl)
  const hostname = parsedUrl ? parsedUrl.hostname.toLowerCase().replace(/\.$/, "") : null
  const stableFallbackId = `missing-url:${title.toLocaleLowerCase()}::${channel?.toLocaleLowerCase() || "unknown-channel"}`

  return {
    id: titleUrl || stableFallbackId,
    title,
    channel,
    time,
    timestamp,
    year: new Date(timestamp).getFullYear(),
    isYoutubeMusic: isYoutubeMusicRecord(value, hostname),
    isAd: isGoogleAdRecord(value, parsedUrl),
    isNonVideo: isNonVideoRecord(parsedUrl),
    isShortsUrl: isShortsUrlRecord(parsedUrl),
  }
}

export function normalizeYoutubeHistory(rawData: Record<string, unknown>[]): YoutubeDataset {
  // Each retained row is a viewing event. Duplicate rows are deliberately not
  // removed because repeat views are the input for rankings and activity counts.
  const records: YoutubeNormalizedRecord[] = []
  const years = new Set<number>()
  let youtubeMusicCount = 0
  let adAndNonVideoCount = 0
  let shortsUrlCount = 0
  let oldestTimestamp = Number.POSITIVE_INFINITY
  let newestTimestamp = Number.NEGATIVE_INFINITY

  for (const rawRecord of rawData) {
    const normalized = normalizeRecord(rawRecord)
    if (!normalized) continue
    records.push(normalized)
    years.add(normalized.year)
    if (normalized.isYoutubeMusic) youtubeMusicCount += 1
    if (normalized.isAd || normalized.isNonVideo) adAndNonVideoCount += 1
    if (normalized.isShortsUrl) shortsUrlCount += 1
    oldestTimestamp = Math.min(oldestTimestamp, normalized.timestamp)
    newestTimestamp = Math.max(newestTimestamp, normalized.timestamp)
  }

  if (records.length === 0) {
    throw new Error("No valid dated YouTube viewing records were found.")
  }

  return {
    records,
    summary: {
      totalRecords: records.length,
      youtubeMusicCount,
      adAndNonVideoCount,
      shortsUrlCount,
      availableYears: [...years].sort((left, right) => right - left),
      oldestTimestamp,
      newestTimestamp,
    },
  }
}

export function parseYoutubePeriodParam(
  value: string | null | undefined,
  availableYears: number[],
): YoutubeAnalysisRange {
  if (!value) return "all"
  const trimmed = value.trim()
  if (trimmed === "last12Months") return "last12Months"
  const yearMatch = /^(?:year:)?(\d{4})$/.exec(trimmed)
  if (!yearMatch) return "all"
  const year = Number(yearMatch[1])
  return availableYears.includes(year) ? `year:${year}` : "all"
}

export function formatYoutubeRangeLabel(range: YoutubeAnalysisRange): string {
  if (range === "all") return "All time"
  if (range === "last12Months") return "Latest 12 months"
  return range.slice("year:".length)
}

function calculateStreak(dailyViews: YoutubeDailyView[]): { longest: number; current: number } {
  if (dailyViews.length === 0) return { longest: 0, current: 0 }
  let longest = 1
  let running = 1
  for (let index = 1; index < dailyViews.length; index += 1) {
    if (dayNumber(dailyViews[index].date) - dayNumber(dailyViews[index - 1].date) === 1) {
      running += 1
      longest = Math.max(longest, running)
    } else {
      running = 1
    }
  }

  const lastDay = dayNumber(dailyViews.at(-1)!.date)
  const today = dayNumber(localDateKey(new Date()))
  return { longest, current: today - lastDay <= 1 ? running : 0 }
}

function percentage(part: number, total: number): number {
  return total > 0 ? Math.round((part / total) * 100) : 0
}

function channelDiversity(channelCounts: YoutubeChannelCount[]): number {
  const total = channelCounts.reduce((sum, channel) => sum + channel.count, 0)
  if (total === 0) return 0
  const entropy = channelCounts.reduce((sum, channel) => {
    const share = channel.count / total
    return sum - share * Math.log2(share)
  }, 0)
  const maximumEntropy = Math.log2(Math.max(2, channelCounts.length))
  return Math.round(Math.min(1, entropy / maximumEntropy) * 100) / 100
}

function aggregateVideos(videos: YoutubeNormalizedRecord[]): YoutubeDashboardData {
  const dateMap = new Map<string, number>()
  const hourCounts = Array.from({ length: 24 }, (_, hour) => ({ hour, count: 0 }))
  const videoMap = new Map<string, YoutubeTopVideo>()
  const channelMap = new Map<string, number>()
  const weekdayCounts = Array(7).fill(0) as number[]
  const weekdayDates = new Set<string>()
  const weekendDates = new Set<string>()
  let weekdayViews = 0
  let weekendViews = 0
  let oldestTimestamp = Number.POSITIVE_INFINITY
  let newestTimestamp = Number.NEGATIVE_INFINITY
  let firstVideo = videos[0]

  for (const video of videos) {
    const date = new Date(video.timestamp)
    const dateKey = localDateKey(date)
    const day = date.getDay()
    dateMap.set(dateKey, (dateMap.get(dateKey) || 0) + 1)
    hourCounts[date.getHours()].count += 1
    weekdayCounts[day] += 1

    if (day === 0 || day === 6) {
      weekendDates.add(dateKey)
      weekendViews += 1
    } else {
      weekdayDates.add(dateKey)
      weekdayViews += 1
    }

    if (video.timestamp < firstVideo.timestamp) firstVideo = video
    oldestTimestamp = Math.min(oldestTimestamp, video.timestamp)
    newestTimestamp = Math.max(newestTimestamp, video.timestamp)

    const countedVideo = videoMap.get(video.id)
    if (countedVideo) countedVideo.count += 1
    else videoMap.set(video.id, { id: video.id, title: video.title, channel: video.channel, count: 1 })
    if (video.channel) channelMap.set(video.channel, (channelMap.get(video.channel) || 0) + 1)
  }

  const dailyViews = [...dateMap.entries()]
    .map(([date, count]) => ({ date, count }))
    .sort((left, right) => left.date.localeCompare(right.date))
  const allChannelCounts = [...channelMap.entries()]
    .map(([name, count]) => ({ name, count }))
    .sort((left, right) => right.count - left.count || left.name.localeCompare(right.name))
  const channelCounts = allChannelCounts.slice(0, 10)
  const topVideos = [...videoMap.values()]
    .sort((left, right) => right.count - left.count || left.title.localeCompare(right.title))
    .slice(0, 10)

  const daysDifference = Math.max(1, Math.ceil((newestTimestamp - oldestTimestamp) / 86_400_000))
  const streak = calculateStreak(dailyViews)
  const totalViews = videos.length
  const nightCount = hourCounts.filter(({ hour }) => hour >= 22 || hour < 5).reduce((sum, item) => sum + item.count, 0)
  const morningCount = hourCounts.filter(({ hour }) => hour >= 5 && hour < 12).reduce((sum, item) => sum + item.count, 0)
  const afternoonCount = hourCounts.filter(({ hour }) => hour >= 12 && hour < 18).reduce((sum, item) => sum + item.count, 0)
  const eveningCount = hourCounts.filter(({ hour }) => hour >= 18 && hour < 22).reduce((sum, item) => sum + item.count, 0)
  const earlyBirdCount = hourCounts.filter(({ hour }) => hour >= 5 && hour < 9).reduce((sum, item) => sum + item.count, 0)
  const middayCount = hourCounts.filter(({ hour }) => hour >= 12 && hour < 14).reduce((sum, item) => sum + item.count, 0)
  const peakHour = hourCounts.reduce((peak, item) => item.count > peak.count ? item : peak)
  const maxDaily = dailyViews.reduce((maximum, item) => item.count > maximum.count ? item : maximum)
  const favoriteDayIndex = weekdayCounts.indexOf(Math.max(...weekdayCounts))
  const favoriteDay = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"][favoriteDayIndex]
  const weekdayAverage = weekdayDates.size > 0 ? weekdayViews / weekdayDates.size : 0
  const weekendAverage = weekendDates.size > 0 ? weekendViews / weekendDates.size : 0
  const weekendRatio = weekdayAverage > 0 ? weekendAverage / weekdayAverage : 0

  return {
    dailyViews,
    hourlyViews: hourCounts,
    topVideos,
    channelCounts,
    stats: {
      totalVideos: totalViews,
      oldestDate: new Date(oldestTimestamp).toISOString(),
      newestDate: new Date(newestTimestamp).toISOString(),
      uniqueChannels: channelMap.size,
      daysDifference,
    },
    advancedStats: {
      peakHour: peakHour.hour,
      nightOwlScore: percentage(nightCount, totalViews),
      earlyBirdScore: percentage(earlyBirdCount, totalViews),
      middayScore: percentage(middayCount, totalViews),
      dailyAverage: Math.round((totalViews / daysDifference) * 10) / 10,
      weekendWarrior: weekendRatio > 1.5,
      longestStreak: streak.longest,
      currentStreak: streak.current,
      maxDailyViews: maxDaily.count,
      maxDailyDate: maxDaily.date,
      favoriteDay,
      favoriteDayPercentage: percentage(weekdayCounts[favoriteDayIndex], totalViews),
      firstVideo: { title: firstVideo.title, channel: firstVideo.channel, date: firstVideo.time, url: firstVideo.id },
      topChannelPercentage: channelCounts[0] ? percentage(channelCounts[0].count, totalViews) : 0,
      channelDiversity: channelDiversity(allChannelCounts),
      loyalChannels: allChannelCounts
        .filter((channel) => channel.count / totalViews > 0.1)
        .map((channel) => channel.name)
        .slice(0, 5),
      weekdayAvg: Math.round(weekdayAverage * 10) / 10,
      weekendAvg: Math.round(weekendAverage * 10) / 10,
      weekendRatio: Math.round(weekendRatio * 100) / 100,
      morningCount,
      afternoonCount,
      eveningCount,
      nightCount,
    },
  }
}

export function analyzeYoutubeDataset(
  dataset: YoutubeDataset,
  filters: YoutubeFilterOptions = {},
): YoutubeFilteredAnalysis {
  const range = filters.range ?? "all"
  const excludeYoutubeMusic = Boolean(filters.excludeYoutubeMusic)
  const excludeAdsAndNonVideo = Boolean(filters.excludeAdsAndNonVideo)
  const excludeShortsUrl = Boolean(filters.excludeShortsUrl)

  let last12MonthsStart = Number.NEGATIVE_INFINITY
  let selectedYear: number | null = null
  if (range === "last12Months") {
    const start = new Date(dataset.summary.newestTimestamp)
    start.setFullYear(start.getFullYear() - 1)
    last12MonthsStart = start.getTime()
  } else if (range.startsWith("year:")) {
    selectedYear = Number(range.slice("year:".length))
  }

  const retained: YoutubeNormalizedRecord[] = []
  let totalInRange = 0
  let youtubeMusicCount = 0
  let adAndNonVideoCount = 0
  let shortsUrlCount = 0

  for (const record of dataset.records) {
    if (selectedYear !== null && record.year !== selectedYear) continue
    if (range === "last12Months" && record.timestamp < last12MonthsStart) continue

    totalInRange += 1
    if (record.isYoutubeMusic) youtubeMusicCount += 1
    if (record.isAd || record.isNonVideo) adAndNonVideoCount += 1
    if (record.isShortsUrl) shortsUrlCount += 1

    if (excludeYoutubeMusic && record.isYoutubeMusic) continue
    if (excludeAdsAndNonVideo && (record.isAd || record.isNonVideo)) continue
    if (excludeShortsUrl && record.isShortsUrl) continue

    retained.push(record)
  }

  return {
    data: retained.length > 0 ? aggregateVideos(retained) : null,
    counts: {
      totalInRange,
      youtubeMusicCount,
      adAndNonVideoCount,
      shortsUrlCount,
    },
    excludedCount: totalInRange - retained.length,
  }
}

export function analyzeYoutubeHistory(
  rawData: Record<string, unknown>[],
  filters: YoutubeFilterOptions = {},
): YoutubeDashboardData {
  const dataset = normalizeYoutubeHistory(rawData)
  const analysis = analyzeYoutubeDataset(dataset, filters)
  if (!analysis.data) {
    throw new Error("No valid dated YouTube viewing records were found.")
  }
  return analysis.data
}

export function buildSampleYoutubeData(): YoutubeDashboardData {
  const channels = ["Sample Learning", "Sample Studio", "Sample Kitchen", "Sample Science"]
  const records = Array.from({ length: 48 }, (_, index) => {
    const channel = channels[index % channels.length]
    const videoNumber = (index % 12) + 1
    const date = new Date(Date.UTC(2025, 0, 2 + Math.floor(index / 3), 7 + (index * 5) % 17, 15))
    return {
      title: `Sample video ${videoNumber}`,
      titleUrl: `https://www.youtube.com/watch?v=sample-${videoNumber}`,
      subtitles: [{ name: channel }],
      time: date.toISOString(),
      products: ["YouTube"],
    }
  })
  return analyzeYoutubeHistory(records)
}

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
  activeMonths?: number
  monthlyCounts?: number[]
  firstWatchedDate?: string
  lastWatchedDate?: string
}

export interface YoutubeChannelCount {
  name: string
  count: number
  channelId?: string
  channelUrl?: string
  uniqueVideos?: number
  activeMonths?: number
  firstWatchedDate?: string
  lastWatchedDate?: string
}

export interface YoutubeMonthlyChapter {
  month: string
  count: number
  topChannel?: string
  topChannelCount: number
  peakDate?: string
  peakCount: number
  activeDays: number
}

export interface YoutubeWeekdayHour {
  /** 0 = Mon ... 6 = Sun */
  day: number
  hour: number
  count: number
}

export interface YoutubePeriodComparison {
  label: string
  totalVideosChange?: number
  activeDaysChange?: number
  uniqueChannelsChange?: number
  dailyPaceChange?: number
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
  longestStreakStart?: string
  longestStreakEnd?: string
  maxDailyViews: number
  maxDailyDate: string
  maxDailyTopChannel?: string
  favoriteDay: string
  favoriteDayPercentage: number
  firstVideo: { title: string; channel?: string; date: string; url: string }
  latestVideo?: { title: string; channel?: string; date: string; url: string }
  activeDays?: number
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
  monthlyChapters?: YoutubeMonthlyChapter[]
  weekdayHours?: YoutubeWeekdayHour[]
  comparison?: YoutubePeriodComparison
}

export type YoutubeAnalysisRange = "all" | "last12Months" | `year:${number}`

export interface YoutubeFilterOptions {
  range?: YoutubeAnalysisRange
  excludeYoutubeMusic?: boolean
  excludeAdsAndNonVideo?: boolean
  excludeShortsUrl?: boolean
  onlyYoutubeMusic?: boolean
  normalizeMusicArtists?: boolean
}

export interface YoutubeNormalizedRecord {
  id: string
  title: string
  channel?: string
  channelId?: string
  channelUrl?: string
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
  retainedRecords: YoutubeNormalizedRecord[]
  counts: YoutubeRangeCounts
  excludedCount: number
}

export const DEFAULT_YOUTUBE_FILTERS: Required<YoutubeFilterOptions> = {
  range: "all",
  excludeYoutubeMusic: false,
  excludeAdsAndNonVideo: true,
  excludeShortsUrl: false,
  onlyYoutubeMusic: false,
  normalizeMusicArtists: false,
}

const YOUTUBE_TOPIC_SUFFIX_PATTERN = /\s*-\s*Topic$/i

export function cleanYoutubeMusicArtistName(rawName: string | undefined): string | undefined {
  if (!rawName) return undefined
  const trimmed = rawName.trim()
  if (!trimmed) return undefined
  const cleaned = trimmed.replace(YOUTUBE_TOPIC_SUFFIX_PATTERN, "").trim()
  return cleaned || trimmed
}

export function getYoutubeMusicAvailableYears(dataset: YoutubeDataset): number[] {
  const years = new Set<number>()
  for (const record of dataset.records) {
    if (!record.isYoutubeMusic || record.isAd || record.isNonVideo) continue
    years.add(record.year)
  }
  return [...years].sort((left, right) => right - left)
}

const GOOGLE_ADS_DETAIL_PATTERN =
  /\bgoogle\s+ads\b|google\s*(?:广告|広告)|google-anzeigen|annonces\s+google|anuncios\s+de\s+google|anúncios\s+do\s+google|реклам\w*\s+google|reklamy\s+google|إعلانات\s+google/i
const WATCHED_PREFIX_PATTERN =
  /^(?:Watched (?!(?:a|this) video\b)|Vous avez regardé |Angesehen:\s*|Просмотрено(?:\s+видео)?\s+|Has visto |Viste |Assistiu a |Obejrzano:\s*|Hai guardato |Menonton |İzlenen:\s*|تمت مشاهدة )/
const WATCHED_SUFFIX_PATTERN = /(?:\s+を視聴しました|\s+angesehen)$/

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
    .replace(WATCHED_SUFFIX_PATTERN, "")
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

export function extractYoutubeChannelId(rawUrl: string | undefined): string | undefined {
  const parsed = parseUrl(rawUrl)
  if (!parsed) return undefined
  const hostname = parsed.hostname.toLowerCase().replace(/\.$/, "")
  if (!isYoutubeDomain(hostname)) return undefined
  const match = /^\/channel\/([A-Za-z0-9_-]{2,64})(?:\/|$)/.exec(parsed.pathname)
  return match?.[1]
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
  const channelUrl = normalizedString(firstSubtitle?.url)
  const channelId = extractYoutubeChannelId(channelUrl)
  const parsedUrl = parseUrl(titleUrl)
  const hostname = parsedUrl ? parsedUrl.hostname.toLowerCase().replace(/\.$/, "") : null
  const stableFallbackId = `missing-url:${title.toLocaleLowerCase()}::${channel?.toLocaleLowerCase() || "unknown-channel"}`

  return {
    id: titleUrl || stableFallbackId,
    title,
    channel,
    channelId,
    channelUrl,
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

function calculateStreak(dailyViews: YoutubeDailyView[]): {
  longest: number
  current: number
  longestStart?: string
  longestEnd?: string
} {
  if (dailyViews.length === 0) return { longest: 0, current: 0 }
  let longest = 1
  let running = 1
  let runningStart = dailyViews[0].date
  let longestStart = dailyViews[0].date
  let longestEnd = dailyViews[0].date

  for (let index = 1; index < dailyViews.length; index += 1) {
    if (dayNumber(dailyViews[index].date) - dayNumber(dailyViews[index - 1].date) === 1) {
      running += 1
      if (running > longest) {
        longest = running
        longestStart = runningStart
        longestEnd = dailyViews[index].date
      }
    } else {
      running = 1
      runningStart = dailyViews[index].date
    }
  }

  const lastDay = dayNumber(dailyViews.at(-1)!.date)
  const today = dayNumber(localDateKey(new Date()))
  return {
    longest,
    current: today - lastDay <= 1 ? running : 0,
    longestStart,
    longestEnd,
  }
}

function percentage(part: number, total: number): number {
  return total > 0 ? Math.round((part / total) * 100) : 0
}

function percentDelta(current: number, previous: number): number | undefined {
  if (previous <= 0) return undefined
  return Math.round(((current - previous) / previous) * 1000) / 10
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
  const weekdayHourGrid = Array.from({ length: 7 }, () => Array<number>(24).fill(0))
  const videoMap = new Map<string, YoutubeTopVideo>()
  const channelMap = new Map<
    string,
    {
      count: number
      channelId?: string
      channelUrl?: string
      videos: Set<string>
      months: Set<string>
      firstDate: string
      lastDate: string
    }
  >()
  const monthMap = new Map<
    string,
    { count: number; channels: Map<string, number>; days: Map<string, number> }
  >()
  const weekdayCounts = Array(7).fill(0) as number[]
  const weekdayDates = new Set<string>()
  const weekendDates = new Set<string>()
  let weekdayViews = 0
  let weekendViews = 0
  let oldestTimestamp = Number.POSITIVE_INFINITY
  let newestTimestamp = Number.NEGATIVE_INFINITY
  let firstVideo = videos[0]
  let latestVideo = videos[0]

  for (const video of videos) {
    const date = new Date(video.timestamp)
    const dateKey = localDateKey(date)
    const monthKey = dateKey.slice(0, 7)
    const day = date.getDay()
    const mondayIndex = (day + 6) % 7
    const hour = date.getHours()

    dateMap.set(dateKey, (dateMap.get(dateKey) || 0) + 1)
    hourCounts[hour].count += 1
    weekdayHourGrid[mondayIndex][hour] += 1
    weekdayCounts[day] += 1

    if (day === 0 || day === 6) {
      weekendDates.add(dateKey)
      weekendViews += 1
    } else {
      weekdayDates.add(dateKey)
      weekdayViews += 1
    }

    if (video.timestamp < firstVideo.timestamp) firstVideo = video
    if (video.timestamp > latestVideo.timestamp) latestVideo = video
    oldestTimestamp = Math.min(oldestTimestamp, video.timestamp)
    newestTimestamp = Math.max(newestTimestamp, video.timestamp)

    const countedVideo = videoMap.get(video.id)
    if (countedVideo) {
      countedVideo.count += 1
      if (!countedVideo.firstWatchedDate || dateKey < countedVideo.firstWatchedDate) {
        countedVideo.firstWatchedDate = dateKey
      }
      if (!countedVideo.lastWatchedDate || dateKey > countedVideo.lastWatchedDate) {
        countedVideo.lastWatchedDate = dateKey
      }
    } else {
      videoMap.set(video.id, {
        id: video.id,
        title: video.title,
        channel: video.channel,
        count: 1,
        firstWatchedDate: dateKey,
        lastWatchedDate: dateKey,
      })
    }

    if (video.channel) {
      let channelEntry = channelMap.get(video.channel)
      if (!channelEntry) {
        channelEntry = {
          count: 0,
          channelId: video.channelId,
          channelUrl: video.channelUrl,
          videos: new Set<string>(),
          months: new Set<string>(),
          firstDate: dateKey,
          lastDate: dateKey,
        }
        channelMap.set(video.channel, channelEntry)
      }
      if (!channelEntry.channelId && video.channelId) channelEntry.channelId = video.channelId
      if (!channelEntry.channelUrl && video.channelUrl) channelEntry.channelUrl = video.channelUrl
      channelEntry.count += 1
      channelEntry.videos.add(video.id)
      channelEntry.months.add(monthKey)
      if (dateKey < channelEntry.firstDate) channelEntry.firstDate = dateKey
      if (dateKey > channelEntry.lastDate) channelEntry.lastDate = dateKey
    }

    let monthEntry = monthMap.get(monthKey)
    if (!monthEntry) {
      monthEntry = { count: 0, channels: new Map<string, number>(), days: new Map<string, number>() }
      monthMap.set(monthKey, monthEntry)
    }
    monthEntry.count += 1
    monthEntry.days.set(dateKey, (monthEntry.days.get(dateKey) || 0) + 1)
    if (video.channel) {
      monthEntry.channels.set(video.channel, (monthEntry.channels.get(video.channel) || 0) + 1)
    }
  }

  const dailyViews = [...dateMap.entries()]
    .map(([date, count]) => ({ date, count }))
    .sort((left, right) => left.date.localeCompare(right.date))
  const allChannelCounts: YoutubeChannelCount[] = [...channelMap.entries()]
    .map(([name, entry]) => ({
      name,
      count: entry.count,
      ...(entry.channelId ? { channelId: entry.channelId } : {}),
      ...(entry.channelUrl ? { channelUrl: entry.channelUrl } : {}),
      uniqueVideos: entry.videos.size,
      activeMonths: entry.months.size,
      firstWatchedDate: entry.firstDate,
      lastWatchedDate: entry.lastDate,
    }))
    .sort((left, right) => right.count - left.count || left.name.localeCompare(right.name))
  const channelCounts = allChannelCounts.slice(0, 100)
  const topVideos = [...videoMap.values()]
    .sort((left, right) => right.count - left.count || left.title.localeCompare(right.title))
    .slice(0, 100)

  const monthlyChapters: YoutubeMonthlyChapter[] = [...monthMap.entries()]
    .sort(([left], [right]) => left.localeCompare(right))
    .map(([month, entry]) => {
      let topChannel: string | undefined
      let topChannelCount = 0
      for (const [name, count] of entry.channels.entries()) {
        if (count > topChannelCount || (count === topChannelCount && topChannel && name.localeCompare(topChannel) < 0)) {
          topChannel = name
          topChannelCount = count
        }
      }
      let peakDate: string | undefined
      let peakCount = 0
      for (const [dateKey, count] of entry.days.entries()) {
        if (count > peakCount) {
          peakDate = dateKey
          peakCount = count
        }
      }
      return {
        month,
        count: entry.count,
        topChannel,
        topChannelCount,
        peakDate,
        peakCount,
        activeDays: entry.days.size,
      }
    })

  const weekdayHours: YoutubeWeekdayHour[] = []
  for (let day = 0; day < 7; day += 1) {
    for (let hour = 0; hour < 24; hour += 1) {
      weekdayHours.push({ day, hour, count: weekdayHourGrid[day][hour] })
    }
  }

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

  // Lightweight single pass to enrich top-10 video cadence + busiest day's top channel
  const topVideoIds = new Set(topVideos.slice(0, 10).map((v) => v.id))
  const topVideoMonths = new Map<string, Map<string, number>>()
  const maxDailyChannels = new Map<string, number>()

  for (const video of videos) {
    const dateKey = localDateKey(new Date(video.timestamp))
    if (dateKey === maxDaily.date && video.channel) {
      maxDailyChannels.set(video.channel, (maxDailyChannels.get(video.channel) || 0) + 1)
    }
    if (topVideoIds.has(video.id)) {
      const monthKey = dateKey.slice(0, 7)
      let perMonth = topVideoMonths.get(video.id)
      if (!perMonth) {
        perMonth = new Map<string, number>()
        topVideoMonths.set(video.id, perMonth)
      }
      perMonth.set(monthKey, (perMonth.get(monthKey) || 0) + 1)
    }
  }

  let maxDailyTopChannel: string | undefined
  let maxDailyTopChannelCount = 0
  for (const [name, count] of maxDailyChannels.entries()) {
    if (count > maxDailyTopChannelCount) {
      maxDailyTopChannel = name
      maxDailyTopChannelCount = count
    }
  }

  const timelineMonths = monthlyChapters.slice(-12).map((chapter) => chapter.month)
  const enrichedTopVideos: YoutubeTopVideo[] = topVideos.map((video) => {
    const perMonth = topVideoMonths.get(video.id)
    return {
      ...video,
      activeMonths: perMonth?.size ?? 1,
      monthlyCounts: timelineMonths.map((month) => perMonth?.get(month) ?? 0),
    }
  })

  return {
    dailyViews,
    hourlyViews: hourCounts,
    topVideos: enrichedTopVideos,
    channelCounts,
    monthlyChapters,
    weekdayHours,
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
      longestStreakStart: streak.longestStart,
      longestStreakEnd: streak.longestEnd,
      maxDailyViews: maxDaily.count,
      maxDailyDate: maxDaily.date,
      maxDailyTopChannel,
      favoriteDay,
      favoriteDayPercentage: percentage(weekdayCounts[favoriteDayIndex], totalViews),
      firstVideo: { title: firstVideo.title, channel: firstVideo.channel, date: firstVideo.time, url: firstVideo.id },
      latestVideo: { title: latestVideo.title, channel: latestVideo.channel, date: latestVideo.time, url: latestVideo.id },
      activeDays: dailyViews.length,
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
  const onlyYoutubeMusic = Boolean(filters.onlyYoutubeMusic)
  const normalizeMusicArtists = Boolean(filters.normalizeMusicArtists)
  const excludeYoutubeMusic = !onlyYoutubeMusic && Boolean(filters.excludeYoutubeMusic)
  const excludeAdsAndNonVideo = Boolean(filters.excludeAdsAndNonVideo)
  const excludeShortsUrl = Boolean(filters.excludeShortsUrl)

  let last12MonthsStart = Number.NEGATIVE_INFINITY
  let prior12MonthsStart = Number.NEGATIVE_INFINITY
  let selectedYear: number | null = null
  let priorYear: number | null = null

  const newestScopedTimestamp = onlyYoutubeMusic
    ? dataset.records.reduce(
        (latest, record) => (record.isYoutubeMusic ? Math.max(latest, record.timestamp) : latest),
        Number.NEGATIVE_INFINITY,
      )
    : dataset.summary.newestTimestamp

  if (range === "last12Months" && Number.isFinite(newestScopedTimestamp)) {
    const start = new Date(newestScopedTimestamp)
    start.setFullYear(start.getFullYear() - 1)
    last12MonthsStart = start.getTime()
    const priorStart = new Date(start.getTime())
    priorStart.setFullYear(priorStart.getFullYear() - 1)
    prior12MonthsStart = priorStart.getTime()
  } else if (range.startsWith("year:")) {
    selectedYear = Number(range.slice("year:".length))
    priorYear = selectedYear - 1
  }

  const retained: YoutubeNormalizedRecord[] = []
  const previousRetained: YoutubeNormalizedRecord[] = []
  let totalInRange = 0
  let youtubeMusicCount = 0
  let adAndNonVideoCount = 0
  let shortsUrlCount = 0

  const maybeNormalizeRecord = (record: YoutubeNormalizedRecord): YoutubeNormalizedRecord => {
    if (!normalizeMusicArtists || !record.channel) return record
    const cleaned = cleanYoutubeMusicArtistName(record.channel)
    if (cleaned === record.channel) return record
    return { ...record, channel: cleaned }
  }

  for (const record of dataset.records) {
    if (onlyYoutubeMusic && !record.isYoutubeMusic) continue

    const excludedByToggle =
      (excludeYoutubeMusic && record.isYoutubeMusic) ||
      (excludeAdsAndNonVideo && (record.isAd || record.isNonVideo)) ||
      (excludeShortsUrl && record.isShortsUrl)

    if (priorYear !== null && record.year === priorYear && !excludedByToggle) {
      previousRetained.push(maybeNormalizeRecord(record))
    } else if (
      range === "last12Months" &&
      record.timestamp >= prior12MonthsStart &&
      record.timestamp < last12MonthsStart &&
      !excludedByToggle
    ) {
      previousRetained.push(maybeNormalizeRecord(record))
    }

    if (selectedYear !== null && record.year !== selectedYear) continue
    if (range === "last12Months" && record.timestamp < last12MonthsStart) continue

    totalInRange += 1
    if (record.isYoutubeMusic) youtubeMusicCount += 1
    if (record.isAd || record.isNonVideo) adAndNonVideoCount += 1
    if (record.isShortsUrl) shortsUrlCount += 1

    if (excludedByToggle) continue

    retained.push(maybeNormalizeRecord(record))
  }

  let data = retained.length > 0 ? aggregateVideos(retained) : null
  if (data && previousRetained.length > 0) {
    const previousData = aggregateVideos(previousRetained)
    const currentActiveDays = data.advancedStats.activeDays ?? data.dailyViews.length
    const previousActiveDays = previousData.advancedStats.activeDays ?? previousData.dailyViews.length
    data = {
      ...data,
      comparison: {
        label: priorYear !== null ? String(priorYear) : "prior 12 months",
        totalVideosChange: percentDelta(data.stats.totalVideos, previousData.stats.totalVideos),
        activeDaysChange: currentActiveDays - previousActiveDays,
        uniqueChannelsChange: percentDelta(data.stats.uniqueChannels, previousData.stats.uniqueChannels),
        dailyPaceChange:
          Math.round((data.advancedStats.dailyAverage - previousData.advancedStats.dailyAverage) * 10) / 10,
      },
    }
  }

  return {
    data,
    retainedRecords: retained,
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

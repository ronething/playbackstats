import type {
  YoutubeAdvancedStats,
  YoutubeChannelCount,
  YoutubeHourlyView,
  YoutubeStats,
  YoutubeTopVideo,
} from "@/lib/youtube-analysis"
import type {
  BuiltInArtworkId,
  ShareCardModel,
  ShareCardPalette,
} from "@/lib/share-card-canvas"

export const YOUTUBE_SHARE_CARD_FILENAME = "playback-stats-youtube-dna.png"
export const YOUTUBE_SHARE_CARD_WIDTH = 1080
export const YOUTUBE_SHARE_CARD_HEIGHT = 1350

export interface YoutubeShareCardInput {
  stats: YoutubeStats
  advancedStats: YoutubeAdvancedStats | null
  channelCounts: YoutubeChannelCount[]
  hourlyViews?: YoutubeHourlyView[]
  topVideos?: YoutubeTopVideo[]
  periodLabel?: string
}

export interface YoutubeShareCardTrait {
  label: string
  detail: string
}

export interface YoutubeShareCardChannel {
  count: number
  name: string
  percentage: number
}

export interface YoutubeShareCardRhythm {
  label: string
  value: string
}

export interface YoutubeShareCardData {
  dailyAverage: string
  dateRange: string
  historyDays: string
  topChannels: YoutubeShareCardChannel[]
  totalViews: string
  traits: YoutubeShareCardTrait[]
  uniqueChannels: string
  viewingRhythm: YoutubeShareCardRhythm[]
  viewsCaption: string
}

const YOUTUBE_PALETTE: ShareCardPalette = {
  accent: "#e11d48",
  accentLight: "#fda4af",
  accentMid: "#fb7185",
  accentSoft: "rgba(244, 63, 94, 0.16)",
  accentBorder: "rgba(253, 164, 175, 0.34)",
  bgBase: "#0a0709",
  logoRing: "#fb7185",
  avatarFirstText: "#ffffff",
  avatarTints: ["#e11d48", "#3d1e27", "#301d24", "#261920", "#1f161b"],
  barShades: ["#fb7185", "#c94964", "#9e3b50", "#7a3040", "#5d2632"],
}

function formatMonthYear(value: string): string {
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(value))
}

function formatHour(hour: number | undefined): string {
  if (hour === undefined || !Number.isFinite(hour)) return "—"
  const normalizedHour = Math.max(0, Math.min(23, Math.round(hour)))
  return new Intl.DateTimeFormat("en-US", {
    hour: "numeric",
    hour12: true,
    timeZone: "UTC",
  }).format(new Date(Date.UTC(2026, 0, 1, normalizedHour)))
}

function shortenWeekday(day: string | undefined): string {
  if (!day) return "—"
  return day.slice(0, 3)
}

function buildTraits(
  advancedStats: YoutubeAdvancedStats | null,
  dailyAverage: number,
): YoutubeShareCardTrait[] {
  let timeTrait: YoutubeShareCardTrait
  if (!advancedStats) {
    timeTrait = { label: "History Explorer", detail: "A personal playback archive" }
  } else if (advancedStats.nightOwlScore > 40) {
    timeTrait = { label: "Night Owl", detail: `${advancedStats.nightOwlScore}% after 10 PM` }
  } else if (advancedStats.earlyBirdScore > 30) {
    timeTrait = { label: "Early Bird", detail: `${advancedStats.earlyBirdScore}% between 5–9 AM` }
  } else if (advancedStats.middayScore > 25) {
    timeTrait = { label: "Midday Watcher", detail: `${advancedStats.middayScore}% around lunch` }
  } else {
    timeTrait = { label: "Balanced Viewer", detail: `Peak hour: ${formatHour(advancedStats.peakHour)}` }
  }

  const intensityTrait = dailyAverage > 15
    ? { label: "Super Fan", detail: `${dailyAverage.toFixed(1)} views a day` }
    : dailyAverage > 5
      ? { label: "Regular Viewer", detail: `${dailyAverage.toFixed(1)} views a day` }
      : { label: "Casual Browser", detail: `${dailyAverage.toFixed(1)} views a day` }

  let loyaltyTrait: YoutubeShareCardTrait
  if (!advancedStats) {
    loyaltyTrait = { label: "Personal Archive", detail: "Built from local history" }
  } else if (advancedStats.topChannelPercentage > 30) {
    loyaltyTrait = { label: "Loyal Fan", detail: `${advancedStats.topChannelPercentage}% for one channel` }
  } else if (advancedStats.channelDiversity > 0.6) {
    loyaltyTrait = { label: "Content Explorer", detail: "A wide mix of channels" }
  } else {
    loyaltyTrait = { label: "Balanced Explorer", detail: "Favorites plus discoveries" }
  }

  return [timeTrait, intensityTrait, loyaltyTrait]
}

function buildViewsCaption(periodLabel?: string): string {
  if (!periodLabel || periodLabel === "All time") return "watch events in my history"
  if (periodLabel === "Latest 12 months") return "watch events in the last 12 months"
  return `watch events in ${periodLabel}`
}

function buildPeriodBadge(periodLabel?: string): string {
  if (!periodLabel || periodLabel === "All time") return "ALL TIME"
  if (periodLabel === "Latest 12 months") return "LAST 12M"
  return `${periodLabel} RECAP`
}

function pickDefaultYoutubeArtwork(advancedStats: YoutubeAdvancedStats | null): BuiltInArtworkId {
  if (!advancedStats) return "yt-night-owl"
  if (advancedStats.nightOwlScore > 40 || advancedStats.peakHour >= 21 || advancedStats.peakHour < 5) {
    return "yt-night-owl"
  }
  return "yt-cinema-prism"
}

export function buildYoutubeShareCardData({
  stats,
  advancedStats,
  channelCounts,
  periodLabel,
}: YoutubeShareCardInput): YoutubeShareCardData {
  const historyDays = Math.max(1, stats.daysDifference)
  const dailyAverage = stats.totalVideos / historyDays
  const oldestMonth = formatMonthYear(stats.oldestDate)
  const newestMonth = formatMonthYear(stats.newestDate)
  const topChannels = channelCounts
    .filter((channel) => channel.name.trim() && channel.count > 0)
    .slice(0, 5)
    .map((channel) => ({
      count: channel.count,
      name: channel.name.trim(),
      percentage: Math.max(1, Math.round((channel.count / Math.max(1, stats.totalVideos)) * 100)),
    }))

  return {
    dailyAverage: dailyAverage.toLocaleString("en-US", { maximumFractionDigits: 1 }),
    dateRange: oldestMonth === newestMonth ? oldestMonth : `${oldestMonth} – ${newestMonth}`,
    historyDays: historyDays.toLocaleString("en-US"),
    topChannels,
    totalViews: stats.totalVideos.toLocaleString("en-US"),
    traits: buildTraits(advancedStats, dailyAverage),
    uniqueChannels: stats.uniqueChannels.toLocaleString("en-US"),
    viewingRhythm: [
      { label: "PEAK HOUR", value: formatHour(advancedStats?.peakHour) },
      { label: "FAVORITE DAY", value: advancedStats?.favoriteDay || "—" },
      {
        label: "LONGEST STREAK",
        value: advancedStats ? `${advancedStats.longestStreak.toLocaleString("en-US")} days` : "—",
      },
    ],
    viewsCaption: buildViewsCaption(periodLabel),
  }
}

export function buildYoutubeShareCardModel(input: YoutubeShareCardInput): ShareCardModel {
  const card = buildYoutubeShareCardData(input)
  const hourly = Array(24).fill(0) as number[]
  if (input.hourlyViews) {
    for (const item of input.hourlyViews) {
      if (item.hour >= 0 && item.hour < 24) {
        hourly[item.hour] = Math.max(0, item.count)
      }
    }
  }

  let peakHourIndex = input.advancedStats?.peakHour ?? 0
  if (input.advancedStats?.peakHour === undefined && hourly.some((count) => count > 0)) {
    peakHourIndex = hourly.indexOf(Math.max(...hourly))
  }

  const topVideo = input.topVideos?.find((video) => video.title.trim() && video.count >= 2)
  const periodTag = input.periodLabel && /^\d{4}$/.test(input.periodLabel) ? input.periodLabel : "DNA"

  return {
    platform: "youtube",
    palette: YOUTUBE_PALETTE,
    defaultArtworkId: pickDefaultYoutubeArtwork(input.advancedStats),
    editionLabel: "YOUTUBE EDITION",
    periodBadge: buildPeriodBadge(input.periodLabel),
    dateRange: card.dateRange.toUpperCase(),
    eyebrow: "MY YOUTUBE DNA",
    heroValue: card.totalViews,
    heroCaption: card.viewsCaption,
    serial: `YT-${periodTag}-${String(input.stats.totalVideos).padStart(5, "0")}`,
    subStats: [
      { val: card.uniqueChannels, unit: "channels" },
      { val: card.dailyAverage, unit: "/ day" },
      { val: card.historyDays, unit: "days" },
    ],
    archetypeTitle: card.traits[0].label,
    archetypeDetail: card.traits[0].detail,
    traits: card.traits.slice(1).map((trait) => trait.label),
    dnaTitle: "24H VIEWING DNA",
    hourly,
    peakHourIndex,
    peakHourLabel: formatHour(input.advancedStats?.peakHour),
    topTitle: "Top channels",
    topEmptyLabel: "Channel names were not available in this export.",
    topItems: card.topChannels.map((channel) => ({
      name: channel.name,
      value: channel.count,
      metricLabel: `${channel.count.toLocaleString("en-US")} · ${channel.percentage}%`,
    })),
    collageVideoUrls: (input.topVideos ?? []).slice(0, 12).map((video) => video.id),
    repeatItem: topVideo
      ? {
          eyebrow: "MOST REPLAYED",
          countLabel: `${topVideo.count.toLocaleString("en-US")}× PLAYS`,
          title: topVideo.title.trim(),
          subtitle: topVideo.channel?.trim() || undefined,
        }
      : null,
    rhythm: [
      { label: "PEAK", value: formatHour(input.advancedStats?.peakHour) },
      { label: "TOP DAY", value: shortenWeekday(input.advancedStats?.favoriteDay) },
      {
        label: "STREAK",
        value: input.advancedStats ? `${input.advancedStats.longestStreak.toLocaleString("en-US")}d` : "—",
      },
    ],
    footerUrl: "playbackstats.com",
  }
}

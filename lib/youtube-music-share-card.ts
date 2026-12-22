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
import { buildYoutubeShareCardData } from "@/lib/youtube-share-card"

export const YOUTUBE_MUSIC_SHARE_CARD_FILENAME = "playback-stats-youtube-music-dna.png"

export interface YoutubeMusicShareCardInput {
  stats: YoutubeStats
  advancedStats: YoutubeAdvancedStats | null
  channelCounts: YoutubeChannelCount[]
  hourlyViews?: YoutubeHourlyView[]
  topVideos?: YoutubeTopVideo[]
  periodLabel?: string
}

const YOUTUBE_MUSIC_PALETTE: ShareCardPalette = {
  accent: "#ff2e4c",
  accentLight: "#fecdd3",
  accentMid: "#fb7185",
  accentSoft: "rgba(255, 46, 76, 0.16)",
  accentBorder: "rgba(253, 164, 175, 0.36)",
  bgBase: "#0b0609",
  logoRing: "#fb7185",
  avatarFirstText: "#ffffff",
  avatarTints: ["#ff2e4c", "#421826", "#331722", "#28151e", "#201319"],
  barShades: ["#fb7185", "#e11d48", "#be123c", "#9f1239", "#7f1d1d"],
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

function buildPlaysCaption(periodLabel?: string): string {
  if (!periodLabel || periodLabel === "All time") return "YouTube Music plays in my archive"
  if (periodLabel === "Latest 12 months") return "YouTube Music plays in the last 12 months"
  return `YouTube Music plays in ${periodLabel}`
}

function buildPeriodBadge(periodLabel?: string): string {
  if (!periodLabel || periodLabel === "All time") return "ALL TIME"
  if (periodLabel === "Latest 12 months") return "LAST 12M"
  return `${periodLabel} RECAP`
}

function buildMusicArchetype(
  advancedStats: YoutubeAdvancedStats | null,
  dailyAverage: number,
): { title: string; detail: string; traits: string[] } {
  let title = "Music Explorer"
  let detail = "A personal listening archive"

  if (advancedStats) {
    if (advancedStats.nightOwlScore > 40) {
      title = "Midnight Listener"
      detail = `${advancedStats.nightOwlScore}% after 10 PM`
    } else if (advancedStats.earlyBirdScore > 30) {
      title = "Morning Commuter"
      detail = `${advancedStats.earlyBirdScore}% between 5–9 AM`
    } else if (advancedStats.topChannelPercentage > 28) {
      title = "Replay Loyalist"
      detail = `${advancedStats.topChannelPercentage}% for one artist`
    } else {
      title = "All-Day Listener"
      detail = `Peak hour: ${formatHour(advancedStats.peakHour)}`
    }
  }

  const paceTrait = dailyAverage > 15 ? "Heavy Rotation" : dailyAverage > 5 ? "Daily Listener" : "Curated Sessions"
  const tasteTrait =
    advancedStats && advancedStats.channelDiversity > 0.6 ? "Genre Hopper" : "Repeat Loyalist"

  return { title, detail, traits: [paceTrait, tasteTrait] }
}

function pickDefaultMusicArtwork(advancedStats: YoutubeAdvancedStats | null): BuiltInArtworkId {
  if (!advancedStats) return "yt-night-owl"
  if (advancedStats.nightOwlScore > 40 || advancedStats.peakHour >= 21 || advancedStats.peakHour < 5) {
    return "yt-night-owl"
  }
  return "yt-cinema-prism"
}

export function buildYoutubeMusicShareCardModel(input: YoutubeMusicShareCardInput): ShareCardModel {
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

  const historyDays = Math.max(1, input.stats.daysDifference)
  const dailyAverage = input.stats.totalVideos / historyDays
  const archetype = buildMusicArchetype(input.advancedStats, dailyAverage)
  const topTrack = input.topVideos?.find((track) => track.title.trim() && track.count >= 2)
  const periodTag = input.periodLabel && /^\d{4}$/.test(input.periodLabel) ? input.periodLabel : "DNA"

  return {
    platform: "youtube-music",
    palette: YOUTUBE_MUSIC_PALETTE,
    defaultArtworkId: pickDefaultMusicArtwork(input.advancedStats),
    editionLabel: "YOUTUBE MUSIC EDITION",
    periodBadge: buildPeriodBadge(input.periodLabel),
    dateRange: card.dateRange.toUpperCase(),
    eyebrow: "MY YOUTUBE MUSIC DNA",
    heroValue: card.totalViews,
    heroCaption: buildPlaysCaption(input.periodLabel),
    serial: `YTM-${periodTag}-${String(input.stats.totalVideos).padStart(5, "0")}`,
    subStats: [
      { val: card.uniqueChannels, unit: "artists" },
      { val: card.dailyAverage, unit: "/ day" },
      { val: card.historyDays, unit: "days" },
    ],
    archetypeTitle: archetype.title,
    archetypeDetail: archetype.detail,
    traits: archetype.traits,
    dnaTitle: "24H LISTENING DNA",
    hourly,
    peakHourIndex,
    peakHourLabel: formatHour(input.advancedStats?.peakHour),
    topTitle: "Top artists",
    topEmptyLabel: "Artist names were not available in this export.",
    topItems: card.topChannels.map((artist) => ({
      name: artist.name,
      value: artist.count,
      metricLabel: `${artist.count.toLocaleString("en-US")} · ${artist.percentage}%`,
    })),
    collageVideoUrls: (input.topVideos ?? []).slice(0, 12).map((track) => track.id),
    repeatItem: topTrack
      ? {
          eyebrow: "MOST REPLAYED TRACK",
          countLabel: `${topTrack.count.toLocaleString("en-US")}× PLAYS`,
          title: topTrack.title.trim(),
          subtitle: topTrack.channel?.trim() || undefined,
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
    footerUrl: "playbackstats.com/youtube-music",
  }
}

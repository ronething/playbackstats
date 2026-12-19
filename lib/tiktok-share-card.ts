import {
  formatTikTokHourLabel,
  getTikTokWeekdayName,
  type TikTokDashboardData,
} from "./tiktok-analysis.ts"
import type {
  BuiltInArtworkId,
  ShareCardModel,
  ShareCardPalette,
  ShareCardRankedItem,
} from "./share-card-canvas.ts"

export const TIKTOK_SHARE_CARD_FILENAME = "playback-stats-tiktok-dna.png"

export interface TikTokShareCardInput {
  data: TikTokDashboardData
  periodLabel?: string
  hideTotals?: boolean
}

const TIKTOK_PALETTE: ShareCardPalette = {
  accent: "#FE2C55",
  accentLight: "#FFD0DA",
  accentMid: "#25F4EE",
  accentSoft: "rgba(254, 44, 85, 0.16)",
  accentBorder: "rgba(254, 44, 85, 0.36)",
  bgBase: "#0C0E14",
  logoRing: "#FE2C55",
  avatarFirstText: "#ffffff",
  avatarTints: ["#FE2C55", "#1F2333", "#1A1D2B", "#161823", "#12141E"],
  barShades: ["#FE2C55", "#E8264D", "#C81E42", "#9F1735", "#7B122A"],
}

function buildPeriodBadge(periodLabel?: string): string {
  if (!periodLabel || periodLabel === "All time") return "ALL TIME"
  if (periodLabel === "Latest 12 months") return "LAST 12M"
  return `${periodLabel} WRAPPED`
}

function pickDefaultTikTokArtwork(data: TikTokDashboardData): BuiltInArtworkId {
  if (data.nightOwlPct >= 25 || data.peakHour >= 21 || data.peakHour < 5) {
    return "yt-night-owl"
  }
  return "yt-cinema-prism"
}

export function buildTikTokShareCardModel(input: TikTokShareCardInput): ShareCardModel {
  const { data, periodLabel, hideTotals = false } = input
  const peakHourLabel = formatTikTokHourLabel(data.peakHour)
  const favDayShort = getTikTokWeekdayName(data.favoriteWeekdayIndex).slice(0, 3)

  const topItems: ShareCardRankedItem[] =
    data.searchThemes.length > 0
      ? data.searchThemes.slice(0, 5).map((t) => ({
          name: t.label,
          value: t.count,
          metricLabel: `${Math.round(t.pct)}%`,
        }))
      : data.swipeBuckets.slice(0, 5).map((b) => ({
          name: b.label,
          value: b.count,
          metricLabel: `${Math.round(b.pct)}%`,
        }))

  const serialNumber = `${String(data.totalWatches % 10000).padStart(4, "0")}-${String(data.activeDays).padStart(3, "0")}`
  const dateRange =
    data.oldestLocalDate === data.newestLocalDate
      ? data.oldestLocalDate
      : `${data.oldestLocalDate} – ${data.newestLocalDate}`

  const repeatItem = data.longestSession
    ? {
        eyebrow: "LONGEST BINGE SESSION",
        countLabel: `${data.longestSession.videos} vids`,
        title: `${data.longestSession.localDate} · ${data.longestSession.localStartLabel}–${data.longestSession.localEndLabel}`,
        subtitle: `Est. ~${Math.round(data.longestSession.estimatedMinutes)} min continuous scroll`,
      }
    : null

  return {
    platform: "tiktok",
    palette: TIKTOK_PALETTE,
    defaultArtworkId: pickDefaultTikTokArtwork(data),
    editionLabel: "TIKTOK DNA · 2026",
    periodBadge: buildPeriodBadge(periodLabel),
    dateRange,
    eyebrow: hideTotals ? "MEDIAN SWIPE PACE" : "TIKTOKS WATCHED",
    heroValue: hideTotals ? `${data.medianSwipeSec.toFixed(1)}s` : data.totalWatches.toLocaleString("en-US"),
    heroCaption: hideTotals
      ? `${Math.round(data.quickSkipPct)}% swiped in ≤5s · ${data.activeDays} active days`
      : `~${data.estimatedWatchHours.toFixed(1)} est. hours across ${data.activeDays} active days`,
    serial: `TT-${serialNumber}`,
    subStats: hideTotals
      ? [
          { val: peakHourLabel, unit: "Peak Hour" },
          { val: `${Math.round(data.nightOwlPct)}%`, unit: "Late-Night" },
          { val: `${data.longestStreakDays}d`, unit: "Top Streak" },
        ]
      : [
          { val: `~${data.estimatedWatchHours.toFixed(1)}h`, unit: "Est. Time" },
          { val: `${data.medianSwipeSec.toFixed(1)}s`, unit: "Med. Swipe" },
          { val: `${data.longestStreakDays}d`, unit: "Top Streak" },
        ],
    archetypeTitle: data.archetype.title,
    archetypeDetail: data.archetype.tagline,
    traits: data.archetype.traits,
    dnaTitle: "24-HOUR SCROLL CLOCK",
    hourly: data.hourlyCounts,
    peakHourIndex: data.peakHour,
    peakHourLabel,
    topTitle: data.searchThemes.length > 0 ? "SEARCH DNA CLUSTERS" : "SWIPE PACE PROFILE",
    topEmptyLabel: "Behavior profile built from local watch timestamps",
    topItems,
    repeatItem,
    rhythm: [
      { label: "Peak hour", value: peakHourLabel },
      { label: "Top weekday", value: favDayShort },
      { label: "Night owl", value: `${Math.round(data.nightOwlPct)}%` },
      { label: "Mode", value: data.engagementMode === "social" ? `${data.totalComments} cmts` : "Ghost Mode" },
    ],
    footerUrl: "playbackstats.com/tiktok",
  }
}

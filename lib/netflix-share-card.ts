import {
  formatNetflixCurrency,
  formatNetflixHourLabel,
  getNetflixWeekdayName,
  type NetflixAnalysis,
} from "./netflix-analysis.ts"
import type { NetflixGenreSummary } from "./netflix-genres.ts"
import type {
  BuiltInArtworkId,
  ShareCardModel,
  ShareCardPalette,
  ShareCardRankedItem,
} from "./share-card-canvas.ts"

export const NETFLIX_SHARE_CARD_FILENAME = "playback-stats-netflix-dna.png"

export interface NetflixShareCardInput {
  analysis: NetflixAnalysis
  showCostPerHour?: boolean
  genres?: NetflixGenreSummary
}

const NETFLIX_PALETTE: ShareCardPalette = {
  accent: "#E50914",
  accentLight: "#FCA5A5",
  accentMid: "#F87171",
  accentSoft: "rgba(229, 9, 20, 0.16)",
  accentBorder: "rgba(229, 9, 20, 0.40)",
  bgBase: "#0C0809",
  logoRing: "#E50914",
  avatarFirstText: "#ffffff",
  avatarTints: ["#E50914", "#281214", "#1F1012", "#180E10", "#120B0C"],
  barShades: ["#E50914", "#DC2626", "#B91C1C", "#991B1B", "#7F1D1D"],
}

function buildPeriodBadge(rangeLabel: string): string {
  if (!rangeLabel || rangeLabel === "All time") return "ALL TIME"
  if (rangeLabel === "Latest 12 months") return "LAST 12M"
  return `${rangeLabel} WRAPPED`
}

function pickDefaultNetflixArtwork(analysis: NetflixAnalysis): BuiltInArtworkId {
  return analysis.hasTimeOfDay && analysis.nightOwlPct >= 22 ? "yt-night-owl" : "yt-cinema-prism"
}

export function buildNetflixShareCardModel(input: NetflixShareCardInput): ShareCardModel {
  const { analysis, showCostPerHour = true, genres } = input
  const isDeep = analysis.hasExactDuration
  const peakHourLabel = analysis.hasTimeOfDay ? formatNetflixHourLabel(analysis.peakHour) : "—"
  const favDayShort = getNetflixWeekdayName(analysis.peakWeekdayIndex).slice(0, 3)

  const topItems: ShareCardRankedItem[] = analysis.topShows.slice(0, 5).map((show) => ({
    name: show.title,
    value: isDeep ? show.hours : show.plays,
    metricLabel: isDeep ? `${show.hours.toFixed(1)} hr` : `${show.plays} ${show.isSeries ? "ep" : "play"}`,
  }))

  const serialNumber = `${String(analysis.totalPlays % 10000).padStart(4, "0")}-${String(analysis.activeDays).padStart(3, "0")}`
  const dateRange =
    analysis.earliestDate && analysis.latestDate
      ? analysis.earliestDate === analysis.latestDate
        ? analysis.earliestDate
        : `${analysis.earliestDate} – ${analysis.latestDate}`
      : analysis.rangeLabel

  const topShow = analysis.topShows[0]
  const topRepeat = analysis.topRepeats[0]
  const repeatItem = topRepeat
    ? {
        eyebrow: "MOST REWATCHED TITLE",
        countLabel: `${topRepeat.plays}× watched`,
        title: topRepeat.title,
        subtitle: isDeep
          ? `${topRepeat.hours.toFixed(1)} hr total · ${topRepeat.firstDate.slice(0, 7)} – ${topRepeat.lastDate.slice(0, 7)}`
          : `Comfort rewatch · ${topRepeat.firstDate.slice(0, 7)} – ${topRepeat.lastDate.slice(0, 7)}`,
      }
    : topShow
      ? {
          eyebrow: "TOP BINGE OBSESSION",
          countLabel: isDeep ? `${topShow.hours.toFixed(1)} hr` : `${topShow.plays} plays`,
          title: topShow.title,
          subtitle: topShow.isSeries
            ? `${topShow.uniqueEpisodes} episodes · max ${topShow.maxEpisodesInOneDay} in one day`
            : `Watched on ${topShow.lastDate}`,
        }
      : null

  const roi = showCostPerHour && isDeep ? analysis.subscriptionRoi : null
  const subStats = isDeep
    ? [
        { val: `${analysis.seriesSharePct}%`, unit: "Series" },
        { val: `${analysis.dnfRadar.totalCount}`, unit: "Abandoned" },
        roi && roi.costPerHour > 0
          ? { val: `${formatNetflixCurrency(roi.costPerHour, roi.currency)}/h`, unit: "Cost / Hour" }
          : { val: `${analysis.longestStreak.days}d`, unit: "Top Streak" },
      ]
    : [
        { val: `${analysis.uniqueShows}`, unit: "Titles" },
        { val: `${analysis.seriesSharePct}%`, unit: "Series" },
        { val: `${analysis.longestStreak.days}d`, unit: "Top Streak" },
      ]

  // In Quick CSV mode, there is no hourly timestamp — represent weekday cadence honestly in 7 bars stretched cleanly
  const quickWeekday24 = Array.from({ length: 24 }, (_, idx) => {
    const dayIdx = Math.min(6, Math.floor((idx * 7) / 24))
    return analysis.weekdayValues[dayIdx] ?? 0
  })

  const topGenre = genres?.topGenre ?? null
  const enrichedTraits = topGenre
    ? [topGenre.label, ...analysis.archetype.traits.filter((t) => t.toLowerCase() !== topGenre.label.toLowerCase())].slice(0, 3)
    : analysis.archetype.traits

  return {
    platform: "netflix",
    palette: NETFLIX_PALETTE,
    defaultArtworkId: pickDefaultNetflixArtwork(analysis),
    editionLabel: isDeep ? "NETFLIX DNA · GDPR DEEP" : "NETFLIX DNA · QUICK CSV",
    periodBadge: buildPeriodBadge(analysis.rangeLabel),
    dateRange,
    eyebrow: isDeep ? "EXACT NETFLIX WATCH TIME" : "VERIFIED TITLES WATCHED",
    heroValue: isDeep
      ? `${analysis.totalHours.toLocaleString("en-US", { minimumFractionDigits: 1, maximumFractionDigits: 1 })} hr`
      : `${analysis.totalPlays.toLocaleString("en-US")}`,
    heroCaption: isDeep
      ? `${analysis.totalPlays.toLocaleString("en-US")} plays · ${analysis.uniqueShows.toLocaleString("en-US")} shows & films${analysis.trailerTax.count > 0 ? ` · ${analysis.trailerTax.count} trailers stripped` : ""}`
      : `${analysis.uniqueShows.toLocaleString("en-US")} unique shows & films · ${analysis.activeDays.toLocaleString("en-US")} active days`,
    serial: `NF-${serialNumber}`,
    subStats,
    archetypeTitle: analysis.archetype.title,
    archetypeDetail: analysis.archetype.tagline,
    traits: enrichedTraits,
    dnaTitle: analysis.hasTimeOfDay ? "24-HOUR VIEWING CLOCK" : "WEEKDAY WATCHING RHYTHM",
    hourly: analysis.hasTimeOfDay ? analysis.hourlyValues : quickWeekday24,
    peakHourIndex: analysis.hasTimeOfDay ? analysis.peakHour : Math.round((analysis.peakWeekdayIndex / 6) * 23),
    peakHourLabel: analysis.hasTimeOfDay ? peakHourLabel : favDayShort,
    topTitle: isDeep ? "TOP SHOWS & FILMS BY HOURS" : "TOP BINGED SHOWS & FILMS",
    topEmptyLabel: "Grouped locally across series episodes & films",
    topItems,
    repeatItem,
    rhythm: isDeep
      ? [
          { label: "Peak hour", value: peakHourLabel },
          { label: "Top weekday", value: favDayShort },
          { label: "Top screen", value: analysis.devices[0]?.label ?? "Smart TV" },
          topGenre
            ? { label: "Top genre", value: topGenre.label }
            : { label: "Trailers cut", value: `${analysis.trailerTax.count}` },
        ]
      : [
          { label: "Top weekday", value: favDayShort },
          { label: "Weekend share", value: `${analysis.weekendPct}%` },
          topGenre
            ? { label: "Top genre", value: topGenre.label }
            : { label: "Binge days", value: `${analysis.bingeStats.sessionCount}` },
          { label: "Longest streak", value: `${analysis.longestStreak.days}d` },
        ],
    footerUrl: "playbackstats.com/netflix",
  }
}

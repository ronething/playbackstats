import type { SpotifyAnalysis } from "@/lib/spotify-analysis"
import { collectDistinctSpotifyArtworkUris } from "./spotify-artwork.ts"
import type {
  BuiltInArtworkId,
  ShareCardModel,
  ShareCardPalette,
} from "@/lib/share-card-canvas"

export const SPOTIFY_SHARE_CARD_FILENAME = "playback-stats-spotify-dna.png"
export const SPOTIFY_SHARE_CARD_WIDTH = 1080
export const SPOTIFY_SHARE_CARD_HEIGHT = 1350

export interface SpotifyShareCardInput {
  analysis: SpotifyAnalysis
}

export interface SpotifyShareCardTrait {
  label: string
  detail: string
}

export interface SpotifyShareCardArtist {
  hours: number
  name: string
  percentage: number
}

export interface SpotifyShareCardRhythm {
  label: string
  value: string
}

export interface SpotifyShareCardData {
  activeDays: string
  dateRange: string
  hoursCaption: string
  topArtists: SpotifyShareCardArtist[]
  totalHours: string
  traits: SpotifyShareCardTrait[]
  uniqueArtists: string
  uniqueTracks: string
  listeningRhythm: SpotifyShareCardRhythm[]
}

const SPOTIFY_PALETTE: ShareCardPalette = {
  accent: "#1DB954",
  accentLight: "#86efac",
  accentMid: "#4ade80",
  accentSoft: "rgba(29, 185, 84, 0.17)",
  accentBorder: "rgba(134, 239, 172, 0.34)",
  bgBase: "#060b08",
  logoRing: "#4ade80",
  avatarFirstText: "#05190d",
  avatarTints: ["#1DB954", "#183324", "#152b1f", "#13241a", "#101e16"],
  barShades: ["#4ade80", "#1fa351", "#1a7d41", "#155f33", "#114928"],
}

function formatMonthYear(value: number): string {
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    year: "numeric",
  }).format(new Date(value))
}

function formatHour(hour: number | undefined): string {
  if (hour === undefined || !Number.isFinite(hour)) return "—"
  const normalizedHour = Math.max(0, Math.min(23, Math.round(hour)))
  return new Intl.DateTimeFormat("en-US", {
    hour: "numeric",
    hour12: true,
  }).format(new Date(2026, 0, 1, normalizedHour))
}

function findPeakHour(analysis: SpotifyAnalysis): number | undefined {
  const peak = analysis.hourly.reduce<SpotifyAnalysis["hourly"][number] | undefined>(
    (current, item) => (!current || item.minutes > current.minutes ? item : current),
    undefined,
  )
  return peak && peak.minutes > 0 ? peak.hour : undefined
}

function findFavoriteDay(analysis: SpotifyAnalysis): string {
  const favorite = analysis.weekdays.reduce<SpotifyAnalysis["weekdays"][number] | undefined>(
    (current, item) => (!current || item.minutes > current.minutes ? item : current),
    undefined,
  )
  return favorite && favorite.minutes > 0 ? favorite.day : "—"
}

function buildHoursCaption(rangeLabel?: string): string {
  if (!rangeLabel || rangeLabel === "All time") return "listening hours in my history"
  if (rangeLabel === "Latest 12 months") return "listening hours in the last 12 months"
  return `listening hours in ${rangeLabel}`
}

function buildPeriodBadge(rangeLabel?: string): string {
  if (!rangeLabel || rangeLabel === "All time") return "ALL TIME"
  if (rangeLabel === "Latest 12 months") return "LAST 12M"
  return `${rangeLabel} RECAP`
}

function pickDefaultSpotifyArtwork(peakHour: number | undefined): BuiltInArtworkId {
  if (peakHour !== undefined && (peakHour >= 22 || peakHour < 5)) {
    return "sp-midnight-audio"
  }
  return "sp-evening-vinyl"
}

function buildTraits(analysis: SpotifyAnalysis, peakHour: number | undefined): SpotifyShareCardTrait[] {
  let timeTrait: SpotifyShareCardTrait
  if (peakHour === undefined) {
    timeTrait = { label: "History Explorer", detail: "A personal listening archive" }
  } else if (peakHour < 5) {
    timeTrait = { label: "Night Owl", detail: `Peak listening around ${formatHour(peakHour)}` }
  } else if (peakHour < 12) {
    timeTrait = { label: "Morning Listener", detail: `Peak listening around ${formatHour(peakHour)}` }
  } else if (peakHour < 18) {
    timeTrait = { label: "Afternoon Listener", detail: `Peak listening around ${formatHour(peakHour)}` }
  } else {
    timeTrait = { label: "Evening Listener", detail: `Peak listening around ${formatHour(peakHour)}` }
  }

  const dailyMinutes = analysis.summary.averageMinutesPerActiveDay
  const intensityTrait = dailyMinutes >= 180
    ? { label: "All-Day Listener", detail: `${dailyMinutes.toLocaleString("en-US", { maximumFractionDigits: 1 })} min per active day` }
    : dailyMinutes >= 60
      ? { label: "Daily Soundtrack", detail: `${dailyMinutes.toLocaleString("en-US", { maximumFractionDigits: 1 })} min per active day` }
      : { label: "Casual Listener", detail: `${dailyMinutes.toLocaleString("en-US", { maximumFractionDigits: 1 })} min per active day` }

  let discoveryTrait: SpotifyShareCardTrait
  if (analysis.summary.totalPlays === 0) {
    discoveryTrait = { label: "Personal Archive", detail: "Built from local history" }
  } else {
    const variety = Math.min(1, analysis.summary.qualifiedUniqueTracks / analysis.summary.totalPlays)
    const varietyDetail = `${Math.round(variety * 100)}% track-to-play variety`
    discoveryTrait = variety >= 0.55
      ? { label: "Music Explorer", detail: varietyDetail }
      : variety <= 0.25
        ? { label: "Repeat Loyalist", detail: varietyDetail }
        : { label: "Balanced Listener", detail: varietyDetail }
  }

  return [timeTrait, intensityTrait, discoveryTrait]
}

export function buildSpotifyShareCardData({
  analysis,
}: SpotifyShareCardInput): SpotifyShareCardData {
  const { summary } = analysis
  const oldestMonth = formatMonthYear(summary.firstPlayedAt)
  const newestMonth = formatMonthYear(summary.lastPlayedAt)
  const peakHour = findPeakHour(analysis)
  const topArtists = analysis.topArtists
    .filter((artist) => artist.name.trim() && artist.hours > 0)
    .slice(0, 5)
    .map((artist) => ({
      hours: artist.hours,
      name: artist.name.trim(),
      percentage: Math.max(1, Math.round(artist.share)),
    }))

  return {
    activeDays: summary.activeDays.toLocaleString("en-US"),
    dateRange: oldestMonth === newestMonth ? oldestMonth : `${oldestMonth} – ${newestMonth}`,
    hoursCaption: buildHoursCaption(analysis.range.label),
    topArtists,
    totalHours: summary.totalHours.toLocaleString("en-US", { maximumFractionDigits: 1 }),
    traits: buildTraits(analysis, peakHour),
    uniqueArtists: summary.uniqueArtists.toLocaleString("en-US"),
    uniqueTracks: summary.uniqueTracks.toLocaleString("en-US"),
    listeningRhythm: [
      { label: "PEAK HOUR", value: formatHour(peakHour) },
      { label: "FAVORITE DAY", value: findFavoriteDay(analysis) },
      {
        label: "LONGEST STREAK",
        value: summary.longestStreak > 0
          ? `${summary.longestStreak.toLocaleString("en-US")} ${summary.longestStreak === 1 ? "day" : "days"}`
          : "—",
      },
    ],
  }
}

export function buildSpotifyShareCardModel({
  analysis,
}: SpotifyShareCardInput): ShareCardModel {
  const card = buildSpotifyShareCardData({ analysis })
  const peakHour = findPeakHour(analysis)
  const hourly = Array(24).fill(0) as number[]
  for (const item of analysis.hourly) {
    if (item.hour >= 0 && item.hour < 24) {
      hourly[item.hour] = Math.max(0, item.minutes)
    }
  }

  const favoriteDay = findFavoriteDay(analysis)
  const topTrack = analysis.topTracks.find((track) => track.name.trim() && track.plays >= 2)
  const periodTag = /^\d{4}$/.test(analysis.range.label) ? analysis.range.label : "DNA"

  return {
    platform: "spotify",
    palette: SPOTIFY_PALETTE,
    defaultArtworkId: pickDefaultSpotifyArtwork(peakHour),
    editionLabel: "SPOTIFY EDITION",
    periodBadge: buildPeriodBadge(analysis.range.label),
    dateRange: card.dateRange.toUpperCase(),
    eyebrow: "MY SPOTIFY DNA",
    heroValue: card.totalHours,
    heroCaption: card.hoursCaption,
    serial: `SP-${periodTag}-${String(Math.round(analysis.summary.totalHours)).padStart(5, "0")}`,
    subStats: [
      { val: card.uniqueArtists, unit: "artists" },
      { val: card.uniqueTracks, unit: "tracks" },
      { val: card.activeDays, unit: "active days" },
    ],
    archetypeTitle: card.traits[0].label,
    archetypeDetail: card.traits[0].detail,
    traits: card.traits.slice(1).map((trait) => trait.label),
    dnaTitle: "24H LISTENING DNA",
    hourly,
    peakHourIndex: peakHour ?? 0,
    peakHourLabel: formatHour(peakHour),
    topTitle: "Top artists",
    topEmptyLabel: "Artist names were not available in this export.",
    topItems: card.topArtists.map((artist) => ({
      name: artist.name,
      value: artist.hours,
      metricLabel: `${artist.hours.toLocaleString("en-US", { maximumFractionDigits: 1 })}h · ${artist.percentage}%`,
    })),
    collageVideoUrls: collectDistinctSpotifyArtworkUris(analysis.topTracks, analysis.topAlbums, 12),
    repeatItem: topTrack
      ? {
          eyebrow: "TOP TRACK ON REPEAT",
          countLabel: `${topTrack.plays.toLocaleString("en-US")} PLAYS`,
          title: topTrack.name.trim(),
          subtitle: topTrack.artist.trim() || undefined,
        }
      : null,
    rhythm: [
      { label: "PEAK", value: formatHour(peakHour) },
      { label: "TOP DAY", value: favoriteDay === "—" ? "—" : favoriteDay.slice(0, 3) },
      {
        label: "STREAK",
        value: analysis.summary.longestStreak > 0
          ? `${analysis.summary.longestStreak.toLocaleString("en-US")}d`
          : "—",
      },
    ],
    footerUrl: "playbackstats.com/spotify",
  }
}

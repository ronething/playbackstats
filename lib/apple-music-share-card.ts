import {
  formatAppleMusicHourLabel,
  formatCurrencyAmount,
  getAppleMusicWeekdayName,
  type AppleMusicAnalysis,
} from "./apple-music-analysis.ts"
import type {
  BuiltInArtworkId,
  ShareCardModel,
  ShareCardPalette,
  ShareCardRankedItem,
} from "./share-card-canvas.ts"

export const APPLE_MUSIC_SHARE_CARD_FILENAME = "playback-stats-apple-music-dna.png"

export interface AppleMusicShareCardInput {
  analysis: AppleMusicAnalysis
  artworkUrlsByTrackId?: Record<string, string>
  showCostPerHour?: boolean
}

const APPLE_MUSIC_PALETTE: ShareCardPalette = {
  accent: "#FA233B",
  accentLight: "#FDA4AF",
  accentMid: "#FB5C74",
  accentSoft: "rgba(250, 35, 59, 0.16)",
  accentBorder: "rgba(250, 35, 59, 0.38)",
  bgBase: "#0F090C",
  logoRing: "#FA233B",
  avatarFirstText: "#ffffff",
  avatarTints: ["#FA233B", "#26131A", "#1E1217", "#181014", "#120D10"],
  barShades: ["#FA233B", "#E11D37", "#BE123C", "#9F1239", "#881337"],
}

function buildPeriodBadge(rangeLabel: string): string {
  if (!rangeLabel || rangeLabel === "All time") return "ALL TIME"
  if (rangeLabel === "Latest 12 months") return "LAST 12M"
  return `${rangeLabel} REPLAY+`
}

function pickDefaultAppleArtwork(analysis: AppleMusicAnalysis): BuiltInArtworkId {
  return analysis.nightOwlPct >= 22 ? "sp-midnight-audio" : "sp-evening-vinyl"
}

export function buildAppleMusicShareCardModel(input: AppleMusicShareCardInput): ShareCardModel {
  const { analysis, artworkUrlsByTrackId = {}, showCostPerHour = true } = input
  const peakHourLabel = formatAppleMusicHourLabel(analysis.peakHour)
  const favDayShort = getAppleMusicWeekdayName(analysis.peakWeekdayIndex).slice(0, 3)

  const topItems: ShareCardRankedItem[] = analysis.topArtists.slice(0, 5).map((artist) => ({
    name: artist.name,
    value: artist.hours,
    metricLabel: `${artist.hours.toFixed(1)} hr`,
  }))

  // Collect up to 8 distinct verified Apple Music album cover URLs for the 4x5 album collage backdrop
  const collageUrls: string[] = []
  const seenUrls = new Set<string>()
  const pushTid = (tid?: string) => {
    if (!tid) return
    const url = artworkUrlsByTrackId[tid]
    if (url && !seenUrls.has(url)) {
      seenUrls.add(url)
      collageUrls.push(url)
    }
  }
  for (const alb of analysis.topAlbums) {
    pushTid(alb.trackId)
    if (collageUrls.length >= 8) break
  }
  for (const tr of analysis.topTracks) {
    pushTid(tr.trackId)
    if (collageUrls.length >= 8) break
  }

  const serialNumber = `${String(analysis.qualifiedPlays % 10000).padStart(4, "0")}-${String(analysis.activeDays).padStart(3, "0")}`
  const dateRange =
    analysis.earliestDate && analysis.latestDate
      ? analysis.earliestDate === analysis.latestDate
        ? analysis.earliestDate
        : `${analysis.earliestDate} – ${analysis.latestDate}`
      : analysis.rangeLabel

  const topTrack = analysis.topTracks[0]
  const repeatItem = topTrack
    ? {
        eyebrow: "TOP TRACK OBSESSION",
        countLabel: `${topTrack.plays.toLocaleString("en-US")} plays`,
        title: topTrack.songName,
        subtitle: `${topTrack.artistName} · ${topTrack.hours.toFixed(1)} hr · ${topTrack.completionPct}% finished`,
      }
    : null

  const roi = showCostPerHour ? analysis.subscriptionRoi : null
  const thirdSubStat =
    roi && roi.avgCostPerHour > 0
      ? { val: `${formatCurrencyAmount(roi.avgCostPerHour, roi.currency)}/h`, unit: "Cost / Hour" }
      : { val: `${analysis.longestStreak.days}d`, unit: "Top Streak" }

  return {
    platform: "apple-music",
    palette: APPLE_MUSIC_PALETTE,
    defaultArtworkId: pickDefaultAppleArtwork(analysis),
    editionLabel: "APPLE MUSIC DNA · 2026",
    periodBadge: buildPeriodBadge(analysis.rangeLabel),
    dateRange,
    eyebrow: "EXACT LISTENING TIME",
    heroValue: `${analysis.totalHours.toLocaleString("en-US", { minimumFractionDigits: 1, maximumFractionDigits: 1 })} hr`,
    heroCaption: `${analysis.qualifiedPlays.toLocaleString("en-US")} qualified plays · ${analysis.uniqueArtists.toLocaleString("en-US")} artists`,
    serial: `AM-${serialNumber}`,
    subStats: [
      { val: `${analysis.endReasons.naturalEnd.pct}%`, unit: "Completed" },
      { val: `${analysis.endReasons.skippedForward.pct}%`, unit: "Skipped" },
      thirdSubStat,
    ],
    archetypeTitle: analysis.archetype.title,
    archetypeDetail: analysis.archetype.tagline,
    traits: analysis.archetype.traits,
    dnaTitle: "24-HOUR LISTENING CLOCK",
    hourly: analysis.hourlyHours,
    peakHourIndex: analysis.peakHour,
    peakHourLabel,
    topTitle: "TOP ARTISTS BY HOURS",
    topEmptyLabel: "Artist rankings recovered via local 7-tier join",
    topItems,
    collageVideoUrls: collageUrls,
    repeatItem,
    rhythm: [
      { label: "Peak hour", value: peakHourLabel },
      { label: "Top weekday", value: favDayShort },
      { label: "Top device", value: analysis.devices[0]?.label ?? "iPhone" },
      { label: "Siri share", value: `${Math.round(analysis.habits.siriPct)}%` },
    ],
    footerUrl: "playbackstats.com/apple-music",
  }
}

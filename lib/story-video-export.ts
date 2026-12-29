import {
  formatAppleMusicHourLabel,
  getAppleMusicWeekdayName,
  type AppleMusicAnalysis,
} from "@/lib/apple-music-analysis"
import { loadAppleMusicArtworkBitmap } from "@/lib/apple-music-artwork"
import {
  formatNetflixHourLabel,
  getNetflixWeekdayName,
  type NetflixAnalysis,
} from "@/lib/netflix-analysis"
import type { SpotifyAnalysis } from "@/lib/spotify-analysis"
import { collectDistinctSpotifyArtworkUris, loadSpotifyArtworkBitmap } from "@/lib/spotify-artwork"
import type {
  YoutubeAdvancedStats,
  YoutubeChannelCount,
  YoutubeHourlyView,
  YoutubeStats,
  YoutubeTopVideo,
} from "@/lib/youtube-analysis"
import { extractYoutubeVideoId } from "@/lib/youtube-thumbnails"

export type StoryVideoTemplate = "editorial" | "receipt" | "neon"

export interface StoryVideoTemplateOption {
  id: StoryVideoTemplate
  label: string
  shortLabel: string
  description: string
  swatch: string
}

export const STORY_VIDEO_TEMPLATES: ReadonlyArray<StoryVideoTemplateOption> = [
  {
    id: "editorial",
    label: "Editorial Dark",
    shortLabel: "Editorial",
    description: "Cinematic dark glow with thumbnail filmstrip",
    swatch: "from-red-500 to-zinc-900",
  },
  {
    id: "receipt",
    label: "Thermal Receipt",
    shortLabel: "Receipt Roll",
    description: "Line-by-line register roll with AI ink stamp",
    swatch: "from-stone-200 to-amber-200",
  },
  {
    id: "neon",
    label: "Neon Kinetic",
    shortLabel: "Neon Kinetic",
    description: "High-contrast kinetic cuts built for trending BGM",
    swatch: "from-fuchsia-500 to-cyan-400",
  },
]

export interface StoryVideoInput {
  periodLabel: string
  dateRangeLabel?: string
  stats: YoutubeStats
  advancedStats: YoutubeAdvancedStats | null
  channelCounts: YoutubeChannelCount[]
  topVideos: YoutubeTopVideo[]
  hourlyViews: YoutubeHourlyView[]
  roastVerdict?: string
  template?: StoryVideoTemplate
  includeThumbnails?: boolean
  hideWatermark?: boolean
}

export interface SpotifyStoryVideoInput {
  analysis: SpotifyAnalysis
  roastVerdict?: string
  template?: StoryVideoTemplate
  includeThumbnails?: boolean
  hideWatermark?: boolean
}

export interface AppleMusicStoryVideoInput {
  analysis: AppleMusicAnalysis
  artworkUrlsByTrackId?: Record<string, string>
  roastVerdict?: string
  template?: StoryVideoTemplate
  includeThumbnails?: boolean
  hideWatermark?: boolean
}

export interface NetflixStoryVideoInput {
  analysis: NetflixAnalysis
  roastVerdict?: string
  template?: StoryVideoTemplate
  includeThumbnails?: boolean
  hideWatermark?: boolean
}

interface StoryVideoDeck {
  platform: "youtube" | "spotify" | "apple-music" | "netflix"
  periodLabel: string
  dateRangeLabel: string
  accentHex: string
  accentSoftHex: string
  heroCount: number
  heroUnit: string
  heroSubline: string
  heroMetaLeft: [string, string]
  heroMetaRight: [string, string]
  topCreatorHeading: string
  topCreatorName: string
  topCreatorMetric: string
  runnerUps: Array<{ name: string; metric: string; ratio: number }>
  topItemHeading: string
  topItemCountLabel: string
  topItemName: string
  topItemCreator: string
  topItemThumbnailUrl?: string
  collageVideoUrls: string[]
  peakHour: number
  peakHourLabel: string
  clockSubline: string
  hourlyBars: Array<{ hour: number; value: number }>
  streakValueLabel: string
  streakSubline: string
  busiestHeading: string
  busiestValue: string
  busiestSubline: string
  summaryHeading: string
  summaryRows: Array<[string, string]>
  roastVerdict?: string
  hideWatermark: boolean
}

const WIDTH = 1080
const HEIGHT = 1920
const FPS = 30
const SLIDE_SECONDS = 2.0
const TOTAL_SLIDES = 6
const FONT_SANS = 'ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif'
const FONT_MONO = 'ui-monospace, "SFMono-Regular", Consolas, monospace'

function easeOutCubic(t: number): number {
  const clamped = Math.max(0, Math.min(1, t))
  return 1 - (1 - clamped) ** 3
}

function easeOutBack(t: number): number {
  const clamped = Math.max(0, Math.min(1, t))
  const c1 = 1.35
  const c3 = c1 + 1
  return 1 + c3 * (clamped - 1) ** 3 + c1 * (clamped - 1) ** 2
}

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  const radius = Math.min(r, w / 2, h / 2)
  ctx.beginPath()
  ctx.moveTo(x + radius, y)
  ctx.arcTo(x + w, y, x + w, y + h, radius)
  ctx.arcTo(x + w, y + h, x, y + h, radius)
  ctx.arcTo(x, y + h, x, y, radius)
  ctx.arcTo(x, y, x + w, y, radius)
  ctx.closePath()
}

function wrapLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number,
): string[] {
  const words = text.split(/\s+/).filter(Boolean)
  const lines: string[] = []
  let current = ""

  for (let i = 0; i < words.length; i += 1) {
    const word = words[i]
    const candidate = current ? `${current} ${word}` : word
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate
    } else {
      if (lines.length === maxLines - 1) {
        const remaining = current ? `${current} ${word}` : word
        lines.push(truncateText(ctx, remaining, maxWidth))
        return lines
      }
      if (current) lines.push(current)
      current = word
    }
  }
  if (current && lines.length < maxLines) lines.push(current)
  return lines.length > 0 ? lines : [truncateText(ctx, text, maxWidth)]
}

function truncateText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string {
  if (ctx.measureText(text).width <= maxWidth) return text
  let out = text
  while (out.length > 1 && ctx.measureText(`${out}…`).width > maxWidth) {
    out = out.slice(0, -1)
  }
  return `${out}…`
}

function formatHour(hour: number | undefined): string {
  if (hour === undefined || !Number.isFinite(hour)) return "10:00 PM"
  const h = Math.max(0, Math.min(23, Math.round(hour)))
  const suffix = h >= 12 ? "PM" : "AM"
  const twelve = h % 12 || 12
  return `${twelve}:00 ${suffix}`
}

function loadSingleCorsImage(src: string, timeoutMs = 2400): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image()
    img.crossOrigin = "anonymous"
    img.referrerPolicy = "no-referrer"
    let settled = false
    const done = (result: HTMLImageElement | null) => {
      if (settled) return
      settled = true
      window.clearTimeout(timer)
      resolve(result)
    }
    const timer = window.setTimeout(() => done(null), timeoutMs)
    img.onload = () => {
      // YouTube returns a 120x90 gray stub when maxresdefault does not exist
      if (img.naturalWidth > 160 && img.naturalHeight > 90) {
        done(img)
      } else {
        done(null)
      }
    }
    img.onerror = () => done(null)
    img.src = src
  })
}

async function loadYoutubeThumbnailBitmap(videoUrl: string | undefined): Promise<HTMLImageElement | null> {
  const videoId = extractYoutubeVideoId(videoUrl)
  if (!videoId) return null
  // Prefer crisp 16:9 maxresdefault, fall back to clean 16:9 mqdefault (no black letterbox bars)
  const hi = await loadSingleCorsImage(`https://i.ytimg.com/vi/${videoId}/maxresdefault.jpg`, 1800)
  if (hi) return hi
  return loadSingleCorsImage(`https://i.ytimg.com/vi/${videoId}/mqdefault.jpg`, 2000)
}

async function preloadDeckThumbnails(deck: StoryVideoDeck): Promise<Map<string, HTMLImageElement>> {
  const map = new Map<string, HTMLImageElement>()
  const uniqueUrls = [...new Set([deck.topItemThumbnailUrl, ...deck.collageVideoUrls].filter(Boolean) as string[])].slice(
    0,
    6,
  )
  if (uniqueUrls.length === 0) return map

  const results = await Promise.all(
    uniqueUrls.map(async (url) => ({
      url,
      img:
        deck.platform === "spotify"
          ? await loadSpotifyArtworkBitmap(url, 4500)
          : deck.platform === "apple-music"
            ? await loadAppleMusicArtworkBitmap(url, 4500)
            : await loadYoutubeThumbnailBitmap(url),
    })),
  )
  for (const item of results) {
    if (item.img) map.set(item.url, item.img)
  }
  return map
}

function drawImageCover(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  x: number,
  y: number,
  w: number,
  h: number,
  radius: number,
  zoom = 1,
): void {
  ctx.save()
  roundRect(ctx, x, y, w, h, radius)
  ctx.clip()

  const imgRatio = img.naturalWidth / Math.max(1, img.naturalHeight)
  const boxRatio = w / Math.max(1, h)
  let drawW = w * zoom
  let drawH = h * zoom
  if (imgRatio > boxRatio) {
    drawH = h * zoom
    drawW = drawH * imgRatio
  } else {
    drawW = w * zoom
    drawH = drawW / imgRatio
  }
  const dx = x + (w - drawW) / 2
  const dy = y + (h - drawH) / 2
  ctx.drawImage(img, dx, dy, drawW, drawH)
  ctx.restore()
}

function buildYoutubeDeck(input: StoryVideoInput): StoryVideoDeck {
  const topCreator = input.channelCounts[0]
  const topVideo = input.topVideos[0]
  const total = Math.max(1, input.stats.totalVideos)
  const maxRunner = Math.max(1, input.channelCounts[0]?.count ?? 1)
  const includeThumbs = input.includeThumbnails !== false
  const peakHour = input.advancedStats?.peakHour ?? 22
  const nightScore = input.advancedStats?.nightOwlScore ?? 0

  return {
    platform: "youtube",
    periodLabel: input.periodLabel,
    dateRangeLabel: input.dateRangeLabel || input.periodLabel,
    accentHex: "#ef4444",
    accentSoftHex: "#fda4af",
    heroCount: input.stats.totalVideos,
    heroUnit: "YouTube videos watched",
    heroSubline: `Across ${input.stats.uniqueChannels.toLocaleString("en-US")} channels · ${input.dateRangeLabel || input.periodLabel}`,
    heroMetaLeft: ["ACTIVE DAYS", String(input.advancedStats?.activeDays ?? input.stats.daysDifference)],
    heroMetaRight: ["DAILY PACE", `${(total / Math.max(1, input.stats.daysDifference)).toFixed(1)} / day`],
    topCreatorHeading: "NO. 01 CREATOR",
    topCreatorName: topCreator?.name || "Your Top Channel",
    topCreatorMetric: topCreator
      ? `${topCreator.count.toLocaleString("en-US")} plays · ${((topCreator.count / total) * 100).toFixed(1)}%`
      : "Most watched channel",
    runnerUps: input.channelCounts.slice(1, 5).map((ch) => ({
      name: ch.name,
      metric: `${ch.count.toLocaleString("en-US")}×`,
      ratio: Math.max(0.12, ch.count / maxRunner),
    })),
    topItemHeading: "MOST REPLAYED VIDEO",
    topItemCountLabel: `${(topVideo?.count ?? 1).toLocaleString("en-US")}×`,
    topItemName: topVideo?.title || "Your #1 repeat comfort video",
    topItemCreator: topVideo?.channel || "YouTube",
    topItemThumbnailUrl: includeThumbs ? topVideo?.id : undefined,
    collageVideoUrls: includeThumbs ? input.topVideos.slice(0, 6).map((v) => v.id) : [],
    peakHour,
    peakHourLabel: formatHour(peakHour),
    clockSubline:
      nightScore >= 35
        ? `Certified Night Owl · ${nightScore}% after 10 PM`
        : `Peak viewing rhythm · Top day: ${input.advancedStats?.favoriteDay || "Weekend"}`,
    hourlyBars: Array.from({ length: 24 }, (_, h) => ({
      hour: h,
      value: input.hourlyViews.find((item) => item.hour === h)?.count ?? 0,
    })),
    streakValueLabel: `${input.advancedStats?.longestStreak ?? 0} DAYS`,
    streakSubline: "Longest unbroken watching streak",
    busiestHeading: "BUSIEST SINGLE DAY",
    busiestValue: `${input.advancedStats?.maxDailyViews ?? 0} videos`,
    busiestSubline: input.advancedStats?.maxDailyDate || input.periodLabel,
    summaryHeading: "YOUR YOUTUBE DNA",
    summaryRows: [
      ["TOTAL PLAYS", input.stats.totalVideos.toLocaleString("en-US")],
      ["#1 CREATOR", (topCreator?.name || "—").slice(0, 22)],
      ["LONGEST STREAK", `${input.advancedStats?.longestStreak ?? 0} days`],
      ["PEAK HOUR", formatHour(peakHour)],
    ],
    roastVerdict: input.roastVerdict,
    hideWatermark: Boolean(input.hideWatermark),
  }
}

function buildAppleMusicDeck(input: AppleMusicStoryVideoInput): StoryVideoDeck {
  const { analysis, artworkUrlsByTrackId = {} } = input
  const includeThumbs = input.includeThumbnails !== false
  const topArtist = analysis.topArtists[0]
  const topTrack = analysis.topTracks[0]
  const maxArtistHours = Math.max(1, ...analysis.topArtists.slice(0, 5).map((a) => a.hours))
  const collageUrls: string[] = []
  const seen = new Set<string>()
  const pushTid = (tid?: string) => {
    if (!tid) return
    const url = artworkUrlsByTrackId[tid]
    if (url && !seen.has(url)) {
      seen.add(url)
      collageUrls.push(url)
    }
  }
  if (includeThumbs) {
    for (const alb of analysis.topAlbums) {
      pushTid(alb.trackId)
      if (collageUrls.length >= 6) break
    }
    for (const tr of analysis.topTracks) {
      pushTid(tr.trackId)
      if (collageUrls.length >= 6) break
    }
  }

  return {
    platform: "apple-music",
    periodLabel: analysis.rangeLabel,
    dateRangeLabel:
      analysis.earliestDate && analysis.latestDate
        ? `${analysis.earliestDate} – ${analysis.latestDate}`
        : analysis.rangeLabel,
    accentHex: "#FA233B",
    accentSoftHex: "#FDA4AF",
    heroCount: Math.round(analysis.totalHours),
    heroUnit: "hours of Apple Music",
    heroSubline: `${analysis.qualifiedPlays.toLocaleString("en-US")} plays · ${analysis.uniqueArtists.toLocaleString("en-US")} artists`,
    heroMetaLeft: ["COMPLETION", `${analysis.endReasons.naturalEnd.pct}%`],
    heroMetaRight: ["ACTIVE DAYS", analysis.activeDays.toLocaleString("en-US")],
    topCreatorHeading: "NO. 01 ARTIST",
    topCreatorName: topArtist?.name || "Your Top Artist",
    topCreatorMetric: topArtist
      ? `${topArtist.hours.toFixed(1)} hrs · ${topArtist.plays.toLocaleString("en-US")} plays`
      : "Most played artist",
    runnerUps: analysis.topArtists.slice(1, 5).map((artist) => ({
      name: artist.name,
      metric: `${artist.hours.toFixed(1)}h`,
      ratio: Math.max(0.12, artist.hours / maxArtistHours),
    })),
    topItemHeading: "MOST PLAYED TRACK",
    topItemCountLabel: `${(topTrack?.plays ?? 1).toLocaleString("en-US")}×`,
    topItemName: topTrack?.songName || "Your #1 repeat track",
    topItemCreator: topTrack?.artistName || "Apple Music",
    topItemThumbnailUrl: includeThumbs && topTrack?.trackId ? artworkUrlsByTrackId[topTrack.trackId] : undefined,
    collageVideoUrls: collageUrls,
    peakHour: analysis.peakHour,
    peakHourLabel: formatAppleMusicHourLabel(analysis.peakHour),
    clockSubline: `Peak listening hour · Top day: ${getAppleMusicWeekdayName(analysis.peakWeekdayIndex)}`,
    hourlyBars: analysis.hourlyHours.map((value, hour) => ({ hour, value })),
    streakValueLabel: `${analysis.longestStreak.days} DAYS`,
    streakSubline: "Longest unbroken listening streak",
    busiestHeading: "BIGGEST LISTENING DAY",
    busiestValue: `${analysis.biggestDay.hours.toFixed(1)} hours`,
    busiestSubline: analysis.biggestDay.date || analysis.rangeLabel,
    summaryHeading: "YOUR APPLE MUSIC DNA",
    summaryRows: [
      ["TOTAL HOURS", `${analysis.totalHours.toLocaleString("en-US")} hrs`],
      ["#1 ARTIST", (topArtist?.name || "—").slice(0, 22)],
      ["COMPLETION", `${analysis.endReasons.naturalEnd.pct}%`],
      ["PEAK HOUR", formatAppleMusicHourLabel(analysis.peakHour)],
    ],
    roastVerdict: input.roastVerdict,
    hideWatermark: Boolean(input.hideWatermark),
  }
}

function buildNetflixDeck(input: NetflixStoryVideoInput): StoryVideoDeck {
  const { analysis } = input
  const isDeep = analysis.hasExactDuration
  const topShow = analysis.topShows[0]
  const topRepeat = analysis.topRepeats[0]
  const maxShowMetric = Math.max(1, ...analysis.topShows.slice(0, 5).map((s) => (isDeep ? s.hours : s.plays)))

  const quickWeekday24 = Array.from({ length: 24 }, (_, idx) => {
    const dayIdx = Math.min(6, Math.floor((idx * 7) / 24))
    return analysis.weekdayValues[dayIdx] ?? 0
  })

  return {
    platform: "netflix",
    periodLabel: analysis.rangeLabel,
    dateRangeLabel:
      analysis.earliestDate && analysis.latestDate
        ? `${analysis.earliestDate} – ${analysis.latestDate}`
        : analysis.rangeLabel,
    accentHex: "#E50914",
    accentSoftHex: "#FCA5A5",
    heroCount: isDeep ? Math.round(analysis.totalHours) : analysis.totalPlays,
    heroUnit: isDeep ? "hours of Netflix" : "Netflix titles watched",
    heroSubline: isDeep
      ? `${analysis.totalPlays.toLocaleString("en-US")} plays · ${analysis.uniqueShows.toLocaleString("en-US")} shows & films`
      : `${analysis.uniqueShows.toLocaleString("en-US")} shows & films · ${analysis.activeDays} active days`,
    heroMetaLeft: isDeep
      ? ["ABANDONED", `${analysis.dnfRadar.totalCount}`]
      : ["SERIES", `${analysis.seriesSharePct}%`],
    heroMetaRight: ["ACTIVE DAYS", analysis.activeDays.toLocaleString("en-US")],
    topCreatorHeading: "NO. 01 OBSESSION",
    topCreatorName: topShow?.title || "Your Top Title",
    topCreatorMetric: topShow
      ? isDeep
        ? `${topShow.hours.toFixed(1)} hrs · ${topShow.plays} plays`
        : `${topShow.plays} plays · ${topShow.sharePct}%`
      : "Most watched title",
    runnerUps: analysis.topShows.slice(1, 5).map((show) => ({
      name: show.title,
      metric: isDeep ? `${show.hours.toFixed(1)}h` : `${show.plays}×`,
      ratio: Math.max(0.12, (isDeep ? show.hours : show.plays) / maxShowMetric),
    })),
    topItemHeading: topRepeat ? "MOST REWATCHED TITLE" : "TOP BINGE SESSION",
    topItemCountLabel: topRepeat
      ? `${topRepeat.plays}×`
      : `${analysis.bingeStats.topSessions[0]?.episodes ?? 1} eps`,
    topItemName: topRepeat?.title || analysis.bingeStats.topSessions[0]?.showTitle || topShow?.title || "Netflix Favorite",
    topItemCreator: analysis.archetype.title,
    topItemThumbnailUrl: undefined,
    collageVideoUrls: [],
    peakHour: analysis.hasTimeOfDay ? analysis.peakHour : 21,
    peakHourLabel: analysis.hasTimeOfDay
      ? formatNetflixHourLabel(analysis.peakHour)
      : getNetflixWeekdayName(analysis.peakWeekdayIndex).slice(0, 3),
    clockSubline: analysis.hasTimeOfDay
      ? `Peak local hour · Top day: ${getNetflixWeekdayName(analysis.peakWeekdayIndex)}`
      : `Top day: ${getNetflixWeekdayName(analysis.peakWeekdayIndex)} · ${analysis.weekendPct}% weekend`,
    hourlyBars: (analysis.hasTimeOfDay ? analysis.hourlyValues : quickWeekday24).map((value, hour) => ({
      hour,
      value,
    })),
    streakValueLabel: `${analysis.longestStreak.days} DAYS`,
    streakSubline: "Longest unbroken Netflix streak",
    busiestHeading: "BIGGEST BINGE DAY",
    busiestValue: analysis.busiestDay
      ? isDeep
        ? `${analysis.busiestDay.hours.toFixed(1)} hours`
        : `${analysis.busiestDay.plays} plays`
      : "—",
    busiestSubline: analysis.busiestDay?.date || analysis.rangeLabel,
    summaryHeading: "YOUR NETFLIX DNA",
    summaryRows: [
      [isDeep ? "EXACT HOURS" : "TITLES WATCHED", isDeep ? `${analysis.totalHours.toLocaleString("en-US")} hrs` : analysis.totalPlays.toLocaleString("en-US")],
      ["#1 TITLE", (topShow?.title || "—").slice(0, 22)],
      [isDeep ? "DNF RADAR" : "SERIES SHARE", isDeep ? `${analysis.dnfRadar.totalCount} dropped` : `${analysis.seriesSharePct}%`],
      [analysis.hasTimeOfDay ? "PEAK HOUR" : "TOP DAY", analysis.hasTimeOfDay ? formatNetflixHourLabel(analysis.peakHour) : getNetflixWeekdayName(analysis.peakWeekdayIndex)],
    ],
    roastVerdict: input.roastVerdict,
    hideWatermark: Boolean(input.hideWatermark),
  }
}

function buildSpotifyDeck(input: SpotifyStoryVideoInput): StoryVideoDeck {
  const { analysis } = input
  const topArtist = analysis.topArtists[0]
  const topTrack = analysis.topTracks[0]
  const maxArtistHours = Math.max(1, topArtist?.hours ?? 1)
  const includeThumbs = input.includeThumbnails !== false
  const peakHourEntry = analysis.hourly.reduce(
    (best, item) => (item.minutes > best.minutes ? item : best),
    analysis.hourly[0] ?? { hour: 21, minutes: 0, plays: 0 },
  )
  const peakWeekday = analysis.weekdays.reduce(
    (best, item) => (item.minutes > best.minutes ? item : best),
    analysis.weekdays[0] ?? { day: "Friday", shortDay: "Fri", minutes: 0, plays: 0 },
  )

  return {
    platform: "spotify",
    periodLabel: analysis.range.label,
    dateRangeLabel: analysis.range.label,
    accentHex: "#1DB954",
    accentSoftHex: "#86efac",
    heroCount: Math.round(analysis.summary.totalHours),
    heroUnit: "hours of Spotify listening",
    heroSubline: `${analysis.summary.totalPlays.toLocaleString("en-US")} plays · ${analysis.summary.uniqueArtists.toLocaleString("en-US")} artists`,
    heroMetaLeft: ["ACTIVE DAYS", analysis.summary.activeDays.toLocaleString("en-US")],
    heroMetaRight: ["DAILY AVG", `${Math.round(analysis.summary.averageMinutesPerActiveDay)} min/day`],
    topCreatorHeading: "NO. 01 ARTIST",
    topCreatorName: topArtist?.name || "Your Top Artist",
    topCreatorMetric: topArtist
      ? `${topArtist.hours.toFixed(1)} hrs · ${topArtist.plays.toLocaleString("en-US")} plays`
      : "Most played artist",
    runnerUps: analysis.topArtists.slice(1, 5).map((artist) => ({
      name: artist.name,
      metric: `${artist.hours.toFixed(1)}h`,
      ratio: Math.max(0.12, artist.hours / maxArtistHours),
    })),
    topItemHeading: "MOST PLAYED TRACK",
    topItemCountLabel: `${(topTrack?.plays ?? 1).toLocaleString("en-US")}×`,
    topItemName: topTrack?.name || "Your #1 repeat track",
    topItemCreator: topTrack?.artist || "Spotify",
    topItemThumbnailUrl: includeThumbs ? topTrack?.trackUri : undefined,
    collageVideoUrls: includeThumbs
      ? collectDistinctSpotifyArtworkUris(analysis.topTracks, analysis.topAlbums, 6)
      : [],
    peakHour: peakHourEntry.hour,
    peakHourLabel: formatHour(peakHourEntry.hour),
    clockSubline: `Peak listening hour · Top day: ${peakWeekday.day}`,
    hourlyBars: Array.from({ length: 24 }, (_, h) => ({
      hour: h,
      value: analysis.hourly.find((item) => item.hour === h)?.minutes ?? 0,
    })),
    streakValueLabel: `${analysis.summary.longestStreak} DAYS`,
    streakSubline: "Longest unbroken listening streak",
    busiestHeading: "BIGGEST LISTENING DAY",
    busiestValue: `${analysis.peakDay.hours.toFixed(1)} hours`,
    busiestSubline: analysis.peakDay.date,
    summaryHeading: "YOUR SPOTIFY DNA",
    summaryRows: [
      ["TOTAL HOURS", `${Math.round(analysis.summary.totalHours).toLocaleString("en-US")} hrs`],
      ["#1 ARTIST", (topArtist?.name || "—").slice(0, 22)],
      ["LONGEST STREAK", `${analysis.summary.longestStreak} days`],
      ["PEAK HOUR", formatHour(peakHourEntry.hour)],
    ],
    roastVerdict: input.roastVerdict,
    hideWatermark: Boolean(input.hideWatermark),
  }
}

function drawTopProgressBar(
  ctx: CanvasRenderingContext2D,
  slideIndex: number,
  slideProgress: number,
  darkTheme: boolean,
  accentHex: string,
): void {
  const barY = 70
  const gap = 12
  const totalW = WIDTH - 120
  const barW = (totalW - gap * (TOTAL_SLIDES - 1)) / TOTAL_SLIDES
  for (let i = 0; i < TOTAL_SLIDES; i += 1) {
    const x = 60 + i * (barW + gap)
    roundRect(ctx, x, barY, barW, 8, 4)
    ctx.fillStyle = darkTheme ? "rgba(255,255,255,0.16)" : "rgba(24,24,27,0.14)"
    ctx.fill()
    const fillFrac = i < slideIndex ? 1 : i === slideIndex ? slideProgress : 0
    if (fillFrac > 0) {
      roundRect(ctx, x, barY, Math.max(8, barW * fillFrac), 8, 4)
      ctx.fillStyle = i === slideIndex ? accentHex : darkTheme ? "#ffffff" : "#18181b"
      ctx.fill()
    }
  }
}

function drawVinylGraphic(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  accentHex: string,
  progress: number,
): void {
  ctx.save()
  ctx.translate(cx, cy)
  ctx.rotate(progress * Math.PI * 0.65)
  ctx.beginPath()
  ctx.arc(0, 0, radius, 0, Math.PI * 2)
  ctx.fillStyle = "#121216"
  ctx.fill()
  ctx.lineWidth = 3
  ctx.strokeStyle = "rgba(255,255,255,0.14)"
  ctx.stroke()

  for (let r = radius * 0.42; r < radius * 0.92; r += 16) {
    ctx.beginPath()
    ctx.arc(0, 0, r, 0, Math.PI * 2)
    ctx.lineWidth = 1.5
    ctx.strokeStyle = "rgba(255,255,255,0.08)"
    ctx.stroke()
  }

  // Highlight sheen arc
  ctx.beginPath()
  ctx.arc(0, 0, radius * 0.72, -0.6, 0.35)
  ctx.lineWidth = 8
  ctx.strokeStyle = `${accentHex}66`
  ctx.stroke()

  ctx.beginPath()
  ctx.arc(0, 0, radius * 0.32, 0, Math.PI * 2)
  ctx.fillStyle = accentHex
  ctx.fill()

  ctx.beginPath()
  ctx.arc(0, 0, 12, 0, Math.PI * 2)
  ctx.fillStyle = "#09090b"
  ctx.fill()
  ctx.restore()
}

function drawEditorialFrame(
  ctx: CanvasRenderingContext2D,
  deck: StoryVideoDeck,
  thumbs: Map<string, HTMLImageElement>,
  slideIndex: number,
  slideProgress: number,
): void {
  const enter = easeOutCubic(Math.min(1, slideProgress / 0.28))
  const lift = (1 - enter) * 32
  const isSpotify = deck.platform === "spotify"

  // Background gradient
  const bg = ctx.createLinearGradient(0, 0, WIDTH, HEIGHT)
  bg.addColorStop(0, "#09090b")
  bg.addColorStop(0.55, isSpotify ? "#081710" : slideIndex % 2 === 0 ? "#170c10" : "#111018")
  bg.addColorStop(1, "#09090b")
  ctx.fillStyle = bg
  ctx.fillRect(0, 0, WIDTH, HEIGHT)

  // Subtle thumbnail collage backdrop on Slide 0 (YouTube only)
  const loadedCollage = deck.collageVideoUrls
    .map((url) => thumbs.get(url))
    .filter((img): img is HTMLImageElement => Boolean(img))

  if (slideIndex === 0 && loadedCollage.length > 0) {
    ctx.save()
    ctx.globalAlpha = isSpotify ? 0.28 * enter : 0.22 * enter
    const cols = 2
    const rows = 3
    const cellW = isSpotify ? 410 : 480
    const cellH = isSpotify ? 410 : 270
    const gap = 24
    const startX = (WIDTH - (cols * cellW + gap)) / 2
    const startY = (isSpotify ? 190 : 230) - slideProgress * 22
    for (let r = 0; r < rows; r += 1) {
      for (let c = 0; c < cols; c += 1) {
        const img = loadedCollage[(r * cols + c) % loadedCollage.length]
        drawImageCover(ctx, img, startX + c * (cellW + gap), startY + r * (cellH + gap), cellW, cellH, 24, 1.04)
      }
    }
    ctx.restore()

    // Heavy editorial vignette over backdrop so typography pops
    const mask = ctx.createLinearGradient(0, 180, 0, 1500)
    mask.addColorStop(0, "rgba(9,9,11,0.78)")
    mask.addColorStop(0.45, "rgba(9,9,11,0.68)")
    mask.addColorStop(0.8, "rgba(9,9,11,0.92)")
    mask.addColorStop(1, "rgba(9,9,11,0.98)")
    ctx.fillStyle = mask
    ctx.fillRect(0, 0, WIDTH, HEIGHT)
  } else if (slideIndex === 0 && isSpotify) {
    ctx.save()
    ctx.globalAlpha = 0.25 * enter
    drawVinylGraphic(ctx, WIDTH - 140, 520, 340, deck.accentHex, slideProgress)
    ctx.restore()
  }

  // Accent radial glow
  const glow = ctx.createRadialGradient(
    slideIndex % 2 === 0 ? 860 : 220,
    460 + slideIndex * 80,
    20,
    slideIndex % 2 === 0 ? 860 : 220,
    460 + slideIndex * 80,
    700,
  )
  glow.addColorStop(0, isSpotify ? "rgba(29, 185, 84, 0.28)" : "rgba(239, 68, 68, 0.30)")
  glow.addColorStop(1, "rgba(0, 0, 0, 0)")
  ctx.fillStyle = glow
  ctx.fillRect(0, 0, WIDTH, HEIGHT)

  drawTopProgressBar(ctx, slideIndex, slideProgress, true, deck.accentHex)

  // Brand top row
  ctx.fillStyle = "#a1a1aa"
  ctx.font = `700 24px ${FONT_MONO}`
  ctx.fillText(`PLAYBACK STATS · ${deck.periodLabel.toUpperCase()}`, 64, 146)
  ctx.textAlign = "right"
  ctx.fillStyle = "#71717a"
  ctx.fillText(`0${slideIndex + 1} / 0${TOTAL_SLIDES}`, WIDTH - 64, 146)
  ctx.textAlign = "left"

  ctx.save()
  ctx.globalAlpha = enter
  ctx.translate(0, lift)

  const maxHourVal = Math.max(1, ...deck.hourlyBars.map((h) => h.value))

  if (slideIndex === 0) {
    ctx.fillStyle = deck.accentSoftHex
    ctx.font = `700 26px ${FONT_MONO}`
    ctx.fillText("OPENING CHAPTER", 72, 540)

    const animatedCount = Math.round(deck.heroCount * easeOutCubic(Math.min(1, slideProgress / 0.55)))
    ctx.fillStyle = "#ffffff"
    ctx.font = `800 152px ${FONT_MONO}`
    ctx.fillText(animatedCount.toLocaleString("en-US"), 68, 730)

    ctx.fillStyle = "#f4f4f5"
    ctx.font = `600 54px ${FONT_SANS}`
    ctx.fillText(deck.heroUnit, 72, 825)

    ctx.fillStyle = "#a1a1aa"
    ctx.font = `500 34px ${FONT_SANS}`
    ctx.fillText(truncateText(ctx, deck.heroSubline, WIDTH - 144), 72, 905)

    // Bottom 2 stat boxes
    const boxes: Array<[string, string]> = [deck.heroMetaLeft, deck.heroMetaRight]
    boxes.forEach(([label, val], idx) => {
      const bx = 72 + idx * 480
      roundRect(ctx, bx, 1080, 456, 178, 28)
      ctx.fillStyle = "rgba(255,255,255,0.06)"
      ctx.fill()
      ctx.strokeStyle = "rgba(255,255,255,0.12)"
      ctx.lineWidth = 2
      ctx.stroke()
      ctx.fillStyle = "#a1a1aa"
      ctx.font = `700 22px ${FONT_MONO}`
      ctx.fillText(label, bx + 36, 1144)
      ctx.fillStyle = "#ffffff"
      ctx.font = `800 52px ${FONT_MONO}`
      ctx.fillText(val, bx + 36, 1218)
    })
  } else if (slideIndex === 1) {
    ctx.fillStyle = deck.accentSoftHex
    ctx.font = `700 26px ${FONT_MONO}`
    ctx.fillText(deck.topCreatorHeading, 72, 460)

    ctx.fillStyle = "#ffffff"
    ctx.font = `800 84px ${FONT_SANS}`
    const nameLines = wrapLines(ctx, deck.topCreatorName, WIDTH - 144, 2)
    nameLines.forEach((line, idx) => ctx.fillText(line, 72, 580 + idx * 98))

    ctx.fillStyle = deck.accentHex
    ctx.font = `700 52px ${FONT_MONO}`
    ctx.fillText(deck.topCreatorMetric, 72, 820)

    deck.runnerUps.forEach((ch, idx) => {
      const y = 945 + idx * 124
      roundRect(ctx, 72, y, WIDTH - 144, 98, 22)
      ctx.fillStyle = "rgba(255,255,255,0.05)"
      ctx.fill()
      // Subtle animated proportional fill
      const barProg = easeOutCubic(Math.min(1, (slideProgress - idx * 0.06) / 0.45))
      roundRect(ctx, 72, y, Math.max(24, (WIDTH - 144) * ch.ratio * barProg), 98, 22)
      ctx.fillStyle = isSpotify ? "rgba(29,185,84,0.14)" : "rgba(239,68,68,0.14)"
      ctx.fill()

      ctx.fillStyle = "#71717a"
      ctx.font = `700 26px ${FONT_MONO}`
      ctx.fillText(`0${idx + 2}`, 106, y + 60)
      ctx.fillStyle = "#f4f4f5"
      ctx.font = `600 33px ${FONT_SANS}`
      ctx.fillText(truncateText(ctx, ch.name, 560), 178, y + 60)
      ctx.textAlign = "right"
      ctx.fillStyle = "#ffffff"
      ctx.font = `700 28px ${FONT_MONO}`
      ctx.fillText(ch.metric, WIDTH - 106, y + 60)
      ctx.textAlign = "left"
    })
  } else if (slideIndex === 2) {
    ctx.fillStyle = deck.accentSoftHex
    ctx.font = `700 26px ${FONT_MONO}`
    ctx.fillText(deck.topItemHeading, 72, 340)

    const featuredThumb = deck.topItemThumbnailUrl ? thumbs.get(deck.topItemThumbnailUrl) : undefined

    if (featuredThumb) {
      // Card container with featured thumbnail / album sleeve
      roundRect(ctx, 72, 390, WIDTH - 144, 1020, 38)
      ctx.fillStyle = "rgba(255,255,255,0.05)"
      ctx.fill()
      ctx.strokeStyle = isSpotify ? "rgba(74,222,128,0.42)" : "rgba(251,113,133,0.38)"
      ctx.lineWidth = 3
      ctx.stroke()

      const thumbW = WIDTH - 192
      const thumbH = Math.round((thumbW * 9) / 16)
      const zoom = 1.06 - 0.06 * easeOutCubic(slideProgress)
      if (isSpotify) {
        // Blurred ambient album sleeve backdrop + crisp uncropped 1:1 album cover centerpiece
        ctx.save()
        roundRect(ctx, 96, 416, thumbW, thumbH, 28)
        ctx.clip()
        ctx.filter = "blur(24px) brightness(0.45)"
        drawImageCover(ctx, featuredThumb, 96, 416, thumbW, thumbH, 0, 1.25)
        ctx.filter = "none"
        ctx.restore()

        const sleeveSize = Math.min(thumbH - 48, 436)
        const sleeveX = 96 + (thumbW - sleeveSize) / 2
        const sleeveY = 416 + (thumbH - sleeveSize) / 2
        drawImageCover(ctx, featuredThumb, sleeveX, sleeveY, sleeveSize, sleeveSize, 22, zoom)
        roundRect(ctx, sleeveX, sleeveY, sleeveSize, sleeveSize, 22)
        ctx.strokeStyle = "rgba(255,255,255,0.22)"
        ctx.lineWidth = 3
        ctx.stroke()
      } else {
        drawImageCover(ctx, featuredThumb, 96, 416, thumbW, thumbH, 28, zoom)
      }

      // Overlay replay count pill on thumbnail top-left (width adapts cleanly to digit count)
      const badgeLabel = `${deck.topItemCountLabel} PLAYS`
      ctx.font = `800 34px ${FONT_MONO}`
      const pillW = Math.max(220, Math.ceil(ctx.measureText(badgeLabel).width) + 64)
      roundRect(ctx, 124, 444, pillW, 74, 37)
      ctx.fillStyle = "rgba(9,9,11,0.84)"
      ctx.fill()
      ctx.strokeStyle = isSpotify ? "rgba(74,222,128,0.72)" : "rgba(251,113,133,0.68)"
      ctx.lineWidth = 2.5
      ctx.stroke()
      ctx.fillStyle = isSpotify ? "#86efac" : "#fda4af"
      ctx.fillText(badgeLabel, 156, 493)

      const textTop = 416 + thumbH + 74
      ctx.fillStyle = "#a1a1aa"
      ctx.font = `600 30px ${FONT_MONO}`
      ctx.fillText(truncateText(ctx, deck.topItemCreator.toUpperCase(), WIDTH - 236), 116, textTop)

      ctx.fillStyle = "#ffffff"
      ctx.font = `700 44px ${FONT_SANS}`
      const titleLines = wrapLines(ctx, deck.topItemName, WIDTH - 236, 3)
      titleLines.forEach((line, idx) => ctx.fillText(line, 116, textTop + 74 + idx * 60))
    } else {
      roundRect(ctx, 72, 430, WIDTH - 144, 860, 36)
      ctx.fillStyle = "rgba(255,255,255,0.05)"
      ctx.fill()
      ctx.strokeStyle = isSpotify ? "rgba(74,222,128,0.35)" : "rgba(251,113,133,0.35)"
      ctx.lineWidth = 3
      ctx.stroke()

      drawVinylGraphic(ctx, WIDTH / 2, 650, 155, deck.accentHex, slideProgress)

      ctx.fillStyle = deck.accentSoftHex
      ctx.font = `800 90px ${FONT_MONO}`
      ctx.fillText(deck.topItemCountLabel, 118, 930)

      ctx.fillStyle = "#ffffff"
      ctx.font = `700 44px ${FONT_SANS}`
      const titleLines = wrapLines(ctx, deck.topItemName, WIDTH - 236, 3)
      titleLines.forEach((line, idx) => ctx.fillText(line, 118, 1020 + idx * 60))

      ctx.fillStyle = "#a1a1aa"
      ctx.font = `500 32px ${FONT_SANS}`
      ctx.fillText(truncateText(ctx, deck.topItemCreator, WIDTH - 236), 118, 1230)
    }
  } else if (slideIndex === 3) {
    ctx.fillStyle = deck.accentSoftHex
    ctx.font = `700 26px ${FONT_MONO}`
    ctx.fillText(isSpotify ? "YOUR LISTENING CLOCK" : "YOUR VIEWING CLOCK", 72, 450)

    ctx.fillStyle = "#ffffff"
    ctx.font = `800 96px ${FONT_MONO}`
    ctx.fillText(deck.peakHourLabel, 72, 585)

    ctx.fillStyle = "#d4d4d8"
    ctx.font = `600 38px ${FONT_SANS}`
    ctx.fillText(truncateText(ctx, deck.clockSubline, WIDTH - 144), 72, 670)

    const chartLeft = 72
    const chartBottom = 1320
    const chartWidth = WIDTH - 144
    const colW = chartWidth / 24
    for (let h = 0; h < 24; h += 1) {
      const val = deck.hourlyBars[h]?.value ?? 0
      const ratio = val / maxHourVal
      const barH = Math.max(14, ratio * 450 * easeOutCubic(Math.min(1, slideProgress / 0.52)))
      const x = chartLeft + h * colW + 4
      roundRect(ctx, x, chartBottom - barH, colW - 8, barH, 8)
      ctx.fillStyle = h === deck.peakHour ? deck.accentHex : "rgba(255,255,255,0.22)"
      ctx.fill()
    }

    ctx.fillStyle = "#71717a"
    ctx.font = `600 24px ${FONT_MONO}`
    ctx.fillText("00:00", 72, 1380)
    ctx.textAlign = "center"
    ctx.fillText("12:00", WIDTH / 2, 1380)
    ctx.textAlign = "right"
    ctx.fillText("23:00", WIDTH - 72, 1380)
    ctx.textAlign = "left"
  } else if (slideIndex === 4) {
    ctx.fillStyle = deck.accentSoftHex
    ctx.font = `700 26px ${FONT_MONO}`
    ctx.fillText("PEAK MOMENT & STREAK", 72, 470)

    ctx.fillStyle = "#ffffff"
    ctx.font = `800 132px ${FONT_MONO}`
    ctx.fillText(deck.streakValueLabel, 72, 640)

    ctx.fillStyle = "#a1a1aa"
    ctx.font = `500 40px ${FONT_SANS}`
    ctx.fillText(deck.streakSubline, 72, 720)

    roundRect(ctx, 72, 855, WIDTH - 144, 310, 34)
    ctx.fillStyle = "rgba(255,255,255,0.06)"
    ctx.fill()
    ctx.strokeStyle = "rgba(255,255,255,0.12)"
    ctx.lineWidth = 2
    ctx.stroke()
    ctx.fillStyle = deck.accentSoftHex
    ctx.font = `700 24px ${FONT_MONO}`
    ctx.fillText(deck.busiestHeading, 118, 932)
    ctx.fillStyle = "#ffffff"
    ctx.font = `800 68px ${FONT_MONO}`
    ctx.fillText(deck.busiestValue, 118, 1025)
    ctx.fillStyle = "#a1a1aa"
    ctx.font = `500 32px ${FONT_SANS}`
    ctx.fillText(deck.busiestSubline, 118, 1100)
  } else {
    ctx.fillStyle = deck.accentSoftHex
    ctx.font = `700 26px ${FONT_MONO}`
    ctx.fillText(deck.summaryHeading, 72, 340)

    ctx.fillStyle = "#ffffff"
    ctx.font = `800 68px ${FONT_SANS}`
    ctx.fillText(`${deck.periodLabel} Recap`, 72, 438)

    deck.summaryRows.forEach(([label, val], idx) => {
      const y = 510 + idx * 120
      roundRect(ctx, 72, y, WIDTH - 144, 96, 22)
      ctx.fillStyle = "rgba(255,255,255,0.06)"
      ctx.fill()
      ctx.fillStyle = "#a1a1aa"
      ctx.font = `700 24px ${FONT_MONO}`
      ctx.fillText(label, 112, y + 58)
      ctx.textAlign = "right"
      ctx.fillStyle = idx === 1 ? deck.accentSoftHex : "#ffffff"
      ctx.font = `700 34px ${FONT_MONO}`
      ctx.fillText(truncateText(ctx, val, 460), WIDTH - 112, y + 58)
      ctx.textAlign = "left"
    })

    if (deck.roastVerdict) {
      roundRect(ctx, 72, 1020, WIDTH - 144, 248, 28)
      ctx.fillStyle = isSpotify ? "rgba(29,185,84,0.12)" : "rgba(239,68,68,0.12)"
      ctx.fill()
      ctx.strokeStyle = isSpotify ? "rgba(74,222,128,0.35)" : "rgba(251,113,133,0.35)"
      ctx.lineWidth = 2
      ctx.stroke()

      ctx.fillStyle = deck.accentSoftHex
      ctx.font = `700 22px ${FONT_MONO}`
      ctx.fillText("AI ROAST VERDICT", 110, 1072)
      ctx.fillStyle = "#ffffff"
      ctx.font = `600 30px ${FONT_SANS}`
      const verdictLines = wrapLines(ctx, `“${deck.roastVerdict}”`, WIDTH - 220, 3)
      verdictLines.forEach((line, idx) => ctx.fillText(line, 110, 1126 + idx * 44))
    }

    // Mini 3-thumbnail filmstrip at bottom when YouTube thumbnails are loaded
    if (loadedCollage.length > 0) {
      const count = Math.min(3, loadedCollage.length)
      const gap = 22
      const thumbW = Math.floor((WIDTH - 144 - gap * (count - 1)) / count)
      const thumbH = Math.round((thumbW * 9) / 16)
      const stripY = 1330
      for (let i = 0; i < count; i += 1) {
        drawImageCover(ctx, loadedCollage[i], 72 + i * (thumbW + gap), stripY, thumbW, thumbH, 18, 1.02)
      }
      ctx.fillStyle = "#71717a"
      ctx.font = `600 22px ${FONT_MONO}`
      ctx.fillText("TOP REPLAYS FILMSTRIP", 72, stripY + thumbH + 42)
    }
  }

  ctx.restore()

  if (!deck.hideWatermark) {
    ctx.fillStyle = "#71717a"
    ctx.font = `600 24px ${FONT_MONO}`
    ctx.fillText("playbackstats.com", 72, HEIGHT - 80)
  }
}

function drawSerratedReceiptPaper(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
): void {
  const teeth = 28
  const step = w / teeth
  const toothH = 16

  ctx.save()
  ctx.shadowColor = "rgba(0,0,0,0.45)"
  ctx.shadowBlur = 44
  ctx.shadowOffsetY = 18

  ctx.beginPath()
  ctx.moveTo(x, y + toothH)
  for (let i = 0; i < teeth; i += 1) {
    ctx.lineTo(x + (i + 0.5) * step, y)
    ctx.lineTo(x + (i + 1) * step, y + toothH)
  }
  ctx.lineTo(x + w, y + h - toothH)
  for (let i = teeth - 1; i >= 0; i -= 1) {
    ctx.lineTo(x + (i + 0.5) * step, y + h)
    ctx.lineTo(x + i * step, y + h - toothH)
  }
  ctx.closePath()
  ctx.fillStyle = "#f7f3eb"
  ctx.fill()
  ctx.restore()
}

function drawReceiptDivider(ctx: CanvasRenderingContext2D, x: number, y: number, w: number): void {
  ctx.save()
  ctx.setLineDash([10, 10])
  ctx.strokeStyle = "rgba(24,24,27,0.28)"
  ctx.lineWidth = 2.5
  ctx.beginPath()
  ctx.moveTo(x, y)
  ctx.lineTo(x + w, y)
  ctx.stroke()
  ctx.restore()
}

function drawReceiptFrame(
  ctx: CanvasRenderingContext2D,
  deck: StoryVideoDeck,
  thumbs: Map<string, HTMLImageElement>,
  slideIndex: number,
  slideProgress: number,
): void {
  // Matte dark tabletop
  ctx.fillStyle = "#111114"
  ctx.fillRect(0, 0, WIDTH, HEIGHT)

  drawTopProgressBar(ctx, slideIndex, slideProgress, true, "#fbbf24")

  // Paper feed animation (slides upward like thermal printer output)
  const feed = easeOutCubic(Math.min(1, slideProgress / 0.34))
  const paperX = 76
  const paperY = 152 + (1 - feed) * 72
  const paperW = WIDTH - 152
  const paperH = 1620

  drawSerratedReceiptPaper(ctx, paperX, paperY, paperW, paperH)

  const padX = paperX + 58
  const innerW = paperW - 116
  const rightX = paperX + paperW - 58

  ctx.save()
  // Header stamped on paper
  ctx.fillStyle = "#18181b"
  ctx.textAlign = "center"
  ctx.font = `800 42px ${FONT_MONO}`
  ctx.fillText("PLAYBACK STATS", WIDTH / 2, paperY + 104)
  ctx.fillStyle = "#52525b"
  ctx.font = `700 22px ${FONT_MONO}`
  ctx.fillText(
    `${deck.platform.toUpperCase()} ARCHIVE RECEIPT · ${deck.periodLabel.toUpperCase()}`,
    WIDTH / 2,
    paperY + 148,
  )
  ctx.fillText(`ITEM 0${slideIndex + 1} OF 0${TOTAL_SLIDES} · LOCAL VERIFIED`, WIDTH / 2, paperY + 184)
  ctx.textAlign = "left"

  drawReceiptDivider(ctx, padX, paperY + 216, innerW)

  const bodyTop = paperY + 290
  const maxHourVal = Math.max(1, ...deck.hourlyBars.map((h) => h.value))

  if (slideIndex === 0) {
    ctx.fillStyle = "#71717a"
    ctx.font = `700 24px ${FONT_MONO}`
    ctx.fillText("REGISTER SUMMARY // OPENING TOTAL", padX, bodyTop)

    const animatedCount = Math.round(deck.heroCount * easeOutCubic(Math.min(1, slideProgress / 0.55)))
    ctx.fillStyle = "#18181b"
    ctx.font = `800 132px ${FONT_MONO}`
    ctx.fillText(animatedCount.toLocaleString("en-US"), padX, bodyTop + 150)

    ctx.font = `700 38px ${FONT_SANS}`
    ctx.fillText(deck.heroUnit, padX, bodyTop + 224)

    drawReceiptDivider(ctx, padX, bodyTop + 286, innerW)

    const rows: Array<[string, string]> = [
      ["PERIOD", deck.dateRangeLabel],
      deck.heroMetaLeft,
      deck.heroMetaRight,
      ["PRIVACY MODE", "100% LOCAL"],
    ]
    rows.forEach(([k, v], idx) => {
      if (slideProgress < idx * 0.08) return
      const ry = bodyTop + 365 + idx * 94
      ctx.fillStyle = "#52525b"
      ctx.font = `700 26px ${FONT_MONO}`
      ctx.fillText(k, padX, ry)
      ctx.textAlign = "right"
      ctx.fillStyle = "#18181b"
      ctx.font = `800 30px ${FONT_MONO}`
      ctx.fillText(truncateText(ctx, v, 420), rightX, ry)
      ctx.textAlign = "left"
    })
  } else if (slideIndex === 1) {
    ctx.fillStyle = "#71717a"
    ctx.font = `700 24px ${FONT_MONO}`
    ctx.fillText(`QTY   ${deck.topCreatorHeading} LINEUP`, padX, bodyTop)

    ctx.fillStyle = "#18181b"
    ctx.font = `800 66px ${FONT_SANS}`
    const lines = wrapLines(ctx, deck.topCreatorName, innerW, 2)
    lines.forEach((line, idx) => ctx.fillText(line, padX, bodyTop + 98 + idx * 78))

    ctx.fillStyle = "#dc2626"
    ctx.font = `800 36px ${FONT_MONO}`
    ctx.fillText(deck.topCreatorMetric, padX, bodyTop + 280)

    drawReceiptDivider(ctx, padX, bodyTop + 332, innerW)

    deck.runnerUps.forEach((ch, idx) => {
      if (slideProgress < 0.1 + idx * 0.1) return
      const ry = bodyTop + 415 + idx * 108
      ctx.fillStyle = "#71717a"
      ctx.font = `700 26px ${FONT_MONO}`
      ctx.fillText(`0${idx + 2}`, padX, ry)
      ctx.fillStyle = "#18181b"
      ctx.font = `700 32px ${FONT_MONO}`
      ctx.fillText(truncateText(ctx, ch.name, 520), padX + 68, ry)
      ctx.textAlign = "right"
      ctx.fillText(ch.metric, rightX, ry)
      ctx.textAlign = "left"
    })
  } else if (slideIndex === 2) {
    ctx.fillStyle = "#71717a"
    ctx.font = `700 24px ${FONT_MONO}`
    ctx.fillText(`TOP REPEAT // ${deck.topItemHeading}`, padX, bodyTop)

    const featuredThumb = deck.topItemThumbnailUrl ? thumbs.get(deck.topItemThumbnailUrl) : undefined
    let yCursor = bodyTop + 56

    if (featuredThumb) {
      const thumbW = innerW
      const thumbH = Math.round((thumbW * 9) / 16)
      ctx.save()
      ctx.filter = "grayscale(40%) contrast(1.08)"
      drawImageCover(ctx, featuredThumb, padX, yCursor, thumbW, thumbH, 14, 1.02)
      ctx.restore()
      roundRect(ctx, padX, yCursor, thumbW, thumbH, 14)
      ctx.strokeStyle = "#18181b"
      ctx.lineWidth = 3
      ctx.stroke()
      yCursor += thumbH + 92
    } else {
      yCursor += 40
    }

    ctx.fillStyle = "#dc2626"
    ctx.font = `800 72px ${FONT_MONO}`
    ctx.fillText(`${deck.topItemCountLabel} REPEATS`, padX, yCursor)

    ctx.fillStyle = "#18181b"
    ctx.font = `700 38px ${FONT_SANS}`
    const titleLines = wrapLines(ctx, deck.topItemName, innerW, 3)
    titleLines.forEach((line, idx) => ctx.fillText(line, padX, yCursor + 78 + idx * 54))

    ctx.fillStyle = "#52525b"
    ctx.font = `700 26px ${FONT_MONO}`
    ctx.fillText(`BY ${truncateText(ctx, deck.topItemCreator.toUpperCase(), innerW - 60)}`, padX, yCursor + 275)
  } else if (slideIndex === 3) {
    ctx.fillStyle = "#71717a"
    ctx.font = `700 24px ${FONT_MONO}`
    ctx.fillText("HOURLY ACTIVITY LOG // 24H SPECTRUM", padX, bodyTop)

    ctx.fillStyle = "#18181b"
    ctx.font = `800 92px ${FONT_MONO}`
    ctx.fillText(deck.peakHourLabel, padX, bodyTop + 124)

    ctx.fillStyle = "#52525b"
    ctx.font = `600 32px ${FONT_SANS}`
    ctx.fillText(truncateText(ctx, deck.clockSubline, innerW), padX, bodyTop + 190)

    const chartBottom = bodyTop + 690
    const colW = innerW / 24
    for (let h = 0; h < 24; h += 1) {
      const ratio = (deck.hourlyBars[h]?.value ?? 0) / maxHourVal
      const barH = Math.max(12, ratio * 380 * easeOutCubic(Math.min(1, slideProgress / 0.55)))
      const bx = padX + h * colW + 3
      ctx.fillStyle = h === deck.peakHour ? "#dc2626" : "#27272a"
      ctx.fillRect(bx, chartBottom - barH, colW - 6, barH)
    }

    drawReceiptDivider(ctx, padX, chartBottom + 44, innerW)
    ctx.fillStyle = "#52525b"
    ctx.font = `700 24px ${FONT_MONO}`
    ctx.fillText("00:00", padX, chartBottom + 94)
    ctx.textAlign = "center"
    ctx.fillText("12:00", WIDTH / 2, chartBottom + 94)
    ctx.textAlign = "right"
    ctx.fillText("23:00", rightX, chartBottom + 94)
    ctx.textAlign = "left"
  } else if (slideIndex === 4) {
    ctx.fillStyle = "#71717a"
    ctx.font = `700 24px ${FONT_MONO}`
    ctx.fillText("STREAK & PEAK AUDIT", padX, bodyTop)

    ctx.fillStyle = "#18181b"
    ctx.font = `800 116px ${FONT_MONO}`
    ctx.fillText(deck.streakValueLabel, padX, bodyTop + 150)

    ctx.fillStyle = "#52525b"
    ctx.font = `600 34px ${FONT_SANS}`
    ctx.fillText(deck.streakSubline, padX, bodyTop + 220)

    drawReceiptDivider(ctx, padX, bodyTop + 290, innerW)

    ctx.fillStyle = "#dc2626"
    ctx.font = `700 24px ${FONT_MONO}`
    ctx.fillText(deck.busiestHeading, padX, bodyTop + 370)

    ctx.fillStyle = "#18181b"
    ctx.font = `800 70px ${FONT_MONO}`
    ctx.fillText(deck.busiestValue, padX, bodyTop + 462)

    ctx.fillStyle = "#52525b"
    ctx.font = `700 30px ${FONT_MONO}`
    ctx.fillText(`DATE: ${deck.busiestSubline}`, padX, bodyTop + 530)
  } else {
    ctx.fillStyle = "#71717a"
    ctx.font = `700 24px ${FONT_MONO}`
    ctx.fillText("FINAL TOTALS // CERTIFIED RECEIPT", padX, bodyTop)

    deck.summaryRows.forEach(([label, val], idx) => {
      const ry = bodyTop + 88 + idx * 86
      ctx.fillStyle = "#52525b"
      ctx.font = `700 24px ${FONT_MONO}`
      ctx.fillText(label, padX, ry)
      ctx.textAlign = "right"
      ctx.fillStyle = "#18181b"
      ctx.font = `800 30px ${FONT_MONO}`
      ctx.fillText(truncateText(ctx, val, 460), rightX, ry)
      ctx.textAlign = "left"
    })

    drawReceiptDivider(ctx, padX, bodyTop + 430, innerW)

    // Animated tilted red ink stamp slam
    const stampProg = easeOutCubic(Math.min(1, Math.max(0, (slideProgress - 0.18) / 0.3)))
    if (stampProg > 0) {
      ctx.save()
      ctx.translate(WIDTH / 2, bodyTop + 615)
      ctx.rotate(-0.065)
      const scale = 1.32 - 0.32 * stampProg
      ctx.scale(scale, scale)
      ctx.globalAlpha = Math.min(1, stampProg * 1.4)

      roundRect(ctx, -370, -135, 740, 270, 18)
      ctx.fillStyle = "rgba(220, 38, 38, 0.08)"
      ctx.fill()
      ctx.strokeStyle = "#dc2626"
      ctx.lineWidth = 6
      ctx.stroke()

      ctx.textAlign = "center"
      ctx.fillStyle = "#dc2626"
      ctx.font = `800 22px ${FONT_MONO}`
      ctx.fillText("AI ROAST OFFICIAL VERDICT", 0, -76)

      ctx.font = `800 29px ${FONT_SANS}`
      const verdictText = deck.roastVerdict || `${deck.periodLabel} Certified ${deck.platform === "spotify" ? "Listener" : "Binger"}`
      const vLines = wrapLines(ctx, `“${verdictText}”`, 660, 3)
      vLines.forEach((line, idx) => ctx.fillText(line, 0, -14 + idx * 42))
      ctx.restore()
    }
  }

  // Realistic vertical barcode at bottom of every receipt frame
  const barcodeY = paperY + paperH - 220
  drawReceiptDivider(ctx, padX, barcodeY - 38, innerW)
  const bars = 68
  const barStart = padX + 40
  const barSpan = innerW - 80
  const unit = barSpan / bars
  ctx.fillStyle = "#18181b"
  for (let i = 0; i < bars; i += 1) {
    const hash = ((i * 29 + deck.heroCount + slideIndex * 13) % 7)
    if (hash === 0 || hash === 3) continue
    const w = hash > 4 ? unit * 0.78 : unit * 0.42
    ctx.fillRect(barStart + i * unit, barcodeY, w, 92)
  }

  ctx.textAlign = "center"
  ctx.fillStyle = "#52525b"
  ctx.font = `700 22px ${FONT_MONO}`
  ctx.fillText(
    deck.hideWatermark ? `THANK YOU · ${deck.periodLabel.toUpperCase()}` : "THANK YOU · PLAYBACKSTATS.COM",
    WIDTH / 2,
    barcodeY + 138,
  )
  ctx.textAlign = "left"
  ctx.restore()
}

function drawNeonKineticFrame(
  ctx: CanvasRenderingContext2D,
  deck: StoryVideoDeck,
  thumbs: Map<string, HTMLImageElement>,
  slideIndex: number,
  slideProgress: number,
): void {
  const isSpotify = deck.platform === "spotify"
  const primary = isSpotify ? "#22ff88" : "#ff2e63"
  const secondary = isSpotify ? "#00e5ff" : "#ffb703"

  // Shifting high-contrast gradient background
  const bg = ctx.createLinearGradient(0, 0, WIDTH, HEIGHT)
  if (isSpotify) {
    bg.addColorStop(0, slideIndex % 2 === 0 ? "#031b15" : "#07182b")
    bg.addColorStop(0.5, "#082f2b")
    bg.addColorStop(1, "#05070c")
  } else {
    bg.addColorStop(0, slideIndex % 2 === 0 ? "#18062d" : "#26081a")
    bg.addColorStop(0.5, "#360a2a")
    bg.addColorStop(1, "#07070c")
  }
  ctx.fillStyle = bg
  ctx.fillRect(0, 0, WIDTH, HEIGHT)

  // Moving diagonal kinetic light beam
  ctx.save()
  ctx.translate(WIDTH / 2, HEIGHT / 2)
  ctx.rotate(-0.42)
  const shift = (slideProgress - 0.5) * 320
  const beam = ctx.createLinearGradient(-600, shift - 200, 600, shift + 200)
  beam.addColorStop(0, "rgba(255,255,255,0)")
  beam.addColorStop(0.5, isSpotify ? "rgba(34,255,136,0.16)" : "rgba(255,46,99,0.20)")
  beam.addColorStop(1, "rgba(255,255,255,0)")
  ctx.fillStyle = beam
  ctx.fillRect(-900, shift - 240, 1800, 480)
  ctx.restore()

  drawTopProgressBar(ctx, slideIndex, slideProgress, true, primary)

  // Top neon pill badge
  roundRect(ctx, 64, 114, 460, 50, 25)
  ctx.fillStyle = "rgba(255,255,255,0.1)"
  ctx.fill()
  ctx.strokeStyle = primary
  ctx.lineWidth = 2
  ctx.stroke()
  ctx.fillStyle = "#ffffff"
  ctx.font = `800 22px ${FONT_MONO}`
  ctx.fillText(`⚡ ${deck.periodLabel.toUpperCase()} · ${deck.platform.toUpperCase()}`, 90, 147)

  const pop = easeOutBack(Math.min(1, slideProgress / 0.28))
  const scale = 0.92 + 0.08 * pop
  ctx.save()
  ctx.translate(WIDTH / 2, HEIGHT / 2)
  ctx.scale(scale, scale)
  ctx.translate(-WIDTH / 2, -HEIGHT / 2)

  const maxHourVal = Math.max(1, ...deck.hourlyBars.map((h) => h.value))

  if (slideIndex === 0) {
    ctx.fillStyle = secondary
    ctx.font = `800 32px ${FONT_MONO}`
    ctx.fillText("PLAYBACK REWIND", 72, 510)

    const animatedCount = Math.round(deck.heroCount * easeOutCubic(Math.min(1, slideProgress / 0.5)))
    ctx.fillStyle = "#ffffff"
    ctx.font = `900 176px ${FONT_MONO}`
    ctx.fillText(animatedCount.toLocaleString("en-US"), 68, 725)

    ctx.fillStyle = primary
    ctx.font = `800 58px ${FONT_SANS}`
    ctx.fillText(deck.heroUnit.toUpperCase(), 72, 825)

    ctx.fillStyle = "#e4e4e7"
    ctx.font = `600 34px ${FONT_SANS}`
    ctx.fillText(truncateText(ctx, deck.heroSubline, WIDTH - 144), 72, 910)

    roundRect(ctx, 72, 1080, WIDTH - 144, 160, 32)
    ctx.fillStyle = "rgba(0,0,0,0.42)"
    ctx.fill()
    ctx.strokeStyle = secondary
    ctx.lineWidth = 3
    ctx.stroke()
    ctx.fillStyle = "#ffffff"
    ctx.font = `800 40px ${FONT_MONO}`
    ctx.fillText(`${deck.heroMetaLeft[1]} DAYS  //  ${deck.heroMetaRight[1]}`, 112, 1175)
  } else if (slideIndex === 1) {
    ctx.fillStyle = secondary
    ctx.font = `800 30px ${FONT_MONO}`
    ctx.fillText(`#1 ${deck.platform === "spotify" ? "ARTIST" : "CREATOR"} OBSESSION`, 72, 430)

    ctx.fillStyle = "#ffffff"
    ctx.font = `900 92px ${FONT_SANS}`
    const lines = wrapLines(ctx, deck.topCreatorName, WIDTH - 144, 2)
    lines.forEach((line, idx) => ctx.fillText(line, 72, 555 + idx * 104))

    ctx.fillStyle = primary
    ctx.font = `800 52px ${FONT_MONO}`
    ctx.fillText(deck.topCreatorMetric, 72, 800)

    deck.runnerUps.forEach((ch, idx) => {
      const y = 930 + idx * 124
      roundRect(ctx, 72, y, WIDTH - 144, 96, 24)
      ctx.fillStyle = "rgba(0,0,0,0.45)"
      ctx.fill()
      ctx.strokeStyle = idx === 0 ? primary : "rgba(255,255,255,0.18)"
      ctx.lineWidth = 2.5
      ctx.stroke()

      ctx.fillStyle = secondary
      ctx.font = `800 28px ${FONT_MONO}`
      ctx.fillText(`#${idx + 2}`, 108, y + 60)
      ctx.fillStyle = "#ffffff"
      ctx.font = `700 34px ${FONT_SANS}`
      ctx.fillText(truncateText(ctx, ch.name, 540), 178, y + 60)
      ctx.textAlign = "right"
      ctx.fillStyle = primary
      ctx.font = `800 30px ${FONT_MONO}`
      ctx.fillText(ch.metric, WIDTH - 108, y + 60)
      ctx.textAlign = "left"
    })
  } else if (slideIndex === 2) {
    ctx.fillStyle = secondary
    ctx.font = `800 30px ${FONT_MONO}`
    ctx.fillText(`ON LOOP // ${deck.topItemCountLabel}`, 72, 340)

    const featuredThumb = deck.topItemThumbnailUrl ? thumbs.get(deck.topItemThumbnailUrl) : undefined
    if (featuredThumb) {
      const thumbW = WIDTH - 144
      const thumbH = Math.round((thumbW * 9) / 16)
      // Chromatic neon offset shadow frame
      roundRect(ctx, 84, 412, thumbW, thumbH, 30)
      ctx.fillStyle = primary
      ctx.fill()
      drawImageCover(ctx, featuredThumb, 72, 400, thumbW, thumbH, 30, 1.03)
      roundRect(ctx, 72, 400, thumbW, thumbH, 30)
      ctx.strokeStyle = secondary
      ctx.lineWidth = 4
      ctx.stroke()

      const yStart = 400 + thumbH + 92
      ctx.fillStyle = "#ffffff"
      ctx.font = `800 48px ${FONT_SANS}`
      const tLines = wrapLines(ctx, deck.topItemName, WIDTH - 144, 3)
      tLines.forEach((line, idx) => ctx.fillText(line, 72, yStart + idx * 66))

      ctx.fillStyle = secondary
      ctx.font = `700 32px ${FONT_MONO}`
      ctx.fillText(deck.topItemCreator.toUpperCase(), 72, yStart + 240)
    } else {
      drawVinylGraphic(ctx, WIDTH / 2, 670, 195, primary, slideProgress * 1.5)
      ctx.fillStyle = primary
      ctx.font = `900 108px ${FONT_MONO}`
      ctx.fillText(deck.topItemCountLabel, 72, 1020)
      ctx.fillStyle = "#ffffff"
      ctx.font = `800 48px ${FONT_SANS}`
      const tLines = wrapLines(ctx, deck.topItemName, WIDTH - 144, 3)
      tLines.forEach((line, idx) => ctx.fillText(line, 72, 1110 + idx * 64))
      ctx.fillStyle = secondary
      ctx.font = `700 32px ${FONT_MONO}`
      ctx.fillText(deck.topItemCreator.toUpperCase(), 72, 1340)
    }
  } else if (slideIndex === 3) {
    ctx.fillStyle = secondary
    ctx.font = `800 30px ${FONT_MONO}`
    ctx.fillText("PRIME TIME ENERGY", 72, 430)

    ctx.fillStyle = "#ffffff"
    ctx.font = `900 120px ${FONT_MONO}`
    ctx.fillText(deck.peakHourLabel, 72, 585)

    ctx.fillStyle = "#f4f4f5"
    ctx.font = `700 38px ${FONT_SANS}`
    ctx.fillText(truncateText(ctx, deck.clockSubline, WIDTH - 144), 72, 670)

    const chartLeft = 72
    const chartBottom = 1340
    const colW = (WIDTH - 144) / 24
    for (let h = 0; h < 24; h += 1) {
      const ratio = (deck.hourlyBars[h]?.value ?? 0) / maxHourVal
      const barH = Math.max(18, ratio * 480 * easeOutCubic(Math.min(1, slideProgress / 0.48)))
      const bx = chartLeft + h * colW + 4
      const barGrad = ctx.createLinearGradient(0, chartBottom - barH, 0, chartBottom)
      if (h === deck.peakHour) {
        barGrad.addColorStop(0, secondary)
        barGrad.addColorStop(1, primary)
      } else {
        barGrad.addColorStop(0, `${primary}aa`)
        barGrad.addColorStop(1, "rgba(255,255,255,0.16)")
      }
      roundRect(ctx, bx, chartBottom - barH, colW - 8, barH, 10)
      ctx.fillStyle = barGrad
      ctx.fill()
    }
  } else if (slideIndex === 4) {
    ctx.fillStyle = secondary
    ctx.font = `800 30px ${FONT_MONO}`
    ctx.fillText("UNSTOPPABLE STREAK", 72, 460)

    ctx.fillStyle = "#ffffff"
    ctx.font = `900 148px ${FONT_MONO}`
    ctx.fillText(deck.streakValueLabel, 72, 645)

    ctx.fillStyle = primary
    ctx.font = `700 42px ${FONT_SANS}`
    ctx.fillText(deck.streakSubline, 72, 730)

    roundRect(ctx, 72, 870, WIDTH - 144, 320, 36)
    ctx.fillStyle = "rgba(0,0,0,0.45)"
    ctx.fill()
    ctx.strokeStyle = primary
    ctx.lineWidth = 4
    ctx.stroke()

    ctx.fillStyle = secondary
    ctx.font = `800 26px ${FONT_MONO}`
    ctx.fillText(deck.busiestHeading, 118, 955)
    ctx.fillStyle = "#ffffff"
    ctx.font = `900 76px ${FONT_MONO}`
    ctx.fillText(deck.busiestValue, 118, 1055)
    ctx.fillStyle = "#e4e4e7"
    ctx.font = `600 34px ${FONT_SANS}`
    ctx.fillText(deck.busiestSubline, 118, 1130)
  } else {
    ctx.fillStyle = secondary
    ctx.font = `800 30px ${FONT_MONO}`
    ctx.fillText(deck.summaryHeading, 72, 355)

    ctx.fillStyle = "#ffffff"
    ctx.font = `900 78px ${FONT_SANS}`
    ctx.fillText(`${deck.periodLabel} WRAPPED`, 72, 460)

    deck.summaryRows.forEach(([label, val], idx) => {
      const y = 540 + idx * 124
      roundRect(ctx, 72, y, WIDTH - 144, 98, 24)
      ctx.fillStyle = "rgba(0,0,0,0.45)"
      ctx.fill()
      ctx.strokeStyle = idx === 1 ? primary : "rgba(255,255,255,0.2)"
      ctx.lineWidth = 2.5
      ctx.stroke()

      ctx.fillStyle = "#d4d4d8"
      ctx.font = `700 24px ${FONT_MONO}`
      ctx.fillText(label, 112, y + 60)
      ctx.textAlign = "right"
      ctx.fillStyle = idx === 1 ? secondary : "#ffffff"
      ctx.font = `800 36px ${FONT_MONO}`
      ctx.fillText(truncateText(ctx, val, 460), WIDTH - 112, y + 60)
      ctx.textAlign = "left"
    })

    if (deck.roastVerdict) {
      roundRect(ctx, 72, 1085, WIDTH - 144, 240, 32)
      ctx.fillStyle = primary
      ctx.fill()
      ctx.fillStyle = "#09090b"
      ctx.font = `800 22px ${FONT_MONO}`
      ctx.fillText("AI VERDICT", 114, 1142)
      ctx.font = `800 38px ${FONT_SANS}`
      const vLines = wrapLines(ctx, `“${deck.roastVerdict}”`, WIDTH - 228, 3)
      vLines.forEach((line, idx) => ctx.fillText(line, 114, 1205 + idx * 50))
    }
  }

  ctx.restore()

  if (!deck.hideWatermark) {
    ctx.fillStyle = "rgba(255,255,255,0.68)"
    ctx.font = `700 24px ${FONT_MONO}`
    ctx.fillText("playbackstats.com", 72, HEIGHT - 80)
  }
}

function drawFrameByTemplate(
  ctx: CanvasRenderingContext2D,
  template: StoryVideoTemplate,
  deck: StoryVideoDeck,
  thumbs: Map<string, HTMLImageElement>,
  slideIndex: number,
  slideProgress: number,
): void {
  if (template === "receipt") {
    drawReceiptFrame(ctx, deck, thumbs, slideIndex, slideProgress)
  } else if (template === "neon") {
    drawNeonKineticFrame(ctx, deck, thumbs, slideIndex, slideProgress)
  } else {
    drawEditorialFrame(ctx, deck, thumbs, slideIndex, slideProgress)
  }
}

function pickSupportedVideoMimeType(): { mimeType: string; ext: "mp4" | "webm" } {
  if (typeof MediaRecorder === "undefined") {
    throw new Error("This browser does not support video recording.")
  }
  const candidates: Array<{ mimeType: string; ext: "mp4" | "webm" }> = [
    { mimeType: "video/mp4;codecs=avc1.42E01E", ext: "mp4" },
    { mimeType: "video/mp4", ext: "mp4" },
    { mimeType: "video/webm;codecs=vp9", ext: "webm" },
    { mimeType: "video/webm;codecs=vp8", ext: "webm" },
    { mimeType: "video/webm", ext: "webm" },
  ]
  for (const candidate of candidates) {
    if (MediaRecorder.isTypeSupported(candidate.mimeType)) {
      return candidate
    }
  }
  return { mimeType: "", ext: "webm" }
}

async function recordStoryDeck(
  deck: StoryVideoDeck,
  template: StoryVideoTemplate,
  onProgress?: (percent: number, stage?: string) => void,
): Promise<{ blob: Blob; filename: string; mimeType: string; loadedThumbnails: number }> {
  const { mimeType, ext } = pickSupportedVideoMimeType()
  onProgress?.(2, deck.collageVideoUrls.length > 0 ? "Loading thumbnails…" : "Preparing canvas…")
  const thumbs = await preloadDeckThumbnails(deck)

  const canvas = document.createElement("canvas")
  canvas.width = WIDTH
  canvas.height = HEIGHT
  const ctx = canvas.getContext("2d")
  if (!ctx) throw new Error("Canvas 2D context is unavailable")

  // Paint initial frame before starting capture so first keyframe is never blank
  drawFrameByTemplate(ctx, template, deck, thumbs, 0, 0)

  const stream = canvas.captureStream(FPS)
  const recorder = new MediaRecorder(
    stream,
    mimeType ? { mimeType, videoBitsPerSecond: 4_800_000 } : { videoBitsPerSecond: 4_800_000 },
  )
  const chunks: BlobPart[] = []
  recorder.ondataavailable = (event) => {
    if (event.data && event.data.size > 0) chunks.push(event.data)
  }

  const stopped = new Promise<Blob>((resolve, reject) => {
    recorder.onstop = () => resolve(new Blob(chunks, { type: mimeType || "video/webm" }))
    recorder.onerror = () => reject(new Error("Video encoding failed"))
  })

  const totalDurationMs = TOTAL_SLIDES * SLIDE_SECONDS * 1000
  recorder.start(250)

  const startAt = performance.now()
  await new Promise<void>((resolve) => {
    const tick = () => {
      const elapsed = performance.now() - startAt
      if (elapsed >= totalDurationMs) {
        drawFrameByTemplate(ctx, template, deck, thumbs, TOTAL_SLIDES - 1, 1)
        onProgress?.(100, "Finalizing video…")
        resolve()
        return
      }
      const slideFloat = elapsed / (SLIDE_SECONDS * 1000)
      const slideIdx = Math.min(TOTAL_SLIDES - 1, Math.floor(slideFloat))
      const slideProg = slideFloat - slideIdx
      drawFrameByTemplate(ctx, template, deck, thumbs, slideIdx, slideProg)
      const pct = Math.min(99, Math.max(5, Math.round((elapsed / totalDurationMs) * 100)))
      onProgress?.(pct, "Rendering 9:16 Story Video…")
      window.requestAnimationFrame(tick)
    }
    window.requestAnimationFrame(tick)
  })

  recorder.stop()
  const blob = await stopped
  stream.getTracks().forEach((track) => track.stop())

  const slug = deck.periodLabel.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "recap"
  const filename = `playbackstats-${deck.platform}-story-${template}-${slug}.${ext}`
  const url = URL.createObjectURL(blob)
  const link = document.createElement("a")
  link.href = url
  link.download = filename
  link.hidden = true
  document.body.appendChild(link)
  link.click()
  link.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 1500)

  return { blob, filename, mimeType: blob.type, loadedThumbnails: thumbs.size }
}

export type { StoryVideoDeck }

export const STORY_PREVIEW_SLIDE_COUNT = TOTAL_SLIDES
export const STORY_PREVIEW_SLIDE_MS = SLIDE_SECONDS * 1000

export function createStoryPreviewDeck(input: {
  platform: "youtube" | "spotify" | "apple-music" | "netflix"
  youtubeInput?: StoryVideoInput
  spotifyInput?: SpotifyStoryVideoInput
  appleMusicInput?: AppleMusicStoryVideoInput
  netflixInput?: NetflixStoryVideoInput
}): StoryVideoDeck | null {
  if (input.platform === "youtube" && input.youtubeInput) {
    return buildYoutubeDeck(input.youtubeInput)
  }
  if (input.platform === "spotify" && input.spotifyInput) {
    return buildSpotifyDeck(input.spotifyInput)
  }
  if (input.platform === "apple-music" && input.appleMusicInput) {
    return buildAppleMusicDeck(input.appleMusicInput)
  }
  if (input.platform === "netflix" && input.netflixInput) {
    return buildNetflixDeck(input.netflixInput)
  }
  return null
}

export async function loadStoryPreviewThumbnails(
  deck: StoryVideoDeck,
): Promise<Map<string, HTMLImageElement>> {
  return preloadDeckThumbnails(deck)
}

export function renderStoryPreviewFrame(
  ctx: CanvasRenderingContext2D,
  canvasWidth: number,
  canvasHeight: number,
  template: StoryVideoTemplate,
  deck: StoryVideoDeck,
  thumbs: Map<string, HTMLImageElement>,
  slideIndex: number,
  slideProgress: number,
): void {
  ctx.save()
  ctx.clearRect(0, 0, canvasWidth, canvasHeight)
  ctx.scale(canvasWidth / WIDTH, canvasHeight / HEIGHT)
  drawFrameByTemplate(ctx, template, deck, thumbs, slideIndex, slideProgress)
  ctx.restore()
}

export async function exportStoryRecapVideo(
  input: StoryVideoInput,
  onProgress?: (percent: number, stage?: string) => void,
): Promise<{ blob: Blob; filename: string; mimeType: string; loadedThumbnails: number }> {
  const deck = buildYoutubeDeck(input)
  return recordStoryDeck(deck, input.template ?? "editorial", onProgress)
}

export async function exportSpotifyStoryVideo(
  input: SpotifyStoryVideoInput,
  onProgress?: (percent: number, stage?: string) => void,
): Promise<{ blob: Blob; filename: string; mimeType: string; loadedThumbnails: number }> {
  const deck = buildSpotifyDeck(input)
  return recordStoryDeck(deck, input.template ?? "editorial", onProgress)
}

export async function exportAppleMusicStoryVideo(
  input: AppleMusicStoryVideoInput,
  onProgress?: (percent: number, stage?: string) => void,
): Promise<{ blob: Blob; filename: string; mimeType: string; loadedThumbnails: number }> {
  const deck = buildAppleMusicDeck(input)
  return recordStoryDeck(deck, input.template ?? "editorial", onProgress)
}

export async function exportNetflixStoryVideo(
  input: NetflixStoryVideoInput,
  onProgress?: (percent: number, stage?: string) => void,
): Promise<{ blob: Blob; filename: string; mimeType: string; loadedThumbnails: number }> {
  const deck = buildNetflixDeck(input)
  return recordStoryDeck(deck, input.template ?? "editorial", onProgress)
}

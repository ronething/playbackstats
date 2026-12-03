import type { SpotifyAnalysis, SpotifyStream } from "@/lib/spotify-analysis"
import type { YoutubeDashboardData, YoutubeNormalizedRecord } from "@/lib/youtube-analysis"

export interface CsvTablePreview {
  headers: string[]
  rows: string[][]
  totalRows: number
}

function escapeCsvCell(value: string | number | boolean | undefined | null): string {
  const raw = value === undefined || value === null ? "" : String(value)
  if (/[",\r\n]/.test(raw)) {
    return `"${raw.replace(/"/g, '""')}"`
  }
  return raw
}

function buildCsvText(rows: ReadonlyArray<ReadonlyArray<string | number | boolean | undefined | null>>): string {
  return rows.map((row) => row.map(escapeCsvCell).join(",")).join("\r\n")
}

function triggerCsvDownload(filename: string, csvText: string): string {
  const blob = new Blob(["\uFEFF" + csvText], { type: "text/csv;charset=utf-8;" })
  const url = URL.createObjectURL(blob)
  const link = document.createElement("a")
  link.href = url
  link.download = filename
  link.hidden = true
  document.body.appendChild(link)
  link.click()
  link.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
  return filename
}

function toSlug(label: string): string {
  return label.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "recap"
}

export function buildYoutubeSummaryRows(data: YoutubeDashboardData): {
  headers: string[]
  rows: Array<Array<string | number>>
} {
  const headers = ["section", "rank", "name", "secondary", "count", "extra"]
  const rows: Array<Array<string | number>> = [
    ...data.channelCounts.map((channel, index) => [
      "top_channels",
      index + 1,
      channel.name,
      channel.uniqueVideos ? `${channel.uniqueVideos} unique videos` : "",
      channel.count,
      `${((channel.count / Math.max(1, data.stats.totalVideos)) * 100).toFixed(2)}%`,
    ]),
    ...data.topVideos.map((video, index) => [
      "top_videos",
      index + 1,
      video.title,
      video.channel ?? "",
      video.count,
      video.id,
    ]),
    ...(data.monthlyChapters ?? []).map((chapter) => [
      "monthly_activity",
      "",
      chapter.month,
      chapter.topChannel ?? "",
      chapter.count,
      `${chapter.activeDays} active days`,
    ]),
  ]
  return { headers, rows }
}

function formatYoutubeHistoryRow(record: YoutubeNormalizedRecord): string[] {
  const dateObj = new Date(record.timestamp)
  const iso = Number.isNaN(dateObj.getTime()) ? record.time : dateObj.toISOString()
  const localDate = Number.isNaN(dateObj.getTime())
    ? record.time.slice(0, 10)
    : `${dateObj.getFullYear()}-${String(dateObj.getMonth() + 1).padStart(2, "0")}-${String(dateObj.getDate()).padStart(2, "0")}`
  const hourLocal = Number.isNaN(dateObj.getTime()) ? "" : `${String(dateObj.getHours()).padStart(2, "0")}:00`
  return [
    iso,
    localDate,
    hourLocal,
    record.title,
    record.channel ?? "",
    record.id,
    record.isShortsUrl ? "true" : "false",
    record.isYoutubeMusic ? "true" : "false",
  ]
}

export const YOUTUBE_HISTORY_HEADERS = [
  "watched_at_iso",
  "date",
  "hour_local",
  "title",
  "channel",
  "video_url",
  "is_shorts_url",
  "is_youtube_music",
]

export function getYoutubeSummaryPreview(data: YoutubeDashboardData, limit = 5): CsvTablePreview {
  const { headers, rows } = buildYoutubeSummaryRows(data)
  return {
    headers,
    rows: rows.slice(0, limit).map((row) => row.map((cell) => String(cell))),
    totalRows: rows.length,
  }
}

export function getYoutubeHistoryPreview(records: YoutubeNormalizedRecord[], limit = 5): CsvTablePreview {
  const newestFirst = [...records].sort((a, b) => b.timestamp - a.timestamp)
  return {
    headers: YOUTUBE_HISTORY_HEADERS,
    rows: newestFirst.slice(0, limit).map(formatYoutubeHistoryRow),
    totalRows: records.length,
  }
}

export function downloadYoutubeCsv(data: YoutubeDashboardData, periodLabel = "all-time"): string {
  const { headers, rows } = buildYoutubeSummaryRows(data)
  return triggerCsvDownload(`playbackstats-youtube-${toSlug(periodLabel)}-summary.csv`, buildCsvText([headers, ...rows]))
}

export function downloadYoutubeHistoryCsv(records: YoutubeNormalizedRecord[], periodLabel = "all-time"): string {
  const newestFirst = [...records].sort((a, b) => b.timestamp - a.timestamp)
  const rows = [YOUTUBE_HISTORY_HEADERS, ...newestFirst.map(formatYoutubeHistoryRow)]
  return triggerCsvDownload(
    `playbackstats-youtube-${toSlug(periodLabel)}-cleaned-history.csv`,
    buildCsvText(rows),
  )
}

export function buildSpotifySummaryRows(analysis: SpotifyAnalysis): {
  headers: string[]
  rows: Array<Array<string | number>>
} {
  const headers = ["section", "rank", "name", "secondary", "plays", "hours"]
  const rows: Array<Array<string | number>> = [
    ...analysis.topArtists.map((artist, index) => [
      "top_artists",
      index + 1,
      artist.name,
      `${artist.uniqueTracks} tracks`,
      artist.plays,
      artist.hours.toFixed(2),
    ]),
    ...analysis.topTracks.map((track, index) => [
      "top_tracks",
      index + 1,
      track.name,
      track.artist,
      track.plays,
      track.hours.toFixed(2),
    ]),
    ...analysis.monthly.map((item) => [
      "monthly_listening",
      "",
      item.month,
      "",
      item.plays,
      item.hours.toFixed(2),
    ]),
  ]
  return { headers, rows }
}

export const SPOTIFY_HISTORY_HEADERS = [
  "played_at_iso",
  "date",
  "artist",
  "track",
  "album",
  "minutes_played",
  "ms_played",
  "skipped",
  "shuffle",
  "offline",
  "platform",
  "track_uri",
]

function formatSpotifyHistoryRow(stream: SpotifyStream): string[] {
  const dateObj = new Date(stream.timestamp)
  const iso = dateObj.toISOString()
  const localDate = `${dateObj.getFullYear()}-${String(dateObj.getMonth() + 1).padStart(2, "0")}-${String(dateObj.getDate()).padStart(2, "0")}`
  return [
    iso,
    localDate,
    stream.artist,
    stream.track,
    stream.album ?? "",
    (stream.msPlayed / 60_000).toFixed(2),
    String(stream.msPlayed),
    stream.skipped === undefined ? "" : String(stream.skipped),
    stream.shuffle === undefined ? "" : String(stream.shuffle),
    stream.offline === undefined ? "" : String(stream.offline),
    stream.platform ?? "",
    stream.trackUri ?? "",
  ]
}

export function getSpotifySummaryPreview(analysis: SpotifyAnalysis, limit = 5): CsvTablePreview {
  const { headers, rows } = buildSpotifySummaryRows(analysis)
  return {
    headers,
    rows: rows.slice(0, limit).map((row) => row.map((cell) => String(cell))),
    totalRows: rows.length,
  }
}

export function getSpotifyHistoryPreview(streams: SpotifyStream[], limit = 5): CsvTablePreview {
  const newestFirst = [...streams].sort((a, b) => b.timestamp - a.timestamp)
  return {
    headers: SPOTIFY_HISTORY_HEADERS,
    rows: newestFirst.slice(0, limit).map(formatSpotifyHistoryRow),
    totalRows: streams.length,
  }
}

export function downloadSpotifyCsv(analysis: SpotifyAnalysis): string {
  const { headers, rows } = buildSpotifySummaryRows(analysis)
  return triggerCsvDownload(
    `playbackstats-spotify-${toSlug(analysis.range.label)}-summary.csv`,
    buildCsvText([headers, ...rows]),
  )
}

export function downloadSpotifyHistoryCsv(streams: SpotifyStream[], rangeLabel = "all-time"): string {
  const newestFirst = [...streams].sort((a, b) => b.timestamp - a.timestamp)
  const rows = [SPOTIFY_HISTORY_HEADERS, ...newestFirst.map(formatSpotifyHistoryRow)]
  return triggerCsvDownload(
    `playbackstats-spotify-${toSlug(rangeLabel)}-cleaned-history.csv`,
    buildCsvText(rows),
  )
}

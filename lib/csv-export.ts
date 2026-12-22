import type { AppleMusicAnalysis, AppleMusicPlayEvent } from "@/lib/apple-music-analysis"
import type { SpotifyAnalysis, SpotifyStream } from "@/lib/spotify-analysis"
import type { TikTokDashboardData, TikTokWatchRecord } from "@/lib/tiktok-analysis"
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

export function buildTikTokSummaryRows(data: TikTokDashboardData): {
  headers: string[]
  rows: Array<Array<string | number>>
} {
  const headers = ["section", "rank", "name", "secondary", "count", "extra"]
  const rows: Array<Array<string | number>> = [
    ["overview", 1, "Videos Watched", `${data.uniqueVideos} unique videos`, data.totalWatches, `${data.activeDays} active days`],
    ["overview", 2, "Estimated Watch Time", `${data.cutoffSeconds}s session cutoff`, data.estimatedWatchHours, `${data.sessionCount} sessions`],
    ["overview", 3, "Median Swipe Pace (sec)", `${data.quickSkipPct}% <=5s`, data.medianSwipeSec, `mean ${data.meanSwipeSec}s`],
    ...data.topBingeSessions.map((session, index) => [
      "top_binge_sessions",
      index + 1,
      session.localDate,
      `${session.localStartLabel}-${session.localEndLabel}`,
      session.videos,
      `~${session.estimatedMinutes} min`,
    ]),
    ...data.topSearches.map((item, index) => [
      "top_searches",
      index + 1,
      item.term,
      "",
      item.count,
      "",
    ]),
    ...data.topRewatches.map((item, index) => [
      "top_rewatches",
      index + 1,
      item.videoId,
      item.pubDate ? `pub ${item.pubDate}` : "",
      item.count,
      item.shareUrl,
    ]),
  ]
  return { headers, rows }
}

const TIKTOK_HISTORY_HEADERS = ["watched_at_utc", "local_date", "video_id", "share_url"]

function formatTikTokHistoryRow(record: TikTokWatchRecord): string[] {
  const dateObj = new Date(record.timestamp)
  const iso = dateObj.toISOString()
  const localDate = `${dateObj.getFullYear()}-${String(dateObj.getMonth() + 1).padStart(2, "0")}-${String(dateObj.getDate()).padStart(2, "0")}`
  return [iso, localDate, record.videoId ?? "", record.link]
}

export function getTikTokSummaryPreview(data: TikTokDashboardData, limit = 5): CsvTablePreview {
  const { headers, rows } = buildTikTokSummaryRows(data)
  return {
    headers,
    rows: rows.slice(0, limit).map((row) => row.map((cell) => String(cell))),
    totalRows: rows.length,
  }
}

export function getTikTokHistoryPreview(watches: TikTokWatchRecord[], limit = 5): CsvTablePreview {
  const newestFirst = [...watches].sort((a, b) => b.timestamp - a.timestamp)
  return {
    headers: TIKTOK_HISTORY_HEADERS,
    rows: newestFirst.slice(0, limit).map(formatTikTokHistoryRow),
    totalRows: watches.length,
  }
}

export function downloadTikTokCsv(data: TikTokDashboardData, rangeLabel = "all-time"): string {
  const { headers, rows } = buildTikTokSummaryRows(data)
  return triggerCsvDownload(
    `playbackstats-tiktok-${toSlug(rangeLabel)}-summary.csv`,
    buildCsvText([headers, ...rows]),
  )
}

export function downloadTikTokHistoryCsv(watches: TikTokWatchRecord[], rangeLabel = "all-time"): string {
  const newestFirst = [...watches].sort((a, b) => b.timestamp - a.timestamp)
  const rows = [TIKTOK_HISTORY_HEADERS, ...newestFirst.map(formatTikTokHistoryRow)]
  return triggerCsvDownload(
    `playbackstats-tiktok-${toSlug(rangeLabel)}-cleaned-history.csv`,
    buildCsvText(rows),
  )
}

export function buildAppleMusicSummaryRows(analysis: AppleMusicAnalysis): {
  headers: string[]
  rows: Array<Array<string | number>>
} {
  const headers = ["section", "rank", "name", "secondary", "hours", "plays", "extra"]
  const rows: Array<Array<string | number>> = [
    [
      "overview",
      1,
      "Total Listening Time",
      `${analysis.activeDays} active days`,
      analysis.totalHours,
      analysis.qualifiedPlays,
      `${analysis.endReasons.naturalEnd.pct}% completed`,
    ],
    ...analysis.topArtists.slice(0, 50).map((artist, index) => [
      "top_artists",
      index + 1,
      artist.name,
      `${artist.uniqueTracks} tracks`,
      artist.hours,
      artist.plays,
      `${artist.sharePct}% share`,
    ]),
    ...analysis.topTracks.slice(0, 50).map((track, index) => [
      "top_tracks",
      index + 1,
      track.songName,
      track.artistName,
      track.hours,
      track.plays,
      `${track.completionPct}% completed`,
    ]),
    ...analysis.topAlbums.slice(0, 20).map((album, index) => [
      "top_albums",
      index + 1,
      album.albumName,
      album.artistName,
      album.hours,
      album.plays,
      "",
    ]),
  ]
  return { headers, rows }
}

const APPLE_MUSIC_HISTORY_HEADERS = [
  "played_at_utc",
  "local_date",
  "artist",
  "song",
  "album",
  "duration_sec",
  "end_reason",
  "device",
]

function formatAppleMusicHistoryRow(play: AppleMusicPlayEvent): string[] {
  return [
    new Date(play.timestamp).toISOString(),
    play.localDate,
    play.artistName,
    play.songName,
    play.albumName,
    String(Math.round(play.durationMs / 1000)),
    play.endReason,
    play.device,
  ]
}

export function getAppleMusicSummaryPreview(analysis: AppleMusicAnalysis, limit = 5): CsvTablePreview {
  const { headers, rows } = buildAppleMusicSummaryRows(analysis)
  return {
    headers,
    rows: rows.slice(0, limit).map((row) => row.map((cell) => String(cell))),
    totalRows: rows.length,
  }
}

export function getAppleMusicHistoryPreview(plays: AppleMusicPlayEvent[], limit = 5): CsvTablePreview {
  const newestFirst = [...plays].sort((a, b) => b.timestamp - a.timestamp)
  return {
    headers: APPLE_MUSIC_HISTORY_HEADERS,
    rows: newestFirst.slice(0, limit).map(formatAppleMusicHistoryRow),
    totalRows: plays.length,
  }
}

export function downloadAppleMusicCsv(analysis: AppleMusicAnalysis, rangeLabel = "all-time"): string {
  const { headers, rows } = buildAppleMusicSummaryRows(analysis)
  return triggerCsvDownload(
    `playbackstats-apple-music-${toSlug(rangeLabel)}-summary.csv`,
    buildCsvText([headers, ...rows]),
  )
}

export function downloadAppleMusicHistoryCsv(plays: AppleMusicPlayEvent[], rangeLabel = "all-time"): string {
  const newestFirst = [...plays].sort((a, b) => b.timestamp - a.timestamp)
  const rows = [APPLE_MUSIC_HISTORY_HEADERS, ...newestFirst.map(formatAppleMusicHistoryRow)]
  return triggerCsvDownload(
    `playbackstats-apple-music-${toSlug(rangeLabel)}-cleaned-history.csv`,
    buildCsvText(rows),
  )
}

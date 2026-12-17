import assert from "node:assert/strict"
import test from "node:test"

import {
  DEFAULT_YOUTUBE_FILTERS,
  analyzeYoutubeDataset,
  cleanYoutubeMusicArtistName,
  getYoutubeMusicAvailableYears,
  normalizeYoutubeHistory,
  parseYoutubePeriodParam,
} from "../lib/youtube-analysis.ts"
import { buildYoutubeShareCardData } from "../lib/youtube-share-card.ts"
import {
  extractYoutubeVideoId,
  getSafeYoutubeExternalUrl,
  getYoutubeThumbnailUrl,
} from "../lib/youtube-thumbnails.ts"

const sampleRecords = [
  {
    header: "YouTube",
    title: "Watched Systems Design Deep Dive",
    titleUrl: "https://www.youtube.com/watch?v=vid-1",
    subtitles: [{ name: "Core Engineering" }],
    time: "2026-06-15T14:00:00.000Z",
    products: ["YouTube"],
  },
  {
    header: "YouTube",
    title: "Watched Systems Design Deep Dive",
    titleUrl: "https://www.youtube.com/watch?v=vid-1",
    subtitles: [{ name: "Core Engineering" }],
    time: "2025-02-10T10:00:00.000Z",
    products: ["YouTube"],
  },
  {
    header: "YouTube Music",
    title: "Watched Midnight Track",
    titleUrl: "https://music.youtube.com/watch?v=music-1",
    subtitles: [{ name: "Artist A - Topic" }],
    time: "2026-06-16T09:00:00.000Z",
    products: ["YouTube"],
  },
  {
    header: "YouTube",
    title: "Watched Synth Wave",
    titleUrl: "https://www.youtube.com/watch?v=music-2",
    subtitles: [{ name: "Artist B - Topic" }],
    time: "2025-09-01T11:00:00.000Z",
    products: ["YouTube Music"],
  },
  {
    header: "YouTube",
    title: "Watched Promo Ad Spot",
    titleUrl: "https://www.youtube.com/watch?v=ad-1",
    time: "2026-06-17T12:00:00.000Z",
    details: [{ name: "From Google Ads" }],
    products: ["YouTube"],
  },
  {
    header: "YouTube",
    title: "Visited https://example.com/offer",
    titleUrl: "https://www.google.com/url?q=https://example.com/offer",
    time: "2026-06-17T12:05:00.000Z",
    products: ["YouTube"],
  },
  {
    header: "YouTube",
    title: "Viewed Community update",
    titleUrl: "https://www.youtube.com/post/UgkxExample",
    subtitles: [{ name: "Core Engineering" }],
    time: "2026-06-18T12:00:00.000Z",
    products: ["YouTube"],
  },
  {
    header: "YouTube",
    title: "Played Table Tennis",
    titleUrl: "https://www.youtube.com/playables/UgkxPlayable",
    time: "2026-06-18T13:00:00.000Z",
    products: ["YouTube"],
  },
  {
    header: "YouTube",
    title: "Watched Explicit Short Link",
    titleUrl: "https://www.youtube.com/shorts/short-1",
    subtitles: [{ name: "Quick Clips" }],
    time: "2026-06-19T12:00:00.000Z",
    products: ["YouTube"],
  },
  {
    header: "YouTube",
    title: "Watched a video that has been removed",
    time: "2026-06-20T12:00:00.000Z",
    products: ["YouTube"],
  },
]

test("normalizeYoutubeHistory classifies YouTube Music, Ads, non-video, Shorts URLs, and cleans Watched prefix", () => {
  const dataset = normalizeYoutubeHistory(sampleRecords)

  assert.equal(dataset.summary.totalRecords, 10)
  assert.equal(dataset.summary.youtubeMusicCount, 2)
  assert.equal(dataset.summary.adAndNonVideoCount, 4)
  assert.equal(dataset.summary.shortsUrlCount, 1)
  assert.deepEqual(dataset.summary.availableYears, [2026, 2025])

  assert.equal(dataset.records[0].title, "Systems Design Deep Dive")
  assert.equal(dataset.records[9].title, "Watched a video that has been removed")
})

test("normalizeYoutubeHistory handles Japanese Takeout titles and Google Ads details", () => {
  const dataset = normalizeYoutubeHistory([
    {
      header: "YouTube",
      title: "東京ドライブ Vlog を視聴しました",
      titleUrl: "https://www.youtube.com/watch?v=jp-vid-1",
      subtitles: [{ name: "Tokyo Channel" }],
      time: "2026-06-21T12:00:00.000Z",
      products: ["YouTube"],
    },
    {
      header: "YouTube",
      title: "プロモーション動画 を視聴しました",
      titleUrl: "https://www.youtube.com/watch?v=jp-ad-1",
      time: "2026-06-21T12:05:00.000Z",
      details: [{ name: "Google 広告より" }],
      products: ["YouTube"],
    },
    {
      header: "YouTube",
      title: "削除された動画を視聴しました",
      time: "2026-06-21T12:10:00.000Z",
      products: ["YouTube"],
    },
  ])

  assert.equal(dataset.records[0].title, "東京ドライブ Vlog")
  assert.equal(dataset.records[1].isAd, true)
  assert.equal(dataset.summary.adAndNonVideoCount, 1)
  assert.equal(dataset.records[2].title, "削除された動画を視聴しました")
})

test("analyzeYoutubeDataset filters by period and exclusion toggles accurately", () => {
  const dataset = normalizeYoutubeHistory(sampleRecords)

  const defaultResult = analyzeYoutubeDataset(dataset, DEFAULT_YOUTUBE_FILTERS)
  assert.equal(defaultResult.data?.stats.totalVideos, 6)
  assert.equal(defaultResult.excludedCount, 4)

  const year2026NoMusic = analyzeYoutubeDataset(dataset, {
    range: "year:2026",
    excludeYoutubeMusic: true,
    excludeAdsAndNonVideo: true,
    excludeShortsUrl: true,
  })
  assert.equal(year2026NoMusic.counts.totalInRange, 8)
  assert.equal(year2026NoMusic.counts.youtubeMusicCount, 1)
  assert.equal(year2026NoMusic.counts.adAndNonVideoCount, 4)
  assert.equal(year2026NoMusic.counts.shortsUrlCount, 1)
  assert.equal(year2026NoMusic.data?.stats.totalVideos, 2)
  assert.equal(year2026NoMusic.excludedCount, 6)

  const last12Months = analyzeYoutubeDataset(dataset, {
    range: "last12Months",
    excludeAdsAndNonVideo: true,
  })
  // Latest record is 2026-06-20, so 2025-09-01 is inside the latest 12 months while 2025-02-10 is excluded.
  assert.equal(last12Months.data?.stats.totalVideos, 5)
})

test("analyzeYoutubeDataset returns null data without throwing when filters exclude all records", () => {
  const musicOnlyDataset = normalizeYoutubeHistory([sampleRecords[2]])
  const result = analyzeYoutubeDataset(musicOnlyDataset, { excludeYoutubeMusic: true })

  assert.equal(result.data, null)
  assert.equal(result.excludedCount, 1)
  assert.equal(result.counts.youtubeMusicCount, 1)
})

test("parseYoutubePeriodParam resolves valid years and falls back to all", () => {
  assert.equal(parseYoutubePeriodParam("2026", [2026, 2025]), "year:2026")
  assert.equal(parseYoutubePeriodParam("year:2025", [2026, 2025]), "year:2025")
  assert.equal(parseYoutubePeriodParam("last12Months", [2026, 2025]), "last12Months")
  assert.equal(parseYoutubePeriodParam("2020", [2026, 2025]), "all")
  assert.equal(parseYoutubePeriodParam(null, [2026, 2025]), "all")
})

test("share card caption adapts to selected period label", () => {
  const dataset = normalizeYoutubeHistory(sampleRecords)
  const analysis = analyzeYoutubeDataset(dataset, { range: "year:2026", excludeAdsAndNonVideo: true })
  assert.ok(analysis.data)

  const yearlyCard = buildYoutubeShareCardData({
    stats: analysis.data.stats,
    advancedStats: analysis.data.advancedStats,
    channelCounts: analysis.data.channelCounts,
    periodLabel: "2026",
  })
  assert.equal(yearlyCard.viewsCaption, "watch events in 2026")

  const allTimeCard = buildYoutubeShareCardData({
    stats: analysis.data.stats,
    advancedStats: analysis.data.advancedStats,
    channelCounts: analysis.data.channelCounts,
  })
  assert.equal(allTimeCard.viewsCaption, "watch events in my history")
})

test("analyzeYoutubeDataset computes monthly chapters, 7x24 weekdayHours, bookends, and year-over-year comparison", () => {
  const dataset = normalizeYoutubeHistory(sampleRecords)
  const analysis = analyzeYoutubeDataset(dataset, {
    range: "year:2026",
    excludeAdsAndNonVideo: true,
  })
  assert.ok(analysis.data)

  assert.equal(analysis.data.monthlyChapters?.length, 1)
  assert.equal(analysis.data.monthlyChapters?.[0].month, "2026-06")
  assert.equal(analysis.data.monthlyChapters?.[0].count, 4)
  assert.equal(analysis.data.weekdayHours?.length, 168)
  assert.equal(analysis.data.advancedStats.activeDays, 4)
  assert.equal(analysis.data.advancedStats.firstVideo.title, "Systems Design Deep Dive")
  assert.equal(analysis.data.advancedStats.latestVideo?.title, "Watched a video that has been removed")
  assert.equal(analysis.data.comparison?.label, "2025")
  assert.equal(analysis.data.comparison?.totalVideosChange, 100)
})

test("youtube thumbnail helper extracts valid 11-character video IDs and rejects placeholders", () => {
  assert.equal(
    extractYoutubeVideoId("https://www.youtube.com/watch?v=dQw4w9WgXcQ"),
    "dQw4w9WgXcQ",
  )
  assert.equal(
    extractYoutubeVideoId("https://music.youtube.com/watch?v=abcDEF123_-&list=RD1"),
    "abcDEF123_-",
  )
  assert.equal(
    extractYoutubeVideoId("https://www.youtube.com/shorts/9bZkp7q19f0?feature=share"),
    "9bZkp7q19f0",
  )
  assert.equal(extractYoutubeVideoId("https://youtu.be/jNQXAC9IVRw"), "jNQXAC9IVRw")
  assert.equal(extractYoutubeVideoId("missing-url:test::channel"), null)
  assert.equal(extractYoutubeVideoId("https://example.com/watch?v=dQw4w9WgXcQ"), null)
  assert.equal(
    getYoutubeThumbnailUrl("https://www.youtube.com/watch?v=dQw4w9WgXcQ"),
    "https://i.ytimg.com/vi/dQw4w9WgXcQ/mqdefault.jpg",
  )
  assert.equal(getSafeYoutubeExternalUrl("missing-url:foo"), null)
  assert.equal(getSafeYoutubeExternalUrl("https://www.youtube.com/watch?v="), null)
  assert.equal(getSafeYoutubeExternalUrl("https://www.youtube.com/post/UgkxWWCwGWydiM"), null)
  assert.equal(
    getSafeYoutubeExternalUrl("https://www.youtube.com/watch?v=dQw4w9WgXcQ"),
    "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
  )

  const multilingual = normalizeYoutubeHistory([
    {
      title: "Просмотрено видео System Design",
      titleUrl: "https://www.youtube.com/watch?v=abc12345678",
      time: "2026-11-01T10:00:00.000Z",
    },
    {
      title: "Vous avez regardé French Documentary",
      titleUrl: "https://www.youtube.com/watch?v=def12345678",
      time: "2026-11-02T10:00:00.000Z",
    },
    {
      title: "تمت مشاهدة Arabic Session",
      titleUrl: "https://www.youtube.com/watch?v=ghi12345678",
      time: "2026-11-03T10:00:00.000Z",
    },
  ])
  assert.deepEqual(
    multilingual.records.map((record) => record.title),
    ["System Design", "French Documentary", "Arabic Session"],
  )
})

test("YouTube Music filtering isolates music records and cleans '- Topic' artist names", () => {
  assert.equal(cleanYoutubeMusicArtistName("YOASOBI - Topic"), "YOASOBI")
  assert.equal(cleanYoutubeMusicArtistName("Deserts Xuan   - Topic"), "Deserts Xuan")
  assert.equal(cleanYoutubeMusicArtistName("Fred again.."), "Fred again..")

  const dataset = normalizeYoutubeHistory([
    {
      header: "YouTube",
      title: "Watched Regular Vlog",
      titleUrl: "https://www.youtube.com/watch?v=vlog1234567",
      subtitles: [{ name: "Daily Vlogs" }],
      time: "2024-05-01T12:00:00.000Z",
    },
    {
      header: "YouTube Music",
      title: "Watched Idol",
      titleUrl: "https://music.youtube.com/watch?v=ZRtdQ81jPUQ",
      subtitles: [{ name: "YOASOBI - Topic" }],
      time: "2026-11-10T23:00:00.000Z",
    },
    {
      header: "YouTube Music",
      title: "Watched Racing into the Night",
      titleUrl: "https://music.youtube.com/watch?v=x8VYWazR5mE",
      subtitles: [{ name: "YOASOBI" }],
      time: "2026-11-11T23:15:00.000Z",
    },
    {
      header: "YouTube Music",
      title: "Watched Shinunoga E-Wa",
      titleUrl: "https://music.youtube.com/watch?v=3zh9Wb1KuW8",
      subtitles: [{ name: "Fujii Kaze   - Topic" }],
      time: "2025-08-03T21:00:00.000Z",
    },
  ])

  assert.deepEqual(getYoutubeMusicAvailableYears(dataset), [2026, 2025])

  const musicOnly = analyzeYoutubeDataset(dataset, {
    range: "all",
    onlyYoutubeMusic: true,
    normalizeMusicArtists: true,
    excludeAdsAndNonVideo: true,
  })

  assert.ok(musicOnly.data)
  assert.equal(musicOnly.data.stats.totalVideos, 3)
  assert.equal(musicOnly.data.stats.uniqueChannels, 2)
  assert.deepEqual(
    musicOnly.data.channelCounts.map((artist) => ({ name: artist.name, count: artist.count })),
    [
      { name: "YOASOBI", count: 2 },
      { name: "Fujii Kaze", count: 1 },
    ],
  )
})

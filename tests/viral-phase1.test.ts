import assert from "node:assert/strict"
import test from "node:test"

import {
  computeOrbitLayout,
  buildOrbitSharePostText,
  getOrbitBrandUrl,
  getOrbitQrTargetUrl,
  getSelectableOrbitThemes,
  isFreeOrbitConfig,
} from "../lib/orbit-layout.ts"
import { isTrustedAvatarImageUrl, orbitSnapshotPayloadSchema } from "../lib/viral-schema.ts"
import {
  createSharedSnapshot,
  deleteSharedSnapshot,
  getSharedSnapshot,
  recordAndComputeBenchmarks,
} from "../lib/viral-store.ts"
import { analyzeYoutubeDataset, extractYoutubeChannelId, normalizeYoutubeHistory } from "../lib/youtube-analysis.ts"
import { parseYoutubeHtml } from "../lib/youtube-html-parser.ts"

test("YouTube JSON and HTML parsers preserve channelId and channelUrl locally", () => {
  assert.equal(
    extractYoutubeChannelId("https://www.youtube.com/channel/UCBJycsmduvYEL83R_U4JriQ"),
    "UCBJycsmduvYEL83R_U4JriQ",
  )

  const dataset = normalizeYoutubeHistory([
    {
      header: "YouTube",
      title: "Watched Test Video",
      titleUrl: "https://www.youtube.com/watch?v=ePdbL4565B4",
      subtitles: [
        {
          name: "Marques Brownlee",
          url: "https://www.youtube.com/channel/UCBJycsmduvYEL83R_U4JriQ",
        },
      ],
      time: "2026-05-01T23:10:00.000Z",
    },
  ])

  const analyzed = analyzeYoutubeDataset(dataset)
  assert.equal(analyzed.data?.channelCounts[0]?.channelId, "UCBJycsmduvYEL83R_U4JriQ")
  assert.equal(
    analyzed.data?.channelCounts[0]?.channelUrl,
    "https://www.youtube.com/channel/UCBJycsmduvYEL83R_U4JriQ",
  )

  const html = `
    <div class="outer-cell mdl-cell mdl-cell--12-col mdl-shadow--2dp">
      <div class="header-cell mdl-cell mdl-cell--12-col"><p class="mdl-typography--title">YouTube<br></p></div>
      <div class="content-cell mdl-cell mdl-cell--6-col mdl-typography--body-1">
        Watched&nbsp;<a href="https://www.youtube.com/watch?v=pTn6Ewhb27k">Speed Of Light</a><br>
        <a href="https://www.youtube.com/channel/UCHnyfMqiRRG1u-2MsSQLbXA">Veritasium</a><br>
        May 1, 2026, 11:15:00 PM UTC
      </div>
    </div>
  `
  const parsedHtml = parseYoutubeHtml(html)
  const htmlDataset = normalizeYoutubeHistory(parsedHtml.records)
  const htmlAnalyzed = analyzeYoutubeDataset(htmlDataset)
  assert.equal(htmlAnalyzed.data?.channelCounts[0]?.channelId, "UCHnyfMqiRRG1u-2MsSQLbXA")
})

test("Orbit layout geometry and clean share caption avoid wrong @mentions and duplicate #1", () => {
  const items = Array.from({ length: 24 }, (_, idx) => ({
    rank: idx + 1,
    name: `Creator ${idx + 1}`,
    metricLabel: `${100 - idx} views`,
    handle: idx < 3 ? `@creator${idx + 1}` : undefined,
  }))

  const layout8 = computeOrbitLayout({
    items,
    ringSize: 8,
    centerX: 600,
    centerY: 600,
    maxRadius: 420,
  })
  assert.equal(layout8.rings.length, 1)
  assert.equal(layout8.nodes.length, 8)
  assert.ok(layout8.nodes[0].radius > layout8.nodes[1].radius)

  const layout24 = computeOrbitLayout({
    items,
    ringSize: 24,
    centerX: 600,
    centerY: 600,
    maxRadius: 420,
  })
  assert.equal(layout24.rings.length, 2)
  assert.equal(layout24.nodes.length, 24)

  const caption = buildOrbitSharePostText({
    platform: "youtube",
    periodLabel: "2026",
    items,
    shareUrl: "https://playbackstats.com/s/test1234",
  })
  assert.match(caption, /#1 Creator 1/)
  assert.match(caption, /Inner ring: Creator 2 · Creator 3/)
  assert.doesNotMatch(caption, /@creator/)
  assert.match(caption, /https:\/\/playbackstats\.com\/s\/test1234/)
})

test("Trusted avatar URL allowlist blocks untrusted hosts", () => {
  assert.equal(
    isTrustedAvatarImageUrl("https://yt3.googleusercontent.com/abc=s240-c-k-c0x00ffffff-no-rj"),
    true,
  )
  assert.equal(
    isTrustedAvatarImageUrl("https://cdn-images.dzcdn.net/images/artist/123/250x250.jpg"),
    true,
  )
  assert.equal(
    isTrustedAvatarImageUrl("https://is1-ssl.mzstatic.com/image/thumb/Music126/v4/a/b/c/600x600bb.jpg"),
    true,
  )
  assert.equal(isTrustedAvatarImageUrl("http://yt3.googleusercontent.com/abc.jpg"), false)
  assert.equal(isTrustedAvatarImageUrl("https://evil.example.com/avatar.jpg"), false)
})

test("Shared snapshot lifecycle (create, read with views, delete with token)", async () => {
  const payload = orbitSnapshotPayloadSchema.parse({
    platform: "youtube",
    displayName: "Alex",
    periodLabel: "2026",
    ringSize: 8,
    theme: "cosmos",
    heroMetric: "1,450",
    heroLabel: "watch events",
    archetypeTitle: "Night Owl",
    items: [
      {
        rank: 1,
        name: "Veritasium",
        metricLabel: "180 views",
        handle: "@veritasium",
        channelId: "UCHnyfMqiRRG1u-2MsSQLbXA",
      },
    ],
  })

  const created = await createSharedSnapshot(null, payload)
  assert.match(created.slug, /^[a-z0-9]{8}$/)

  const fetched = await getSharedSnapshot(null, created.slug, { incrementView: true })
  assert.equal(fetched?.payload.displayName, "Alex")
  assert.equal(fetched?.viewCount, 1)

  const badDelete = await deleteSharedSnapshot(null, created.slug, "wrong-token")
  assert.equal(badDelete, false)

  const goodDelete = await deleteSharedSnapshot(null, created.slug, created.deleteToken)
  assert.equal(goodDelete, true)

  const afterDelete = await getSharedSnapshot(null, created.slug)
  assert.equal(afterDelete, null)
})

test("Global percentile engine produces monotonic ranks without raw history", async () => {
  const low = await recordAndComputeBenchmarks(null, {
    platform: "youtube",
    submitAnonymous: false,
    metrics: { nightOwlPct: 10, longestStreak: 8, dailyAverage: 2 },
  })
  const high = await recordAndComputeBenchmarks(null, {
    platform: "youtube",
    submitAnonymous: false,
    metrics: { nightOwlPct: 62, longestStreak: 120, dailyAverage: 24 },
  })

  assert.equal(low.badges.length, 3)
  assert.equal(high.badges.length, 3)
  assert.ok(high.badges[0].percentile > low.badges[0].percentile)
  assert.ok(high.highlight !== null)

  const am = await recordAndComputeBenchmarks(null, {
    platform: "apple-music",
    submitAnonymous: false,
    metrics: { totalHours: 420, completionPct: 84, longestStreak: 95 },
  })
  assert.equal(am.badges.length, 3)
  assert.ok(am.highlight && am.highlight.percentile >= 70)

  const top12Caption = buildOrbitSharePostText({
    platform: "apple-music",
    layout: "top12",
    periodLabel: "2026",
    items: [
      { rank: 1, name: "熊猫大G-怕死流塞恩", metricLabel: "88.2 hr" },
      { rank: 2, name: "影视飓风", metricLabel: "41.0 hr" },
    ],
  })
  assert.match(top12Caption, /My 2026 Apple Music Top 12/)
  assert.match(top12Caption, /#1 熊猫大G-怕死流塞恩/)
  assert.match(top12Caption, /Inner ring: 影视飓风/)
})

test("Orbit brand URL includes platform paths and Plus gating covers Pro themes, Top 50, and watermark removal", () => {
  assert.equal(getOrbitBrandUrl("youtube"), "playbackstats.com")
  assert.equal(getOrbitBrandUrl("spotify"), "playbackstats.com/spotify")
  assert.equal(getOrbitBrandUrl("apple-music"), "playbackstats.com/apple-music")
  assert.equal(getOrbitBrandUrl("youtube-music"), "playbackstats.com/youtube-music")

  assert.equal(getOrbitQrTargetUrl("youtube"), "https://playbackstats.com?r=qr")
  assert.equal(getOrbitQrTargetUrl("spotify"), "https://playbackstats.com/spotify?r=qr")
  assert.equal(
    getOrbitQrTargetUrl("youtube", "playbackstats.com/s/au9t92qv"),
    "https://playbackstats.com/s/au9t92qv?r=qr",
  )

  // Default theme + Top 8/24 or Top 12 with watermark stays 100% free
  assert.equal(
    isFreeOrbitConfig({ platform: "youtube", layout: "orbit", ringSize: 24, theme: "cosmos", hideWatermark: false }),
    true,
  )
  assert.equal(
    isFreeOrbitConfig({ platform: "spotify", layout: "top12", ringSize: 24, theme: "emerald", hideWatermark: false }),
    true,
  )

  // Alternate Pro themes, 9:16 Story layout, Top 50, and watermark removal require Plus
  assert.deepEqual(getSelectableOrbitThemes("spotify"), ["emerald", "paper", "vinyl", "acid"])
  assert.deepEqual(getSelectableOrbitThemes("youtube"), ["cosmos", "paper", "vinyl", "acid"])

  for (const proTheme of ["paper", "vinyl", "acid", "midnight"] as const) {
    assert.equal(
      isFreeOrbitConfig({ platform: "youtube", layout: "orbit", ringSize: 24, theme: proTheme, hideWatermark: false }),
      false,
    )
  }
  assert.equal(
    isFreeOrbitConfig({ platform: "spotify", layout: "story916", ringSize: 24, theme: "emerald", hideWatermark: false }),
    false,
  )
  assert.equal(
    isFreeOrbitConfig({ platform: "youtube", layout: "orbit", ringSize: 50, theme: "cosmos", hideWatermark: false }),
    false,
  )
  assert.equal(
    isFreeOrbitConfig({ platform: "youtube", layout: "orbit", ringSize: 24, theme: "cosmos", hideWatermark: true }),
    false,
  )

  // Shared snapshot schema accepts new story916 layout and paper/vinyl/acid themes + legacy themes
  const storyPayload = orbitSnapshotPayloadSchema.parse({
    platform: "spotify",
    layout: "story916",
    displayName: "Alex",
    periodLabel: "2026",
    ringSize: 24,
    theme: "paper",
    heroMetric: "1,842 hr",
    heroLabel: "listening time",
    archetypeTitle: "Night Owl",
    items: [{ rank: 1, name: "Fred again..", metricLabel: "148 hr" }],
  })
  assert.equal(storyPayload.layout, "story916")
  assert.equal(storyPayload.theme, "paper")
  assert.match(
    buildOrbitSharePostText({ platform: "spotify", layout: "story916", periodLabel: "2026", items: storyPayload.items }),
    /My 2026 Spotify Artist Circle Story/,
  )
})

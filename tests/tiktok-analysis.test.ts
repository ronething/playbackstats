import assert from "node:assert/strict"
import test from "node:test"
import { zipSync, strToU8 } from "fflate"

import {
  analyzeTikTokDataset,
  decodeTikTokSnowflakeSec,
  parseTikTokUtcTimestamp,
} from "../lib/tiktok-analysis.ts"
import {
  TikTokImportError,
  mergeParsedTikTokExports,
  parseTikTokExportObject,
  processTikTokFileBatch,
} from "../lib/tiktok-import.ts"
import { createSampleTikTokDataset } from "../lib/tiktok-sample-datasets.ts"
import { buildTikTokShareCardModel } from "../lib/tiktok-share-card.ts"

test("parseTikTokUtcTimestamp enforces UTC when trailing Z is missing", () => {
  const ts = parseTikTokUtcTimestamp("2026-12-17 08:29:35")
  assert.equal(ts, Date.UTC(2026, 11, 17, 8, 29, 35))
})

test("decodeTikTokSnowflakeSec decodes 64-bit IDs accurately with BigInt", () => {
  // 2023-07-14T10:15:00Z = 1689329700
  const expectedSec = 1_689_329_700
  const id = ((BigInt(expectedSec) << BigInt(32)) | BigInt(0x12345678)).toString()
  assert.equal(decodeTikTokSnowflakeSec(id), expectedSec)
  assert.equal(decodeTikTokSnowflakeSec("not-an-id"), null)
})

test("parseTikTokExportObject handles 2026 schema, legacy schema, and strict PII allowlist", () => {
  const modernized = parseTikTokExportObject({
    "Profile And Settings": {
      "Profile Info": {
        ProfileMap: {
          emailAddress: "secret@example.com",
          telephoneNumber: "+15551234567",
          birthDate: "1990-01-01",
          userName: "private_handle",
        },
      },
      Following: { Following: [{ Date: "2026-01-01 00:00:00", UserName: "creator_a" }] },
    },
    "Your Activity": {
      "Watch History": {
        VideoList: [
          { Date: "2026-10-14 09:00:00", Link: "https://www.tiktokv.com/share/video/7679234095653670158/" },
          { Date: "2026-10-14 09:00:07", Link: "https://www.tiktokv.com/share/video/7695707244322639112/" },
        ],
      },
      Searches: {
        SearchList: [{ Date: "2026-10-14 09:01:00", SearchTerm: "ai video prompt" }],
      },
      "Login History": {
        LoginHistoryList: [{ Date: "2026-10-14 08:55:00", IP: "203.0.113.42" }],
      },
      Status: {
        "Status List": [{ IDFA: "AAA-111-BBB", GAID: "CCC-222-DDD", UID: "999999" }],
      },
      "Share History": { ShareHistoryList: null },
      Hashtag: { HashtagList: [{ HashtagName: "playbackstats" }] },
    },
    "Likes and Favorites": {
      "Like List": {
        ItemFavoriteList: [
          // Pre-window throwback like (must NOT create negative time-to-like!)
          { date: "2025-04-20 08:00:00", link: "https://www.tiktokv.com/share/video/7679234095653670158/" },
        ],
      },
    },
    Comment: { Comments: { CommentsList: [] } },
    Post: {
      Posts: {
        VideoList: [
          { Date: "2026-08-28 00:00:00", Link: "https://v16m-default.tiktokcdn.com/signed-secret-url" },
        ],
      },
    },
    "Tako Chat History": { Conversations: [{ Content: "private ai chat message" }] },
  })

  const legacy = parseTikTokExportObject({
    Activity: {
      "Video Browsing History": {
        VideoList: [
          // Duplicate of modernized entry + 1 older entry
          { Date: "2026-10-14 09:00:00", Link: "https://www.tiktokv.com/share/video/7679234095653670158/" },
          { Date: "2026-05-01 14:00:00", Link: "https://www.tiktokv.com/share/video/7501573455091862826/" },
        ],
      },
    },
  })

  const merged = mergeParsedTikTokExports([modernized, legacy], {
    sourceFiles: ["part1.zip", "part2.zip"],
    ignoredFiles: 0,
  })

  assert.equal(merged.watchHistory.length, 3)
  assert.equal(merged.duplicateWatchesRemoved, 1)
  assert.equal(merged.schemaVariant, "merged")
  assert.equal(merged.searches.length, 1)
  assert.equal(merged.hashtags[0], "#playbackstats")

  // Verify zero PII strings leaked into serialized dataset
  const serialized = JSON.stringify(merged)
  assert.doesNotMatch(serialized, /secret@example\.com|15551234567|203\.0\.113\.42|AAA-111-BBB|private ai chat|signed-secret-url/)

  // Analyze with UTC+8 offset -> 09:00 UTC becomes 17:00 local; pre-window like becomes throwback rewatch
  const { data } = analyzeTikTokDataset(merged, { timezoneOffsetMinutes: 480, cutoffSeconds: 300 })
  assert.ok(data)
  assert.equal(data.peakHour, 17)
  assert.equal(data.medianTimeToLikeSec, null)
  assert.equal(data.throwbackRewatchCount, 1)
  assert.equal(data.engagementMode, "silent")
})

test("processTikTokFileBatch rejects TXT exports and wrong-platform files with clear errors", async () => {
  const txtBlob = new Blob(["Video Browsing History:\n2026-12-17"], { type: "text/plain" })
  await assert.rejects(
    () =>
      processTikTokFileBatch({
        files: [{ name: "user_data_tiktok.txt", size: txtBlob.size, file: txtBlob }],
      }),
    (err: unknown) => err instanceof TikTokImportError && err.code === "txt_export_not_supported",
  )

  const ytBlob = new Blob(
    [JSON.stringify([{ header: "YouTube", title: "Watched Foo", titleUrl: "https://www.youtube.com/watch?v=abc" }])],
    { type: "application/json" },
  )
  await assert.rejects(
    () =>
      processTikTokFileBatch({
        files: [{ name: "watch-history.json", size: ytBlob.size, file: ytBlob }],
      }),
    (err: unknown) => err instanceof TikTokImportError && err.reason === "youtube_export",
  )
})

test("Dual synthetic samples exercise both Social Emoji DNA and Adaptive Ghost Mode", () => {
  const heavy = createSampleTikTokDataset("heavy")
  const heavyResult = analyzeTikTokDataset(heavy, { timezoneOffsetMinutes: 0, cutoffSeconds: 300 })
  assert.ok(heavyResult.data)
  assert.equal(heavyResult.data.engagementMode, "social")
  assert.ok(heavyResult.data.totalComments > 50)
  assert.ok(heavyResult.data.topEmojis.length > 0)
  assert.ok(heavyResult.data.medianTimeToLikeSec !== null && heavyResult.data.medianTimeToLikeSec >= 0)

  const cut180 = analyzeTikTokDataset(heavy, { timezoneOffsetMinutes: 0, cutoffSeconds: 180 }).data!
  const cut600 = analyzeTikTokDataset(heavy, { timezoneOffsetMinutes: 0, cutoffSeconds: 600 }).data!
  assert.ok(cut180.sessionCount >= heavyResult.data.sessionCount)
  assert.ok(cut600.estimatedWatchHours >= cut180.estimatedWatchHours)

  const lurker = createSampleTikTokDataset("lurker")
  const lurkerResult = analyzeTikTokDataset(lurker, { timezoneOffsetMinutes: 0, cutoffSeconds: 300 })
  assert.ok(lurkerResult.data)
  assert.equal(lurkerResult.data.engagementMode, "silent")
  assert.equal(lurkerResult.data.totalComments, 0)
  assert.ok(lurkerResult.data.selfWatchCount > 0)
  assert.ok(lurkerResult.data.throwbackRewatchCount >= 1)
  assert.equal(lurkerResult.data.medianTimeToLikeSec, null)

  // Share card model supports hideTotals toggle cleanly
  const cardNormal = buildTikTokShareCardModel({ data: lurkerResult.data, hideTotals: false })
  const cardHidden = buildTikTokShareCardModel({ data: lurkerResult.data, hideTotals: true })
  assert.equal(cardNormal.platform, "tiktok")
  assert.equal(cardNormal.eyebrow, "TIKTOKS WATCHED")
  assert.equal(cardHidden.eyebrow, "MEDIAN SWIPE PACE")
})

test("processTikTokFileBatch extracts JSON from real ZIP archives and rejects TXT-only ZIPs", async () => {
  const validPayload = JSON.stringify({
    "Your Activity": {
      "Watch History": {
        VideoList: [
          { Date: "2026-11-03 09:10:00", Link: "https://www.tiktokv.com/share/video/7695707244322639112/" },
        ],
      },
    },
  })
  const zipBytes = zipSync({ "user_data_tiktok.json": strToU8(validPayload) })
  const zipBlob = new Blob([zipBytes.buffer as ArrayBuffer], { type: "application/zip" })
  const dataset = await processTikTokFileBatch({
    files: [{ name: "TikTok_Data_test.zip", size: zipBlob.size, file: zipBlob }],
  })
  assert.equal(dataset.watchHistory.length, 1)
  assert.equal(dataset.schemaVariant, "2026-modernized")

  const txtZipBytes = zipSync({ "Video Browsing History.txt": strToU8("Date: 2026-11-03") })
  const txtZipBlob = new Blob([txtZipBytes.buffer as ArrayBuffer], { type: "application/zip" })
  await assert.rejects(
    () =>
      processTikTokFileBatch({
        files: [{ name: "TikTok_TXT.zip", size: txtZipBlob.size, file: txtZipBlob }],
      }),
    (err: unknown) => err instanceof TikTokImportError && err.code === "txt_export_not_supported",
  )
})

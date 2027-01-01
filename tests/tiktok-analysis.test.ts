import assert from "node:assert/strict"
import test from "node:test"
import { zipSync, strToU8 } from "fflate"

import {
  analyzeTikTokDataset,
  decodeTikTokSnowflakeSec,
  getTikTokAvailableYears,
  parseTikTokUtcTimestamp,
} from "../lib/tiktok-analysis.ts"
import {
  TikTokImportError,
  mergeParsedTikTokExports,
  parseTikTokExportObject,
  processTikTokFileBatch,
  stripHeavyPiiFromTikTokJsonText,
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

test("processTikTokFileBatch parses multi-file TikTok TXT ZIPs locally while dropping PII files", async () => {
  const txtArchive = zipSync({
    "Your Activity/Watch History.txt": strToU8(
      [
        "Date: 2026-12-20 21:00:00 UTC",
        "Link: https://www.tiktokv.com/share/video/7679234095653670158/",
        "",
        "Date: 2026-12-20 21:00:14",
        "Video Link: https://www.tiktokv.com/share/video/7695707244322639112/",
      ].join("\n"),
    ),
    "Likes and Favorites/Like List.txt": strToU8(
      "Date: 2026-12-20 21:00:18\nLink: https://www.tiktokv.com/share/video/7695707244322639112/\n",
    ),
    "Your Activity/Searches.txt": strToU8("Date: 2026-12-20 21:01:00\nSearch Term: coffee recipe\n"),
    "Comment/Comments.txt": strToU8("Date: 2026-12-20 21:02:00\nComment: Love this transition 🔥\n"),
    "Your Activity/Share History.txt": strToU8(
      "Date: 2026-12-20 21:03:00\nLink: https://www.tiktokv.com/share/video/7695707244322639112/\n",
    ),
    "Post/Posts.txt": strToU8(
      "Date: 2026-08-28 00:00:00\nLink: https://v16m-default.tiktokcdn.com/secret-signed-cdn-link\n",
    ),
    "Your Activity/Hashtag.txt": strToU8("Hashtag Name: playbackstats\n"),
    "Profile And Settings/Following.txt": strToU8("Date: 2026-01-01 00:00:00\nUsername: private_creator_handle\n"),
    "Direct Message/Chat History.txt": strToU8("2026-12-20 21:05:00 secret-dm-message-must-never-leak\n"),
    "Profile And Settings/Profile Info.txt": strToU8("Email: private-user@example.com\nPhone: +15550001111\n"),
    "Your Activity/Login History.txt": strToU8("IP: 198.51.100.77\n"),
  })

  const blob = new Blob([txtArchive.buffer as ArrayBuffer], { type: "application/zip" })
  const dataset = await processTikTokFileBatch({
    files: [{ name: "TikTok_Data_TXT.zip", size: blob.size, file: blob }],
  })

  assert.equal(dataset.schemaVariant, "txt-export")
  assert.equal(dataset.watchHistory.length, 2)
  assert.equal(dataset.likes.length, 1)
  assert.equal(dataset.searches.length, 1)
  assert.equal(dataset.searches[0].term, "coffee recipe")
  assert.equal(dataset.comments.length, 1)
  assert.equal(dataset.shares.length, 1)
  assert.equal(dataset.postTimestamps.length, 1)
  assert.equal(dataset.hashtags[0], "#playbackstats")
  assert.equal(dataset.followingCount, 1)
  assert.ok(dataset.droppedPii.some((item) => item.id === "direct_messages"))
  assert.ok(dataset.droppedPii.some((item) => item.id === "profile_info"))
  assert.ok(dataset.droppedPii.some((item) => item.id === "post_signed_urls"))

  const serialized = JSON.stringify(dataset)
  assert.doesNotMatch(
    serialized,
    /secret-dm-message-must-never-leak|private-user@example\.com|15550001111|198\.51\.100\.77|secret-signed-cdn-link|private_creator_handle/,
  )

  const analyzed = analyzeTikTokDataset(dataset, { timezoneOffsetMinutes: 0, cutoffSeconds: 300 })
  assert.ok(analyzed.data)
  assert.equal(analyzed.data.totalWatches, 2)
  assert.equal(analyzed.data.engagementMode, "social")
})

test("processTikTokFileBatch parses standalone and combined user_data_tiktok.txt with localized labels", async () => {
  const combinedTxt = [
    "Profile Info:",
    "Email: ignored@example.com",
    "",
    "Video Browsing History:",
    "Datum: 2026-12-21 10:15:00",
    "Lien: https://www.tiktokv.com/share/video/7679234095653670158/",
    "",
    "Datum: 2026-12-21 10:15:10",
    "Enlace: https://www.tiktokv.com/share/video/7695707244322639112/",
    "",
    "Search History:",
    "Date: 2026-12-21 10:16:00",
    "Search Term: ramen tokyo",
  ].join("\n")

  const combinedBlob = new Blob([combinedTxt], { type: "text/plain" })
  const dataset = await processTikTokFileBatch({
    files: [{ name: "user_data_tiktok.txt", size: combinedBlob.size, file: combinedBlob }],
  })

  assert.equal(dataset.schemaVariant, "txt-export")
  assert.equal(dataset.watchHistory.length, 2)
  assert.equal(dataset.searches.length, 1)
  assert.equal(dataset.searches[0].term, "ramen tokyo")
  assert.doesNotMatch(JSON.stringify(dataset), /ignored@example\.com/)
})

test("stripHeavyPiiFromTikTokJsonText drops heavy PII sections while keeping watch history intact", () => {
  const rawJson = JSON.stringify({
    "Direct Message": {
      "Direct Messages": {
        ChatHistory: {
          "Chat History with alice": [{ Date: "2026-12-20 00:00:00", Content: "super-secret-dm-blob" }],
        },
      },
    },
    "Ads and data": { "Off TikTok Activity": [{ Event: "ad_click", Source: "tracker" }] },
    "Your Activity": {
      "Login History": { LoginHistoryList: [{ Date: "2026-12-20 00:00:00", IP: "198.51.100.99" }] },
      "Watch History": {
        VideoList: [
          { Date: "2026-12-20 12:00:00", Link: "https://www.tiktokv.com/share/video/7679234095653670158/" },
        ],
      },
    },
  })

  const stripped = stripHeavyPiiFromTikTokJsonText(rawJson)
  assert.doesNotMatch(stripped, /super-secret-dm-blob|198\.51\.100\.99|ad_click/)
  const parsed = parseTikTokExportObject(JSON.parse(stripped))
  assert.equal(parsed.watchHistory.length, 1)
  assert.equal(parsed.watchHistory[0].videoId, "7679234095653670158")
})

test("TikTok parser handles regional watch keys, 0-byte iCloud files, empty diagnostics, and year bounds", async () => {
  // Regional nested watch array fallback + corrupted future timestamps rejected at parse time
  const regional = parseTikTokExportObject({
    "Your Activity": {
      "Browsing Feed": {
        Items: [
          { Date: "2026-11-15 10:00:00", Link: "https://www.tiktokv.com/share/video/7679234095653670158/" },
          { Date: "2047-01-01 00:00:00", Link: "https://www.tiktokv.com/share/video/7695707244322639112/" },
        ],
      },
    },
  })
  assert.equal(regional.watchHistory.length, 1)
  const merged = mergeParsedTikTokExports([regional], { sourceFiles: ["regional.json"], ignoredFiles: 0 })
  assert.deepEqual(
    getTikTokAvailableYears(
      {
        ...merged,
        watchHistory: [
          ...merged.watchHistory,
          { timestamp: Date.UTC(2047, 0, 1), videoId: null, link: "" },
        ],
      },
      0,
    ),
    [2026],
  )

  // 0-byte placeholder file
  const zeroBlob = new Blob([], { type: "application/zip" })
  await assert.rejects(
    () => processTikTokFileBatch({ files: [{ name: "TikTok_Data.zip", size: 0, file: zeroBlob }] }),
    (err: unknown) => err instanceof TikTokImportError && err.reason === "empty_file",
  )

  // Empty watch history with other activity carries non-PII diagnostics
  const noWatchJson = new Blob(
    [
      JSON.stringify({
        "Your Activity": { "Watch History": { VideoList: [] } },
        "Likes and Favorites": {
          "Like List": {
            ItemFavoriteList: [{ date: "2026-11-01 10:00:00", link: "https://www.tiktokv.com/share/video/7679234095653670158/" }],
          },
        },
      }),
    ],
    { type: "application/json" },
  )
  await assert.rejects(
    () => processTikTokFileBatch({ files: [{ name: "user_data_tiktok.json", size: noWatchJson.size, file: noWatchJson }] }),
    (err: unknown) =>
      err instanceof TikTokImportError &&
      err.reason === "empty_watch_history" &&
      err.diagnostics?.hasOtherActivity === true &&
      err.diagnostics?.schemaHint === "2026-modernized",
  )
})

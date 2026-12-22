import assert from "node:assert/strict"
import test from "node:test"
import { strToU8, zipSync } from "fflate"

import { analyzeAppleMusicDataset } from "../lib/apple-music-analysis.ts"
import {
  buildAppleMusicTrackUrl,
  isTrustedAppleMusicUrl,
  isTrustedApplePreviewUrl,
} from "../lib/apple-music-artwork.ts"
import {
  AppleMusicImportError,
  createCsvStreamParser,
  processAppleMusicFileBatch,
} from "../lib/apple-music-import.ts"
import { createSampleAppleMusicDataset, getSampleAppleMusicArtworkMap } from "../lib/apple-music-sample-datasets.ts"
import { buildAppleMusicShareCardModel } from "../lib/apple-music-share-card.ts"

function makeBlobFile(bytes: Uint8Array, name: string): Blob & { name: string } {
  const copy = new Uint8Array(bytes.byteLength)
  copy.set(bytes)
  const blob = new Blob([copy]) as Blob & { name: string }
  blob.name = name
  return blob
}

test("createCsvStreamParser handles BOM, quoted commas, escaped quotes, and chunk boundaries", () => {
  const rows: string[][] = []
  const parser = createCsvStreamParser((row) => rows.push(row))
  const csv = '\uFEFF"Song, Title","Artist ""A""",123\r\n"Multi\nLine","Bob",456'
  // Split arbitrarily across multi-byte / quote boundaries
  parser.push(csv.slice(0, 12))
  parser.push(csv.slice(12, 35))
  parser.push(csv.slice(35))
  parser.finish()

  assert.equal(rows.length, 2)
  assert.deepEqual(rows[0], ["Song, Title", 'Artist "A"', "123"])
  assert.deepEqual(rows[1], ["Multi\nLine", "Bob", "456"])
})

test("processAppleMusicFileBatch unpacks 3-level nested ZIP, joins artists, separates lyrics, and filters AppleMusic ROI only", async () => {
  const playActivityCsv = [
    [
      "Event Timestamp",
      "Event Type",
      "End Reason Type",
      "Play Duration Milliseconds",
      "Media Duration In Milliseconds",
      "Song Name",
      "Album Name",
      "UTC Offset In Seconds",
      "Device Type",
      "Feature Name",
      "Siri Request",
      "Provided Playback Format",
      "Container Type",
      "Shuffle Play",
      "Repeat Play",
      "Auto Play",
      "Offline",
      "Store Front Name",
      "IP Address",
      "Device Identifier",
    ].join(","),
    // Valid PLAY_END (210s) on HomePod via Siri + Spatial Audio + REPEAT_ONE
    [
      "2025-05-10T14:00:00.000Z",
      "PLAY_END",
      "NATURAL_END_OF_TRACK",
      "210000",
      "210000",
      "Midnight City",
      '"Hurry Up, We\'re Dreaming"',
      "28800",
      "HOMEPOD",
      "siri_music",
      "true",
      "SPATIAL",
      "ALBUM",
      "SHUFFLE_OFF",
      "REPEAT_ONE",
      "AUTO_OFF",
      "false",
      "United States",
      "203.0.113.10",
      "SECRET-DEVICE-ID",
    ].join(","),
    // PLAY_START (0ms) — must be ignored
    [
      "2025-05-10T14:00:00.000Z",
      "PLAY_START",
      "",
      "0",
      "210000",
      "Midnight City",
      '"Hurry Up, We\'re Dreaming"',
      "28800",
      "HOMEPOD",
      "siri_music",
      "false",
      "",
      "ALBUM",
      "SHUFFLE_OFF",
      "REPEAT_OFF",
      "AUTO_OFF",
      "false",
      "United States",
      "203.0.113.10",
      "SECRET-DEVICE-ID",
    ].join(","),
    // LYRIC_DISPLAY — must go into lyrics[], NOT inflate listening hours
    [
      "2025-05-10T14:01:00.000Z",
      "LYRIC_DISPLAY",
      "",
      "120000",
      "210000",
      "Midnight City",
      '"Hurry Up, We\'re Dreaming"',
      "28800",
      "IPHONE",
      "library",
      "false",
      "",
      "ALBUM",
      "SHUFFLE_OFF",
      "REPEAT_OFF",
      "AUTO_OFF",
      "false",
      "United States",
      "203.0.113.10",
      "SECRET-DEVICE-ID",
    ].join(","),
    // Forward skip (15s) — not qualified (<30s), REPEAT_OFF must not count as repeat
    [
      "2025-05-10T14:05:00.000Z",
      "PLAY_END",
      "TRACK_SKIPPED_FORWARDS",
      "15000",
      "200000",
      "Skip Track",
      "Demo Album",
      "28800",
      "IPHONE",
      "library",
      "false",
      "",
      "PLAYLIST",
      "SHUFFLE_ON",
      "REPEAT_OFF",
      "AUTO_OFF",
      "true",
      "United States",
      "203.0.113.10",
      "SECRET-DEVICE-ID",
    ].join(","),
  ].join("\n")

  const dailyTracksCsv = [
    "Date Played,Hours,Track Identifier,Track Description,Play Duration Milliseconds,Play Count,Skip Count,Source Type,End Reason Type",
    "20250510,14,1440806768,M83 - Midnight City,210000,1,0,HOMEPOD,NATURAL_END_OF_TRACK",
    "20250510,14,999888777,Demo Artist - Skip Track,15000,0,1,IPHONE,TRACK_SKIPPED_FORWARDS",
  ].join("\n")

  const subscriptionCsv = [
    "Subscription Purchased Date,Event Name,Product Type,Subscription Type,Subscription Description,Currency,Tax Inclusive Purchase Price,Order Number,Billing Address",
    "2025-01-01,Subscribe,AppleMusic,individual,Apple Music Individual,USD,10.99,ORD-001,123 Secret St",
    "2025-01-01,Renew,AppleMusic,individual,Apple Music Individual,USD,10.99,ORD-001,123 Secret St", // duplicate order ID
    "2025-02-01,Renew,AppleMusic,individual,Apple Music Individual,USD,10.99,ORD-002,123 Secret St",
    "2025-02-01,Renew,iCloud,storage,iCloud+ 2TB,USD,9.99,ORD-003,123 Secret St", // non-AppleMusic must be ignored!
  ].join("\n")

  const libraryTracksJsonZip = zipSync({
    "Apple Music Library Tracks.json": strToU8(
      JSON.stringify([
        {
          Title: "Midnight City",
          Artist: "M83",
          Album: "Hurry Up, We're Dreaming",
          "Catalog Track Id": 1440806768,
        },
      ]),
    ),
  })

  const innerZip = zipSync({
    "Apple Media Services/Apple Music Activity/Apple Music Play Activity.csv": strToU8(playActivityCsv),
    "Apple Media Services/Apple Music Activity/Apple Music - Play History Daily Tracks.csv": strToU8(dailyTracksCsv),
    "Apple Media Services/Apple Music Activity/Apple Music Library Tracks.json.zip": libraryTracksJsonZip,
    "Apple Media Services/Stores Activity/Subscription State Life Cycle.csv": strToU8(subscriptionCsv),
    "Apple Media Services/Apple Music Activity/Apple Music Click Activity.csv": strToU8("ignored,clicks\n1,2"),
  })

  const outerZip = zipSync({
    "Apple 媒体服务信息/Apple_Media_Services.zip": innerZip,
  })

  const part2Zip = zipSync({
    "Game Center/Game Center Data.json": strToU8('{"player":"ignored"}'),
  })

  // Solo Part 2 ZIP must throw specific game_center_part2 error
  await assert.rejects(
    () =>
      processAppleMusicFileBatch({
        entries: [{ file: makeBlobFile(part2Zip, "Part 2.zip"), path: "Part 2.zip" }],
      }),
    (err: unknown) => err instanceof AppleMusicImportError && err.code === "game_center_part2",
  )

  // Part 1 + Part 2 together succeeds and marks ignoredGameCenterPart2
  const dataset = await processAppleMusicFileBatch({
    entries: [
      { file: makeBlobFile(outerZip, "Part 1.zip"), path: "Part 1.zip" },
      { file: makeBlobFile(part2Zip, "Part 2.zip"), path: "Part 2.zip" },
    ],
  })

  assert.equal(dataset.source.format, "full_zip")
  assert.equal(dataset.source.ignoredGameCenterPart2, true)
  assert.equal(dataset.plays.length, 2) // PLAY_START & LYRIC_DISPLAY excluded from plays
  assert.equal(dataset.lyrics.length, 1)
  assert.equal(dataset.lyrics[0]?.songName, "Midnight City")

  // Verify 7-tier Join resolved M83 + Adam Track ID
  const mainPlay = dataset.plays.find((p) => p.songName === "Midnight City")
  assert.ok(mainPlay)
  assert.equal(mainPlay.artistName, "M83")
  assert.equal(mainPlay.trackId, "1440806768")
  assert.equal(mainPlay.device, "HOMEPOD")
  assert.equal(mainPlay.siri, true)
  assert.equal(mainPlay.spatial, true)
  assert.equal(mainPlay.repeat, true)
  // UTC 14:00 + 28800s (+8h) = 22:00 local
  assert.equal(mainPlay.localHour, 22)

  // Verify REPEAT_OFF was NOT marked as repeat
  const skippedPlay = dataset.plays.find((p) => p.songName === "Skip Track")
  assert.ok(skippedPlay)
  assert.equal(skippedPlay.repeat, false)

  // Verify strict PII exclusion
  const serialized = JSON.stringify(dataset)
  assert.doesNotMatch(serialized, /203\.0\.113\.10|SECRET-DEVICE-ID|ORD-001|123 Secret St|iCloud/)

  // Verify Subscription ROI (2 unique AppleMusic orders = $21.98; iCloud & duplicate order excluded)
  const analysis = analyzeAppleMusicDataset(dataset, "all")
  assert.equal(analysis.qualifiedPlays, 1)
  assert.equal(analysis.lyrics.totalEvents, 1)
  assert.ok(analysis.subscriptionRoi)
  assert.equal(analysis.subscriptionRoi.totalSpend, 21.98)
  assert.equal(analysis.subscriptionRoi.paidMonths, 2)
  assert.equal(analysis.subscriptionRoi.artistPayouts[0]?.name, "M83")
})

test("standalone Daily Tracks CSV works gracefully and silently hides ROI when spend is zero", async () => {
  const dailyCsv = [
    "Date Played,Hours,Track Identifier,Track Description,Play Duration Milliseconds,Play Count,Skip Count,Source Type,End Reason Type",
    "20250601,\"10, 11\",1657869393,SZA - Kill Bill,460000,3,0,IPHONE,NATURAL_END_OF_TRACK",
    "20250602,12,1739659142,Billie Eilish - BIRDS OF A FEATHER,210000,1,1,MACINTOSH,TRACK_SKIPPED_FORWARDS",
  ].join("\n")

  const dataset = await processAppleMusicFileBatch({
    entries: [
      {
        file: makeBlobFile(strToU8(dailyCsv), "Apple Music - Play History Daily Tracks.csv"),
        path: "Apple Music - Play History Daily Tracks.csv",
      },
    ],
  })

  assert.equal(dataset.source.format, "daily_tracks_csv")
  assert.equal(dataset.source.hasSubscriptionRoi, false)

  const analysis = analyzeAppleMusicDataset(dataset, "all")
  assert.equal(analysis.subscriptionRoi, null)
  assert.equal(analysis.topArtists[0]?.name, "SZA")
  assert.equal(analysis.topTracks[0]?.trackId, "1657869393")
})

test("sample Apple Music dataset and share card model build real album collage and Cost/Hour toggle", () => {
  const dataset = createSampleAppleMusicDataset()
  const analysis = analyzeAppleMusicDataset(dataset, "all")
  const artworkMap = getSampleAppleMusicArtworkMap()

  assert.ok(analysis.totalHours > 100)
  assert.ok(analysis.topAlbums.length >= 6)
  assert.ok(analysis.subscriptionRoi && analysis.subscriptionRoi.totalSpend > 0)

  const cardWithRoi = buildAppleMusicShareCardModel({
    analysis,
    artworkUrlsByTrackId: artworkMap,
    showCostPerHour: true,
  })
  assert.equal(cardWithRoi.platform, "apple-music")
  assert.equal(cardWithRoi.palette.accent, "#FA233B")
  assert.ok((cardWithRoi.collageVideoUrls?.length ?? 0) >= 4)
  assert.equal(cardWithRoi.subStats[2]?.unit, "Cost / Hour")

  const cardHiddenRoi = buildAppleMusicShareCardModel({
    analysis,
    artworkUrlsByTrackId: artworkMap,
    showCostPerHour: false,
  })
  assert.equal(cardHiddenRoi.subStats[2]?.unit, "Top Streak")
})

test("Apple Music catalog URL validators accept only trusted Apple hosts and build clean fallbacks", () => {
  assert.equal(
    isTrustedApplePreviewUrl(
      "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/45/2b/ea/sample.plus.aac.p.m4a",
    ),
    true,
  )
  assert.equal(isTrustedApplePreviewUrl("http://audio-ssl.itunes.apple.com/insecure.m4a"), false)
  assert.equal(isTrustedApplePreviewUrl("https://evil.example/track.m4a"), false)

  assert.equal(isTrustedAppleMusicUrl("https://music.apple.com/us/album/sos/1657869377?i=1657869393"), true)
  assert.equal(isTrustedAppleMusicUrl("https://evil.example/song"), false)

  assert.equal(
    buildAppleMusicTrackUrl({
      trackId: "1657869393",
      storefront: "China Mainland",
      songName: "Kill Bill",
      artistName: "SZA",
    }),
    "https://music.apple.com/cn/song/1657869393",
  )
  assert.equal(
    buildAppleMusicTrackUrl({
      storefront: "United States",
      songName: "Kill Bill",
      artistName: "SZA",
    }),
    "https://music.apple.com/us/search?term=Kill%20Bill%20SZA",
  )
})

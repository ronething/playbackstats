import assert from "node:assert/strict"
import test from "node:test"
import { zipSync } from "fflate"

import {
  analyzeSpotifyStreams,
  getSpotifyAvailableYears,
  mergeSpotifyStreams,
  parseSpotifyExport,
  type SpotifyStream,
} from "../lib/spotify-analysis.ts"
import {
  collectDistinctSpotifyArtworkUris,
  extractSpotifyTrackId,
} from "../lib/spotify-artwork.ts"
import {
  SpotifyImportError,
  classifySpotifyEmptyUpload,
  extractSpotifyStreamsFromZip,
  isYoutubeTakeoutJson,
  processSpotifyFileBatch,
} from "../lib/spotify-import.ts"

function stream(
  timestamp: string,
  overrides: Partial<SpotifyStream> = {},
): SpotifyStream {
  return {
    timestamp: new Date(timestamp).getTime(),
    msPlayed: 180_000,
    artist: "Example Artist",
    track: "Example Track",
    album: "Example Album",
    trackUri: "spotify:track:0123456789ABCDEFGHIJKL",
    platform: "iOS",
    reasonStart: "clickrow",
    reasonEnd: "trackdone",
    skipped: false,
    shuffle: false,
    offline: false,
    source: "extended",
    ...overrides,
  }
}

test("extended export parsing retains safe analysis and linking fields", () => {
  const parsed = parseSpotifyExport([
    {
      ts: "2026-01-02T03:04:05Z",
      ms_played: 180000,
      master_metadata_album_artist_name: "Example Artist",
      master_metadata_track_name: "Example Track",
      master_metadata_album_album_name: "Example Album",
      spotify_track_uri: "spotify:track:0123456789ABCDEFGHIJKL",
      platform: "iOS",
      reason_start: "clickrow",
      reason_end: "trackdone",
      skipped: false,
      shuffle: true,
      offline: false,
      ip_addr_decrypted: "192.0.2.1",
    },
    {
      ts: "2026-01-02T03:04:05Z",
      ms_played: 180000,
      episode_name: "A podcast",
      episode_show_name: "Example show",
    },
  ])

  assert.equal(parsed.extended.length, 1)
  assert.deepEqual(parsed.extended[0], {
    timestamp: Date.parse("2026-01-02T03:04:05Z"),
    msPlayed: 180000,
    artist: "Example Artist",
    track: "Example Track",
    album: "Example Album",
    trackUri: "spotify:track:0123456789ABCDEFGHIJKL",
    platform: "iOS",
    reasonStart: "clickrow",
    reasonEnd: "trackdone",
    shuffle: true,
    skipped: false,
    offline: false,
    source: "extended",
  })
  assert.equal("ip_addr_decrypted" in parsed.extended[0], false)
})

test("merge removes exact duplicate records before removing standard overlap", () => {
  const extended = stream("2025-06-01T10:00:00Z")
  const standardInside = stream("2025-06-01T10:00:00Z", {
    trackUri: undefined,
    album: undefined,
    platform: undefined,
    source: "standard",
  })
  const standardOutside = stream("2026-06-01T10:00:00Z", {
    trackUri: undefined,
    album: undefined,
    platform: undefined,
    source: "standard",
  })
  const dataset = mergeSpotifyStreams(
    [extended, { ...extended }],
    [standardInside, standardOutside, { ...standardOutside }],
    { recognizedFiles: 3, ignoredFiles: 0 },
  )

  assert.equal(dataset.source.inputRecords, 5)
  assert.equal(dataset.source.duplicateRecordsOmitted, 2)
  assert.equal(dataset.source.overlapRecordsOmitted, 1)
  assert.equal(dataset.streams.length, 2)
  assert.equal(dataset.source.format, "mixed")
})

test("analysis keeps all-event diversity separate from qualified-play variety", () => {
  const dataset = mergeSpotifyStreams([
    stream("2026-01-01T10:00:00Z", { track: "Qualified", msPlayed: 180_000 }),
    stream("2026-01-01T10:04:00Z", { track: "Qualified", msPlayed: 180_000 }),
    stream("2026-01-01T10:08:00Z", {
      track: "Short only",
      trackUri: "spotify:track:1234567890ABCDEFGHIJKL",
      msPlayed: 5_000,
    }),
  ], [], { recognizedFiles: 1, ignoredFiles: 0 })
  const analysis = analyzeSpotifyStreams(dataset)

  assert.equal(analysis.summary.uniqueTracks, 2)
  assert.equal(analysis.summary.qualifiedUniqueTracks, 1)
  assert.equal(analysis.summary.totalPlays, 2)
  assert.equal(analysis.listeningPattern.varietyRate, 50)
  assert.equal(analysis.listeningPattern.repeatRate, 50)
  assert.equal(analysis.weekdayHours.length, 168)
  assert.equal(analysis.topAlbums[0].name, "Example Album")
  assert.equal(analysis.topTracks[0].trackUri, "spotify:track:0123456789ABCDEFGHIJKL")
  assert.equal(analysis.listeningPattern.sessionCount, 1)
})

test("range analysis compares the latest 12 months with the preceding period", () => {
  const dataset = mergeSpotifyStreams([
    stream("2024-06-01T10:00:00Z", { msPlayed: 60 * 60 * 1000, artist: "Past Artist" }),
    stream("2025-06-01T10:00:00Z", { msPlayed: 2 * 60 * 60 * 1000, artist: "Current Artist" }),
    stream("2025-12-01T10:00:00Z", { msPlayed: 2 * 60 * 60 * 1000, artist: "Current Artist" }),
  ], [], { recognizedFiles: 1, ignoredFiles: 0 })
  const analysis = analyzeSpotifyStreams(dataset, "last12Months")

  assert.deepEqual(getSpotifyAvailableYears(dataset), [2025, 2024])
  assert.equal(analysis.range.label, "Latest 12 months")
  assert.equal(analysis.summary.totalHours, 4)
  assert.equal(analysis.comparison?.totalHoursChange, 300)
  assert.equal(analysis.artistMovements.rising[0].name, "Current Artist")
  assert.equal(analysis.artistMovements.cooling[0].name, "Past Artist")
})

test("extractSpotifyStreamsFromZip extracts extended and standard streaming JSONs from a ZIP", async () => {
  const archive = zipSync({
    "Spotify Extended Streaming History/Streaming_History_Audio_2025_0.json": new TextEncoder().encode(
      JSON.stringify([
        {
          ts: "2025-11-01T12:00:00Z",
          ms_played: 195_000,
          master_metadata_track_name: "Midnight Signal",
          master_metadata_album_artist_name: "Synth Wave",
          spotify_track_uri: "spotify:track:0123456789ABCDEFGHIJKL",
        },
      ]),
    ),
    "Spotify Extended Streaming History/ReadMeFirst_ExtendedStreamingHistory.pdf": new TextEncoder().encode("%PDF-1.4"),
  })

  const extracted = await extractSpotifyStreamsFromZip(archive)
  assert.equal(extracted.recognizedFiles, 1)
  assert.equal(extracted.extended.length, 1)
  assert.equal(extracted.extended[0].track, "Midnight Signal")
})

test("extractSpotifyStreamsFromZip handles >130k streams in one file without call-stack overflow", async () => {
  const count = 135_000
  const item = '{"ts":"2025-11-01T12:00:00Z","ms_played":180000,"master_metadata_track_name":"Track","master_metadata_album_artist_name":"Artist"}'
  const json = `[${Array.from({ length: count }, () => item).join(",")}]`
  const archive = zipSync({
    "Spotify Extended Streaming History/Streaming_History_Audio_2025_0.json": new TextEncoder().encode(json),
  })

  const extracted = await extractSpotifyStreamsFromZip(new Blob([archive]))
  assert.equal(extracted.recognizedFiles, 1)
  assert.equal(extracted.extended.length, count)
})

test("extractSpotifyStreamsFromZip picks legacy StreamingHistory0.json and skips technical logs and video/podcast files", async () => {
  const archive = zipSync({
    "MyData/StreamingHistory0.json": new TextEncoder().encode(
      JSON.stringify([
        {
          endTime: "2025-10-12 18:30",
          artistName: "Tame Impala",
          trackName: "Let It Happen",
          msPlayed: 240_000,
        },
      ]),
    ),
    "MyData/Streaming_History_Video_2025_0.json": new TextEncoder().encode(
      JSON.stringify([{ ts: "2025-10-12T18:30:00Z", ms_played: 120_000 }]),
    ),
    "MyData/StreamingHistory_podcast_0.json": new TextEncoder().encode(
      JSON.stringify([{ endTime: "2025-10-12 19:00", msPlayed: 600_000 }]),
    ),
    "Spotify Technical Log Information/AudioStreaming.json": new TextEncoder().encode(
      JSON.stringify([{ message: "diagnostic" }]),
    ),
  })

  const extracted = await extractSpotifyStreamsFromZip(archive)
  assert.equal(extracted.recognizedFiles, 1)
  assert.equal(extracted.standard.length, 1)
  assert.equal(extracted.standard[0].artist, "Tame Impala")
  assert.equal(extracted.ignoredFiles, 3)
})

test("extractSpotifyStreamsFromZip skips Technical Log Information ZIPs cleanly without memory errors", async () => {
  const archive = zipSync({
    "Spotify Technical Log Information/PlaybackError.json": new TextEncoder().encode(
      JSON.stringify([{ event: "error" }]),
    ),
    "TechnicalLogInformation/Download.json": new TextEncoder().encode(
      JSON.stringify([{ event: "download" }]),
    ),
  })

  const extracted = await extractSpotifyStreamsFromZip(archive)
  assert.equal(extracted.recognizedFiles, 0)
  assert.equal(extracted.extended.length, 0)
  assert.equal(extracted.standard.length, 0)
  assert.equal(extracted.ignoredFiles, 2)
  assert.deepEqual(classifySpotifyEmptyUpload(extracted.diagnostics), {
    code: "empty_history",
    reason: "technical_logs_only",
  })
})

test("extractSpotifyStreamsFromZip classifies YouTube export, invalid JSON, and unmatched ZIPs", async () => {
  const youtubeZip = zipSync({
    "Takeout/YouTube and YouTube Music/history/watch-history.json": new TextEncoder().encode("[]"),
  })
  assert.deepEqual(
    classifySpotifyEmptyUpload((await extractSpotifyStreamsFromZip(youtubeZip)).diagnostics),
    { code: "incorrect_takeout_path", reason: "youtube_export_in_spotify" },
  )

  const invalidJsonZip = zipSync({
    "Streaming_History_Audio_2025.json": new TextEncoder().encode("{broken json"),
  })
  assert.deepEqual(
    classifySpotifyEmptyUpload((await extractSpotifyStreamsFromZip(invalidJsonZip)).diagnostics),
    { code: "malformed_json", reason: "invalid_json" },
  )

  const unmatchedZip = zipSync({
    "Spotify Account Data/YourLibrary.json": new TextEncoder().encode(JSON.stringify({ tracks: [] })),
  })
  assert.deepEqual(
    classifySpotifyEmptyUpload((await extractSpotifyStreamsFromZip(unmatchedZip)).diagnostics),
    { code: "empty_history", reason: "no_match_in_zip" },
  )

  assert.equal(
    isYoutubeTakeoutJson([{ header: "YouTube", titleUrl: "https://www.youtube.com/watch?v=abc" }]),
    true,
  )
})

test("processSpotifyFileBatch extracts ZIP & JSON batches, reports stages, and classifies YouTube cross-uploads", async () => {
  const archiveBytes = zipSync({
    "Spotify Extended Streaming History/Streaming_History_Audio_2025-2026_0.json": new TextEncoder().encode(
      JSON.stringify([
        {
          ts: "2026-02-01T12:00:00Z",
          ms_played: 210_000,
          master_metadata_album_artist_name: "Daft Punk",
          master_metadata_track_name: "Instant Crush",
          master_metadata_album_album_name: "Random Access Memories",
          spotify_track_uri: "spotify:track:2cGxRwrMyEAp8dEbuZaVv6",
          platform: "OS X",
        },
      ]),
    ),
  })
  const zipFile = new File([archiveBytes], "my_spotify_data.zip", { type: "application/zip" })
  const stages: string[] = []
  const dataset = await processSpotifyFileBatch(
    { files: [zipFile], paths: ["my_spotify_data.zip"], ignoredCount: 0, hasTechnicalLogs: false },
    { onProgress: (event) => { stages.push(event.stage) } },
  )

  assert.equal(dataset.streams.length, 1)
  assert.equal(dataset.streams[0].artist, "Daft Punk")
  assert.deepEqual(stages, ["extracting", "dedup", "building"])

  const ytJson = new File(
    [JSON.stringify([{ header: "YouTube", titleUrl: "https://www.youtube.com/watch?v=dQw4w9WgXcQ" }])],
    "watch-history.json",
    { type: "application/json" },
  )
  await assert.rejects(
    () =>
      processSpotifyFileBatch({
        files: [ytJson],
        paths: ["Takeout/YouTube/watch-history.json"],
        ignoredCount: 0,
        hasTechnicalLogs: false,
      }),
    (err: unknown) =>
      err instanceof SpotifyImportError &&
      err.code === "incorrect_takeout_path" &&
      err.reason === "youtube_export_in_spotify",
  )
})

test("analyzeSpotifyStreams exposes daily cadence, monthly chapters, bookends, streak span, and peak day artist", () => {
  const dataset = mergeSpotifyStreams(
    [
      stream("2026-01-01T10:00:00Z", { artist: "Artist A", track: "Opening Track", msPlayed: 240_000 }),
      stream("2026-01-02T14:00:00Z", { artist: "Artist B", track: "Day Two", msPlayed: 300_000 }),
      stream("2026-01-03T18:00:00Z", { artist: "Artist B", track: "Peak Track 1", msPlayed: 360_000 }),
      stream("2026-01-03T19:00:00Z", { artist: "Artist B", track: "Peak Track 2", msPlayed: 360_000 }),
      stream("2026-02-10T22:00:00Z", { artist: "Artist C", track: "Latest Track", msPlayed: 210_000 }),
    ],
    [],
    { recognizedFiles: 1, ignoredFiles: 0 },
  )

  const analysis = analyzeSpotifyStreams(dataset, "all")
  assert.equal(analysis.daily.length, 4)
  assert.equal(analysis.monthlyChapters.length, 2)
  assert.equal(analysis.monthlyChapters[0].month, "2026-01")
  assert.equal(analysis.monthlyChapters[0].topArtist, "Artist B")
  assert.equal(analysis.monthlyChapters[0].activeDays, 3)
  assert.equal(analysis.summary.longestStreak, 3)
  assert.equal(analysis.summary.longestStreakStart, "2026-01-01")
  assert.equal(analysis.summary.longestStreakEnd, "2026-01-03")
  assert.equal(analysis.bookends.first.track, "Opening Track")
  assert.equal(analysis.bookends.latest.track, "Latest Track")
  assert.equal(analysis.peakDay.date, "2026-01-03")
  assert.equal(analysis.peakDay.topArtist, "Artist B")
})

test("analyzeSpotifyStreams attaches representative album track URIs and deduplicates distinct artwork URIs", () => {
  const dataset = mergeSpotifyStreams(
    [
      stream("2026-03-01T10:00:00Z", {
        artist: "sodagreen",
        track: "Song A1",
        album: "Album One",
        trackUri: "spotify:track:1111111111111111111111",
        msPlayed: 240_000,
      }),
      stream("2026-03-01T10:10:00Z", {
        artist: "sodagreen",
        track: "Song A2",
        album: "Album One",
        trackUri: "spotify:track:2222222222222222222222",
        msPlayed: 240_000,
      }),
      stream("2026-03-02T10:00:00Z", {
        artist: "sodagreen",
        track: "Song B1",
        album: "Album Two",
        trackUri: "spotify:track:3333333333333333333333",
        msPlayed: 180_000,
      }),
    ],
    [],
    { recognizedFiles: 1, ignoredFiles: 0 },
  )

  const analysis = analyzeSpotifyStreams(dataset, "all")
  assert.equal(analysis.topArtists[0].representativeTrackUri, "spotify:track:1111111111111111111111")
  assert.deepEqual(analysis.topArtists[0].albumTrackUris, [
    "spotify:track:1111111111111111111111",
    "spotify:track:3333333333333333333333",
  ])
  assert.equal(analysis.topAlbums[0].trackUri, "spotify:track:1111111111111111111111")
  assert.equal(analysis.topAlbums[1].trackUri, "spotify:track:3333333333333333333333")
  assert.equal(extractSpotifyTrackId("https://open.spotify.com/track/1111111111111111111111"), "1111111111111111111111")

  const distinct = collectDistinctSpotifyArtworkUris(analysis.topTracks, analysis.topAlbums, 12)
  assert.deepEqual(distinct, [
    "spotify:track:1111111111111111111111",
    "spotify:track:3333333333333333333333",
  ])
})

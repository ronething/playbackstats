import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import test from "node:test"
import { zipSync } from "fflate"

import { analyzeYoutubeHistory } from "../lib/youtube-analysis.ts"
import {
  IMPORT_ERROR_GUIDANCE,
  YOUTUBE_IMPORT_LIMITS,
  YoutubeImportError,
  asYoutubeImportError,
  extractWatchHistoryFromZip,
  extractWatchHistoryJsonFromZip,
  getYoutubeInputFormat,
  inspectTakeoutZip,
  parseYoutubeHtmlExport,
  parseYoutubeJson,
  rankYoutubeHistoryPath,
  readYoutubeHistoryFile,
} from "../lib/youtube-import.ts"
import { resolveYoutubeUploadRecovery } from "../lib/youtube-upload-recovery.ts"

const fixtureUrls = [
  new URL("./fixtures/youtube/takeout-current.json", import.meta.url),
  new URL("./fixtures/youtube/takeout-items-wrapper.json", import.meta.url),
  new URL("./fixtures/youtube/takeout-watch-history-wrapper.json", import.meta.url),
]

function zipWithHistory(path = "Takeout/YouTube and YouTube Music/history/watch-history.json") {
  return zipSync({
    [path]: Uint8Array.from(readFileSync(fixtureUrls[0])),
    "Takeout/YouTube and YouTube Music/playlists/playlists.json": new TextEncoder().encode("[]"),
  })
}

function youtubeSearchHistoryFixture() {
  const records = [
    "https://www.youtube.com/results?search_query=fixture-one",
    "https://www.youtube.com/watch?v=clicked-search-result",
    "https://www.youtube.com/results?search_query=fixture-two",
    "https://www.youtube.com/results?search_query=fixture-three",
  ].map((titleUrl, index) => ({
    header: "YouTube",
    title: `Fixture search activity ${index + 1}`,
    titleUrl,
    time: new Date(Date.UTC(2025, 0, 1, index)).toISOString(),
    products: ["YouTube"],
  }))

  return new TextEncoder().encode(JSON.stringify(records))
}

test("supported anonymized YouTube fixtures parse and analyze", () => {
  const results = fixtureUrls.map((url) => {
    const parsed = parseYoutubeJson(readFileSync(url, "utf8"))
    return analyzeYoutubeHistory(parsed.records)
  })

  assert.deepEqual(results.map((result) => result.stats.totalVideos), [4, 1, 1])
  assert.equal(results[0].topVideos[0].count, 2, "duplicate viewing events remain repeat views")
  assert.equal(results[0].stats.uniqueChannels, 1, "missing channel metadata does not invalidate a record")
  assert.ok(results[0].topVideos.some((video) => video.title.includes("removed")))
  assert.ok(results[0].topVideos.some((video) => video.title.includes("匿名")))
})

test("parser returns distinct actionable error codes", () => {
  assert.throws(() => parseYoutubeJson("{"), (error: unknown) => {
    assert.ok(error instanceof YoutubeImportError)
    return error.code === "malformed_json"
  })
  assert.throws(() => parseYoutubeJson('{"account":{"name":"fixture"}}'), (error: unknown) => {
    assert.ok(error instanceof YoutubeImportError)
    return error.code === "incorrect_takeout_path"
  })
  assert.throws(() => parseYoutubeJson("[]"), (error: unknown) => {
    assert.ok(error instanceof YoutubeImportError)
    return error.code === "empty_history"
  })
})

test("file extensions take precedence over unreliable browser MIME types", () => {
  assert.equal(getYoutubeInputFormat({ name: "watch-history.json", type: "application/zip" }), "youtube_json")
  assert.equal(getYoutubeInputFormat({ name: "takeout.zip", type: "application/json" }), "takeout_zip")
})

test("Takeout ZIP extraction locates only watch-history.json", async () => {
  const extracted = await extractWatchHistoryJsonFromZip(zipWithHistory())
  const parsed = parseYoutubeJson(extracted)
  assert.equal(parsed.records.length, 4)
})

test("Takeout ZIP extraction supports localized watch-history filenames", async () => {
  const localizedPaths = [
    "Takeout/YouTube en YouTube Music/geschiedenis/kijkgeschiedenis.json",
    "Takeout/YouTube und YouTube Music/Verlauf/Wiedergabeverlauf.json",
    "Takeout/YouTube y YouTube Music/historial/historial-de-reproducciones.json",
    "Takeout/YouTube 和 YouTube Music/记录/观看记录.json",
    "Takeout/YouTube と YouTube Music/履歴/再生履歴.json",
  ]

  for (const path of localizedPaths) {
    const extracted = await extractWatchHistoryJsonFromZip(zipWithHistory(path))
    assert.equal(parseYoutubeJson(extracted).records.length, 4)
  }
})

test("localized history detection ignores YouTube search history", async () => {
  const fixture = Uint8Array.from(readFileSync(fixtureUrls[0]))
  const archive = zipSync({
    "Takeout/YouTube und YouTube Music/Verlauf/Suchverlauf.json": youtubeSearchHistoryFixture(),
    "Takeout/YouTube und YouTube Music/Verlauf/Wiedergabeverlauf.json": fixture,
  })

  const extracted = await extractWatchHistoryJsonFromZip(archive)
  assert.equal(parseYoutubeJson(extracted).records.length, 4)
})

test("ZIP extraction rejects search history without viewing events", async () => {
  const archive = zipSync({
    "Takeout/YouTube en YouTube Music/geschiedenis/zoekgeschiedenis.json": youtubeSearchHistoryFixture(),
  })

  await assert.rejects(extractWatchHistoryJsonFromZip(archive), (error: unknown) => {
    assert.ok(error instanceof YoutubeImportError)
    return error.code === "incorrect_takeout_path"
  })
})

test("browser file reader accepts both Takeout ZIP and JSON inputs", async () => {
  const zipResult = await readYoutubeHistoryFile(
    new File([zipWithHistory()], "takeout.zip", { type: "application/zip" }),
  )
  const jsonResult = await readYoutubeHistoryFile(
    new File([Uint8Array.from(readFileSync(fixtureUrls[0]))], "watch-history.json", { type: "application/json" }),
  )

  assert.equal(zipResult.inputFormat, "takeout_zip")
  assert.equal(jsonResult.inputFormat, "youtube_json")
  assert.equal(zipResult.records.length, 4)
  assert.equal(jsonResult.records.length, 4)
})

test("ZIP extraction picks primary watch-history when multiple history files exist", async () => {
  const primary = Uint8Array.from(readFileSync(fixtureUrls[0]))
  const secondary = Uint8Array.from(readFileSync(fixtureUrls[1]))
  const archive = zipSync({
    "Takeout/My Activity/YouTube/MyActivity.json": secondary,
    "Takeout/YouTube/history/watch-history.json": secondary,
    "Takeout/YouTube and YouTube Music/history/watch-history.json": primary,
  })

  const extracted = await extractWatchHistoryJsonFromZip(archive)
  assert.equal(parseYoutubeJson(extracted).records.length, 4)
})

test("ZIP extraction ignores unrelated oversized files and rejects oversized watch-history before decompression", async () => {
  const archiveWithLargeUnrelated = zipSync({
    "Takeout/YouTube and YouTube Music/history/watch-history.json": Uint8Array.from(readFileSync(fixtureUrls[0])),
    "Takeout/YouTube and YouTube Music/videos/clip.mp4": new Uint8Array([1, 2, 3, 4]),
  }).slice()
  const unrelatedView = new DataView(archiveWithLargeUnrelated.buffer, archiveWithLargeUnrelated.byteOffset, archiveWithLargeUnrelated.byteLength)
  const decoder = new TextDecoder()
  for (let offset = 0; offset <= archiveWithLargeUnrelated.length - 46; offset += 1) {
    if (unrelatedView.getUint32(offset, true) !== 0x02014b50) continue
    const nameLen = unrelatedView.getUint16(offset + 28, true)
    const name = decoder.decode(archiveWithLargeUnrelated.subarray(offset + 46, offset + 46 + nameLen))
    if (name.endsWith("clip.mp4")) {
      unrelatedView.setUint32(offset + 24, YOUTUBE_IMPORT_LIMITS.entryBytes + 50_000_000, true)
    }
  }
  const extracted = await extractWatchHistoryJsonFromZip(new Blob([archiveWithLargeUnrelated]))
  assert.equal(parseYoutubeJson(extracted).records.length, 4)

  const archive = zipWithHistory().slice()
  const view = new DataView(archive.buffer, archive.byteOffset, archive.byteLength)
  let centralOffset = -1
  for (let offset = 0; offset <= archive.length - 4; offset += 1) {
    if (view.getUint32(offset, true) === 0x02014b50) {
      centralOffset = offset
      break
    }
  }
  assert.notEqual(centralOffset, -1)
  view.setUint32(centralOffset + 24, YOUTUBE_IMPORT_LIMITS.entryBytes + 1, true)

  await assert.rejects(extractWatchHistoryJsonFromZip(archive), (error: unknown) => {
    assert.ok(error instanceof YoutubeImportError)
    return error.code === "memory_exhaustion" && error.reason === "entry_too_large"
  })
})

test("ZIP64 Takeout archive extracts watch-history.json cleanly", async () => {
  const payload = Uint8Array.from(readFileSync(fixtureUrls[0]))
  const nameBytes = new TextEncoder().encode("Takeout/YouTube and YouTube Music/history/watch-history.json")
  const localHeader = new Uint8Array(30 + nameBytes.length)
  const lv = new DataView(localHeader.buffer)
  lv.setUint32(0, 0x04034b50, true)
  lv.setUint16(4, 45, true)
  lv.setUint16(8, 0, true)
  lv.setUint32(18, payload.length, true)
  lv.setUint32(22, payload.length, true)
  lv.setUint16(26, nameBytes.length, true)
  localHeader.set(nameBytes, 30)

  const zip64Extra = new Uint8Array(28)
  const ev = new DataView(zip64Extra.buffer)
  ev.setUint16(0, 0x0001, true)
  ev.setUint16(2, 24, true)
  ev.setBigUint64(4, BigInt(payload.length), true)
  ev.setBigUint64(12, BigInt(payload.length), true)
  ev.setBigUint64(20, BigInt(0), true)

  const cdHeader = new Uint8Array(46 + nameBytes.length + zip64Extra.length)
  const cv = new DataView(cdHeader.buffer)
  cv.setUint32(0, 0x02014b50, true)
  cv.setUint16(4, 45, true)
  cv.setUint16(6, 45, true)
  cv.setUint16(10, 0, true)
  cv.setUint32(20, 0xffffffff, true)
  cv.setUint32(24, 0xffffffff, true)
  cv.setUint16(28, nameBytes.length, true)
  cv.setUint16(30, zip64Extra.length, true)
  cv.setUint32(42, 0xffffffff, true)
  cdHeader.set(nameBytes, 46)
  cdHeader.set(zip64Extra, 46 + nameBytes.length)

  const cdOffset = localHeader.length + payload.length
  const zip64EocdOffset = cdOffset + cdHeader.length
  const zip64Eocd = new Uint8Array(56)
  const z64v = new DataView(zip64Eocd.buffer)
  z64v.setUint32(0, 0x06064b50, true)
  z64v.setBigUint64(4, BigInt(44), true)
  z64v.setUint16(12, 45, true)
  z64v.setUint16(14, 45, true)
  z64v.setBigUint64(24, BigInt(1), true)
  z64v.setBigUint64(32, BigInt(1), true)
  z64v.setBigUint64(40, BigInt(cdHeader.length), true)
  z64v.setBigUint64(48, BigInt(cdOffset), true)

  const locator = new Uint8Array(20)
  const locv = new DataView(locator.buffer)
  locv.setUint32(0, 0x07064b50, true)
  locv.setUint32(4, 0, true)
  locv.setBigUint64(8, BigInt(zip64EocdOffset), true)
  locv.setUint32(16, 1, true)

  const eocd = new Uint8Array(22)
  const eocdv = new DataView(eocd.buffer)
  eocdv.setUint32(0, 0x06054b50, true)
  eocdv.setUint16(8, 0xffff, true)
  eocdv.setUint16(10, 0xffff, true)
  eocdv.setUint32(12, 0xffffffff, true)
  eocdv.setUint32(16, 0xffffffff, true)

  const parts = [localHeader, payload, cdHeader, zip64Eocd, locator, eocd]
  const total = parts.reduce((sum, part) => sum + part.length, 0)
  const zip64Archive = new Uint8Array(total)
  let pos = 0
  for (const part of parts) {
    zip64Archive.set(part, pos)
    pos += part.length
  }

  const extracted = await extractWatchHistoryJsonFromZip(new Blob([zip64Archive]))
  assert.equal(parseYoutubeJson(extracted).records.length, 4)
})

test("ZIP extraction rejects conflicting local and central compression methods", async () => {
  const archive = zipWithHistory().slice()
  const [entry] = await inspectTakeoutZip(archive)
  const view = new DataView(archive.buffer, archive.byteOffset, archive.byteLength)
  const replacementMethod = entry.compressionMethod === 0 ? 8 : 0
  view.setUint16(entry.localHeaderOffset + 8, replacementMethod, true)

  await assert.rejects(extractWatchHistoryJsonFromZip(archive), (error: unknown) => {
    assert.ok(error instanceof YoutubeImportError)
    return error.code === "unsupported_format" && error.reason === "header_mismatch"
  })
})

test("large valid histories calculate date bounds without spreading timestamp arrays", () => {
  const totalRecords = 120_000
  const records = Array.from({ length: totalRecords }, (_, index) => ({
    title: `Fixture video ${index % 10}`,
    titleUrl: `https://www.youtube.com/watch?v=fixture-${index % 10}`,
    time: new Date(Date.UTC(2020, 0, 1) + index * 60_000).toISOString(),
  }))

  const analysis = analyzeYoutubeHistory(records)
  assert.equal(analysis.stats.totalVideos, totalRecords)
  assert.equal(analysis.stats.oldestDate, "2020-01-01T00:00:00.000Z")
  assert.equal(analysis.stats.newestDate, "2020-03-24T07:59:00.000Z")
})

test("memory-related runtime failures keep an actionable error code", () => {
  assert.equal(asYoutubeImportError(new RangeError("allocation failed")).code, "memory_exhaustion")
})

function sampleWatchHistoryHtml(timestamp = "Dec 2, 2026, 3:45:12 PM EST") {
  return (
    '<html><body><div class="outer-cell mdl-cell mdl-cell--12-col mdl-shadow--2dp"><div class="mdl-grid">' +
    '<div class="header-cell mdl-cell mdl-cell--12-col"><p class="mdl-typography--title">YouTube<br></p></div>' +
    `<div class="content-cell mdl-cell mdl-cell--6-col mdl-typography--body-1">Watched\u00a0<a href="https://www.youtube.com/watch?v=html-1">HTML Fixture Video</a><br><a href="https://www.youtube.com/channel/UC1">HTML Channel</a><br>${timestamp}<br></div>` +
    '<div class="content-cell mdl-cell mdl-cell--12-col mdl-typography--caption"><b>Products:</b><br>&emsp;YouTube<br></div>' +
    "</div></div></body></html>"
  )
}

function sampleSearchHistoryHtml() {
  return (
    '<html><body><div class="outer-cell mdl-cell mdl-cell--12-col mdl-shadow--2dp"><div class="mdl-grid">' +
    '<div class="header-cell mdl-cell mdl-cell--12-col"><p class="mdl-typography--title">YouTube<br></p></div>' +
    '<div class="content-cell mdl-cell mdl-cell--6-col mdl-typography--body-1">Searched for\u00a0<a href="https://www.youtube.com/results?search_query=fixture">fixture</a><br>Dec 2, 2026, 3:45:12 PM EST<br></div>' +
    "</div></div></body></html>"
  )
}

test("HTML exports and ZIP archives containing localized watch-history.html parse cleanly", async () => {
  assert.equal(getYoutubeInputFormat({ name: "watch-history.html", type: "text/html" }), "youtube_html")
  assert.equal(getYoutubeInputFormat({ name: "观看记录.htm", type: "" }), "youtube_html")

  const standaloneFile = new File([sampleWatchHistoryHtml()], "watch-history.html", { type: "text/html" })
  const standaloneResult = await readYoutubeHistoryFile(standaloneFile)
  assert.equal(standaloneResult.inputFormat, "youtube_html")
  assert.equal(standaloneResult.sourceFormat, "html")
  assert.equal(standaloneResult.records.length, 1)

  const htmlArchive = zipSync({
    "Takeout/archive_browser.html": new TextEncoder().encode("<html><body>Archive browser</body></html>"),
    "Takeout/YouTube 和 YouTube Music/历史记录/搜索记录.html": new TextEncoder().encode(sampleSearchHistoryHtml()),
    "Takeout/YouTube 和 YouTube Music/历史记录/观看记录.html": new TextEncoder().encode(
      sampleWatchHistoryHtml("2026年12月3日 02:06:38 JST"),
    ),
  })
  const zipResult = await extractWatchHistoryFromZip(new Blob([htmlArchive]))
  assert.equal(zipResult.inputFormat, "takeout_zip")
  assert.equal(zipResult.sourceFormat, "html")
  assert.equal(zipResult.records.length, 1)
  assert.equal(zipResult.records[0].time, "2026-12-02T17:06:38.000Z")
})

test("ZIP extraction prefers JSON over HTML when both exist and rejects search-only HTML archives", async () => {
  const dualArchive = zipSync({
    "Takeout/YouTube and YouTube Music/history/watch-history.html": new TextEncoder().encode(sampleWatchHistoryHtml()),
    "Takeout/YouTube and YouTube Music/history/watch-history.json": Uint8Array.from(readFileSync(fixtureUrls[0])),
  })
  const dualResult = await extractWatchHistoryFromZip(dualArchive)
  assert.equal(dualResult.sourceFormat, "json")
  assert.equal(dualResult.records.length, 4)

  const searchOnlyArchive = zipSync({
    "Takeout/YouTube and YouTube Music/history/search-history.html": new TextEncoder().encode(sampleSearchHistoryHtml()),
  })
  await assert.rejects(extractWatchHistoryFromZip(searchOnlyArchive), (error: unknown) => {
    assert.ok(error instanceof YoutubeImportError)
    return error.code === "incorrect_takeout_path"
  })
})

test("HTML exports with unrecognized localized dates return html_format fallback error", async () => {
  const unparseableHtml = sampleWatchHistoryHtml("unrecognized-date-format")
  const file = new File([unparseableHtml], "watch-history.html", { type: "text/html" })
  await assert.rejects(readYoutubeHistoryFile(file), (error: unknown) => {
    assert.ok(error instanceof YoutubeImportError)
    return error.code === "html_format" && error.reason === "html_unparsed_dates"
  })

  const archive = zipSync({
    "Takeout/YouTube and YouTube Music/history/watch-history.html": new TextEncoder().encode(unparseableHtml),
  })
  await assert.rejects(extractWatchHistoryFromZip(archive), (error: unknown) => {
    assert.ok(error instanceof YoutubeImportError)
    return error.code === "html_format" && error.reason === "html_unparsed_dates" && error.hasHtmlInZip
  })
})

test("folder drop path ranker prioritizes watch-history JSON over HTML and skips search history", () => {
  assert.equal(rankYoutubeHistoryPath("Takeout/YouTube/history/watch-history.json"), 4)
  assert.equal(rankYoutubeHistoryPath("Takeout/YouTube 和 YouTube Music/历史记录/观看记录.html"), 3)
  assert.equal(rankYoutubeHistoryPath("Takeout/YouTube 和 YouTube Music/历史记录/搜索记录.html"), 0)
  assert.equal(rankYoutubeHistoryPath("Takeout/archive_browser.html"), 0)
  assert.equal(rankYoutubeHistoryPath("Takeout/YouTube/videos/clip.mp4"), 0)
})

test("ZIP extraction prioritizes exact watch-history.html over unrelated Photos JSON and handles NFD/localized/copy names", async () => {
  const nfdFrenchPath = "Takeout/YouTube et YouTube Music/historique/historique-des-vidéos-regardées (1).html".normalize("NFD")
  const multiProductArchive = zipSync({
    "Takeout/Google Photos/IMG_0001.JPG.supplemental-metadata.json": new TextEncoder().encode("{broken"),
    "Takeout/Google Photos/IMG_0002.JPG.json": new TextEncoder().encode('{"photo":true}'),
    [nfdFrenchPath]: new TextEncoder().encode(sampleWatchHistoryHtml("2 déc. 2026, 15:45:12 UTC+1")),
  })
  const frenchResult = await extractWatchHistoryFromZip(multiProductArchive)
  assert.equal(frenchResult.sourceFormat, "html")
  assert.equal(frenchResult.records.length, 1)

  const localizedArchives = [
    "Takeout/YouTube/история/история-на-гледанията.html",
    "Takeout/YouTube/historik/visningshistorik.html",
    "Takeout/YouTube/履歴/視聴履歴.html",
  ]
  for (const path of localizedArchives) {
    const archive = zipSync({ [path]: new TextEncoder().encode(sampleWatchHistoryHtml()) })
    const res = await extractWatchHistoryFromZip(archive)
    assert.equal(res.records.length, 1, `Failed for ${path}`)
  }
})

test("mixed MyActivity HTML/JSON extracts YouTube watch records while rejecting search-only exports", async () => {
  const watchCards = Array.from({ length: 6 }, (_, index) =>
    '<div class="outer-cell mdl-cell mdl-cell--12-col mdl-shadow--2dp"><div class="mdl-grid">' +
    '<div class="header-cell mdl-cell mdl-cell--12-col"><p class="mdl-typography--title">YouTube<br></p></div>' +
    `<div class="content-cell mdl-cell mdl-cell--6-col mdl-typography--body-1">Watched\u00a0<a href="https://www.youtube.com/watch?v=mixed-${index}">Mixed Video ${index}</a><br><a href="https://www.youtube.com/channel/UC1">Mixed Channel</a><br>Dec ${index + 1}, 2026, 3:45:12 PM EST<br></div>` +
    "</div></div>",
  )
  const otherActivityCards = Array.from({ length: 12 }, (_, index) =>
    '<div class="outer-cell mdl-cell mdl-cell--12-col mdl-shadow--2dp"><div class="mdl-grid">' +
    '<div class="header-cell mdl-cell mdl-cell--12-col"><p class="mdl-typography--title">Search<br></p></div>' +
    `<div class="content-cell mdl-cell mdl-cell--6-col mdl-typography--body-1">Visited\u00a0<a href="https://example.com/page-${index}">Page ${index}</a><br>Dec 1, 2026, 3:45:12 PM EST<br></div>` +
    "</div></div>",
  )

  const mixedHtml = `<html><body>${[...watchCards, ...otherActivityCards].join("")}</body></html>`
  const mixedResult = parseYoutubeHtmlExport(mixedHtml)
  assert.equal(mixedResult.sourceFormat, "html")
  assert.equal(mixedResult.records.length, 6)

  const mixedArchive = zipSync({
    "Takeout/Mon activité/YouTube/MonActivité.html": new TextEncoder().encode(mixedHtml),
  })
  const zipMixed = await extractWatchHistoryFromZip(mixedArchive)
  assert.equal(zipMixed.records.length, 6)

  assert.throws(() => parseYoutubeHtmlExport(sampleSearchHistoryHtml()), (error: unknown) => {
    assert.ok(error instanceof YoutubeImportError)
    return error.code === "incorrect_takeout_path" && error.reason === "youtube_search_only"
  })
})

test("unmatched uploads return privacy-safe diagnostic reasons and actionable localized recovery guidance", async () => {
  const spotifyZip = zipSync({
    "Spotify Extended Streaming History/Streaming_History_Audio_2025.json": new TextEncoder().encode(
      JSON.stringify([{ ts: "2025-01-01T00:00:00Z", ms_played: 180000, master_metadata_track_name: "Track" }]),
    ),
  })
  await assert.rejects(extractWatchHistoryFromZip(spotifyZip), (error: unknown) => {
    assert.ok(error instanceof YoutubeImportError)
    return error.code === "incorrect_takeout_path" && error.reason === "spotify_export_in_youtube"
  })

  assert.throws(
    () => parseYoutubeJson(JSON.stringify([{ endTime: "2025-01-01 12:00", artistName: "A", trackName: "B", msPlayed: 50000 }])),
    (error: unknown) => error instanceof YoutubeImportError && error.reason === "spotify_export_in_youtube",
  )

  const youtubeOtherOnlyZip = zipSync({
    "Takeout/YouTube and YouTube Music/subscriptions/subscriptions.csv": new TextEncoder().encode("Channel Id\nUC1"),
    "Takeout/YouTube and YouTube Music/playlists/Liked videos.csv": new TextEncoder().encode("Video Id\nabc"),
  })
  await assert.rejects(extractWatchHistoryFromZip(youtubeOtherOnlyZip), (error: unknown) => {
    assert.ok(error instanceof YoutubeImportError)
    return error.code === "incorrect_takeout_path" && error.reason === "youtube_other_data_only"
  })

  const otherTakeoutPartZip = zipSync({
    "Takeout/archive_browser.html": new TextEncoder().encode("<html><body>Google Takeout</body></html>"),
    "Takeout/Drive/notes.txt": new TextEncoder().encode("hello"),
  })
  await assert.rejects(extractWatchHistoryFromZip(otherTakeoutPartZip), (error: unknown) => {
    assert.ok(error instanceof YoutubeImportError)
    return error.code === "incorrect_takeout_path" && error.reason === "multi_part_or_other_google_takeout"
  })

  const savedWebpage = new File(
    ["<!-- saved from url=(0035)https://www.youtube.com/feed/history --><html><body><ytd-app></ytd-app></body></html>"],
    "YouTube.htm",
    { type: "text/html" },
  )
  await assert.rejects(readYoutubeHistoryFile(savedWebpage), (error: unknown) => {
    assert.ok(error instanceof YoutubeImportError)
    return error.code === "incorrect_takeout_path" && error.reason === "saved_webpage_html"
  })

  const spotifyRecovery = resolveYoutubeUploadRecovery(
    "en",
    "incorrect_takeout_path",
    "spotify_export_in_youtube",
    IMPORT_ERROR_GUIDANCE.incorrect_takeout_path,
  )
  assert.equal(spotifyRecovery.showSpotifyLink, true)
  assert.equal(spotifyRecovery.tone, "emerald")

  const takeoutRecoveryFr = resolveYoutubeUploadRecovery(
    "fr",
    "incorrect_takeout_path",
    "multi_part_or_other_google_takeout",
    IMPORT_ERROR_GUIDANCE.incorrect_takeout_path,
  )
  assert.equal(takeoutRecoveryFr.showTakeoutLink, true)
  assert.equal(takeoutRecoveryFr.showChooseAnother, true)
  assert.equal(takeoutRecoveryFr.showSampleLink, true)
  assert.ok(takeoutRecoveryFr.guidance.title.includes("Takeout"))

  const smallZipRecovery = resolveYoutubeUploadRecovery(
    "en",
    "incorrect_takeout_path",
    "multi_part_or_other_google_takeout",
    IMPORT_ERROR_GUIDANCE.incorrect_takeout_path,
    256 * 1024,
  )
  assert.match(smallZipRecovery.guidance.title, /under 1 MB/i)

  const largeYoutubeZipRecovery = resolveYoutubeUploadRecovery(
    "ja",
    "incorrect_takeout_path",
    "youtube_other_data_only",
    IMPORT_ERROR_GUIDANCE.incorrect_takeout_path,
    150 * 1024 * 1024,
  )
  assert.match(largeYoutubeZipRecovery.guidance.title, /100 MB 超/)
})

test("YouTube importer detects TikTok and Apple Music exports and Google Takeout archive_browser.html", async () => {
  const tiktokJsonZip = zipSync({
    "user_data_tiktok.json": new TextEncoder().encode(
      JSON.stringify({ "Your Activity": { "Watch History": { VideoList: [] } } }),
    ),
  })
  await assert.rejects(extractWatchHistoryFromZip(tiktokJsonZip), (error: unknown) => {
    assert.ok(error instanceof YoutubeImportError)
    return error.code === "incorrect_takeout_path" && error.reason === "tiktok_export_in_youtube"
  })

  const tiktokTxtZip = zipSync({
    "Your Activity/Watch History.txt": new TextEncoder().encode(
      "Date: 2026-12-20 12:00:00\nLink: https://www.tiktokv.com/share/video/7679234095653670158/\n",
    ),
  })
  await assert.rejects(extractWatchHistoryFromZip(tiktokTxtZip), (error: unknown) => {
    assert.ok(error instanceof YoutubeImportError)
    return error.code === "incorrect_takeout_path" && error.reason === "tiktok_export_in_youtube"
  })

  assert.throws(
    () =>
      parseYoutubeJson(
        JSON.stringify({
          "Your Activity": {
            "Watch History": {
              VideoList: [{ Date: "2026-12-20 12:00:00", Link: "https://www.tiktokv.com/share/video/7679234095653670158/" }],
            },
          },
        }),
      ),
    (error: unknown) => error instanceof YoutubeImportError && error.reason === "tiktok_export_in_youtube",
  )

  const appleMusicZip = zipSync({
    "Apple Media Services information/Apple_Media_Services.zip": new Uint8Array([80, 75, 5, 6]),
  })
  await assert.rejects(extractWatchHistoryFromZip(appleMusicZip), (error: unknown) => {
    assert.ok(error instanceof YoutubeImportError)
    return error.code === "incorrect_takeout_path" && error.reason === "apple_music_export_in_youtube"
  })

  const largeCss = "body{color:#000}".repeat(1500) // >24 KB inline CSS before body
  const archiveBrowserHtml = `<!DOCTYPE html><html><head><meta charset="UTF-8"><title>Google Data Export Archive Contents</title><style type="text/css">${largeCss}</style></head><body><div class="service_name">YouTube</div></body></html>`
  const archiveBrowserFile = new File([archiveBrowserHtml], "archive_browser.html", { type: "text/html" })
  await assert.rejects(readYoutubeHistoryFile(archiveBrowserFile), (error: unknown) => {
    assert.ok(error instanceof YoutubeImportError)
    return error.code === "incorrect_takeout_path" && error.reason === "saved_webpage_html"
  })

  const renamedArchiveBrowser = new File([archiveBrowserHtml], "Takeout-index.html", { type: "text/html" })
  await assert.rejects(readYoutubeHistoryFile(renamedArchiveBrowser), (error: unknown) => {
    assert.ok(error instanceof YoutubeImportError)
    return error.code === "incorrect_takeout_path" && error.reason === "saved_webpage_html"
  })

  const tiktokRecovery = resolveYoutubeUploadRecovery(
    "es",
    "incorrect_takeout_path",
    "tiktok_export_in_youtube",
    IMPORT_ERROR_GUIDANCE.incorrect_takeout_path,
  )
  assert.equal(tiktokRecovery.showTikTokLink, true)
  assert.equal(tiktokRecovery.showSpotifyLink, false)
  assert.equal(tiktokRecovery.tone, "emerald")
  assert.match(tiktokRecovery.labels.openTikTok, /TikTok/)

  const appleRecovery = resolveYoutubeUploadRecovery(
    "ja",
    "incorrect_takeout_path",
    "apple_music_export_in_youtube",
    IMPORT_ERROR_GUIDANCE.incorrect_takeout_path,
  )
  assert.equal(appleRecovery.showAppleMusicLink, true)
  assert.equal(appleRecovery.tone, "emerald")
  assert.match(appleRecovery.labels.openAppleMusic, /Apple Music/)
})

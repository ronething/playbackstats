import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import test from "node:test"
import { strToU8, zipSync } from "fflate"

import {
  analyzeNetflixDataset,
  classifyNetflixDevice,
  parseNetflixTitle,
} from "../lib/netflix-analysis.ts"
import {
  analyzeNetflixGenres,
  getNetflixGenreCatalogSize,
  lookupNetflixTitleGenres,
} from "../lib/netflix-genres.ts"
import {
  NetflixImportError,
  detectQuickDateOrder,
  parseNetflixDurationSeconds,
  parseNetflixUtcTimestamp,
  processNetflixFileBatch,
} from "../lib/netflix-import.ts"
import {
  createQuickSampleNetflixDataset,
  createSampleNetflixDataset,
} from "../lib/netflix-sample-datasets.ts"
import { buildNetflixShareCardModel } from "../lib/netflix-share-card.ts"

function makeBlobFile(bytes: Uint8Array, name: string): Blob & { name: string } {
  const copy = new Uint8Array(bytes.byteLength)
  copy.set(bytes)
  const blob = new Blob([copy]) as Blob & { name: string }
  blob.name = name
  return blob
}

test("parseNetflixTitle distinguishes multilingual series from colon-subtitled movies", () => {
  const enSeries = parseNetflixTitle("Stranger Things: Season 4: Chapter One: The Hellfire Club")
  assert.equal(enSeries.isSeries, true)
  assert.equal(enSeries.showTitle, "Stranger Things")
  assert.equal(enSeries.seasonLabel, "Season 4")

  const deSeries = parseNetflixTitle("Dark: Staffel 2: Anfänge und Enden")
  assert.equal(deSeries.isSeries, true)
  assert.equal(deSeries.showTitle, "Dark")
  assert.equal(deSeries.seasonLabel, "Staffel 2")

  const jaSeries = parseNetflixTitle("ストレンジャー・シングス: シーズン1: 第1話")
  assert.equal(jaSeries.isSeries, true)
  assert.equal(jaSeries.showTitle, "ストレンジャー・シングス")

  const colonMovie = parseNetflixTitle("Glass Onion: A Knives Out Mystery")
  assert.equal(colonMovie.isSeries, false)
  assert.equal(colonMovie.showTitle, "Glass Onion: A Knives Out Mystery")
})

test("parseNetflixDurationSeconds and UTC timestamp conversion apply local timezone offset accurately", () => {
  assert.equal(parseNetflixDurationSeconds("01:23:45"), 5025)
  assert.equal(parseNetflixDurationSeconds("00:05:30"), 330)
  assert.equal(parseNetflixDurationSeconds("bad"), 0)

  // 2026-07-10 16:30:00 UTC in UTC+8 (timezoneOffsetMinutes = -480) -> 2026-07-11 00:30 local
  const tokyo = parseNetflixUtcTimestamp("2026-07-10 16:30:00", -480)
  assert.ok(tokyo)
  assert.equal(tokyo.localDate, "2026-07-11")
  assert.equal(tokyo.localHour, 0)

  // Device classifier
  assert.equal(classifyNetflixDevice("Apple TV 4K"), "STREAMING_BOX")
  assert.equal(classifyNetflixDevice("LG WebOS Smart TV"), "SMART_TV")
  assert.equal(classifyNetflixDevice("Chrome PC (Cadmium)"), "WEB_BROWSER")
  assert.equal(classifyNetflixDevice("Sony PS5"), "GAME_CONSOLE")
})

test("Track A Quick 2-column NetflixViewingHistory.csv auto-detects DMY/MDY dates and never fabricates watch hours", async () => {
  // German/EU DD.MM.YY format with colon-subtitled movie + multi-episode K-drama without "Season" word
  const csv = [
    "Titel,Datum",
    '"Glass Onion: A Knives Out Mystery","24.11.26"',
    '"Dark: Staffel 1: Geheimnisse","23.11.26"',
    '"Dark: Staffel 1: Lügen","23.11.26"',
    '"Dark: Staffel 1: Gestern und heute","23.11.26"',
    '"Squid Game: Red Light, Green Light","20.11.26"',
    '"Squid Game: Hell","21.11.26"',
  ].join("\n")

  const order = detectQuickDateOrder(["24.11.26", "23.11.26", "20.11.26"])
  assert.equal(order.order, "DMY")

  const dataset = await processNetflixFileBatch({
    entries: [{ file: makeBlobFile(strToU8(csv), "NetflixViewingHistory.csv") }],
  })

  assert.equal(dataset.source.mode, "quick_csv")
  assert.equal(dataset.source.hasExactDuration, false)
  assert.equal(dataset.source.hasTimeOfDay, false)

  const analysis = analyzeNetflixDataset(dataset, "all")
  assert.equal(analysis.totalPlays, 6)
  assert.equal(analysis.totalHours, 0)
  assert.equal(analysis.hasExactDuration, false)
  // Glass Onion stays Movie; Dark & Squid Game (2 distinct episodes sharing prefix) both classified as Series
  assert.equal(analysis.moviesCount, 1)
  assert.equal(analysis.seriesCount, 2)
  assert.equal(analysis.bingeStats.sessionCount, 1)
  assert.equal(analysis.bingeStats.topSessions[0]?.showTitle, "Dark")
  assert.equal(analysis.dnfRadar.totalCount, 0) // Honest: no DNF without duration

  const quickCard = buildNetflixShareCardModel({ analysis })
  assert.equal(quickCard.editionLabel, "NETFLIX DNA · QUICK CSV")
  assert.equal(quickCard.heroValue, "6")
  assert.doesNotMatch(quickCard.heroValue, /hr/i)
})

test("Track B Full GDPR ZIP strips autoplay trailers, isolates household profiles, detects DNF radar, and computes exact Cost/Hr", async () => {
  const viewingActivityCsv = [
    "Profile Name,Start Time,Duration,Attributes,Title,Supplemental Video Type,Device Type,Bookmark,Latest Bookmark,Country",
    'Alex,2026-10-01 20:00:00,00:55:00,,Dark: Season 1: Secrets,,Apple TV 4K,00:55:00,00:55:00,US (United States)',
    'Alex,2026-10-01 21:00:00,00:50:00,,Dark: Season 1: Lies,,Apple TV 4K,00:50:00,00:50:00,US (United States)',
    'Alex,2026-10-01 22:00:00,00:52:00,,Dark: Season 1: Past and Present,,Apple TV 4K,00:52:00,00:52:00,US (United States)',
    'Alex,2026-10-02 21:15:00,00:01:30,Autoplayed: user action: None;,Dark (Trailer),HOOK,Apple TV 4K,00:01:30,Not latest view,US (United States)',
    'Alex,2026-08-01 22:00:00,00:08:00,,Red Notice,,LG WebOS Smart TV,00:08:00,00:08:00,US (United States)',
    'Alex,2026-07-15 21:00:00,00:18:00,,1899: Season 1: The Ship,,Chrome PC,00:18:00,00:18:00,US (United States)',
    'Alex,2026-10-20 20:00:00,02:19:00,,Glass Onion: A Knives Out Mystery,,LG WebOS Smart TV,02:19:00,02:19:00,US (United States)',
    'Maya,2026-10-12 19:00:00,01:00:00,,The Queen\'s Gambit: Limited Series: Openings,,iPad Pro,01:00:00,01:00:00,US (United States)',
  ].join("\n")

  const billingHistoryCsv = [
    "Transaction Date,Service Date,Description,Item Price Amt,Currency,Tax Amt,Gross Sale Amt,Pmt Status,Mop Last 4",
    "2026-09-01,2026-09-01,Streaming Subscription,17.99,USD,0.00,17.99,APPROVED,4242",
    "2026-10-01,2026-10-01,Streaming Subscription,17.99,USD,0.00,17.99,APPROVED,4242",
    "2026-10-02,2026-10-02,Declined Retry,17.99,USD,0.00,17.99,DECLINED,4242",
  ].join("\n")

  const myListCsv = [
    "Profile Name,Title Name,Utc Added Date",
    "Alex,Dark,2026-01-05",
    "Alex,The Irishman,2025-06-12",
  ].join("\n")

  const zipBytes = zipSync({
    "CONTENT_INTERACTION/ViewingActivity.csv": strToU8(viewingActivityCsv),
    "CONTENT_INTERACTION/Clickstream.csv": strToU8("should_be_ignored,1,2,3"),
    "IP_ADDRESSES/IpAddressesLogin.csv": strToU8("ip,1.2.3.4"),
    "PAYMENT_AND_BILLING/BillingHistory.csv": strToU8(billingHistoryCsv),
    "CONTENT_INTERACTION/MyList.csv": strToU8(myListCsv),
  })

  const dataset = await processNetflixFileBatch({
    entries: [{ file: makeBlobFile(zipBytes, "netflix-report.zip") }],
    timezoneOffsetMinutes: 0,
  })

  assert.equal(dataset.source.mode, "deep_gdpr")
  assert.equal(dataset.source.hasExactDuration, true)
  assert.equal(dataset.source.hasBillingRoi, true)
  assert.equal(dataset.source.hasMyList, true)
  assert.deepEqual(dataset.profiles.sort(), ["Alex", "Maya"])
  // Declined invoice excluded
  assert.equal(dataset.billingRecords.length, 2)

  // Isolate Alex profile only
  const alex = analyzeNetflixDataset(dataset, "all", { profile: "Alex" })
  assert.equal(alex.totalPlays, 6) // 7 Alex rows minus 1 HOOK trailer
  assert.equal(alex.trailerTax.count, 1)
  assert.equal(alex.dnfRadar.totalCount, 2) // Red Notice (8m) + 1899 (18m, 1 ep)
  assert.equal(alex.myListGraveyard.unwatchedCount, 1) // The Irishman unwatched; Dark watched
  assert.ok(alex.subscriptionRoi)
  assert.equal(alex.subscriptionRoi.mode, "exact_billing")
  assert.equal(alex.subscriptionRoi.totalSpent, 35.98)
  assert.ok(alex.subscriptionRoi.costPerHour > 0)

  const card = buildNetflixShareCardModel({ analysis: alex, showCostPerHour: true })
  assert.equal(card.platform, "netflix")
  assert.equal(card.editionLabel, "NETFLIX DNA · GDPR DEEP")
  assert.match(card.heroValue, /hr$/)
  assert.equal(card.subStats[1]?.unit, "Abandoned")
  assert.equal(card.subStats[2]?.unit, "Cost / Hour")
})

test("processNetflixFileBatch rejects wrong-platform exports with actionable error code", async () => {
  const ytJson = strToU8('[{"header":"YouTube","title":"Watched Test"}]')
  await assert.rejects(
    () =>
      processNetflixFileBatch({
        entries: [{ file: makeBlobFile(ytJson, "watch-history.json") }],
      }),
    (err: unknown) => err instanceof NetflixImportError && err.code === "wrong_platform",
  )
})

test("Dual synthetic Netflix sample datasets produce rich Deep and honest Quick analytics", () => {
  const deep = createSampleNetflixDataset()
  const deepAnalysis = analyzeNetflixDataset(deep, "all", { profile: "Alex" })
  assert.equal(deepAnalysis.mode, "deep_gdpr")
  assert.ok(deepAnalysis.totalHours > 80)
  assert.ok(deepAnalysis.trailerTax.count >= 50)
  assert.ok(deepAnalysis.dnfRadar.totalCount >= 5)
  assert.ok(deepAnalysis.subscriptionRoi && deepAnalysis.subscriptionRoi.costPerHour > 0)
  assert.ok(deepAnalysis.myListGraveyard.unwatchedCount >= 4)

  const quick = createQuickSampleNetflixDataset()
  const quickAnalysis = analyzeNetflixDataset(quick, "all")
  assert.equal(quickAnalysis.mode, "quick_csv")
  assert.equal(quickAnalysis.hasExactDuration, false)
  assert.equal(quickAnalysis.totalHours, 0)
  assert.ok(quickAnalysis.totalPlays > 80)
})

function readFixtureBytes(relativePath: string): Uint8Array {
  return new Uint8Array(readFileSync(new URL(relativePath, import.meta.url)))
}

test("Anonymized Track A fixtures parse US MDY and international DMY hyphen dates plus localized series markers", async () => {
  const usDataset = await processNetflixFileBatch({
    entries: [{ file: makeBlobFile(readFixtureBytes("./fixtures/netflix/quick-us-mdy.csv"), "NetflixViewingHistory.csv") }],
  })
  assert.equal(usDataset.source.mode, "quick_csv")
  assert.equal(usDataset.source.dateFormatDetected, "MM/DD/YY")
  const usAnalysis = analyzeNetflixDataset(usDataset, "all")
  assert.equal(usAnalysis.totalPlays, 8)
  assert.equal(usAnalysis.totalHours, 0)
  assert.equal(usAnalysis.moviesCount, 1) // Glass Onion
  assert.equal(usAnalysis.seriesCount, 3) // House, M.D. / Breaking Bad / Love, Death & Robots
  assert.equal(usAnalysis.bingeStats.topSessions[0]?.showTitle, "House, M.D.")

  const intlDataset = await processNetflixFileBatch({
    entries: [{ file: makeBlobFile(readFixtureBytes("./fixtures/netflix/quick-intl-dmy.csv"), "NetflixViewingHistory.csv") }],
  })
  assert.equal(intlDataset.source.mode, "quick_csv")
  assert.equal(intlDataset.source.dateFormatDetected, "DD/MM/YY")
  const intlAnalysis = analyzeNetflixDataset(intlDataset, "all")
  assert.equal(intlAnalysis.totalPlays, 8)
  assert.equal(intlAnalysis.moviesCount, 1) // Forrest Gump
  assert.equal(intlAnalysis.seriesCount, 4) // La casa de papel, Estado Zero (Minissérie), Pablo Escobar (Episode 49), Dark (Temporada)
  assert.equal(intlAnalysis.bingeStats.topSessions[0]?.showTitle, "La casa de papel")
  assert.equal(intlAnalysis.earliestDate, "2026-11-05")
  assert.equal(intlAnalysis.latestDate, "2026-11-24")
})

test("Anonymized Track B GDPR fixture ZIP dedupes real BillingHistory rows, parses Utc Title Add Date, and filters passive autoplay clips", async () => {
  const zipBytes = zipSync({
    "CONTENT_INTERACTION/ViewingActivity.csv": readFixtureBytes(
      "./fixtures/netflix/gdpr-report/CONTENT_INTERACTION/ViewingActivity.csv",
    ),
    "PAYMENT_AND_BILLING/BillingHistory.csv": readFixtureBytes(
      "./fixtures/netflix/gdpr-report/PAYMENT_AND_BILLING/BillingHistory.csv",
    ),
    "CONTENT_INTERACTION/MyList.csv": readFixtureBytes(
      "./fixtures/netflix/gdpr-report/CONTENT_INTERACTION/MyList.csv",
    ),
    "CLICKSTREAM/Clickstream.txt": strToU8("ignored clickstream"),
    "IP_ADDRESSES/IpAddressesLogin.csv": strToU8("ip,127.0.0.1"),
  })

  const dataset = await processNetflixFileBatch({
    entries: [{ file: makeBlobFile(zipBytes, "netflix-report.zip") }],
    timezoneOffsetMinutes: 0,
  })

  assert.equal(dataset.source.mode, "deep_gdpr")
  assert.deepEqual(dataset.profiles.sort(), ["Alex", "Sam"])

  // 12 raw billing rows across 4 months -> deduped to exactly 4 settled/recovery invoices ($71.96)
  assert.equal(dataset.billingRecords.length, 4)
  const totalBilled = Number(
    dataset.billingRecords.reduce((sum, rec) => sum + rec.amount, 0).toFixed(2),
  )
  assert.equal(totalBilled, 71.96)

  // Real MyList.csv column "Utc Title Add Date" is parsed instead of left empty
  const irishman = dataset.myListItems.find((item) => item.title === "The Irishman")
  assert.equal(irishman?.addedDate, "2025-06-12")

  const alex = analyzeNetflixDataset(dataset, "all", { profile: "Alex" })
  // 11 Alex rows: 3 stripped (HOOK + lowercase hook + 2s passive Autoplayed clip), 8 real watches kept
  // (including the 48-minute Autoplayed Breaking Bad episode!)
  assert.equal(alex.totalPlays, 8)
  assert.equal(alex.trailerTax.count, 3)
  assert.equal(alex.dnfRadar.totalCount, 2) // Red Notice (8m) + 1899 (18m)
  assert.equal(alex.myListGraveyard.unwatchedCount, 2) // The Irishman + Ripley
  assert.equal(alex.myListGraveyard.oldestUnwatched[0]?.addedDate, "2025-06-12")
  assert.equal(alex.subscriptionRoi?.mode, "exact_billing")
  assert.equal(alex.subscriptionRoi?.totalSpent, 71.96)
})

test("Offline static Netflix genre catalog matches exact multilingual titles without fuzzy mismatches", async () => {
  assert.ok(getNetflixGenreCatalogSize() >= 15_000)

  const darkGenres = lookupNetflixTitleGenres("Dark").map((g) => g.id)
  assert.ok(darkGenres.includes("scifi"))
  assert.ok(darkGenres.includes("thriller"))

  // Multilingual exact lookups & parenthetical qualifier fallback
  assert.ok(lookupNetflixTitleGenres("イカゲーム").some((g) => g.id === "thriller"))
  assert.ok(lookupNetflixTitleGenres("Haus des Geldes").some((g) => g.id === "crime"))
  assert.ok(lookupNetflixTitleGenres("Estado Zero").some((g) => g.id === "drama"))
  assert.ok(lookupNetflixTitleGenres("The Office (U.S.)").some((g) => g.id === "comedy"))

  // No fuzzy/substring false positives on unknown titles
  assert.deepEqual(lookupNetflixTitleGenres("Dark Totally Unrelated Fictional Title 9999"), [])

  // Deep GDPR sample proportional genre breakdown + Share Card integration
  const deep = analyzeNetflixDataset(createSampleNetflixDataset(), "all", { profile: "Alex" })
  const deepGenres = analyzeNetflixGenres(deep)
  assert.equal(deepGenres.matchedTitlesCount, deepGenres.totalTitlesCount)
  assert.equal(deepGenres.matchedWeightPct, 100)
  assert.ok(deepGenres.topGenre && deepGenres.topGenre.hours > 0)
  const totalShare = deepGenres.genres.reduce((sum, g) => sum + g.sharePct, 0)
  assert.ok(totalShare >= 98 && totalShare <= 102, `Expected sharePct sum ~100, got ${totalShare}`)

  const deepCard = buildNetflixShareCardModel({ analysis: deep, genres: deepGenres })
  assert.equal(deepCard.traits[0], deepGenres.topGenre?.label)
  assert.ok(deepCard.rhythm.some((r) => r.label === "Top genre" && r.value === deepGenres.topGenre?.label))

  // Track A international DMY fixture produces honest genre breakdown with zero fabricated hours
  const intlDataset = await processNetflixFileBatch({
    entries: [{ file: makeBlobFile(readFixtureBytes("./fixtures/netflix/quick-intl-dmy.csv"), "NetflixViewingHistory.csv") }],
  })
  const intlAnalysis = analyzeNetflixDataset(intlDataset, "all")
  const intlGenres = analyzeNetflixGenres(intlAnalysis)
  assert.equal(intlGenres.matchedTitlesCount, intlGenres.totalTitlesCount)
  assert.equal(intlGenres.topGenre?.hours, 0)
  assert.ok(intlGenres.genres.some((g) => g.id === "drama"))
})

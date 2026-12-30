import assert from "node:assert/strict"
import test from "node:test"

import { analyzeYoutubeHistory } from "../lib/youtube-analysis.ts"
import {
  YoutubeHtmlStreamParser,
  decodeHtmlEntities,
  parseTakeoutHtmlTimestamp,
  parseYoutubeHtml,
} from "../lib/youtube-html-parser.ts"

function buildCard({
  header = "YouTube",
  body,
  caption = '<b>Products:</b><br>&emsp;YouTube<br><b>Why is this here?</b><br>&emsp;Saved because YouTube watch history is on.',
}: {
  header?: string
  body: string
  caption?: string
}) {
  return (
    `<div class="outer-cell mdl-cell mdl-cell--12-col mdl-shadow--2dp"><div class="mdl-grid">` +
    `<div class="header-cell mdl-cell mdl-cell--12-col"><p class="mdl-typography--title">${header}<br></p></div>` +
    `<div class="content-cell mdl-cell mdl-cell--6-col mdl-typography--body-1">${body}</div>` +
    `<div class="content-cell mdl-cell mdl-cell--6-col mdl-typography--body-1 mdl-typography--text-right"></div>` +
    `<div class="content-cell mdl-cell mdl-cell--12-col mdl-typography--caption">${caption}</div>` +
    `</div></div>`
  )
}

test("decodes named, decimal, and hex HTML entities", () => {
  assert.equal(decodeHtmlEntities("Rock &amp; Roll &#39;Live&#x27; &lt;2026&gt;"), "Rock & Roll 'Live' <2026>")
  assert.equal(decodeHtmlEntities("Plain text without entities"), "Plain text without entities")
})

test("parses Google Takeout HTML timestamps across global locales and timezones", () => {
  const cases: Array<[string, string]> = [
    // English (US, UK, AU, IN) including Unicode narrow no-break space U+202F
    ["Dec 2, 2026, 3:45:12\u202fPM EST", "2026-12-02T20:45:12.000Z"],
    ["Dec 2, 2026, 12:05:00 AM UTC", "2026-12-02T00:05:00.000Z"],
    ["2 Dec 2026, 15:45:12 GMT", "2026-12-02T15:45:12.000Z"],
    ["2 Sept 2026, 09:30:00 BST", "2026-09-02T08:30:00.000Z"],
    ["2 Dec 2026, 21:15:00 IST", "2026-12-02T15:45:00.000Z"],
    // German
    ["02.12.2026, 15:45:12 MEZ", "2026-12-02T14:45:12.000Z"],
    ["2. Dez. 2026, 15:45:12 MEZ", "2026-12-02T14:45:12.000Z"],
    ["15. März 2026 um 08:10:00 CET", "2026-03-15T07:10:00.000Z"],
    // French & French Canadian
    ["2 déc. 2026, 15:45:12 UTC+1", "2026-12-02T14:45:12.000Z"],
    ["14 févr. 2026 à 18:00:00 CET", "2026-02-14T17:00:00.000Z"],
    ["2 déc. 2026, 15 h 45 min 12 s UTC-5", "2026-12-02T20:45:12.000Z"],
    // Spanish (ES & LatAm with spaced p. m.)
    ["2 dic 2026, 15:45:12 CET", "2026-12-02T14:45:12.000Z"],
    ["2 de dic. de 2026, 3:45:12 p. m. GMT-5", "2026-12-02T20:45:12.000Z"],
    // Portuguese (BR)
    ["2 de dez. de 2026 15:45:12 BRT", "2026-12-02T18:45:12.000Z"],
    // Italian & Dutch
    ["2 dic 2026, 15:45:12 CET", "2026-12-02T14:45:12.000Z"],
    ["14 mrt. 2026, 10:20:30 CET", "2026-03-14T09:20:30.000Z"],
    // Polish
    ["2 gru 2026, 15:45:12 CET", "2026-12-02T14:45:12.000Z"],
    ["10 paź 2026, 12:00:00 CEST", "2026-10-10T10:00:00.000Z"],
    // Russian & Ukrainian
    ["2 дек. 2026 г., 15:45:12 MSK", "2026-12-02T12:45:12.000Z"],
    ["2 груд. 2026 р., 15:45:12 EET", "2026-12-02T13:45:12.000Z"],
    // Greek
    ["2 Δεκ 2026, 3:45:12 μ.μ. EET", "2026-12-02T13:45:12.000Z"],
    // Hungarian (Y-M-D named month + du.)
    ["2026. dec. 2. 15:45:12 CET", "2026-12-02T14:45:12.000Z"],
    ["2026. dec. 2. du. 3:45:12 CET", "2026-12-02T14:45:12.000Z"],
    // Finnish (dot-separated time + klo)
    ["2.12.2026 klo 15.45.12 EET", "2026-12-02T13:45:12.000Z"],
    // Norwegian / Turkish / Romanian / Czech / Indonesian / Vietnamese
    ["2. des. 2026, 15:45:12 CET", "2026-12-02T14:45:12.000Z"],
    ["2 Ara 2026 15:45:12 TRT", "2026-12-02T12:45:12.000Z"],
    ["2 ian. 2026, 15:45:12 EET", "2026-01-02T13:45:12.000Z"],
    ["2. pro 2026 15:45:12 CET", "2026-12-02T14:45:12.000Z"],
    ["2 Des 2026 15.45.12 WIB", "2026-12-02T08:45:12.000Z"],
    ["2 thg 12, 2026 15:45:12 GMT+7", "2026-12-02T08:45:12.000Z"],
    // Chinese, Japanese, Korean (including CST disambiguation, 시/분/초, day periods, and mid-string TZ)
    ["2026年12月3日 02:06:38 JST", "2026-12-02T17:06:38.000Z"],
    ["2026年12月27日(日) 15:45:12 JST", "2026-12-27T06:45:12.000Z"],
    ["2026年12月3日 下午3:45:12 CST", "2026-12-03T07:45:12.000Z"],
    ["2026年12月27日 UTC 15:45:12", "2026-12-27T15:45:12.000Z"],
    ["2026年12月27日 GMT+8 15:45:12", "2026-12-27T07:45:12.000Z"],
    ["2026年1月15日 晚上10:35:20 [GMT+8]", "2026-01-15T14:35:20.000Z"],
    ["Dec 3, 2026, 3:45:12 PM CST", "2026-12-03T21:45:12.000Z"],
    ["2026. 12. 3. 오후 3:45:12 KST", "2026-12-03T06:45:12.000Z"],
    ["2026. 12. 27. 오후 3시 45분 12초 KST", "2026-12-27T06:45:12.000Z"],
    ["2026년 12월 27일 (일) 오후 3시 45분 12초 GMT+09:00", "2026-12-27T06:45:12.000Z"],
    ["2026/12/03 15:45:12 JST", "2026-12-03T06:45:12.000Z"],
    // Thai (Gregorian & Buddhist Era พ.ศ., dotted month abbreviations, นาฬิกา/นาที/วินาที, น.)
    ["27 ธ.ค. 2569 15 นาฬิกา 45 นาที 12 วินาที ICT", "2026-12-27T08:45:12.000Z"],
    ["28 ธ.ค. 2569, 15:45:12 GMT+07:00", "2026-12-28T08:45:12.000Z"],
    ["28 ธ.ค. พ.ศ. 2569 15:45:12 น. ICT", "2026-12-28T08:45:12.000Z"],
    ["28 ธันวาคม 2026 เวลา 15:45:12 GMT+07:00", "2026-12-28T08:45:12.000Z"],
    // Vietnamese (time + TZ before date), Malay (PG/PTG), Arabic, Hebrew, Hindi, Bengali, Baltic/Slavic
    ["15:45:12 UTC 27 thg 12, 2026", "2026-12-27T15:45:12.000Z"],
    ["lúc 15:45:12 GMT+7 27 tháng 12, 2026", "2026-12-27T08:45:12.000Z"],
    ["15 Ogo 2026, 10:35:20 PTG MYT", "2026-08-15T14:35:20.000Z"],
    ["27 Dis 2026, 12:05:00 PG MYT", "2026-12-26T16:05:00.000Z"],
    ["٢٧\u200f/١٢\u200f/٢٠٢٦، ٣:٤٥:١٢ م غرينتش+٣", "2026-12-27T12:45:12.000Z"],
    ["27 ديسمبر 2026 في 3:45:12 م GMT+03:00", "2026-12-27T12:45:12.000Z"],
    ["27 בדצמ׳ 2026, 15:45:12 GMT+2", "2026-12-27T13:45:12.000Z"],
    ["27 दिस॰ 2026, 3:45:12 pm IST", "2026-12-27T10:15:12.000Z"],
    ["১৫ সেপ, ২০২৬, ৮:৩৫:২০ PM GMT+6", "2026-09-15T14:35:20.000Z"],
    ["27. pro 2026. 15:45:12 CET", "2026-12-27T14:45:12.000Z"],
    ["2026. gada 27. dec. 15:45:12 EET", "2026-12-27T13:45:12.000Z"],
    ["2026 m. gruodžio 27 d. 15:45:12 EET", "2026-12-27T13:45:12.000Z"],
    ["15.01.2026 г., 16:35:20 ч. Гринуич+2", "2026-01-15T14:35:20.000Z"],
  ]

  for (const [input, expected] of cases) {
    assert.equal(parseTakeoutHtmlTimestamp(input), expected, `Failed to parse: ${input}`)
  }

  // Unknown timezone token gracefully falls back to local wall-clock time (UTC in test script)
  assert.equal(parseTakeoutHtmlTimestamp("2 Dec 2026, 15:45:12 XYZT"), "2026-12-02T15:45:12.000Z")
  assert.equal(parseTakeoutHtmlTimestamp("not a timestamp"), null)
  // Do not convert out-of-range Buddhist-era-like years when Thai script is absent
  assert.equal(parseTakeoutHtmlTimestamp("28 Dec 2569, 15:45:12 UTC"), null)
})

test("parses Korean and Thai localized Takeout HTML cards end-to-end", () => {
  const html = [
    "<html><body>",
    buildCard({
      body: '<a href="https://www.youtube.com/watch?v=kr-1">한국어 테스트</a>을(를) 시청했습니다.<br><a href="https://www.youtube.com/channel/UCkr">한국 채널</a><br>2026. 12. 27. 오후 3시 45분 12초 KST<br>',
    }),
    buildCard({
      body: 'ดูแล้ว <a href="https://www.youtube.com/watch?v=th-1">วิดีโอทดสอบ</a><br><a href="https://www.youtube.com/channel/UCth">ช่องไทย</a><br>28 ธ.ค. 2569 15 นาฬิกา 45 นาที 12 วินาที ICT<br>',
    }),
    "</body></html>",
  ].join("")

  const parsed = parseYoutubeHtml(html)
  assert.equal(parsed.totalCards, 2)
  assert.equal(parsed.unparsedDateCards, 0)
  assert.equal(parsed.records.length, 2)
  assert.equal(parsed.records[0].time, "2026-12-27T06:45:12.000Z")
  assert.equal(parsed.records[1].time, "2026-12-28T08:45:12.000Z")

  const analyzed = analyzeYoutubeHistory(parsed.records, { excludeAdsAndNonVideo: true })
  assert.equal(analyzed.stats.totalVideos, 2)
  assert.equal(analyzed.stats.uniqueChannels, 2)
})

test("parses Takeout HTML cards with channels, YouTube Music, Google Ads, removed videos, and non-video entries", () => {
  const html = [
    "<html><head><title>My Activity</title><style>.x{color:red}</style></head><body>",
    buildCard({
      body: 'Watched\u00a0<a href="https://www.youtube.com/watch?v=vid-1">Demo &amp; Guide</a><br><a href="https://www.youtube.com/channel/UC1">Sample Creator</a><br>Dec 2, 2026, 3:45:12\u202fPM EST<br>',
    }),
    buildCard({
      header: "YouTube Music",
      body: 'Watched\u00a0<a href="https://music.youtube.com/watch?v=song-1">Night Theme</a><br><a href="https://www.youtube.com/channel/UC2">Ambient Artist</a><br>2026年12月3日 02:06:38 JST<br>',
    }),
    buildCard({
      body: 'Watched\u00a0<a href="https://www.youtube.com/watch?v=ad-1">Sponsored Clip</a><br>2. Dez. 2026, 15:45:12 MEZ<br>',
      caption: '<b>商品：</b><br>&emsp;YouTube<br><b>详细信息：</b><br>&emsp;From Google Ads<br>',
    }),
    buildCard({
      body: 'Watched a video that has been removed<br>2 déc. 2026, 15:45:12 UTC+1<br>',
    }),
    buildCard({
      body: '<a href="https://www.youtube.com/watch?v=jp-1">日本語タイトル</a> を視聴しました<br><a href="https://www.youtube.com/channel/UC3">日本のチャンネル</a><br>2026/12/03 10:00:00 JST<br>',
    }),
    "</body></html>",
  ].join("")

  const parsed = parseYoutubeHtml(html)
  assert.equal(parsed.totalCards, 5)
  assert.equal(parsed.unparsedDateCards, 0)
  assert.equal(parsed.records.length, 5)

  assert.equal(parsed.records[0].title, "Demo & Guide")
  assert.equal(parsed.records[0].titleUrl, "https://www.youtube.com/watch?v=vid-1")
  assert.deepEqual(parsed.records[0].subtitles, [
    { name: "Sample Creator", url: "https://www.youtube.com/channel/UC1" },
  ])

  assert.equal(parsed.records[4].title, "日本語タイトル")

  // Verify full compatibility with downstream analyzer (including default ad exclusion)
  const withoutAds = analyzeYoutubeHistory(parsed.records, { excludeAdsAndNonVideo: true })
  assert.equal(withoutAds.stats.totalVideos, 4)
  assert.equal(withoutAds.stats.uniqueChannels, 3)

  const withoutMusic = analyzeYoutubeHistory(parsed.records, {
    excludeAdsAndNonVideo: true,
    excludeYoutubeMusic: true,
  })
  assert.equal(withoutMusic.stats.totalVideos, 3)
})

test("streaming HTML parser handles arbitrary chunk splits identically to full-string parsing", () => {
  const html = [
    "<html><head><title>Activity</title></head><body>",
    buildCard({
      body: 'Watched\u00a0<a href="https://www.youtube.com/watch?v=a1">First 🎬 Video</a><br><a href="https://www.youtube.com/channel/UC1">Creator A</a><br>Dec 1, 2026, 10:00:00 AM UTC<br>',
    }),
    buildCard({
      body: 'Watched\u00a0<a href="https://www.youtube.com/watch?v=a2">Second Video</a><br><a href="https://www.youtube.com/channel/UC2">Creator B</a><br>Dec 2, 2026, 11:00:00 AM UTC<br>',
    }),
    buildCard({
      body: 'Watched\u00a0<a href="https://www.youtube.com/watch?v=a3">Third Video</a><br><a href="https://www.youtube.com/channel/UC1">Creator A</a><br>Dec 3, 2026, 12:00:00 PM UTC<br>',
    }),
    "</body></html>",
  ].join("")

  const expected = parseYoutubeHtml(html)

  // Feed tiny 17-char chunks so markers, tags, and entities split across chunk boundaries
  const stream = new YoutubeHtmlStreamParser()
  for (let offset = 0; offset < html.length; offset += 17) {
    stream.push(html.slice(offset, offset + 17))
  }
  const streamed = stream.finish()

  assert.deepEqual(streamed, expected)
})

test("parses HTML cards with extra cell attributes and single-quoted links while skipping right-aligned cells", () => {
  const html =
    '<html><body><div class="outer-cell mdl-cell mdl-cell--12-col"><div class="mdl-grid">' +
    '<div class="header-cell"><p class="mdl-typography--title" dir="auto">YouTube<br></p></div>' +
    '<div class="content-cell mdl-typography--body-1 mdl-typography--text-right"></div>' +
    "<div class=\"content-cell mdl-typography--body-1\" dir=\"ltr\">Watched\u00a0<a href='https://www.youtube.com/watch?v=attr-1'>Attr Video</a><br><a href='https://www.youtube.com/channel/UC9'>Attr Channel</a><br>Dec 2, 2026, 3:45:12 PM EST<br></div>" +
    '<div class="content-cell mdl-typography--caption" dir="ltr"><b>Products:</b><br>&emsp;YouTube Music<br></div>' +
    "</div></div></body></html>"

  const parsed = parseYoutubeHtml(html)
  assert.equal(parsed.records.length, 1)
  assert.equal(parsed.records[0].title, "Attr Video")
  assert.equal(parsed.records[0].titleUrl, "https://www.youtube.com/watch?v=attr-1")
  assert.deepEqual(parsed.records[0].subtitles, [
    { name: "Attr Channel", url: "https://www.youtube.com/channel/UC9" },
  ])
  assert.deepEqual(parsed.records[0].products, ["YouTube Music"])
})

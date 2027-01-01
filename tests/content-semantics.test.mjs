import assert from "node:assert/strict"
import { existsSync, readFileSync } from "node:fs"
import test from "node:test"
import {
  PROMO_VIDEO_EMBED_BASE_URL,
  PROMO_VIDEO_POSTER,
} from "../lib/promo-video.ts"

const youtubePage = readFileSync(new URL("../app/(en)/page.tsx", import.meta.url), "utf8")
const youtubeLanding = readFileSync(new URL("../components/landing-page.tsx", import.meta.url), "utf8")
const localizedContent = readFileSync(new URL("../lib/i18n.ts", import.meta.url), "utf8")
const youtubeSource = `${youtubePage}\n${youtubeLanding}\n${localizedContent}`
const spotifyPage = readFileSync(new URL("../app/(en)/spotify/page.tsx", import.meta.url), "utf8")
const spotifyLandingView = readFileSync(
  new URL("../components/spotify/spotify-landing-view.tsx", import.meta.url),
  "utf8",
)
const spotifyI18n = readFileSync(new URL("../lib/spotify-i18n.ts", import.meta.url), "utf8")
const spotifyAnalyzer = readFileSync(
  new URL("../components/spotify/spotify-analyzer.tsx", import.meta.url),
  "utf8",
)
const spotifySource = `${spotifyPage}\n${spotifyLandingView}\n${spotifyAnalyzer}\n${spotifyI18n}`
const spotifyTrackRanking = readFileSync(
  new URL("../components/spotify/spotify-track-ranking-row.tsx", import.meta.url),
  "utf8",
)
const spotifyInsightsExplorer = readFileSync(
  new URL("../components/spotify/spotify-insights-explorer.tsx", import.meta.url),
  "utf8",
)
const privacyPage = readFileSync(new URL("../app/(en)/privacy/page.tsx", import.meta.url), "utf8")
const youtubeJsonGuide = readFileSync(
  new URL("../app/(en)/guides/youtube-watch-history-json/page.tsx", import.meta.url),
  "utf8",
)
const mostWatchedChannelsGuide = readFileSync(
  new URL("../app/(en)/guides/how-to-see-most-watched-youtube-channels/page.tsx", import.meta.url),
  "utf8",
)
const promoVideoShowcase = readFileSync(
  new URL("../components/promo-video-showcase.tsx", import.meta.url),
  "utf8",
)
const promoVideoConfig = readFileSync(
  new URL("../lib/promo-video.ts", import.meta.url),
  "utf8",
)
const sitemap = readFileSync(new URL("../app/sitemap.ts", import.meta.url), "utf8")

test("YouTube homepage does not present fabricated history as user data", () => {
  assert.doesNotMatch(youtubeSource, /Your viewing history/)
  assert.doesNotMatch(youtubeSource, /12,842|1,318|47 days/)
  assert.match(youtubeSource, /What this YouTube history analyzer measures/)
  assert.match(youtubeSource, /does not include dependable watch duration/)
  assert.match(youtubeSource, /Google Takeout ZIP or watch-history\.json/)
  assert.match(youtubeSource, /How do I see my YouTube stats as a viewer\?/)
  assert.match(youtubeSource, /YouTube History was paused/)
  assert.match(youtubeSource, /Google removed through auto-delete/)
  assert.match(youtubeSource, /href="\/guides\/youtube-watch-history-json"/)
  assert.match(youtubeSource, /localizeGuidePath\(locale, "how-to-see-most-watched-youtube-channels"\)/)
  assert.match(youtubeSource, /localizeGuidePath\(locale, "youtube-recap-not-showing"\)/)
})

test("Spotify page describes the input and calculations in visible content", () => {
  assert.match(spotifySource, /Analyze your/)
  assert.match(spotifySource, /Spotify listening history/)
  assert.match(spotifySource, /Standard Streaming History or Extended Streaming History/)
  assert.match(spotifySource, /separates total listening time from qualified plays/)
  assert.match(spotifySource, /Can I see Spotify stats without logging in\?/)
  assert.match(spotifySource, /How far back will my Spotify stats go\?/)
  assert.match(spotifySource, /What happens to my Spotify stats when I refresh\?/)
  assert.match(spotifySource, /Can I preview tracks from my history\?/)
})

test("Spotify playback stays user-initiated and discloses the third-party boundary", () => {
  const spotifyArtwork = readFileSync(
    new URL("../components/spotify/spotify-artwork.tsx", import.meta.url),
    "utf8",
  )
  assert.match(spotifyTrackRanking, /isActive && links/)
  assert.match(spotifyTrackRanking, /encrypted-media/)
  assert.match(spotifyTrackRanking, /Open in Spotify/)
  assert.match(spotifyTrackRanking, /<SpotifyArtwork/)
  assert.doesNotMatch(spotifyTrackRanking, /preview_url/)
  assert.match(spotifyArtwork, /referrerPolicy="no-referrer"/)
  assert.match(privacyPage, /open\.spotify\.com\/oembed/)
  assert.match(privacyPage, /not loaded until you click Play/)
  assert.match(privacyPage, /does not proxy, cache, download, or receive the/)
})

test("Spotify weekday heatmap exposes exact values on hover and keyboard focus", () => {
  assert.match(spotifyInsightsExplorer, /TooltipProvider/)
  assert.match(spotifyInsightsExplorer, /TooltipTrigger asChild/)
  assert.match(spotifyInsightsExplorer, /listening minutes/)
  assert.match(spotifyInsightsExplorer, /qualified.*play/)
  assert.match(spotifyInsightsExplorer, /aria-label=/)
  assert.match(spotifyInsightsExplorer, /All \{item\.day\}s/)
  assert.match(spotifyInsightsExplorer, /Aggregated across the selected period/)
})

test("Sitemap uses stable page-specific modification dates", () => {
  assert.doesNotMatch(sitemap, /new Date|currentDate/)
  assert.equal((sitemap.match(/lastModified:/g) ?? []).length, 70)
  assert.match(sitemap, /lastModified: "2026-12-30"/)
  assert.match(sitemap, /lastModified: "2026-12-22"/)
  assert.match(sitemap, /lastModified: "2026-12-19"/)
  assert.match(sitemap, /lastModified: "2026-12-17"/)
  assert.match(sitemap, /lastModified: "2026-12-14"/)
  assert.match(sitemap, /lastModified: "2026-12-05"/)
  assert.match(sitemap, /lastModified: "2026-12-04"/)
  assert.match(sitemap, /lastModified: "2026-12-03"/)
  assert.match(sitemap, /lastModified: "2026-12-02"/)
  assert.match(sitemap, /lastModified: "2025-05-04"/)
  assert.match(sitemap, /url: `\$\{baseUrl\}\/youtube-music`/)
  assert.match(sitemap, /url: `\$\{baseUrl\}\/de\/youtube-music`/)
  assert.match(sitemap, /url: `\$\{baseUrl\}\/fr\/youtube-music`/)
  assert.match(sitemap, /url: `\$\{baseUrl\}\/es\/youtube-music`/)
  assert.match(sitemap, /url: `\$\{baseUrl\}\/ja\/youtube-music`/)
  assert.match(sitemap, /url: `\$\{baseUrl\}\/de\/spotify`/)
  assert.match(sitemap, /url: `\$\{baseUrl\}\/fr\/spotify`/)
  assert.match(sitemap, /url: `\$\{baseUrl\}\/es\/spotify`/)
  assert.match(sitemap, /url: `\$\{baseUrl\}\/ja\/spotify`/)
  assert.match(sitemap, /guides\/youtube-recap-not-showing/)
  assert.match(sitemap, /de\/guides\/youtube-recap-not-showing/)
  assert.match(sitemap, /fr\/guides\/youtube-recap-not-showing/)
  assert.match(sitemap, /es\/guides\/youtube-recap-not-showing/)
  assert.match(sitemap, /ja\/guides\/youtube-recap-not-showing/)
  assert.match(sitemap, /de\/guides\/how-to-see-most-watched-youtube-channels/)
  assert.match(sitemap, /fr\/guides\/how-to-see-most-watched-youtube-channels/)
  assert.match(sitemap, /es\/guides\/how-to-see-most-watched-youtube-channels/)
  assert.match(sitemap, /ja\/guides\/how-to-see-most-watched-youtube-channels/)
  assert.match(sitemap, /guides\/how-to-see-most-watched-youtube-videos/)
  assert.match(sitemap, /guides\/spotify-extended-streaming-history/)
  assert.match(sitemap, /de\/guides\/spotify-extended-streaming-history/)
  assert.match(sitemap, /fr\/guides\/spotify-extended-streaming-history/)
  assert.match(sitemap, /es\/guides\/spotify-extended-streaming-history/)
  assert.match(sitemap, /ja\/guides\/spotify-extended-streaming-history/)
  assert.match(sitemap, /guides\/how-to-see-old-spotify-wrapped/)
  assert.match(sitemap, /de\/guides\/how-to-see-old-spotify-wrapped/)
  assert.match(sitemap, /fr\/guides\/how-to-see-old-spotify-wrapped/)
  assert.match(sitemap, /es\/guides\/how-to-see-old-spotify-wrapped/)
  assert.match(sitemap, /ja\/guides\/how-to-see-old-spotify-wrapped/)
  assert.match(sitemap, /guides\/how-to-see-spotify-hours-listened/)
  assert.match(sitemap, /url: `\$\{baseUrl\}\/tiktok`/)
  assert.match(sitemap, /url: `\$\{baseUrl\}\/de\/tiktok`/)
  assert.match(sitemap, /url: `\$\{baseUrl\}\/fr\/tiktok`/)
  assert.match(sitemap, /url: `\$\{baseUrl\}\/es\/tiktok`/)
  assert.match(sitemap, /url: `\$\{baseUrl\}\/ja\/tiktok`/)
  assert.match(sitemap, /guides\/how-to-get-tiktok-wrapped/)
  assert.match(sitemap, /de\/guides\/how-to-get-tiktok-wrapped/)
  assert.match(sitemap, /fr\/guides\/how-to-get-tiktok-wrapped/)
  assert.match(sitemap, /es\/guides\/how-to-get-tiktok-wrapped/)
  assert.match(sitemap, /ja\/guides\/how-to-get-tiktok-wrapped/)
  assert.match(sitemap, /url: `\$\{baseUrl\}\/apple-music`/)
  assert.match(sitemap, /url: `\$\{baseUrl\}\/de\/apple-music`/)
  assert.match(sitemap, /url: `\$\{baseUrl\}\/fr\/apple-music`/)
  assert.match(sitemap, /url: `\$\{baseUrl\}\/es\/apple-music`/)
  assert.match(sitemap, /url: `\$\{baseUrl\}\/ja\/apple-music`/)
  assert.match(sitemap, /guides\/apple-music-play-activity-csv/)
  assert.match(sitemap, /de\/guides\/apple-music-play-activity-csv/)
  assert.match(sitemap, /fr\/guides\/apple-music-play-activity-csv/)
  assert.match(sitemap, /es\/guides\/apple-music-play-activity-csv/)
  assert.match(sitemap, /ja\/guides\/apple-music-play-activity-csv/)
  assert.match(sitemap, /url: `\$\{baseUrl\}\/netflix`/)
  assert.match(sitemap, /url: `\$\{baseUrl\}\/de\/netflix`/)
  assert.match(sitemap, /url: `\$\{baseUrl\}\/fr\/netflix`/)
  assert.match(sitemap, /url: `\$\{baseUrl\}\/es\/netflix`/)
  assert.match(sitemap, /url: `\$\{baseUrl\}\/ja\/netflix`/)
  assert.match(sitemap, /guides\/netflix-viewing-activity-csv/)
  assert.match(sitemap, /de\/guides\/netflix-viewing-activity-csv/)
  assert.match(sitemap, /fr\/guides\/netflix-viewing-activity-csv/)
  assert.match(sitemap, /es\/guides\/netflix-viewing-activity-csv/)
  assert.match(sitemap, /ja\/guides\/netflix-viewing-activity-csv/)
})

test("Localized guide pages provide bidirectional hreflang and native targeting", () => {
  const localizedGuides = readFileSync(new URL("../lib/localized-guides.ts", import.meta.url), "utf8")
  const channelsRoute = readFileSync(
    new URL("../app/(localized)/[locale]/guides/how-to-see-most-watched-youtube-channels/page.tsx", import.meta.url),
    "utf8",
  )
  const recapRoute = readFileSync(
    new URL("../app/(localized)/[locale]/guides/youtube-recap-not-showing/page.tsx", import.meta.url),
    "utf8",
  )
  const enRecapGuide = readFileSync(
    new URL("../app/(en)/guides/youtube-recap-not-showing/page.tsx", import.meta.url),
    "utf8",
  )

  assert.match(localizedGuides, /YouTube でよく視聴したチャンネルを見る方法/)
  assert.match(localizedGuides, /Cómo ver tus canales más vistos en YouTube/)
  assert.match(localizedGuides, /Meistgesehene YouTube-Kanäle anzeigen/)
  assert.match(localizedGuides, /Comment voir vos chaînes YouTube les plus regardées/)
  assert.match(localizedGuides, /¿No te aparece YouTube Recap 2026\?/)
  assert.match(localizedGuides, /YouTube Recap 2026 wird nicht angezeigt\?/)
  assert.match(localizedGuides, /YouTube Recap 2026 ne s’affiche pas \?/)
  assert.match(localizedGuides, /YouTube ハイライトが見れない・出ない対処法（2026）/)
  assert.match(localizedGuides, /"x-default"/)
  assert.doesNotMatch(localizedGuides, /\bkeywords\s*:/)
  assert.match(channelsRoute, /dynamicParams = false/)
  assert.match(channelsRoute, /generateStaticParams/)
  assert.match(recapRoute, /dynamicParams = false/)
  assert.match(recapRoute, /generateStaticParams/)
  assert.match(mostWatchedChannelsGuide, /getGuideLanguageAlternates\("how-to-see-most-watched-youtube-channels"\)/)
  assert.match(enRecapGuide, /getGuideLanguageAlternates\("youtube-recap-not-showing"\)/)
})

test("Localized homepages provide distinct content and language targeting", () => {
  const localizedPage = readFileSync(new URL("../app/(localized)/[locale]/page.tsx", import.meta.url), "utf8")
  const seo = readFileSync(new URL("../lib/seo.ts", import.meta.url), "utf8")
  const rootDocument = readFileSync(new URL("../components/root-document.tsx", import.meta.url), "utf8")
  const header = readFileSync(new URL("../components/playback-header.tsx", import.meta.url), "utf8")

  assert.match(localizedContent, /YouTube-Wiedergabeverlauf analysieren/)
  assert.match(localizedContent, /Analyser l’historique YouTube/)
  assert.match(localizedContent, /Analizar historial de YouTube/)
  assert.match(localizedContent, /ogLocale: "es_ES"/)
  assert.match(localizedContent, /YouTube 視聴履歴を分析/)
  assert.match(localizedContent, /ogLocale: "ja_JP"/)
  assert.match(localizedPage, /generateStaticParams/)
  assert.match(seo, /"x-default"/)
  assert.match(seo, /alternateLocale/)
  assert.doesNotMatch(seo, /keywords/)
  assert.match(rootDocument, /<html lang=\{locale\}>/)
  assert.match(header, /hrefLang=\{candidate\}/)
  assert.match(sitemap, /url: `\$\{baseUrl\}\/de`/)
  assert.match(sitemap, /url: `\$\{baseUrl\}\/fr`/)
  assert.match(sitemap, /url: `\$\{baseUrl\}\/es`/)
  assert.match(sitemap, /url: `\$\{baseUrl\}\/ja`/)
})

test("Localized Spotify pages provide bidirectional hreflang and native targeting", () => {
  const localizedSpotifyRoute = readFileSync(
    new URL("../app/(localized)/[locale]/spotify/page.tsx", import.meta.url),
    "utf8",
  )
  const header = readFileSync(new URL("../components/playback-header.tsx", import.meta.url), "utf8")

  assert.match(spotifyI18n, /Spotify-Hörverlauf analysieren/)
  assert.match(spotifyI18n, /Erweiterter Streaming-Verlauf/)
  assert.match(spotifyI18n, /Analyser l’historique d’écoute Spotify/)
  assert.match(spotifyI18n, /Historique de streaming étendu/)
  assert.match(spotifyI18n, /Analizar historial de Spotify/)
  assert.match(spotifyI18n, /Historial de reproducción ampliado/)
  assert.match(spotifyI18n, /Spotify 再生履歴を分析/)
  assert.match(spotifyI18n, /拡張ストリーミング履歴/)
  assert.match(spotifyI18n, /"x-default"/)
  assert.match(spotifyI18n, /alternateLocale/)
  assert.doesNotMatch(spotifyI18n, /\bkeywords\s*:/)
  assert.match(localizedSpotifyRoute, /dynamicParams = false/)
  assert.match(localizedSpotifyRoute, /generateStaticParams/)
  assert.match(localizedSpotifyRoute, /buildSpotifyMetadata/)
  assert.match(spotifyPage, /buildSpotifyMetadata\("en"\)/)
  assert.match(header, /activePlatform === "spotify"\s*\?\s*localizeSpotifyPath\(candidate\)/)
  assert.match(header, /activePlatform === "youtube-music"\s*\?\s*localizeYoutubeMusicPath\(candidate\)/)
})

test("Localized YouTube Music pages provide bidirectional hreflang and native targeting", () => {
  const ytmI18n = readFileSync(new URL("../lib/youtube-music-i18n.ts", import.meta.url), "utf8")
  const enYtmRoute = readFileSync(new URL("../app/(en)/youtube-music/page.tsx", import.meta.url), "utf8")
  const localizedYtmRoute = readFileSync(
    new URL("../app/(localized)/[locale]/youtube-music/page.tsx", import.meta.url),
    "utf8",
  )

  assert.match(ytmI18n, /YouTube Music Recap/)
  assert.match(ytmI18n, /YouTube Music ハイライト/)
  assert.match(ytmI18n, /"x-default"/)
  assert.match(ytmI18n, /alternateLocale/)
  assert.doesNotMatch(ytmI18n, /\bkeywords\s*:/)
  assert.match(enYtmRoute, /buildYoutubeMusicMetadata\("en"\)/)
  assert.match(localizedYtmRoute, /dynamicParams = false/)
  assert.match(localizedYtmRoute, /generateStaticParams/)
  assert.match(localizedYtmRoute, /buildYoutubeMusicMetadata/)
})

test("Localized Spotify guide pages provide bidirectional hreflang, native targeting, and intent-first hero layout", () => {
  const localizedSpotifyGuides = readFileSync(
    new URL("../lib/localized-spotify-guides.ts", import.meta.url),
    "utf8",
  )
  const extendedRoute = readFileSync(
    new URL("../app/(localized)/[locale]/guides/spotify-extended-streaming-history/page.tsx", import.meta.url),
    "utf8",
  )
  const oldWrappedRoute = readFileSync(
    new URL("../app/(localized)/[locale]/guides/how-to-see-old-spotify-wrapped/page.tsx", import.meta.url),
    "utf8",
  )
  const extendedView = readFileSync(
    new URL("../components/guides/spotify-extended-history-guide-view.tsx", import.meta.url),
    "utf8",
  )
  const oldWrappedView = readFileSync(
    new URL("../components/guides/spotify-old-wrapped-guide-view.tsx", import.meta.url),
    "utf8",
  )
  const enExtendedGuide = readFileSync(
    new URL("../app/(en)/guides/spotify-extended-streaming-history/page.tsx", import.meta.url),
    "utf8",
  )
  const enOldWrappedGuide = readFileSync(
    new URL("../app/(en)/guides/how-to-see-old-spotify-wrapped/page.tsx", import.meta.url),
    "utf8",
  )
  const header = readFileSync(new URL("../components/playback-header.tsx", import.meta.url), "utf8")
  const footer = readFileSync(new URL("../components/playback-footer.tsx", import.meta.url), "utf8")

  assert.match(localizedSpotifyGuides, /Spotify Erweiterter Streaming-Verlauf/)
  assert.match(localizedSpotifyGuides, /Historique de streaming étendu Spotify/)
  assert.match(localizedSpotifyGuides, /Historial de reproducción ampliado de Spotify/)
  assert.match(localizedSpotifyGuides, /Spotify 拡張ストリーミング履歴/)
  assert.match(localizedSpotifyGuides, /Altes Spotify Wrapped ansehen/)
  assert.match(localizedSpotifyGuides, /Comment voir ses anciens Spotify Wrapped/)
  assert.match(localizedSpotifyGuides, /Cómo ver Spotify Wrapped anteriores/)
  assert.match(localizedSpotifyGuides, /過去の Spotify まとめ（Wrapped）を見る方法/)
  assert.match(localizedSpotifyGuides, /"x-default"/)
  assert.doesNotMatch(localizedSpotifyGuides, /\bkeywords\s*:/)
  assert.doesNotMatch(localizedSpotifyGuides, /右の枠/)

  for (const routeSource of [extendedRoute, oldWrappedRoute]) {
    assert.match(routeSource, /dynamicParams = false/)
    assert.match(routeSource, /generateStaticParams/)
  }

  for (const viewSource of [extendedView, oldWrappedView]) {
    assert.match(viewSource, /<SpotifyGuideActions/)
    assert.match(viewSource, /<SpotifyGuideInlineUpload/)
    assert.match(viewSource, /<SpotifyGuidePreview/)
    assert.match(viewSource, /id="guide-upload"/)
    assert.match(viewSource, /lg:grid-cols-\[1\.05fr_0\.95fr\]/)
    assert.ok(
      viewSource.indexOf('id="guide-upload"') < viewSource.indexOf("<article"),
      "localized Spotify guide should place inline upload in the hero above the fold",
    )
    assert.ok(
      viewSource.indexOf('aria-labelledby="steps-title"') < viewSource.indexOf("<SpotifyGuidePreview"),
      "localized Spotify guide should render export steps before SpotifyGuidePreview",
    )
  }

  assert.match(enExtendedGuide, /getSpotifyGuideLanguageAlternates\("spotify-extended-streaming-history"\)/)
  assert.match(enOldWrappedGuide, /getSpotifyGuideLanguageAlternates\("how-to-see-old-spotify-wrapped"\)/)
  assert.match(header, /localizeSpotifyGuidePath\(locale, "spotify-extended-streaming-history"\)/)
  assert.match(footer, /localizeSpotifyGuidePath\(locale, "spotify-extended-streaming-history"\)/)
  assert.match(footer, /localizeSpotifyGuidePath\(locale, "how-to-see-old-spotify-wrapped"\)/)
  assert.match(youtubeLanding, /localizeSpotifyGuidePath\(locale, "spotify-extended-streaming-history"\)/)
  assert.match(spotifyLandingView, /localizeSpotifyGuidePath\(locale, "spotify-extended-streaming-history"\)/)
  assert.match(spotifyLandingView, /localizeSpotifyGuidePath\(locale, "how-to-see-old-spotify-wrapped"\)/)
})

test("YouTube JSON guide documents the supported Takeout fields and limitations", () => {
  assert.match(youtubeJsonGuide, /YouTube watch-history\.json Format & Fields/)
  assert.match(youtubeJsonGuide, /watch-history\.json<\/span> format and fields/)
  assert.match(youtubeJsonGuide, /titleUrl/)
  assert.match(youtubeJsonGuide, /subtitles\[\]\.name/)
  assert.match(youtubeJsonGuide, /ISO 8601 string/)
  assert.match(youtubeJsonGuide, /does not include reliable minutes watched/)
  assert.match(youtubeJsonGuide, /placeholder titles and URLs/)
  assert.match(youtubeJsonGuide, /href="\/guides\/how-to-see-most-watched-youtube-channels"/)
  assert.match(sitemap, /guides\/youtube-watch-history-json/)
})

test("Most-watched channels guide explains frequency rankings without inventing watch time", () => {
  assert.match(mostWatchedChannelsGuide, /How to See Your Most-Watched YouTube Channels/)
  assert.match(mostWatchedChannelsGuide, /subtitles\[\]\.name/)
  assert.match(mostWatchedChannelsGuide, /titleUrl/)
  assert.match(mostWatchedChannelsGuide, /frequency rankings, not watch-time/)
  assert.match(mostWatchedChannelsGuide, /href="\/guides\/youtube-watch-history-json"/)
  assert.match(mostWatchedChannelsGuide, /href="\/#upload"/)
  assert.match(sitemap, /guides\/how-to-see-most-watched-youtube-channels/)
})

test("Homepage promo video uses a lazy click-to-load privacy-enhanced YouTube facade", () => {
  assert.doesNotMatch(promoVideoConfig, /["']use client["']/)
  assert.match(promoVideoConfig, /youtube-nocookie\.com\/embed\//)
  assert.match(promoVideoShowcase, /from "@\/lib\/promo-video"/)
  assert.match(promoVideoShowcase, /src=\{PROMO_VIDEO_EMBED_URL\}/)
  assert.match(promoVideoShowcase, /loading="lazy"/)
  assert.match(promoVideoShowcase, /fetchPriority="low"/)
  assert.match(promoVideoShowcase, /isPlaying \?/)
  assert.match(youtubeLanding, /from "@\/lib\/promo-video"/)
  assert.match(youtubeLanding, /"@type": "VideoObject"/)
  assert.doesNotMatch(youtubeLanding, /contentUrl:\s*PROMO_VIDEO_URL/)
  assert.match(PROMO_VIDEO_EMBED_BASE_URL, /^https:\/\/www\.youtube-nocookie\.com\/embed\/[A-Za-z0-9_-]+$/)
  assert.ok(existsSync(new URL(`../public${PROMO_VIDEO_POSTER}`, import.meta.url)))
})

test("Dashboard guards against async CLS and browser auto-translate DOM mutations", () => {
  const dashboardPage = readFileSync(new URL("../app/(en)/dashboard/page.tsx", import.meta.url), "utf8")
  const aiRoastCard = readFileSync(new URL("../components/dashboard/ai-roast-card.tsx", import.meta.url), "utf8")
  const viewingClock = readFileSync(new URL("../components/dashboard/viewing-clock.tsx", import.meta.url), "utf8")

  assert.match(dashboardPage, /key="dashboard-loading"/)
  assert.match(dashboardPage, /key="dashboard-empty"/)
  assert.match(dashboardPage, /key="dashboard-ready"/)
  assert.equal((dashboardPage.match(/min-h-\[100dvh\]/g) ?? []).length, 3)

  assert.match(aiRoastCard, /key="roast-teaser-loaded"/)
  assert.match(aiRoastCard, /key="roast-teaser-pending"/)
  assert.equal((aiRoastCard.match(/min-h-\[224px\]/g) ?? []).length, 2)
  assert.equal((aiRoastCard.match(/aspect-\[4\/5\]/g) ?? []).length >= 3, true)

  assert.match(viewingClock, /key="clock-hovered"/)
  assert.match(viewingClock, /key="clock-idle"/)

  const shareStudio = readFileSync(new URL("../components/share-card-studio.tsx", import.meta.url), "utf8")
  const dataExportCard = readFileSync(new URL("../components/dashboard/data-export-card.tsx", import.meta.url), "utf8")
  const filterBar = readFileSync(new URL("../components/dashboard/youtube-filter-bar.tsx", import.meta.url), "utf8")
  const monthlyChronicle = readFileSync(new URL("../components/dashboard/monthly-chronicle.tsx", import.meta.url), "utf8")
  const statsOverview = readFileSync(new URL("../components/dashboard/stats-overview.tsx", import.meta.url), "utf8")
  const signatureMoments = readFileSync(new URL("../components/dashboard/signature-moments.tsx", import.meta.url), "utf8")
  const creatorsAndReplays = readFileSync(new URL("../components/dashboard/creators-and-replays.tsx", import.meta.url), "utf8")
  const mobileShell = readFileSync(new URL("../components/mobile/mobile-dashboard-shell.tsx", import.meta.url), "utf8")
  const rootDocument = readFileSync(new URL("../components/root-document.tsx", import.meta.url), "utf8")
  const routeAnnouncerGuard = readFileSync(new URL("../components/route-announcer-guard.tsx", import.meta.url), "utf8")
  const ytmUpload = readFileSync(new URL("../components/youtube-music/youtube-music-upload.tsx", import.meta.url), "utf8")
  const tiktokUpload = readFileSync(new URL("../components/tiktok/tiktok-upload.tsx", import.meta.url), "utf8")
  const appleUpload = readFileSync(new URL("../components/apple-music/apple-music-upload.tsx", import.meta.url), "utf8")

  assert.match(shareStudio, /translate="no"/)
  assert.match(shareStudio, /key="dl-prep"/)
  assert.match(shareStudio, /key="m-dl-prep"/)
  assert.match(dataExportCard, /translate="no"/)
  assert.match(filterBar, /translate="no"/)
  assert.match(monthlyChronicle, /translate="no"/)
  assert.match(statsOverview, /<section[\s\S]*translate="no"/)
  assert.match(signatureMoments, /translate="no" className="notranslate grid gap-4 lg:grid-cols-12"/)
  assert.match(creatorsAndReplays, /id="creators-replays-title"[\s\S]*translate="no"/)
  assert.match(mobileShell, /key="bridge-preview"/)
  assert.match(mobileShell, /key="bridge-loading"/)
  assert.match(mobileShell, /key="bridge-fallback"/)
  assert.match(rootDocument, /<RouteAnnouncerGuard\s*\/>/)
  assert.match(routeAnnouncerGuard, /next-route-announcer/)
  assert.match(routeAnnouncerGuard, /setAttribute\("translate",\s*"no"\)/)
  assert.match(routeAnnouncerGuard, /classList\.add\("notranslate"\)/)

  // Guard YouTube Music against throwing synchronously on unsupported dropped files
  // and verify standardized upload funnel events across all 5 platforms.
  assert.match(ytmUpload, /try\s*\{\s*inputFormat = getYoutubeInputFormat\(file\)/)
  for (const uploadSource of [ytmUpload, tiktokUpload, appleUpload]) {
    assert.match(uploadSource, /trackEvent\("upload_file_selected"/)
    assert.match(uploadSource, /trackEvent\("upload_analysis_complete"/)
    assert.match(uploadSource, /trackEvent\("upload_error"/)
  }

  const spotifyDashboard = readFileSync(
    new URL("../components/spotify/spotify-dashboard.tsx", import.meta.url),
    "utf8",
  )
  const spotifyDnaCard = readFileSync(
    new URL("../components/spotify/spotify-dna-card.tsx", import.meta.url),
    "utf8",
  )
  assert.match(spotifyDashboard, /translate="no"/)
  assert.match(spotifyInsightsExplorer, /translate="no"/)
  assert.match(spotifyTrackRanking, /translate="no"/)
  assert.doesNotMatch(spotifyTrackRanking, /h-\[72px\]/)
  assert.match(spotifyDashboard, /<VideoPromoCard surface="spotify" \/>/)
  assert.match(spotifyDashboard, /<SpotifyDnaCard[\s\S]*locale=\{locale\}/)
  assert.match(spotifyDashboard, /<SpotifyFilterBar/)
  assert.match(spotifyDashboard, /<SpotifyMonthlyChronicle/)
  assert.match(spotifyDashboard, /<SpotifySignatureMoments/)
  assert.match(spotifyDashboard, /<SpotifyStoryRecapDialog/)
  assert.doesNotMatch(spotifyDashboard, /from "recharts"/)
  const spotifyStoryDialog = readFileSync(
    new URL("../components/spotify/spotify-story-recap-dialog.tsx", import.meta.url),
    "utf8",
  )
  assert.match(spotifyStoryDialog, /<dialog/)
  assert.match(spotifyStoryDialog, /translate="no"/)
  assert.match(spotifyStoryDialog, /<SpotifyArtwork/)
  assert.match(spotifyStoryDialog, /<StoryVideoExportControls/)
  assert.match(spotifyDnaCard, /<ShareCardStudio[\s\S]*locale=\{locale\}/)
  assert.match(spotifyLandingView, /landingSections=/)
  assert.match(spotifyAnalyzer, /\{landingSections\}/)
})

test("Top YouTube guides include interactive sample preview, tracked Takeout helper, and inline upload", () => {
  const guidePreview = readFileSync(
    new URL("../components/guides/guide-interactive-preview.tsx", import.meta.url),
    "utf8",
  )
  const guideTakeout = readFileSync(
    new URL("../components/guides/guide-takeout-action.tsx", import.meta.url),
    "utf8",
  )
  const enRecapGuide = readFileSync(
    new URL("../app/(en)/guides/youtube-recap-not-showing/page.tsx", import.meta.url),
    "utf8",
  )
  const localizedChannelsGuide = readFileSync(
    new URL("../components/guides/most-watched-channels-guide-view.tsx", import.meta.url),
    "utf8",
  )
  const localizedRecapGuide = readFileSync(
    new URL("../components/guides/recap-not-showing-guide-view.tsx", import.meta.url),
    "utf8",
  )

  for (const guideSource of [
    mostWatchedChannelsGuide,
    enRecapGuide,
    localizedChannelsGuide,
    localizedRecapGuide,
  ]) {
    assert.match(guideSource, /<GuideInteractivePreview/)
    assert.match(guideSource, /<GuideTakeoutAction/)
    assert.match(guideSource, /<FileUploadForm/)
    assert.match(guideSource, /id="guide-upload"/)
  }

  assert.match(guidePreview, /Interactive sample preview/)
  assert.doesNotMatch(guidePreview, /Your viewing history/)
  assert.match(guidePreview, /role="tablist"/)
  assert.match(guidePreview, /role="tab"/)
  assert.match(guidePreview, /role="tabpanel"/)
  assert.match(guidePreview, /aria-selected=/)
  assert.match(guidePreview, /min-h-\[304px\]/)
  assert.match(guidePreview, /trackEvent\("guide_preview_tab_switch"/)
  assert.match(guidePreview, /trackEvent\("guide_preview_period_toggle"/)
  assert.match(guidePreview, /trackEvent\("sample_recap_open"/)

  assert.match(guideTakeout, /trackEvent\("takeout_outbound_click"/)
  assert.match(guideTakeout, /trackEvent\("guide_primary_cta_click"/)
  assert.match(guideTakeout, /trackEvent\("guide_steps_jump_click"/)
  assert.match(guideTakeout, /trackEvent\("sample_recap_open"/)
  assert.match(guideTakeout, /<TakeoutWaitPanel/)

  // Intent-first ordering: answer core guide steps/causes before the interactive preview widget.
  for (const channelsSource of [mostWatchedChannelsGuide, localizedChannelsGuide]) {
    assert.match(channelsSource, /secondaryHref="#steps-title"/)
    assert.ok(
      channelsSource.indexOf('aria-labelledby="steps-title"') <
        channelsSource.indexOf("<GuideInteractivePreview"),
      "channels guide should render export steps before GuideInteractivePreview",
    )
  }

  // Localized Japanese guides & TakeoutWaitPanel use native Takeout filenames/labels and mobile-accurate CTAs.
  assert.match(mostWatchedChannelsGuide, /showDirectSampleCta/)
  assert.match(localizedChannelsGuide, /再生履歴\.html/)
  assert.match(localizedChannelsGuide, /showDirectSampleCta/)
  const localizedGuidesSource = readFileSync(new URL("../lib/localized-guides.ts", import.meta.url), "utf8")
  assert.doesNotMatch(localizedGuidesSource, /右の枠にドロップするだけです/)

  const waitPanelSource = readFileSync(new URL("../components/takeout-wait-panel.tsx", import.meta.url), "utf8")
  assert.match(waitPanelSource, /選択をすべて解除/)
  assert.match(waitPanelSource, /YouTube と YouTube Music/)
  assert.match(waitPanelSource, /Auswahl aufheben/)
  assert.match(waitPanelSource, /Tout désélectionner/)
  assert.match(waitPanelSource, /Anular toda la selección/)
  for (const callerPath of [
    "../components/file-upload-form.tsx",
    "../components/landing-takeout-action.tsx",
    "../components/guides/guide-takeout-action.tsx",
    "../components/dashboard/dashboard-empty-state.tsx",
  ]) {
    const callerSource = readFileSync(new URL(callerPath, import.meta.url), "utf8")
    assert.match(callerSource, /<TakeoutWaitPanel[\s\S]*locale=\{locale\}/)
  }

  for (const recapSource of [enRecapGuide, localizedRecapGuide]) {
    assert.match(recapSource, /primaryLinkHref=/)
    assert.match(recapSource, /\?period=2026#upload/)
    assert.match(recapSource, /showDirectSampleCta/)
    assert.ok(
      recapSource.indexOf('aria-labelledby="causes-title"') <
        recapSource.indexOf("<FileUploadForm"),
      "recap-not-showing guide should keep FileUploadForm below the fold after hero to protect CLS",
    )
    assert.ok(
      recapSource.indexOf('aria-labelledby="steps-title"') <
        recapSource.indexOf("<GuideInteractivePreview"),
      "recap-not-showing guide should render troubleshooting causes and steps before GuideInteractivePreview",
    )
  }
})

test("Spotify landing includes accessible interactive sample preview, tracked Privacy links, and lazy dashboard", () => {
  const spotifyPreview = readFileSync(
    new URL("../components/spotify/spotify-interactive-preview.tsx", import.meta.url),
    "utf8",
  )
  const spotifyUpload = readFileSync(
    new URL("../components/spotify/spotify-upload.tsx", import.meta.url),
    "utf8",
  )
  const spotifyPrivacyLink = readFileSync(
    new URL("../components/spotify/spotify-privacy-link.tsx", import.meta.url),
    "utf8",
  )

  assert.match(spotifyAnalyzer, /dynamic\(\s*\(\)\s*=>\s*import\("@\/components\/spotify\/spotify-dashboard"\)/)
  assert.match(spotifyAnalyzer, /<SpotifyInteractivePreview/)
  assert.match(spotifyAnalyzer, /yieldToMain/)
  assert.match(spotifyAnalyzer, /url\.searchParams\.set\("view", "dashboard"\)/)
  assert.match(spotifyAnalyzer, /window\.history\.pushState/)
  assert.match(spotifyAnalyzer, /addEventListener\("popstate"/)
  assert.match(spotifyAnalyzer, /useSearchParams/)
  assert.match(spotifyAnalyzer, /guideHref=\{isDashboard \? undefined : "#how-to-export"\}/)
  assert.match(spotifyAnalyzer, /showLanguageSwitcher=\{!isDashboard\}/)
  assert.match(spotifyAnalyzer, /url\.hash = ""/)
  assert.doesNotMatch(spotifyLandingView, /<PlaybackHeader/)
  assert.match(spotifyLandingView, /<SpotifyPrivacyLink/)

  assert.match(spotifyI18n, /Interactive sample preview/)
  assert.doesNotMatch(spotifyPreview, /Your listening history/)
  assert.match(spotifyPreview, /role="tablist"/)
  assert.match(spotifyPreview, /role="tab"/)
  assert.match(spotifyPreview, /role="tabpanel"/)
  assert.match(spotifyPreview, /aria-selected=/)
  assert.match(spotifyPreview, /min-h-\[312px\]/)
  assert.match(spotifyPreview, /contain: "layout style paint"/)
  assert.match(spotifyPreview, /trackEvent\("spotify_preview_tab_switch"/)
  assert.match(spotifyPreview, /trackEvent\("spotify_preview_period_toggle"/)
  assert.match(spotifyPreview, /trackEvent\("spotify_privacy_outbound_click"/)

  assert.match(spotifyUpload, /trackEvent\("spotify_privacy_outbound_click"/)
  assert.match(spotifyUpload, /processSpotifyFilesLocally/)
  assert.match(spotifyUpload, /webkitGetAsEntry/)
  assert.match(spotifyUpload, /upload_picker_cancel/)
  assert.match(spotifyUpload, /addEventListener\("cancel"/)
  assert.match(spotifyUpload, /IN_APP_BROWSER_PATTERN/)
  assert.match(spotifyPrivacyLink, /trackEvent\("spotify_privacy_outbound_click"/)

  const freeVsPlus = readFileSync(
    new URL("../components/free-vs-plus-section.tsx", import.meta.url),
    "utf8",
  )
  const spotifyExtendedGuide = readFileSync(
    new URL("../app/(en)/guides/spotify-extended-streaming-history/page.tsx", import.meta.url),
    "utf8",
  )
  assert.match(freeVsPlus, /"youtube-music": "#youtube-music-upload"/)
  assert.match(freeVsPlus, /spotify: "#spotify-upload"/)
  assert.match(freeVsPlus, /youtube: "#upload"/)
  assert.match(spotifySource, /Beyond Wrapped/)
  assert.match(spotifySource, /How is this different from Spotify Wrapped 2026\?/)
  assert.match(spotifyExtendedGuide, /<SpotifyGuideActions/)
  assert.match(spotifyExtendedGuide, /<SpotifyGuideInlineUpload/)
  assert.match(spotifyExtendedGuide, /<SpotifyGuidePreview/)
  assert.match(spotifyExtendedGuide, /id="guide-upload"/)
  assert.match(spotifyExtendedGuide, /no unzipping/i)

  const oldWrappedGuide = readFileSync(
    new URL("../app/(en)/guides/how-to-see-old-spotify-wrapped/page.tsx", import.meta.url),
    "utf8",
  )
  const hoursGuide = readFileSync(
    new URL("../app/(en)/guides/how-to-see-spotify-hours-listened/page.tsx", import.meta.url),
    "utf8",
  )
  const spotifyGuideActions = readFileSync(
    new URL("../components/guides/spotify-guide-actions.tsx", import.meta.url),
    "utf8",
  )
  assert.match(spotifyGuideActions, /localizeSpotifyPath\(locale\)/)
  assert.match(spotifyGuideActions, /trackEvent\("guide_steps_jump_click"/)
  assert.match(spotifyGuideActions, /<CopyDesktopLinkButton/)
  for (const guideSource of [spotifyExtendedGuide, oldWrappedGuide, hoursGuide]) {
    assert.match(guideSource, /<SpotifyGuideActions/)
    assert.match(guideSource, /<SpotifyGuideInlineUpload/)
    assert.match(guideSource, /<SpotifyGuidePreview/)
    assert.match(guideSource, /id="guide-upload"/)
    assert.match(guideSource, /lg:grid-cols-\[1\.05fr_0\.95fr\]/)
    assert.match(guideSource, /secondaryHref="#steps-title"/)
    assert.ok(
      guideSource.indexOf('id="guide-upload"') < guideSource.indexOf("<article"),
      "Spotify guide should place inline upload in the hero above the fold",
    )
    assert.ok(
      guideSource.indexOf('aria-labelledby="steps-title"') < guideSource.indexOf("<SpotifyGuidePreview"),
      "Spotify guide should render export steps before SpotifyGuidePreview",
    )
    assert.match(guideSource, /<caption className="sr-only">/)
    assert.doesNotMatch(guideSource, /\bkeywords\s*:/)
  }
  assert.match(oldWrappedGuide, /Your Top Songs 2025/)
  assert.match(hoursGuide, /stats\.fm/)
  assert.match(hoursGuide, /ms_played/)
})

test("Homepage includes interactive sample preview, hero preview anchor, and tracked Takeout export helper", () => {
  const youtubePreview = readFileSync(
    new URL("../components/youtube-interactive-preview.tsx", import.meta.url),
    "utf8",
  )
  const landingTakeout = readFileSync(
    new URL("../components/landing-takeout-action.tsx", import.meta.url),
    "utf8",
  )

  assert.match(youtubeLanding, /<YoutubeInteractivePreview/)
  assert.match(youtubeLanding, /<LandingTakeoutAction/)
  assert.match(youtubeLanding, /data-rybbit-event="landing_hero_preview_jump"/)
  assert.match(youtubeLanding, /href="#live-preview"/)

  assert.match(youtubePreview, /Interactive sample preview/)
  assert.doesNotMatch(youtubePreview, /Your viewing history/)
  assert.match(youtubePreview, /role="tablist"/)
  assert.match(youtubePreview, /role="tab"/)
  assert.match(youtubePreview, /role="tabpanel"/)
  assert.match(youtubePreview, /aria-selected=/)
  assert.match(youtubePreview, /min-h-\[304px\]/)
  assert.match(youtubePreview, /contain: "layout style paint"/)
  assert.match(youtubePreview, /trackEvent\("landing_preview_tab_switch"/)
  assert.match(youtubePreview, /trackEvent\("landing_preview_period_toggle"/)
  assert.match(youtubePreview, /trackEvent\("landing_preview_upload_jump"/)
  assert.match(youtubePreview, /trackEvent\("sample_recap_open"/)

  assert.match(landingTakeout, /trackEvent\("takeout_outbound_click"/)
  assert.match(landingTakeout, /surface: "landing_export"/)
  assert.match(landingTakeout, /<TakeoutWaitPanel/)

  const fileUploadForm = readFileSync(new URL("../components/file-upload-form.tsx", import.meta.url), "utf8")
  assert.match(fileUploadForm, /upload_picker_cancel/)
  assert.match(fileUploadForm, /addEventListener\("cancel"/)
  assert.match(fileUploadForm, /Deselect all/)
  assert.match(fileUploadForm, /選択をすべて解除/)
})

test("Dashboard empty state provides mobile-first instant sample activation, desktop handoff, and visual preview", () => {
  const dashboardPage = readFileSync(new URL("../app/(en)/dashboard/page.tsx", import.meta.url), "utf8")
  const emptyState = readFileSync(
    new URL("../components/dashboard/dashboard-empty-state.tsx", import.meta.url),
    "utf8",
  )

  assert.match(dashboardPage, /<DashboardEmptyState/)
  assert.match(dashboardPage, /window\.history\.replaceState/)
  assert.match(dashboardPage, /trackEvent\("sample_recap_open"/)

  assert.match(emptyState, /Interactive sample preview/)
  assert.doesNotMatch(emptyState, /Your viewing history/)
  assert.match(emptyState, /onOpenSample\("dashboard_empty_hero"\)/)
  assert.match(emptyState, /onOpenSample\("dashboard_empty_preview"\)/)
  assert.match(emptyState, /onOpenSample\("dashboard_empty_wait"\)/)
  assert.match(emptyState, /surface="youtube_dashboard_empty_hero"/)
  assert.match(emptyState, /surface: "dashboard_empty_hero"/)
  assert.match(emptyState, /<TakeoutWaitPanel/)
  assert.match(emptyState, /<FileUploadForm/)
  assert.match(emptyState, /href=\{localizeSpotifyPath\(locale\)\}/)
  assert.match(emptyState, /Interaktives Beispiel öffnen/)
  assert.match(emptyState, /Explorer l’exemple interactif/)
  assert.match(emptyState, /Explorar ejemplo interactivo/)
  assert.match(emptyState, /サンプルを今すぐ体験/)
})

test("JsonLd emits separate script tags per schema object rather than a top-level JSON array", () => {
  const jsonLdComponent = readFileSync(new URL("../components/json-ld.tsx", import.meta.url), "utf8")

  assert.match(jsonLdComponent, /normalizeJsonLdEntries\(data\)/)
  assert.match(jsonLdComponent, /entries\.map\(/)
  assert.match(jsonLdComponent, /serializeJsonLdEntry\(entry\)/)
  assert.doesNotMatch(jsonLdComponent, /JSON\.stringify\(data\)/)
})

test("GEO metadata includes llms.txt, pricing redirect, open-source Privacy links, and Spotify album/year coverage", () => {
  const llmsTxt = readFileSync(new URL("../public/llms.txt", import.meta.url), "utf8")
  const nextConfig = readFileSync(new URL("../next.config.mjs", import.meta.url), "utf8")
  const globalsCss = readFileSync(new URL("../app/globals.css", import.meta.url), "utf8")

  assert.match(llmsTxt, /https:\/\/playbackstats\.com\//)
  assert.match(llmsTxt, /https:\/\/playbackstats\.com\/spotify/)
  assert.match(llmsTxt, /https:\/\/playbackstats\.com\/#pricing/)
  assert.match(llmsTxt, /https:\/\/playbackstats\.com\/ja\/guides\/spotify-extended-streaming-history/)
  assert.match(llmsTxt, /https:\/\/playbackstats\.com\/de\/guides\/how-to-see-old-spotify-wrapped/)
  assert.match(llmsTxt, /https:\/\/github\.com\/ronething\/playbackstats/)
  assert.match(llmsTxt, /Top Albums/)
  assert.match(llmsTxt, /Skip rate/)
  assert.doesNotMatch(llmsTxt, /anyway|toapis|feishu/i)
  assert.match(globalsCss, /scroll-padding-top:\s*5\.5rem/)

  assert.match(nextConfig, /source:\s*"\/pricing"/)
  assert.match(nextConfig, /destination:\s*"\/#pricing"/)
  assert.match(nextConfig, /permanent:\s*true/)

  assert.match(youtubeLanding, /github\.com\/ronething\/playbackstats \(MIT\)/)
  assert.match(spotifyLandingView, /github\.com\/ronething\/playbackstats \(MIT\)/)
  assert.match(spotifySource, /Can I see my top Spotify albums, skip rate, and devices used\?/)
  assert.match(spotifySource, /Can I make a Spotify Wrapped for any past year or compare years\?/)
})

test("TikTok analyzer and localized JSON export guide follow privacy, SEO, and navigation contracts", () => {
  const tiktokI18n = readFileSync(new URL("../lib/tiktok-i18n.ts", import.meta.url), "utf8")
  const tiktokGuideI18n = readFileSync(new URL("../lib/localized-tiktok-guides.ts", import.meta.url), "utf8")
  const tiktokGuideView = readFileSync(
    new URL("../components/guides/tiktok-wrapped-guide-view.tsx", import.meta.url),
    "utf8",
  )
  const header = readFileSync(new URL("../components/playback-header.tsx", import.meta.url), "utf8")
  const llmsTxt = readFileSync(new URL("../public/llms.txt", import.meta.url), "utf8")

  assert.doesNotMatch(tiktokI18n, /\bkeywords\s*:/)
  assert.doesNotMatch(tiktokGuideI18n, /\bkeywords\s*:/)
  assert.match(tiktokGuideView, /<TikTokGuideInlineUpload/)
  assert.match(tiktokGuideView, /<caption className="sr-only">/)
  assert.match(tiktokGuideI18n, /Can someone hack your TikTok account/)
  assert.match(tiktokGuideI18n, /TXT ZIPs supported too/)
  assert.match(llmsTxt, /https:\/\/playbackstats\.com\/tiktok/)
  assert.match(llmsTxt, /https:\/\/playbackstats\.com\/guides\/how-to-get-tiktok-wrapped/)
  assert.ok(
    header.indexOf('id: "spotify"') < header.indexOf('id: "tiktok"'),
    "TikTok should appear after Spotify in top navigation",
  )
})

test("Apple Music analyzer and localized export guide follow privacy, SEO, and navigation contracts", () => {
  const amI18n = readFileSync(new URL("../lib/apple-music-i18n.ts", import.meta.url), "utf8")
  const amGuideI18n = readFileSync(new URL("../lib/localized-apple-music-guides.ts", import.meta.url), "utf8")
  const amGuideView = readFileSync(
    new URL("../components/guides/apple-music-guide-view.tsx", import.meta.url),
    "utf8",
  )
  const amDashboard = readFileSync(
    new URL("../components/apple-music/apple-music-dashboard.tsx", import.meta.url),
    "utf8",
  )
  const header = readFileSync(new URL("../components/playback-header.tsx", import.meta.url), "utf8")
  const llmsTxt = readFileSync(new URL("../public/llms.txt", import.meta.url), "utf8")

  assert.doesNotMatch(amI18n, /\bkeywords\s*:/)
  assert.doesNotMatch(amGuideI18n, /\bkeywords\s*:/)
  assert.match(amGuideView, /<AppleMusicGuideInlineUpload/)
  assert.match(amGuideView, /<caption className="sr-only">/)
  assert.match(amDashboard, /translate="no"/)
  assert.match(amDashboard, /key="clock-hovered"/)
  assert.match(amDashboard, /key="clock-idle"/)
  assert.match(amDashboard, /<AppleMusicPreviewDock/)
  assert.match(privacyPage, /audio-ssl\.itunes\.apple\.com/)
  assert.match(privacyPage, /itunes\.apple\.com\/lookup/)
  assert.match(llmsTxt, /https:\/\/playbackstats\.com\/apple-music/)
  assert.match(llmsTxt, /https:\/\/playbackstats\.com\/guides\/apple-music-play-activity-csv/)
  assert.match(header, /id: "apple-music"/)
  assert.match(header, /activePlatform === "apple-music"\s*\?\s*localizeAppleMusicPath\(candidate\)/)
})

test("Netflix dual-track analyzer and localized export guide follow privacy, SEO, and navigation contracts", () => {
  const nfI18n = readFileSync(new URL("../lib/netflix-i18n.ts", import.meta.url), "utf8")
  const nfGuideI18n = readFileSync(new URL("../lib/localized-netflix-guides.ts", import.meta.url), "utf8")
  const nfGuideView = readFileSync(
    new URL("../components/guides/netflix-guide-view.tsx", import.meta.url),
    "utf8",
  )
  const nfDashboard = readFileSync(
    new URL("../components/netflix/netflix-dashboard.tsx", import.meta.url),
    "utf8",
  )
  const nfUpload = readFileSync(
    new URL("../components/netflix/netflix-upload.tsx", import.meta.url),
    "utf8",
  )
  const header = readFileSync(new URL("../components/playback-header.tsx", import.meta.url), "utf8")
  const llmsTxt = readFileSync(new URL("../public/llms.txt", import.meta.url), "utf8")

  assert.doesNotMatch(nfI18n, /\bkeywords\s*:/)
  assert.doesNotMatch(nfGuideI18n, /\bkeywords\s*:/)
  assert.match(nfGuideView, /<NetflixGuideInlineUpload/)
  assert.match(nfGuideView, /<caption className="sr-only">/)
  assert.match(nfDashboard, /translate="no"/)
  assert.match(nfUpload, /translate="no"/)
  assert.match(nfDashboard, /key="clock-hovered"/)
  assert.match(nfDashboard, /key="clock-idle"/)
  assert.match(llmsTxt, /https:\/\/playbackstats\.com\/netflix/)
  assert.match(llmsTxt, /https:\/\/playbackstats\.com\/guides\/netflix-viewing-activity-csv/)
  assert.match(header, /id: "netflix"/)
  assert.match(header, /activePlatform === "netflix"\s*\?\s*localizeNetflixPath\(candidate\)/)
})

test("Cache-Control, deploymentId skew protection, header breakpoints, and multi-platform wiring stay intact", () => {
  const nextConfig = readFileSync(new URL("../next.config.mjs", import.meta.url), "utf8")
  const header = readFileSync(new URL("../components/playback-header.tsx", import.meta.url), "utf8")
  const mobileNav = readFileSync(new URL("../components/playback-mobile-nav.tsx", import.meta.url), "utf8")
  const aiRoastCard = readFileSync(new URL("../components/dashboard/ai-roast-card.tsx", import.meta.url), "utf8")
  const ytmLanding = readFileSync(
    new URL("../components/youtube-music/youtube-music-landing-view.tsx", import.meta.url),
    "utf8",
  )

  assert.match(nextConfig, /deploymentId/)
  assert.match(nextConfig, /x-nextjs-deployment-id/)
  assert.match(nextConfig, /public, max-age=0, must-revalidate/)
  const uploadFormSource = readFileSync(new URL("../components/file-upload-form.tsx", import.meta.url), "utf8")
  const dashboardPageSource = readFileSync(new URL("../app/(en)/dashboard/page.tsx", import.meta.url), "utf8")
  assert.doesNotMatch(uploadFormSource, /if\s*\(\s*locale\s*!==\s*"en"\s*\)\s*\{[\s\S]*?savePendingDataset/)
  assert.match(uploadFormSource, /savePendingDataset\("youtube",\s*handoff\)/)
  assert.match(dashboardPageSource, /clearPendingDataset\("youtube"\)/)
  assert.match(header, /hidden min-w-0 items-center gap-2 lg:flex/)
  assert.match(mobileNav, /lg:hidden/)
  assert.match(mobileNav, /neutralPlatformLabel/)
  assert.match(aiRoastCard, /summary\.platform === "apple-music"/)
  assert.match(aiRoastCard, /summary\.platform === "youtube-music"/)
  assert.match(ytmLanding, /<FreeVsPlusSection locale=\{locale\} platform="youtube-music" \/>/)

  const mobileShell = readFileSync(
    new URL("../components/mobile/mobile-dashboard-shell.tsx", import.meta.url),
    "utf8",
  )
  const mobileHero = readFileSync(
    new URL("../components/mobile/mobile-output-hero.tsx", import.meta.url),
    "utf8",
  )

  assert.match(aiRoastCard, /autoTriggerSignal/)
  assert.match(mobileShell, /export function MobileOverviewBridge/)
  assert.match(mobileShell, /trackEvent\("mobile_overview_bridge_click"/)
  assert.match(mobileShell, /trackEvent\("mobile_dashboard_tab_switch"/)
  assert.match(mobileShell, /trackEvent\("mobile_filter_drawer_open"/)
  assert.match(mobileNav, /trackEvent\("mobile_nav_drawer_open"/)
  assert.match(mobileHero, /trackEvent\("mobile_hero_card_switch"/)
  assert.match(mobileHero, /\/share-art\/mobile\//)
  assert.match(mobileHero, /fetchPriority="low"/)
  assert.doesNotMatch(mobileHero, /blur-2xl/)
  assert.match(youtubeLanding, /rel="preload"[\s\S]*?\/share-art\/mobile\/yt-cinema-prism\.webp/)
})

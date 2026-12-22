import { MetadataRoute } from "next"

import { getAppleMusicLanguageAlternates } from "@/lib/apple-music-i18n"
import { getAppleMusicGuideAlternates } from "@/lib/localized-apple-music-guides"
import { getGuideLanguageAlternates } from "@/lib/localized-guides"
import { getSpotifyGuideLanguageAlternates } from "@/lib/localized-spotify-guides"
import { getTikTokGuideLanguageAlternates } from "@/lib/localized-tiktok-guides"
import { getSpotifyLanguageAlternates } from "@/lib/spotify-i18n"
import { getTikTokLanguageAlternates } from "@/lib/tiktok-i18n"
import { getYoutubeMusicLanguageAlternates } from "@/lib/youtube-music-i18n"

const baseUrl = "https://playbackstats.com"
const homeLanguages = {
  en: baseUrl,
  de: `${baseUrl}/de`,
  fr: `${baseUrl}/fr`,
  es: `${baseUrl}/es`,
  ja: `${baseUrl}/ja`,
  "x-default": baseUrl,
}

const channelsGuideLanguages = getGuideLanguageAlternates("how-to-see-most-watched-youtube-channels")
const recapGuideLanguages = getGuideLanguageAlternates("youtube-recap-not-showing")
const spotifyLanguages = getSpotifyLanguageAlternates()
const youtubeMusicLanguages = getYoutubeMusicLanguageAlternates()
const tiktokLanguages = getTikTokLanguageAlternates()
const tiktokGuideLanguages = getTikTokGuideLanguageAlternates()
const appleMusicLanguages = getAppleMusicLanguageAlternates()
const appleMusicGuideLanguages = getAppleMusicGuideAlternates()
const spotifyExtendedGuideLanguages = getSpotifyGuideLanguageAlternates("spotify-extended-streaming-history")
const spotifyOldWrappedGuideLanguages = getSpotifyGuideLanguageAlternates("how-to-see-old-spotify-wrapped")

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    {
      url: baseUrl,
      lastModified: "2026-12-02",
      changeFrequency: "monthly",
      priority: 1.0,
      alternates: { languages: homeLanguages },
    },
    {
      url: `${baseUrl}/de`,
      lastModified: "2026-12-02",
      changeFrequency: "monthly",
      priority: 0.9,
      alternates: { languages: homeLanguages },
    },
    {
      url: `${baseUrl}/fr`,
      lastModified: "2026-12-02",
      changeFrequency: "monthly",
      priority: 0.9,
      alternates: { languages: homeLanguages },
    },
    {
      url: `${baseUrl}/es`,
      lastModified: "2026-12-03",
      changeFrequency: "monthly",
      priority: 0.9,
      alternates: { languages: homeLanguages },
    },
    {
      url: `${baseUrl}/ja`,
      lastModified: "2026-12-02",
      changeFrequency: "monthly",
      priority: 0.9,
      alternates: { languages: homeLanguages },
    },
    {
      url: `${baseUrl}/spotify`,
      lastModified: "2026-12-05",
      changeFrequency: "monthly",
      priority: 0.9,
      alternates: { languages: spotifyLanguages },
    },
    {
      url: `${baseUrl}/de/spotify`,
      lastModified: "2026-12-05",
      changeFrequency: "monthly",
      priority: 0.9,
      alternates: { languages: spotifyLanguages },
    },
    {
      url: `${baseUrl}/fr/spotify`,
      lastModified: "2026-12-05",
      changeFrequency: "monthly",
      priority: 0.9,
      alternates: { languages: spotifyLanguages },
    },
    {
      url: `${baseUrl}/es/spotify`,
      lastModified: "2026-12-05",
      changeFrequency: "monthly",
      priority: 0.9,
      alternates: { languages: spotifyLanguages },
    },
    {
      url: `${baseUrl}/ja/spotify`,
      lastModified: "2026-12-05",
      changeFrequency: "monthly",
      priority: 0.9,
      alternates: { languages: spotifyLanguages },
    },
    {
      url: `${baseUrl}/youtube-music`,
      lastModified: "2026-12-17",
      changeFrequency: "monthly",
      priority: 0.9,
      alternates: { languages: youtubeMusicLanguages },
    },
    {
      url: `${baseUrl}/de/youtube-music`,
      lastModified: "2026-12-17",
      changeFrequency: "monthly",
      priority: 0.9,
      alternates: { languages: youtubeMusicLanguages },
    },
    {
      url: `${baseUrl}/fr/youtube-music`,
      lastModified: "2026-12-17",
      changeFrequency: "monthly",
      priority: 0.9,
      alternates: { languages: youtubeMusicLanguages },
    },
    {
      url: `${baseUrl}/es/youtube-music`,
      lastModified: "2026-12-17",
      changeFrequency: "monthly",
      priority: 0.9,
      alternates: { languages: youtubeMusicLanguages },
    },
    {
      url: `${baseUrl}/ja/youtube-music`,
      lastModified: "2026-12-17",
      changeFrequency: "monthly",
      priority: 0.9,
      alternates: { languages: youtubeMusicLanguages },
    },
    {
      url: `${baseUrl}/tiktok`,
      lastModified: "2026-12-19",
      changeFrequency: "monthly",
      priority: 0.9,
      alternates: { languages: tiktokLanguages },
    },
    {
      url: `${baseUrl}/de/tiktok`,
      lastModified: "2026-12-19",
      changeFrequency: "monthly",
      priority: 0.9,
      alternates: { languages: tiktokLanguages },
    },
    {
      url: `${baseUrl}/fr/tiktok`,
      lastModified: "2026-12-19",
      changeFrequency: "monthly",
      priority: 0.9,
      alternates: { languages: tiktokLanguages },
    },
    {
      url: `${baseUrl}/es/tiktok`,
      lastModified: "2026-12-19",
      changeFrequency: "monthly",
      priority: 0.9,
      alternates: { languages: tiktokLanguages },
    },
    {
      url: `${baseUrl}/ja/tiktok`,
      lastModified: "2026-12-19",
      changeFrequency: "monthly",
      priority: 0.9,
      alternates: { languages: tiktokLanguages },
    },
    {
      url: `${baseUrl}/apple-music`,
      lastModified: "2026-12-22",
      changeFrequency: "monthly",
      priority: 0.9,
      alternates: { languages: appleMusicLanguages },
    },
    {
      url: `${baseUrl}/de/apple-music`,
      lastModified: "2026-12-22",
      changeFrequency: "monthly",
      priority: 0.9,
      alternates: { languages: appleMusicLanguages },
    },
    {
      url: `${baseUrl}/fr/apple-music`,
      lastModified: "2026-12-22",
      changeFrequency: "monthly",
      priority: 0.9,
      alternates: { languages: appleMusicLanguages },
    },
    {
      url: `${baseUrl}/es/apple-music`,
      lastModified: "2026-12-22",
      changeFrequency: "monthly",
      priority: 0.9,
      alternates: { languages: appleMusicLanguages },
    },
    {
      url: `${baseUrl}/ja/apple-music`,
      lastModified: "2026-12-22",
      changeFrequency: "monthly",
      priority: 0.9,
      alternates: { languages: appleMusicLanguages },
    },
    {
      url: `${baseUrl}/guides/youtube-watch-history-json`,
      lastModified: "2026-12-02",
      changeFrequency: "yearly",
      priority: 0.8,
    },
    {
      url: `${baseUrl}/guides/how-to-see-most-watched-youtube-channels`,
      lastModified: "2026-12-02",
      changeFrequency: "monthly",
      priority: 0.8,
      alternates: { languages: channelsGuideLanguages },
    },
    {
      url: `${baseUrl}/de/guides/how-to-see-most-watched-youtube-channels`,
      lastModified: "2026-12-04",
      changeFrequency: "monthly",
      priority: 0.8,
      alternates: { languages: channelsGuideLanguages },
    },
    {
      url: `${baseUrl}/fr/guides/how-to-see-most-watched-youtube-channels`,
      lastModified: "2026-12-04",
      changeFrequency: "monthly",
      priority: 0.8,
      alternates: { languages: channelsGuideLanguages },
    },
    {
      url: `${baseUrl}/es/guides/how-to-see-most-watched-youtube-channels`,
      lastModified: "2026-12-04",
      changeFrequency: "monthly",
      priority: 0.8,
      alternates: { languages: channelsGuideLanguages },
    },
    {
      url: `${baseUrl}/ja/guides/how-to-see-most-watched-youtube-channels`,
      lastModified: "2026-12-04",
      changeFrequency: "monthly",
      priority: 0.8,
      alternates: { languages: channelsGuideLanguages },
    },
    {
      url: `${baseUrl}/guides/youtube-recap-not-showing`,
      lastModified: "2026-12-02",
      changeFrequency: "monthly",
      priority: 0.8,
      alternates: { languages: recapGuideLanguages },
    },
    {
      url: `${baseUrl}/de/guides/youtube-recap-not-showing`,
      lastModified: "2026-12-04",
      changeFrequency: "monthly",
      priority: 0.8,
      alternates: { languages: recapGuideLanguages },
    },
    {
      url: `${baseUrl}/fr/guides/youtube-recap-not-showing`,
      lastModified: "2026-12-04",
      changeFrequency: "monthly",
      priority: 0.8,
      alternates: { languages: recapGuideLanguages },
    },
    {
      url: `${baseUrl}/es/guides/youtube-recap-not-showing`,
      lastModified: "2026-12-04",
      changeFrequency: "monthly",
      priority: 0.8,
      alternates: { languages: recapGuideLanguages },
    },
    {
      url: `${baseUrl}/ja/guides/youtube-recap-not-showing`,
      lastModified: "2026-12-02",
      changeFrequency: "monthly",
      priority: 0.8,
      alternates: { languages: recapGuideLanguages },
    },
    {
      url: `${baseUrl}/guides/how-to-see-most-watched-youtube-videos`,
      lastModified: "2026-12-02",
      changeFrequency: "yearly",
      priority: 0.8,
    },
    {
      url: `${baseUrl}/guides/spotify-extended-streaming-history`,
      lastModified: "2026-12-14",
      changeFrequency: "monthly",
      priority: 0.8,
      alternates: { languages: spotifyExtendedGuideLanguages },
    },
    {
      url: `${baseUrl}/de/guides/spotify-extended-streaming-history`,
      lastModified: "2026-12-14",
      changeFrequency: "monthly",
      priority: 0.8,
      alternates: { languages: spotifyExtendedGuideLanguages },
    },
    {
      url: `${baseUrl}/fr/guides/spotify-extended-streaming-history`,
      lastModified: "2026-12-14",
      changeFrequency: "monthly",
      priority: 0.8,
      alternates: { languages: spotifyExtendedGuideLanguages },
    },
    {
      url: `${baseUrl}/es/guides/spotify-extended-streaming-history`,
      lastModified: "2026-12-14",
      changeFrequency: "monthly",
      priority: 0.8,
      alternates: { languages: spotifyExtendedGuideLanguages },
    },
    {
      url: `${baseUrl}/ja/guides/spotify-extended-streaming-history`,
      lastModified: "2026-12-14",
      changeFrequency: "monthly",
      priority: 0.8,
      alternates: { languages: spotifyExtendedGuideLanguages },
    },
    {
      url: `${baseUrl}/guides/how-to-see-old-spotify-wrapped`,
      lastModified: "2026-12-14",
      changeFrequency: "monthly",
      priority: 0.8,
      alternates: { languages: spotifyOldWrappedGuideLanguages },
    },
    {
      url: `${baseUrl}/de/guides/how-to-see-old-spotify-wrapped`,
      lastModified: "2026-12-14",
      changeFrequency: "monthly",
      priority: 0.8,
      alternates: { languages: spotifyOldWrappedGuideLanguages },
    },
    {
      url: `${baseUrl}/fr/guides/how-to-see-old-spotify-wrapped`,
      lastModified: "2026-12-14",
      changeFrequency: "monthly",
      priority: 0.8,
      alternates: { languages: spotifyOldWrappedGuideLanguages },
    },
    {
      url: `${baseUrl}/es/guides/how-to-see-old-spotify-wrapped`,
      lastModified: "2026-12-14",
      changeFrequency: "monthly",
      priority: 0.8,
      alternates: { languages: spotifyOldWrappedGuideLanguages },
    },
    {
      url: `${baseUrl}/ja/guides/how-to-see-old-spotify-wrapped`,
      lastModified: "2026-12-14",
      changeFrequency: "monthly",
      priority: 0.8,
      alternates: { languages: spotifyOldWrappedGuideLanguages },
    },
    {
      url: `${baseUrl}/guides/how-to-see-spotify-hours-listened`,
      lastModified: "2026-12-14",
      changeFrequency: "monthly",
      priority: 0.8,
    },
    {
      url: `${baseUrl}/guides/how-to-get-tiktok-wrapped`,
      lastModified: "2026-12-19",
      changeFrequency: "monthly",
      priority: 0.8,
      alternates: { languages: tiktokGuideLanguages },
    },
    {
      url: `${baseUrl}/de/guides/how-to-get-tiktok-wrapped`,
      lastModified: "2026-12-19",
      changeFrequency: "monthly",
      priority: 0.8,
      alternates: { languages: tiktokGuideLanguages },
    },
    {
      url: `${baseUrl}/fr/guides/how-to-get-tiktok-wrapped`,
      lastModified: "2026-12-19",
      changeFrequency: "monthly",
      priority: 0.8,
      alternates: { languages: tiktokGuideLanguages },
    },
    {
      url: `${baseUrl}/es/guides/how-to-get-tiktok-wrapped`,
      lastModified: "2026-12-19",
      changeFrequency: "monthly",
      priority: 0.8,
      alternates: { languages: tiktokGuideLanguages },
    },
    {
      url: `${baseUrl}/ja/guides/how-to-get-tiktok-wrapped`,
      lastModified: "2026-12-19",
      changeFrequency: "monthly",
      priority: 0.8,
      alternates: { languages: tiktokGuideLanguages },
    },
    {
      url: `${baseUrl}/guides/apple-music-play-activity-csv`,
      lastModified: "2026-12-22",
      changeFrequency: "monthly",
      priority: 0.8,
      alternates: { languages: appleMusicGuideLanguages },
    },
    {
      url: `${baseUrl}/de/guides/apple-music-play-activity-csv`,
      lastModified: "2026-12-22",
      changeFrequency: "monthly",
      priority: 0.8,
      alternates: { languages: appleMusicGuideLanguages },
    },
    {
      url: `${baseUrl}/fr/guides/apple-music-play-activity-csv`,
      lastModified: "2026-12-22",
      changeFrequency: "monthly",
      priority: 0.8,
      alternates: { languages: appleMusicGuideLanguages },
    },
    {
      url: `${baseUrl}/es/guides/apple-music-play-activity-csv`,
      lastModified: "2026-12-22",
      changeFrequency: "monthly",
      priority: 0.8,
      alternates: { languages: appleMusicGuideLanguages },
    },
    {
      url: `${baseUrl}/ja/guides/apple-music-play-activity-csv`,
      lastModified: "2026-12-22",
      changeFrequency: "monthly",
      priority: 0.8,
      alternates: { languages: appleMusicGuideLanguages },
    },
    {
      url: `${baseUrl}/privacy`,
      lastModified: "2025-05-04",
      changeFrequency: "yearly",
      priority: 0.5,
    },
    {
      url: `${baseUrl}/terms`,
      lastModified: "2025-05-04",
      changeFrequency: "yearly",
      priority: 0.5,
    },
  ]
}

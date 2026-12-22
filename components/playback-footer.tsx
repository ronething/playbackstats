import Link from "next/link"
import { HardDrive } from "lucide-react"

import { localizeAppleMusicPath } from "@/lib/apple-music-i18n"
import { getLandingContent, localizeHome, type Locale } from "@/lib/i18n"
import { localizeAppleMusicGuidePath } from "@/lib/localized-apple-music-guides"
import { localizeGuidePath } from "@/lib/localized-guides"
import { localizeSpotifyGuidePath } from "@/lib/localized-spotify-guides"
import { localizeTikTokGuidePath } from "@/lib/localized-tiktok-guides"
import { localizeSpotifyPath } from "@/lib/spotify-i18n"
import { localizeTikTokPath } from "@/lib/tiktok-i18n"
import { localizeYoutubeMusicPath } from "@/lib/youtube-music-i18n"

const APPLE_MUSIC_GUIDE_FOOTER_LABEL: Record<Locale, string> = {
  en: "Apple Music CSV guide",
  de: "Apple Music Anleitung",
  fr: "Guide CSV Apple Music",
  es: "Guía CSV Apple Music",
  ja: "Apple Music CSV ガイド",
}

const TIKTOK_GUIDE_FOOTER_LABEL: Record<Locale, string> = {
  en: "TikTok Wrapped guide",
  de: "TikTok Wrapped Anleitung",
  fr: "Guide Wrapped TikTok",
  es: "Guía TikTok Wrapped",
  ja: "TikTok Wrapped ガイド",
}

const OLD_WRAPPED_FOOTER_LABEL: Record<Locale, string> = {
  en: "Old Spotify Wrapped",
  de: "Altes Spotify Wrapped",
  fr: "Anciens Spotify Wrapped",
  es: "Spotify Wrapped anteriores",
  ja: "過去の Spotify まとめ",
}

const SPOTIFY_HOURS_FOOTER_LABEL: Record<Locale, string> = {
  en: "Spotify hours guide",
  de: "Spotify-Hörstunden",
  fr: "Heures d’écoute Spotify",
  es: "Horas escuchadas en Spotify",
  ja: "Spotify 合計再生時間",
}

interface PlaybackFooterProps {
  locale?: Locale
}

export default function PlaybackFooter({ locale = "en" }: PlaybackFooterProps) {
  const content = getLandingContent(locale)

  return (
    <footer className="border-t border-white/[0.08] bg-zinc-950 py-8">
      <div className="mx-auto flex w-full max-w-7xl flex-col gap-5 px-4 text-sm text-zinc-500 sm:px-6 md:flex-row md:items-center md:justify-between lg:px-8">
        <div className="flex items-center gap-2">
          <HardDrive className="h-4 w-4 text-zinc-300" aria-hidden="true" />
          <span>{content.footer.privacyStatement} · {new Date().getFullYear()}</span>
        </div>
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
          <Link href={localizeHome(locale)} className="transition-colors hover:text-white">YouTube</Link>
          <Link href={localizeYoutubeMusicPath(locale)} className="transition-colors hover:text-white">YouTube Music</Link>
          <Link href={localizeSpotifyPath(locale)} className="transition-colors hover:text-white">Spotify</Link>
          <Link href={localizeTikTokPath(locale)} className="transition-colors hover:text-white">TikTok</Link>
          <Link href={localizeAppleMusicPath(locale)} className="transition-colors hover:text-white">Apple Music</Link>
          <Link
            href="/guides/youtube-watch-history-json"
            hrefLang="en"
            className="transition-colors hover:text-white"
          >
            {content.footer.jsonGuide}{locale === "en" ? "" : " (EN)"}
          </Link>
          <Link href={localizeGuidePath(locale, "how-to-see-most-watched-youtube-channels")} className="transition-colors hover:text-white">{content.footer.topChannels}</Link>
          <Link
            href="/guides/how-to-see-most-watched-youtube-videos"
            hrefLang="en"
            className="transition-colors hover:text-white"
          >
            {content.footer.topVideos}{locale === "en" ? "" : " (EN)"}
          </Link>
          <Link
            href={localizeGuidePath(locale, "youtube-recap-not-showing")}
            className="transition-colors hover:text-white"
          >
            {content.footer.recapFix}
          </Link>
          <Link
            href={localizeSpotifyGuidePath(locale, "spotify-extended-streaming-history")}
            className="transition-colors hover:text-white"
          >
            {content.footer.spotifyGuide}
          </Link>
          <Link
            href={localizeSpotifyGuidePath(locale, "how-to-see-old-spotify-wrapped")}
            className="transition-colors hover:text-white"
          >
            {OLD_WRAPPED_FOOTER_LABEL[locale]}
          </Link>
          <Link
            href="/guides/how-to-see-spotify-hours-listened"
            hrefLang="en"
            className="transition-colors hover:text-white"
          >
            {SPOTIFY_HOURS_FOOTER_LABEL[locale]}{locale === "en" ? "" : " (EN)"}
          </Link>
          <Link
            href={localizeTikTokGuidePath(locale)}
            className="transition-colors hover:text-white"
          >
            {TIKTOK_GUIDE_FOOTER_LABEL[locale]}
          </Link>
          <Link
            href={localizeAppleMusicGuidePath(locale)}
            className="transition-colors hover:text-white"
          >
            {APPLE_MUSIC_GUIDE_FOOTER_LABEL[locale]}
          </Link>
          <Link href="/privacy" hrefLang="en" className="transition-colors hover:text-white">{content.footer.privacy}</Link>
          <Link href="/terms" hrefLang="en" className="transition-colors hover:text-white">{content.footer.terms}</Link>
          <a
            href="mailto:support@playbackstats.com"
            className="transition-colors hover:text-white"
          >
            support@playbackstats.com
          </a>
          <Link
            href="https://github.com/ronething/playbackstats"
            target="_blank"
            rel="noopener noreferrer"
            className="transition-colors hover:text-white"
          >
            GitHub
          </Link>
        </div>
      </div>
    </footer>
  )
}

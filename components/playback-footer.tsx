import Link from "next/link"
import { HardDrive } from "lucide-react"

import { localizeAppleMusicPath } from "@/lib/apple-music-i18n"
import { getLandingContent, localizeHome, type Locale } from "@/lib/i18n"
import { localizeAppleMusicGuidePath } from "@/lib/localized-apple-music-guides"
import { localizeGuidePath } from "@/lib/localized-guides"
import { localizeNetflixGuidePath } from "@/lib/localized-netflix-guides"
import { localizeSpotifyGuidePath } from "@/lib/localized-spotify-guides"
import { localizeTikTokGuidePath } from "@/lib/localized-tiktok-guides"
import { localizeNetflixPath } from "@/lib/netflix-i18n"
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

const NETFLIX_GUIDE_FOOTER_LABEL: Record<Locale, string> = {
  en: "Netflix CSV & GDPR guide",
  de: "Netflix Export-Anleitung",
  fr: "Guide export Netflix",
  es: "Guía CSV y RGPD Netflix",
  ja: "Netflix 履歴取得ガイド",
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

const FOOTER_GROUP_LABELS: Record<Locale, { analyzers: string; guides: string; legal: string }> = {
  en: { analyzers: "Analyzers", guides: "Export Guides", legal: "Privacy & Open Source" },
  de: { analyzers: "Analyzer", guides: "Export-Anleitungen", legal: "Datenschutz & Open Source" },
  fr: { analyzers: "Analyseurs", guides: "Guides d’export", legal: "Confidentialité & Open Source" },
  es: { analyzers: "Analizadores", guides: "Guías de exportación", legal: "Privacidad y Open Source" },
  ja: { analyzers: "アナライザー", guides: "エクスポートガイド", legal: "プライバシー・OSS" },
}

interface PlaybackFooterProps {
  locale?: Locale
}

export default function PlaybackFooter({ locale = "en" }: PlaybackFooterProps) {
  const content = getLandingContent(locale)
  const groups = FOOTER_GROUP_LABELS[locale] ?? FOOTER_GROUP_LABELS.en

  return (
    <footer className="border-t border-white/[0.08] bg-zinc-950 py-10 pb-[calc(2.5rem+env(safe-area-inset-bottom))] md:py-10">
      <div className="mx-auto w-full max-w-7xl px-4 text-sm text-zinc-400 sm:px-6 lg:px-8">
        <div className="grid gap-8 md:grid-cols-[0.85fr_1.5fr_0.9fr] md:gap-10">
          {/* Group 1: Analyzers */}
          <div>
            <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.18em] text-zinc-500">
              {groups.analyzers}
            </p>
            <div className="mt-3 flex flex-wrap gap-2 md:flex-col md:gap-1.5">
              <Link
                href={localizeHome(locale)}
                className="inline-flex min-h-[38px] items-center rounded-xl border border-white/[0.08] bg-white/[0.03] px-3 text-xs font-medium text-zinc-200 transition-colors hover:border-white/20 hover:text-white md:min-h-0 md:rounded-none md:border-0 md:bg-transparent md:px-0 md:py-0.5 md:text-sm md:font-normal md:text-zinc-400"
              >
                YouTube
              </Link>
              <Link
                href={localizeYoutubeMusicPath(locale)}
                className="inline-flex min-h-[38px] items-center rounded-xl border border-white/[0.08] bg-white/[0.03] px-3 text-xs font-medium text-zinc-200 transition-colors hover:border-white/20 hover:text-white md:min-h-0 md:rounded-none md:border-0 md:bg-transparent md:px-0 md:py-0.5 md:text-sm md:font-normal md:text-zinc-400"
              >
                YouTube Music
              </Link>
              <Link
                href={localizeSpotifyPath(locale)}
                className="inline-flex min-h-[38px] items-center rounded-xl border border-white/[0.08] bg-white/[0.03] px-3 text-xs font-medium text-zinc-200 transition-colors hover:border-white/20 hover:text-white md:min-h-0 md:rounded-none md:border-0 md:bg-transparent md:px-0 md:py-0.5 md:text-sm md:font-normal md:text-zinc-400"
              >
                Spotify
              </Link>
              <Link
                href={localizeTikTokPath(locale)}
                className="inline-flex min-h-[38px] items-center rounded-xl border border-white/[0.08] bg-white/[0.03] px-3 text-xs font-medium text-zinc-200 transition-colors hover:border-white/20 hover:text-white md:min-h-0 md:rounded-none md:border-0 md:bg-transparent md:px-0 md:py-0.5 md:text-sm md:font-normal md:text-zinc-400"
              >
                TikTok
              </Link>
              <Link
                href={localizeAppleMusicPath(locale)}
                className="inline-flex min-h-[38px] items-center rounded-xl border border-white/[0.08] bg-white/[0.03] px-3 text-xs font-medium text-zinc-200 transition-colors hover:border-white/20 hover:text-white md:min-h-0 md:rounded-none md:border-0 md:bg-transparent md:px-0 md:py-0.5 md:text-sm md:font-normal md:text-zinc-400"
              >
                Apple Music
              </Link>
              <Link
                href={localizeNetflixPath(locale)}
                className="inline-flex min-h-[38px] items-center rounded-xl border border-white/[0.08] bg-white/[0.03] px-3 text-xs font-medium text-zinc-200 transition-colors hover:border-white/20 hover:text-white md:min-h-0 md:rounded-none md:border-0 md:bg-transparent md:px-0 md:py-0.5 md:text-sm md:font-normal md:text-zinc-400"
              >
                Netflix
              </Link>
            </div>
          </div>

          {/* Group 2: Export Guides */}
          <div>
            <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.18em] text-zinc-500">
              {groups.guides}
            </p>
            <div className="mt-3 grid grid-cols-1 gap-1 sm:grid-cols-2 md:gap-x-6 md:gap-y-1.5">
              <Link
                href="/guides/youtube-watch-history-json"
                hrefLang="en"
                className="inline-flex min-h-[38px] items-center text-zinc-400 transition-colors hover:text-white md:min-h-0 md:py-0.5"
              >
                {content.footer.jsonGuide}{locale === "en" ? "" : " (EN)"}
              </Link>
              <Link
                href={localizeGuidePath(locale, "how-to-see-most-watched-youtube-channels")}
                className="inline-flex min-h-[38px] items-center text-zinc-400 transition-colors hover:text-white md:min-h-0 md:py-0.5"
              >
                {content.footer.topChannels}
              </Link>
              <Link
                href="/guides/how-to-see-most-watched-youtube-videos"
                hrefLang="en"
                className="inline-flex min-h-[38px] items-center text-zinc-400 transition-colors hover:text-white md:min-h-0 md:py-0.5"
              >
                {content.footer.topVideos}{locale === "en" ? "" : " (EN)"}
              </Link>
              <Link
                href={localizeGuidePath(locale, "youtube-recap-not-showing")}
                className="inline-flex min-h-[38px] items-center text-zinc-400 transition-colors hover:text-white md:min-h-0 md:py-0.5"
              >
                {content.footer.recapFix}
              </Link>
              <Link
                href={localizeSpotifyGuidePath(locale, "spotify-extended-streaming-history")}
                className="inline-flex min-h-[38px] items-center text-zinc-400 transition-colors hover:text-white md:min-h-0 md:py-0.5"
              >
                {content.footer.spotifyGuide}
              </Link>
              <Link
                href={localizeSpotifyGuidePath(locale, "how-to-see-old-spotify-wrapped")}
                className="inline-flex min-h-[38px] items-center text-zinc-400 transition-colors hover:text-white md:min-h-0 md:py-0.5"
              >
                {OLD_WRAPPED_FOOTER_LABEL[locale]}
              </Link>
              <Link
                href="/guides/how-to-see-spotify-hours-listened"
                hrefLang="en"
                className="inline-flex min-h-[38px] items-center text-zinc-400 transition-colors hover:text-white md:min-h-0 md:py-0.5"
              >
                {SPOTIFY_HOURS_FOOTER_LABEL[locale]}{locale === "en" ? "" : " (EN)"}
              </Link>
              <Link
                href={localizeTikTokGuidePath(locale)}
                className="inline-flex min-h-[38px] items-center text-zinc-400 transition-colors hover:text-white md:min-h-0 md:py-0.5"
              >
                {TIKTOK_GUIDE_FOOTER_LABEL[locale]}
              </Link>
              <Link
                href={localizeAppleMusicGuidePath(locale)}
                className="inline-flex min-h-[38px] items-center text-zinc-400 transition-colors hover:text-white md:min-h-0 md:py-0.5"
              >
                {APPLE_MUSIC_GUIDE_FOOTER_LABEL[locale]}
              </Link>
              <Link
                href={localizeNetflixGuidePath(locale)}
                className="inline-flex min-h-[38px] items-center text-zinc-400 transition-colors hover:text-white md:min-h-0 md:py-0.5"
              >
                {NETFLIX_GUIDE_FOOTER_LABEL[locale]}
              </Link>
            </div>
          </div>

          {/* Group 3: Privacy & Legal */}
          <div>
            <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.18em] text-zinc-500">
              {groups.legal}
            </p>
            <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 md:flex-col md:gap-1.5">
              <Link
                href="/privacy"
                hrefLang="en"
                className="inline-flex min-h-[38px] items-center text-zinc-400 transition-colors hover:text-white md:min-h-0 md:py-0.5"
              >
                {content.footer.privacy}
              </Link>
              <Link
                href="/terms"
                hrefLang="en"
                className="inline-flex min-h-[38px] items-center text-zinc-400 transition-colors hover:text-white md:min-h-0 md:py-0.5"
              >
                {content.footer.terms}
              </Link>
              <a
                href="mailto:support@playbackstats.com"
                className="inline-flex min-h-[38px] items-center text-zinc-400 transition-colors hover:text-white md:min-h-0 md:py-0.5"
              >
                support@playbackstats.com
              </a>
              <Link
                href="https://github.com/ronething/playbackstats"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[38px] items-center text-zinc-400 transition-colors hover:text-white md:min-h-0 md:py-0.5"
              >
                GitHub
              </Link>
            </div>
          </div>
        </div>

        <div className="mt-8 flex items-center gap-2 border-t border-white/[0.07] pt-5 text-xs text-zinc-500">
          <HardDrive className="h-4 w-4 shrink-0 text-zinc-400" aria-hidden="true" />
          <span>{content.footer.privacyStatement} · {new Date().getFullYear()}</span>
        </div>
      </div>
    </footer>
  )
}

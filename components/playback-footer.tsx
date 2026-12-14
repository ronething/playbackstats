import Link from "next/link"
import { HardDrive } from "lucide-react"

import { getLandingContent, localizeHome, type Locale } from "@/lib/i18n"
import { localizeGuidePath } from "@/lib/localized-guides"
import { localizeSpotifyGuidePath } from "@/lib/localized-spotify-guides"
import { localizeSpotifyPath } from "@/lib/spotify-i18n"

const OLD_WRAPPED_FOOTER_LABEL: Record<Locale, string> = {
  en: "Old Spotify Wrapped",
  de: "Altes Spotify Wrapped",
  fr: "Anciens Spotify Wrapped",
  es: "Spotify Wrapped anteriores",
  ja: "過去の Spotify まとめ",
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
          <Link href={localizeSpotifyPath(locale)} className="transition-colors hover:text-white">Spotify</Link>
          <Link href="/guides/youtube-watch-history-json" className="transition-colors hover:text-white">{content.footer.jsonGuide}</Link>
          <Link href={localizeGuidePath(locale, "how-to-see-most-watched-youtube-channels")} className="transition-colors hover:text-white">{content.footer.topChannels}</Link>
          <Link href="/guides/how-to-see-most-watched-youtube-videos" className="transition-colors hover:text-white">{content.footer.topVideos}</Link>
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
          {locale === "en" && (
            <Link href="/guides/how-to-see-spotify-hours-listened" className="transition-colors hover:text-white">
              Spotify hours guide
            </Link>
          )}
          <Link href="/privacy" className="transition-colors hover:text-white">{content.footer.privacy}</Link>
          <Link href="/terms" className="transition-colors hover:text-white">{content.footer.terms}</Link>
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

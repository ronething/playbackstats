import Link from "next/link"
import { BookOpen, Clapperboard, Disc3, Globe2, Headphones, Music2, Youtube } from "lucide-react"

import { cn } from "@/lib/utils"
import { localizeAppleMusicPath } from "@/lib/apple-music-i18n"
import { getLandingContent, localeNames, locales, localizeHome, type Locale } from "@/lib/i18n"
import { localizeAppleMusicGuidePath } from "@/lib/localized-apple-music-guides"
import { localizeGuidePath } from "@/lib/localized-guides"
import { localizeSpotifyGuidePath } from "@/lib/localized-spotify-guides"
import { localizeTikTokGuidePath } from "@/lib/localized-tiktok-guides"
import { localizeSpotifyPath } from "@/lib/spotify-i18n"
import { localizeTikTokPath } from "@/lib/tiktok-i18n"
import { localizeYoutubeMusicPath } from "@/lib/youtube-music-i18n"

type Platform = "youtube" | "spotify" | "youtube-music" | "tiktok" | "apple-music"

const TIKTOK_GUIDE_HEADER_LABEL: Record<Locale, string> = {
  en: "TikTok JSON guide",
  de: "TikTok-JSON-Guide",
  fr: "Guide JSON TikTok",
  es: "Guía JSON TikTok",
  ja: "TikTok JSON手順",
}

const APPLE_MUSIC_GUIDE_HEADER_LABEL: Record<Locale, string> = {
  en: "Apple Music CSV guide",
  de: "Apple-Music-Guide",
  fr: "Guide Apple Music",
  es: "Guía Apple Music",
  ja: "Apple Music手順",
}

interface PlaybackHeaderProps {
  activePlatform?: Platform
  guideHref?: string
  currentPath?: string
  locale?: Locale
  showLanguageSwitcher?: boolean
}

export default function PlaybackHeader({
  activePlatform,
  guideHref,
  currentPath,
  locale = "en",
  showLanguageSwitcher = false,
}: PlaybackHeaderProps) {
  const content = getLandingContent(locale)
  const featuredGuideHref =
    activePlatform === "apple-music"
      ? localizeAppleMusicGuidePath(locale)
      : activePlatform === "tiktok"
        ? localizeTikTokGuidePath(locale)
        : activePlatform === "spotify"
          ? localizeSpotifyGuidePath(locale, "spotify-extended-streaming-history")
          : activePlatform === "youtube-music" || locale === "ja"
            ? localizeGuidePath(locale, "youtube-recap-not-showing")
            : localizeGuidePath(locale, "how-to-see-most-watched-youtube-channels")
  const featuredGuideLabel =
    activePlatform === "apple-music"
      ? APPLE_MUSIC_GUIDE_HEADER_LABEL[locale]
      : activePlatform === "tiktok"
        ? TIKTOK_GUIDE_HEADER_LABEL[locale]
        : activePlatform === "spotify"
          ? content.footer.spotifyGuide
          : activePlatform === "youtube-music" || locale === "ja"
            ? content.footer.recapFix
            : content.footer.topChannels
  const isFeaturedGuideCurrent = Boolean(currentPath && currentPath === featuredGuideHref)
  const showGuideLink = Boolean(guideHref && guideHref !== featuredGuideHref)
  const platformLinks = [
    {
      id: "youtube" as const,
      href: localizeHome(locale),
      label: "YouTube",
      icon: Youtube,
      activeClass: "border-red-500/25 bg-red-500/15 text-red-200",
    },
    {
      id: "youtube-music" as const,
      href: localizeYoutubeMusicPath(locale),
      label: "YT Music",
      icon: Disc3,
      activeClass: "border-rose-500/30 bg-rose-500/15 text-rose-200",
    },
    {
      id: "spotify" as const,
      href: localizeSpotifyPath(locale),
      label: "Spotify",
      icon: Music2,
      activeClass: "border-emerald-400/25 bg-emerald-400/15 text-emerald-200",
    },
    {
      id: "tiktok" as const,
      href: localizeTikTokPath(locale),
      label: "TikTok",
      icon: Clapperboard,
      activeClass: "border-[#FE2C55]/35 bg-[#FE2C55]/[0.14] text-[#FF859D] [&_svg]:drop-shadow-[-1px_0_0_rgba(37,244,238,0.65)]",
    },
    {
      id: "apple-music" as const,
      href: localizeAppleMusicPath(locale),
      label: "Apple Music",
      icon: Headphones,
      activeClass: "border-[#FA233B]/35 bg-[#FA233B]/[0.16] text-[#FECDD3]",
    },
  ]

  return (
    <header className="sticky top-0 z-50 border-b border-white/[0.08] bg-zinc-950/85 backdrop-blur-xl">
      <div className="mx-auto flex h-16 w-full max-w-7xl items-center gap-3 px-4 sm:px-6 lg:px-8">
        <Link href={localizeHome(locale)} className="group flex min-w-0 items-center gap-2.5" aria-label={content.nav.homeAriaLabel}>
          <span className="relative flex h-8 w-8 shrink-0 items-end justify-center gap-[3px] overflow-hidden rounded-xl border border-white/10 bg-white/[0.06] pb-2 shadow-inner shadow-white/5 transition-colors group-hover:bg-white/[0.1]">
            <span className="h-2 w-[3px] rounded-full bg-white/45" />
            <span className="h-4 w-[3px] rounded-full bg-white" />
            <span className="h-3 w-[3px] rounded-full bg-white/65" />
          </span>
          <span className="hidden truncate text-sm font-semibold tracking-[-0.02em] text-white min-[430px]:inline sm:text-base">
            Playback Stats
          </span>
        </Link>

        <nav className="ml-auto flex min-w-0 items-center gap-2 sm:gap-3" aria-label={content.nav.navigationAriaLabel}>
          <div className="flex items-center rounded-xl border border-white/[0.08] bg-white/[0.035] p-1">
            {platformLinks.map((platform) => {
              const Icon = platform.icon
              const isActive = activePlatform === platform.id

              return (
                <Link
                  key={platform.id}
                  href={platform.href}
                  aria-current={isActive && !currentPath ? "page" : undefined}
                  className={cn(
                    "flex h-8 items-center gap-1.5 whitespace-nowrap rounded-lg border border-transparent px-2 text-xs font-medium text-zinc-400 transition-all duration-200 hover:bg-white/[0.06] hover:text-white active:scale-[0.98] sm:px-2.5",
                    isActive && platform.activeClass,
                  )}
                >
                  <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                  <span className="hidden sm:inline">{platform.label}</span>
                  <span className="sr-only sm:hidden">{platform.label}</span>
                </Link>
              )
            })}
          </div>

          {showGuideLink && guideHref && (
            <Link
              href={guideHref}
              className="hidden text-sm font-medium text-zinc-400 transition-colors hover:text-white lg:block"
            >
              {content.nav.guide}
            </Link>
          )}

          <Link
            href={featuredGuideHref}
            aria-current={isFeaturedGuideCurrent ? "page" : undefined}
            className={cn(
              "hidden items-center gap-1.5 rounded-xl border border-white/[0.08] bg-white/[0.03] px-3 py-1.5 text-xs font-medium text-zinc-300 transition-colors hover:bg-white/[0.08] hover:text-white md:inline-flex",
              isFeaturedGuideCurrent && "border-white/25 bg-white/[0.12] font-semibold text-white",
            )}
          >
            <BookOpen
              className={cn("h-3.5 w-3.5 text-zinc-400", isFeaturedGuideCurrent && "text-white")}
              aria-hidden="true"
            />
            <span>{featuredGuideLabel}</span>
          </Link>

          {showLanguageSwitcher && (
            <div
              className="flex items-center rounded-xl border border-white/[0.08] bg-white/[0.035] p-1"
              aria-label={content.nav.language}
            >
              <Globe2 className="mx-1 hidden h-3.5 w-3.5 text-zinc-400 sm:block" aria-hidden="true" />
              {locales.map((candidate) => (
                <Link
                  key={candidate}
                  href={
                    activePlatform === "apple-music"
                      ? localizeAppleMusicPath(candidate)
                      : activePlatform === "tiktok"
                        ? localizeTikTokPath(candidate)
                        : activePlatform === "spotify"
                          ? localizeSpotifyPath(candidate)
                          : activePlatform === "youtube-music"
                            ? localizeYoutubeMusicPath(candidate)
                            : localizeHome(candidate)
                  }
                  hrefLang={candidate}
                  lang={candidate}
                  title={localeNames[candidate]}
                  aria-current={candidate === locale ? "page" : undefined}
                  className={cn(
                    "flex h-7 min-w-7 items-center justify-center rounded-lg px-1.5 text-[10px] font-semibold uppercase text-zinc-400 transition-colors hover:bg-white/[0.06] hover:text-white",
                    candidate === locale && "bg-white text-zinc-950 hover:bg-white hover:text-zinc-950",
                  )}
                >
                  {candidate}
                </Link>
              ))}
            </div>
          )}
        </nav>
      </div>
    </header>
  )
}

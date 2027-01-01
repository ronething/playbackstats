import Link from "next/link"
import { BookOpen, Clapperboard, Disc3, Film, Globe2, Headphones, Music2, Youtube } from "lucide-react"

import PlaybackMobileNav, {
  type MobileNavLocaleItem,
  type MobileNavPlatformId,
  type MobileNavPlatformItem,
} from "@/components/playback-mobile-nav"
import { cn } from "@/lib/utils"
import { localizeAppleMusicPath } from "@/lib/apple-music-i18n"
import { getLandingContent, localeNames, locales, localizeHome, type Locale } from "@/lib/i18n"
import { localizeAppleMusicGuidePath } from "@/lib/localized-apple-music-guides"
import { localizeGuidePath } from "@/lib/localized-guides"
import { localizeNetflixGuidePath } from "@/lib/localized-netflix-guides"
import { localizeSpotifyGuidePath } from "@/lib/localized-spotify-guides"
import { localizeTikTokGuidePath } from "@/lib/localized-tiktok-guides"
import { localizeNetflixPath } from "@/lib/netflix-i18n"
import { localizeSpotifyPath } from "@/lib/spotify-i18n"
import { localizeTikTokPath } from "@/lib/tiktok-i18n"
import { localizeYoutubeMusicPath } from "@/lib/youtube-music-i18n"

type Platform = MobileNavPlatformId

const TIKTOK_GUIDE_HEADER_LABEL: Record<Locale, string> = {
  en: "TikTok export guide",
  de: "TikTok-Export-Guide",
  fr: "Guide export TikTok",
  es: "Guía TikTok",
  ja: "TikTokエクスポート手順",
}

const APPLE_MUSIC_GUIDE_HEADER_LABEL: Record<Locale, string> = {
  en: "Apple Music CSV guide",
  de: "Apple-Music-Guide",
  fr: "Guide Apple Music",
  es: "Guía Apple Music",
  ja: "Apple Music手順",
}

const NETFLIX_GUIDE_HEADER_LABEL: Record<Locale, string> = {
  en: "Netflix CSV guide",
  de: "Netflix-Guide",
  fr: "Guide Netflix",
  es: "Guía Netflix",
  ja: "Netflix手順",
}

const MOBILE_DRAWER_COPY: Record<
  Locale,
  {
    neutralPlatformLabel: string
    drawerDescription: string
    subtitles: Record<Platform, string>
  }
> = {
  en: {
    neutralPlatformLabel: "Analyzers",
    drawerDescription: "100% browser-local analyzers — switch platform anytime.",
    subtitles: {
      youtube: "Takeout ZIP / JSON · Watch history",
      "youtube-music": "Isolates music & cleans - Topic",
      spotify: "Exact listening hours · Past Wrapped",
      tiktok: "Swipe pace, binges & Ghost Mode",
      "apple-music": "Album gallery, 30s previews & ROI",
      netflix: "Quick CSV + GDPR hours, DNF & ROI",
    },
  },
  de: {
    neutralPlatformLabel: "Analyzer",
    drawerDescription: "100 % lokal im Browser — Plattform jederzeit wechseln.",
    subtitles: {
      youtube: "Takeout ZIP / JSON · Wiedergabeverlauf",
      "youtube-music": "Filtert Musik & bereinigt - Topic",
      spotify: "Exakte Hörstunden · Altes Wrapped",
      tiktok: "Swipe-Tempo, Binges & Ghost-Modus",
      "apple-music": "Album-Galerie, 30s-Hörproben & ROI",
      netflix: "Sofort-CSV + DSGVO-Stunden, DNF & ROI",
    },
  },
  fr: {
    neutralPlatformLabel: "Analyseurs",
    drawerDescription: "100 % local dans votre navigateur — changez de plateforme.",
    subtitles: {
      youtube: "Takeout ZIP / JSON · Historique vidéo",
      "youtube-music": "Isole la musique & nettoie - Topic",
      spotify: "Heures exactes · Anciens Wrapped",
      tiktok: "Rythme de swipe, binges & Ghost Mode",
      "apple-music": "Galerie d’albums, extraits 30s & ROI",
      netflix: "CSV rapide + heures RGPD, DNF & coût/h",
    },
  },
  es: {
    neutralPlatformLabel: "Analizadores",
    drawerDescription: "100 % local en tu navegador — cambia de plataforma cuando quieras.",
    subtitles: {
      youtube: "Takeout ZIP / JSON · Historial de vídeos",
      "youtube-music": "Aísla música y limpia canales - Topic",
      spotify: "Horas exactas · Wrapped anteriores",
      tiktok: "Ritmo de swipe, maratones y Ghost Mode",
      "apple-music": "Galería de álbumes, avances 30s y ROI",
      netflix: "CSV rápido + horas RGPD, DNF y coste/h",
    },
  },
  ja: {
    neutralPlatformLabel: "アナライザー",
    drawerDescription: "100%ブラウザ完結 — いつでもプラットフォームを切替できます。",
    subtitles: {
      youtube: "Takeout ZIP / JSON · 視聴履歴",
      "youtube-music": "音楽のみ抽出＆「- Topic」を自動整理",
      spotify: "正確な再生時間・過去のまとめ",
      tiktok: "スワイプ速度・連続視聴・Ghostモード",
      "apple-music": "アルバム一覧・30秒試聴・月額コスパ",
      netflix: "簡易CSV＋公式ZIPの視聴時間・離脱・コスパ",
    },
  },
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
  const drawerCopy = MOBILE_DRAWER_COPY[locale] ?? MOBILE_DRAWER_COPY.en
  const featuredGuideHref =
    activePlatform === "netflix"
      ? localizeNetflixGuidePath(locale)
      : activePlatform === "apple-music"
        ? localizeAppleMusicGuidePath(locale)
        : activePlatform === "tiktok"
          ? localizeTikTokGuidePath(locale)
          : activePlatform === "spotify"
            ? localizeSpotifyGuidePath(locale, "spotify-extended-streaming-history")
            : activePlatform === "youtube-music" || locale === "ja"
              ? localizeGuidePath(locale, "youtube-recap-not-showing")
              : localizeGuidePath(locale, "how-to-see-most-watched-youtube-channels")
  const featuredGuideLabel =
    activePlatform === "netflix"
      ? NETFLIX_GUIDE_HEADER_LABEL[locale]
      : activePlatform === "apple-music"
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
      subtitle: drawerCopy.subtitles.youtube,
      icon: Youtube,
      dotClass: "bg-red-500 shadow-[0_0_8px_rgba(239,68,68,0.8)]",
      activeClass: "border-red-500/25 bg-red-500/15 text-red-200",
      activeCardClass: "border-red-500/35 bg-red-500/[0.12]",
    },
    {
      id: "youtube-music" as const,
      href: localizeYoutubeMusicPath(locale),
      label: "YT Music",
      subtitle: drawerCopy.subtitles["youtube-music"],
      icon: Disc3,
      dotClass: "bg-rose-500 shadow-[0_0_8px_rgba(244,63,94,0.8)]",
      activeClass: "border-rose-500/30 bg-rose-500/15 text-rose-200",
      activeCardClass: "border-rose-500/35 bg-rose-500/[0.12]",
    },
    {
      id: "spotify" as const,
      href: localizeSpotifyPath(locale),
      label: "Spotify",
      subtitle: drawerCopy.subtitles.spotify,
      icon: Music2,
      dotClass: "bg-[#1DB954] shadow-[0_0_8px_rgba(29,185,84,0.8)]",
      activeClass: "border-emerald-400/25 bg-emerald-400/15 text-emerald-200",
      activeCardClass: "border-emerald-400/35 bg-emerald-400/[0.12]",
    },
    {
      id: "tiktok" as const,
      href: localizeTikTokPath(locale),
      label: "TikTok",
      subtitle: drawerCopy.subtitles.tiktok,
      icon: Clapperboard,
      dotClass: "bg-[#FE2C55] shadow-[0_0_8px_rgba(254,44,85,0.8)]",
      activeClass: "border-[#FE2C55]/35 bg-[#FE2C55]/[0.14] text-[#FF859D] [&_svg]:drop-shadow-[-1px_0_0_rgba(37,244,238,0.65)]",
      activeCardClass: "border-[#FE2C55]/40 bg-[#FE2C55]/[0.12]",
    },
    {
      id: "apple-music" as const,
      href: localizeAppleMusicPath(locale),
      label: "Apple Music",
      subtitle: drawerCopy.subtitles["apple-music"],
      icon: Headphones,
      dotClass: "bg-[#FA233B] shadow-[0_0_8px_rgba(250,35,59,0.8)]",
      activeClass: "border-[#FA233B]/35 bg-[#FA233B]/[0.16] text-[#FECDD3]",
      activeCardClass: "border-[#FA233B]/40 bg-[#FA233B]/[0.14]",
    },
    {
      id: "netflix" as const,
      href: localizeNetflixPath(locale),
      label: "Netflix",
      subtitle: drawerCopy.subtitles.netflix,
      icon: Film,
      dotClass: "bg-[#E50914] shadow-[0_0_8px_rgba(229,9,20,0.85)]",
      activeClass: "border-[#E50914]/40 bg-[#E50914]/[0.18] text-[#FCA5A5]",
      activeCardClass: "border-[#E50914]/45 bg-[#E50914]/[0.14]",
    },
  ]

  const resolveLocaleHref = (candidate: Locale): string =>
    activePlatform === "netflix"
      ? localizeNetflixPath(candidate)
      : activePlatform === "apple-music"
        ? localizeAppleMusicPath(candidate)
        : activePlatform === "tiktok"
          ? localizeTikTokPath(candidate)
          : activePlatform === "spotify"
            ? localizeSpotifyPath(candidate)
            : activePlatform === "youtube-music"
              ? localizeYoutubeMusicPath(candidate)
              : localizeHome(candidate)

  const mobilePlatforms: MobileNavPlatformItem[] = platformLinks.map(
    ({ id, href, label, subtitle, dotClass, activeCardClass }) => ({
      id,
      href,
      label,
      subtitle,
      dotClass,
      activeCardClass,
    }),
  )

  const mobileLocales: MobileNavLocaleItem[] = locales.map((candidate) => ({
    code: candidate,
    name: localeNames[candidate],
    href: resolveLocaleHref(candidate),
    isActive: candidate === locale,
  }))

  return (
    <header className="sticky top-0 z-50 border-b border-white/[0.08] bg-zinc-950/88 pt-[env(safe-area-inset-top)] backdrop-blur-xl">
      <div className="mx-auto flex h-14 w-full max-w-7xl items-center gap-2.5 px-4 sm:px-6 lg:h-16 lg:gap-3 xl:px-8">
        <Link
          href={localizeHome(locale)}
          className="group flex h-11 min-w-11 shrink-0 items-center justify-center gap-2.5 sm:min-w-0 sm:justify-start lg:h-10"
          aria-label={content.nav.homeAriaLabel}
        >
          <span className="relative flex h-9 w-9 shrink-0 items-end justify-center gap-[3px] overflow-hidden rounded-xl border border-white/10 bg-white/[0.06] pb-2.5 shadow-inner shadow-white/5 transition-colors group-hover:bg-white/[0.1] lg:h-8 lg:w-8 lg:pb-2">
            <span className="h-2 w-[3px] rounded-full bg-white/45" />
            <span className="h-4 w-[3px] rounded-full bg-white" />
            <span className="h-3 w-[3px] rounded-full bg-white/65" />
          </span>
          <span className="hidden whitespace-nowrap text-sm font-semibold tracking-[-0.02em] text-white sm:inline lg:text-base">
            Playback Stats
          </span>
        </Link>

        {/* Compact App Bar (< lg): 2 compact pills + Vaul Bottom Sheet for all 5 platforms & languages */}
        <PlaybackMobileNav
          activePlatform={activePlatform}
          neutralPlatformLabel={drawerCopy.neutralPlatformLabel}
          drawerDescription={drawerCopy.drawerDescription}
          platforms={mobilePlatforms}
          featuredGuide={{
            href: featuredGuideHref,
            label: featuredGuideLabel,
            isCurrent: isFeaturedGuideCurrent,
          }}
          locale={locale}
          localeLabel={content.nav.language}
          localeItems={mobileLocales}
          showLanguageSwitcher={showLanguageSwitcher}
        />

        {/* Desktop Navigation (lg+): Full horizontal platform bar, guide links, and language switcher */}
        <nav
          className="ml-auto hidden min-w-0 items-center gap-2 lg:flex xl:gap-3"
          aria-label={content.nav.navigationAriaLabel}
        >
          <div className="flex shrink-0 items-center rounded-xl border border-white/[0.08] bg-white/[0.035] p-1">
            {platformLinks.map((platform) => {
              const Icon = platform.icon
              const isActive = activePlatform === platform.id

              return (
                <Link
                  key={platform.id}
                  href={platform.href}
                  aria-current={isActive && !currentPath ? "page" : undefined}
                  className={cn(
                    "flex h-8 shrink-0 items-center gap-1 whitespace-nowrap rounded-lg border border-transparent px-1.5 text-xs font-medium text-zinc-400 transition-all duration-200 hover:bg-white/[0.06] hover:text-white active:scale-[0.98] xl:gap-1.5 xl:px-2.5",
                    isActive && platform.activeClass,
                  )}
                >
                  <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>{platform.label}</span>
                </Link>
              )
            })}
          </div>

          {showGuideLink && guideHref && (
            <Link
              href={guideHref}
              className="hidden shrink-0 whitespace-nowrap text-sm font-medium text-zinc-400 transition-colors hover:text-white xl:block"
            >
              {content.nav.guide}
            </Link>
          )}

          <Link
            href={featuredGuideHref}
            aria-current={isFeaturedGuideCurrent ? "page" : undefined}
            className={cn(
              "inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl border border-white/[0.08] bg-white/[0.03] px-2.5 py-1.5 text-xs font-medium text-zinc-300 transition-colors hover:bg-white/[0.08] hover:text-white xl:px-3",
              isFeaturedGuideCurrent && "border-white/25 bg-white/[0.12] font-semibold text-white",
            )}
          >
            <BookOpen
              className={cn("h-3.5 w-3.5 shrink-0 text-zinc-400", isFeaturedGuideCurrent && "text-white")}
              aria-hidden="true"
            />
            <span className="max-w-[165px] truncate xl:max-w-none">{featuredGuideLabel}</span>
          </Link>

          {showLanguageSwitcher && (
            <div
              className="flex shrink-0 items-center rounded-xl border border-white/[0.08] bg-white/[0.035] p-1"
              aria-label={content.nav.language}
            >
              <Globe2 className="mx-1 h-3.5 w-3.5 shrink-0 text-zinc-400" aria-hidden="true" />
              {locales.map((candidate) => (
                <Link
                  key={candidate}
                  href={resolveLocaleHref(candidate)}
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

import Link from "next/link"
import {
  ArrowDown,
  ArrowUpRight,
  BarChart3,
  CalendarDays,
  Clock3,
  History,
  Repeat2,
  ShieldCheck,
  Sparkles,
  Users,
} from "lucide-react"

import FileUploadForm from "@/components/file-upload-form"
import FreeVsPlusSection from "@/components/free-vs-plus-section"
import JsonLd from "@/components/json-ld"
import LandingTakeoutAction from "@/components/landing-takeout-action"
import FaqAccordion from "@/components/mobile/faq-accordion"
import PlaybackFooter from "@/components/playback-footer"
import PlaybackHeader from "@/components/playback-header"
import PromoVideoShowcase from "@/components/promo-video-showcase"
import YoutubeInteractivePreview from "@/components/youtube-interactive-preview"
import { Button } from "@/components/ui/button"
import { localizeAppleMusicPath } from "@/lib/apple-music-i18n"
import { getLandingContent, localizeHome, type Locale } from "@/lib/i18n"
import {
  PLAYBACK_STATS_GITHUB_URL,
  PLAYBACK_STATS_SITE_URL,
  buildBreadcrumbSchema,
  buildOrganizationSchema,
  buildWebApplicationSchema,
  buildWebSiteSchema,
} from "@/lib/json-ld"
import { localizeGuidePath } from "@/lib/localized-guides"
import { localizeSpotifyGuidePath } from "@/lib/localized-spotify-guides"
import { PROMO_VIDEO_EMBED_BASE_URL, PROMO_VIDEO_POSTER } from "@/lib/promo-video"
import { localizeSpotifyPath } from "@/lib/spotify-i18n"
import { localizeTikTokPath } from "@/lib/tiktok-i18n"
import { localizeYoutubeMusicPath } from "@/lib/youtube-music-i18n"

const promiseIcons = [CalendarDays, Users, Clock3]
const discoveryIcons = [BarChart3, Repeat2, Sparkles, ShieldCheck]

const HERO_PREVIEW_ANCHOR_COPY: Record<Locale, string> = {
  en: "No file handy? Explore the interactive sample dashboard below",
  de: "Keine Datei parat? Interaktive Beispielvorschau unten ansehen",
  fr: "Pas encore de fichier ? Explorer l’aperçu interactif ci-dessous",
  es: "¿Sin archivo a mano? Explora el panel interactivo de ejemplo abajo",
  ja: "ファイルがなくてもOK：下のインタラクティブ見本を見る",
}

interface LandingPageProps {
  locale: Locale
}

export default function LandingPage({ locale }: LandingPageProps) {
  const content = getLandingContent(locale)
  const [methodBeforeJson, methodAfterJson] = content.method.description.split("watch-history.json")
  const pageUrl = `${PLAYBACK_STATS_SITE_URL}${localizeHome(locale)}`
  const structuredData = [
    buildWebApplicationSchema({
      name: "Playback Stats",
      url: pageUrl,
      inLanguage: locale,
      description: content.meta.description,
      featureList: [
        "100% browser-local Google Takeout ZIP, watch-history.json, and watch-history.html parsing with no file upload or account login",
        "All-time and per-year YouTube top channels and most-rewatched video rankings",
        "7x24 weekday-by-hour viewing clock, monthly chapters, longest streak, and earliest recorded video",
        "Filter toggles to exclude YouTube Music, Shorts URLs, and ads",
        "Interactive sample dashboard, 6-slide Story Recap, and local DNA share card PNG export",
      ],
    }),
    buildOrganizationSchema(),
    buildWebSiteSchema(locale),
    buildBreadcrumbSchema([
      { name: "Playback Stats", url: pageUrl },
    ]),
    {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: content.faq.items.map((item) => ({
        "@type": "Question",
        name: item.question,
        acceptedAnswer: { "@type": "Answer", text: item.answer },
      })),
    },
    {
      "@context": "https://schema.org",
      "@type": "VideoObject",
      name: content.video.iframeTitle,
      description: content.video.description,
      thumbnailUrl: [`${PLAYBACK_STATS_SITE_URL}${PROMO_VIDEO_POSTER}`],
      uploadDate: "2026-12-02T00:00:00Z",
      duration: "PT1M17S",
      embedUrl: PROMO_VIDEO_EMBED_BASE_URL,
    },
  ]

  return (
    <div className="dark min-h-screen bg-zinc-950 text-white">
      <link
        rel="preload"
        as="image"
        href="/share-art/mobile/yt-cinema-prism.webp"
        type="image/webp"
        media="(max-width: 639px)"
        fetchPriority="high"
      />
      <JsonLd data={structuredData} />
      <PlaybackHeader
        activePlatform="youtube"
        guideHref="#how-to-export"
        locale={locale}
        showLanguageSwitcher
      />

      <main id="main-content">
        <section id="upload" className="relative overflow-hidden border-b border-white/[0.07]">
          <div className="pointer-events-none absolute inset-0">
            <div className="hidden sm:block absolute left-[-14rem] top-[-12rem] h-[32rem] w-[32rem] rounded-full bg-red-500/10 blur-[100px]" />
            <div className="hidden sm:block absolute right-[-12rem] top-[8rem] h-[28rem] w-[28rem] rounded-full bg-rose-400/[0.06] blur-[110px]" />
            <div className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.025)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.025)_1px,transparent_1px)] bg-[size:48px_48px] [mask-image:linear-gradient(to_bottom,black,transparent_82%)]" />
          </div>

          <div className="relative mx-auto grid w-full max-w-7xl items-center gap-5 px-4 py-5 sm:gap-7 sm:px-6 sm:py-14 lg:min-h-[720px] lg:grid-cols-[1.02fr_0.98fr] lg:gap-x-12 lg:gap-y-8 lg:px-8 lg:py-24">
            <div className="max-w-2xl lg:col-start-1 lg:row-start-1 lg:self-end">
              <div className="inline-flex items-center gap-2 rounded-full border border-red-500/25 bg-red-500/10 px-3 py-1 text-xs font-medium text-red-200 sm:py-1.5">
                <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                {content.hero.badge}
              </div>

              <h1
                className={`mt-3.5 text-balance text-[1.95rem] font-bold text-white sm:mt-7 sm:text-5xl lg:text-6xl ${
                  locale === "ja"
                    ? "leading-[1.2] tracking-[-0.02em] sm:leading-[1.18] lg:leading-[1.15]"
                    : "leading-[1.1] tracking-[-0.04em] sm:leading-[1.06]"
                }`}
              >
                {content.hero.titlePrefix ? <>{content.hero.titlePrefix}{" "}</> : null}
                <span className="bg-gradient-to-r from-red-400 via-red-300 to-rose-400 bg-clip-text text-transparent">
                  {content.hero.titleHighlight}
                </span>
                {content.hero.titleSuffix ?? null}
              </h1>
              <p className="mt-2.5 max-w-xl text-sm leading-6 text-zinc-400 sm:mt-6 sm:text-lg sm:leading-8">
                {content.hero.description}
              </p>
            </div>

            <div className="relative lg:col-start-2 lg:row-start-1 lg:row-span-2 lg:pl-4">
              <div className="hidden sm:block absolute -inset-6 rounded-[2rem] bg-red-500/[0.1] blur-2xl" />
              <div className="relative rounded-[1.75rem] border border-white/10 bg-zinc-950/92 p-3.5 shadow-2xl shadow-black/30 sm:rounded-[2rem] sm:bg-zinc-950/70 sm:p-5 sm:backdrop-blur-xl">
                <FileUploadForm locale={locale} />
              </div>
            </div>

            <div className="min-w-0 max-w-2xl lg:col-start-1 lg:row-start-2 lg:self-start">
              <div className="no-scrollbar -mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-1 sm:mx-0 sm:grid sm:grid-cols-3 sm:overflow-visible sm:px-0 sm:pb-0">
                {content.promises.map((item, index) => {
                  const Icon = promiseIcons[index]
                  return (
                    <div key={item.label} className="w-[74vw] max-w-[260px] shrink-0 snap-start rounded-2xl border border-white/[0.08] bg-white/[0.035] p-3.5 backdrop-blur sm:w-auto sm:max-w-none sm:p-4">
                      <Icon className="h-4 w-4 text-red-300" aria-hidden="true" />
                      <p className="mt-3 text-sm font-semibold text-white sm:mt-4">{item.label}</p>
                      <p className="mt-1 text-xs leading-5 text-zinc-500">{item.detail}</p>
                    </div>
                  )
                })}
              </div>

              <div className="mt-5 flex items-start gap-3 text-xs leading-5 text-zinc-500 sm:mt-8 sm:text-sm sm:leading-6">
                <History className="mt-0.5 h-4 w-4 shrink-0 text-red-300 sm:mt-1" aria-hidden="true" />
                <p>{content.hero.trustLine}</p>
              </div>

              <a
                href="#live-preview"
                data-rybbit-event="landing_hero_preview_jump"
                data-rybbit-prop-locale={locale}
                className="mt-4 inline-flex min-h-9 items-center gap-1.5 text-sm font-medium text-red-200 underline-offset-4 transition-colors hover:text-red-100 hover:underline"
              >
                <span>{HERO_PREVIEW_ANCHOR_COPY[locale] ?? HERO_PREVIEW_ANCHOR_COPY.en}</span>
                <ArrowDown className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              </a>
            </div>
          </div>
        </section>

        <YoutubeInteractivePreview locale={locale} />

        <PromoVideoShowcase locale={locale} />

        <section className="border-b border-white/[0.07] py-12 sm:py-24" aria-labelledby="discover-title">
          <div className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-red-300">{content.discoveries.eyebrow}</p>
              <h2 id="discover-title" className="mt-3 text-2xl font-bold tracking-tight sm:mt-4 sm:text-4xl">{content.discoveries.title}</h2>
              <p className="mt-3 text-sm leading-6 text-zinc-400 sm:mt-4 sm:text-base sm:leading-7">{content.discoveries.description}</p>
            </div>

            <div className="no-scrollbar mt-7 -mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-2 sm:mx-0 sm:mt-10 sm:grid sm:grid-cols-2 sm:gap-4 sm:overflow-visible sm:px-0 sm:pb-0">
              {content.discoveries.items.map((item, index) => {
                const Icon = discoveryIcons[index]
                return (
                  <article key={item.title} className="w-[82vw] max-w-[310px] shrink-0 snap-start rounded-3xl border border-white/[0.08] bg-white/[0.03] p-5 transition-colors hover:bg-white/[0.05] sm:w-auto sm:max-w-none sm:p-7">
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-red-500/[0.12] text-red-300">
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <h3 className="mt-5 text-base font-semibold text-white sm:mt-6 sm:text-lg">{item.title}</h3>
                    <p className="mt-2 max-w-lg text-sm leading-6 text-zinc-400">{item.description}</p>
                  </article>
                )
              })}
            </div>

            <div className="relative mt-4">
              <div className="absolute -inset-6 rounded-[2rem] bg-red-500/[0.06] blur-2xl" />
              <article
                aria-labelledby="youtube-analysis-method-title"
                className="relative overflow-hidden rounded-[2rem] border border-white/10 bg-zinc-950/80 p-6 shadow-2xl shadow-black/40 backdrop-blur-xl sm:p-8"
              >
                <div className="max-w-3xl">
                  <p className="text-xs font-semibold uppercase tracking-[0.2em] text-red-300">{content.method.eyebrow}</p>
                  <h3 id="youtube-analysis-method-title" className="mt-4 text-2xl font-bold tracking-tight text-white sm:text-3xl">
                    {content.method.title}
                  </h3>
                  <p className="mt-4 text-sm leading-7 text-zinc-400 sm:text-base">
                    {methodBeforeJson}<code className="font-mono text-red-200">watch-history.json</code>{methodAfterJson}
                  </p>
                  <div className="mt-5 flex flex-col items-start gap-2 sm:flex-row sm:flex-wrap sm:gap-5">
                    <Link
                      href="/guides/youtube-watch-history-json"
                      hrefLang="en"
                      className="inline-flex items-center text-sm font-medium text-red-200 underline-offset-4 transition-colors hover:text-red-100 hover:underline"
                    >
                      {content.method.jsonGuide}{locale === "en" ? "" : " (EN)"}
                      <ArrowUpRight className="ml-1.5 h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                    <Link
                      href={localizeGuidePath(locale, "how-to-see-most-watched-youtube-channels")}
                      className="inline-flex items-center text-sm font-medium text-red-200 underline-offset-4 transition-colors hover:text-red-100 hover:underline"
                    >
                      {content.method.channelGuide}
                      <ArrowUpRight className="ml-1.5 h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                    <Link
                      href="/guides/how-to-see-most-watched-youtube-videos"
                      hrefLang="en"
                      className="inline-flex items-center text-sm font-medium text-red-200 underline-offset-4 transition-colors hover:text-red-100 hover:underline"
                    >
                      {content.footer.topVideos}{locale === "en" ? "" : " (EN)"}
                      <ArrowUpRight className="ml-1.5 h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                    <Link
                      href={localizeGuidePath(locale, "youtube-recap-not-showing")}
                      className="inline-flex items-center text-sm font-medium text-red-200 underline-offset-4 transition-colors hover:text-red-100 hover:underline"
                    >
                      {content.footer.recapFix}
                      <ArrowUpRight className="ml-1.5 h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                  </div>
                </div>

                <dl className="no-scrollbar mt-6 -mx-2 flex snap-x snap-mandatory gap-3 overflow-x-auto px-2 pb-1 md:mx-0 md:mt-8 md:grid md:grid-cols-3 md:overflow-visible md:px-0 md:pb-0">
                  {content.method.details.map((item) => (
                    <div key={item.title} className="w-[76vw] max-w-[280px] shrink-0 snap-start rounded-2xl bg-white/[0.04] p-4 ring-1 ring-inset ring-white/[0.06] md:w-auto md:max-w-none md:p-5">
                      <dt className="font-semibold text-white">{item.title}</dt>
                      <dd className="mt-2 text-sm leading-6 text-zinc-400">{item.description}</dd>
                    </div>
                  ))}
                </dl>

                <div className="mt-4 rounded-2xl border border-amber-300/15 bg-amber-300/[0.06] p-5">
                  <p className="text-sm font-semibold text-amber-100">{content.method.limitationTitle}</p>
                  <p className="mt-2 text-sm leading-6 text-zinc-400">{content.method.limitationDescription}</p>
                </div>
              </article>
            </div>
          </div>
        </section>

        <section id="how-to-export" className="border-b border-white/[0.07] py-12 sm:py-24">
          <div className="mx-auto grid w-full max-w-7xl gap-8 px-4 sm:gap-12 sm:px-6 lg:grid-cols-[0.8fr_1.2fr] lg:px-8">
            <div className="min-w-0">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-red-300">{content.export.eyebrow}</p>
              <h2 className="mt-3 text-2xl font-bold tracking-tight sm:mt-4 sm:text-4xl">{content.export.title}</h2>
              <p className="mt-3 max-w-xl text-sm leading-6 text-zinc-400 sm:mt-5 sm:text-base sm:leading-7">{content.export.description}</p>
              <LandingTakeoutAction locale={locale} openTakeoutLabel={content.export.action} />
              <Link
                href="/guides/youtube-watch-history-json"
                hrefLang="en"
                className="mt-4 block text-sm text-zinc-400 underline-offset-4 transition-colors hover:text-white hover:underline sm:mt-5"
              >
                {content.export.guideAction}{locale === "en" ? "" : " (EN)"}
              </Link>
            </div>

            <ol className="no-scrollbar -mx-4 flex min-w-0 snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-2 sm:mx-0 sm:grid sm:grid-cols-2 sm:overflow-visible sm:px-0 sm:pb-0">
              {content.export.steps.map((step, index) => (
                <li key={step.title} className="w-[80vw] max-w-[300px] shrink-0 snap-start rounded-2xl border border-white/10 bg-white/[0.03] p-5 sm:w-auto sm:max-w-none">
                  <span className="font-mono text-xs font-semibold text-red-300">0{index + 1}</span>
                  <h3 className="mt-3 font-semibold text-white sm:mt-4">{step.title}</h3>
                  <p className="mt-2 text-sm leading-6 text-zinc-400">{step.description}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section className="border-b border-white/[0.07] py-12 sm:py-24" aria-labelledby="privacy-title">
          <div className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="grid overflow-hidden rounded-3xl border border-red-500/20 bg-gradient-to-br from-red-500/[0.12] via-white/[0.025] to-transparent lg:grid-cols-[1fr_0.9fr]">
              <div className="p-7 sm:p-10">
                <ShieldCheck className="h-7 w-7 text-red-300" aria-hidden="true" />
                <h2 id="privacy-title" className="mt-6 text-2xl font-bold tracking-tight sm:text-3xl">{content.privacy.title}</h2>
                <p className="mt-4 max-w-xl text-sm leading-7 text-zinc-300">{content.privacy.description}</p>
              </div>
              <div className="grid gap-px border-t border-white/10 bg-white/10 sm:grid-cols-3 lg:grid-cols-1 lg:border-l lg:border-t-0">
                {content.privacy.facts.map((fact, index) => (
                  <div key={fact.title} className="bg-zinc-950/90 p-5 sm:p-6">
                    <p className="text-sm font-semibold text-white">{fact.title}</p>
                    <p className="mt-1 text-xs text-zinc-500">{fact.detail}</p>
                    {index === content.privacy.facts.length - 1 && (
                      <a
                        href={PLAYBACK_STATS_GITHUB_URL}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-2 inline-flex max-w-full items-center gap-1 text-xs font-medium text-red-200 underline-offset-4 transition-colors hover:text-red-100 hover:underline"
                      >
                        <span className="min-w-0 [overflow-wrap:anywhere]">github.com/ronething/playbackstats (MIT)</span>
                        <ArrowUpRight className="h-3 w-3 shrink-0" aria-hidden="true" />
                      </a>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        <FreeVsPlusSection locale={locale} platform="youtube" />

        <section className="py-12 sm:py-24" aria-labelledby="youtube-faq-title">
          <div className="mx-auto w-full max-w-5xl px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-red-300">{content.faq.eyebrow}</p>
              <h2 id="youtube-faq-title" className="mt-3 text-2xl font-bold tracking-tight sm:mt-4 sm:text-4xl">{content.faq.title}</h2>
            </div>
            <FaqAccordion
              items={content.faq.items}
              columns={2}
              accentHoverClass="group-open:text-red-200"
            />

            <div className="mt-14 flex flex-col items-start justify-between gap-4 rounded-3xl border border-[#1DB954]/20 bg-[#1DB954]/[0.05] p-6 sm:flex-row sm:items-center sm:p-7">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#4ade80]">Spotify · YT Music · TikTok · Apple Music</p>
                <p className="mt-1.5 text-base font-semibold text-white">
                  {content.footer.spotifyGuide}
                </p>
              </div>
              <div className="flex flex-wrap gap-2.5">
                <Button asChild className="bg-[#1DB954] font-semibold text-zinc-950 hover:bg-[#1ed760]">
                  <Link href={localizeSpotifyPath(locale)}>
                    Spotify Analyzer
                    <ArrowUpRight className="ml-1.5 h-4 w-4" aria-hidden="true" />
                  </Link>
                </Button>
                <Button asChild variant="outline" className="border-white/15 bg-white/[0.04] text-white hover:bg-white/10 hover:text-white">
                  <Link href={localizeAppleMusicPath(locale)}>
                    Apple Music
                  </Link>
                </Button>
                <Button asChild variant="outline" className="border-white/15 bg-white/[0.04] text-white hover:bg-white/10 hover:text-white">
                  <Link href={localizeTikTokPath(locale)}>
                    TikTok
                  </Link>
                </Button>
                <Button asChild variant="outline" className="border-white/15 bg-white/[0.04] text-white hover:bg-white/10 hover:text-white">
                  <Link href={localizeYoutubeMusicPath(locale)}>
                    YouTube Music
                  </Link>
                </Button>
                <Button asChild variant="outline" className="border-white/15 bg-white/[0.04] text-white hover:bg-white/10 hover:text-white">
                  <Link href={localizeSpotifyGuidePath(locale, "spotify-extended-streaming-history")}>
                    {content.footer.spotifyGuide}
                  </Link>
                </Button>
              </div>
            </div>
          </div>
        </section>
      </main>

      <PlaybackFooter locale={locale} />
    </div>
  )
}

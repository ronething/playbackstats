import Link from "next/link"
import {
  ArrowUpRight,
  BarChart3,
  Clock3,
  HeartPulse,
  ShieldCheck,
  Sparkles,
} from "lucide-react"

import FreeVsPlusSection from "@/components/free-vs-plus-section"
import JsonLd from "@/components/json-ld"
import FaqAccordion from "@/components/mobile/faq-accordion"
import PlaybackFooter from "@/components/playback-footer"
import SpotifyAnalyzer from "@/components/spotify/spotify-analyzer"
import SpotifyPrivacyLink from "@/components/spotify/spotify-privacy-link"
import { Button } from "@/components/ui/button"
import { localizeAppleMusicPath } from "@/lib/apple-music-i18n"
import { localizeHome, type Locale } from "@/lib/i18n"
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
import { getSpotifyContent, localizeSpotifyPath } from "@/lib/spotify-i18n"
import { localizeTikTokPath } from "@/lib/tiktok-i18n"
import { localizeYoutubeMusicPath } from "@/lib/youtube-music-i18n"

const discoveryIcons = [Clock3, BarChart3, Sparkles, HeartPulse] as const

interface SpotifyLandingViewProps {
  locale?: Locale
}

export default function SpotifyLandingView({ locale = "en" }: SpotifyLandingViewProps) {
  const content = getSpotifyContent(locale)
  const pageUrl = `${PLAYBACK_STATS_SITE_URL}${localizeSpotifyPath(locale)}`
  const homePath = localizeHome(locale)
  const homeUrl = `${PLAYBACK_STATS_SITE_URL}${homePath}`
  const topChannelsGuidePath = localizeGuidePath(locale, "how-to-see-most-watched-youtube-channels")

  const structuredData = [
    buildWebApplicationSchema({
      name: content.meta.appName,
      url: pageUrl,
      inLanguage: locale,
      description: content.meta.description,
      featureList: [
        "100% browser-local Spotify Extended Streaming History ZIP, JSON, and folder parsing with no Spotify login or file upload",
        "Exact lifetime and yearly listening hours from ms_played plus 30-second qualified play counts",
        "Top Artists by listening hours, Top Tracks by 30s+ plays, and Top Albums",
        "Custom Spotify Wrapped for any past year (2016-2026) and all-time with rising and cooling artist trends",
        "Earliest recorded stream date, 7x24 listening heatmap, skip rate, natural completion, shuffle, offline, and device breakdown",
      ],
    }),
    buildOrganizationSchema(),
    buildWebSiteSchema(locale),
    buildBreadcrumbSchema([
      { name: "Playback Stats", url: homeUrl },
      { name: content.meta.appName, url: pageUrl },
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
  ]

  return (
    <div className="dark min-h-screen bg-zinc-950 text-white">
      <link
        rel="preload"
        as="image"
        href="/share-art/mobile/sp-evening-vinyl.webp"
        type="image/webp"
        media="(max-width: 639px)"
        fetchPriority="high"
      />
      <JsonLd data={structuredData} />
      <SpotifyAnalyzer
        locale={locale}
        landingSections={(
          <>
        <section className="border-b border-white/[0.07] py-12 sm:py-24" aria-labelledby="discover-title">
          <div className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#4ade80]">
                {content.discoveries.eyebrow}
              </p>
              <h2 id="discover-title" className="mt-3 text-2xl font-bold tracking-tight sm:mt-4 sm:text-4xl">
                {content.discoveries.title}
              </h2>
              <p className="mt-3 text-sm leading-6 text-zinc-400 sm:mt-4 sm:text-base sm:leading-7">
                {content.discoveries.description}
              </p>
            </div>

            <div className="no-scrollbar mt-7 -mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-2 sm:mx-0 sm:mt-10 sm:grid sm:grid-cols-2 sm:gap-4 sm:overflow-visible sm:px-0 sm:pb-0">
              {content.discoveries.items.map((item, index) => {
                const Icon = discoveryIcons[index]
                return (
                  <article key={item.title} className="w-[82vw] max-w-[310px] shrink-0 snap-start rounded-3xl border border-white/[0.08] bg-white/[0.03] p-5 transition-colors hover:bg-white/[0.05] sm:w-auto sm:max-w-none sm:p-7">
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#1DB954]/[0.12] text-[#4ade80]">
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <h3 className="mt-5 text-base font-semibold text-white sm:mt-6 sm:text-lg">{item.title}</h3>
                    <p className="mt-2 max-w-lg text-sm leading-6 text-zinc-400">{item.description}</p>
                  </article>
                )
              })}
            </div>

            <div className="relative mt-4">
              <div className="pointer-events-none absolute -inset-6 rounded-[2rem] bg-[#1DB954]/[0.06] blur-2xl" />
              <article
                aria-labelledby="spotify-analysis-method-title"
                className="relative overflow-hidden rounded-[2rem] border border-white/10 bg-zinc-950/80 p-6 shadow-2xl shadow-black/40 backdrop-blur-xl sm:p-8"
              >
                <div className="max-w-3xl">
                  <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#4ade80]">
                    {content.method.eyebrow}
                  </p>
                  <h3 id="spotify-analysis-method-title" className="mt-4 text-2xl font-bold tracking-tight sm:text-3xl">
                    {content.method.title}
                  </h3>
                  <p className="mt-4 text-sm leading-7 text-zinc-400 sm:text-base">
                    {content.method.description}
                  </p>
                </div>

                <dl className="no-scrollbar mt-6 -mx-2 flex snap-x snap-mandatory gap-3 overflow-x-auto px-2 pb-1 md:mx-0 md:mt-8 md:grid md:grid-cols-3 md:overflow-visible md:px-0 md:pb-0">
                  {content.method.details.map((item) => (
                    <div key={item.title} className="w-[76vw] max-w-[280px] shrink-0 snap-start rounded-2xl bg-white/[0.04] p-4 ring-1 ring-inset ring-white/[0.06] md:w-auto md:max-w-none md:p-5">
                      <dt className="font-semibold text-white">{item.title}</dt>
                      <dd className="mt-2 text-sm leading-6 text-zinc-400">{item.description}</dd>
                    </div>
                  ))}
                </dl>

                <p className="mt-4 rounded-2xl border border-[#1DB954]/15 bg-[#1DB954]/[0.06] p-5 text-sm leading-6 text-zinc-400">
                  {content.method.podcastNote}
                </p>
              </article>
            </div>
          </div>
        </section>

        <section id="how-to-export" className="border-b border-white/[0.07] py-12 sm:py-24">
          <div className="mx-auto grid w-full max-w-7xl gap-8 px-4 sm:gap-12 sm:px-6 lg:grid-cols-[0.8fr_1.2fr] lg:px-8">
            <div className="min-w-0">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#4ade80]">
                {content.exportSection.eyebrow}
              </p>
              <h2 className="mt-3 text-2xl font-bold tracking-tight sm:mt-4 sm:text-4xl">
                {content.exportSection.title}
              </h2>
              <p className="mt-3 text-sm leading-6 text-zinc-400 sm:mt-5 sm:text-base sm:leading-7">
                {content.exportSection.description}
              </p>
              <div className="mt-6 flex flex-col gap-3 sm:mt-7 sm:flex-row lg:flex-col lg:items-start">
                <SpotifyPrivacyLink surface="export_steps" locale={locale} label={content.exportSection.openPrivacyLabel} />
                <Link
                  href={localizeSpotifyGuidePath(locale, "spotify-extended-streaming-history")}
                  className="inline-flex items-center text-sm font-medium text-[#4ade80] underline-offset-4 hover:text-emerald-300 hover:underline"
                >
                  {content.exportSection.extendedGuideLabel}
                  <ArrowUpRight className="ml-1.5 h-3.5 w-3.5" aria-hidden="true" />
                </Link>
                <Link
                  href={localizeSpotifyGuidePath(locale, "how-to-see-old-spotify-wrapped")}
                  className="inline-flex items-center text-sm font-medium text-zinc-300 underline-offset-4 hover:text-white hover:underline"
                >
                  {content.exportSection.oldWrappedGuideLabel}
                  <ArrowUpRight className="ml-1.5 h-3.5 w-3.5" aria-hidden="true" />
                </Link>
                <Link
                  href="/guides/how-to-see-spotify-hours-listened"
                  hrefLang="en"
                  className="inline-flex items-center text-sm font-medium text-zinc-300 underline-offset-4 hover:text-white hover:underline"
                >
                  {content.exportSection.hoursGuideLabel}{locale === "en" ? "" : " (EN)"}
                  <ArrowUpRight className="ml-1.5 h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>
            </div>

            <ol className="no-scrollbar -mx-4 flex min-w-0 snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-2 sm:mx-0 sm:grid sm:grid-cols-2 sm:overflow-visible sm:px-0 sm:pb-0">
              {content.exportSection.steps.map((step, index) => (
                <li key={step.title} className="w-[80vw] max-w-[300px] shrink-0 snap-start rounded-2xl border border-white/10 bg-white/[0.03] p-5 sm:w-auto sm:max-w-none">
                  <span className="font-mono text-xs font-semibold text-[#4ade80]">0{index + 1}</span>
                  <h3 className="mt-3 font-semibold text-white sm:mt-4">{step.title}</h3>
                  <p className="mt-2 text-sm leading-6 text-zinc-400">{step.description}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section className="border-b border-white/[0.07] py-12 sm:py-24" aria-labelledby="privacy-title">
          <div className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="grid overflow-hidden rounded-3xl border border-[#1DB954]/20 bg-gradient-to-br from-[#1DB954]/[0.12] via-white/[0.03] to-transparent lg:grid-cols-[1fr_0.9fr]">
              <div className="p-7 sm:p-10">
                <ShieldCheck className="h-7 w-7 text-[#4ade80]" aria-hidden="true" />
                <h2 id="privacy-title" className="mt-6 text-2xl font-bold tracking-tight sm:text-3xl">
                  {content.privacy.title}
                </h2>
                <p className="mt-4 max-w-xl text-sm leading-7 text-zinc-300">
                  {content.privacy.description}
                </p>
              </div>
              <div className="grid gap-px border-t border-white/10 bg-white/10 sm:grid-cols-3 lg:grid-cols-1 lg:border-l lg:border-t-0">
                {content.privacy.facts.map(([title, detail], index) => (
                  <div key={title} className="bg-zinc-950/85 p-5 sm:p-6">
                    <p className="text-sm font-semibold text-white">{title}</p>
                    <p className="mt-1 text-xs text-zinc-500">{detail}</p>
                    {index === content.privacy.facts.length - 1 && (
                      <a
                        href={PLAYBACK_STATS_GITHUB_URL}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-2 inline-flex max-w-full items-center gap-1 text-xs font-medium text-[#4ade80] underline-offset-4 transition-colors hover:text-emerald-300 hover:underline"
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

        <FreeVsPlusSection locale={locale} platform="spotify" />

        <section className="py-12 sm:py-24" aria-labelledby="spotify-faq-title">
          <div className="mx-auto w-full max-w-5xl px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#4ade80]">
                {content.faq.eyebrow}
              </p>
              <h2 id="spotify-faq-title" className="mt-3 text-2xl font-bold tracking-tight sm:mt-4 sm:text-4xl">
                {content.faq.title}
              </h2>
            </div>
            <FaqAccordion
              items={content.faq.items}
              columns={2}
              accentHoverClass="group-open:text-[#4ade80]"
            />

            <div className="mt-14 flex flex-col items-start justify-between gap-4 rounded-3xl border border-red-500/20 bg-red-500/[0.06] p-6 sm:flex-row sm:items-center sm:p-7">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-red-300">
                  {content.youtubeBanner.eyebrow}
                </p>
                <p className="mt-1.5 text-base font-semibold text-white">
                  {content.youtubeBanner.title}
                </p>
              </div>
              <div className="flex flex-wrap gap-2.5">
                <Button asChild className="bg-red-500 font-semibold text-white hover:bg-red-400">
                  <Link href={homePath}>
                    {content.youtubeBanner.primaryCta}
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
                  <Link href={topChannelsGuidePath}>
                    {content.youtubeBanner.secondaryCta}
                  </Link>
                </Button>
              </div>
            </div>
          </div>
        </section>
            </>
          )}
        />

      <PlaybackFooter locale={locale} />
    </div>
  )
}

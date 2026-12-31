import Link from "next/link"
import { ArrowUpRight, Clock3, Disc3, HeartPulse, Sparkles } from "lucide-react"

import FreeVsPlusSection from "@/components/free-vs-plus-section"
import JsonLd from "@/components/json-ld"
import FaqAccordion from "@/components/mobile/faq-accordion"
import PlaybackFooter from "@/components/playback-footer"
import TrackedOutboundLink from "@/components/tracked-outbound-link"
import YoutubeMusicAnalyzer from "@/components/youtube-music/youtube-music-analyzer"
import { localizeHome, type Locale } from "@/lib/i18n"
import {
  PLAYBACK_STATS_SITE_URL,
  buildBreadcrumbSchema,
  buildOrganizationSchema,
  buildWebApplicationSchema,
  buildWebSiteSchema,
} from "@/lib/json-ld"
import { localizeGuidePath } from "@/lib/localized-guides"
import { getYoutubeMusicContent, localizeYoutubeMusicPath } from "@/lib/youtube-music-i18n"

const discoveryIcons = [Disc3, Sparkles, Clock3, HeartPulse] as const
const TAKEOUT_YOUTUBE_URL = "https://takeout.google.com/settings/takeout/custom/youtube"

interface YoutubeMusicLandingViewProps {
  locale?: Locale
}

export default function YoutubeMusicLandingView({ locale = "en" }: YoutubeMusicLandingViewProps) {
  const content = getYoutubeMusicContent(locale)
  const pageUrl = `${PLAYBACK_STATS_SITE_URL}${localizeYoutubeMusicPath(locale)}`
  const homePath = localizeHome(locale)
  const homeUrl = `${PLAYBACK_STATS_SITE_URL}${homePath}`
  const recapGuidePath = localizeGuidePath(locale, "youtube-recap-not-showing")

  const structuredData = [
    buildWebApplicationSchema({
      name: content.meta.appName,
      url: pageUrl,
      inLanguage: locale,
      description: content.meta.description,
      featureList: [
        "100% browser-local Google Takeout ZIP, watch-history.json, and watch-history.html parsing with no Google login or server upload",
        "Automatic isolation of YouTube Music plays (music.youtube.com and YouTube Music header) from regular YouTube watch history",
        "Automatic normalization of '- Topic' artist channel suffixes for clean Top Artists rankings",
        "Custom YouTube Music Recap for 2026, prior years, latest 12 months, and all-time with repeat tracks, listening clock, and 7x24 heatmap",
        "Interactive Story Recap playback, free DNA Poster card PNG export, and optional Recap Plus AI Roast & 9:16 video export",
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
        href="/share-art/mobile/yt-night-owl.webp"
        type="image/webp"
        media="(max-width: 639px)"
        fetchPriority="high"
      />
      <JsonLd data={structuredData} />
      <YoutubeMusicAnalyzer
        locale={locale}
        landingSections={(
          <>
            <section className="border-b border-white/[0.07] py-12 sm:py-24" aria-labelledby="ytm-discover-title">
              <div className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
                <div className="max-w-2xl">
                  <p className="text-xs font-semibold uppercase tracking-[0.2em] text-rose-300">
                    {content.discoveries.eyebrow}
                  </p>
                  <h2 id="ytm-discover-title" className="mt-3 text-2xl font-bold tracking-tight sm:mt-4 sm:text-4xl">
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
                      <article
                        key={item.title}
                        className="w-[82vw] max-w-[310px] shrink-0 snap-start rounded-3xl border border-white/[0.08] bg-white/[0.03] p-5 transition-colors hover:bg-white/[0.05] sm:w-auto sm:max-w-none sm:p-7"
                      >
                        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-rose-500/15 text-rose-300">
                          <Icon className="h-5 w-5" aria-hidden="true" />
                        </span>
                        <h3 className="mt-5 text-base font-semibold text-white sm:mt-6 sm:text-lg">{item.title}</h3>
                        <p className="mt-2 max-w-lg text-sm leading-6 text-zinc-400">{item.description}</p>
                      </article>
                    )
                  })}
                </div>

                <div className="relative mt-6">
                  <div className="pointer-events-none absolute -inset-6 rounded-[2rem] bg-rose-500/[0.06] blur-2xl" />
                  <article
                    aria-labelledby="ytm-method-title"
                    className="relative overflow-hidden rounded-[2rem] border border-white/10 bg-zinc-950/80 p-6 shadow-2xl shadow-black/40 backdrop-blur-xl sm:p-8"
                  >
                    <div className="max-w-3xl">
                      <p className="text-xs font-semibold uppercase tracking-[0.2em] text-rose-300">
                        {content.method.eyebrow}
                      </p>
                      <h3 id="ytm-method-title" className="mt-4 text-2xl font-bold tracking-tight sm:text-3xl">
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

                    <p className="mt-4 rounded-2xl border border-rose-500/20 bg-rose-500/[0.06] p-5 text-sm leading-6 text-zinc-300">
                      {content.method.honestyNote}
                    </p>
                  </article>
                </div>
              </div>
            </section>

            <section id="how-to-export" className="border-b border-white/[0.07] py-12 sm:py-24">
              <div className="mx-auto grid w-full max-w-7xl gap-8 px-4 sm:gap-12 sm:px-6 lg:grid-cols-[0.82fr_1.18fr] lg:px-8">
                <div className="min-w-0">
                  <p className="text-xs font-semibold uppercase tracking-[0.2em] text-rose-300">
                    {content.exportSection.eyebrow}
                  </p>
                  <h2 className="mt-3 text-2xl font-bold tracking-tight sm:mt-4 sm:text-4xl">
                    {content.exportSection.title}
                  </h2>
                  <p className="mt-3 text-sm leading-6 text-zinc-400 sm:mt-5 sm:text-base sm:leading-7">
                    {content.exportSection.description}
                  </p>
                  <div className="mt-6 flex flex-col gap-3 sm:mt-7 sm:flex-row lg:flex-col lg:items-start">
                    <TrackedOutboundLink
                      href={TAKEOUT_YOUTUBE_URL}
                      target="_blank"
                      rel="noopener noreferrer"
                      eventName="takeout_outbound_click"
                      eventProps={{ platform: "youtube-music", surface: "ytm_landing_export", locale }}
                      className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-rose-500 px-5 text-sm font-semibold text-white transition-colors hover:bg-rose-400"
                    >
                      <span>{content.exportSection.openTakeoutLabel}</span>
                      <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                    </TrackedOutboundLink>
                    <Link
                      href={recapGuidePath}
                      className="inline-flex h-11 items-center justify-center gap-1.5 rounded-xl border border-white/12 bg-white/[0.03] px-4 text-sm font-medium text-zinc-200 transition-colors hover:bg-white/[0.08] hover:text-white"
                    >
                      <span>{content.exportSection.guideLinkLabel}</span>
                      <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                    </Link>
                  </div>
                </div>

                <ol className="no-scrollbar -mx-4 flex min-w-0 snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-2 sm:mx-0 sm:block sm:space-y-4 sm:overflow-visible sm:px-0 sm:pb-0">
                  {content.exportSection.steps.map((item) => (
                    <li
                      key={item.step}
                      className="flex w-[82vw] max-w-[310px] shrink-0 snap-start flex-col gap-3 rounded-3xl border border-white/[0.08] bg-white/[0.03] p-5 sm:w-auto sm:max-w-none sm:flex-row sm:gap-4 sm:p-6"
                    >
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-rose-500/30 bg-rose-500/12 font-mono text-sm font-semibold text-rose-200">
                        {item.step}
                      </span>
                      <div>
                        <h3 className="text-base font-semibold text-white">{item.title}</h3>
                        <p className="mt-2 text-sm leading-6 text-zinc-400">{item.detail}</p>
                      </div>
                    </li>
                  ))}
                </ol>
              </div>
            </section>

            <FreeVsPlusSection locale={locale} platform="youtube-music" />

            <section id="faq" className="border-b border-white/[0.07] py-12 sm:py-24" aria-labelledby="ytm-faq-title">
              <div className="mx-auto w-full max-w-4xl px-4 sm:px-6 lg:px-8">
                <p className="text-xs font-semibold uppercase tracking-[0.2em] text-rose-300">
                  {content.faq.eyebrow}
                </p>
                <h2 id="ytm-faq-title" className="mt-3 text-2xl font-bold tracking-tight sm:mt-4 sm:text-4xl">
                  {content.faq.title}
                </h2>
                <FaqAccordion
                  items={content.faq.items}
                  columns={1}
                  accentHoverClass="group-open:text-rose-200"
                />
              </div>
            </section>
          </>
        )}
      />
      <PlaybackFooter locale={locale} />
    </div>
  )
}

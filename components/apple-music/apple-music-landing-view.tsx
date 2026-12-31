import Link from "next/link"
import { ArrowUpRight, AudioLines, Disc3, Headphones, ReceiptText } from "lucide-react"

import AppleMusicAnalyzer from "@/components/apple-music/apple-music-analyzer"
import FreeVsPlusSection from "@/components/free-vs-plus-section"
import JsonLd from "@/components/json-ld"
import FaqAccordion from "@/components/mobile/faq-accordion"
import PlaybackFooter from "@/components/playback-footer"
import TrackedOutboundLink from "@/components/tracked-outbound-link"
import { getAppleMusicContent, localizeAppleMusicPath } from "@/lib/apple-music-i18n"
import { localizeHome, type Locale } from "@/lib/i18n"
import {
  PLAYBACK_STATS_SITE_URL,
  buildBreadcrumbSchema,
  buildOrganizationSchema,
  buildWebApplicationSchema,
  buildWebSiteSchema,
} from "@/lib/json-ld"
import { localizeAppleMusicGuidePath } from "@/lib/localized-apple-music-guides"

const discoveryIcons = [Disc3, Headphones, AudioLines, ReceiptText] as const
const APPLE_PRIVACY_URL = "https://privacy.apple.com/"

interface AppleMusicLandingViewProps {
  locale?: Locale
}

export default function AppleMusicLandingView({ locale = "en" }: AppleMusicLandingViewProps) {
  const content = getAppleMusicContent(locale)
  const pageUrl = `${PLAYBACK_STATS_SITE_URL}${localizeAppleMusicPath(locale)}`
  const homeUrl = `${PLAYBACK_STATS_SITE_URL}${localizeHome(locale)}`
  const guidePath = localizeAppleMusicGuidePath(locale)

  const structuredData = [
    buildWebApplicationSchema({
      name: content.meta.appName,
      url: pageUrl,
      inLanguage: locale,
      description: content.meta.description,
      featureList: [
        "100% browser-local 3-level nested Apple Media Services ZIP unpacking and streaming RFC-4180 CSV parser",
        "7-tier local catalog join across Play Activity.csv, Play History Daily Tracks.csv, Track Play History.csv, and Library Tracks.json.zip",
        "Exact lifetime listening hours, 30-second qualified plays, 600px Apple Music album cover gallery, and per-year hardware-stacked chronicle",
        "Apple-exclusive telemetry: Natural Completion vs Forward Skips, HomePod & Siri voice ratio, Dolby Atmos Spatial Audio, LYRIC_DISPLAY obsessions, and Forgotten Gems",
        "Optional Apple Music Subscription ROI (cost per hour, price milestones, and direct-to-artist payout split) strictly filtering Product Type = AppleMusic",
        "Strict privacy allowlist that ignores Game Center Part 2, Click Activity, IP addresses, GPS coordinates, device IDs, and billing details",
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
      <AppleMusicAnalyzer
        locale={locale}
        landingSections={(
          <>
            <section
              className="border-b border-white/[0.07] py-12 sm:py-24"
              aria-labelledby="am-discover-title"
            >
              <div className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
                <div className="max-w-2xl">
                  <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#FB5C74]">
                    {content.discoveries.eyebrow}
                  </p>
                  <h2 id="am-discover-title" className="mt-3 text-2xl font-bold tracking-tight sm:mt-4 sm:text-4xl">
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
                        className="w-[82vw] max-w-[310px] shrink-0 snap-start rounded-3xl border border-white/[0.08] bg-white/[0.03] p-5 transition-colors hover:border-[#FA233B]/30 hover:bg-white/[0.05] sm:w-auto sm:max-w-none sm:p-7"
                      >
                        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#FA233B]/[0.14] text-[#FB5C74]">
                          <Icon className="h-5 w-5" aria-hidden="true" />
                        </span>
                        <h3 className="mt-5 text-base font-semibold text-white sm:mt-6 sm:text-lg">{item.title}</h3>
                        <p className="mt-2 max-w-lg text-sm leading-6 text-zinc-400">{item.description}</p>
                      </article>
                    )
                  })}
                </div>
              </div>
            </section>

            <section id="how-to-export" className="border-b border-white/[0.07] py-12 sm:py-24">
              <div className="mx-auto grid w-full max-w-7xl gap-8 px-4 sm:gap-12 sm:px-6 lg:grid-cols-[0.82fr_1.18fr] lg:px-8">
                <div className="min-w-0">
                  <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#FB5C74]">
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
                      href={APPLE_PRIVACY_URL}
                      target="_blank"
                      rel="noopener noreferrer"
                      eventName="apple_privacy_outbound_click"
                      eventProps={{ surface: "landing_export", locale }}
                      className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-[#FA233B] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#e11d37]"
                    >
                      <span>{content.exportSection.openPrivacyLabel}</span>
                      <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                    </TrackedOutboundLink>
                    <Link
                      href={guidePath}
                      className="inline-flex h-11 items-center justify-center gap-1.5 rounded-xl border border-white/12 bg-white/[0.03] px-4 text-sm font-medium text-zinc-200 transition-colors hover:bg-white/[0.08] hover:text-white"
                    >
                      <span>{content.exportSection.readGuideLabel}</span>
                      <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                    </Link>
                  </div>
                </div>

                <ol className="no-scrollbar -mx-4 flex min-w-0 snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-2 sm:mx-0 sm:block sm:space-y-4 sm:overflow-visible sm:px-0 sm:pb-0">
                  {content.exportSection.steps.map((item, idx) => (
                    <li
                      key={item.title}
                      className="flex w-[82vw] max-w-[310px] shrink-0 snap-start flex-col gap-3 rounded-3xl border border-white/[0.08] bg-white/[0.03] p-5 sm:w-auto sm:max-w-none sm:flex-row sm:gap-4 sm:p-6"
                    >
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#FA233B]/35 bg-[#FA233B]/[0.14] font-mono text-sm font-semibold text-[#FDA4AF]">
                        0{idx + 1}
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

            <FreeVsPlusSection locale={locale} platform="apple-music" />

            <section id="faq" className="border-b border-white/[0.07] py-12 sm:py-24" aria-labelledby="am-faq-title">
              <div className="mx-auto w-full max-w-4xl px-4 sm:px-6 lg:px-8">
                <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#FB5C74]">FAQ</p>
                <h2 id="am-faq-title" className="mt-3 text-2xl font-bold tracking-tight sm:mt-4 sm:text-4xl">
                  {content.faq.title}
                </h2>
                <FaqAccordion
                  items={content.faq.items}
                  columns={1}
                  accentHoverClass="group-open:text-[#FDA4AF]"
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

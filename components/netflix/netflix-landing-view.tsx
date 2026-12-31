import Link from "next/link"
import { ArrowUpRight, Clock3, Flame, ReceiptText, Scissors } from "lucide-react"

import FreeVsPlusSection from "@/components/free-vs-plus-section"
import JsonLd from "@/components/json-ld"
import FaqAccordion from "@/components/mobile/faq-accordion"
import NetflixAnalyzer from "@/components/netflix/netflix-analyzer"
import PlaybackFooter from "@/components/playback-footer"
import TrackedOutboundLink from "@/components/tracked-outbound-link"
import { localizeHome, type Locale } from "@/lib/i18n"
import {
  PLAYBACK_STATS_SITE_URL,
  buildBreadcrumbSchema,
  buildOrganizationSchema,
  buildWebApplicationSchema,
  buildWebSiteSchema,
} from "@/lib/json-ld"
import { localizeNetflixGuidePath } from "@/lib/localized-netflix-guides"
import { getNetflixContent, localizeNetflixPath } from "@/lib/netflix-i18n"

const discoveryIcons = [Scissors, Flame, Clock3, ReceiptText] as const
const NETFLIX_QUICK_HISTORY_URL = "https://www.netflix.com/viewingactivity"
const NETFLIX_PRIVACY_ZIP_URL = "https://www.netflix.com/account/getmyinfo"

interface NetflixLandingViewProps {
  locale?: Locale
}

export default function NetflixLandingView({ locale = "en" }: NetflixLandingViewProps) {
  const content = getNetflixContent(locale)
  const pageUrl = `${PLAYBACK_STATS_SITE_URL}${localizeNetflixPath(locale)}`
  const homeUrl = `${PLAYBACK_STATS_SITE_URL}${localizeHome(locale)}`
  const guidePath = localizeNetflixGuidePath(locale)

  const structuredData = [
    buildWebApplicationSchema({
      name: content.meta.appName,
      url: pageUrl,
      inLanguage: locale,
      description: content.meta.description,
      featureList: [
        "100% browser-local dual-track Netflix parser supporting instant 2-column NetflixViewingHistory.csv and full GDPR netflix-report.zip (ViewingActivity.csv)",
        "Exact HH:MM:SS watch hours with autoplay HOOK, TRAILER, TEASER, and RECAP rows automatically stripped",
        "Abandoned / DNF Show Radar detecting <15 min film bails and 1–2 episode dropped series",
        "True local 7x24 viewing clock (UTC Start Time converted), Smart TV vs Apple TV vs Phone device breakdown, and multi-profile household switcher",
        "Optional Subscription Cost-Per-Hour from PAYMENT_AND_BILLING/BillingHistory.csv invoice totals and MyList.csv unwatched backlog",
        "Strict privacy allowlist ignoring Clickstream, IP addresses, account emails, and payment card numbers",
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
        href="/share-art/mobile/yt-cinema-prism.webp"
        type="image/webp"
        media="(max-width: 639px)"
        fetchPriority="high"
      />
      <JsonLd data={structuredData} />
      <NetflixAnalyzer
        locale={locale}
        landingSections={(
          <>
            <section
              className="border-b border-white/[0.07] py-12 sm:py-24"
              aria-labelledby="nf-discover-title"
            >
              <div className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
                <div className="max-w-2xl">
                  <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#F87171]">
                    {content.discoveries.eyebrow}
                  </p>
                  <h2 id="nf-discover-title" className="mt-3 text-2xl font-bold tracking-tight sm:mt-4 sm:text-4xl">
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
                        className="w-[82vw] max-w-[310px] shrink-0 snap-start rounded-3xl border border-white/[0.08] bg-white/[0.03] p-5 transition-colors hover:border-[#E50914]/35 hover:bg-white/[0.05] sm:w-auto sm:max-w-none sm:p-7"
                      >
                        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#E50914]/[0.15] text-[#FCA5A5]">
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
                  <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#F87171]">
                    {content.exportSection.eyebrow}
                  </p>
                  <h2 className="mt-3 text-2xl font-bold tracking-tight sm:mt-4 sm:text-4xl">
                    {content.exportSection.title}
                  </h2>
                  <p className="mt-3 text-sm leading-6 text-zinc-400 sm:mt-5 sm:text-base sm:leading-7">
                    {content.exportSection.description}
                  </p>
                  <div className="mt-6 flex flex-col gap-3 sm:mt-7 sm:flex-row sm:flex-wrap lg:flex-col lg:items-start">
                    <TrackedOutboundLink
                      href={NETFLIX_QUICK_HISTORY_URL}
                      target="_blank"
                      rel="noopener noreferrer"
                      eventName="netflix_outbound_click"
                      eventProps={{ target: "viewingactivity", surface: "landing_export", locale }}
                      className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-[#E50914] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#cc0812]"
                    >
                      <span>{content.exportSection.openQuickUrlLabel}</span>
                      <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                    </TrackedOutboundLink>
                    <TrackedOutboundLink
                      href={NETFLIX_PRIVACY_ZIP_URL}
                      target="_blank"
                      rel="noopener noreferrer"
                      eventName="netflix_outbound_click"
                      eventProps={{ target: "getmyinfo", surface: "landing_export", locale }}
                      className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-[#E50914]/35 bg-[#E50914]/10 px-4 text-sm font-semibold text-[#FCA5A5] transition-colors hover:bg-[#E50914]/20 hover:text-white"
                    >
                      <span>{content.exportSection.openPrivacyUrlLabel}</span>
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
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#E50914]/35 bg-[#E50914]/[0.14] font-mono text-sm font-semibold text-[#FCA5A5]">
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

            <FreeVsPlusSection locale={locale} platform="netflix" />

            <section id="faq" className="border-b border-white/[0.07] py-12 sm:py-24" aria-labelledby="nf-faq-title">
              <div className="mx-auto w-full max-w-4xl px-4 sm:px-6 lg:px-8">
                <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#F87171]">FAQ</p>
                <h2 id="nf-faq-title" className="mt-3 text-2xl font-bold tracking-tight sm:mt-4 sm:text-4xl">
                  {content.faq.title}
                </h2>
                <FaqAccordion
                  items={content.faq.items}
                  columns={1}
                  accentHoverClass="group-open:text-[#FCA5A5]"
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

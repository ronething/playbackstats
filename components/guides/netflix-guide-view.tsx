import Link from "next/link"
import { ArrowLeft, CheckCircle2, FileSpreadsheet, ShieldCheck, ShieldOff } from "lucide-react"

import {
  NetflixGuideActions,
  NetflixGuideInlineUpload,
} from "@/components/guides/netflix-guide-actions"
import JsonLd, { buildGuideStructuredData } from "@/components/json-ld"
import FaqAccordion from "@/components/mobile/faq-accordion"
import PlaybackFooter from "@/components/playback-footer"
import PlaybackHeader from "@/components/playback-header"
import { localeNames, locales, type Locale } from "@/lib/i18n"
import {
  getNetflixGuideContent,
  localizeNetflixGuidePath,
} from "@/lib/localized-netflix-guides"
import { localizeNetflixPath } from "@/lib/netflix-i18n"

interface NetflixGuideViewProps {
  locale?: Locale
}

export default function NetflixGuideView({ locale = "en" }: NetflixGuideViewProps) {
  const content = getNetflixGuideContent(locale)
  const netflixPath = localizeNetflixPath(locale)
  const guidePath = localizeNetflixGuidePath(locale)
  const canonicalUrl = `https://playbackstats.com${guidePath}`

  const structuredData = buildGuideStructuredData({
    url: canonicalUrl,
    headline: content.h1,
    description: content.description,
    inLanguage: locale,
    imagePath: "/og-youtube.jpg",
    breadcrumbs: [
      {
        name: "Netflix Analyzer",
        url: `https://playbackstats.com${netflixPath}`,
      },
      {
        name: content.h1,
        url: canonicalUrl,
      },
    ],
    faqs: content.faq,
  })

  return (
    <div className="dark flex min-h-screen flex-col bg-zinc-950 text-white">
      <JsonLd data={structuredData} />
      <PlaybackHeader
        activePlatform="netflix"
        guideHref="#steps-title"
        currentPath={guidePath}
        locale={locale}
      />

      <main id="main-content" className="flex-1">
        <section className="relative overflow-hidden border-b border-white/[0.07]">
          <div className="pointer-events-none absolute inset-0">
            <div className="absolute left-[-14rem] top-[-16rem] h-[34rem] w-[34rem] rounded-full bg-[#E50914]/[0.11] blur-[110px]" />
            <div className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.025)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.025)_1px,transparent_1px)] bg-[size:48px_48px] [mask-image:linear-gradient(to_bottom,black,transparent_88%)]" />
          </div>

          <div className="relative mx-auto w-full max-w-5xl px-4 py-8 sm:px-6 sm:py-16 lg:px-8">
            <nav aria-label="Breadcrumb" className="flex flex-wrap items-center justify-between gap-4">
              <Link
                href={netflixPath}
                className="inline-flex items-center gap-2 text-sm text-zinc-400 transition-colors hover:text-white"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                {content.backToAnalyzerLabel}
              </Link>
              <div className="flex flex-wrap items-center gap-3">
                {locales
                  .filter((candidate) => candidate !== locale)
                  .map((candidate) => (
                    <Link
                      key={candidate}
                      href={localizeNetflixGuidePath(candidate)}
                      hrefLang={candidate}
                      lang={candidate}
                      className="text-xs font-medium text-zinc-500 transition-colors hover:text-white"
                    >
                      {localeNames[candidate]}
                    </Link>
                  ))}
              </div>
            </nav>

            <div className="mt-7 max-w-4xl">
              <div className="inline-flex items-center gap-2 rounded-full border border-[#E50914]/35 bg-[#E50914]/[0.12] px-3 py-1.5 text-xs font-medium text-[#FCA5A5]">
                <FileSpreadsheet className="h-3.5 w-3.5 text-[#F87171]" aria-hidden="true" />
                {content.eyebrow}
              </div>
              <h1 className="mt-5 text-balance text-3xl font-bold tracking-[-0.03em] text-white sm:text-5xl">
                {content.h1}
              </h1>
              <p className="mt-5 max-w-3xl text-base leading-7 text-zinc-400 sm:text-lg">
                {content.lead}
              </p>
              <NetflixGuideActions locale={locale} />
            </div>

            {/* Inline Upload Box */}
            <div className="mt-8 rounded-3xl border border-[#E50914]/25 bg-white/[0.03] p-5 sm:p-7">
              <p className="text-sm font-semibold text-white">{content.inlineUploadTitle}</p>
              <p className="mt-1 text-xs text-zinc-400">{content.inlineUploadSubtitle}</p>
              <div className="mt-4">
                <NetflixGuideInlineUpload locale={locale} />
              </div>
            </div>
          </div>
        </section>

        {/* Quick Summary & Comparison Table */}
        <section className="border-b border-white/[0.07] py-12 sm:py-16">
          <div className="mx-auto w-full max-w-5xl space-y-10 px-4 sm:px-6 lg:px-8">
            <div className="rounded-3xl border border-white/[0.08] bg-white/[0.025] p-6">
              <h2 className="text-xl font-bold text-white">{content.quickSummaryTitle}</h2>
              <ul className="mt-4 space-y-2.5 text-sm leading-6 text-zinc-300">
                {content.quickSummaryBullets.map((item) => (
                  <li key={item} className="flex items-start gap-2.5">
                    <CheckCircle2 className="mt-1 h-4 w-4 shrink-0 text-[#F87171]" aria-hidden="true" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h2 className="text-2xl font-bold tracking-tight text-white">{content.comparisonTitle}</h2>
              <div className="mt-4 overflow-x-auto rounded-2xl border border-white/[0.08] bg-white/[0.02]">
                <table className="w-full min-w-[640px] border-collapse text-left text-sm">
                  <caption className="sr-only">{content.comparisonCaption}</caption>
                  <thead>
                    <tr className="border-b border-white/10 bg-white/[0.04] text-xs font-semibold uppercase tracking-wider text-zinc-300">
                      {content.comparisonHeaders.map((header) => (
                        <th key={header} scope="col" className="px-4 py-3">
                          {header}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/[0.06] text-zinc-300">
                    {content.comparisonRows.map(([feature, quickVal, deepVal]) => (
                      <tr key={feature}>
                        <th scope="row" className="px-4 py-3 font-semibold text-white">
                          {feature}
                        </th>
                        <td className="px-4 py-3 text-zinc-400">{quickVal}</td>
                        <td className="px-4 py-3 text-zinc-100">{deepVal}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </section>

        {/* Step-by-step Both Tracks */}
        <section id="steps-title" className="border-b border-white/[0.07] py-12 sm:py-16">
          <div className="mx-auto grid w-full max-w-5xl gap-8 px-4 sm:px-6 lg:grid-cols-2 lg:px-8">
            <div className="rounded-3xl border border-white/[0.08] bg-white/[0.025] p-6">
              <h2 className="text-lg font-bold text-white">{content.quickTrackTitle}</h2>
              <ol className="mt-4 space-y-4">
                {content.quickTrackSteps.map((step, i) => (
                  <li key={step.title} className="flex gap-3">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-white/15 bg-white/[0.05] font-mono text-xs font-bold text-zinc-200">
                      A{i + 1}
                    </span>
                    <div>
                      <h3 className="text-sm font-semibold text-white">{step.title}</h3>
                      <p className="mt-1 text-xs leading-5 text-zinc-400">{step.body}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </div>

            <div className="rounded-3xl border border-[#E50914]/30 bg-[#E50914]/[0.04] p-6">
              <h2 className="text-lg font-bold text-white">{content.deepTrackTitle}</h2>
              <ol className="mt-4 space-y-4">
                {content.deepTrackSteps.map((step, i) => (
                  <li key={step.title} className="flex gap-3">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-[#E50914]/40 bg-[#E50914]/20 font-mono text-xs font-bold text-[#FCA5A5]">
                      B{i + 1}
                    </span>
                    <div>
                      <h3 className="text-sm font-semibold text-white">{step.title}</h3>
                      <p className="mt-1 text-xs leading-5 text-zinc-300">{step.body}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </section>

        {/* Privacy Allowlist & FAQ */}
        <section className="border-b border-white/[0.07] py-12 sm:py-16">
          <div className="mx-auto w-full max-w-5xl space-y-10 px-4 sm:px-6 lg:px-8">
            <div className="rounded-3xl border border-emerald-400/20 bg-emerald-500/[0.04] p-6">
              <h2 className="flex items-center gap-2 text-lg font-bold text-white">
                <ShieldCheck className="h-5 w-5 text-emerald-400" aria-hidden="true" />
                {content.privacyTitle}
              </h2>
              <p className="mt-2 text-sm leading-6 text-zinc-300">{content.privacyBody}</p>
              <ul className="mt-4 grid gap-2 sm:grid-cols-2">
                {content.privacyIgnoredList.map((item) => (
                  <li key={item} className="flex items-center gap-2 text-xs text-zinc-400">
                    <ShieldOff className="h-3.5 w-3.5 shrink-0 text-zinc-500" aria-hidden="true" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h2 className="text-2xl font-bold tracking-tight text-white">{content.faqTitle}</h2>
              <FaqAccordion
                items={content.faq}
                columns={1}
                accentHoverClass="group-open:text-[#FCA5A5]"
              />
            </div>
          </div>
        </section>
      </main>

      <PlaybackFooter locale={locale} />
    </div>
  )
}

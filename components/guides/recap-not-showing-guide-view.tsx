import Link from "next/link"
import {
  ArrowLeft,
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  FileDown,
  FolderArchive,
  History,
  ShieldCheck,
  Smartphone,
  TriangleAlert,
  UserCheck,
} from "lucide-react"

import FileUploadForm from "@/components/file-upload-form"
import GuideInteractivePreview from "@/components/guides/guide-interactive-preview"
import GuideTakeoutAction from "@/components/guides/guide-takeout-action"
import JsonLd, { buildGuideStructuredData } from "@/components/json-ld"
import PlaybackFooter from "@/components/playback-footer"
import PlaybackHeader from "@/components/playback-header"
import PromoVideoShowcase from "@/components/promo-video-showcase"
import { Button } from "@/components/ui/button"
import { getLandingContent, localizeHome } from "@/lib/i18n"
import { PLAYBACK_STATS_SITE_URL } from "@/lib/json-ld"
import {
  getGuideAlternateLinks,
  localizeGuidePath,
  recapNotShowingGuides,
  type LocalizedGuideLocale,
} from "@/lib/localized-guides"
import { PROMO_VIDEO_EMBED_BASE_URL, PROMO_VIDEO_POSTER } from "@/lib/promo-video"
import { localizeSpotifyPath } from "@/lib/spotify-i18n"

const checkIcons = [CalendarClock, Smartphone, History, UserCheck]
const stepIcons = [FileDown, FolderArchive, History]

interface RecapNotShowingGuideViewProps {
  locale: LocalizedGuideLocale
}

export default function RecapNotShowingGuideView({ locale }: RecapNotShowingGuideViewProps) {
  const content = recapNotShowingGuides[locale]
  const homePath = localizeHome(locale)
  const canonicalUrl = `https://playbackstats.com/${locale}/guides/youtube-recap-not-showing`
  const channelsGuidePath = localizeGuidePath(locale, "how-to-see-most-watched-youtube-channels")
  const alternateLinks = getGuideAlternateLinks("youtube-recap-not-showing", locale)

  const videoContent = getLandingContent(locale).video
  const structuredData = buildGuideStructuredData({
    url: canonicalUrl,
    headline: content.structuredData.headline,
    description: content.structuredData.description,
    inLanguage: locale,
    breadcrumbs: [
      { name: content.structuredData.homeBreadcrumbName, url: `https://playbackstats.com${homePath}` },
      { name: content.structuredData.pageBreadcrumbName, url: canonicalUrl },
    ],
    faqs: content.faqSection.items,
    video: {
      name: videoContent.iframeTitle,
      description: videoContent.description,
      thumbnailUrl: [`${PLAYBACK_STATS_SITE_URL}${PROMO_VIDEO_POSTER}`],
      uploadDate: "2026-12-02T00:00:00Z",
      duration: "PT1M19S",
      embedUrl: PROMO_VIDEO_EMBED_BASE_URL,
    },
  })

  return (
    <div className="dark flex min-h-screen flex-col bg-zinc-950 text-white">
      <JsonLd data={structuredData} />
      <PlaybackHeader
        activePlatform="youtube"
        guideHref="#steps-title"
        currentPath={`/${locale}/guides/youtube-recap-not-showing`}
        locale={locale}
      />

      <main id="main-content" className="flex-1">
        <section className="relative overflow-hidden border-b border-white/[0.07]">
          <div className="pointer-events-none absolute inset-0">
            <div className="absolute left-[-14rem] top-[-16rem] h-[34rem] w-[34rem] rounded-full bg-red-500/10 blur-[110px]" />
            <div className="absolute right-[-12rem] top-[4rem] h-[28rem] w-[28rem] rounded-full bg-amber-400/[0.07] blur-[110px]" />
            <div className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.025)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.025)_1px,transparent_1px)] bg-[size:48px_48px] [mask-image:linear-gradient(to_bottom,black,transparent_88%)]" />
          </div>

          <div className="relative mx-auto w-full max-w-5xl px-4 py-10 sm:px-6 sm:py-16 lg:px-8 lg:py-20">
            <nav aria-label={content.breadcrumbAriaLabel} className="flex flex-wrap items-center justify-between gap-4">
              <Link
                href={homePath}
                className="inline-flex items-center gap-2 text-sm text-zinc-500 transition-colors hover:text-white"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                {content.homeLabel}
              </Link>
              <div className="flex flex-wrap items-center gap-3">
                {alternateLinks.map((alt) => (
                  <Link
                    key={alt.locale}
                    href={alt.href}
                    hrefLang={alt.locale}
                    lang={alt.locale}
                    className="text-xs font-medium text-zinc-500 transition-colors hover:text-white"
                  >
                    {alt.label}
                  </Link>
                ))}
              </div>
            </nav>

            <div className="mt-8 max-w-4xl sm:mt-10">
              <div className="inline-flex items-center gap-2 rounded-full border border-amber-400/25 bg-amber-400/10 px-3 py-1.5 text-xs font-medium text-amber-200">
                <CalendarClock className="h-3.5 w-3.5" aria-hidden="true" />
                {content.badge}
              </div>
              <h1
                className={`mt-5 text-balance font-bold text-white sm:mt-7 ${
                  locale === "ja"
                    ? "text-3xl leading-[1.24] tracking-[-0.02em] sm:text-5xl sm:leading-[1.2] lg:text-[3.25rem]"
                    : "text-4xl tracking-[-0.04em] sm:text-5xl lg:text-6xl"
                }`}
              >
                {content.h1Prefix}
                {locale === "ja" ? "" : " "}
                <span className="text-red-300">{content.h1Highlight}</span>
                {content.h1Suffix}
              </h1>
              <p className="mt-5 max-w-3xl text-base leading-8 text-zinc-400 sm:mt-6 sm:text-lg">{content.intro}</p>
            </div>

            <div className="mt-10 rounded-3xl border border-red-500/20 bg-red-500/[0.07] p-6 sm:p-8">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-red-200">
                {content.fastestFixLabel}
              </p>
              <p className="mt-4 max-w-4xl text-base leading-8 text-zinc-200 sm:text-lg">
                {content.fastestFixBeforeCode}
                <code className="font-mono text-red-200">youtube.com/recap</code>
                {content.fastestFixAfterCode}
              </p>
              <GuideTakeoutAction
                guide="youtube-recap-not-showing"
                locale={locale}
                primaryLinkHref={`${homePath}?period=2026#upload`}
                primaryLinkLabel={content.primaryCta}
                openTakeoutLabel={content.openTakeoutLabel}
                showDirectSampleCta
              />
            </div>
          </div>
        </section>

        <article className="mx-auto w-full max-w-5xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
          <section aria-labelledby="causes-title">
            <div className="max-w-3xl">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-red-300">
                {content.causesSection.eyebrow}
              </p>
              <h2 id="causes-title" className="mt-4 text-balance text-3xl font-bold tracking-tight text-white sm:text-4xl">
                {content.causesSection.title}
              </h2>
            </div>

            <div className="mt-10 grid gap-4 sm:grid-cols-2">
              {content.causesSection.checks.map((item, index) => {
                const Icon = checkIcons[index]
                return (
                  <section key={item.title} className="rounded-3xl border border-white/[0.08] bg-white/[0.03] p-6 sm:p-7">
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-red-500/[0.12] text-red-300">
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <h3 className="mt-5 text-lg font-semibold text-white">{item.title}</h3>
                    <p className="mt-2.5 text-sm leading-7 text-zinc-400">{item.description}</p>
                  </section>
                )
              })}
            </div>
          </section>

          <section aria-labelledby="compare-title" className="mt-20 sm:mt-24">
            <div className="max-w-3xl">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-red-300">
                {content.compareSection.eyebrow}
              </p>
              <h2 id="compare-title" className="mt-4 text-balance text-3xl font-bold tracking-tight text-white sm:text-4xl">
                {content.compareSection.title}
              </h2>
              <p className="mt-4 text-base leading-7 text-zinc-400">{content.compareSection.description}</p>
            </div>

            <div className="mt-10 overflow-hidden rounded-3xl border border-white/10">
              <div
                role="region"
                aria-label={content.compareSection.tableAriaLabel}
                tabIndex={0}
                className="overflow-x-auto"
              >
                <table className="w-full min-w-[680px] border-collapse text-left text-sm">
                  <thead className="bg-white/[0.05] text-xs uppercase tracking-[0.12em] text-zinc-500">
                    <tr>
                      <th scope="col" className="px-5 py-4 font-semibold">{content.compareSection.headers.dimension}</th>
                      <th scope="col" className="px-5 py-4 font-semibold">{content.compareSection.headers.recap}</th>
                      <th scope="col" className="px-5 py-4 font-semibold">{content.compareSection.headers.playback}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/[0.08] bg-white/[0.02]">
                    {content.compareSection.rows.map((row) => (
                      <tr key={row.dimension} className="align-top">
                        <th scope="row" className="px-5 py-5 font-semibold text-white">{row.dimension}</th>
                        <td className="px-5 py-5 leading-6 text-zinc-400">{row.recap}</td>
                        <td className="px-5 py-5 leading-6 text-zinc-200">{row.playback}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </section>

          <section aria-labelledby="steps-title" className="mt-20 sm:mt-24">
            <div className="max-w-3xl">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-red-300">
                {content.stepsSection.eyebrow}
              </p>
              <h2 id="steps-title" className="mt-4 text-balance text-3xl font-bold tracking-tight text-white sm:text-4xl">
                {content.stepsSection.title}
              </h2>
            </div>

            <ol className="mt-10 grid gap-4 md:grid-cols-3">
              {content.stepsSection.items.map((step, index) => {
                const Icon = stepIcons[index]
                return (
                  <li key={step.title} className="rounded-3xl border border-white/[0.08] bg-white/[0.03] p-6">
                    <div className="flex items-center justify-between">
                      <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-red-500/[0.12] text-red-300">
                        <Icon className="h-5 w-5" aria-hidden="true" />
                      </span>
                      <span className="font-mono text-xs font-semibold text-zinc-600">0{index + 1}</span>
                    </div>
                    <h3 className="mt-5 text-lg font-semibold text-white">{step.title}</h3>
                    <p className="mt-3 text-sm leading-7 text-zinc-400">{step.description}</p>
                  </li>
                )
              })}
            </ol>

            <div
              id="guide-upload"
              className="mt-8 rounded-[1.75rem] border border-white/10 bg-zinc-950/80 p-3 shadow-2xl shadow-black/30 sm:p-4"
            >
              <FileUploadForm locale={locale} surface="guide" exportGuideHref="#steps-title" />
            </div>
          </section>

          <GuideInteractivePreview
            guide="youtube-recap-not-showing"
            locale={locale}
            className="mt-20 sm:mt-24"
          />

          <PromoVideoShowcase locale={locale} variant="guide" />

          <section
            aria-labelledby="limits-title"
            className="mt-20 overflow-hidden rounded-3xl border border-amber-300/15 bg-amber-300/[0.05] sm:mt-24"
          >
            <div className="grid gap-px bg-amber-200/10 lg:grid-cols-[0.82fr_1.18fr]">
              <div className="bg-zinc-950/90 p-7 sm:p-9">
                <TriangleAlert className="h-6 w-6 text-amber-200" aria-hidden="true" />
                <h2 id="limits-title" className="mt-5 text-2xl font-bold tracking-tight text-white sm:text-3xl">
                  {content.limitsSection.title}
                </h2>
                <p className="mt-4 text-sm leading-7 text-zinc-400 sm:text-base">{content.limitsSection.description}</p>
              </div>
              <div className="bg-zinc-950/90 p-7 sm:p-9">
                <ul className="space-y-3 text-sm leading-6 text-zinc-400">
                  {content.limitsSection.items.map((item) => (
                    <li key={item} className="flex items-start gap-3">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-amber-200" aria-hidden="true" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </section>

          <section aria-labelledby="faq-title" className="mt-20 sm:mt-24">
            <div className="max-w-3xl">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-red-300">
                {content.faqSection.eyebrow}
              </p>
              <h2 id="faq-title" className="mt-4 text-balance text-3xl font-bold tracking-tight text-white sm:text-4xl">
                {content.faqSection.title}
              </h2>
            </div>
            <div className="mt-10 grid gap-x-10 gap-y-8 md:grid-cols-2">
              {content.faqSection.items.map((faq) => (
                <section key={faq.question} className="border-t border-white/10 pt-5">
                  <h3 className="font-semibold text-white">{faq.question}</h3>
                  <p className="mt-2 text-sm leading-7 text-zinc-400">{faq.answer}</p>
                </section>
              ))}
            </div>
          </section>

          <section aria-labelledby="related-title" className="mt-20 sm:mt-24">
            <div className="rounded-3xl border border-emerald-400/15 bg-gradient-to-br from-red-500/[0.12] via-white/[0.025] to-emerald-400/[0.05] p-7 sm:p-10">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-emerald-300">
                <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                {content.relatedSection.badge}
              </div>
              <h2 id="related-title" className="mt-4 text-2xl font-bold tracking-tight text-white sm:text-3xl">
                {content.relatedSection.title}
              </h2>
              <p className="mt-4 max-w-2xl text-sm leading-7 text-zinc-300 sm:text-base">
                {content.relatedSection.description}
              </p>
              <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
                <Button asChild className="h-11 bg-red-500 font-semibold text-white hover:bg-red-400">
                  <Link href={`${homePath}?period=2026#upload`}>
                    {content.relatedSection.primaryCta}
                    <ArrowRight className="ml-2 h-4 w-4" aria-hidden="true" />
                  </Link>
                </Button>
                <Button
                  asChild
                  variant="outline"
                  className="h-11 border-white/10 bg-white/[0.03] text-white hover:bg-white/[0.08] hover:text-white"
                >
                  <Link href={channelsGuidePath}>{content.relatedSection.channelsGuideCta}</Link>
                </Button>
                <Button
                  asChild
                  variant="outline"
                  className="h-11 border-white/10 bg-white/[0.03] text-white hover:bg-white/[0.08] hover:text-white"
                >
                  <Link href={homePath}>{content.relatedSection.homeCta}</Link>
                </Button>
                <Button
                  asChild
                  variant="outline"
                  className="h-11 border-white/10 bg-white/[0.03] text-white hover:bg-white/[0.08] hover:text-white"
                >
                  <Link href={localizeSpotifyPath(locale)}>{content.relatedSection.spotifyCta}</Link>
                </Button>
              </div>
            </div>
          </section>
        </article>
      </main>

      <PlaybackFooter locale={locale} />
    </div>
  )
}

import Link from "next/link"
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Clock3,
  FileDown,
  FileJson2,
  FolderArchive,
  Layers,
  Lock,
  ShieldCheck,
  Sparkles,
  TriangleAlert,
} from "lucide-react"

import {
  TikTokGuideActions,
  TikTokGuideInlineUpload,
} from "@/components/guides/tiktok-guide-actions"
import JsonLd, { buildGuideStructuredData } from "@/components/json-ld"
import PlaybackFooter from "@/components/playback-footer"
import PlaybackHeader from "@/components/playback-header"
import { Button } from "@/components/ui/button"
import { localizeHome, type Locale } from "@/lib/i18n"
import {
  getTikTokGuideAlternateLinks,
  getTikTokGuideContent,
  localizeTikTokGuidePath,
} from "@/lib/localized-tiktok-guides"
import { localizeSpotifyPath } from "@/lib/spotify-i18n"
import { localizeTikTokPath } from "@/lib/tiktok-i18n"

const stepIcons = [FileDown, FileJson2, Clock3, FolderArchive] as const

interface TikTokWrappedGuideViewProps {
  locale?: Locale
}

export default function TikTokWrappedGuideView({ locale = "en" }: TikTokWrappedGuideViewProps) {
  const content = getTikTokGuideContent(locale)
  const tiktokPath = localizeTikTokPath(locale)
  const guidePath = localizeTikTokGuidePath(locale)
  const canonicalUrl = `https://playbackstats.com${guidePath}`
  const alternateLinks = getTikTokGuideAlternateLinks(locale)

  const structuredData = buildGuideStructuredData({
    url: canonicalUrl,
    headline: content.structuredData.headline,
    description: content.structuredData.description,
    inLanguage: locale,
    imagePath: "/og-youtube.jpg",
    breadcrumbs: [
      {
        name: content.structuredData.tiktokBreadcrumbName,
        url: `https://playbackstats.com${tiktokPath}`,
      },
      {
        name: content.structuredData.pageBreadcrumbName,
        url: canonicalUrl,
      },
    ],
    faqs: content.faqSection.items,
  })

  return (
    <div className="dark flex min-h-screen flex-col bg-zinc-950 text-white">
      <JsonLd data={structuredData} />
      <PlaybackHeader
        activePlatform="tiktok"
        guideHref="#steps-title"
        currentPath={guidePath}
        locale={locale}
      />

      <main id="main-content" className="flex-1">
        <section className="relative overflow-hidden border-b border-white/[0.07]">
          <div className="pointer-events-none absolute inset-0">
            <div className="absolute left-[-14rem] top-[-16rem] h-[34rem] w-[34rem] rounded-full bg-[#FE2C55]/[0.09] blur-[110px]" />
            <div className="absolute right-[-12rem] top-[4rem] h-[28rem] w-[28rem] rounded-full bg-[#25F4EE]/[0.04] blur-[110px]" />
            <div className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.025)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.025)_1px,transparent_1px)] bg-[size:48px_48px] [mask-image:linear-gradient(to_bottom,black,transparent_88%)]" />
          </div>

          <div className="relative mx-auto w-full max-w-5xl px-4 py-7 sm:px-6 sm:py-16 lg:px-8 lg:py-20">
            <nav aria-label="Breadcrumb" className="flex flex-wrap items-center justify-between gap-4">
              <Link
                href={tiktokPath}
                className="inline-flex items-center gap-2 text-sm text-zinc-500 transition-colors hover:text-white"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                {content.backLabel}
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

            <div className="mt-6 max-w-4xl sm:mt-10">
              <div className="inline-flex items-center gap-2 rounded-full border border-[#FE2C55]/30 bg-[#FE2C55]/[0.1] px-3 py-1.5 text-xs font-medium text-[#FFD0DA]">
                <FileJson2 className="h-3.5 w-3.5 text-[#25F4EE]" aria-hidden="true" />
                {content.badge}
              </div>
              <h1
                className={`mt-5 font-bold text-white sm:mt-7 ${
                  locale === "ja"
                    ? "text-3xl leading-[1.24] tracking-[-0.02em] sm:text-5xl sm:leading-[1.2]"
                    : "text-balance text-4xl tracking-[-0.04em] sm:text-5xl lg:text-6xl"
                }`}
              >
                {content.h1Prefix ? `${content.h1Prefix} ` : ""}
                <span className="text-[#FE2C55] [text-shadow:-1.5px_0_0_rgba(37,244,238,0.3)]">
                  {content.h1Highlight}
                </span>{" "}
                {content.h1Suffix}
              </h1>
              <p className="mt-5 max-w-3xl text-base leading-8 text-zinc-400 sm:mt-6 sm:text-lg">
                {content.intro}
              </p>
            </div>

            <div className="mt-6 grid gap-5 rounded-3xl border border-[#FE2C55]/25 bg-[#161823]/75 p-5 sm:mt-10 sm:gap-6 sm:p-8 lg:grid-cols-[1.05fr_0.95fr] lg:items-center lg:gap-8">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#FE2C55]">
                  {content.quickAnswerLabel}
                </p>
                <p className="mt-4 text-base leading-8 text-zinc-200 sm:text-lg">
                  {content.quickAnswerBody}
                </p>
                <div className="mt-5 rounded-2xl border border-white/10 bg-zinc-950/75 px-4 py-3 text-xs leading-6 text-zinc-300">
                  <span className="font-semibold text-[#FF6B8A]">{content.formatNoticeLabel}</span>{" "}
                  {content.formatNoticeBody}
                </div>
                <TikTokGuideActions
                  locale={locale}
                  openTikTokLabel={content.openTikTokLabel}
                  seeStepsLabel={content.seeStepsLabel}
                  tryHeavyLabel={content.tryHeavyLabel}
                  tryLurkerLabel={content.tryLurkerLabel}
                />
              </div>

              <div
                id="guide-upload"
                className="rounded-[1.75rem] border border-white/10 bg-zinc-950/80 p-3 shadow-2xl shadow-black/30 sm:p-4"
              >
                <TikTokGuideInlineUpload locale={locale} />
              </div>
            </div>
          </div>
        </section>

        <article className="mx-auto w-full max-w-5xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
          <section aria-labelledby="steps-title">
            <div className="max-w-3xl">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#FE2C55]">
                {content.stepsSection.eyebrow}
              </p>
              <h2 id="steps-title" className="mt-4 text-balance text-3xl font-bold tracking-tight text-white sm:text-4xl">
                {content.stepsSection.title}
              </h2>
              <p className="mt-3 text-sm leading-7 text-zinc-400">
                {content.stepsSection.desktopNote}
              </p>
            </div>

            <ol className="mt-8 grid gap-4 sm:grid-cols-2">
              {content.stepsSection.items.map((step, index) => {
                const Icon = stepIcons[index]
                return (
                  <li key={step.title} className="rounded-3xl border border-white/[0.08] bg-white/[0.03] p-6 sm:p-7">
                    <div className="flex items-center justify-between">
                      <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#FE2C55]/[0.12] text-[#FF6B8A]">
                        <Icon className="h-5 w-5" aria-hidden="true" />
                      </span>
                      <span className="font-mono text-xs font-semibold text-zinc-600">0{index + 1}</span>
                    </div>
                    <h3 className="mt-6 text-lg font-semibold text-white">{step.title}</h3>
                    <p className="mt-3 text-sm leading-7 text-zinc-400">{step.description}</p>
                  </li>
                )
              })}
            </ol>
          </section>

          <section aria-labelledby="compare-title" className="mt-20 sm:mt-24">
            <div className="max-w-3xl">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#FE2C55]">
                {content.compareSection.eyebrow}
              </p>
              <h2 id="compare-title" className="mt-4 text-balance text-3xl font-bold tracking-tight text-white sm:text-4xl">
                {content.compareSection.title}
              </h2>
            </div>

            <div className="mt-10 overflow-hidden rounded-3xl border border-white/10">
              <div
                role="region"
                aria-label={content.compareSection.caption}
                tabIndex={0}
                className="overflow-x-auto"
              >
                <table className="w-full min-w-[680px] border-collapse text-left text-sm">
                  <caption className="sr-only">{content.compareSection.caption}</caption>
                  <thead className="bg-white/[0.05] text-xs uppercase tracking-[0.12em] text-zinc-500">
                    <tr>
                      {content.compareSection.columns.map((col) => (
                        <th key={col} scope="col" className="px-5 py-4 font-semibold">
                          {col}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/[0.08] bg-white/[0.02]">
                    {content.compareSection.rows.map((row) => (
                      <tr key={row.dimension} className="align-top">
                        <th scope="row" className="px-5 py-5 font-semibold text-white">
                          {row.dimension}
                        </th>
                        <td className="px-5 py-5 leading-6 text-zinc-100">{row.jsonExport}</td>
                        <td className="px-5 py-5 leading-6 text-rose-200/80">{row.txtExport}</td>
                        <td className="px-5 py-5 leading-6 text-zinc-400">{row.inApp}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </section>

          <section aria-labelledby="multizip-title" className="mt-20 sm:mt-24">
            <div className="rounded-3xl border border-white/[0.1] bg-[#161823]/75 p-7 sm:p-9">
              <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-[#FE2C55]">
                <Layers className="h-4 w-4" aria-hidden="true" />
                {content.multiZipSection.eyebrow}
              </div>
              <h2 id="multizip-title" className="mt-4 text-2xl font-bold tracking-tight text-white sm:text-3xl">
                {content.multiZipSection.title}
              </h2>
              <p className="mt-3 max-w-3xl text-sm leading-7 text-zinc-300 sm:text-base">
                {content.multiZipSection.body}
              </p>
              <ul className="mt-5 space-y-2.5 text-sm leading-6 text-zinc-300">
                {content.multiZipSection.bullets.map((bullet) => (
                  <li key={bullet} className="flex items-start gap-2.5">
                    <CheckCircle2 className="mt-1 h-4 w-4 shrink-0 text-[#25F4EE]" aria-hidden="true" />
                    <span>{bullet}</span>
                  </li>
                ))}
              </ul>
            </div>
          </section>

          <section
            aria-labelledby="privacy-fields-title"
            className="mt-20 overflow-hidden rounded-3xl border border-white/10 bg-[#161823]/75 sm:mt-24"
          >
            <div className="grid gap-px bg-white/10 lg:grid-cols-2">
              <div className="bg-zinc-950/90 p-7 sm:p-9">
                <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-[#25F4EE]">
                  <Sparkles className="h-4 w-4" aria-hidden="true" />
                  {content.privacySection.readEyebrow}
                </div>
                <h2 id="privacy-fields-title" className="mt-4 text-2xl font-bold tracking-tight text-white">
                  {content.privacySection.readTitle}
                </h2>
                <ul className="mt-5 space-y-3 text-sm leading-6 text-zinc-300">
                  {content.privacySection.readItems.map((item) => (
                    <li key={item} className="flex items-start gap-3">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#25F4EE]" aria-hidden="true" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="bg-zinc-950/90 p-7 sm:p-9">
                <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-amber-200">
                  <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                  {content.privacySection.dropEyebrow}
                </div>
                <h3 className="mt-4 text-2xl font-bold tracking-tight text-white">
                  {content.privacySection.dropTitle}
                </h3>
                <ul className="mt-5 space-y-3 text-sm leading-6 text-zinc-400">
                  {content.privacySection.dropItems.map((item) => (
                    <li key={item} className="flex items-start gap-3">
                      <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-200" aria-hidden="true" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="border-t border-white/10 bg-zinc-950/95 p-6 sm:p-8">
              <div className="flex items-start gap-3">
                <Lock className="mt-1 h-5 w-5 shrink-0 text-emerald-300" aria-hidden="true" />
                <div>
                  <h3 className="text-base font-semibold text-white">{content.privacySection.hackSafetyTitle}</h3>
                  <p className="mt-2 text-sm leading-7 text-zinc-300">{content.privacySection.hackSafetyBody}</p>
                </div>
              </div>
            </div>
          </section>

          <section aria-labelledby="faq-title" className="mt-20 sm:mt-24">
            <div className="max-w-3xl">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#FE2C55]">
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

          <section aria-labelledby="next-title" className="mt-20 sm:mt-24">
            <div className="rounded-3xl border border-[#FE2C55]/25 bg-gradient-to-br from-[#FE2C55]/[0.1] via-[#161823]/70 to-transparent p-7 sm:p-10">
              <h2 id="next-title" className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
                {content.nextSection.title}
              </h2>
              <p className="mt-4 max-w-2xl text-sm leading-7 text-zinc-300 sm:text-base">
                {content.nextSection.body}
              </p>
              <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
                <Button asChild className="h-11 bg-[#FE2C55] font-semibold text-white hover:bg-[#EA284E]">
                  <Link href={tiktokPath}>
                    {content.nextSection.primaryCta}
                    <ArrowRight className="ml-2 h-4 w-4" aria-hidden="true" />
                  </Link>
                </Button>
                <Button
                  asChild
                  variant="outline"
                  className="h-11 border-white/10 bg-white/[0.03] text-white hover:bg-white/[0.08] hover:text-white"
                >
                  <Link href={localizeHome(locale)}>{content.nextSection.youtubeCta}</Link>
                </Button>
                <Button
                  asChild
                  variant="outline"
                  className="h-11 border-white/10 bg-white/[0.03] text-white hover:bg-white/[0.08] hover:text-white"
                >
                  <Link href={localizeSpotifyPath(locale)}>{content.nextSection.spotifyCta}</Link>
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

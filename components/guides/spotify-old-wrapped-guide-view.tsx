import Link from "next/link"
import {
  ArrowLeft,
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  Disc3,
  FileDown,
  FolderArchive,
  History,
  ListMusic,
  Search,
  ShieldCheck,
  Sparkles,
  TriangleAlert,
} from "lucide-react"

import {
  SpotifyGuideActions,
  SpotifyGuideInlineUpload,
  SpotifyGuidePreview,
} from "@/components/guides/spotify-guide-actions"
import JsonLd, { buildGuideStructuredData } from "@/components/json-ld"
import PlaybackFooter from "@/components/playback-footer"
import PlaybackHeader from "@/components/playback-header"
import { Button } from "@/components/ui/button"
import { localizeHome } from "@/lib/i18n"
import {
  getSpotifyGuideAlternateLinks,
  localizeSpotifyGuidePath,
  spotifyOldWrappedGuides,
  type LocalizedSpotifyGuideLocale,
} from "@/lib/localized-spotify-guides"
import { localizeSpotifyPath } from "@/lib/spotify-i18n"

const officialIcons = [Search, ListMusic, CalendarClock] as const
const rebuildIcons = [FileDown, FolderArchive, History] as const

interface SpotifyOldWrappedGuideViewProps {
  locale: LocalizedSpotifyGuideLocale
}

export default function SpotifyOldWrappedGuideView({ locale }: SpotifyOldWrappedGuideViewProps) {
  const content = spotifyOldWrappedGuides[locale]
  const spotifyPath = localizeSpotifyPath(locale)
  const homePath = localizeHome(locale)
  const canonicalUrl = `https://playbackstats.com/${locale}/guides/how-to-see-old-spotify-wrapped`
  const extendedGuidePath = localizeSpotifyGuidePath(locale, "spotify-extended-streaming-history")
  const alternateLinks = getSpotifyGuideAlternateLinks("how-to-see-old-spotify-wrapped", locale)

  const structuredData = buildGuideStructuredData({
    url: canonicalUrl,
    headline: content.structuredData.headline,
    description: content.structuredData.description,
    inLanguage: locale,
    imagePath: "/og-spotify.jpg",
    breadcrumbs: [
      {
        name: content.structuredData.spotifyBreadcrumbName,
        url: `https://playbackstats.com${spotifyPath}`,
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
        activePlatform="spotify"
        guideHref="#steps-title"
        currentPath={`/${locale}/guides/how-to-see-old-spotify-wrapped`}
        locale={locale}
      />

      <main id="main-content" className="flex-1">
        <section className="relative overflow-hidden border-b border-white/[0.07]">
          <div className="pointer-events-none absolute inset-0">
            <div className="absolute left-[-14rem] top-[-16rem] h-[34rem] w-[34rem] rounded-full bg-[#1DB954]/10 blur-[110px]" />
            <div className="absolute right-[-12rem] top-[4rem] h-[28rem] w-[28rem] rounded-full bg-emerald-400/[0.06] blur-[110px]" />
            <div className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.025)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.025)_1px,transparent_1px)] bg-[size:48px_48px] [mask-image:linear-gradient(to_bottom,black,transparent_88%)]" />
          </div>

          <div className="relative mx-auto w-full max-w-5xl px-4 py-7 sm:px-6 sm:py-16 lg:px-8 lg:py-20">
            <nav
              aria-label={content.breadcrumbAriaLabel}
              className="flex flex-wrap items-center justify-between gap-4"
            >
              <Link
                href={spotifyPath}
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
              <div className="inline-flex items-center gap-2 rounded-full border border-[#1DB954]/30 bg-[#1DB954]/10 px-3 py-1.5 text-xs font-medium text-[#4ade80]">
                <Disc3 className="h-3.5 w-3.5" aria-hidden="true" />
                {content.badge}
              </div>
              <h1
                className={`mt-5 font-bold text-white sm:mt-7 ${
                  locale === "ja"
                    ? "text-3xl leading-[1.24] tracking-[-0.02em] sm:text-5xl sm:leading-[1.2] lg:text-[3.25rem]"
                    : "text-balance text-4xl tracking-[-0.04em] sm:text-5xl lg:text-6xl"
                }`}
              >
                {content.h1Prefix}
                {content.h1Prefix && locale !== "ja" ? " " : ""}
                <span className="text-[#4ade80]">{content.h1Highlight}</span>
                {content.h1Suffix ? (
                  <span className={locale === "ja" ? "inline-block" : undefined}>{content.h1Suffix}</span>
                ) : null}
              </h1>
              <p className="mt-5 max-w-3xl text-base leading-8 text-zinc-400 sm:mt-6 sm:text-lg">
                {content.intro}
              </p>
            </div>

            <div className="mt-6 grid gap-5 rounded-3xl border border-[#1DB954]/25 bg-[#1DB954]/[0.07] p-5 sm:mt-10 sm:gap-6 sm:p-8 lg:grid-cols-[1.05fr_0.95fr] lg:items-center lg:gap-8">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#4ade80]">
                  {content.quickAnswerLabel}
                </p>
                <p className="mt-4 text-base leading-8 text-zinc-200 sm:text-lg">
                  {content.quickAnswerBeforePlaylist}
                  <code className="font-mono text-[#4ade80]">{content.quickAnswerPlaylist}</code>
                  {content.quickAnswerMiddle}
                  <strong className="font-medium text-white">{content.quickAnswerStrongMetrics}</strong>
                  {content.quickAnswerBeforeExtended}
                  <strong className="font-medium text-white">{content.quickAnswerExtended}</strong>
                  {content.quickAnswerAfterZip}
                </p>
                <div className="mt-5 rounded-2xl border border-white/10 bg-zinc-950/60 px-4 py-3 text-xs leading-6 text-zinc-300">
                  <span className="font-semibold text-[#4ade80]">{content.formatNoticeLabel}</span>{" "}
                  {content.formatNoticeBeforeZip}
                  <code className="font-mono text-zinc-100">my_spotify_data.zip</code>
                  {content.formatNoticeAfterZip}
                </div>
                <SpotifyGuideActions
                  guide="how-to-see-old-spotify-wrapped"
                  locale={locale}
                  openPrivacyLabel={content.openPrivacyLabel}
                  secondaryHref="#steps-title"
                  secondaryLabel={content.seeStepsLabel}
                  samplePeriod="all"
                  sampleLabel={content.sampleLabel}
                />
              </div>

              <div
                id="guide-upload"
                className="scroll-mt-24 rounded-[1.75rem] border border-white/10 bg-zinc-950/80 p-3 shadow-2xl shadow-black/30 sm:p-4"
              >
                <SpotifyGuideInlineUpload
                  guide="how-to-see-old-spotify-wrapped"
                  locale={locale}
                  defaultRange="all"
                />
              </div>
            </div>
          </div>
        </section>

        <article className="mx-auto w-full max-w-5xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
          <section aria-labelledby="official-playlists-title">
            <div className="max-w-3xl">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#4ade80]">
                {content.officialSection.eyebrow}
              </p>
              <h2
                id="official-playlists-title"
                className="mt-4 text-balance text-3xl font-bold tracking-tight text-white sm:text-4xl"
              >
                {content.officialSection.title}
              </h2>
              <p className="mt-4 text-base leading-7 text-zinc-400">{content.officialSection.description}</p>
            </div>

            <div className="mt-10 grid gap-4 md:grid-cols-3">
              {content.officialSection.items.map((item, index) => {
                const Icon = officialIcons[index]
                return (
                  <section key={item.title} className="rounded-3xl border border-white/[0.08] bg-white/[0.03] p-6">
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#1DB954]/[0.12] text-[#4ade80]">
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
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#4ade80]">
                {content.compareSection.eyebrow}
              </p>
              <h2
                id="compare-title"
                className="mt-4 text-balance text-3xl font-bold tracking-tight text-white sm:text-4xl"
              >
                {content.compareSection.title}
              </h2>
            </div>

            <div className="mt-10 overflow-hidden rounded-3xl border border-white/10">
              <div
                role="region"
                aria-label={content.compareSection.ariaLabel}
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
                        <td className="px-5 py-5 leading-6 text-zinc-400">{row.spotify}</td>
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
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#4ade80]">
                {content.stepsSection.eyebrow}
              </p>
              <h2
                id="steps-title"
                className="mt-4 text-balance text-3xl font-bold tracking-tight text-white sm:text-4xl"
              >
                {content.stepsSection.title}
              </h2>
              <p className="mt-4 text-base leading-7 text-zinc-400">{content.stepsSection.description}</p>
            </div>

            <ol className="mt-10 grid gap-4 md:grid-cols-3">
              {content.stepsSection.items.map((step, index) => {
                const Icon = rebuildIcons[index]
                return (
                  <li key={step.title} className="rounded-3xl border border-white/[0.08] bg-white/[0.03] p-6">
                    <div className="flex items-center justify-between">
                      <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#1DB954]/[0.12] text-[#4ade80]">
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
          </section>

          <SpotifyGuidePreview
            guide="how-to-see-old-spotify-wrapped"
            locale={locale}
            defaultPeriod="all"
            heading={content.previewSection.heading}
            subheading={content.previewSection.subheading}
            className="mt-20 scroll-mt-24 sm:mt-24"
          />

          <section
            aria-labelledby="boundaries-title"
            className="mt-20 overflow-hidden rounded-3xl border border-amber-300/15 bg-amber-300/[0.05] sm:mt-24"
          >
            <div className="grid gap-px bg-amber-200/10 lg:grid-cols-[0.82fr_1.18fr]">
              <div className="bg-zinc-950/90 p-7 sm:p-9">
                <TriangleAlert className="h-6 w-6 text-amber-200" aria-hidden="true" />
                <h2 id="boundaries-title" className="mt-5 text-2xl font-bold tracking-tight text-white sm:text-3xl">
                  {content.boundariesSection.title}
                </h2>
                <p className="mt-4 text-sm leading-7 text-zinc-400 sm:text-base">
                  {content.boundariesSection.description}
                </p>
              </div>
              <div className="bg-zinc-950/90 p-7 sm:p-9">
                <ul className="space-y-3 text-sm leading-6 text-zinc-400">
                  {content.boundariesSection.items.map((item) => (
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
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#4ade80]">
                {content.faqSection.eyebrow}
              </p>
              <h2
                id="faq-title"
                className="mt-4 text-balance text-3xl font-bold tracking-tight text-white sm:text-4xl"
              >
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
            <div className="rounded-3xl border border-[#1DB954]/25 bg-gradient-to-br from-[#1DB954]/[0.13] via-white/[0.025] to-transparent p-7 sm:p-10">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-[#4ade80]">
                <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                {content.nextSection.badge}
              </div>
              <h2 id="next-title" className="mt-4 text-2xl font-bold tracking-tight text-white sm:text-3xl">
                {content.nextSection.title}
              </h2>
              <p className="mt-4 max-w-2xl text-sm leading-7 text-zinc-300 sm:text-base">
                {content.nextSection.description}
              </p>
              <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
                <Button asChild className="h-11 bg-[#1DB954] font-semibold text-zinc-950 hover:bg-[#1ed760]">
                  <Link href={spotifyPath}>
                    {content.nextSection.primaryCta}
                    <ArrowRight className="ml-2 h-4 w-4" aria-hidden="true" />
                  </Link>
                </Button>
                <Button
                  asChild
                  variant="outline"
                  className="h-11 border-white/10 bg-white/[0.03] text-white hover:bg-white/[0.08] hover:text-white"
                >
                  <Link href={extendedGuidePath}>{content.nextSection.extendedGuideCta}</Link>
                </Button>
                <Button
                  asChild
                  variant="outline"
                  className="h-11 border-white/10 bg-white/[0.03] text-white hover:bg-white/[0.08] hover:text-white"
                >
                  <Link href="/guides/how-to-see-spotify-hours-listened">
                    {content.nextSection.hoursGuideCta}
                  </Link>
                </Button>
                <Button
                  asChild
                  variant="outline"
                  className="h-11 border-white/10 bg-white/[0.03] text-white hover:bg-white/[0.08] hover:text-white"
                >
                  <Link href={homePath}>
                    <Sparkles className="mr-1.5 h-3.5 w-3.5 text-red-300" aria-hidden="true" />
                    {content.nextSection.youtubeCta}
                  </Link>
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

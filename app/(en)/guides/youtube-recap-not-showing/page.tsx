import type { Metadata } from "next"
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
import { getLandingContent } from "@/lib/i18n"
import { PLAYBACK_STATS_SITE_URL } from "@/lib/json-ld"
import { getGuideAlternateLinks, getGuideLanguageAlternates } from "@/lib/localized-guides"
import { PROMO_VIDEO_EMBED_BASE_URL, PROMO_VIDEO_POSTER } from "@/lib/promo-video"

export const metadata: Metadata = {
  title: "YouTube Recap Not Showing Up (2026)? Fixes & Full-History Alternative | Playback Stats",
  description:
    "Fix a missing 2026 YouTube Recap (phased rollout, app update, paused or auto-deleted history) or export Google Takeout to see your top channels locally.",
  alternates: {
    canonical: "https://playbackstats.com/guides/youtube-recap-not-showing",
    languages: getGuideLanguageAlternates("youtube-recap-not-showing"),
  },
  openGraph: {
    type: "article",
    url: "https://playbackstats.com/guides/youtube-recap-not-showing",
    siteName: "Playback Stats",
    locale: "en_US",
    alternateLocale: ["de_DE", "fr_FR", "es_ES", "ja_JP"],
    title: "YouTube Recap Not Showing Up (2026)? Fixes & Full-History Alternative | Playback Stats",
    description:
      "Check why your 2026 YouTube Recap says no recap available—and see your top channels and repeat videos right away from your Google Takeout export.",
    images: [{ url: "/og-youtube.jpg", width: 1200, height: 630, alt: "YouTube Recap Not Showing Guide" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "YouTube Recap Not Showing Up (2026)? Fixes & Full-History Alternative | Playback Stats",
    description:
      "Checklist for a missing 2026 YouTube Recap, plus a private browser-based way to rank your YouTube top channels anytime.",
    images: ["/og-youtube.jpg"],
  },
  robots: {
    index: true,
    follow: true,
  },
}

const checks = [
  {
    icon: CalendarClock,
    title: "Phased global rollout",
    description:
      "YouTube releases annual Recap cards in waves over several days. Even after launch day, try opening youtube.com/recap directly to see if your account has been unlocked.",
  },
  {
    icon: Smartphone,
    title: "Outdated YouTube app",
    description:
      "Recap banners do not appear on older mobile builds. Update YouTube in the App Store or Google Play, restart the app, and open the You tab in the bottom corner.",
  },
  {
    icon: History,
    title: "Paused or auto-deleted watch history",
    description:
      "If YouTube Watch History was paused or set to auto-delete every 3 months during the tracking window (roughly January through November), YouTube may not have enough records to build a Recap.",
  },
  {
    icon: UserCheck,
    title: "Account eligibility restrictions",
    description:
      "Supervised accounts, accounts under 13, Incognito sessions, and certain managed work, school, or brand accounts do not receive personalized Recap cards.",
  },
]

const comparisonRows = [
  {
    dimension: "Availability",
    recap: "Gradual rollout in December; visible for roughly one month",
    playback: "Available any day of the year as soon as you export Takeout",
  },
  {
    dimension: "Time span",
    recap: "Mostly Jan–Nov of the current year (plus select multi-year highlights)",
    playback: "All-time Takeout archive plus one-click 2026, latest-12-month, and per-year filters",
  },
  {
    dimension: "Top channels & repeat videos",
    recap: "Curated highlight cards for top creators and themes",
    playback: "Full frequency rankings for top channels, repeat videos, streaks, and peak hours",
  },
  {
    dimension: "Account access",
    recap: "Generated inside your signed-in Google/YouTube account",
    playback: "No Google login, API key, or file upload—runs locally in your browser tab",
  },
]

const steps = [
  {
    icon: FileDown,
    title: "Export YouTube history in Google Takeout",
    description:
      "Open Google Takeout, deselect all products, select YouTube and YouTube Music, and leave only history checked so the archive stays small.",
  },
  {
    icon: FolderArchive,
    title: "Download your Takeout ZIP",
    description:
      "When Google sends the download link, save the ZIP file to your phone or computer. The default HTML export works directly, or you can switch to JSON for faster parsing and exact UTC timestamps.",
  },
  {
    icon: History,
    title: "Open it locally in Playback Stats",
    description:
      "Choose the Takeout ZIP, watch-history.json, or watch-history.html on Playback Stats. The browser parses the file locally and opens your Top Channels dashboard right away.",
  },
]

const faqs = [
  {
    question: "Why does youtube.com/recap say “No recap available”?",
    answer:
      "The most common reasons are a staged rollout that has not reached your account yet, an outdated YouTube app, paused or 3-month auto-deleted watch history, or signing into a supervised, brand, or managed workspace account.",
  },
  {
    question: "Can I see my 2026 top YouTube channels without waiting for Recap?",
    answer:
      "Yes. Exporting your YouTube watch history through Google Takeout lets Playback Stats rank your most-watched channels and repeat videos directly in your browser without waiting for an in-app banner.",
  },
  {
    question: "If my watch history was paused or auto-deleted, can Google Takeout recover it?",
    answer:
      "No. Neither YouTube Recap nor Playback Stats can reconstruct activity that Google never saved or already deleted. Playback Stats analyzes every valid watch event still present in your exported archive.",
  },
  {
    question: "Does Playback Stats work on iPhone and Android?",
    answer:
      "Yes. You can request the Takeout ZIP in a mobile browser and select the downloaded .zip or watch-history.json file directly on Playback Stats, though very large archives parse faster on desktop.",
  },
  {
    question: "Does this also work for YouTube Music history?",
    answer:
      "Google Takeout exports YouTube and YouTube Music under the same product entry. Records present in watch-history.json are included by default, and you can toggle Exclude YouTube Music in the dashboard to inspect videos on their own.",
  },
  {
    question: "Does Playback Stats upload my YouTube watch history?",
    answer:
      "No. Parsing and chart generation run entirely inside your browser tab, with no upload endpoint, Google login, or API key required.",
  },
]

export default function YouTubeRecapNotShowingGuide() {
  const videoContent = getLandingContent("en").video
  const structuredData = buildGuideStructuredData({
    url: "https://playbackstats.com/guides/youtube-recap-not-showing",
    headline: "YouTube Recap Not Showing Up (2026)? Fixes & Full-History Alternative",
    description:
      "Fix a missing 2026 YouTube Recap or export Google Takeout to see your top channels locally in your browser.",
    breadcrumbs: [
      { name: "Playback Stats", url: "https://playbackstats.com" },
      { name: "YouTube Recap Not Showing", url: "https://playbackstats.com/guides/youtube-recap-not-showing" },
    ],
    faqs,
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
        currentPath="/guides/youtube-recap-not-showing"
      />

      <main id="main-content" className="flex-1">
        <section className="relative overflow-hidden border-b border-white/[0.07]">
          <div className="pointer-events-none absolute inset-0">
            <div className="absolute left-[-14rem] top-[-16rem] h-[34rem] w-[34rem] rounded-full bg-red-500/10 blur-[110px]" />
            <div className="absolute right-[-12rem] top-[4rem] h-[28rem] w-[28rem] rounded-full bg-amber-400/[0.07] blur-[110px]" />
            <div className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.025)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.025)_1px,transparent_1px)] bg-[size:48px_48px] [mask-image:linear-gradient(to_bottom,black,transparent_88%)]" />
          </div>

          <div className="relative mx-auto w-full max-w-5xl px-4 py-10 sm:px-6 sm:py-16 lg:px-8 lg:py-20">
            <nav aria-label="Breadcrumb" className="flex flex-wrap items-center justify-between gap-4">
              <Link
                href="/"
                className="inline-flex items-center gap-2 text-sm text-zinc-500 transition-colors hover:text-white"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                Playback Stats
              </Link>
              <div className="flex flex-wrap items-center gap-3">
                {getGuideAlternateLinks("youtube-recap-not-showing", "en").map((alt) => (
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
                YouTube Recap 2026 troubleshooting
              </div>
              <h1 className="mt-5 text-balance text-4xl font-bold tracking-[-0.04em] text-white sm:mt-7 sm:text-5xl lg:text-6xl">
                YouTube Recap <span className="text-red-300">not showing up</span>? Fixes &amp; full-history alternative
              </h1>
              <p className="mt-5 max-w-3xl text-base leading-8 text-zinc-400 sm:mt-6 sm:text-lg">
                If your 2026 YouTube Recap banner is missing or says no recap is available, start with the four official
                checks below. If you do not want to wait for a phased rollout—or want your complete all-time top
                channels—you can analyze your own Google Takeout export privately in your browser.
              </p>
            </div>

            <div className="mt-10 rounded-3xl border border-red-500/20 bg-red-500/[0.07] p-6 sm:p-8">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-red-200">Fastest fix</p>
              <p className="mt-4 max-w-4xl text-base leading-8 text-zinc-200 sm:text-lg">
                If your 2026 Recap still will not load—or you want exact channel and repeat-video counts across all
                years—export your watch history via Google Takeout and analyze it locally with Playback Stats. You can
                also check the latest YouTube app under the <strong className="font-medium text-white">You</strong> tab
                or visit <code className="font-mono text-red-200">youtube.com/recap</code> later as rollout waves expand.
              </p>
              <GuideTakeoutAction
                guide="youtube-recap-not-showing"
                locale="en"
                primaryLinkHref="/?period=2026#upload"
                primaryLinkLabel="Analyze your 2026 history"
                openTakeoutLabel="Open Google Takeout"
                showDirectSampleCta
              />
            </div>
          </div>
        </section>

        <article className="mx-auto w-full max-w-5xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
          <section aria-labelledby="causes-title">
            <div className="max-w-3xl">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-red-300">Why it happens</p>
              <h2 id="causes-title" className="mt-4 text-balance text-3xl font-bold tracking-tight text-white sm:text-4xl">
                4 reasons your 2026 YouTube Recap is missing
              </h2>
            </div>

            <div className="mt-10 grid gap-4 sm:grid-cols-2">
              {checks.map((item) => {
                const Icon = item.icon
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
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-red-300">Side by side</p>
              <h2 id="compare-title" className="mt-4 text-balance text-3xl font-bold tracking-tight text-white sm:text-4xl">
                YouTube Recap 2026 vs. Playback Stats
              </h2>
              <p className="mt-4 text-base leading-7 text-zinc-400">
                Both tools answer similar questions from different data sources. Use YouTube Recap for official story
                cards, and Playback Stats when you want on-demand channel counts, repeat videos, or multi-year trends.
              </p>
            </div>

            <div className="mt-10 overflow-hidden rounded-3xl border border-white/10">
              <div
                role="region"
                aria-label="Comparison between YouTube Recap 2026 and Playback Stats"
                tabIndex={0}
                className="overflow-x-auto"
              >
                <table className="w-full min-w-[680px] border-collapse text-left text-sm">
                  <thead className="bg-white/[0.05] text-xs uppercase tracking-[0.12em] text-zinc-500">
                    <tr>
                      <th scope="col" className="px-5 py-4 font-semibold">Feature</th>
                      <th scope="col" className="px-5 py-4 font-semibold">YouTube Recap 2026</th>
                      <th scope="col" className="px-5 py-4 font-semibold">Playback Stats (Takeout)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/[0.08] bg-white/[0.02]">
                    {comparisonRows.map((row) => (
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
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-red-300">Build your own recap</p>
              <h2 id="steps-title" className="mt-4 text-balance text-3xl font-bold tracking-tight text-white sm:text-4xl">
                Check your top YouTube channels in 3 steps
              </h2>
            </div>

            <ol className="mt-10 grid gap-4 md:grid-cols-3">
              {steps.map((step, index) => {
                const Icon = step.icon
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
              <FileUploadForm locale="en" surface="guide" exportGuideHref="#steps-title" />
            </div>
          </section>

          <GuideInteractivePreview
            guide="youtube-recap-not-showing"
            locale="en"
            className="mt-20 sm:mt-24"
          />

          <PromoVideoShowcase locale="en" variant="guide" />

          <section aria-labelledby="limits-title" className="mt-20 overflow-hidden rounded-3xl border border-amber-300/15 bg-amber-300/[0.05] sm:mt-24">
            <div className="grid gap-px bg-amber-200/10 lg:grid-cols-[0.82fr_1.18fr]">
              <div className="bg-zinc-950/90 p-7 sm:p-9">
                <TriangleAlert className="h-6 w-6 text-amber-200" aria-hidden="true" />
                <h2 id="limits-title" className="mt-5 text-2xl font-bold tracking-tight text-white sm:text-3xl">
                  Honest boundaries of Google Takeout data
                </h2>
                <p className="mt-4 text-sm leading-7 text-zinc-400 sm:text-base">
                  Playback Stats measures recorded watch events in your exported file—it never invents watch duration or
                  guesses missing history.
                </p>
              </div>
              <div className="bg-zinc-950/90 p-7 sm:p-9">
                <ul className="space-y-3 text-sm leading-6 text-zinc-400">
                  {[
                    "Google Takeout records timestamps, titles, URLs, and channel metadata, but not reliable minutes watched per video.",
                    "Deleted items, Incognito views, and periods when Watch History was paused will not appear in the export.",
                    "Everything stays inside your browser tab—no Google login, API key, or server-side storage.",
                  ].map((item) => (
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
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-red-300">Good to know</p>
              <h2 id="faq-title" className="mt-4 text-balance text-3xl font-bold tracking-tight text-white sm:text-4xl">
                YouTube Recap 2026 FAQ
              </h2>
            </div>
            <div className="mt-10 grid gap-x-10 gap-y-8 md:grid-cols-2">
              {faqs.map((faq) => (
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
                100% browser-only analysis
              </div>
              <h2 id="related-title" className="mt-4 text-2xl font-bold tracking-tight text-white sm:text-3xl">
                See your top channels and repeat videos right now
              </h2>
              <p className="mt-4 max-w-2xl text-sm leading-7 text-zinc-300 sm:text-base">
                Already have your Takeout ZIP or watch-history.json? Open it locally to build your private dashboard and
                shareable YouTube DNA card.
              </p>
              <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
                <Button asChild className="h-11 bg-red-500 font-semibold text-white hover:bg-red-400">
                  <Link href="/?period=2026#upload">
                    Analyze your YouTube history
                    <ArrowRight className="ml-2 h-4 w-4" aria-hidden="true" />
                  </Link>
                </Button>
                <Button asChild variant="outline" className="h-11 border-white/10 bg-white/[0.03] text-white hover:bg-white/[0.08] hover:text-white">
                  <Link href="/guides/how-to-see-most-watched-youtube-channels">Most-watched channels guide</Link>
                </Button>
                <Button asChild variant="outline" className="h-11 border-white/10 bg-white/[0.03] text-white hover:bg-white/[0.08] hover:text-white">
                  <Link href="/guides/how-to-see-most-watched-youtube-videos">Most-watched videos guide</Link>
                </Button>
                <Button asChild variant="outline" className="h-11 border-white/10 bg-white/[0.03] text-white hover:bg-white/[0.08] hover:text-white">
                  <Link href="/guides/youtube-watch-history-json">watch-history.json field guide</Link>
                </Button>
                <Button asChild variant="outline" className="h-11 border-white/10 bg-white/[0.03] text-white hover:bg-white/[0.08] hover:text-white">
                  <Link href="/spotify">Spotify Listening History Analyzer</Link>
                </Button>
              </div>
            </div>
          </section>
        </article>
      </main>

      <PlaybackFooter />
    </div>
  )
}

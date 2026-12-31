import type { Metadata } from "next"
import Link from "next/link"
import {
  ArrowLeft,
  ArrowRight,
  BarChart3,
  CheckCircle2,
  ExternalLink,
  FileDown,
  FileJson2,
  FolderArchive,
  Repeat2,
  ShieldCheck,
  TriangleAlert,
  Video,
} from "lucide-react"

import JsonLd, { buildGuideStructuredData } from "@/components/json-ld"
import PlaybackFooter from "@/components/playback-footer"
import PlaybackHeader from "@/components/playback-header"
import TrackedOutboundLink from "@/components/tracked-outbound-link"
import { Button } from "@/components/ui/button"

export const metadata: Metadata = {
  title: "How to See Your Most-Watched YouTube Videos (Repeat Views) | Playback Stats",
  description:
    "Find the YouTube videos you rewatched the most using Google Takeout and watch-history.json—grouped by video URL locally in your browser.",
  alternates: {
    canonical: "https://playbackstats.com/guides/how-to-see-most-watched-youtube-videos",
  },
  openGraph: {
    type: "article",
    url: "https://playbackstats.com/guides/how-to-see-most-watched-youtube-videos",
    siteName: "Playback Stats",
    title: "How to See Your Most-Watched YouTube Videos (Repeat Views) | Playback Stats",
    description:
      "Count how many times you rewatched your favorite YouTube videos by analyzing Google Takeout watch-history.json privately in your browser.",
    images: [{ url: "/og-youtube.jpg", width: 1200, height: 630, alt: "Most-Watched YouTube Videos Guide" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "How to See Your Most-Watched YouTube Videos (Repeat Views) | Playback Stats",
    description:
      "Rank your most rewatched YouTube videos locally from Google Takeout without uploading your watch history.",
    images: ["/og-youtube.jpg"],
  },
  robots: {
    index: true,
    follow: true,
  },
}

const steps = [
  {
    icon: FileDown,
    title: "Request YouTube history in Google Takeout",
    description:
      "Sign in to Google Takeout, click Deselect all, choose YouTube and YouTube Music, and keep only history selected.",
  },
  {
    icon: FolderArchive,
    title: "Download your Takeout archive",
    description:
      "Save the completed ZIP file to your device. Playback Stats accepts the default Takeout ZIP archive (HTML or JSON) directly, or the extracted watch-history.json / watch-history.html file.",
  },
  {
    icon: FileJson2,
    title: "Import locally on Playback Stats",
    description:
      "Select the Takeout ZIP, watch-history.json, or watch-history.html. The browser parses the file locally without sending anything to a server (JSON is optional for faster parsing and exact UTC timestamps).",
  },
  {
    icon: Repeat2,
    title: "Explore Creators & Replays",
    description:
      "See your most replayed videos ranked by repeat count inside Creators & Replays and Story Recap, alongside top channels, monthly chapters, and viewing hours.",
  },
]

const groupingRules = [
  {
    icon: Video,
    title: "URL-based grouping",
    source: "titleUrl",
    description:
      "Watch events sharing the same YouTube video URL are combined into one entry so repeat watches are counted reliably even if a title changed later.",
  },
  {
    icon: BarChart3,
    title: "Display label",
    source: "title",
    description:
      "The video title from your export labels each ranked video after removing Google’s “Watched ” prefix.",
  },
  {
    icon: Repeat2,
    title: "Event count, not minutes",
    source: "count(events)",
    description:
      "Each recorded watch entry adds one view to that video. Takeout does not include dependable minutes watched per play.",
  },
]

const limitations = [
  "Videos deleted or made private by the creator may lose their title or URL in Google Takeout and cannot be reliably grouped.",
  "YouTube Music plays and Google Ads can be excluded in the dashboard filters, while YouTube Shorts usually appear alongside regular videos because Takeout exports them as standard /watch URLs.",
  "Returning to a paused video across sessions can create multiple history entries depending on how YouTube logged playback.",
  "History recorded while Watch History was paused, in Incognito mode, or removed via auto-delete is absent from the archive.",
]

const faqs = [
  {
    question: "Can YouTube natively show my most-watched videos of all time?",
    answer:
      "No. YouTube’s built-in History page lets you search past views, and annual YouTube Recap only highlights a curated subset of the current year. Exporting Google Takeout is required to rank repeat video views across your full history.",
  },
  {
    question: "Can I see how many times I watched a specific YouTube video?",
    answer:
      "Yes, for videos in your top rankings and any recorded events still present in watch-history.json. Each entry with a matching titleUrl increments that video’s repeat count.",
  },
  {
    question: "Does “most-watched” rank by hours watched or number of plays?",
    answer:
      "Number of recorded watch events (repeat plays). Google Takeout does not provide reliable watch-duration seconds for individual YouTube history entries.",
  },
  {
    question: "Why does a video show up fewer times than I remember?",
    answer:
      "Google only exports records still stored in your account. Auto-delete rules, paused history, Incognito sessions, or watches on another Google profile are excluded.",
  },
  {
    question: "Does Playback Stats upload my watch-history.json file?",
    answer:
      "No. File reading, ZIP extraction, and video ranking happen completely inside your current browser tab.",
  },
]

export default function MostWatchedYouTubeVideosGuide() {
  const structuredData = buildGuideStructuredData({
    url: "https://playbackstats.com/guides/how-to-see-most-watched-youtube-videos",
    headline: "How to See Your Most-Watched YouTube Videos (Repeat Views)",
    description:
      "Find the YouTube videos you rewatched the most using Google Takeout and watch-history.json locally in your browser.",
    breadcrumbs: [
      { name: "Playback Stats", url: "https://playbackstats.com" },
      { name: "Most-Watched YouTube Videos", url: "https://playbackstats.com/guides/how-to-see-most-watched-youtube-videos" },
    ],
    faqs,
  })

  return (
    <div className="dark flex min-h-screen flex-col bg-zinc-950 text-white">
      <JsonLd data={structuredData} />
      <PlaybackHeader
        activePlatform="youtube"
        guideHref="#steps-title"
        currentPath="/guides/how-to-see-most-watched-youtube-videos"
      />

      <main id="main-content" className="flex-1">
        <section className="relative overflow-hidden border-b border-white/[0.07]">
          <div className="pointer-events-none absolute inset-0">
            <div className="absolute left-[-14rem] top-[-16rem] h-[34rem] w-[34rem] rounded-full bg-red-500/10 blur-[110px]" />
            <div className="absolute right-[-12rem] top-[4rem] h-[28rem] w-[28rem] rounded-full bg-rose-400/[0.06] blur-[110px]" />
            <div className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.025)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.025)_1px,transparent_1px)] bg-[size:48px_48px] [mask-image:linear-gradient(to_bottom,black,transparent_88%)]" />
          </div>

          <div className="relative mx-auto w-full max-w-5xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8 lg:py-24">
            <nav aria-label="Breadcrumb">
              <Link
                href="/"
                className="inline-flex items-center gap-2 text-sm text-zinc-500 transition-colors hover:text-white"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                Playback Stats
              </Link>
            </nav>

            <div className="mt-12 max-w-4xl">
              <div className="inline-flex items-center gap-2 rounded-full border border-red-500/25 bg-red-500/10 px-3 py-1.5 text-xs font-medium text-red-200">
                <Repeat2 className="h-3.5 w-3.5" aria-hidden="true" />
                YouTube repeat-views guide
              </div>
              <h1 className="mt-7 text-balance text-4xl font-bold tracking-[-0.04em] text-white sm:text-5xl lg:text-6xl">
                How to see your <span className="text-red-300">most-watched YouTube videos</span>
              </h1>
              <p className="mt-6 max-w-3xl text-base leading-8 text-zinc-400 sm:text-lg">
                YouTube does not offer an all-time “most replayed videos” counter in its interface. By exporting your
                watch history with Google Takeout, Playback Stats groups identical video URLs locally in your browser to
                reveal the videos you returned to most often.
              </p>
            </div>

            <div className="mt-10 rounded-3xl border border-red-500/20 bg-red-500/[0.07] p-6 sm:p-8">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-red-200">Quick answer</p>
              <p className="mt-4 max-w-4xl text-base leading-8 text-zinc-200 sm:text-lg">
                Export your Takeout ZIP or <code className="font-mono text-red-200">watch-history.json</code> from
                Google Takeout and open it locally on Playback Stats to inspect the{" "}
                <strong className="font-medium text-white">Creators &amp; Replays</strong> ledger. Videos are ranked by
                repeat watch events using <code className="font-mono text-red-200">titleUrl</code>—not invented
                watch-time estimates.
              </p>
              <div className="mt-6 flex flex-col gap-3 sm:flex-row">
                <Button asChild className="h-11 bg-red-500 font-semibold text-white hover:bg-red-400">
                  <Link href="/#upload">
                    Analyze your history
                    <ArrowRight className="ml-2 h-4 w-4" aria-hidden="true" />
                  </Link>
                </Button>
                <Button
                  asChild
                  variant="outline"
                  className="h-11 border-white/15 bg-white/[0.05] text-white hover:bg-white/[0.1] hover:text-white"
                >
                  <TrackedOutboundLink
                    href="https://takeout.google.com/"
                    target="_blank"
                    rel="noopener noreferrer"
                    eventName="takeout_outbound_click"
                    eventProps={{ surface: "guide_top_videos_hero", locale: "en" }}
                  >
                    Open Google Takeout
                    <ExternalLink className="ml-2 h-4 w-4" aria-hidden="true" />
                  </TrackedOutboundLink>
                </Button>
              </div>
            </div>
          </div>
        </section>

        <article className="mx-auto w-full max-w-5xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
          <section aria-labelledby="steps-title">
            <div className="max-w-3xl">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-red-300">Step by step</p>
              <h2 id="steps-title" className="mt-4 text-balance text-3xl font-bold tracking-tight text-white sm:text-4xl">
                Rank your most rewatched YouTube videos
              </h2>
            </div>

            <ol className="mt-10 grid gap-4 sm:grid-cols-2">
              {steps.map((step, index) => {
                const Icon = step.icon
                return (
                  <li key={step.title} className="rounded-3xl border border-white/[0.08] bg-white/[0.03] p-6 sm:p-7">
                    <div className="flex items-center justify-between">
                      <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-red-500/[0.12] text-red-300">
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

          <section aria-labelledby="method-title" className="mt-20 sm:mt-24">
            <div className="max-w-3xl">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-red-300">How repeat counts work</p>
              <h2 id="method-title" className="mt-4 text-balance text-3xl font-bold tracking-tight text-white sm:text-4xl">
                How Playback Stats groups repeat video views
              </h2>
            </div>

            <div className="mt-10 grid gap-4 md:grid-cols-3">
              {groupingRules.map((rule) => {
                const Icon = rule.icon
                return (
                  <section key={rule.title} className="rounded-3xl border border-white/[0.08] bg-white/[0.03] p-6">
                    <Icon className="h-5 w-5 text-red-300" aria-hidden="true" />
                    <h3 className="mt-5 font-semibold text-white">{rule.title}</h3>
                    <code className="mt-3 inline-block rounded-lg bg-white/[0.05] px-2.5 py-1.5 font-mono text-xs text-red-200">
                      {rule.source}
                    </code>
                    <p className="mt-4 text-sm leading-7 text-zinc-400">{rule.description}</p>
                  </section>
                )
              })}
            </div>
          </section>

          <section aria-labelledby="limits-title" className="mt-20 overflow-hidden rounded-3xl border border-amber-300/15 bg-amber-300/[0.05] sm:mt-24">
            <div className="grid gap-px bg-amber-200/10 lg:grid-cols-[0.78fr_1.22fr]">
              <div className="bg-zinc-950/90 p-7 sm:p-9">
                <TriangleAlert className="h-6 w-6 text-amber-200" aria-hidden="true" />
                <h2 id="limits-title" className="mt-6 text-2xl font-bold tracking-tight text-white sm:text-3xl">
                  Why some rewatches look different
                </h2>
                <p className="mt-5 text-sm leading-7 text-zinc-400 sm:text-base">
                  Repeat-video rankings reflect only the valid entries exported by Google Takeout.
                </p>
              </div>
              <div className="bg-zinc-950/90 p-7 sm:p-9">
                <ul className="space-y-3 text-sm leading-6 text-zinc-400">
                  {limitations.map((item) => (
                    <li key={item} className="flex items-start gap-3">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-amber-200" aria-hidden="true" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </section>

          <section aria-labelledby="privacy-title" className="mt-20 sm:mt-24">
            <div className="grid overflow-hidden rounded-3xl border border-emerald-400/15 bg-emerald-400/[0.05] lg:grid-cols-[0.82fr_1.18fr]">
              <div className="p-7 sm:p-9">
                <ShieldCheck className="h-7 w-7 text-emerald-300" aria-hidden="true" />
                <h2 id="privacy-title" className="mt-6 text-2xl font-bold tracking-tight text-white sm:text-3xl">
                  Your history stays on your device
                </h2>
              </div>
              <div className="border-t border-emerald-300/10 p-7 lg:border-l lg:border-t-0 sm:p-9">
                <p className="text-sm leading-7 text-zinc-300 sm:text-base">
                  Playback Stats reads your Takeout ZIP or watch-history.json completely inside your browser tab and
                  keeps only compact summaries for the current session. Nothing is uploaded to a server.
                </p>
              </div>
            </div>
          </section>

          <section aria-labelledby="faq-title" className="mt-20 sm:mt-24">
            <div className="max-w-3xl">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-red-300">Good to know</p>
              <h2 id="faq-title" className="mt-4 text-balance text-3xl font-bold tracking-tight text-white sm:text-4xl">
                Most-watched YouTube videos FAQ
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

          <section aria-labelledby="next-title" className="mt-20 sm:mt-24">
            <div className="rounded-3xl border border-red-500/20 bg-gradient-to-br from-red-500/[0.13] via-white/[0.025] to-transparent p-7 sm:p-10">
              <h2 id="next-title" className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
                Discover your top channels and repeat favorites
              </h2>
              <p className="mt-4 max-w-2xl text-sm leading-7 text-zinc-300 sm:text-base">
                Open your Takeout ZIP or watch-history.json to inspect your most-watched videos, top channels, active
                streaks, and peak viewing hours locally.
              </p>
              <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
                <Button asChild className="h-11 bg-red-500 font-semibold text-white hover:bg-red-400">
                  <Link href="/#upload">
                    Analyze watch history
                    <ArrowRight className="ml-2 h-4 w-4" aria-hidden="true" />
                  </Link>
                </Button>
                <Button asChild variant="outline" className="h-11 border-white/10 bg-white/[0.03] text-white hover:bg-white/[0.08] hover:text-white">
                  <Link href="/guides/how-to-see-most-watched-youtube-channels">Most-watched channels guide</Link>
                </Button>
                <Button asChild variant="outline" className="h-11 border-white/10 bg-white/[0.03] text-white hover:bg-white/[0.08] hover:text-white">
                  <Link href="/guides/youtube-recap-not-showing">YouTube Recap not showing fix</Link>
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

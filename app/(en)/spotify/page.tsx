import type { Metadata } from "next"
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
import PlaybackFooter from "@/components/playback-footer"
import PlaybackHeader from "@/components/playback-header"
import SpotifyAnalyzer from "@/components/spotify/spotify-analyzer"
import SpotifyPrivacyLink from "@/components/spotify/spotify-privacy-link"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"

export const metadata: Metadata = {
  title: "Spotify Listening History Analyzer — Lifetime Stats Beyond Wrapped | Playback Stats",
  description:
    "Analyze your Spotify streaming history ZIP or JSON locally—no login required. See lifetime hours listened, past years (2016–2026) beyond Spotify Wrapped, top artists, tracks, and habits.",
  alternates: {
    canonical: "https://playbackstats.com/spotify",
  },
  openGraph: {
    type: "website",
    url: "https://playbackstats.com/spotify",
    siteName: "Playback Stats",
    title: "Spotify Listening History Analyzer — Lifetime Stats Beyond Wrapped | Playback Stats",
    description:
      "Go beyond Spotify Wrapped 2026 without logging in. Turn your Spotify ZIP or JSON history into lifetime hours listened, past-year stats, and private charts in your browser.",
    images: [
      {
        url: "/og-spotify.jpg",
        width: 1200,
        height: 630,
        alt: "Playback Stats Spotify Listening History Analyzer",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Spotify Listening History Analyzer — Lifetime Stats Beyond Wrapped | Playback Stats",
    description:
      "Private, no-login Spotify history analyzer for lifetime listening hours, past years (2016–2026) beyond Wrapped, top artists, and habits.",
    images: ["/og-spotify.jpg"],
  },
  robots: {
    index: true,
    follow: true,
  },
}

const discoveries = [
  {
    icon: Clock3,
    title: "The shape of your time",
    description: "Follow listening hours across months, years, weekdays, and every hour on the clock.",
  },
  {
    icon: BarChart3,
    title: "Favorites with context",
    description: "See artists ranked by time and tracks ranked by qualified 30-second plays.",
  },
  {
    icon: Sparkles,
    title: "A story grounded in data",
    description: "Get concise local insights about your rhythm, discovery mix, streaks, and repeat favorites.",
  },
  {
    icon: HeartPulse,
    title: "How you listen",
    description: "Extended exports reveal skip, shuffle, offline, platform, and natural-ending patterns.",
  },
]

const analysisDetails = [
  {
    title: "Listening time and trends",
    description:
      "Sum Spotify's ms_played values into total hours, active days, monthly and yearly timelines, weekdays, and hours of the day.",
  },
  {
    title: "Artists, tracks, and repeats",
    description:
      "Rank artists by listening time and tracks by qualified plays, while showing variety, repeat behavior, and each top artist's share.",
  },
  {
    title: "Extended-history behavior",
    description:
      "When those fields exist, compare platform use, skips, shuffle listening, offline playback, and tracks played to their natural end.",
  },
]

const exportSteps = [
  {
    title: "Request your data",
    description: "Open Spotify Account Privacy and request Extended Streaming History for the fullest analysis.",
  },
  {
    title: "Download your export",
    description: "When Spotify emails the archive, save the ZIP file on your device—no unzipping required, though unzipped folders also work.",
  },
  {
    title: "Choose the ZIP or history files",
    description: "Drop my_spotify_data.zip directly, select your Streaming_History_Audio_*.json files, or choose the unzipped Account Data folder.",
  },
  {
    title: "Explore locally",
    description: "The browser keeps only safe listening fields in memory and builds your dashboard in this tab.",
  },
]

const faqs = [
  {
    question: "Can I see Spotify stats without logging in?",
    answer:
      "Yes. Playback Stats does not require a login or connect to your Spotify account. You only sign in to Spotify separately when requesting your data export, then analyze the downloaded ZIP or JSON files locally here.",
  },
  {
    question: "How is this different from Spotify Wrapped 2026?",
    answer:
      "Spotify Wrapped 2026 highlights roughly January through mid-November inside the Spotify mobile app and hides previous years' story slideshows once a new cycle begins. Playback Stats analyzes your own export locally any day of the year so you can inspect lifetime hours listened, revisit any past year (2016–2026), and see skip, shuffle, and repeat habits.",
  },
  {
    question: "Can I see my total lifetime hours listened on Spotify?",
    answer:
      "Yes. Requesting Extended Streaming History gives you exact milliseconds played (ms_played) for every music stream since your account opened. Playback Stats sums those records locally into lifetime hours and days listened—or filters them down to any single year—free and without connecting your account.",
  },
  {
    question: "Does my Spotify data get uploaded?",
    answer:
      "No. JSON parsing and analysis happen inside this browser tab. There is no file-upload API, account connection, or server-side storage. If you choose to play a track, your browser then connects directly to Spotify's official embedded player for that track.",
  },
  {
    question: "Which export should I use?",
    answer:
      "Extended Streaming History is recommended because it covers the lifetime of your account and includes album, platform, skip, shuffle, and offline fields. Standard music history is supported as a smaller fallback.",
  },
  {
    question: "Should I select Technical Log Information?",
    answer:
      "No. Technical logs contain device, network, authentication, and diagnostic events, not the listening history needed here. The folder picker automatically skips them when possible.",
  },
  {
    question: "Why are plays marked 30s+?",
    answer:
      "The dashboard uses a transparent 30-second threshold for its qualified-play rankings. Total listening hours still include every music listening event in the import.",
  },
  {
    question: "Are podcasts and audiobooks included?",
    answer:
      "No. This is a music-history analyzer. Podcast episodes and audiobook chapters use different fields in Spotify exports, so the parser excludes them instead of mixing spoken audio into artist and track rankings.",
  },
  {
    question: "What if I import both standard and extended history?",
    answer:
      "The analyzer prefers the richer extended records and omits standard-history records that fall inside the same covered date range. Standard records outside that range can still extend the timeline.",
  },
  {
    question: "How far back will my Spotify stats go?",
    answer:
      "The dashboard covers every valid music record in the files you select. Extended Streaming History is designed to cover the lifetime of your account, while the standard account-data export usually provides a smaller history.",
  },
  {
    question: "What happens to my Spotify stats when I refresh?",
    answer:
      "The selected files and generated dashboard stay in this browser tab's memory only. Refreshing or closing the tab clears them, so you can select the export again whenever you want to rebuild the analysis.",
  },
  {
    question: "Can I preview tracks from my history?",
    answer:
      "Extended Streaming History includes Spotify Track URIs. When one is available, the dashboard can open Spotify's official player after you click Play. Playback length and availability depend on Spotify, your region, browser, and Spotify session. Standard history has no Track URI, so it uses a Spotify search link instead.",
  },
]

export default function SpotifyPage() {
  const structuredData = [
    {
      "@context": "https://schema.org",
      "@type": "WebApplication",
      name: "Playback Stats — Spotify Listening History Analyzer",
      url: "https://playbackstats.com/spotify",
      applicationCategory: "UtilitiesApplication",
      operatingSystem: "Any",
      description:
        "Analyze your Spotify streaming history ZIP or JSON locally—no login required. See lifetime hours listened, past years (2016–2026) beyond Spotify Wrapped, top artists, tracks, and habits.",
      offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
    },
    {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: faqs.map((item) => ({
        "@type": "Question",
        name: item.question,
        acceptedAnswer: { "@type": "Answer", text: item.answer },
      })),
    },
  ]

  return (
    <div className="dark min-h-screen bg-zinc-950 text-white">
      <JsonLd data={structuredData} />
      <PlaybackHeader activePlatform="spotify" guideHref="#how-to-export" />

      <main id="main-content">
        <SpotifyAnalyzer />

        <section className="border-b border-white/[0.07] py-20 sm:py-24" aria-labelledby="discover-title">
          <div className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#4ade80]">Inside your history</p>
              <h2 id="discover-title" className="mt-4 text-3xl font-bold tracking-tight sm:text-4xl">
                Spotify listening stats, with context
              </h2>
              <p className="mt-4 text-base leading-7 text-zinc-400">
                Spotify&apos;s streaming-history export is a timeline of playback events. This analyzer turns those records into listening patterns you can scan, compare, and understand.
              </p>
            </div>

            <div className="mt-10 grid gap-4 sm:grid-cols-2">
              {discoveries.map((item) => {
                const Icon = item.icon
                return (
                  <Card key={item.title} className="border-white/10 bg-white/[0.035] text-white">
                    <CardHeader className="pb-3">
                      <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#1DB954]/[0.12] text-[#4ade80]">
                        <Icon className="h-5 w-5" aria-hidden="true" />
                      </span>
                      <CardTitle className="pt-4 text-lg">{item.title}</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <p className="text-sm leading-6 text-zinc-400">{item.description}</p>
                    </CardContent>
                  </Card>
                )
              })}
            </div>

            <article
              aria-labelledby="spotify-analysis-method-title"
              className="mt-4 rounded-3xl border border-white/10 bg-zinc-950/70 p-6 sm:p-8"
            >
              <div className="max-w-3xl">
                <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#4ade80]">How the analysis works</p>
                <h3 id="spotify-analysis-method-title" className="mt-4 text-2xl font-bold tracking-tight sm:text-3xl">
                  What this Spotify history analyzer calculates
                </h3>
                <p className="mt-4 text-sm leading-7 text-zinc-400 sm:text-base">
                  Playback Stats reads recognized music records from Standard Streaming History or Extended Streaming History. It uses Spotify&apos;s own timestamps and milliseconds played, keeps the analysis in memory, and separates total listening time from qualified plays of at least 30 seconds.
                </p>
              </div>

              <dl className="mt-8 grid gap-3 md:grid-cols-3">
                {analysisDetails.map((item) => (
                  <div key={item.title} className="rounded-2xl bg-white/[0.04] p-5 ring-1 ring-inset ring-white/[0.06]">
                    <dt className="font-semibold text-white">{item.title}</dt>
                    <dd className="mt-2 text-sm leading-6 text-zinc-400">{item.description}</dd>
                  </div>
                ))}
              </dl>

              <p className="mt-4 rounded-2xl border border-[#1DB954]/15 bg-[#1DB954]/[0.06] p-5 text-sm leading-6 text-zinc-400">
                Podcast episodes and audiobook chapters are intentionally excluded so music rankings stay comparable. Behavior metrics appear only when the selected export actually contains those extended fields.
              </p>
            </article>
          </div>
        </section>

        <section id="how-to-export" className="scroll-mt-20 border-b border-white/[0.07] py-20 sm:py-24">
          <div className="mx-auto grid w-full max-w-7xl gap-12 px-4 sm:px-6 lg:grid-cols-[0.8fr_1.2fr] lg:px-8">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#4ade80]">Bring your own data</p>
              <h2 className="mt-4 text-3xl font-bold tracking-tight sm:text-4xl">How to export Spotify history</h2>
              <p className="mt-5 text-base leading-7 text-zinc-400">
                Extended Streaming History covers every stream since your account opened (2016–2026 and earlier), going far beyond Spotify Wrapped or the smaller 1-year Account Data package.
              </p>
              <div className="mt-7 flex flex-col gap-3 sm:flex-row lg:flex-col lg:items-start">
                <SpotifyPrivacyLink surface="export_steps" />
                <Link
                  href="/guides/spotify-extended-streaming-history"
                  className="inline-flex items-center text-sm font-medium text-[#4ade80] underline-offset-4 hover:text-emerald-300 hover:underline"
                >
                  Step-by-step guide: How to request &amp; download Spotify Extended Streaming History
                  <ArrowUpRight className="ml-1.5 h-3.5 w-3.5" aria-hidden="true" />
                </Link>
                <Link
                  href="/guides/how-to-see-old-spotify-wrapped"
                  className="inline-flex items-center text-sm font-medium text-zinc-300 underline-offset-4 hover:text-white hover:underline"
                >
                  How to see old Spotify Wrapped (2025, 2024, 2023 &amp; all-time)
                  <ArrowUpRight className="ml-1.5 h-3.5 w-3.5" aria-hidden="true" />
                </Link>
                <Link
                  href="/guides/how-to-see-spotify-hours-listened"
                  className="inline-flex items-center text-sm font-medium text-zinc-300 underline-offset-4 hover:text-white hover:underline"
                >
                  How to see total hours listened on Spotify (free)
                  <ArrowUpRight className="ml-1.5 h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>
            </div>

            <ol className="grid gap-3 sm:grid-cols-2">
              {exportSteps.map((step, index) => (
                <li key={step.title} className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
                  <span className="font-mono text-xs font-semibold text-[#4ade80]">0{index + 1}</span>
                  <h3 className="mt-4 font-semibold text-white">{step.title}</h3>
                  <p className="mt-2 text-sm leading-6 text-zinc-400">{step.description}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section className="border-b border-white/[0.07] py-20 sm:py-24" aria-labelledby="privacy-title">
          <div className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="grid overflow-hidden rounded-3xl border border-[#1DB954]/20 bg-gradient-to-br from-[#1DB954]/[0.12] via-white/[0.03] to-transparent lg:grid-cols-[1fr_0.9fr]">
              <div className="p-7 sm:p-10">
                <ShieldCheck className="h-7 w-7 text-[#4ade80]" aria-hidden="true" />
                <h2 id="privacy-title" className="mt-6 text-2xl font-bold tracking-tight sm:text-3xl">
                  Personal data should stay personal
                </h2>
                <p className="mt-4 max-w-xl text-sm leading-7 text-zinc-300">
                  The parser allowlists only listening fields. It never keeps IP addresses, usernames, country codes, search queries, user agents, or technical-log payloads.
                </p>
              </div>
              <div className="grid gap-px border-t border-white/10 bg-white/10 sm:grid-cols-3 lg:grid-cols-1 lg:border-l lg:border-t-0">
                {[
                  ["Browser only", "No upload endpoint"],
                  ["Memory only", "Refresh to clear"],
                  ["Open source", "Inspect every rule"],
                ].map(([title, detail]) => (
                  <div key={title} className="bg-zinc-950/85 p-5 sm:p-6">
                    <p className="text-sm font-semibold text-white">{title}</p>
                    <p className="mt-1 text-xs text-zinc-500">{detail}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        <FreeVsPlusSection locale="en" platform="spotify" />

        <section className="py-20 sm:py-24" aria-labelledby="spotify-faq-title">
          <div className="mx-auto w-full max-w-4xl px-4 sm:px-6 lg:px-8">
            <div className="text-center">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#4ade80]">Good to know</p>
              <h2 id="spotify-faq-title" className="mt-4 text-3xl font-bold tracking-tight sm:text-4xl">
                Spotify listening history analyzer FAQ
              </h2>
            </div>
            <div className="mt-10 space-y-3">
              {faqs.map((faq) => (
                <Card key={faq.question} className="border-white/10 bg-white/[0.03] text-white">
                  <CardContent className="p-5 sm:p-6">
                    <h3 className="font-semibold">{faq.question}</h3>
                    <p className="mt-2 text-sm leading-6 text-zinc-400">{faq.answer}</p>
                  </CardContent>
                </Card>
              ))}
            </div>

            <div className="mt-14 flex flex-col items-start justify-between gap-4 rounded-3xl border border-red-500/20 bg-red-500/[0.06] p-6 sm:flex-row sm:items-center sm:p-7">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-red-300">YouTube</p>
                <p className="mt-1.5 text-base font-semibold text-white">
                  Also want your YouTube watch history stats and top channels?
                </p>
              </div>
              <div className="flex flex-wrap gap-3">
                <Button asChild className="bg-red-500 font-semibold text-white hover:bg-red-400">
                  <Link href="/">
                    YouTube Analyzer
                    <ArrowUpRight className="ml-1.5 h-4 w-4" aria-hidden="true" />
                  </Link>
                </Button>
                <Button asChild variant="outline" className="border-white/15 bg-white/[0.04] text-white hover:bg-white/10 hover:text-white">
                  <Link href="/guides/how-to-see-most-watched-youtube-channels">
                    Top channels guide
                  </Link>
                </Button>
              </div>
            </div>
          </div>
        </section>
      </main>

      <PlaybackFooter />
    </div>
  )
}

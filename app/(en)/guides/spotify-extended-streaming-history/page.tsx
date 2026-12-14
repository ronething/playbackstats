import type { Metadata } from "next"
import Link from "next/link"
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Clock3,
  FileDown,
  FileJson2,
  FolderArchive,
  Headphones,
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
import {
  getSpotifyGuideAlternateLinks,
  getSpotifyGuideLanguageAlternates,
} from "@/lib/localized-spotify-guides"

export const metadata: Metadata = {
  title: "How to Request, Download & Analyze Spotify Extended Streaming History (2026) | Playback Stats",
  description:
    "Step-by-step guide to requesting Spotify Extended Streaming History (my_spotify_data.zip), what it unlocks beyond Spotify Wrapped 2026, and analyzing the ZIP or JSON locally.",
  alternates: {
    canonical: "https://playbackstats.com/guides/spotify-extended-streaming-history",
    languages: getSpotifyGuideLanguageAlternates("spotify-extended-streaming-history"),
  },
  openGraph: {
    type: "article",
    url: "https://playbackstats.com/guides/spotify-extended-streaming-history",
    siteName: "Playback Stats",
    locale: "en_US",
    alternateLocale: ["de_DE", "fr_FR", "es_ES", "ja_JP"],
    title: "How to Request, Download & Analyze Spotify Extended Streaming History (2026) | Playback Stats",
    description:
      "Request Spotify Extended Streaming History, drop my_spotify_data.zip directly without unzipping, and explore lifetime listening hours, past years, and habits locally.",
    images: [{ url: "/og-spotify.jpg", width: 1200, height: 630, alt: "Spotify Extended Streaming History Guide" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "How to Request, Download & Analyze Spotify Extended Streaming History (2026) | Playback Stats",
    description:
      "Request Spotify Extended Streaming History and drop my_spotify_data.zip directly into your browser—no login or server upload.",
    images: ["/og-spotify.jpg"],
  },
  robots: {
    index: true,
    follow: true,
  },
}

const exportSteps = [
  {
    icon: FileDown,
    title: "Open Spotify Account Privacy",
    description:
      "Sign in at spotify.com/account/privacy, scroll to Download your data, and check Extended streaming history. Leave Technical log information unchecked.",
  },
  {
    icon: Clock3,
    title: "Confirm the request email",
    description:
      "Spotify sends a confirmation email right away—click Confirm so preparation starts. Extended exports usually arrive within days, though Spotify notes it can take up to 30 days.",
  },
  {
    icon: FolderArchive,
    title: "Download my_spotify_data.zip",
    description:
      "When Spotify emails your download link, save my_spotify_data.zip to your computer or phone. No unzipping is required—Playback Stats reads the ZIP directly, though unzipped Streaming_History_Audio_*.json files also work.",
  },
  {
    icon: Headphones,
    title: "Drop the ZIP in the local analyzer",
    description:
      "Select my_spotify_data.zip, individual Streaming_History_Audio_*.json files, or the unzipped folder in the analyzer at the top of this page. Everything runs locally in your browser tab.",
  },
]

const comparisonRows = [
  {
    dimension: "History span",
    extended: "Full lifetime of your Spotify account",
    standard: "Typically the past ~1 year (Account data)",
    wrapped: "Curated highlight window for the current year",
  },
  {
    dimension: "File names",
    extended: "Streaming_History_Audio_YYYY-YYYY_N.json",
    standard: "StreamingHistory_music_N.json",
    wrapped: "In-app story cards (no JSON export)",
  },
  {
    dimension: "Behavior metrics",
    extended: "Includes skip, shuffle, offline, platform, and reason_end",
    standard: "Only endTime, artistName, trackName, and msPlayed",
    wrapped: "High-level summary cards only",
  },
  {
    dimension: "Track playback links",
    extended: "Includes spotify_track_uri for exact track embeds",
    standard: "No track URI (uses search link fallback)",
    wrapped: "Official Wrapped playlist in Spotify",
  },
]

const keptFields = [
  "Timestamps (ts) and listening duration (ms_played) for exact hours, streaks, and year comparisons",
  "Track, artist, and album metadata plus spotify_track_uri for optional user-initiated Spotify embeds",
  "Playback flags (skipped, shuffle, offline, platform, reason_end) to summarize listening habits",
]

const ignoredFields = [
  "IP addresses, user agents, and country codes are discarded during local parsing",
  "Podcast episodes and audiobook chapters are excluded so music rankings remain comparable",
  "Technical log files, search queries, and account identifiers are never read into the dashboard",
]

const faqs = [
  {
    question: "How long does Spotify Extended Streaming History take to arrive?",
    answer:
      "Spotify states it can take up to 30 days to prepare Extended Streaming History, though many requests arrive within a few days. Make sure you click the confirmation link Spotify emails right after you submit the request.",
  },
  {
    question: "Should I check Account Data or Extended Streaming History?",
    answer:
      "Choose Extended Streaming History for lifetime stats, album rankings, track URIs, and skip/shuffle/platform breakdowns. You can also request Account Data if you want a faster 1-year export first—Playback Stats reads both and deduplicates overlaps.",
  },
  {
    question: "How is this different from Spotify Wrapped 2026?",
    answer:
      "Spotify Wrapped highlights one year inside the Spotify app. Extended Streaming History lets you inspect any year, compare periods, and view lifetime artist hours and qualified 30-second track plays whenever you want.",
  },
  {
    question: "Why does Playback Stats separate listening hours from 30s+ qualified plays?",
    answer:
      "Total listening time counts every millisecond played, including quick skips. Qualified plays require at least 30 seconds so track rankings reflect songs you actually listened to rather than accidental taps.",
  },
  {
    question: "Should I check “Technical log information” when requesting my data?",
    answer:
      "No. Technical logs add huge diagnostic files that Playback Stats does not use. Leaving that option unchecked keeps your download smaller and faster.",
  },
  {
    question: "Do I need to unzip my_spotify_data.zip first?",
    answer:
      "No. Playback Stats extracts Streaming_History_Audio_*.json directly from my_spotify_data.zip inside your browser tab, skipping technical logs and non-music files automatically. If you already unzipped the export, you can also select the JSON files or folder directly.",
  },
  {
    question: "Does Playback Stats upload my Spotify files or connect to my account?",
    answer:
      "No. Parsing and dashboard generation happen solely in your browser tab’s memory, and refreshing or closing the tab clears the dataset.",
  },
]

export default function SpotifyExtendedStreamingHistoryGuide() {
  const alternateLinks = getSpotifyGuideAlternateLinks("spotify-extended-streaming-history", "en")
  const structuredData = buildGuideStructuredData({
    url: "https://playbackstats.com/guides/spotify-extended-streaming-history",
    headline: "How to Export & Analyze Spotify Extended Streaming History",
    description:
      "Request Spotify Extended Streaming History (Streaming_History_Audio_*.json) and analyze it privately in your browser.",
    imagePath: "/og-spotify.jpg",
    breadcrumbs: [
      { name: "Spotify Analyzer", url: "https://playbackstats.com/spotify" },
      {
        name: "Spotify Extended Streaming History",
        url: "https://playbackstats.com/guides/spotify-extended-streaming-history",
      },
    ],
    faqs,
  })

  return (
    <div className="dark flex min-h-screen flex-col bg-zinc-950 text-white">
      <JsonLd data={structuredData} />
      <PlaybackHeader
        activePlatform="spotify"
        guideHref="#steps-title"
        currentPath="/guides/spotify-extended-streaming-history"
      />

      <main id="main-content" className="flex-1">
        <section className="relative overflow-hidden border-b border-white/[0.07]">
          <div className="pointer-events-none absolute inset-0">
            <div className="absolute left-[-14rem] top-[-16rem] h-[34rem] w-[34rem] rounded-full bg-[#1DB954]/10 blur-[110px]" />
            <div className="absolute right-[-12rem] top-[4rem] h-[28rem] w-[28rem] rounded-full bg-emerald-400/[0.06] blur-[110px]" />
            <div className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.025)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.025)_1px,transparent_1px)] bg-[size:48px_48px] [mask-image:linear-gradient(to_bottom,black,transparent_88%)]" />
          </div>

          <div className="relative mx-auto w-full max-w-5xl px-4 py-7 sm:px-6 sm:py-16 lg:px-8 lg:py-20">
            <nav aria-label="Breadcrumb" className="flex flex-wrap items-center justify-between gap-4">
              <Link
                href="/spotify"
                className="inline-flex items-center gap-2 text-sm text-zinc-500 transition-colors hover:text-white"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                Spotify Analyzer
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
                <FileJson2 className="h-3.5 w-3.5" aria-hidden="true" />
                Spotify data export guide
              </div>
              <h1 className="mt-5 text-balance text-4xl font-bold tracking-[-0.04em] text-white sm:mt-7 sm:text-5xl lg:text-6xl">
                How to export &amp; analyze <span className="text-[#4ade80]">Spotify Extended Streaming History</span>
              </h1>
              <p className="mt-5 max-w-3xl text-base leading-8 text-zinc-400 sm:mt-6 sm:text-lg">
                Want lifetime Spotify listening stats beyond Spotify Wrapped? Spotify’s Extended Streaming History export
                gives you every audio stream since your account began—and Playback Stats analyzes those JSON files
                privately inside your browser without connecting to your Spotify account.
              </p>
            </div>

            <div className="mt-6 grid gap-5 rounded-3xl border border-[#1DB954]/25 bg-[#1DB954]/[0.07] p-5 sm:mt-10 sm:gap-6 sm:p-8 lg:grid-cols-[1.05fr_0.95fr] lg:items-center lg:gap-8">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#4ade80]">Quick answer</p>
                <p className="mt-4 text-base leading-8 text-zinc-200 sm:text-lg">
                  Request <strong className="font-medium text-white">Extended streaming history</strong> on Spotify’s
                  Account Privacy page, confirm the email, and drop{" "}
                  <code className="font-mono text-[#4ade80]">my_spotify_data.zip</code> into the local analyzer to see
                  lifetime hours listened, past years, and playback habits without logging in.
                </p>
                <div className="mt-5 rounded-2xl border border-white/10 bg-zinc-950/60 px-4 py-3 text-xs leading-6 text-zinc-300">
                  <span className="font-semibold text-[#4ade80]">No unzipping needed:</span> Drop{" "}
                  <code className="font-mono text-zinc-100">my_spotify_data.zip</code> directly, or select unzipped{" "}
                  <code className="font-mono text-zinc-100">Streaming_History_Audio_*.json</code> files or folders.
                </div>
                <SpotifyGuideActions
                  guide="spotify-extended-streaming-history"
                  openPrivacyLabel="Open Spotify Account Privacy"
                  secondaryHref="#steps-title"
                  secondaryLabel="See 4-step export guide"
                  samplePeriod="2026"
                  sampleLabel="Try 2026 sample"
                />
              </div>

              <div
                id="guide-upload"
                className="scroll-mt-24 rounded-[1.75rem] border border-white/10 bg-zinc-950/80 p-3 shadow-2xl shadow-black/30 sm:p-4"
              >
                <SpotifyGuideInlineUpload guide="spotify-extended-streaming-history" />
              </div>
            </div>
          </div>
        </section>

        <article className="mx-auto w-full max-w-5xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
          <section aria-labelledby="steps-title">
            <div className="max-w-3xl">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#4ade80]">Step by step</p>
              <h2 id="steps-title" className="mt-4 text-balance text-3xl font-bold tracking-tight text-white sm:text-4xl">
                Request and import your Extended Streaming History
              </h2>
            </div>

            <ol className="mt-10 grid gap-4 sm:grid-cols-2">
              {exportSteps.map((step, index) => {
                const Icon = step.icon
                return (
                  <li key={step.title} className="rounded-3xl border border-white/[0.08] bg-white/[0.03] p-6 sm:p-7">
                    <div className="flex items-center justify-between">
                      <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#1DB954]/[0.12] text-[#4ade80]">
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

          <SpotifyGuidePreview
            guide="spotify-extended-streaming-history"
            defaultPeriod="2026"
            className="mt-20 scroll-mt-24 sm:mt-24"
          />

          <section aria-labelledby="compare-title" className="mt-20 sm:mt-24">
            <div className="max-w-3xl">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#4ade80]">Export comparison</p>
              <h2 id="compare-title" className="mt-4 text-balance text-3xl font-bold tracking-tight text-white sm:text-4xl">
                Extended Streaming History vs. Account Data vs. Wrapped
              </h2>
            </div>

            <div className="mt-10 overflow-hidden rounded-3xl border border-white/10">
              <div
                role="region"
                aria-label="Comparison of Spotify Extended Streaming History, Account Data, and Spotify Wrapped"
                tabIndex={0}
                className="overflow-x-auto"
              >
                <table className="w-full min-w-[720px] border-collapse text-left text-sm">
                  <caption className="sr-only">
                    Comparison of Spotify Extended Streaming History, Standard Account Data, and Spotify Wrapped
                  </caption>
                  <thead className="bg-white/[0.05] text-xs uppercase tracking-[0.12em] text-zinc-500">
                    <tr>
                      <th scope="col" className="px-5 py-4 font-semibold">Aspect</th>
                      <th scope="col" className="px-5 py-4 font-semibold">Extended Streaming History</th>
                      <th scope="col" className="px-5 py-4 font-semibold">Standard Account Data</th>
                      <th scope="col" className="px-5 py-4 font-semibold">Spotify Wrapped</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/[0.08] bg-white/[0.02]">
                    {comparisonRows.map((row) => (
                      <tr key={row.dimension} className="align-top">
                        <th scope="row" className="px-5 py-5 font-semibold text-white">{row.dimension}</th>
                        <td className="px-5 py-5 leading-6 text-zinc-200">{row.extended}</td>
                        <td className="px-5 py-5 leading-6 text-zinc-400">{row.standard}</td>
                        <td className="px-5 py-5 leading-6 text-zinc-400">{row.wrapped}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </section>

          <section aria-labelledby="privacy-fields-title" className="mt-20 overflow-hidden rounded-3xl border border-[#1DB954]/20 bg-[#1DB954]/[0.05] sm:mt-24">
            <div className="grid gap-px bg-white/10 lg:grid-cols-2">
              <div className="bg-zinc-950/90 p-7 sm:p-9">
                <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-[#4ade80]">
                  <Sparkles className="h-4 w-4" aria-hidden="true" />
                  Fields analyzed locally
                </div>
                <h2 id="privacy-fields-title" className="mt-4 text-2xl font-bold tracking-tight text-white">
                  What Playback Stats reads
                </h2>
                <ul className="mt-5 space-y-3 text-sm leading-6 text-zinc-300">
                  {keptFields.map((item) => (
                    <li key={item} className="flex items-start gap-3">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#4ade80]" aria-hidden="true" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="bg-zinc-950/90 p-7 sm:p-9">
                <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-amber-200">
                  <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                  Privacy allowlist
                </div>
                <h3 className="mt-4 text-2xl font-bold tracking-tight text-white">What is ignored</h3>
                <ul className="mt-5 space-y-3 text-sm leading-6 text-zinc-400">
                  {ignoredFields.map((item) => (
                    <li key={item} className="flex items-start gap-3">
                      <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-200" aria-hidden="true" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </section>

          <section aria-labelledby="faq-title" className="mt-20 sm:mt-24">
            <div className="max-w-3xl">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#4ade80]">Good to know</p>
              <h2 id="faq-title" className="mt-4 text-balance text-3xl font-bold tracking-tight text-white sm:text-4xl">
                Spotify Extended Streaming History FAQ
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
            <div className="rounded-3xl border border-[#1DB954]/25 bg-gradient-to-br from-[#1DB954]/[0.13] via-white/[0.025] to-transparent p-7 sm:p-10">
              <h2 id="next-title" className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
                Explore your lifetime Spotify stats locally
              </h2>
              <p className="mt-4 max-w-2xl text-sm leading-7 text-zinc-300 sm:text-base">
                Drop your <code className="font-mono text-[#4ade80]">my_spotify_data.zip</code> archive, unzipped folder,
                or <code className="font-mono text-[#4ade80]">Streaming_History_Audio_*.json</code> files into the Spotify
                analyzer to compare years, inspect listening heatmaps, and generate a local Spotify DNA card.
              </p>
              <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
                <Button asChild className="h-11 bg-[#1DB954] font-semibold text-zinc-950 hover:bg-[#1ed760]">
                  <Link href="/spotify">
                    Open Spotify Analyzer
                    <ArrowRight className="ml-2 h-4 w-4" aria-hidden="true" />
                  </Link>
                </Button>
                <Button asChild variant="outline" className="h-11 border-white/10 bg-white/[0.03] text-white hover:bg-white/[0.08] hover:text-white">
                  <Link href="/guides/how-to-see-old-spotify-wrapped">See old Spotify Wrapped guide</Link>
                </Button>
                <Button asChild variant="outline" className="h-11 border-white/10 bg-white/[0.03] text-white hover:bg-white/[0.08] hover:text-white">
                  <Link href="/guides/how-to-see-spotify-hours-listened">Total Spotify hours guide</Link>
                </Button>
                <Button asChild variant="outline" className="h-11 border-white/10 bg-white/[0.03] text-white hover:bg-white/[0.08] hover:text-white">
                  <Link href="/">YouTube Watch History Analyzer</Link>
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

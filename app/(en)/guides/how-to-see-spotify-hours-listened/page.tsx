import type { Metadata } from "next"
import Link from "next/link"
import {
  ArrowLeft,
  ArrowRight,
  BarChart3,
  CheckCircle2,
  Clock3,
  FileDown,
  FolderArchive,
  Headphones,
  HeartPulse,
  ShieldCheck,
  Sparkles,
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

export const metadata: Metadata = {
  title: "How to See Total Hours & Minutes Listened on Spotify (All-Time, Free) | Playback Stats",
  description:
    "Check your exact all-time Spotify hours and minutes listened without logging in or paying for stats.fm Plus. Sum ms_played from Extended Streaming History privately in your browser.",
  alternates: {
    canonical: "https://playbackstats.com/guides/how-to-see-spotify-hours-listened",
  },
  openGraph: {
    type: "article",
    url: "https://playbackstats.com/guides/how-to-see-spotify-hours-listened",
    siteName: "Playback Stats",
    title: "How to See Total Hours & Minutes Listened on Spotify (All-Time, Free) | Playback Stats",
    description:
      "Calculate your exact lifetime Spotify listening hours, monthly curves, and 30s+ qualified plays locally from Extended Streaming History—free and without connecting your account.",
    images: [{ url: "/og-spotify.jpg", width: 1200, height: 630, alt: "How to See Total Spotify Hours Listened Guide" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "How to See Total Hours & Minutes Listened on Spotify (All-Time, Free) | Playback Stats",
    description:
      "Free, no-login way to calculate exact all-time Spotify hours and minutes listened from Extended Streaming History.",
    images: ["/og-spotify.jpg"],
  },
  robots: {
    index: true,
    follow: true,
  },
}

const methodComparison = [
  {
    tool: "Spotify Wrapped",
    allTimeHours: "No — only Jan–mid-Nov of the current year",
    loginRequired: "In-app (mobile only)",
    cost: "Free",
    depth: "Single annual highlight card; no custom date or all-time breakdown",
  },
  {
    tool: "OAuth web stats (e.g. statsforspotify)",
    allTimeHours: "No — Spotify’s Web API does not expose lifetime ms_played",
    loginRequired: "Yes (Spotify OAuth)",
    cost: "Free",
    depth: "Top artists/tracks over 4 weeks, 6 months, or API long-term without total hours",
  },
  {
    tool: "stats.fm (Spotistats)",
    allTimeHours: "Yes, after importing Extended Streaming History",
    loginRequired: "Yes (Spotify login + server upload)",
    cost: "Paid Plus required for history import",
    depth: "Lifetime hours, stream counts, and real-time sync in mobile/web app",
  },
  {
    tool: "Playback Stats (local browser)",
    allTimeHours: "Yes — exact ms_played sum across all time or any year",
    loginRequired: "No login, no server upload",
    cost: "Free core analytics (optional one-time Plus extras)",
    depth: "Lifetime hours, yearly & monthly timelines, 7×24 clock, 30s+ plays, skip/shuffle/device stats",
  },
]

const metricCards = [
  {
    icon: Clock3,
    title: "Total listening hours & days",
    field: "ms_played",
    description:
      "Every music stream in your Spotify export records exact milliseconds played. Playback Stats sums them into total hours, equivalent full days, active days, and average minutes per active day.",
  },
  {
    icon: BarChart3,
    title: "30s+ qualified plays vs. raw events",
    field: "ms_played >= 30,000",
    description:
      "Total hours count every millisecond you listened, while track play counts apply a transparent 30-second threshold so accidental taps and instant skips never distort your top tracks.",
  },
  {
    icon: HeartPulse,
    title: "Per-year, monthly & skip context",
    field: "ts · skipped · platform",
    description:
      "Filter total hours by All time, Latest 12 months, or any single calendar year, and pair them with your 7×24 listening heatmap, skip rate, shuffle share, and top devices.",
  },
]

const steps = [
  {
    icon: FileDown,
    title: "Request Extended Streaming History",
    description:
      "Visit Spotify Account Privacy, check Extended streaming history (leave Technical log information unchecked), and confirm the request email Spotify sends.",
  },
  {
    icon: FolderArchive,
    title: "Download my_spotify_data.zip",
    description:
      "Save the ZIP archive when Spotify emails your download link. You do not need to unzip it—Playback Stats reads Streaming_History_Audio_*.json straight from the ZIP.",
  },
  {
    icon: Headphones,
    title: "Drop the ZIP for instant totals",
    description:
      "Import the ZIP in the analyzer at the top of this page to calculate lifetime hours, days listened, top artists by time, and yearly breakdowns locally in seconds—with zero server upload.",
  },
]

const faqs = [
  {
    question: "Does Spotify show your total all-time hours listened in the app?",
    answer:
      "No. Spotify does not display a lifetime listening counter on your profile, and Spotify Wrapped only reveals your minutes listened for roughly January through mid-November of the current year.",
  },
  {
    question: "Why can’t “Log in with Spotify” websites show exact all-time listening hours?",
    answer:
      "Spotify’s public Web API only exposes top artists/tracks over broad timeframes and your 50 most recently played tracks. It never returns historical ms_played logs, so only your official Extended Streaming History export contains exact lifetime hours.",
  },
  {
    question: "Do I have to pay for stats.fm Plus to see my lifetime Spotify hours?",
    answer:
      "No. While stats.fm requires a paid Plus upgrade to import Extended Streaming History files, Playback Stats calculates your lifetime hours, yearly timelines, top artists, top tracks, heatmaps, and playback habits for free directly in your browser.",
  },
  {
    question: "Why does Playback Stats separate total hours from 30s+ qualified plays?",
    answer:
      "Total listening time includes every music event in your export (even a 10-second preview before skipping) so your total hours are complete. Track rankings use a 30-second floor so songs you actually played rise to the top.",
  },
  {
    question: "Are podcasts and audiobooks counted in my Spotify listening hours?",
    answer:
      "No. Playback Stats intentionally excludes podcast episodes and audiobook chapters so your total music hours and artist rankings stay apples-to-apples.",
  },
  {
    question: "Is it safe to analyze my Spotify Extended Streaming History here?",
    answer:
      "Yes. Parsing happens 100% inside your browser tab’s memory with no file-upload API or Spotify login. Sensitive fields in the export such as IP addresses, usernames, and user agents are discarded immediately.",
  },
]

export default function HowToSeeSpotifyHoursListenedGuide() {
  const structuredData = buildGuideStructuredData({
    url: "https://playbackstats.com/guides/how-to-see-spotify-hours-listened",
    headline: "How to See Total Hours & Minutes Listened on Spotify (All-Time, Free)",
    description:
      "Calculate your exact lifetime Spotify hours and minutes listened locally from Extended Streaming History—free and without connecting your account.",
    imagePath: "/og-spotify.jpg",
    breadcrumbs: [
      { name: "Spotify Analyzer", url: "https://playbackstats.com/spotify" },
      {
        name: "Spotify Total Hours Listened",
        url: "https://playbackstats.com/guides/how-to-see-spotify-hours-listened",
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
        currentPath="/guides/how-to-see-spotify-hours-listened"
      />

      <main id="main-content" className="flex-1">
        <section className="relative overflow-hidden border-b border-white/[0.07]">
          <div className="pointer-events-none absolute inset-0">
            <div className="absolute left-[-14rem] top-[-16rem] h-[34rem] w-[34rem] rounded-full bg-[#1DB954]/10 blur-[110px]" />
            <div className="absolute right-[-12rem] top-[4rem] h-[28rem] w-[28rem] rounded-full bg-emerald-400/[0.06] blur-[110px]" />
            <div className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.025)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.025)_1px,transparent_1px)] bg-[size:48px_48px] [mask-image:linear-gradient(to_bottom,black,transparent_88%)]" />
          </div>

          <div className="relative mx-auto w-full max-w-5xl px-4 py-7 sm:px-6 sm:py-16 lg:px-8 lg:py-20">
            <nav aria-label="Breadcrumb">
              <Link
                href="/spotify"
                className="inline-flex items-center gap-2 text-sm text-zinc-500 transition-colors hover:text-white"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                Spotify Analyzer
              </Link>
            </nav>

            <div className="mt-6 max-w-4xl sm:mt-10">
              <div className="inline-flex items-center gap-2 rounded-full border border-[#1DB954]/30 bg-[#1DB954]/10 px-3 py-1.5 text-xs font-medium text-[#4ade80]">
                <Clock3 className="h-3.5 w-3.5" aria-hidden="true" />
                All-time Spotify listening time guide
              </div>
              <h1 className="mt-5 text-balance text-4xl font-bold tracking-[-0.04em] text-white sm:mt-7 sm:text-5xl lg:text-6xl">
                How to see <span className="text-[#4ade80]">total hours listened on Spotify</span> (all-time, free)
              </h1>
              <p className="mt-5 max-w-3xl text-base leading-8 text-zinc-400 sm:mt-6 sm:text-lg">
                Spotify only shows annual minutes inside Wrapped, and third-party login websites cannot read your
                lifetime stream durations from Spotify’s API. Here is how to calculate your exact all-time Spotify hours
                and minutes locally—without logging in or paying for a history-import subscription.
              </p>
            </div>

            <div className="mt-6 grid gap-5 rounded-3xl border border-[#1DB954]/25 bg-[#1DB954]/[0.07] p-5 sm:mt-10 sm:gap-6 sm:p-8 lg:grid-cols-[1.05fr_0.95fr] lg:items-center lg:gap-8">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#4ade80]">Quick answer</p>
                <p className="mt-4 text-base leading-8 text-zinc-200 sm:text-lg">
                  Request <strong className="font-medium text-white">Extended streaming history</strong> from Spotify’s
                  Account Privacy page, then drop <code className="font-mono text-[#4ade80]">my_spotify_data.zip</code>{" "}
                  into the local analyzer. Playback Stats sums every{" "}
                  <code className="font-mono text-[#4ade80]">ms_played</code> record in your browser to reveal exact
                  lifetime hours, days with music, and per-year totals for free.
                </p>
                <div className="mt-5 rounded-2xl border border-white/10 bg-zinc-950/60 px-4 py-3 text-xs leading-6 text-zinc-300">
                  <span className="font-semibold text-[#4ade80]">Exact ms_played math:</span> No Spotify login or paid
                  Plus tier required—drop <code className="font-mono text-zinc-100">my_spotify_data.zip</code> directly
                  without unzipping.
                </div>
                <SpotifyGuideActions
                  guide="how-to-see-spotify-hours-listened"
                  openPrivacyLabel="Open Spotify Account Privacy"
                  secondaryHref="#steps-title"
                  secondaryLabel="See 3-step export guide"
                  samplePeriod="all"
                  sampleLabel="Try all-time sample"
                />
              </div>

              <div
                id="guide-upload"
                className="scroll-mt-24 rounded-[1.75rem] border border-white/10 bg-zinc-950/80 p-3 shadow-2xl shadow-black/30 sm:p-4"
              >
                <SpotifyGuideInlineUpload guide="how-to-see-spotify-hours-listened" defaultRange="all" />
              </div>
            </div>
          </div>
        </section>

        <article className="mx-auto w-full max-w-5xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
          <section aria-labelledby="compare-title">
            <div className="max-w-3xl">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#4ade80]">Method comparison</p>
              <h2 id="compare-title" className="mt-4 text-balance text-3xl font-bold tracking-tight text-white sm:text-4xl">
                Spotify Wrapped vs. OAuth apps vs. stats.fm vs. Playback Stats
              </h2>
              <p className="mt-4 text-base leading-7 text-zinc-400">
                Not every Spotify stats tool can measure exact listening hours. Here is what each option actually
                supports before you connect your account or pay for an upgrade.
              </p>
            </div>

            <div className="mt-10 overflow-hidden rounded-3xl border border-white/10">
              <div
                role="region"
                aria-label="Comparison of ways to see total Spotify listening hours"
                tabIndex={0}
                className="overflow-x-auto"
              >
                <table className="w-full min-w-[760px] border-collapse text-left text-sm">
                  <caption className="sr-only">
                    Comparison of Spotify Wrapped, OAuth web tools, stats.fm, and Playback Stats for calculating total Spotify listening hours
                  </caption>
                  <thead className="bg-white/[0.05] text-xs uppercase tracking-[0.12em] text-zinc-500">
                    <tr>
                      <th scope="col" className="px-5 py-4 font-semibold">Tool</th>
                      <th scope="col" className="px-5 py-4 font-semibold">Exact all-time hours?</th>
                      <th scope="col" className="px-5 py-4 font-semibold">Account access</th>
                      <th scope="col" className="px-5 py-4 font-semibold">Cost</th>
                      <th scope="col" className="px-5 py-4 font-semibold">What you get</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/[0.08] bg-white/[0.02]">
                    {methodComparison.map((row) => {
                      const isPlayback = row.tool.startsWith("Playback Stats")
                      return (
                        <tr
                          key={row.tool}
                          className={`align-top ${isPlayback ? "bg-[#1DB954]/[0.06]" : ""}`}
                        >
                          <th scope="row" className="px-5 py-5 font-semibold text-white">{row.tool}</th>
                          <td className={`px-5 py-5 leading-6 ${isPlayback ? "font-medium text-[#4ade80]" : "text-zinc-300"}`}>
                            {row.allTimeHours}
                          </td>
                          <td className="px-5 py-5 leading-6 text-zinc-400">{row.loginRequired}</td>
                          <td className="px-5 py-5 leading-6 text-zinc-300">{row.cost}</td>
                          <td className="px-5 py-5 leading-6 text-zinc-400">{row.depth}</td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </section>

          <section aria-labelledby="method-title" className="mt-20 sm:mt-24">
            <div className="max-w-3xl">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#4ade80]">Transparent math</p>
              <h2 id="method-title" className="mt-4 text-balance text-3xl font-bold tracking-tight text-white sm:text-4xl">
                How your Spotify hours &amp; minutes are calculated
              </h2>
            </div>

            <div className="mt-10 grid gap-4 md:grid-cols-3">
              {metricCards.map((item) => {
                const Icon = item.icon
                return (
                  <section key={item.title} className="rounded-3xl border border-white/[0.08] bg-white/[0.03] p-6">
                    <div className="flex items-center justify-between gap-2">
                      <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#1DB954]/[0.12] text-[#4ade80]">
                        <Icon className="h-5 w-5" aria-hidden="true" />
                      </span>
                      <code className="rounded-md bg-white/[0.06] px-2 py-1 font-mono text-[11px] text-zinc-300">
                        {item.field}
                      </code>
                    </div>
                    <h3 className="mt-5 text-lg font-semibold text-white">{item.title}</h3>
                    <p className="mt-2.5 text-sm leading-7 text-zinc-400">{item.description}</p>
                  </section>
                )
              })}
            </div>
          </section>

          <section aria-labelledby="steps-title" className="mt-20 sm:mt-24">
            <div className="max-w-3xl">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#4ade80]">Step by step</p>
              <h2 id="steps-title" className="mt-4 text-balance text-3xl font-bold tracking-tight text-white sm:text-4xl">
                Calculate your all-time Spotify hours in 3 steps
              </h2>
            </div>

            <ol className="mt-10 grid gap-4 md:grid-cols-3">
              {steps.map((step, index) => {
                const Icon = step.icon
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
            guide="how-to-see-spotify-hours-listened"
            defaultPeriod="all"
            heading="See how your all-time Spotify hours, streaks, and habits look"
            subheading="Inspect sample all-time listening hours, top artists by time, and skip/shuffle habits below while you wait for your Spotify export."
            className="mt-20 scroll-mt-24 sm:mt-24"
          />

          <section
            aria-labelledby="privacy-note-title"
            className="mt-20 rounded-3xl border border-[#1DB954]/20 bg-[#1DB954]/[0.05] p-7 sm:mt-24 sm:p-9"
          >
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-[#4ade80]">
              <ShieldCheck className="h-4 w-4" aria-hidden="true" />
              Privacy allowlist
            </div>
            <h2 id="privacy-note-title" className="mt-3 text-2xl font-bold tracking-tight text-white">
              Your listening timeline stays on your device
            </h2>
            <ul className="mt-5 grid gap-3 text-sm leading-6 text-zinc-300 md:grid-cols-3">
              {[
                "No Spotify OAuth login, password, or third-party account permissions required.",
                "IP addresses, country codes, usernames, and technical logs are ignored during local parsing.",
                "Refresh or close the tab anytime to wipe the dataset from browser memory immediately.",
              ].map((item) => (
                <li key={item} className="flex items-start gap-2.5 rounded-2xl border border-white/[0.07] bg-zinc-950/75 p-4">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#4ade80]" aria-hidden="true" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </section>

          <section aria-labelledby="faq-title" className="mt-20 sm:mt-24">
            <div className="max-w-3xl">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#4ade80]">Good to know</p>
              <h2 id="faq-title" className="mt-4 text-balance text-3xl font-bold tracking-tight text-white sm:text-4xl">
                Spotify Listening Hours FAQ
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
                Ready to see your lifetime Spotify hours?
              </h2>
              <p className="mt-4 max-w-2xl text-sm leading-7 text-zinc-300 sm:text-base">
                Open the full Spotify Listening History Analyzer, or explore our guides for requesting Extended
                Streaming History and rebuilding past Spotify Wrapped years.
              </p>
              <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
                <Button asChild className="h-11 bg-[#1DB954] font-semibold text-zinc-950 hover:bg-[#1ed760]">
                  <Link href="/spotify">
                    Open Spotify Analyzer
                    <ArrowRight className="ml-2 h-4 w-4" aria-hidden="true" />
                  </Link>
                </Button>
                <Button
                  asChild
                  variant="outline"
                  className="h-11 border-white/10 bg-white/[0.03] text-white hover:bg-white/[0.08] hover:text-white"
                >
                  <Link href="/guides/how-to-see-old-spotify-wrapped">
                    How to see old Spotify Wrapped
                  </Link>
                </Button>
                <Button
                  asChild
                  variant="outline"
                  className="h-11 border-white/10 bg-white/[0.03] text-white hover:bg-white/[0.08] hover:text-white"
                >
                  <Link href="/guides/spotify-extended-streaming-history">
                    Extended Streaming History guide
                  </Link>
                </Button>
                <Button
                  asChild
                  variant="outline"
                  className="h-11 border-white/10 bg-white/[0.03] text-white hover:bg-white/[0.08] hover:text-white"
                >
                  <Link href="/">
                    <Sparkles className="mr-1.5 h-3.5 w-3.5 text-red-300" aria-hidden="true" />
                    YouTube Watch History Analyzer
                  </Link>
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

import type { Metadata } from "next"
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
import {
  getSpotifyGuideAlternateLinks,
  getSpotifyGuideLanguageAlternates,
} from "@/lib/localized-spotify-guides"

export const metadata: Metadata = {
  title: "How to See Old Spotify Wrapped (2025, 2024, 2023 & All-Time) | Playback Stats",
  description:
    "Find past Spotify Wrapped playlists (Your Top Songs 2025, 2024, 2023) in Spotify—and rebuild missing past-year Wrapped stats, total hours, and top artists locally from Extended Streaming History.",
  alternates: {
    canonical: "https://playbackstats.com/guides/how-to-see-old-spotify-wrapped",
    languages: getSpotifyGuideLanguageAlternates("how-to-see-old-spotify-wrapped"),
  },
  openGraph: {
    type: "article",
    url: "https://playbackstats.com/guides/how-to-see-old-spotify-wrapped",
    siteName: "Playback Stats",
    locale: "en_US",
    alternateLocale: ["de_DE", "fr_FR", "es_ES", "ja_JP"],
    title: "How to See Old Spotify Wrapped (2025, 2024, 2023 & All-Time) | Playback Stats",
    description:
      "Locate your old Spotify Wrapped playlists in-app, and rebuild past-year listening hours, top artists, and shareable cards for 2025, 2024, 2023, or all-time privately in your browser.",
    images: [{ url: "/og-spotify.jpg", width: 1200, height: 630, alt: "How to See Old Spotify Wrapped Guide" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "How to See Old Spotify Wrapped (2025, 2024, 2023 & All-Time) | Playback Stats",
    description:
      "Find old Spotify Wrapped playlists and rebuild missing past-year Wrapped stats privately from your Spotify data export.",
    images: ["/og-spotify.jpg"],
  },
  robots: {
    index: true,
    follow: true,
  },
}

const officialMethods = [
  {
    icon: Search,
    title: "Search “Your Top Songs YYYY” in Spotify",
    description:
      "Open the Spotify app and search for “Your Top Songs 2025”, “Your Top Songs 2024”, or “Your Top Songs 2023” (back to 2016). Spotify still surfaces your generated top-100 playlists even after the slideshow expires.",
  },
  {
    icon: ListMusic,
    title: "Check Your Library & Made For You",
    description:
      "If you tapped Save or Follow on earlier Wrapped playlists, filter Your Library by Playlists and search the year—saved Wrapped playlists stay in your library permanently.",
  },
  {
    icon: CalendarClock,
    title: "Know what Spotify permanently hides",
    description:
      "Once a Wrapped season ends, Spotify removes the interactive story cards—so you can no longer view past-year total minutes listened, top-5 artist splits, streaks, or year-over-year shifts inside the app.",
  },
]

const comparisonRows = [
  {
    dimension: "Old Top Songs playlists",
    spotify: "Available by searching “Your Top Songs YYYY” in Spotify",
    playback: "Ranks your top 100 tracks by qualified 30s+ plays for any year",
  },
  {
    dimension: "Past-year total hours & minutes",
    spotify: "Hidden after the Wrapped campaign expires",
    playback: "Exact hours & minutes summed from ms_played for every year since account creation",
  },
  {
    dimension: "Top artists & year comparison",
    spotify: "Not accessible for 2025, 2024, 2023, or earlier",
    playback: "One-click year switcher (2026, 2025, 2024, … or All-time) with rising & cooling artists",
  },
  {
    dimension: "November–December gap",
    spotify: "Wrapped cuts off tracking around mid-November each year",
    playback: "Includes full Jan 1–Dec 31 listening history for every completed year",
  },
  {
    dimension: "Shareable summary cards",
    spotify: "Unavailable once story slideshows retire",
    playback: "Generates local Spotify DNA, Ticket, Receipt cards, and 9:16 Story recaps for any year",
  },
]

const rebuildSteps = [
  {
    icon: FileDown,
    title: "Request Extended Streaming History",
    description:
      "Open Spotify Account Privacy, check Extended streaming history (not just 1-year Account Data), leave Technical log information unchecked, and confirm the email Spotify sends.",
  },
  {
    icon: FolderArchive,
    title: "Save my_spotify_data.zip",
    description:
      "When Spotify emails the archive—typically within a few days (Spotify notes up to 30 days)—download my_spotify_data.zip. No unzipping is required.",
  },
  {
    icon: History,
    title: "Import locally and switch to any year",
    description:
      "Drop your ZIP in the analyzer at the top of this page, then pick 2025, 2024, 2023, 2026, or All time from the edition selector to view that year’s complete stats and share cards.",
  },
]

const faqs = [
  {
    question: "Can you rewatch old Spotify Wrapped slideshows from 2025 or 2024?",
    answer:
      "No. Spotify retires each year’s interactive Wrapped story experience once the holiday season ends. You can still access your old “Your Top Songs YYYY” playlists in the Spotify app, or rebuild full past-year stats locally using your Extended Streaming History export.",
  },
  {
    question: "How do I find my Spotify Wrapped 2025, 2024, or 2023 playlist?",
    answer:
      "Open Spotify, tap Search, and type “Your Top Songs 2025” (or the year you want). Spotify keeps personalized top-100 playlists from previous years you were active—tap the plus/save icon to keep them in Your Library.",
  },
  {
    question: "Can I see my 2025, 2024, or all-time Spotify minutes listened?",
    answer:
      "Yes. Request Extended Streaming History on Spotify’s Account Privacy page and drop my_spotify_data.zip into Playback Stats. Because the export includes exact ms_played timestamps back to the day you opened your account, you can inspect any single year or your lifetime total.",
  },
  {
    question: "Why won’t Standard Account Data show my old Wrapped years?",
    answer:
      "Spotify’s Standard Account Data export usually includes only the past ~1 year of music streams. Extended Streaming History is the separate lifetime archive that preserves older years like 2024, 2023, 2022, and earlier.",
  },
  {
    question: "Does Playback Stats include late November and December in past years?",
    answer:
      "Yes. While official Spotify Wrapped stops counting around mid-November, your Extended Streaming History logs every single day of the year—so selecting 2025 or 2024 in Playback Stats covers January 1 through December 31.",
  },
  {
    question: "Do I need to connect my Spotify account or upload my files to a server?",
    answer:
      "No. Playback Stats requires no Spotify login or OAuth token. Your ZIP or JSON files are parsed strictly in your browser tab’s memory and cleared when you refresh or close the tab.",
  },
]

export default function HowToSeeOldSpotifyWrappedGuide() {
  const alternateLinks = getSpotifyGuideAlternateLinks("how-to-see-old-spotify-wrapped", "en")
  const structuredData = buildGuideStructuredData({
    url: "https://playbackstats.com/guides/how-to-see-old-spotify-wrapped",
    headline: "How to See Old Spotify Wrapped (2025, 2024, 2023 & All-Time)",
    description:
      "Find past Spotify Wrapped playlists in Spotify, and rebuild missing past-year Wrapped stats locally from Extended Streaming History.",
    imagePath: "/og-spotify.jpg",
    breadcrumbs: [
      { name: "Spotify Analyzer", url: "https://playbackstats.com/spotify" },
      {
        name: "How to See Old Spotify Wrapped",
        url: "https://playbackstats.com/guides/how-to-see-old-spotify-wrapped",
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
        currentPath="/guides/how-to-see-old-spotify-wrapped"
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
                <Disc3 className="h-3.5 w-3.5" aria-hidden="true" />
                Past Spotify Wrapped &amp; all-time archive
              </div>
              <h1 className="mt-5 text-balance text-4xl font-bold tracking-[-0.04em] text-white sm:mt-7 sm:text-5xl lg:text-6xl">
                How to see <span className="text-[#4ade80]">old Spotify Wrapped</span> from past years
              </h1>
              <p className="mt-5 max-w-3xl text-base leading-8 text-zinc-400 sm:mt-6 sm:text-lg">
                Spotify hides interactive Wrapped stories from 2025, 2024, 2023, and earlier once a new year begins—but
                you can still pull up old <strong className="font-medium text-zinc-200">Your Top Songs</strong>{" "}
                playlists inside the app, and rebuild complete year-by-year Wrapped stats locally from your Extended
                Streaming History.
              </p>
            </div>

            <div className="mt-6 grid gap-5 rounded-3xl border border-[#1DB954]/25 bg-[#1DB954]/[0.07] p-5 sm:mt-10 sm:gap-6 sm:p-8 lg:grid-cols-[1.05fr_0.95fr] lg:items-center lg:gap-8">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#4ade80]">Quick answer</p>
                <p className="mt-4 text-base leading-8 text-zinc-200 sm:text-lg">
                  For past playlists only, search <code className="font-mono text-[#4ade80]">Your Top Songs 2025</code>{" "}
                  (or any year) inside Spotify. To recover{" "}
                  <strong className="font-medium text-white">
                    missing total hours, top artists, streaks, and shareable DNA cards
                  </strong>{" "}
                  for any past year or all-time, request{" "}
                  <strong className="font-medium text-white">Extended streaming history</strong> and import{" "}
                  <code className="font-mono text-[#4ade80]">my_spotify_data.zip</code> locally.
                </p>
                <div className="mt-5 rounded-2xl border border-white/10 bg-zinc-950/60 px-4 py-3 text-xs leading-6 text-zinc-300">
                  <span className="font-semibold text-[#4ade80]">Multi-year support:</span> Drop{" "}
                  <code className="font-mono text-zinc-100">my_spotify_data.zip</code> directly (no unzipping) to switch
                  between 2025, 2024, 2023, 2026, or All time.
                </div>
                <SpotifyGuideActions
                  guide="how-to-see-old-spotify-wrapped"
                  openPrivacyLabel="Open Spotify Account Privacy"
                  secondaryHref="#steps-title"
                  secondaryLabel="See 3-step rebuild guide"
                  samplePeriod="all"
                  sampleLabel="Try multi-year sample"
                />
              </div>

              <div
                id="guide-upload"
                className="scroll-mt-24 rounded-[1.75rem] border border-white/10 bg-zinc-950/80 p-3 shadow-2xl shadow-black/30 sm:p-4"
              >
                <SpotifyGuideInlineUpload guide="how-to-see-old-spotify-wrapped" defaultRange="all" />
              </div>
            </div>
          </div>
        </section>

        <article className="mx-auto w-full max-w-5xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
          <section aria-labelledby="official-playlists-title">
            <div className="max-w-3xl">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#4ade80]">Method 1 · Inside Spotify</p>
              <h2
                id="official-playlists-title"
                className="mt-4 text-balance text-3xl font-bold tracking-tight text-white sm:text-4xl"
              >
                Find your old Wrapped playlists in Spotify right now
              </h2>
              <p className="mt-4 text-base leading-7 text-zinc-400">
                If you only want to replay songs from an earlier Wrapped, you do not need any data export—Spotify keeps
                personalized playlists archived inside your account.
              </p>
            </div>

            <div className="mt-10 grid gap-4 md:grid-cols-3">
              {officialMethods.map((item) => {
                const Icon = item.icon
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
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#4ade80]">What you can recover</p>
              <h2 id="compare-title" className="mt-4 text-balance text-3xl font-bold tracking-tight text-white sm:text-4xl">
                Official Spotify archive vs. rebuilding past years locally
              </h2>
            </div>

            <div className="mt-10 overflow-hidden rounded-3xl border border-white/10">
              <div
                role="region"
                aria-label="Comparison between Spotify's official old Wrapped archive and Playback Stats"
                tabIndex={0}
                className="overflow-x-auto"
              >
                <table className="w-full min-w-[680px] border-collapse text-left text-sm">
                  <caption className="sr-only">
                    Comparison between official Spotify Wrapped archives and Playback Stats Extended Streaming History analysis
                  </caption>
                  <thead className="bg-white/[0.05] text-xs uppercase tracking-[0.12em] text-zinc-500">
                    <tr>
                      <th scope="col" className="px-5 py-4 font-semibold">Feature</th>
                      <th scope="col" className="px-5 py-4 font-semibold">Spotify App Archive</th>
                      <th scope="col" className="px-5 py-4 font-semibold">Playback Stats (Extended History)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/[0.08] bg-white/[0.02]">
                    {comparisonRows.map((row) => (
                      <tr key={row.dimension} className="align-top">
                        <th scope="row" className="px-5 py-5 font-semibold text-white">{row.dimension}</th>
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
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#4ade80]">Method 2 · Full past-year stats</p>
              <h2 id="steps-title" className="mt-4 text-balance text-3xl font-bold tracking-tight text-white sm:text-4xl">
                Rebuild 2025, 2024, 2023, or all-time Wrapped in 3 steps
              </h2>
              <p className="mt-4 text-base leading-7 text-zinc-400">
                Once you have your Extended Streaming History ZIP, you can slice your account year by year, compare
                rising and cooling artists against the prior year, and export a Spotify DNA or Thermal Receipt card for
                any era.
              </p>
            </div>

            <ol className="mt-10 grid gap-4 md:grid-cols-3">
              {rebuildSteps.map((step, index) => {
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
            guide="how-to-see-old-spotify-wrapped"
            defaultPeriod="all"
            heading="Preview multi-year and 2026 Spotify stats before your ZIP arrives"
            subheading="Toggle between All-time and 2026 in this sample Extended Streaming History dataset—your own export lets you jump to every year in your account history."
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
                  Two things to know before you start
                </h2>
                <p className="mt-4 text-sm leading-7 text-zinc-400 sm:text-base">
                  Playback Stats only reads your own official Spotify export—it never scrapes your account or invents
                  missing playback data.
                </p>
              </div>
              <div className="bg-zinc-950/90 p-7 sm:p-9">
                <ul className="space-y-3 text-sm leading-6 text-zinc-400">
                  {[
                    "Make sure you check Extended streaming history (not just Account data) on Spotify Privacy so years before last year are included.",
                    "Spotify prepares Extended Streaming History asynchronously—usually within a few days, though Spotify notes it can take up to 30 days.",
                    "Podcast episodes and audiobook chapters are excluded so your music Wrapped rankings and listening hours stay accurate.",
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
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#4ade80]">Good to know</p>
              <h2 id="faq-title" className="mt-4 text-balance text-3xl font-bold tracking-tight text-white sm:text-4xl">
                Old Spotify Wrapped FAQ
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
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-[#4ade80]">
                <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                100% browser-only analysis
              </div>
              <h2 id="next-title" className="mt-4 text-2xl font-bold tracking-tight text-white sm:text-3xl">
                Explore every year of your Spotify history privately
              </h2>
              <p className="mt-4 max-w-2xl text-sm leading-7 text-zinc-300 sm:text-base">
                Already have your Spotify export? Open the analyzer to compare 2026 against 2025, 2024, and earlier—or
                read our step-by-step export and total-hours guides.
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
                  <Link href="/guides/spotify-extended-streaming-history">
                    Extended Streaming History guide
                  </Link>
                </Button>
                <Button
                  asChild
                  variant="outline"
                  className="h-11 border-white/10 bg-white/[0.03] text-white hover:bg-white/[0.08] hover:text-white"
                >
                  <Link href="/guides/how-to-see-spotify-hours-listened">
                    Total Spotify hours listened guide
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

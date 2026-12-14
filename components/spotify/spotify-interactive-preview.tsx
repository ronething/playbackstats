"use client"

import { useId, useRef, useState } from "react"
import {
  ArrowRight,
  ArrowUp,
  ArrowUpRight,
  BarChart3,
  Flame,
  HeartPulse,
  Lock,
  Play,
  ReceiptText,
  Sparkles,
} from "lucide-react"

import CopyDesktopLinkButton from "@/components/copy-desktop-link-button"
import { trackEvent } from "@/lib/analytics"
import type { Locale } from "@/lib/i18n"
import { getSampleRoastPreview } from "@/lib/sample-datasets"
import type { SpotifyAnalysisRange } from "@/lib/spotify-analysis"
import { getSpotifyContent, localizeSpotifyPath } from "@/lib/spotify-i18n"

type PreviewTab = "artists" | "habits" | "roast"
type PreviewPeriod = "2026" | "all"

interface SpotifyInteractivePreviewProps {
  onOpenSample: (range: SpotifyAnalysisRange, surface: string, meta?: Record<string, string>) => void
  isOpeningSample?: boolean
  locale?: Locale
  embedded?: boolean
  uploadHref?: string
  defaultPeriod?: PreviewPeriod
  heading?: string
  subheading?: string
  className?: string
}

interface SampleArtistRow {
  name: string
  hours: number
  sharePct: number
  plays: number
}

interface SampleTrackRow {
  name: string
  artist: string
  plays: number
  hours: number
}

interface SamplePlatformRow {
  name: string
  hours: number
  sharePct: number
}

interface SpotifySampleSnapshot {
  totalHours: string
  totalPlays: string
  activeDays: number
  longestStreak: number
  completedPct: string
  skipPct: string
  shufflePct: string
  offlinePct: string
  weekdayPct: string
  weekendPct: string
  topArtists: ReadonlyArray<SampleArtistRow>
  topTracks: ReadonlyArray<SampleTrackRow>
  platforms: ReadonlyArray<SamplePlatformRow>
}

// Derived directly from createSampleSpotifyDataset() + analyzeSpotifyStreams()
// so opening the full sample dashboard matches these exact figures (timezone-independent).
const SPOTIFY_SAMPLE_SNAPSHOTS: Record<PreviewPeriod, SpotifySampleSnapshot> = {
  "2026": {
    totalHours: "78.3 hr",
    totalPlays: "1,007",
    activeDays: 314,
    longestStreak: 45,
    completedPct: "82.1%",
    skipPct: "17.9%",
    shufflePct: "32.7%",
    offlinePct: "12.4%",
    weekdayPct: "73.7%",
    weekendPct: "26.3%",
    topArtists: [
      { name: "Tame Impala", hours: 17.8, sharePct: 22.8, plays: 156 },
      { name: "Daft Punk", hours: 10.0, sharePct: 12.8, plays: 122 },
      { name: "Fred again..", hours: 8.9, sharePct: 11.4, plays: 148 },
      { name: "Frank Ocean", hours: 8.8, sharePct: 11.2, plays: 118 },
      { name: "Radiohead", hours: 6.2, sharePct: 7.9, plays: 81 },
    ],
    topTracks: [
      { name: "Let It Happen", artist: "Tame Impala", plays: 156, hours: 17.8 },
      { name: "Delilah (pull me out of this)", artist: "Fred again..", plays: 148, hours: 8.9 },
      { name: "Instant Crush", artist: "Daft Punk", plays: 122, hours: 10.0 },
    ],
    platforms: [
      { name: "iOS 18 (iPhone)", hours: 48.7, sharePct: 62.1 },
      { name: "OS X (MacBook)", hours: 25.6, sharePct: 32.7 },
      { name: "Web Player", hours: 4.0, sharePct: 5.1 },
    ],
  },
  all: {
    totalHours: "128.9 hr",
    totalPlays: "1,674",
    activeDays: 515,
    longestStreak: 63,
    completedPct: "82.7%",
    skipPct: "17.3%",
    shufflePct: "32.1%",
    offlinePct: "13.1%",
    weekdayPct: "73.2%",
    weekendPct: "26.8%",
    topArtists: [
      { name: "Tame Impala", hours: 28.2, sharePct: 21.9, plays: 250 },
      { name: "Fred again..", hours: 15.8, sharePct: 12.2, plays: 263 },
      { name: "Daft Punk", hours: 14.8, sharePct: 11.4, plays: 181 },
      { name: "Frank Ocean", hours: 14.3, sharePct: 11.1, plays: 191 },
      { name: "Radiohead", hours: 10.7, sharePct: 8.3, plays: 144 },
    ],
    topTracks: [
      { name: "Delilah (pull me out of this)", artist: "Fred again..", plays: 263, hours: 15.8 },
      { name: "Let It Happen", artist: "Tame Impala", plays: 250, hours: 28.2 },
      { name: "Nights", artist: "Frank Ocean", plays: 191, hours: 14.3 },
    ],
    platforms: [
      { name: "iOS 18 (iPhone)", hours: 82.1, sharePct: 63.6 },
      { name: "OS X (MacBook)", hours: 41.1, sharePct: 31.8 },
      { name: "Web Player", hours: 5.8, sharePct: 4.5 },
    ],
  },
}

const TAB_IDS: ReadonlyArray<PreviewTab> = ["artists", "habits", "roast"]

export default function SpotifyInteractivePreview({
  onOpenSample,
  isOpeningSample = false,
  locale = "en",
  embedded = false,
  uploadHref = "#spotify-upload",
  defaultPeriod = "2026",
  heading,
  subheading,
  className,
}: SpotifyInteractivePreviewProps) {
  const baseId = useId()
  const [activeTab, setActiveTab] = useState<PreviewTab>("artists")
  const [period, setPeriod] = useState<PreviewPeriod>(defaultPeriod)
  const tabRefs = useRef<Record<PreviewTab, HTMLButtonElement | null>>({
    artists: null,
    habits: null,
    roast: null,
  })

  const copy = getSpotifyContent(locale).preview
  const resolvedHeading = heading ?? copy.heading
  const resolvedSubheading = subheading ?? copy.subheading
  const desktopUrl = `https://playbackstats.com${localizeSpotifyPath(locale)}`
  const snapshot = SPOTIFY_SAMPLE_SNAPSHOTS[period]
  const sampleRoast = getSampleRoastPreview("spotify", locale)
  const maxArtistHours = snapshot.topArtists[0]?.hours ?? 1

  const selectTab = (nextTab: PreviewTab) => {
    if (nextTab === activeTab) return
    setActiveTab(nextTab)
    tabRefs.current[nextTab]?.scrollIntoView({ block: "nearest", inline: "nearest" })
    trackEvent("spotify_preview_tab_switch", {
      platform: "spotify",
      locale,
      surface: embedded ? "guide_preview" : "landing_preview",
      tab: nextTab,
      period,
    })
  }

  const selectPeriod = (nextPeriod: PreviewPeriod) => {
    if (nextPeriod === period) return
    setPeriod(nextPeriod)
    trackEvent("spotify_preview_period_toggle", {
      platform: "spotify",
      locale,
      surface: embedded ? "guide_preview" : "landing_preview",
      period: nextPeriod,
      tab: activeTab,
    })
  }

  // Manual activation per WAI-ARIA tabs guidance when switching tabs triggers analytics.
  const handleTabKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>, currentTab: PreviewTab) => {
    const idx = TAB_IDS.indexOf(currentTab)
    let nextIdx = idx
    if (event.key === "ArrowRight") nextIdx = (idx + 1) % TAB_IDS.length
    else if (event.key === "ArrowLeft") nextIdx = (idx - 1 + TAB_IDS.length) % TAB_IDS.length
    else if (event.key === "Home") nextIdx = 0
    else if (event.key === "End") nextIdx = TAB_IDS.length - 1
    else return

    event.preventDefault()
    const targetTab = TAB_IDS[nextIdx]
    const btn = tabRefs.current[targetTab]
    btn?.focus()
    btn?.scrollIntoView({ block: "nearest", inline: "nearest" })
  }

  const handleOpenFullSample = () => {
    onOpenSample(period === "2026" ? "year:2026" : "all", "landing_preview", {
      tab: activeTab,
      period,
    })
  }

  return (
    <section
      id="live-preview"
      aria-labelledby={`${baseId}-heading`}
      className={className ?? (embedded ? "scroll-mt-24" : "border-b border-white/[0.07] py-14 sm:py-18")}
    >
      <div className={embedded ? "w-full" : "mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8"}>
        <div
          className="overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-b from-zinc-900/90 via-zinc-950 to-zinc-950 shadow-2xl shadow-black/40"
          style={{ contain: "layout style paint" }}
        >
          <div className="border-b border-white/[0.08] px-5 py-5 sm:px-7 sm:py-6">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
              <div className="max-w-2xl">
                <div className="inline-flex items-center gap-2 rounded-full border border-[#1DB954]/30 bg-[#1DB954]/10 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#4ade80]">
                  <Sparkles className="h-3 w-3" aria-hidden="true" />
                  <span>{copy.badge}</span>
                </div>
                <h2
                  id={`${baseId}-heading`}
                  className="mt-3 text-xl font-bold tracking-tight text-white sm:text-2xl"
                >
                  {resolvedHeading}
                </h2>
                <p className="mt-1.5 text-sm leading-6 text-zinc-400">
                  {resolvedSubheading}
                </p>
              </div>

              <div
                role="group"
                aria-label={copy.periodAriaLabel}
                className="inline-flex shrink-0 self-start rounded-xl border border-white/10 bg-black/40 p-1 sm:self-end"
              >
                {(["2026", "all"] as const).map((option) => {
                  const isSelected = period === option
                  return (
                    <button
                      key={option}
                      type="button"
                      aria-pressed={isSelected}
                      onClick={() => selectPeriod(option)}
                      className={`min-h-8 rounded-lg px-3 py-1 text-xs font-medium transition-colors ${
                        isSelected
                          ? "bg-[#1DB954] font-semibold text-zinc-950 shadow-sm"
                          : "text-zinc-400 hover:text-white"
                      }`}
                    >
                      {option === "2026" ? copy.period2026 : copy.periodAll}
                    </button>
                  )
                })}
              </div>
            </div>

            <div
              role="tablist"
              aria-label={copy.tablistAriaLabel}
              className="mt-5 flex flex-nowrap gap-1 overflow-x-auto border-b border-white/[0.08]"
            >
              {TAB_IDS.map((tabId) => {
                const selected = activeTab === tabId
                const Icon =
                  tabId === "artists" ? BarChart3 : tabId === "habits" ? HeartPulse : Flame
                return (
                  <button
                    key={tabId}
                    ref={(node) => {
                      tabRefs.current[tabId] = node
                    }}
                    id={`${baseId}-tab-${tabId}`}
                    type="button"
                    role="tab"
                    aria-selected={selected}
                    tabIndex={selected ? 0 : -1}
                    onClick={() => selectTab(tabId)}
                    onKeyDown={(event) => handleTabKeyDown(event, tabId)}
                    className="relative inline-flex shrink-0 items-center gap-2 whitespace-nowrap px-3.5 py-2.5 text-xs font-medium text-zinc-400 transition-colors hover:text-zinc-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4ade80]/70 aria-selected:text-white after:pointer-events-none after:absolute after:inset-x-0 after:bottom-0 after:border-b-2 after:border-transparent aria-selected:after:border-[#4ade80] sm:text-sm"
                  >
                    <Icon className="h-3.5 w-3.5 shrink-0 text-[#4ade80]" aria-hidden="true" />
                    <span>{copy.tabs[tabId]}</span>
                  </button>
                )
              })}
            </div>
          </div>

          <div className="px-5 py-5 sm:px-7 sm:py-6">
            {/* Panel 1: Top Artists & Tracks */}
            <div
              role="tabpanel"
              aria-labelledby={`${baseId}-tab-artists`}
              hidden={activeTab !== "artists"}
            >
              <div className="min-h-[312px] sm:min-h-[384px]">
                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                  <div className="rounded-2xl border border-white/[0.07] bg-white/[0.03] px-3.5 py-2.5">
                    <p className="text-[11px] text-zinc-500">{copy.kpiHours}</p>
                    <p className="mt-0.5 font-mono text-lg font-bold tabular-nums text-white">
                      {snapshot.totalHours}
                    </p>
                  </div>
                  <div className="rounded-2xl border border-white/[0.07] bg-white/[0.03] px-3.5 py-2.5">
                    <p className="text-[11px] text-zinc-500">{copy.kpiPlays}</p>
                    <p className="mt-0.5 font-mono text-lg font-bold tabular-nums text-[#4ade80]">
                      {snapshot.totalPlays}
                    </p>
                  </div>
                  <div className="rounded-2xl border border-white/[0.07] bg-white/[0.03] px-3.5 py-2.5">
                    <p className="text-[11px] text-zinc-500">{copy.kpiActiveDays}</p>
                    <p className="mt-0.5 font-mono text-lg font-bold tabular-nums text-white">
                      {snapshot.activeDays}
                    </p>
                  </div>
                  <div className="rounded-2xl border border-white/[0.07] bg-white/[0.03] px-3.5 py-2.5">
                    <p className="text-[11px] text-zinc-500">{copy.kpiStreak}</p>
                    <p className="mt-0.5 font-mono text-lg font-bold tabular-nums text-white">
                      {snapshot.longestStreak} {copy.daysUnit}
                    </p>
                  </div>
                </div>

                <div className="mt-4 grid gap-4 lg:grid-cols-[1.15fr_0.85fr]">
                  <div className="space-y-2 rounded-2xl border border-white/[0.07] bg-white/[0.02] p-4">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-zinc-200">{copy.topArtistsHeading}</span>
                      <span className="font-mono text-[11px] text-zinc-500">
                        {copy.sampleTag} · {period === "2026" ? copy.period2026 : copy.periodAll}
                      </span>
                    </div>
                    <ol className="space-y-2">
                      {snapshot.topArtists.map((artist, index) => {
                        const widthPct = Math.max(12, Math.round((artist.hours / maxArtistHours) * 100))
                        return (
                          <li key={artist.name} className="space-y-1">
                            <div className="flex items-center justify-between gap-2 text-xs sm:text-sm">
                              <span className="flex min-w-0 items-center gap-2">
                                <span className="w-5 shrink-0 font-mono text-xs font-semibold text-[#4ade80]">
                                  0{index + 1}
                                </span>
                                <span className="truncate font-medium text-white">{artist.name}</span>
                              </span>
                              <span className="shrink-0 font-mono text-xs tabular-nums text-zinc-300">
                                {artist.hours.toFixed(1)} hr · {artist.sharePct}%
                              </span>
                            </div>
                            <div className="h-1.5 overflow-hidden rounded-full bg-white/[0.07]">
                              <div
                                className="h-full rounded-full bg-gradient-to-r from-[#1DB954] to-emerald-300"
                                style={{ width: `${widthPct}%` }}
                              />
                            </div>
                          </li>
                        )
                      })}
                    </ol>
                  </div>

                  <div className="flex flex-col justify-between rounded-2xl border border-white/[0.07] bg-white/[0.02] p-4">
                    <div>
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-zinc-200">{copy.topTracksHeading}</span>
                        <span className="font-mono text-[11px] text-zinc-500">{copy.qualifiedPlaysTag}</span>
                      </div>
                      <ol className="mt-3 space-y-2.5">
                        {snapshot.topTracks.map((track, index) => (
                          <li
                            key={`${track.artist}-${track.name}`}
                            className="flex items-start justify-between gap-3 rounded-xl border border-white/[0.06] bg-white/[0.025] px-3 py-2.5"
                          >
                            <div className="min-w-0">
                              <p className="truncate text-xs font-semibold text-white sm:text-sm">
                                <span className="mr-1.5 font-mono text-[#4ade80]">#{index + 1}</span>
                                {track.name}
                              </p>
                              <p className="mt-0.5 truncate text-[11px] text-zinc-400">{track.artist}</p>
                            </div>
                            <div className="shrink-0 text-right font-mono">
                              <p className="text-xs font-semibold tabular-nums text-white">{track.plays}×</p>
                              <p className="text-[10px] tabular-nums text-zinc-500">{track.hours.toFixed(1)} hr</p>
                            </div>
                          </li>
                        ))}
                      </ol>
                    </div>

                    <div className="mt-3 flex items-center gap-2 rounded-xl border border-amber-400/20 bg-amber-500/[0.06] px-3 py-2 text-[11px] text-amber-200/90">
                      <Lock className="h-3.5 w-3.5 shrink-0 text-amber-300" aria-hidden="true" />
                      <span>{copy.vaultHint}</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Panel 2: Extended Habits & Platforms */}
            <div
              role="tabpanel"
              aria-labelledby={`${baseId}-tab-habits`}
              hidden={activeTab !== "habits"}
            >
              <div className="grid min-h-[312px] gap-4 sm:min-h-[384px] lg:grid-cols-2">
                <div className="flex flex-col justify-between rounded-2xl border border-white/[0.07] bg-white/[0.02] p-4 sm:p-5">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#4ade80]">
                      {copy.habitsEyebrow}
                    </p>
                    <p className="mt-1.5 text-sm leading-6 text-zinc-400">
                      {copy.habitsDescription}
                    </p>
                    <dl className="mt-4 grid grid-cols-2 gap-2.5">
                      <div className="rounded-2xl border border-emerald-400/20 bg-emerald-500/[0.07] p-3.5">
                        <dt className="text-[11px] text-emerald-200/80">{copy.metricNaturalEnd}</dt>
                        <dd className="mt-1 font-mono text-xl font-bold tabular-nums text-white">
                          {snapshot.completedPct}
                        </dd>
                      </div>
                      <div className="rounded-2xl border border-white/[0.07] bg-white/[0.03] p-3.5">
                        <dt className="text-[11px] text-zinc-400">{copy.metricSkipRate}</dt>
                        <dd className="mt-1 font-mono text-xl font-bold tabular-nums text-white">
                          {snapshot.skipPct}
                        </dd>
                      </div>
                      <div className="rounded-2xl border border-white/[0.07] bg-white/[0.03] p-3.5">
                        <dt className="text-[11px] text-zinc-400">{copy.metricShuffle}</dt>
                        <dd className="mt-1 font-mono text-xl font-bold tabular-nums text-white">
                          {snapshot.shufflePct}
                        </dd>
                      </div>
                      <div className="rounded-2xl border border-white/[0.07] bg-white/[0.03] p-3.5">
                        <dt className="text-[11px] text-zinc-400">{copy.metricOffline}</dt>
                        <dd className="mt-1 font-mono text-xl font-bold tabular-nums text-white">
                          {snapshot.offlinePct}
                        </dd>
                      </div>
                    </dl>
                  </div>
                  <p className="mt-4 border-t border-white/[0.07] pt-3 text-xs text-zinc-500">
                    {copy.habitsTipBeforeStrong}{" "}
                    <strong className="font-medium text-zinc-300">{copy.habitsTipStrong}</strong>{" "}
                    {copy.habitsTipAfterStrong}
                  </p>
                </div>

                <div className="flex flex-col justify-between rounded-2xl border border-white/[0.07] bg-white/[0.02] p-4 sm:p-5">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#4ade80]">
                      {copy.devicesEyebrow}
                    </p>
                    <p className="mt-1.5 text-sm leading-6 text-zinc-400">
                      {copy.devicesDescription}
                    </p>

                    <div className="mt-4 space-y-3">
                      {snapshot.platforms.map((platform) => (
                        <div key={platform.name} className="space-y-1.5">
                          <div className="flex items-center justify-between text-xs sm:text-sm">
                            <span className="font-medium text-white">{platform.name}</span>
                            <span className="font-mono text-xs tabular-nums text-zinc-300">
                              {platform.hours.toFixed(1)} hr · {platform.sharePct}%
                            </span>
                          </div>
                          <div className="h-2 overflow-hidden rounded-full bg-white/[0.07]">
                            <div
                              className="h-full rounded-full bg-gradient-to-r from-[#1DB954] to-teal-300"
                              style={{ width: `${Math.max(8, Math.round(platform.sharePct))}%` }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="mt-5 rounded-2xl border border-white/[0.07] bg-black/30 p-3.5">
                    <div className="flex items-center justify-between text-xs text-zinc-400">
                      <span>{copy.weekdayShare}</span>
                      <span>{copy.weekendShare}</span>
                    </div>
                    <div className="mt-2 flex h-2.5 overflow-hidden rounded-full bg-white/10">
                      <div className="bg-[#1DB954]" style={{ width: snapshot.weekdayPct }} />
                      <div className="bg-emerald-200/60" style={{ width: snapshot.weekendPct }} />
                    </div>
                    <div className="mt-2 flex items-center justify-between font-mono text-xs font-semibold tabular-nums">
                      <span className="text-[#4ade80]">{snapshot.weekdayPct} {copy.weekdayRange}</span>
                      <span className="text-zinc-300">{snapshot.weekendPct} {copy.weekendRange}</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Panel 3: AI Roast & Receipt Card */}
            <div
              role="tabpanel"
              aria-labelledby={`${baseId}-tab-roast`}
              hidden={activeTab !== "roast"}
            >
              <div className="grid min-h-[312px] gap-4 sm:min-h-[384px] lg:grid-cols-[1.15fr_0.85fr]">
                <div className="flex flex-col justify-between rounded-2xl border border-amber-400/20 bg-gradient-to-br from-amber-500/[0.08] via-white/[0.02] to-transparent p-4 sm:p-5">
                  <div>
                    <div className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/30 bg-amber-400/10 px-2.5 py-0.5 text-[11px] font-semibold text-amber-200">
                      <Flame className="h-3 w-3" aria-hidden="true" />
                      <span>{copy.roastBadge}</span>
                    </div>
                    <p className="mt-3 text-lg font-bold tracking-tight text-white">
                      “{sampleRoast.badge}”
                    </p>
                    <div className="mt-3 space-y-2 text-sm leading-6 text-zinc-300">
                      {sampleRoast.teaserLines.map((line) => (
                        <p key={line}>{line}</p>
                      ))}
                    </div>
                  </div>
                  <p className="mt-4 border-t border-white/10 pt-3 text-xs font-medium text-amber-200/90">
                    {sampleRoast.verdict}
                  </p>
                </div>

                <div className="flex flex-col justify-between rounded-2xl border border-white/15 bg-zinc-900/90 p-4 font-mono text-xs text-zinc-200 shadow-inner">
                  <div>
                    <div className="flex items-center justify-between border-b border-dashed border-white/20 pb-2.5">
                      <span className="inline-flex items-center gap-1.5 font-semibold text-white">
                        <ReceiptText className="h-3.5 w-3.5 text-[#4ade80]" aria-hidden="true" />
                        {copy.receiptHeader}
                      </span>
                      <span className="text-[10px] text-zinc-400">
                        {period === "2026" ? copy.period2026 : copy.periodAll}
                      </span>
                    </div>
                    <div className="mt-3 space-y-1.5">
                      {snapshot.topArtists.slice(0, 3).map((artist, index) => (
                        <div key={artist.name} className="flex items-center justify-between gap-2">
                          <span className="truncate text-zinc-300">
                            0{index + 1} {artist.name}
                          </span>
                          <span className="shrink-0 tabular-nums text-white">{artist.hours.toFixed(1)}h</span>
                        </div>
                      ))}
                    </div>
                    <div className="mt-3 space-y-1 border-t border-dashed border-white/20 pt-2.5 text-[11px] text-zinc-400">
                      <div className="flex justify-between">
                        <span>{copy.receiptTotalHours}</span>
                        <span className="text-zinc-200">{snapshot.totalHours}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>{copy.receiptQualifiedPlays}</span>
                        <span className="text-zinc-200">{snapshot.totalPlays}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>{copy.receiptLongestStreak}</span>
                        <span className="text-[#4ade80]">{snapshot.longestStreak} {copy.receiptDaysUnit}</span>
                      </div>
                    </div>
                  </div>
                  <p className="mt-3 border-t border-dashed border-white/20 pt-2.5 text-center text-[10px] tracking-[0.12em] text-zinc-400">
                    {copy.receiptFooter}
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="flex flex-col gap-3 border-t border-white/[0.08] bg-white/[0.02] px-5 py-4 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:px-7">
            <button
              type="button"
              disabled={isOpeningSample}
              onClick={handleOpenFullSample}
              className="inline-flex min-h-10 items-center justify-center gap-2 rounded-xl bg-[#1DB954] px-4 py-2 text-sm font-semibold text-zinc-950 transition-colors hover:bg-[#1ed760] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4ade80] disabled:opacity-70"
            >
              <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
              <span>{isOpeningSample ? copy.openingSampleCta : copy.openSampleCta}</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>

            <div className="flex flex-wrap items-center gap-2.5">
              <a
                href="https://www.spotify.com/account/privacy/"
                target="_blank"
                rel="noopener noreferrer"
                onClick={() =>
                  trackEvent("spotify_privacy_outbound_click", {
                    platform: "spotify",
                    surface: embedded ? "guide_preview" : "preview",
                    locale,
                  })
                }
                className="inline-flex min-h-8 items-center gap-1.5 rounded-lg border border-[#1DB954]/30 bg-[#1DB954]/10 px-3 py-1 text-xs font-medium text-emerald-200 transition-colors hover:border-[#1DB954]/50 hover:bg-[#1DB954]/20"
              >
                <span>{copy.requestExportCta}</span>
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
              <CopyDesktopLinkButton
                url={desktopUrl}
                label={copy.copyDesktopLabel}
                copiedLabel={copy.copiedDesktopLabel}
                surface="spotify_preview"
                showNativeShare
              />
              <a
                href={uploadHref}
                className="inline-flex min-h-8 items-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.03] px-2.5 py-1 text-xs font-medium text-zinc-300 transition-colors hover:border-white/20 hover:bg-white/[0.08] hover:text-white"
              >
                <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{copy.uploadZipCta}</span>
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

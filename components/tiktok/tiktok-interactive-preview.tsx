"use client"

import { useId, useState } from "react"
import { ArrowRight, ArrowUp, Clock3, Flame, Play, ReceiptText, Timer } from "lucide-react"

import CopyDesktopLinkButton from "@/components/copy-desktop-link-button"
import { trackEvent } from "@/lib/analytics"
import type { Locale } from "@/lib/i18n"
import { getSampleRoastPreview } from "@/lib/sample-datasets"
import { localizeTikTokPath } from "@/lib/tiktok-i18n"
import type { TikTokSampleVariant } from "@/lib/tiktok-sample-datasets"

type PreviewTab = "pace" | "clock" | "roast"

interface TikTokInteractivePreviewProps {
  locale?: Locale
  onOpenSample: (variant: TikTokSampleVariant) => void
}

interface SampleSnapshot {
  label: string
  totalWatches: string
  estHours: string
  medianSwipe: string
  peakHour: string
  activeDays: number
  longestStreak: number
  quickSkipPct: number
  nightOwlPct: number
  modeBadge: string
  swipeBars: ReadonlyArray<{ label: string; pct: number; isTop?: boolean }>
  bingeHighlight: string
  hourlyHeights: readonly number[]
  oldestPub: string
  freshestCatch: string
  engagementNote: string
}

const SNAPSHOTS: Record<TikTokSampleVariant, SampleSnapshot> = {
  heavy: {
    label: "Heavy Social · 2 merged ZIPs",
    totalWatches: "15,650",
    estHours: "92.7 hr",
    medianSwipe: "13.0s",
    peakHour: "22:00",
    activeDays: 263,
    longestStreak: 19,
    quickSkipPct: 26,
    nightOwlPct: 27,
    modeBadge: "260 comments · Emoji DNA",
    swipeBars: [
      { label: "6–15s · Quick glimpse", pct: 32, isTop: true },
      { label: "1–5s · Instant skip", pct: 24 },
      { label: "16–30s · Standard watch", pct: 22 },
      { label: "31–60s · Hooked", pct: 14 },
      { label: "61–180s · Deep watch", pct: 6 },
    ],
    bingeHighlight: "148 videos in one marathon (~56 min est.)",
    hourlyHeights: [38, 12, 6, 4, 4, 4, 6, 10, 14, 16, 18, 22, 34, 48, 30, 22, 24, 30, 52, 42, 58, 66, 100, 82],
    oldestPub: "2022-05-18 (deep archive clip)",
    freshestCatch: "15 min after upload",
    engagementNote: "Top emojis: 😭 ×78 · 🔥 ×64 · 😂 ×52 · 💀 ×46",
  },
  lurker: {
    label: "Silent Scroller · Ghost Mode",
    totalWatches: "1,017",
    estHours: "4.6 hr",
    medianSwipe: "8.0s",
    peakHour: "17:00",
    activeDays: 24,
    longestStreak: 5,
    quickSkipPct: 44,
    nightOwlPct: 24,
    modeBadge: "0 comments · Adaptive Ghost Mode",
    swipeBars: [
      { label: "1–5s · Instant skip", pct: 41, isTop: true },
      { label: "6–15s · Quick glimpse", pct: 26 },
      { label: "16–30s · Standard watch", pct: 16 },
      { label: "31–60s · Hooked", pct: 10 },
      { label: "61–180s · Deep watch", pct: 4 },
    ],
    bingeHighlight: "96 videos in one marathon (~28 min est.)",
    hourlyHeights: [12, 6, 4, 4, 4, 4, 4, 6, 8, 10, 12, 14, 16, 18, 20, 26, 44, 100, 36, 22, 28, 34, 68, 54],
    oldestPub: "2023-07-14 (1,100+ days old)",
    freshestCatch: "30 min after upload (self-posts excluded)",
    engagementNote: "0 comments, 0 shares — automatically adapts into Ghost Mode + Search DNA",
  },
}

export default function TikTokInteractivePreview({
  locale = "en",
  onOpenSample,
}: TikTokInteractivePreviewProps) {
  const [variant, setVariant] = useState<TikTokSampleVariant>("heavy")
  const [activeTab, setActiveTab] = useState<PreviewTab>("pace")
  const baseId = useId()
  const snap = SNAPSHOTS[variant]
  const roast = getSampleRoastPreview("tiktok", locale)
  const desktopUrl = `https://playbackstats.com${localizeTikTokPath(locale)}#tiktok-upload`

  return (
    <section
      id="live-preview"
      aria-labelledby="tiktok-preview-title"
      className="border-b border-white/[0.07] py-16 sm:py-20"
    >
      <div className="mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <p className="font-mono text-xs uppercase tracking-[0.18em] text-[#FE2C55]">
              Interactive sample preview
            </p>
            <h2
              id="tiktok-preview-title"
              className="mt-3 text-balance text-2xl font-semibold tracking-[-0.03em] text-white sm:text-4xl"
            >
              Explore a live TikTok Wrapped dashboard before exporting
            </h2>
            <p className="mt-3 text-sm leading-6 text-zinc-400 sm:text-base">
              Toggle between a heavy social archive and a zero-comment silent scroller to see how swipe pace,
              estimated watch hours, local clock, and Adaptive Ghost Mode render.
            </p>
          </div>

          <div
            role="group"
            aria-label="Sample dataset mode"
            className="inline-flex self-start rounded-xl border border-white/[0.1] bg-white/[0.03] p-1"
          >
            {(["heavy", "lurker"] as const).map((candidate) => (
              <button
                key={candidate}
                type="button"
                aria-pressed={variant === candidate}
                onClick={() => {
                  setVariant(candidate)
                  trackEvent("tiktok_preview_variant_switch", { variant: candidate, locale })
                }}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                  variant === candidate
                    ? "bg-white text-zinc-950"
                    : "text-zinc-400 hover:text-white"
                }`}
              >
                {candidate === "heavy" ? "Heavy Social" : "Silent Scroller"}
              </button>
            ))}
          </div>
        </div>

        {/* Preview Container matching YoutubeInteractivePreview */}
        <div
          className="mt-8 overflow-hidden rounded-[1.75rem] border border-white/[0.1] bg-[#161823]/75 shadow-2xl shadow-black/45"
          style={{ contain: "layout style paint" }}
        >
          {/* Top KPI ledger strip */}
          <div className="grid grid-cols-2 divide-white/[0.08] border-b border-white/[0.08] px-5 py-5 sm:grid-cols-4 sm:divide-x sm:px-6">
            <div className="pb-4 sm:pb-0 sm:pr-5">
              <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-zinc-500">Videos watched</p>
              <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-white">{snap.totalWatches}</p>
            </div>
            <div className="pb-4 pl-4 sm:pb-0 sm:px-5">
              <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-zinc-500">Est. watch time · 5m</p>
              <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-white">{snap.estHours}</p>
            </div>
            <div className="border-t border-white/[0.08] pt-4 sm:border-t-0 sm:px-5 sm:pt-0">
              <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-zinc-500">Median swipe pace</p>
              <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-[#FE2C55]">{snap.medianSwipe}</p>
            </div>
            <div className="border-t border-white/[0.08] pl-4 pt-4 sm:border-t-0 sm:pl-5 sm:pt-0">
              <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-zinc-500">Peak hour · streak</p>
              <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-white">
                {snap.peakHour} <span className="text-sm font-normal text-zinc-500">· {snap.longestStreak}d</span>
              </p>
            </div>
          </div>

          {/* Accessible Tabs */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.08] px-5 py-3 sm:px-6">
            <div role="tablist" aria-label="TikTok sample preview sections" className="flex flex-wrap gap-1.5">
              {(
                [
                  { id: "pace", label: "Swipe & Sessions", icon: Timer },
                  { id: "clock", label: "Clock & Video Age", icon: Clock3 },
                  { id: "roast", label: "AI Roast & Receipt", icon: ReceiptText },
                ] as const
              ).map((tab) => {
                const Icon = tab.icon
                const selected = activeTab === tab.id
                return (
                  <button
                    key={tab.id}
                    id={`${baseId}-tab-${tab.id}`}
                    role="tab"
                    type="button"
                    aria-selected={selected}
                    aria-controls={`${baseId}-panel-${tab.id}`}
                    onClick={() => {
                      setActiveTab(tab.id)
                      trackEvent("tiktok_preview_tab_switch", { tab: tab.id, locale })
                    }}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                      selected
                        ? "bg-white/[0.1] text-white"
                        : "text-zinc-400 hover:bg-white/[0.04] hover:text-zinc-200"
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{tab.label}</span>
                  </button>
                )
              })}
            </div>
            <span className="font-mono text-[11px] text-zinc-500">{snap.label}</span>
          </div>

          {/* Tab Panel (fixed min-height for 0 CLS) */}
          <div className="min-h-[296px] p-5 sm:p-6">
            {activeTab === "pace" && (
              <div
                id={`${baseId}-panel-pace`}
                role="tabpanel"
                aria-labelledby={`${baseId}-tab-pace`}
                className="grid gap-8 lg:grid-cols-[1.15fr_0.85fr]"
              >
                <div className="space-y-3">
                  <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-zinc-500">
                    Verified swipe pace distribution (1–180s)
                  </p>
                  {snap.swipeBars.map((bar) => (
                    <div key={bar.label} className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className={bar.isTop ? "font-medium text-white" : "text-zinc-300"}>{bar.label}</span>
                        <span className="font-mono tabular-nums text-zinc-400">{bar.pct}%</span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-white/[0.06]">
                        <div
                          className={`h-full rounded-full ${bar.isTop ? "bg-[#FE2C55]" : "bg-white/25"}`}
                          style={{ width: `${Math.max(4, bar.pct * 2)}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>

                <div className="flex flex-col justify-between rounded-2xl border border-white/[0.08] bg-zinc-950/60 p-5">
                  <div>
                    <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-zinc-500">
                      Session & Engagement Signal
                    </p>
                    <p className="mt-3 text-lg font-semibold text-white">{snap.bingeHighlight}</p>
                    <p className="mt-2 text-xs leading-6 text-zinc-400">{snap.engagementNote}</p>
                  </div>
                  <div className="mt-5 border-t border-white/[0.08] pt-4 font-mono text-xs text-zinc-400">
                    {snap.quickSkipPct}% swiped in ≤5s · {snap.modeBadge}
                  </div>
                </div>
              </div>
            )}

            {activeTab === "clock" && (
              <div
                id={`${baseId}-panel-clock`}
                role="tabpanel"
                aria-labelledby={`${baseId}-tab-clock`}
                className="grid gap-8 lg:grid-cols-[1.2fr_0.8fr]"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-zinc-500">
                      24-hour local scroll clock
                    </p>
                    <span className="font-mono text-xs text-[#FE2C55]">Peak {snap.peakHour}</span>
                  </div>
                  <div className="mt-4 flex h-36 items-end gap-1 rounded-2xl border border-white/[0.06] bg-zinc-950/60 px-3 pb-3 pt-4">
                    {snap.hourlyHeights.map((h, idx) => (
                      <div key={idx} className="flex h-full flex-1 flex-col items-center justify-end">
                        <div
                          className={`w-full rounded-t-[3px] ${h === 100 ? "bg-[#FE2C55]" : "bg-white/20"}`}
                          style={{ height: `${h}%` }}
                        />
                      </div>
                    ))}
                  </div>
                  <div className="mt-2 flex justify-between font-mono text-[10px] text-zinc-500">
                    <span>00:00</span>
                    <span>06:00</span>
                    <span>12:00</span>
                    <span>18:00</span>
                    <span>23:00</span>
                  </div>
                </div>

                <div className="flex flex-col justify-between rounded-2xl border border-white/[0.08] bg-zinc-950/60 p-5">
                  <div>
                    <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-zinc-500">
                      64-bit Snowflake Video Age
                    </p>
                    <dl className="mt-4 space-y-3 text-sm">
                      <div>
                        <dt className="text-xs text-zinc-500">Oldest archive clip watched</dt>
                        <dd className="mt-0.5 font-mono text-white">{snap.oldestPub}</dd>
                      </div>
                      <div>
                        <dt className="text-xs text-zinc-500">Freshest external catch</dt>
                        <dd className="mt-0.5 font-mono text-[#25F4EE]">{snap.freshestCatch}</dd>
                      </div>
                    </dl>
                  </div>
                  <p className="mt-4 border-t border-white/[0.08] pt-3 text-xs text-zinc-500">
                    Decoded locally from 19-digit video IDs via BigInt — zero external API calls.
                  </p>
                </div>
              </div>
            )}

            {activeTab === "roast" && (
              <div
                id={`${baseId}-panel-roast`}
                role="tabpanel"
                aria-labelledby={`${baseId}-tab-roast`}
                className="grid gap-6 lg:grid-cols-[1.15fr_0.85fr]"
              >
                <div className="rounded-2xl border border-white/[0.08] bg-zinc-950/60 p-5">
                  <div className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.14em] text-[#FF6B8A]">
                    <Flame className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Sample AI Roast teaser · {roast.badge}</span>
                  </div>
                  <p className="mt-3 text-sm leading-6 text-zinc-200">{roast.teaserLines[0]}</p>
                  <p className="mt-2 text-sm leading-6 text-zinc-400">{roast.teaserLines[1]}</p>
                  <p className="mt-4 border-t border-white/[0.08] pt-3 font-mono text-xs text-zinc-400">
                    VERDICT: {roast.verdict}
                  </p>
                </div>

                <div className="rounded-2xl border border-white/[0.08] bg-zinc-950/80 p-5 font-mono text-xs text-zinc-300">
                  <div className="flex items-center justify-between border-b border-dashed border-white/15 pb-3 text-[11px] text-zinc-500">
                    <span>PLAYBACK STATS · TIKTOK</span>
                    <span>2026</span>
                  </div>
                  <div className="mt-3 space-y-2">
                    <div className="flex justify-between">
                      <span className="text-zinc-500">WATCHED</span>
                      <span className="text-white">{snap.totalWatches}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-zinc-500">EST. TIME (5M)</span>
                      <span className="text-white">{snap.estHours}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-zinc-500">MEDIAN SWIPE</span>
                      <span className="text-[#FE2C55]">{snap.medianSwipe}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-zinc-500">NIGHT OWL</span>
                      <span className="text-white">{snap.nightOwlPct}%</span>
                    </div>
                  </div>
                  <div className="mt-4 border-t border-dashed border-white/15 pt-3 text-[10px] text-zinc-500">
                    PLAYBACKSTATS.COM/TIKTOK
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Bottom Action Bar matching YoutubeInteractivePreview */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.08] bg-zinc-950/60 px-5 py-4 sm:px-6">
            <button
              type="button"
              onClick={() => onOpenSample(variant)}
              className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#FE2C55] px-4 text-xs font-semibold text-white transition-colors hover:bg-[#EA284E] sm:text-sm"
            >
              <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
              <span>Open full interactive sample</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>

            <div className="flex flex-wrap items-center gap-2.5">
              <CopyDesktopLinkButton
                url={desktopUrl}
                label="Copy link for desktop"
                copiedLabel="Link copied"
                surface="tiktok_interactive_preview"
                showNativeShare
              />
              <a
                href="#tiktok-upload"
                className="inline-flex h-9 items-center gap-1.5 rounded-lg px-3 text-xs font-medium text-zinc-300 transition-colors hover:bg-white/[0.06] hover:text-white"
              >
                <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Upload your ZIP</span>
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

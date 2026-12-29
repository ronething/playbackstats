"use client"

import { useMemo, useState } from "react"
import { ArrowRight, Flame, Play, ReceiptText, Scissors, Sparkles, Tv } from "lucide-react"

import { Button } from "@/components/ui/button"
import { trackEvent } from "@/lib/analytics"
import type { Locale } from "@/lib/i18n"
import {
  analyzeNetflixDataset,
  formatNetflixCurrency,
  type NetflixAnalysisRange,
} from "@/lib/netflix-analysis"
import { createSampleNetflixDataset } from "@/lib/netflix-sample-datasets"
import { cn } from "@/lib/utils"

type PreviewTab = "shows" | "dnf" | "roi"

interface NetflixInteractivePreviewProps {
  locale?: Locale
  onOpenSample: (range: NetflixAnalysisRange, surface: string, mode?: "deep_gdpr" | "quick_csv") => void
  isOpeningSample?: boolean
}

export default function NetflixInteractivePreview({
  locale = "en",
  onOpenSample,
  isOpeningSample = false,
}: NetflixInteractivePreviewProps) {
  const [activeTab, setActiveTab] = useState<PreviewTab>("shows")

  const analysis = useMemo(() => {
    const sample = createSampleNetflixDataset()
    return analyzeNetflixDataset(sample, "all", { profile: "Alex" })
  }, [])

  const roi = analysis.subscriptionRoi
  const maxShowHours = analysis.topShows[0]?.hours || 1

  const switchTab = (tab: PreviewTab) => {
    setActiveTab(tab)
    trackEvent("netflix_preview_tab", { tab, locale })
  }

  return (
    <section
      id="live-preview"
      aria-labelledby="nf-preview-title"
      className="border-b border-white/[0.07] py-16 sm:py-20"
    >
      <div className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 id="nf-preview-title" className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
              Interactive sample preview
            </h2>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-zinc-400">
              Preview exact Netflix hours, stripped autoplay trailers, the Abandoned Show (DNF) radar, and real subscription cost per hour before exporting your file.
            </p>
          </div>

          <div
            role="tablist"
            aria-label="Netflix preview tabs"
            className="inline-flex w-fit rounded-xl border border-white/[0.09] bg-white/[0.035] p-1"
          >
            {(
              [
                { id: "shows", label: "Top Shows & Binges" },
                { id: "dnf", label: "DNF Radar & Trailers" },
                { id: "roi", label: "Cost / Hour & Screens" },
              ] as const
            ).map((tab) => {
              const selected = activeTab === tab.id
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => switchTab(tab.id)}
                  className={cn(
                    "rounded-lg px-3 py-1.5 text-xs font-semibold transition-all",
                    selected
                      ? "bg-[#E50914] text-white shadow-sm"
                      : "text-zinc-400 hover:bg-white/[0.06] hover:text-white",
                  )}
                >
                  {tab.label}
                </button>
              )
            })}
          </div>
        </div>

        <div className="mt-6 rounded-3xl border border-white/[0.09] bg-[#121012] p-5 shadow-2xl shadow-black/40 sm:p-7">
          {activeTab === "shows" ? (
            <div className="grid gap-6 lg:grid-cols-[0.9fr_1.1fr]">
              <div className="flex flex-col justify-between gap-5 rounded-2xl border border-white/[0.07] bg-white/[0.025] p-5">
                <div>
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-[#E50914]/35 bg-[#E50914]/15 px-3 py-1 font-mono text-[11px] font-semibold text-[#FCA5A5]">
                    <Sparkles className="h-3 w-3" aria-hidden="true" />
                    SAMPLE · GDPR DEEP MODE (ALEX)
                  </span>
                  <h3 className="mt-4 text-2xl font-extrabold tracking-tight text-white">
                    {analysis.totalHours.toLocaleString("en-US")} exact hours across {analysis.uniqueShows} shows &amp; films
                  </h3>
                  <p className="mt-2 text-xs leading-5 text-zinc-400">
                    {analysis.trailerTax.count} autoplay hooks &amp; trailers ({analysis.trailerTax.minutes} min) automatically stripped · {analysis.seriesSharePct}% TV series vs {100 - analysis.seriesSharePct}% movies.
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-xl border border-white/[0.07] bg-zinc-950/60 p-3">
                    <div className="text-[11px] text-zinc-500">Abandoned (DNF)</div>
                    <div className="mt-1 font-mono text-lg font-bold text-white">
                      {analysis.dnfRadar.totalCount} titles
                    </div>
                  </div>
                  <div className="rounded-xl border border-white/[0.07] bg-zinc-950/60 p-3">
                    <div className="text-[11px] text-zinc-500">Cost / Hour</div>
                    <div className="mt-1 font-mono text-lg font-bold text-[#FCA5A5]">
                      {roi ? `${formatNetflixCurrency(roi.costPerHour, roi.currency)}/h` : `${analysis.longestStreak.days}d`}
                    </div>
                  </div>
                </div>

                <div className="flex flex-col gap-2 sm:flex-row">
                  <Button
                    type="button"
                    disabled={isOpeningSample}
                    onClick={() => onOpenSample("all", "preview_card", "deep_gdpr")}
                    className="h-10 flex-1 rounded-xl bg-[#E50914] text-xs font-semibold text-white hover:bg-[#cc0812]"
                  >
                    <Play className="mr-1.5 h-3.5 w-3.5 fill-current" aria-hidden="true" />
                    Open Deep GDPR sample
                    <ArrowRight className="ml-1.5 h-3.5 w-3.5" aria-hidden="true" />
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    disabled={isOpeningSample}
                    onClick={() => onOpenSample("all", "preview_quick_csv", "quick_csv")}
                    className="h-10 rounded-xl border-white/15 bg-white/[0.03] px-3.5 text-xs font-medium text-zinc-200 hover:bg-white/[0.08] hover:text-white"
                  >
                    Preview Quick CSV mode
                  </Button>
                </div>
              </div>

              <div className="space-y-3">
                {analysis.topShows.slice(0, 5).map((show, idx) => (
                  <div
                    key={show.title}
                    className="rounded-2xl border border-white/[0.06] bg-white/[0.025] p-3.5"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex min-w-0 items-center gap-3">
                        <span className="w-5 text-right font-mono text-xs font-bold text-zinc-500">
                          0{idx + 1}
                        </span>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-white">{show.title}</p>
                          <p className="text-[11px] text-zinc-400">
                            {show.isSeries
                              ? `${show.plays} episodes · max ${show.maxEpisodesInOneDay} in 1 day`
                              : `Feature film · ${show.plays}× watched`}
                          </p>
                        </div>
                      </div>
                      <span className="shrink-0 font-mono text-sm font-bold text-[#FCA5A5]">
                        {show.hours.toFixed(1)} hr
                      </span>
                    </div>
                    <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-white/[0.06]">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-[#E50914] to-[#F87171]"
                        style={{ width: `${Math.max(10, Math.round((show.hours / maxShowHours) * 100))}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : activeTab === "dnf" ? (
            <div className="grid gap-5 md:grid-cols-2">
              <div className="rounded-2xl border border-white/[0.07] bg-white/[0.025] p-5">
                <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-[#FCA5A5]">
                  <Flame className="h-4 w-4" aria-hidden="true" />
                  Abandoned / DNF Radar
                </div>
                <p className="mt-2 text-xs leading-5 text-zinc-400">
                  Movies bailed under 15 min &amp; series dropped after 1–2 episodes ({analysis.dnfRadar.totalMinutesSampled} min sampled before quitting):
                </p>
                <ul className="mt-4 space-y-2.5">
                  {analysis.dnfRadar.items.slice(0, 5).map((item) => (
                    <li
                      key={item.title}
                      className="flex items-center justify-between gap-3 rounded-xl border border-white/[0.06] bg-zinc-950/60 px-3 py-2 text-xs"
                    >
                      <span className="truncate font-medium text-zinc-200">{item.title}</span>
                      <span className="shrink-0 font-mono text-[#FCA5A5]">
                        bailed @ {item.minutesWatched}m
                      </span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="rounded-2xl border border-white/[0.07] bg-white/[0.025] p-5">
                <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-amber-300">
                  <Scissors className="h-4 w-4" aria-hidden="true" />
                  Autoplay &amp; Trailer Tax Stripped
                </div>
                <p className="mt-2 text-xs leading-5 text-zinc-400">
                  Netflix logs every hovered preview card inside <code>ViewingActivity.csv</code>. We separate them cleanly so only real watching counts:
                </p>
                <div className="mt-4 grid grid-cols-2 gap-3">
                  <div className="rounded-xl border border-white/[0.07] bg-zinc-950/60 p-3">
                    <div className="text-[11px] text-zinc-500">Autoplay Rows Cut</div>
                    <div className="mt-1 font-mono text-xl font-bold text-white">
                      {analysis.trailerTax.count}
                    </div>
                  </div>
                  <div className="rounded-xl border border-white/[0.07] bg-zinc-950/60 p-3">
                    <div className="text-[11px] text-zinc-500">Noise Removed</div>
                    <div className="mt-1 font-mono text-xl font-bold text-amber-300">
                      {analysis.trailerTax.minutes} min
                    </div>
                  </div>
                </div>
                <div className="mt-4 flex flex-wrap gap-2">
                  {analysis.trailerTax.topTypes.map((t) => (
                    <span
                      key={t.type}
                      className="rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-1 font-mono text-[11px] text-zinc-300"
                    >
                      {t.label}: {t.count}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <div className="grid gap-5 md:grid-cols-2">
              <div className="rounded-2xl border border-white/[0.07] bg-white/[0.025] p-5">
                <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-emerald-300">
                  <ReceiptText className="h-4 w-4" aria-hidden="true" />
                  Subscription Cost / Hour (BillingHistory.csv)
                </div>
                <div className="mt-4 grid grid-cols-2 gap-3">
                  <div className="rounded-xl border border-white/[0.07] bg-zinc-950/60 p-3.5">
                    <div className="text-[11px] text-zinc-500">Real Cost / Hour</div>
                    <div className="mt-1 font-mono text-2xl font-bold text-emerald-300">
                      {roi ? formatNetflixCurrency(roi.costPerHour, roi.currency) : "—"}
                    </div>
                  </div>
                  <div className="rounded-xl border border-white/[0.07] bg-zinc-950/60 p-3.5">
                    <div className="text-[11px] text-zinc-500">Billed Total ({roi?.monthsBilled ?? 0} mo)</div>
                    <div className="mt-1 font-mono text-2xl font-bold text-white">
                      {roi ? formatNetflixCurrency(roi.totalSpent, roi.currency) : "—"}
                    </div>
                  </div>
                </div>
                <p className="mt-3 text-xs leading-5 text-zinc-400">
                  Strictly reads invoice dates &amp; paid amounts — payment cards, billing addresses, and account emails are never read.
                </p>
              </div>

              <div className="rounded-2xl border border-white/[0.07] bg-white/[0.025] p-5">
                <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-[#FCA5A5]">
                  <Tv className="h-4 w-4" aria-hidden="true" />
                  Hardware &amp; Screen Breakdown
                </div>
                <div className="mt-4 space-y-2.5">
                  {analysis.devices.slice(0, 4).map((dev) => (
                    <div key={dev.category} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-medium text-zinc-200">{dev.label}</span>
                        <span className="font-mono text-zinc-400">
                          {dev.hours.toFixed(1)} hr ({dev.sharePct}%)
                        </span>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/[0.07]">
                        <div
                          className="h-full rounded-full bg-[#E50914]"
                          style={{ width: `${Math.max(5, dev.sharePct)}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  )
}

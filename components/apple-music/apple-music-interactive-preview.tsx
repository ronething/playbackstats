"use client"

import { useMemo, useState } from "react"
import { ArrowRight, Play, Sparkles } from "lucide-react"

import AppleMusicArtwork from "@/components/apple-music/apple-music-artwork"
import { Button } from "@/components/ui/button"
import { trackEvent } from "@/lib/analytics"
import { formatCurrencyAmount, type AppleMusicAnalysisRange } from "@/lib/apple-music-analysis"
import { getSampleAppleMusicPreviewSnapshot } from "@/lib/apple-music-sample-datasets"
import type { Locale } from "@/lib/i18n"
import { cn } from "@/lib/utils"

type PreviewTab = "music" | "telemetry" | "roi"

interface AppleMusicInteractivePreviewProps {
  locale?: Locale
  onOpenSample: (range: AppleMusicAnalysisRange, surface: string) => void
  isOpeningSample?: boolean
}

export default function AppleMusicInteractivePreview({
  locale = "en",
  onOpenSample,
  isOpeningSample = false,
}: AppleMusicInteractivePreviewProps) {
  const [activeTab, setActiveTab] = useState<PreviewTab>("music")
  const { analysis, artworkMap } = useMemo(() => getSampleAppleMusicPreviewSnapshot(), [])

  const roi = analysis.subscriptionRoi
  const maxArtistHours = analysis.topArtists[0]?.hours || 1

  const switchTab = (tab: PreviewTab) => {
    setActiveTab(tab)
    trackEvent("apple_music_preview_tab", { tab, locale })
  }

  return (
    <section
      id="live-preview"
      aria-labelledby="am-preview-title"
      className="border-b border-white/[0.07] py-16 sm:py-20"
    >
      <div className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 id="am-preview-title" className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
              Interactive sample preview
            </h2>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-zinc-400">
              See exact Apple Music hours, real 600px album thumbnails, HomePod &amp; lyrics telemetry, and subscription ROI before exporting your ZIP.
            </p>
          </div>

          <div
            role="tablist"
            aria-label="Apple Music preview tabs"
            className="inline-flex w-fit rounded-xl border border-white/[0.09] bg-white/[0.035] p-1"
          >
            {(
              [
                { id: "music", label: "Top Artists & Albums" },
                { id: "telemetry", label: "HomePod & Lyrics" },
                { id: "roi", label: "Subscription ROI" },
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
                      ? "bg-[#FA233B] text-white shadow-sm"
                      : "text-zinc-400 hover:bg-white/[0.06] hover:text-white",
                  )}
                >
                  {tab.label}
                </button>
              )
            })}
          </div>
        </div>

        <div className="mt-6 rounded-3xl border border-white/[0.09] bg-[#121216] p-5 shadow-2xl shadow-black/40 sm:p-7">
          {activeTab === "music" ? (
            <div className="grid gap-6 lg:grid-cols-[0.9fr_1.1fr]">
              <div className="flex flex-col justify-between gap-5 rounded-2xl border border-white/[0.07] bg-white/[0.025] p-5">
                <div>
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-[#FA233B]/35 bg-[#FA233B]/15 px-3 py-1 font-mono text-[11px] font-semibold text-[#FDA4AF]">
                    <Sparkles className="h-3 w-3" aria-hidden="true" />
                    SAMPLE · ALL-TIME (2021–2026)
                  </span>
                  <h3 className="mt-4 text-2xl font-extrabold tracking-tight text-white">
                    {analysis.totalHours.toLocaleString("en-US")} hours across {analysis.uniqueArtists} artists
                  </h3>
                  <p className="mt-2 text-xs leading-5 text-zinc-400">
                    {analysis.endReasons.naturalEnd.pct}% played to NATURAL_END_OF_TRACK · only{" "}
                    {analysis.endReasons.skippedForward.pct}% skipped forward.
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-xl border border-white/[0.07] bg-zinc-950/60 p-3">
                    <div className="text-[11px] text-zinc-500">Qualified Plays</div>
                    <div className="mt-1 font-mono text-lg font-bold text-white">
                      {analysis.qualifiedPlays.toLocaleString("en-US")}
                    </div>
                  </div>
                  <div className="rounded-xl border border-white/[0.07] bg-zinc-950/60 p-3">
                    <div className="text-[11px] text-zinc-500">Cost / Hour</div>
                    <div className="mt-1 font-mono text-lg font-bold text-[#FB5C74]">
                      {roi ? `${formatCurrencyAmount(roi.avgCostPerHour, roi.currency)}/h` : `${analysis.longestStreak.days}d`}
                    </div>
                  </div>
                </div>

                <Button
                  type="button"
                  disabled={isOpeningSample}
                  onClick={() => onOpenSample("all", "preview_card")}
                  className="h-10 w-full rounded-xl bg-gradient-to-b from-[#FF2F4B] to-[#FA233B] text-xs font-semibold text-white hover:brightness-110"
                >
                  <Play className="mr-1.5 h-3.5 w-3.5 fill-current" aria-hidden="true" />
                  Open full interactive sample dashboard
                  <ArrowRight className="ml-1.5 h-3.5 w-3.5" aria-hidden="true" />
                </Button>
              </div>

              <div className="space-y-3">
                {analysis.topArtists.slice(0, 5).map((artist, idx) => (
                  <div
                    key={artist.name}
                    className="flex items-center gap-3.5 rounded-2xl border border-white/[0.06] bg-white/[0.025] p-3"
                  >
                    <span className="w-5 text-right font-mono text-xs font-bold text-zinc-500">
                      0{idx + 1}
                    </span>
                    <AppleMusicArtwork
                      src={artist.sampleTrackId ? artworkMap[artist.sampleTrackId] : undefined}
                      alt={artist.name}
                      size="sm"
                      resolution={300}
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="truncate text-sm font-semibold text-white">{artist.name}</span>
                        <span className="shrink-0 font-mono text-xs text-[#FDA4AF]">
                          {artist.hours.toFixed(1)} hr · {artist.sharePct}%
                        </span>
                      </div>
                      <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-white/[0.07]">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-[#FA233B] to-[#FB5C74]"
                          style={{ width: `${Math.max(8, (artist.hours / maxArtistHours) * 100)}%` }}
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : activeTab === "telemetry" ? (
            <div className="grid gap-5 md:grid-cols-2">
              <div className="rounded-2xl border border-white/[0.07] bg-white/[0.025] p-5">
                <h3 className="text-sm font-bold text-white">Hardware &amp; Siri Shift</h3>
                <div className="mt-4 space-y-3">
                  {analysis.devices.slice(0, 4).map((dev) => (
                    <div key={dev.device}>
                      <div className="flex justify-between text-xs">
                        <span className="font-medium text-zinc-200">{dev.label}</span>
                        <span className="font-mono text-[#FDA4AF]">
                          {dev.hours.toFixed(1)}h ({dev.sharePct}%)
                        </span>
                      </div>
                      <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-white/[0.07]">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-[#FA233B] to-[#FB5C74]"
                          style={{ width: `${Math.max(4, dev.sharePct)}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
                <div className="mt-4 flex flex-wrap gap-2 text-[11px]">
                  <span className="rounded-full border border-[#FA233B]/35 bg-[#FA233B]/15 px-2.5 py-1 font-mono text-[#FDA4AF]">
                    Siri: {analysis.habits.siriPct}%
                  </span>
                  <span className="rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-1 font-mono text-zinc-300">
                    Dolby Atmos: {analysis.habits.spatialEvents.toLocaleString("en-US")}
                  </span>
                </div>
              </div>

              <div className="rounded-2xl border border-white/[0.07] bg-white/[0.025] p-5">
                <h3 className="text-sm font-bold text-white">Lyrics Obsession (LYRIC_DISPLAY)</h3>
                <div className="mt-4 space-y-3">
                  {analysis.lyrics.topSongs.slice(0, 4).map((item) => (
                    <div key={`${item.artistName}-${item.songName}`} className="flex items-center gap-3">
                      <AppleMusicArtwork
                        src={item.trackId ? artworkMap[item.trackId] : undefined}
                        alt={item.songName}
                        size="xs"
                        resolution={300}
                      />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-xs font-semibold text-white">{item.songName}</p>
                        <p className="truncate text-[11px] text-zinc-400">{item.artistName}</p>
                      </div>
                      <span className="rounded-full border border-[#FA233B]/35 bg-[#FA233B]/15 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-[#FDA4AF]">
                        {item.count}×
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <div className="grid gap-5 md:grid-cols-2">
              <div className="grid grid-cols-2 gap-3 rounded-2xl border border-white/[0.07] bg-white/[0.025] p-5">
                <div className="rounded-xl border border-white/[0.07] bg-zinc-950/60 p-3.5">
                  <div className="text-[11px] text-zinc-500">Total Paid</div>
                  <div className="mt-1 font-mono text-xl font-bold text-white">
                    {roi ? formatCurrencyAmount(roi.totalSpend, roi.currency, 0) : "—"}
                  </div>
                  <div className="mt-0.5 text-[11px] text-zinc-500">{roi?.paidMonths ?? 0} months</div>
                </div>
                <div className="rounded-xl border border-white/[0.07] bg-zinc-950/60 p-3.5">
                  <div className="text-[11px] text-zinc-500">Average Cost / Hr</div>
                  <div className="mt-1 font-mono text-xl font-bold text-[#FB5C74]">
                    {roi ? formatCurrencyAmount(roi.avgCostPerHour, roi.currency) : "—"}
                  </div>
                  <div className="mt-0.5 text-[11px] text-zinc-500">
                    {roi ? `${formatCurrencyAmount(roi.avgCostPerPlay, roi.currency, 3)} / play` : ""}
                  </div>
                </div>
                {roi?.bestYear ? (
                  <div className="rounded-xl border border-emerald-400/25 bg-emerald-500/[0.06] p-3.5">
                    <div className="text-[11px] text-emerald-300">Best Value ({roi.bestYear.year})</div>
                    <div className="mt-1 font-mono text-lg font-bold text-emerald-300">
                      {formatCurrencyAmount(roi.bestYear.costPerHour, roi.currency)}/h
                    </div>
                  </div>
                ) : null}
                {roi?.worstYear ? (
                  <div className="rounded-xl border border-[#FA233B]/30 bg-[#FA233B]/[0.07] p-3.5">
                    <div className="text-[11px] text-[#FDA4AF]">Most Expensive ({roi.worstYear.year})</div>
                    <div className="mt-1 font-mono text-lg font-bold text-[#FB5C74]">
                      {formatCurrencyAmount(roi.worstYear.costPerHour, roi.currency)}/h
                    </div>
                  </div>
                ) : null}
              </div>

              <div className="rounded-2xl border border-white/[0.07] bg-white/[0.025] p-5">
                <h3 className="text-sm font-bold text-white">If Your Subscription Went Directly to Your Top Artists</h3>
                <div className="mt-4 space-y-2.5">
                  {(roi?.artistPayouts ?? []).slice(0, 4).map((ap) => (
                    <div
                      key={ap.name}
                      className="flex items-center justify-between gap-3 rounded-xl border border-white/[0.06] bg-zinc-950/60 px-3 py-2"
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        <AppleMusicArtwork
                          src={ap.sampleTrackId ? artworkMap[ap.sampleTrackId] : undefined}
                          alt={ap.name}
                          size="xs"
                          resolution={300}
                        />
                        <span className="truncate text-xs font-semibold text-white">{ap.name}</span>
                        <span className="font-mono text-[11px] text-zinc-500">{ap.sharePct}%</span>
                      </div>
                      <span className="font-mono text-sm font-bold text-emerald-400">
                        {roi ? formatCurrencyAmount(ap.payout, roi.currency) : ""}
                      </span>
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

"use client"

import { ChevronDown, HelpCircle, RotateCcw } from "lucide-react"

import { Switch } from "@/components/ui/switch"
import type {
  YoutubeAnalysisRange,
  YoutubeDatasetSummary,
  YoutubeFilterOptions,
  YoutubeRangeCounts,
} from "@/lib/youtube-analysis"

interface YoutubeFilterBarProps {
  summary: YoutubeDatasetSummary
  filters: Required<YoutubeFilterOptions>
  counts: YoutubeRangeCounts
  dateRangeLabel?: string
  defaultExcludeAds: boolean
  onChange: (next: Required<YoutubeFilterOptions>) => void
  onReset: () => void
}

export default function YoutubeFilterBar({
  summary,
  filters,
  counts,
  dateRangeLabel,
  defaultExcludeAds,
  onChange,
  onReset,
}: YoutubeFilterBarProps) {
  const featuredYear = summary.availableYears[0]
  const olderYears = summary.availableYears.slice(1)
  const featuredYearRange: YoutubeAnalysisRange | null = featuredYear ? `year:${featuredYear}` : null
  const selectedOlderYear = olderYears.some((year) => `year:${year}` === filters.range) ? filters.range : ""

  const isDefault =
    filters.range === "all" &&
    !filters.excludeYoutubeMusic &&
    filters.excludeAdsAndNonVideo === defaultExcludeAds &&
    !filters.excludeShortsUrl

  const pillClass = (active: boolean) =>
    active
      ? "inline-flex items-center gap-1.5 rounded-lg border border-red-400/40 bg-red-500/15 px-3 py-1.5 text-xs font-semibold text-red-100 transition-colors"
      : "inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.025] px-3 py-1.5 text-xs font-medium text-zinc-400 transition-colors hover:border-white/20 hover:text-white"

  return (
    <search
      aria-label="Dashboard filters"
      translate="no"
      className="notranslate block border-y border-white/[0.08] py-4"
    >
      <div className="space-y-3.5">
        {/* Row 1: Period quick pills & year selector */}
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-2">
            <span className="mr-1 font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-zinc-500">
              Edition
            </span>
            <button
              type="button"
              aria-pressed={filters.range === "all"}
              onClick={() => onChange({ ...filters, range: "all" })}
              className={pillClass(filters.range === "all")}
            >
              All time
            </button>

            {featuredYear && featuredYearRange && (
              <button
                type="button"
                aria-pressed={filters.range === featuredYearRange}
                onClick={() => onChange({ ...filters, range: featuredYearRange })}
                className={pillClass(filters.range === featuredYearRange)}
              >
                <span>{featuredYear}</span>
                {featuredYear === 2026 && (
                  <span className="rounded bg-red-500/20 px-1.5 py-0.5 text-[11px] font-semibold leading-none text-red-200">
                    Recap
                  </span>
                )}
              </button>
            )}

            {olderYears.length > 0 && (
              <button
                type="button"
                aria-pressed={filters.range === "last12Months"}
                onClick={() => onChange({ ...filters, range: "last12Months" })}
                className={pillClass(filters.range === "last12Months")}
              >
                Latest 12 months
              </button>
            )}

            {olderYears.length > 0 && (
              <select
                aria-label="Choose another year"
                value={selectedOlderYear}
                onChange={(event) => {
                  const value = event.target.value as YoutubeAnalysisRange | ""
                  if (value) onChange({ ...filters, range: value })
                }}
                className="h-8 rounded-lg border border-white/10 bg-zinc-900 px-2.5 text-xs font-medium text-zinc-200 outline-none transition-colors focus:border-red-400/50"
              >
                <option value="">More years…</option>
                {olderYears.map((year) => (
                  <option key={year} value={`year:${year}`}>
                    {year}
                  </option>
                ))}
              </select>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs text-zinc-400">
            {dateRangeLabel && <span className="font-mono tabular-nums">{dateRangeLabel}</span>}
            {!isDefault && (
              <button
                type="button"
                onClick={onReset}
                className="inline-flex items-center gap-1 font-medium text-red-300 transition-colors hover:text-red-200"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Reset</span>
              </button>
            )}
          </div>
        </div>

        <div className="h-px bg-white/[0.07]" />

        {/* Row 2: Deterministic exclusion toggles */}
        <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
          <div className="flex items-center gap-2.5">
            <Switch
              id="exclude-youtube-music"
              checked={filters.excludeYoutubeMusic}
              disabled={summary.youtubeMusicCount === 0}
              onCheckedChange={(checked) => onChange({ ...filters, excludeYoutubeMusic: checked })}
              className="data-[state=checked]:bg-red-500 data-[state=unchecked]:bg-white/15"
            />
            <label
              htmlFor="exclude-youtube-music"
              className={`flex items-center gap-2 text-sm font-medium ${
                summary.youtubeMusicCount === 0 ? "cursor-not-allowed text-zinc-500" : "cursor-pointer text-zinc-200"
              }`}
            >
              <span>Exclude YouTube Music</span>
              <span className="rounded-full border border-white/10 bg-white/[0.04] px-2 py-0.5 font-mono text-xs tabular-nums text-zinc-400">
                {counts.youtubeMusicCount.toLocaleString()}
              </span>
            </label>
          </div>

          {summary.adAndNonVideoCount > 0 && (
            <div className="flex items-center gap-2.5">
              <Switch
                id="exclude-ads-non-video"
                checked={filters.excludeAdsAndNonVideo}
                onCheckedChange={(checked) => onChange({ ...filters, excludeAdsAndNonVideo: checked })}
                className="data-[state=checked]:bg-red-500 data-[state=unchecked]:bg-white/15"
              />
              <label
                htmlFor="exclude-ads-non-video"
                className="flex cursor-pointer items-center gap-2 text-sm font-medium text-zinc-200"
              >
                <span>Exclude Ads &amp; non-video</span>
                <span className="rounded-full border border-white/10 bg-white/[0.04] px-2 py-0.5 font-mono text-xs tabular-nums text-zinc-400">
                  {counts.adAndNonVideoCount.toLocaleString()}
                </span>
              </label>
            </div>
          )}

          {summary.shortsUrlCount > 0 && (
            <div className="flex items-center gap-2.5">
              <Switch
                id="exclude-shorts-url"
                checked={filters.excludeShortsUrl}
                onCheckedChange={(checked) => onChange({ ...filters, excludeShortsUrl: checked })}
                className="data-[state=checked]:bg-red-500 data-[state=unchecked]:bg-white/15"
              />
              <label
                htmlFor="exclude-shorts-url"
                className="flex cursor-pointer items-center gap-2 text-sm font-medium text-zinc-200"
              >
                <span>Exclude Shorts</span>
                <span className="rounded-full border border-white/10 bg-white/[0.04] px-2 py-0.5 font-mono text-xs tabular-nums text-zinc-400">
                  {counts.shortsUrlCount.toLocaleString()}
                </span>
              </label>
            </div>
          )}
        </div>

        {/* Native disclosure explaining Google Takeout's Shorts limitation when no /shorts/ URLs exist */}
        {summary.shortsUrlCount === 0 && (
          <details className="group border-t border-white/[0.06] pt-3 text-xs text-zinc-400">
            <summary className="inline-flex cursor-pointer list-none items-center gap-1.5 text-zinc-400 transition-colors hover:text-zinc-200 [&::-webkit-details-marker]:hidden">
              <HelpCircle className="h-3.5 w-3.5 shrink-0 text-zinc-500" aria-hidden="true" />
              <span>Why is there no Shorts filter?</span>
              <ChevronDown
                className="h-3.5 w-3.5 shrink-0 text-zinc-500 transition-transform duration-200 group-open:rotate-180"
                aria-hidden="true"
              />
            </summary>
            <p className="mt-2.5 max-w-4xl leading-6 text-zinc-400">
              Google Takeout exports YouTube Shorts as standard{" "}
              <code className="font-mono text-red-200">youtube.com/watch?v=...</code> URLs with no duration or Shorts
              flag, and <code className="font-mono text-zinc-300">#shorts</code> only appears when a creator manually
              types it in the title. Because Playback Stats runs 100% locally without calling YouTube APIs, a Shorts
              toggle is only shown when an export includes explicit{" "}
              <code className="font-mono text-zinc-300">/shorts/</code> links.
            </p>
          </details>
        )}
      </div>
    </search>
  )
}

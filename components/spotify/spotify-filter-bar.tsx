"use client"

import { RotateCcw } from "lucide-react"

import type { SpotifyAnalysisRange } from "@/lib/spotify-analysis"

interface SpotifyFilterBarProps {
  availableYears: number[]
  range: SpotifyAnalysisRange
  dateRangeLabel: string
  onChange: (nextRange: SpotifyAnalysisRange) => void
}

export default function SpotifyFilterBar({
  availableYears,
  range,
  dateRangeLabel,
  onChange,
}: SpotifyFilterBarProps) {
  const featuredYear = availableYears[0]
  const olderYears = availableYears.slice(1)
  const featuredYearRange: SpotifyAnalysisRange | null = featuredYear ? `year:${featuredYear}` : null
  const selectedOlderYear = olderYears.some((year) => `year:${year}` === range) ? range : ""
  const isDefault = range === "all"

  const pillClass = (active: boolean) =>
    active
      ? "inline-flex items-center gap-1.5 rounded-lg border border-[#1DB954]/45 bg-[#1DB954]/15 px-3 py-1.5 text-xs font-semibold text-emerald-100 transition-colors"
      : "inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.025] px-3 py-1.5 text-xs font-medium text-zinc-400 transition-colors hover:border-white/20 hover:text-white"

  return (
    <search
      aria-label="Spotify period filters"
      translate="no"
      className="notranslate block border-y border-white/[0.08] py-4"
    >
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <span className="mr-1 font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-zinc-500">
            Edition
          </span>
          <button
            type="button"
            aria-pressed={range === "all"}
            onClick={() => onChange("all")}
            className={pillClass(range === "all")}
          >
            All time
          </button>

          {featuredYear && featuredYearRange && (
            <button
              type="button"
              aria-pressed={range === featuredYearRange}
              onClick={() => onChange(featuredYearRange)}
              className={pillClass(range === featuredYearRange)}
            >
              <span>{featuredYear}</span>
              {featuredYear === 2026 && (
                <span className="rounded bg-[#1DB954]/25 px-1.5 py-0.5 text-[11px] font-semibold leading-none text-[#86efac]">
                  Wrapped
                </span>
              )}
            </button>
          )}

          <button
            type="button"
            aria-pressed={range === "last12Months"}
            onClick={() => onChange("last12Months")}
            className={pillClass(range === "last12Months")}
          >
            Latest 12 months
          </button>

          {olderYears.length > 0 && (
            <select
              aria-label="Choose another year"
              value={selectedOlderYear}
              onChange={(event) => {
                const value = event.target.value as SpotifyAnalysisRange | ""
                if (value) onChange(value)
              }}
              className="h-8 rounded-lg border border-white/10 bg-zinc-900 px-2.5 text-xs font-medium text-zinc-200 outline-none transition-colors focus:border-[#1DB954]/60"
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
          <span className="font-mono tabular-nums">{dateRangeLabel}</span>
          {!isDefault && (
            <button
              type="button"
              onClick={() => onChange("all")}
              className="inline-flex items-center gap-1 font-medium text-[#4ade80] transition-colors hover:text-emerald-200"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Reset</span>
            </button>
          )}
        </div>
      </div>
    </search>
  )
}

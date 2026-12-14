"use client"

import { useMemo, useState } from "react"

import type {
  SpotifyAnalysis,
  SpotifyAnalysisRange,
  SpotifyDailyEntry,
  SpotifyMonthlyChapter,
} from "@/lib/spotify-analysis"

interface SpotifyMonthlyChronicleProps {
  monthlyChapters: SpotifyMonthlyChapter[]
  daily: SpotifyDailyEntry[]
  yearly: SpotifyAnalysis["yearly"]
  onSelectYear?: (range: SpotifyAnalysisRange) => void
}

const MONTH_SHORT_FMT = new Intl.DateTimeFormat("en-US", { month: "short", timeZone: "UTC" })
const MONTH_FULL_FMT = new Intl.DateTimeFormat("en-US", { month: "long", year: "numeric", timeZone: "UTC" })
const DAY_FULL_FMT = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" })
const DAY_SHORT_FMT = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", timeZone: "UTC" })

function formatMonthShort(monthKey: string, includeYear: boolean): string {
  const [year, month] = monthKey.split("-").map(Number)
  const label = MONTH_SHORT_FMT.format(new Date(Date.UTC(year, month - 1, 1)))
  return includeYear ? `${label} '${String(year).slice(-2)}` : label
}

function formatMonthFull(monthKey: string): string {
  const [year, month] = monthKey.split("-").map(Number)
  return MONTH_FULL_FMT.format(new Date(Date.UTC(year, month - 1, 1)))
}

function formatDateKey(dateKey: string, short = false): string {
  const [year, month, day] = dateKey.split("-").map(Number)
  if (!year || !month || !day) return dateKey
  const date = new Date(Date.UTC(year, month - 1, day))
  return short ? DAY_SHORT_FMT.format(date) : DAY_FULL_FMT.format(date)
}

function formatHours(hours: number): string {
  if (hours < 1) return `${Math.round(hours * 60)} min`
  return `${hours.toLocaleString("en-US", { maximumFractionDigits: 1 })} hr`
}

interface CalendarCell {
  dateKey: string
  hours: number
  minutes: number
  plays: number
  level: 0 | 1 | 2 | 3 | 4
}

function buildDailyCalendar(daily: SpotifyDailyEntry[]): { cells: CalendarCell[]; spanLabel: string } {
  if (daily.length === 0) return { cells: [], spanLabel: "" }

  const byDate = new Map<string, SpotifyDailyEntry>()
  let maxMinutes = 0
  for (const item of daily) {
    byDate.set(item.date, item)
    if (item.minutes > maxMinutes) maxMinutes = item.minutes
  }

  const latestKey = daily[daily.length - 1].date
  const oldestKey = daily[0].date
  const [endY, endM, endD] = latestKey.split("-").map(Number)
  const [startY, startM, startD] = oldestKey.split("-").map(Number)
  const endUtc = Date.UTC(endY, endM - 1, endD)
  const oldestUtc = Date.UTC(startY, startM - 1, startD)

  const maxSpanDays = 364
  const spanDays = Math.min(maxSpanDays, Math.max(28, Math.round((endUtc - oldestUtc) / 86_400_000) + 1))
  const startUtc = endUtc - (spanDays - 1) * 86_400_000
  const startDate = new Date(startUtc)
  const mondayOffset = (startDate.getUTCDay() + 6) % 7
  const alignedStartUtc = startUtc - mondayOffset * 86_400_000

  const cells: CalendarCell[] = []
  const positiveMax = Math.max(1, maxMinutes)
  for (let ts = alignedStartUtc; ts <= endUtc; ts += 86_400_000) {
    const d = new Date(ts)
    const key = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}-${String(d.getUTCDate()).padStart(2, "0")}`
    const entry = byDate.get(key)
    const minutes = entry?.minutes ?? 0
    const hours = entry?.hours ?? 0
    const plays = entry?.plays ?? 0
    let level: 0 | 1 | 2 | 3 | 4 = 0
    if (minutes > 0) {
      const ratio = minutes / positiveMax
      if (ratio <= 0.2) level = 1
      else if (ratio <= 0.45) level = 2
      else if (ratio <= 0.72) level = 3
      else level = 4
    }
    cells.push({ dateKey: key, hours, minutes, plays, level })
  }

  const firstVisible = cells[0]?.dateKey
  const spanLabel = firstVisible ? `${formatDateKey(firstVisible, true)} – ${formatDateKey(latestKey)}` : ""
  return { cells, spanLabel }
}

const HEAT_LEVEL_CLASSES: Record<CalendarCell["level"], string> = {
  0: "bg-white/[0.045]",
  1: "bg-[#1DB954]/25",
  2: "bg-[#1DB954]/50",
  3: "bg-[#1DB954]/75",
  4: "bg-[#1DB954]",
}

export default function SpotifyMonthlyChronicle({
  monthlyChapters,
  daily,
  yearly,
  onSelectYear,
}: SpotifyMonthlyChronicleProps) {
  const visibleChapters = useMemo(() => monthlyChapters.slice(-12), [monthlyChapters])
  const spansMultipleYears = useMemo(() => {
    if (visibleChapters.length < 2) return false
    return visibleChapters[0].month.slice(0, 4) !== visibleChapters[visibleChapters.length - 1].month.slice(0, 4)
  }, [visibleChapters])

  const peakMonthKey = useMemo(() => {
    if (visibleChapters.length === 0) return ""
    return visibleChapters.reduce((best, item) => (item.hours > best.hours ? item : best), visibleChapters[0]).month
  }, [visibleChapters])

  const [selectedMonthKey, setSelectedMonthKey] = useState<string>("")
  const activeChapter = useMemo(
    () =>
      visibleChapters.find((chapter) => chapter.month === selectedMonthKey) ??
      visibleChapters.find((chapter) => chapter.month === peakMonthKey) ??
      visibleChapters[0],
    [peakMonthKey, selectedMonthKey, visibleChapters],
  )

  const { cells: calendarCells, spanLabel: calendarSpanLabel } = useMemo(
    () => buildDailyCalendar(daily),
    [daily],
  )
  const [hoveredCell, setHoveredCell] = useState<CalendarCell | null>(null)

  if (visibleChapters.length === 0 || !activeChapter) return null

  const maxMonthHours = Math.max(0.1, ...visibleChapters.map((c) => c.hours))
  const isPeakSelected = activeChapter.month === peakMonthKey
  const activeMonthDailyMin = activeChapter.activeDays > 0
    ? Math.round((activeChapter.hours * 60) / activeChapter.activeDays)
    : 0

  return (
    <section aria-labelledby="spotify-chronicle-title" className="border-b border-white/[0.08] py-12 sm:py-14">
      <div className="mb-8 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <span className="font-mono text-xs text-zinc-500">02 / LISTENING CHRONICLE</span>
          <h2
            id="spotify-chronicle-title"
            className="mt-2 text-2xl font-semibold tracking-[-0.03em] text-white sm:text-3xl"
          >
            How your soundtrack unfolded, month by month
          </h2>
        </div>
        <p className="text-sm text-zinc-400">
          {monthlyChapters.length > 12
            ? `Showing the latest 12 of ${monthlyChapters.length} months — select any month to inspect.`
            : "Select any month to inspect the artist and spike that defined it."}
        </p>
      </div>

      <div translate="no" className="notranslate rounded-2xl border border-white/[0.08] bg-white/[0.02] p-5 sm:p-7">
        {/* Selected Month Focus Strip */}
        <div className="flex flex-col gap-5 border-b border-white/[0.08] pb-6 md:flex-row md:items-end md:justify-between">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2 font-mono text-xs text-[#4ade80]">
              <span>{formatMonthFull(activeChapter.month).toUpperCase()}</span>
              <span className="text-zinc-600">·</span>
              <span className="text-zinc-400">
                {isPeakSelected ? "PEAK MONTH" : `${activeChapter.activeDays} ACTIVE DAYS`}
              </span>
            </div>
            <h3 className="mt-2 text-xl font-semibold tracking-[-0.02em] text-white sm:text-2xl">
              <span>
                {`${formatHours(activeChapter.hours)}${
                  activeChapter.topArtist ? ` — led by ${activeChapter.topArtist}` : ""
                }`}
              </span>
            </h3>
            <p className="mt-1 text-sm text-zinc-400">
              <span>
                {`${activeChapter.plays.toLocaleString("en-US")} qualified 30s+ plays.${
                  activeChapter.peakDate && activeChapter.peakHours
                    ? ` Busiest day was ${formatDateKey(activeChapter.peakDate, true)} with ${formatHours(activeChapter.peakHours)}.`
                    : ""
                }`}
              </span>
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-6 font-mono text-xs">
            {activeChapter.topArtist && (
              <>
                <div className="max-w-[180px]">
                  <span className="block text-zinc-500">TOP ARTIST</span>
                  <span className="mt-1 block truncate text-sm font-semibold text-white" title={activeChapter.topArtist}>
                    {activeChapter.topArtist}
                  </span>
                </div>
                <div className="h-8 w-px bg-white/[0.08]" />
              </>
            )}
            <div>
              <span className="block text-zinc-500">ACTIVE AVG</span>
              <span className="mt-1 block text-sm font-semibold tabular-nums text-white">
                {`${activeMonthDailyMin} min / day`}
              </span>
            </div>
          </div>
        </div>

        {/* Interactive Monthly Columns */}
        <div
          role="listbox"
          aria-label="Monthly listening breakdown"
          className="mt-6 grid grid-cols-4 gap-2 sm:grid-cols-6 lg:grid-cols-12 lg:gap-2.5"
        >
          {visibleChapters.map((chapter) => {
            const active = chapter.month === activeChapter.month
            const heightPct = chapter.hours > 0 ? Math.max(14, Math.round((chapter.hours / maxMonthHours) * 100)) : 6
            const artistChip = chapter.topArtist ? chapter.topArtist.split(" ")[0] : ""

            return (
              <button
                key={chapter.month}
                type="button"
                role="option"
                aria-selected={active}
                onClick={() => setSelectedMonthKey(chapter.month)}
                className={`group flex flex-col items-center rounded-xl border p-2.5 text-left transition-colors ${
                  active
                    ? "border-[#1DB954]/50 bg-[#1DB954]/[0.1]"
                    : "border-transparent bg-white/[0.02] hover:border-white/10 hover:bg-white/[0.04]"
                }`}
              >
                <span
                  className={`font-mono text-[11px] tabular-nums ${
                    active ? "font-semibold text-white" : "text-zinc-500 group-hover:text-zinc-300"
                  }`}
                >
                  {chapter.hours < 10 ? `${chapter.hours.toFixed(1)}h` : `${Math.round(chapter.hours)}h`}
                </span>
                <div className="my-2.5 flex h-24 w-full items-end justify-center">
                  <div
                    className={`w-full max-w-[26px] rounded-t-[4px] transition-all duration-300 ${
                      active ? "bg-[#1DB954]" : "bg-white/[0.16] group-hover:bg-white/[0.28]"
                    }`}
                    style={{ height: `${heightPct}%` }}
                  />
                </div>
                <span className={`font-mono text-xs ${active ? "font-semibold text-[#4ade80]" : "text-zinc-400"}`}>
                  {formatMonthShort(chapter.month, spansMultipleYears)}
                </span>
                {artistChip && (
                  <span className="mt-0.5 w-full truncate text-center text-[10px] text-zinc-500">
                    {artistChip}
                  </span>
                )}
              </button>
            )
          })}
        </div>

        {/* 52-Week Daily Activity Calendar Heatmap */}
        {calendarCells.length > 0 && (
          <div className="mt-8 border-t border-white/[0.08] pt-6">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <span className="font-mono text-xs font-medium text-zinc-300">Daily listening cadence</span>
                <span
                  aria-live="polite"
                  className={`font-mono text-xs tabular-nums ${hoveredCell ? "text-[#4ade80]" : "text-zinc-500"}`}
                >
                  {hoveredCell ? (
                    <span key="heatmap-hovered">
                      {`${formatDateKey(hoveredCell.dateKey)} · ${formatHours(hoveredCell.hours)} · ${hoveredCell.plays.toLocaleString("en-US")} ${hoveredCell.plays === 1 ? "play" : "plays"}`}
                    </span>
                  ) : (
                    <span key="heatmap-idle">
                      {calendarSpanLabel || "Hover or focus any day to inspect"}
                    </span>
                  )}
                </span>
              </div>

              <div className="flex items-center gap-1.5 font-mono text-[11px] text-zinc-500" aria-hidden="true">
                <span>Less</span>
                <span className="h-2.5 w-2.5 rounded-[2px] bg-white/[0.045]" />
                <span className="h-2.5 w-2.5 rounded-[2px] bg-[#1DB954]/25" />
                <span className="h-2.5 w-2.5 rounded-[2px] bg-[#1DB954]/50" />
                <span className="h-2.5 w-2.5 rounded-[2px] bg-[#1DB954]/75" />
                <span className="h-2.5 w-2.5 rounded-[2px] bg-[#1DB954]" />
                <span>More</span>
              </div>
            </div>

            <div className="overflow-x-auto pb-2">
              <div className="inline-grid grid-flow-col grid-rows-7 gap-[3px]">
                {calendarCells.map((cell) => {
                  const label = `${formatDateKey(cell.dateKey)}: ${formatHours(cell.hours)}, ${cell.plays} qualified ${cell.plays === 1 ? "play" : "plays"}`
                  return (
                    <button
                      key={cell.dateKey}
                      type="button"
                      aria-label={label}
                      onMouseEnter={() => setHoveredCell(cell)}
                      onFocus={() => setHoveredCell(cell)}
                      onMouseLeave={() => setHoveredCell(null)}
                      className={`h-[11px] w-[11px] rounded-[2px] transition-transform hover:scale-125 focus-visible:scale-125 ${HEAT_LEVEL_CLASSES[cell.level]}`}
                    />
                  )
                })}
              </div>
            </div>
          </div>
        )}

        {/* Yearly Snapshot Strip */}
        {yearly.length > 1 && (
          <div className="mt-6 border-t border-white/[0.08] pt-5">
            <div className="mb-3 flex items-center justify-between">
              <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-zinc-500">
                The years in music
              </span>
              <span className="text-xs text-zinc-500">Click any year to switch edition</span>
            </div>
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-5">
              {[...yearly].reverse().map((item) => {
                const yearNum = Number(item.year)
                return (
                  <button
                    key={item.year}
                    type="button"
                    onClick={() => {
                      if (onSelectYear && Number.isInteger(yearNum)) {
                        onSelectYear(`year:${yearNum}`)
                      }
                    }}
                    className="rounded-xl border border-white/[0.07] bg-black/25 p-3 text-left transition-colors hover:border-[#1DB954]/40 hover:bg-[#1DB954]/[0.07]"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <strong className="font-mono text-base text-white">{item.year}</strong>
                      <span className="font-mono text-xs font-semibold text-[#4ade80]">
                        {formatHours(item.hours)}
                      </span>
                    </div>
                    <p className="mt-1 text-[11px] text-zinc-500">
                      {`${item.plays.toLocaleString("en-US")} plays · ${item.uniqueArtists.toLocaleString("en-US")} artists`}
                    </p>
                  </button>
                )
              })}
            </div>
          </div>
        )}
      </div>
    </section>
  )
}

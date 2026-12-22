"use client"

import { useMemo, useState } from "react"

import type { YoutubeDailyView, YoutubeMonthlyChapter } from "@/lib/youtube-analysis"

interface MonthlyChronicleProps {
  dailyViews: YoutubeDailyView[]
  monthlyChapters?: YoutubeMonthlyChapter[]
}

const MONTH_SHORT_FMT = new Intl.DateTimeFormat("en-US", { month: "short", timeZone: "UTC" })
const MONTH_FULL_FMT = new Intl.DateTimeFormat("en-US", { month: "long", year: "numeric", timeZone: "UTC" })
const DAY_FULL_FMT = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" })
const DAY_SHORT_FMT = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", timeZone: "UTC" })

function formatMonthShort(monthKey: string, includeYear: boolean): string {
  const [year, month] = monthKey.split("-").map(Number)
  const date = new Date(Date.UTC(year, month - 1, 1))
  const label = MONTH_SHORT_FMT.format(date)
  return includeYear ? `${label} '${String(year).slice(-2)}` : label
}

function formatMonthFull(monthKey: string): string {
  const [year, month] = monthKey.split("-").map(Number)
  return MONTH_FULL_FMT.format(new Date(Date.UTC(year, month - 1, 1)))
}

function formatDateKey(dateKey: string, short = false): string {
  const [year, month, day] = dateKey.split("-").map(Number)
  const date = new Date(Date.UTC(year, month - 1, day))
  return short ? DAY_SHORT_FMT.format(date) : DAY_FULL_FMT.format(date)
}

function deriveChaptersFromDailyViews(dailyViews: YoutubeDailyView[]): YoutubeMonthlyChapter[] {
  const map = new Map<string, { count: number; peakDate?: string; peakCount: number; activeDays: number }>()
  for (const item of dailyViews) {
    const month = item.date.slice(0, 7)
    const entry = map.get(month) ?? { count: 0, peakCount: 0, activeDays: 0 }
    entry.count += item.count
    entry.activeDays += 1
    if (item.count > entry.peakCount) {
      entry.peakCount = item.count
      entry.peakDate = item.date
    }
    map.set(month, entry)
  }
  return [...map.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([month, entry]) => ({
      month,
      count: entry.count,
      topChannelCount: 0,
      peakDate: entry.peakDate,
      peakCount: entry.peakCount,
      activeDays: entry.activeDays,
    }))
}

interface CalendarCell {
  dateKey: string
  count: number
  level: 0 | 1 | 2 | 3 | 4
}

function buildActivityGrid(dailyViews: YoutubeDailyView[]): { cells: CalendarCell[]; spanLabel: string } {
  if (dailyViews.length === 0) return { cells: [], spanLabel: "" }

  const countByDate = new Map<string, number>()
  let maxDaily = 0
  for (const item of dailyViews) {
    countByDate.set(item.date, item.count)
    if (item.count > maxDaily) maxDaily = item.count
  }

  const latestKey = dailyViews[dailyViews.length - 1].date
  const oldestKey = dailyViews[0].date
  const [endY, endM, endD] = latestKey.split("-").map(Number)
  const [startY, startM, startD] = oldestKey.split("-").map(Number)
  const endUtc = Date.UTC(endY, endM - 1, endD)
  const oldestUtc = Date.UTC(startY, startM - 1, startD)

  // Cap grid to latest 52 weeks (364 days) so dense multi-year histories stay readable.
  const maxSpanDays = 364
  const spanDays = Math.min(maxSpanDays, Math.max(28, Math.round((endUtc - oldestUtc) / 86_400_000) + 1))
  const startUtc = endUtc - (spanDays - 1) * 86_400_000

  // Align start back to Monday for clean 7-row weekly columns.
  const startDate = new Date(startUtc)
  const mondayOffset = (startDate.getUTCDay() + 6) % 7
  const alignedStartUtc = startUtc - mondayOffset * 86_400_000

  const cells: CalendarCell[] = []
  const positiveMax = Math.max(1, maxDaily)
  for (let ts = alignedStartUtc; ts <= endUtc; ts += 86_400_000) {
    const d = new Date(ts)
    const key = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}-${String(d.getUTCDate()).padStart(2, "0")}`
    const count = countByDate.get(key) ?? 0
    let level: 0 | 1 | 2 | 3 | 4 = 0
    if (count > 0) {
      const ratio = count / positiveMax
      if (ratio <= 0.2) level = 1
      else if (ratio <= 0.45) level = 2
      else if (ratio <= 0.72) level = 3
      else level = 4
    }
    cells.push({ dateKey: key, count, level })
  }

  const firstVisible = cells[0]?.dateKey
  const spanLabel = firstVisible
    ? `${formatDateKey(firstVisible, true)} – ${formatDateKey(latestKey)}`
    : ""

  return { cells, spanLabel }
}

const HEAT_LEVEL_CLASSES: Record<CalendarCell["level"], string> = {
  0: "bg-white/[0.045]",
  1: "bg-red-500/25",
  2: "bg-red-500/50",
  3: "bg-red-500/75",
  4: "bg-red-500",
}

export default function MonthlyChronicle({ dailyViews, monthlyChapters }: MonthlyChronicleProps) {
  const allChapters = useMemo(
    () => (monthlyChapters?.length ? monthlyChapters : deriveChaptersFromDailyViews(dailyViews)),
    [dailyViews, monthlyChapters],
  )

  // Show the latest 12 months in the interactive column strip so bars stay uncluttered.
  const visibleChapters = useMemo(() => allChapters.slice(-12), [allChapters])
  const spansMultipleYears = useMemo(() => {
    if (visibleChapters.length < 2) return false
    return visibleChapters[0].month.slice(0, 4) !== visibleChapters[visibleChapters.length - 1].month.slice(0, 4)
  }, [visibleChapters])

  const peakMonthKey = useMemo(() => {
    if (visibleChapters.length === 0) return ""
    return visibleChapters.reduce((best, item) => (item.count > best.count ? item : best), visibleChapters[0]).month
  }, [visibleChapters])

  const [selectedMonthKey, setSelectedMonthKey] = useState<string>("")
  const activeChapter = useMemo(() => {
    return (
      visibleChapters.find((chapter) => chapter.month === selectedMonthKey) ??
      visibleChapters.find((chapter) => chapter.month === peakMonthKey) ??
      visibleChapters[0]
    )
  }, [peakMonthKey, selectedMonthKey, visibleChapters])

  const { cells: calendarCells, spanLabel: calendarSpanLabel } = useMemo(
    () => buildActivityGrid(dailyViews),
    [dailyViews],
  )
  const [hoveredCell, setHoveredCell] = useState<CalendarCell | null>(null)

  if (visibleChapters.length === 0) return null

  const maxMonthCount = Math.max(1, ...visibleChapters.map((c) => c.count))
  const isPeakSelected = activeChapter.month === peakMonthKey
  const activeMonthDailyAvg = (activeChapter.count / Math.max(1, activeChapter.activeDays)).toFixed(1)

  return (
    <section aria-labelledby="monthly-chronicle-title" className="border-b border-white/[0.08] py-12 sm:py-14">
      <div className="mb-8 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <span className="font-mono text-xs text-zinc-500">02 / MONTHLY CHRONICLE</span>
          <h2
            id="monthly-chronicle-title"
            className="mt-2 text-2xl font-semibold tracking-[-0.03em] text-white sm:text-3xl"
          >
            How your watching unfolded, month by month
          </h2>
        </div>
        <p className="text-sm text-zinc-400">
          {allChapters.length > 12
            ? `Showing the latest 12 of ${allChapters.length} months — select any month to inspect.`
            : "Select any month to inspect the creator and spike that defined it."}
        </p>
      </div>

      <div translate="no" className="notranslate rounded-2xl border border-white/[0.08] bg-white/[0.02] p-5 sm:p-7">
        {/* Selected Month Focus Strip */}
        <div className="flex flex-col gap-5 border-b border-white/[0.08] pb-6 md:flex-row md:items-end md:justify-between">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2 font-mono text-xs text-red-400">
              <span>{formatMonthFull(activeChapter.month).toUpperCase()}</span>
              <span className="text-zinc-600">·</span>
              <span className="text-zinc-400">
                {isPeakSelected ? "PEAK MONTH" : `${activeChapter.activeDays} ACTIVE DAYS`}
              </span>
            </div>
            <h3 className="mt-2 text-xl font-semibold tracking-[-0.02em] text-white sm:text-2xl">
              <span>
                {`${activeChapter.count.toLocaleString("en-US")} ${activeChapter.count === 1 ? "video" : "videos"}${
                  activeChapter.topChannel ? ` — led by ${activeChapter.topChannel}` : ""
                }`}
              </span>
            </h3>
            <p className="mt-1 text-sm text-zinc-400">
              <span>
                {`${
                  activeChapter.topChannel && activeChapter.topChannelCount > 0
                    ? `${activeChapter.topChannelCount.toLocaleString("en-US")} plays from your #1 channel that month.`
                    : "Monthly playback activity across this period."
                }${
                  activeChapter.peakDate && activeChapter.peakCount > 0
                    ? ` Busiest day was ${formatDateKey(activeChapter.peakDate, true)} with ${activeChapter.peakCount.toLocaleString("en-US")} videos.`
                    : ""
                }`}
              </span>
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-6 font-mono text-xs">
            {activeChapter.topChannel && (
              <>
                <div className="max-w-[180px]">
                  <span className="block text-zinc-500">TOP CREATOR</span>
                  <span className="mt-1 block truncate text-sm font-semibold text-white" title={activeChapter.topChannel}>
                    {activeChapter.topChannel}
                  </span>
                </div>
                <div className="h-8 w-px bg-white/[0.08]" />
              </>
            )}
            <div>
              <span className="block text-zinc-500">ACTIVE AVG</span>
              <span className="mt-1 block text-sm font-semibold tabular-nums text-white">
                {activeMonthDailyAvg} / day
              </span>
            </div>
          </div>
        </div>

        {/* Interactive Monthly Bar Columns */}
        <div
          role="listbox"
          aria-label="Monthly viewing breakdown"
          className="mt-6 grid grid-cols-4 gap-2 sm:grid-cols-6 lg:grid-cols-12 lg:gap-2.5"
        >
          {visibleChapters.map((chapter) => {
            const active = chapter.month === activeChapter.month
            const heightPct = Math.max(14, Math.round((chapter.count / maxMonthCount) * 100))
            const creatorChip = chapter.topChannel ? chapter.topChannel.split(" ")[0] : ""

            return (
              <button
                key={chapter.month}
                type="button"
                role="option"
                aria-selected={active}
                onClick={() => setSelectedMonthKey(chapter.month)}
                className={`group flex flex-col items-center rounded-xl border p-2.5 text-left transition-colors ${
                  active
                    ? "border-red-400/45 bg-red-500/[0.09]"
                    : "border-transparent bg-white/[0.02] hover:border-white/10 hover:bg-white/[0.04]"
                }`}
              >
                <span
                  className={`font-mono text-[11px] tabular-nums ${
                    active ? "font-semibold text-white" : "text-zinc-500 group-hover:text-zinc-300"
                  }`}
                >
                  {chapter.count.toLocaleString("en-US")}
                </span>
                <div className="my-2.5 flex h-24 w-full items-end justify-center">
                  <div
                    className={`w-full max-w-[26px] rounded-t-[4px] transition-all duration-300 ${
                      active ? "bg-red-500" : "bg-white/[0.16] group-hover:bg-white/[0.28]"
                    }`}
                    style={{ height: `${heightPct}%` }}
                  />
                </div>
                <span className={`font-mono text-xs ${active ? "font-semibold text-red-300" : "text-zinc-400"}`}>
                  {formatMonthShort(chapter.month, spansMultipleYears)}
                </span>
                {creatorChip && (
                  <span className="mt-0.5 w-full truncate text-center text-[10px] text-zinc-500">
                    {creatorChip}
                  </span>
                )}
              </button>
            )
          })}
        </div>

        {/* Daily Activity Calendar Heatmap (up to 52 weeks) */}
        {calendarCells.length > 0 && (
          <div className="mt-8 min-w-0 border-t border-white/[0.08] pt-6">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <span className="font-mono text-xs font-medium text-zinc-300">Daily activity cadence</span>
                <span
                  aria-live="polite"
                  className={`font-mono text-xs tabular-nums ${hoveredCell ? "text-red-300" : "text-zinc-500"}`}
                >
                  {hoveredCell ? (
                    <span key="heatmap-hovered">
                      {`${formatDateKey(hoveredCell.dateKey)} · ${hoveredCell.count.toLocaleString("en-US")} ${hoveredCell.count === 1 ? "video" : "videos"}`}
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
                <span className="h-2.5 w-2.5 rounded-[2px] bg-red-500/25" />
                <span className="h-2.5 w-2.5 rounded-[2px] bg-red-500/50" />
                <span className="h-2.5 w-2.5 rounded-[2px] bg-red-500/75" />
                <span className="h-2.5 w-2.5 rounded-[2px] bg-red-500" />
                <span>More</span>
              </div>
            </div>

            <div className="overflow-x-auto pb-2">
              <div className="inline-grid grid-flow-col grid-rows-7 gap-[3px]">
                {calendarCells.map((cell) => {
                  const label = `${formatDateKey(cell.dateKey)}: ${cell.count} ${cell.count === 1 ? "video" : "videos"}`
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
      </div>
    </section>
  )
}

"use client"

import { useMemo, useState } from "react"

import type { TikTokDailyPoint } from "@/lib/tiktok-analysis"
import { cn } from "@/lib/utils"

interface TikTokActivityChronicleProps {
  dailyPoints: TikTokDailyPoint[]
  totalWatches: number
  activeDays: number
  spanDays: number
  avgPerActiveDay: number
  longestStreakDays: number
  longestStreakStart: string
  longestStreakEnd: string
  busiestDay: { date: string; count: number } | null
  intlLocale: string
}

interface CalendarCell {
  dateKey: string
  monthKey: string
  count: number
  level: 0 | 1 | 2 | 3 | 4
  inSpan: boolean
}

interface MonthMarker {
  weekIndex: number
  label: string
}

interface ChronicleBucket {
  key: string
  monthKey?: string
  shortLabel: string
  fullLabel: string
  count: number
  activeDays: number
  peakDate?: string
  peakCount: number
  sharePct: number
}

const HEAT_LEVEL_CLASSES: Record<CalendarCell["level"], string> = {
  0: "bg-white/[0.045]",
  1: "bg-[#FE2C55]/25",
  2: "bg-[#FE2C55]/45",
  3: "bg-[#FE2C55]/70",
  4: "bg-[#FE2C55]",
}

const WEEKDAY_RAIL_LABELS: readonly (string | null)[] = ["Mon", null, "Wed", null, "Fri", null, null]

function parseDateKeyUtc(dateKey: string): number {
  const [y, m, d] = dateKey.split("-").map(Number)
  return Date.UTC(y, m - 1, d)
}

function formatUtcDateKey(dateKey: string, intlLocale: string, includeYear = true): string {
  const date = new Date(parseDateKeyUtc(dateKey))
  return new Intl.DateTimeFormat(intlLocale, {
    month: "short",
    day: "numeric",
    ...(includeYear ? { year: "numeric" } : {}),
    timeZone: "UTC",
  }).format(date)
}

function formatMonthLabel(monthKey: string, intlLocale: string, mode: "short" | "full", includeYear = false): string {
  const [year, month] = monthKey.split("-").map(Number)
  const date = new Date(Date.UTC(year, month - 1, 1))
  if (mode === "full") {
    return new Intl.DateTimeFormat(intlLocale, { month: "long", year: "numeric", timeZone: "UTC" }).format(date)
  }
  const short = new Intl.DateTimeFormat(intlLocale, { month: "short", timeZone: "UTC" }).format(date)
  return includeYear ? `${short} '${String(year).slice(-2)}` : short
}

function buildWeeklyCalendar(dailyPoints: TikTokDailyPoint[], intlLocale: string): {
  cells: CalendarCell[]
  weekCount: number
  monthMarkers: MonthMarker[]
  spanLabel: string
} {
  if (dailyPoints.length === 0) {
    return { cells: [], weekCount: 0, monthMarkers: [], spanLabel: "" }
  }

  const countByDate = new Map<string, number>()
  let maxDaily = 0
  for (const pt of dailyPoints) {
    countByDate.set(pt.date, pt.count)
    if (pt.count > maxDaily) maxDaily = pt.count
  }

  const oldestKey = dailyPoints[0].date
  const latestKey = dailyPoints[dailyPoints.length - 1].date
  const oldestUtc = parseDateKeyUtc(oldestKey)
  const endUtc = parseDateKeyUtc(latestKey)

  // Cap grid to latest 52 weeks (364 days) so multi-year merged archives stay scannable.
  const spanDays = Math.min(364, Math.max(28, Math.round((endUtc - oldestUtc) / 86_400_000) + 1))
  const windowStartUtc = endUtc - (spanDays - 1) * 86_400_000

  // Align start back to Monday for 7-row weekly columns (Mon..Sun).
  const mondayOffset = (new Date(windowStartUtc).getUTCDay() + 6) % 7
  const alignedStartUtc = windowStartUtc - mondayOffset * 86_400_000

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
    cells.push({
      dateKey: key,
      monthKey: key.slice(0, 7),
      count,
      level,
      inSpan: ts >= oldestUtc && ts <= endUtc,
    })
  }

  const weekCount = Math.ceil(cells.length / 7)
  const monthMarkers: MonthMarker[] = []
  let lastMarkedWeek = -10
  let prevMonth = ""

  for (let w = 0; w < weekCount; w += 1) {
    const colStart = w * 7
    const colEnd = Math.min(cells.length, colStart + 7)
    // Prefer the month of the first day of a new month inside this column, otherwise column start.
    let markerMonth = ""
    if (w === 0) {
      const firstInSpan = cells.slice(colStart, colEnd).find((c) => c.inSpan) ?? cells[colStart]
      markerMonth = firstInSpan.monthKey
    } else {
      for (let i = colStart; i < colEnd; i += 1) {
        if (cells[i].dateKey.endsWith("-01")) {
          markerMonth = cells[i].monthKey
          break
        }
      }
    }

    if (markerMonth && markerMonth !== prevMonth) {
      if (w - lastMarkedWeek >= 2 || w === 0) {
        monthMarkers.push({
          weekIndex: w,
          label: formatMonthLabel(markerMonth, intlLocale, "short", false),
        })
        lastMarkedWeek = w
      }
      prevMonth = markerMonth
    }
  }

  const firstVisible = cells.find((c) => c.inSpan)?.dateKey ?? cells[0]?.dateKey ?? oldestKey
  const sameYear = firstVisible.slice(0, 4) === latestKey.slice(0, 4)
  const spanLabel = `${formatUtcDateKey(firstVisible, intlLocale, !sameYear)} – ${formatUtcDateKey(latestKey, intlLocale, true)}`

  return { cells, weekCount, monthMarkers, spanLabel }
}

function buildChronicleBuckets(
  dailyPoints: TikTokDailyPoint[],
  totalWatches: number,
  intlLocale: string,
): { mode: "monthly" | "weekly"; buckets: ChronicleBucket[]; totalMonthCount: number } {
  if (dailyPoints.length === 0) {
    return { mode: "monthly", buckets: [], totalMonthCount: 0 }
  }

  const safeTotal = Math.max(1, totalWatches)
  const byMonth = new Map<string, { count: number; activeDays: number; peakDate?: string; peakCount: number }>()
  for (const pt of dailyPoints) {
    const month = pt.date.slice(0, 7)
    const entry = byMonth.get(month) ?? { count: 0, activeDays: 0, peakCount: 0 }
    entry.count += pt.count
    entry.activeDays += 1
    if (pt.count > entry.peakCount) {
      entry.peakCount = pt.count
      entry.peakDate = pt.date
    }
    byMonth.set(month, entry)
  }

  // Expand contiguous calendar months between oldest and latest so quiet months stay visible.
  const [startY, startM] = dailyPoints[0].date.split("-").map(Number)
  const [endY, endM] = dailyPoints[dailyPoints.length - 1].date.split("-").map(Number)
  const allMonthKeys: string[] = []
  let y = startY
  let m = startM
  while (y < endY || (y === endY && m <= endM)) {
    allMonthKeys.push(`${y}-${String(m).padStart(2, "0")}`)
    m += 1
    if (m > 12) {
      m = 1
      y += 1
    }
  }

  // If the entire export falls within a single calendar month, break down by calendar week instead.
  if (allMonthKeys.length <= 1) {
    const byWeek = new Map<string, { startKey: string; endKey: string; count: number; activeDays: number; peakDate?: string; peakCount: number }>()
    for (const pt of dailyPoints) {
      const ts = parseDateKeyUtc(pt.date)
      const monOffset = (new Date(ts).getUTCDay() + 6) % 7
      const monTs = ts - monOffset * 86_400_000
      const sunTs = monTs + 6 * 86_400_000
      const dMon = new Date(monTs)
      const dSun = new Date(sunTs)
      const weekStart = `${dMon.getUTCFullYear()}-${String(dMon.getUTCMonth() + 1).padStart(2, "0")}-${String(dMon.getUTCDate()).padStart(2, "0")}`
      const weekEnd = `${dSun.getUTCFullYear()}-${String(dSun.getUTCMonth() + 1).padStart(2, "0")}-${String(dSun.getUTCDate()).padStart(2, "0")}`
      const entry = byWeek.get(weekStart) ?? {
        startKey: weekStart,
        endKey: weekEnd,
        count: 0,
        activeDays: 0,
        peakCount: 0,
      }
      entry.count += pt.count
      entry.activeDays += 1
      if (pt.count > entry.peakCount) {
        entry.peakCount = pt.count
        entry.peakDate = pt.date
      }
      byWeek.set(weekStart, entry)
    }

    const weeklyBuckets: ChronicleBucket[] = [...byWeek.entries()]
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([weekStart, entry], index) => ({
        key: weekStart,
        shortLabel: `W${index + 1}`,
        fullLabel: `${formatUtcDateKey(entry.startKey, intlLocale, false)} – ${formatUtcDateKey(entry.endKey, intlLocale, true)}`,
        count: entry.count,
        activeDays: entry.activeDays,
        peakDate: entry.peakDate,
        peakCount: entry.peakCount,
        sharePct: Math.round((entry.count / safeTotal) * 100),
      }))

    return { mode: "weekly", buckets: weeklyBuckets, totalMonthCount: 1 }
  }

  const visibleKeys = allMonthKeys.slice(-12)
  const spansMultipleYears = visibleKeys[0].slice(0, 4) !== visibleKeys[visibleKeys.length - 1].slice(0, 4)
  const buckets: ChronicleBucket[] = visibleKeys.map((monthKey) => {
    const entry = byMonth.get(monthKey) ?? { count: 0, activeDays: 0, peakCount: 0 }
    return {
      key: monthKey,
      monthKey,
      shortLabel: formatMonthLabel(monthKey, intlLocale, "short", spansMultipleYears),
      fullLabel: formatMonthLabel(monthKey, intlLocale, "full"),
      count: entry.count,
      activeDays: entry.activeDays,
      peakDate: entry.peakDate,
      peakCount: entry.peakCount,
      sharePct: Math.round((entry.count / safeTotal) * 100),
    }
  })

  return { mode: "monthly", buckets, totalMonthCount: allMonthKeys.length }
}

export default function TikTokActivityChronicle({
  dailyPoints,
  totalWatches,
  activeDays,
  spanDays,
  avgPerActiveDay,
  longestStreakDays,
  longestStreakStart,
  longestStreakEnd,
  busiestDay,
  intlLocale,
}: TikTokActivityChronicleProps) {
  const { cells: calendarCells, weekCount, monthMarkers, spanLabel } = useMemo(
    () => buildWeeklyCalendar(dailyPoints, intlLocale),
    [dailyPoints, intlLocale],
  )

  const { mode: bucketMode, buckets, totalMonthCount } = useMemo(
    () => buildChronicleBuckets(dailyPoints, totalWatches, intlLocale),
    [dailyPoints, totalWatches, intlLocale],
  )

  const peakBucketKey = useMemo(() => {
    if (buckets.length === 0) return ""
    return buckets.reduce((best, item) => (item.count > best.count ? item : best), buckets[0]).key
  }, [buckets])

  const [selectedKey, setSelectedKey] = useState<string>("")
  const [hoveredCalDay, setHoveredCalDay] = useState<string | null>(null)

  const activeBucket = useMemo(() => {
    return (
      buckets.find((b) => b.key === selectedKey) ??
      buckets.find((b) => b.key === peakBucketKey) ??
      buckets[0] ??
      null
    )
  }, [buckets, peakBucketKey, selectedKey])

  if (calendarCells.length === 0 || !activeBucket) return null

  const isCompactSpan = weekCount <= 28
  const cellSizePx = weekCount <= 14 ? 18 : isCompactSpan ? 14 : 13
  const cellGapPx = weekCount <= 14 ? 5 : isCompactSpan ? 4 : 3
  const maxBucketCount = Math.max(1, ...buckets.map((b) => b.count))
  const isPeakSelected = activeBucket.key === peakBucketKey
  const highlightedMonthKey =
    bucketMode === "monthly" && selectedKey && buckets.some((b) => b.key === selectedKey) ? selectedKey : null
  const activeBucketAvg =
    activeBucket.activeDays > 0 ? (activeBucket.count / activeBucket.activeDays).toFixed(1) : "0"
  const activeRatePct = Math.min(100, Math.round((activeDays / Math.max(1, spanDays)) * 100))

  const monthMarkerByWeek = new Map<number, string>()
  for (const marker of monthMarkers) {
    monthMarkerByWeek.set(marker.weekIndex, marker.label)
  }

  const toggleBucket = (key: string) => {
    setSelectedKey((prev) => (prev === key ? "" : key))
  }

  const heatmapBlock = (
    <div className="min-w-0">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5">
          <span className="font-mono text-xs font-medium text-zinc-300">
            {isCompactSpan ? "Daily activity" : "Daily activity cadence"}
          </span>
          {!isCompactSpan && (
            <span
              aria-live="polite"
              className={cn(
                "font-mono text-xs tabular-nums",
                hoveredCalDay ? "text-[#FE2C55]" : "text-zinc-500",
              )}
            >
              {hoveredCalDay ?? spanLabel}
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5 font-mono text-[10px] text-zinc-500" aria-hidden="true">
          <span>Less</span>
          {([0, 1, 2, 3, 4] as const).map((lvl) => (
            <span key={lvl} className={`h-2.5 w-2.5 rounded-[2px] ${HEAT_LEVEL_CLASSES[lvl]}`} />
          ))}
          <span>More</span>
        </div>
      </div>

      <div className="overflow-x-auto pb-1">
        <div className="inline-block">
          {/* Month header row aligned directly to week columns */}
          <div className="mb-1.5 flex items-end">
            <div className="w-8 shrink-0" aria-hidden="true" />
            <div
              className="grid"
              style={{
                gridTemplateColumns: `repeat(${weekCount}, ${cellSizePx}px)`,
                columnGap: `${cellGapPx}px`,
              }}
              aria-hidden="true"
            >
              {Array.from({ length: weekCount }, (_, w) => (
                <span
                  key={w}
                  className="overflow-visible whitespace-nowrap font-mono text-[10px] leading-none text-zinc-500"
                >
                  {monthMarkerByWeek.get(w) ?? ""}
                </span>
              ))}
            </div>
          </div>

          <div className="flex items-start">
            {/* Weekday axis rail */}
            <div
              className="mr-2 grid w-6 shrink-0"
              style={{
                gridTemplateRows: `repeat(7, ${cellSizePx}px)`,
                rowGap: `${cellGapPx}px`,
              }}
              aria-hidden="true"
            >
              {WEEKDAY_RAIL_LABELS.map((dayLabel, idx) => (
                <span
                  key={idx}
                  className="flex items-center font-mono text-[10px] leading-none text-zinc-500"
                >
                  {dayLabel ?? ""}
                </span>
              ))}
            </div>

            {/* 7-row weekly calendar matrix */}
            <div
              className="grid grid-flow-col"
              style={{
                gridTemplateRows: `repeat(7, ${cellSizePx}px)`,
                gridAutoColumns: `${cellSizePx}px`,
                gap: `${cellGapPx}px`,
              }}
            >
              {calendarCells.map((cell) => {
                const formattedDate = formatUtcDateKey(cell.dateKey, intlLocale, true)
                const label = `${formattedDate} · ${cell.count.toLocaleString(intlLocale)} ${cell.count === 1 ? "video" : "videos"}`
                const isDimmed = highlightedMonthKey !== null && cell.monthKey !== highlightedMonthKey
                return (
                  <button
                    key={cell.dateKey}
                    type="button"
                    aria-label={label}
                    onMouseEnter={() => setHoveredCalDay(label)}
                    onFocus={() => setHoveredCalDay(label)}
                    onMouseLeave={() => setHoveredCalDay(null)}
                    onBlur={() => setHoveredCalDay(null)}
                    className={cn(
                      "rounded-[3px] border transition-[opacity,border-color,transform] hover:border-white/70 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#FE2C55]",
                      cell.inSpan ? "border-white/[0.04]" : "border-transparent opacity-35",
                      HEAT_LEVEL_CLASSES[cell.level],
                      isDimmed && "opacity-25",
                    )}
                  />
                )
              })}
            </div>
          </div>
        </div>
      </div>

      {isCompactSpan && (
        <p
          aria-live="polite"
          className={cn(
            "mt-3.5 truncate font-mono text-[11px] tabular-nums",
            hoveredCalDay ? "text-[#FE2C55]" : "text-zinc-500",
          )}
        >
          {hoveredCalDay ?? spanLabel}
        </p>
      )}
    </div>
  )

  const breakdownBlock = (
    <div className="min-w-0 flex flex-col justify-between">
      {/* Selected period editorial readout */}
      <div className="flex flex-col gap-4 border-b border-white/[0.08] pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] uppercase tracking-[0.12em]">
            <span className="text-[#FE2C55]">{activeBucket.fullLabel}</span>
            <span className="text-zinc-600">·</span>
            <span className="text-zinc-400">
              {isPeakSelected
                ? bucketMode === "monthly"
                  ? "PEAK MONTH"
                  : "PEAK WEEK"
                : `${activeBucket.activeDays} ACTIVE ${activeBucket.activeDays === 1 ? "DAY" : "DAYS"}`}
            </span>
          </div>
          <h3 className="mt-1.5 text-xl font-semibold tracking-[-0.02em] text-white sm:text-2xl">
            {activeBucket.count.toLocaleString(intlLocale)}{" "}
            {activeBucket.count === 1 ? "video" : "videos"}{" "}
            <span className="font-normal text-zinc-400">
              across {activeBucket.activeDays} active {activeBucket.activeDays === 1 ? "day" : "days"}
            </span>
          </h3>
          <p className="mt-1 text-xs leading-5 text-zinc-400 sm:text-sm">
            {activeBucket.peakDate && activeBucket.peakCount > 0
              ? `Busiest day was ${formatUtcDateKey(activeBucket.peakDate, intlLocale, false)} with ${activeBucket.peakCount.toLocaleString(intlLocale)} videos.`
              : "No watch activity logged in this calendar window."}
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-5 font-mono text-xs">
          <div>
            <span className="block text-[10px] tracking-[0.12em] text-zinc-500">ACTIVE AVG</span>
            <span className="mt-0.5 block text-sm font-semibold tabular-nums text-white">
              {activeBucketAvg} / day
            </span>
          </div>
          <div className="h-7 w-px bg-white/[0.08]" aria-hidden="true" />
          <div>
            <span className="block text-[10px] tracking-[0.12em] text-zinc-500">SHARE</span>
            <span className="mt-0.5 block text-sm font-semibold tabular-nums text-white">
              {activeBucket.sharePct}%
            </span>
          </div>
        </div>
      </div>

      {/* Interactive Monthly / Weekly Column Strip */}
      <div
        role="group"
        aria-label={bucketMode === "monthly" ? "Monthly viewing breakdown" : "Weekly viewing breakdown"}
        className={cn(
          "mt-5 grid gap-2",
          isCompactSpan
            ? "grid-cols-[repeat(auto-fit,minmax(72px,1fr))] sm:gap-2.5"
            : "grid-cols-4 sm:grid-cols-6 lg:grid-cols-12 lg:gap-2.5",
        )}
      >
        {buckets.map((bucket) => {
          const active = bucket.key === activeBucket.key
          const isExplicitFilter = selectedKey === bucket.key
          const heightPct =
            bucket.count === 0 ? 6 : Math.max(14, Math.round((bucket.count / maxBucketCount) * 100))

          return (
            <button
              key={bucket.key}
              type="button"
              aria-pressed={isExplicitFilter}
              onClick={() => toggleBucket(bucket.key)}
              className={cn(
                "group flex min-w-0 flex-col items-center rounded-xl border p-2.5 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FE2C55]",
                active
                  ? "border-[#FE2C55]/45 bg-[#FE2C55]/[0.09]"
                  : "border-transparent bg-white/[0.02] hover:border-white/10 hover:bg-white/[0.04]",
              )}
            >
              <span
                className={cn(
                  "font-mono text-[11px] tabular-nums",
                  active ? "font-semibold text-white" : "text-zinc-500 group-hover:text-zinc-300",
                )}
              >
                {bucket.count.toLocaleString(intlLocale)}
              </span>
              <div className="my-2 flex h-24 w-full items-end justify-center">
                <div
                  className={cn(
                    "w-full rounded-t-[4px] transition-all duration-300",
                    isCompactSpan && buckets.length <= 4 ? "max-w-[36px]" : "max-w-[26px]",
                    active
                      ? "bg-[#FE2C55]"
                      : bucket.count === 0
                        ? "bg-white/[0.06]"
                        : "bg-white/[0.16] group-hover:bg-white/[0.28]",
                  )}
                  style={{ height: `${heightPct}%` }}
                />
              </div>
              <span
                className={cn(
                  "truncate font-mono text-xs",
                  active ? "font-semibold text-[#FF6B8A]" : "text-zinc-400",
                )}
              >
                {bucket.shortLabel}
              </span>
              <span className="mt-0.5 font-mono text-[10px] tabular-nums text-zinc-500">
                {bucket.activeDays}d
              </span>
            </button>
          )
        })}
      </div>
    </div>
  )

  return (
    <section aria-labelledby="tiktok-ch3-title" className="border-b border-white/[0.08] py-12 sm:py-14">
      <div className="mb-8 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <span className="font-mono text-xs text-zinc-500">03 / ACTIVITY CHRONICLE</span>
          <h2
            id="tiktok-ch3-title"
            className="mt-2 text-2xl font-semibold tracking-[-0.03em] text-white sm:text-3xl"
          >
            {longestStreakDays}-day streak across{" "}
            <span className="font-mono tabular-nums text-[#FE2C55]">{activeDays}</span> active days
          </h2>
        </div>
        <p className="text-sm text-zinc-400">
          {bucketMode === "monthly" && totalMonthCount > 12
            ? `Showing the latest 12 of ${totalMonthCount} months — click any month to filter.`
            : bucketMode === "monthly"
              ? `Spanning ${spanDays.toLocaleString(intlLocale)} calendar days — select any month to inspect.`
              : `Spanning ${spanDays.toLocaleString(intlLocale)} calendar days — select any week to inspect.`}
        </p>
      </div>

      <div translate="no" className="notranslate rounded-2xl border border-white/[0.08] bg-white/[0.02] p-5 sm:p-7">
        {isCompactSpan ? (
          <div className="grid gap-7 lg:grid-cols-[auto_minmax(0,1fr)] lg:items-stretch lg:gap-9">
            <div className="flex min-w-0 flex-col justify-between">{heatmapBlock}</div>
            <div className="min-w-0 border-t border-white/[0.08] pt-6 lg:border-l lg:border-t-0 lg:pl-9 lg:pt-0">
              {breakdownBlock}
            </div>
          </div>
        ) : (
          <div>
            {breakdownBlock}
            <div className="mt-8 border-t border-white/[0.08] pt-6">{heatmapBlock}</div>
          </div>
        )}

        {/* Archive cadence footer strip */}
        <div className="mt-6 flex flex-wrap items-center justify-between gap-x-6 gap-y-2 border-t border-white/[0.06] pt-4 font-mono text-xs text-zinc-500">
          <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5">
            <span>
              Active cadence:{" "}
              <strong className="tabular-nums text-zinc-200">
                {activeDays}/{spanDays}d
              </strong>{" "}
              ({activeRatePct}%)
            </span>
            <span>
              Streak: <strong className="tabular-nums text-zinc-200">{longestStreakDays}d</strong>
              {longestStreakDays > 1 ? ` (${longestStreakStart} – ${longestStreakEnd})` : ""}
            </span>
            {busiestDay && (
              <span>
                Peak day: <strong className="tabular-nums text-zinc-200">{busiestDay.date}</strong> (
                {busiestDay.count.toLocaleString(intlLocale)} vids)
              </span>
            )}
          </div>
          <span className="tabular-nums">
            Avg: <strong className="text-zinc-200">{avgPerActiveDay}</strong> / active day
          </span>
        </div>
      </div>
    </section>
  )
}

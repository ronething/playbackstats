"use client"

import { useMemo, useState } from "react"

import PolarRhythmClock from "@/components/mobile/polar-rhythm-clock"
import type {
  YoutubeAdvancedStats,
  YoutubeHourlyView,
  YoutubeWeekdayHour,
} from "@/lib/youtube-analysis"

interface ViewingClockProps {
  hourlyViews: YoutubeHourlyView[]
  weekdayHours?: YoutubeWeekdayHour[]
  advancedStats: YoutubeAdvancedStats | null
}

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"] as const

function formatHourRange(hour: number): string {
  const start = `${String(hour).padStart(2, "0")}:00`
  const end = `${String((hour + 1) % 24).padStart(2, "0")}:00`
  return `${start}–${end}`
}

export default function ViewingClock({
  hourlyViews,
  weekdayHours,
  advancedStats,
}: ViewingClockProps) {
  const [hoveredSlot, setHoveredSlot] = useState<string | null>(null)
  const [mobileClockMode, setMobileClockMode] = useState<"dial" | "matrix">("dial")

  const totalViews = useMemo(
    () => hourlyViews.reduce((sum, item) => sum + item.count, 0),
    [hourlyViews],
  )

  const peakHour = useMemo(() => {
    if (advancedStats) return advancedStats.peakHour
    if (hourlyViews.length === 0) return 0
    return hourlyViews.reduce((best, item) => (item.count > best.count ? item : best), hourlyViews[0]).hour
  }, [advancedStats, hourlyViews])

  const peakHourLabel = `${String(peakHour).padStart(2, "0")}:00`

  const hasMatrix = Boolean(weekdayHours && weekdayHours.length === 168)
  const maxMatrixCount = useMemo(() => {
    if (!weekdayHours?.length) return 1
    return Math.max(1, ...weekdayHours.map((slot) => slot.count))
  }, [weekdayHours])

  const peakMatrixSlot = useMemo(() => {
    if (!weekdayHours?.length) return null
    return weekdayHours.reduce((best, slot) => (slot.count > best.count ? slot : best), weekdayHours[0])
  }, [weekdayHours])

  const maxHourlyCount = useMemo(
    () => Math.max(1, ...hourlyViews.map((item) => item.count)),
    [hourlyViews],
  )

  const dayparts = useMemo(() => {
    const safeTotal = Math.max(1, totalViews)
    const night =
      advancedStats?.nightCount ??
      hourlyViews.filter((h) => h.hour >= 22 || h.hour < 5).reduce((s, h) => s + h.count, 0)
    const evening =
      advancedStats?.eveningCount ??
      hourlyViews.filter((h) => h.hour >= 18 && h.hour < 22).reduce((s, h) => s + h.count, 0)
    const afternoon =
      advancedStats?.afternoonCount ??
      hourlyViews.filter((h) => h.hour >= 12 && h.hour < 18).reduce((s, h) => s + h.count, 0)
    const morning =
      advancedStats?.morningCount ??
      hourlyViews.filter((h) => h.hour >= 5 && h.hour < 12).reduce((s, h) => s + h.count, 0)

    const raw = [
      { label: "Late Night", range: "22:00–05:00", count: night, pct: Math.round((night / safeTotal) * 100) },
      { label: "Evening", range: "18:00–22:00", count: evening, pct: Math.round((evening / safeTotal) * 100) },
      { label: "Afternoon", range: "12:00–18:00", count: afternoon, pct: Math.round((afternoon / safeTotal) * 100) },
      { label: "Morning", range: "05:00–12:00", count: morning, pct: Math.round((morning / safeTotal) * 100) },
    ]
    const topCount = Math.max(...raw.map((item) => item.count))
    return raw.map((item) => ({ ...item, isPeak: item.count === topCount && topCount > 0 }))
  }, [advancedStats, hourlyViews, totalViews])

  const polarSlots = useMemo(
    () =>
      hourlyViews.map((slot) => ({
        hour: slot.hour,
        value: slot.count,
        formattedValue: `${slot.count.toLocaleString("en-US")} ${slot.count === 1 ? "play" : "plays"}`,
      })),
    [hourlyViews],
  )

  if (totalViews === 0) return null

  const daypartBarTone = (isPeak: boolean, index: number) => {
    if (isPeak) return "bg-red-500"
    if (index === 0) return "bg-white/40"
    if (index === 1) return "bg-white/30"
    if (index === 2) return "bg-white/20"
    return "bg-white/10"
  }

  return (
    <section aria-labelledby="viewing-clock-title" className="border-b border-white/[0.08] py-12 sm:py-14">
      <div className="mb-8 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <span className="font-mono text-xs text-zinc-500">03 / VIEWING CLOCK</span>
          <h2
            id="viewing-clock-title"
            className="mt-2 text-2xl font-semibold tracking-[-0.03em] text-white sm:text-3xl"
          >
            Your screen peaks at <span className="font-mono tabular-nums text-red-400">{peakHourLabel}</span>
          </h2>
        </div>
        <p
          aria-live="polite"
          translate="no"
          className={`notranslate font-mono text-xs tabular-nums ${hoveredSlot ? "text-red-300" : "text-zinc-400"}`}
        >
          {hoveredSlot ? (
            <span key="clock-hovered">{hoveredSlot}</span>
          ) : (
            <span key="clock-idle">
              <span className="sm:hidden">Browser local timezone · Tap any hour wedge</span>
              <span className="hidden sm:inline">Browser local timezone · Hover any cell for exact count</span>
            </span>
          )}
        </p>
      </div>

      <div translate="no" className="notranslate grid gap-8 lg:grid-cols-[1.45fr_0.55fr] lg:items-start">
        {/* Left: Mobile 24h Polar Dial (with toggle) + Desktop 7x24 Weekday x Hour Matrix */}
        <div className="min-w-0 rounded-2xl border border-white/[0.08] bg-white/[0.02] p-5 sm:p-6">
          {hasMatrix && weekdayHours ? (
            <>
              <div className="mb-4 flex items-center justify-between gap-2 sm:hidden">
                <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-zinc-400">
                  24h Rhythm
                </span>
                <div className="inline-flex rounded-lg border border-white/10 bg-black/40 p-0.5 text-[11px] font-semibold">
                  <button
                    type="button"
                    onClick={() => setMobileClockMode("dial")}
                    className={`rounded-md px-2.5 py-1 transition-colors ${
                      mobileClockMode === "dial" ? "bg-red-500 text-white" : "text-zinc-400"
                    }`}
                  >
                    24h Dial
                  </button>
                  <button
                    type="button"
                    onClick={() => setMobileClockMode("matrix")}
                    className={`rounded-md px-2.5 py-1 transition-colors ${
                      mobileClockMode === "matrix" ? "bg-red-500 text-white" : "text-zinc-400"
                    }`}
                  >
                    7×24 Grid
                  </button>
                </div>
              </div>

              {mobileClockMode === "dial" && (
                <div className="sm:hidden">
                  <PolarRhythmClock
                    slots={polarSlots}
                    peakHour={peakHour}
                    accentHex="#ef4444"
                    peakSummary={
                      peakMatrixSlot && peakMatrixSlot.count > 0
                        ? `Peak: ${WEEKDAYS[peakMatrixSlot.day]} ${formatHourRange(peakMatrixSlot.hour)}`
                        : undefined
                    }
                  />
                </div>
              )}

              <div className={mobileClockMode === "dial" ? "hidden sm:block" : "block"}>
                <div className="overflow-x-auto pb-1">
                <div className="min-w-[600px]">
                  <div
                    className="grid items-center gap-[4px]"
                    style={{ gridTemplateColumns: "42px repeat(24, minmax(16px, 1fr))" }}
                  >
                    <span />
                    {Array.from({ length: 24 }, (_, hour) => (
                      <span
                        key={hour}
                        className={`text-center font-mono text-[10px] tabular-nums ${
                          hour === peakHour ? "font-semibold text-red-400" : "text-zinc-600"
                        }`}
                      >
                        {hour % 3 === 0 || hour === peakHour ? String(hour).padStart(2, "0") : ""}
                      </span>
                    ))}

                    {WEEKDAYS.map((dayLabel, dayIndex) => {
                      const isWeekend = dayIndex >= 5
                      const daySlots = weekdayHours.filter((slot) => slot.day === dayIndex)

                      return (
                        <div key={dayLabel} className="contents">
                          <span
                            className={`pr-2 font-mono text-[11px] ${
                              isWeekend ? "text-zinc-300" : "text-zinc-500"
                            }`}
                          >
                            {dayLabel}
                          </span>
                          {daySlots.map((slot) => {
                            const intensity = slot.count / maxMatrixCount
                            const bg =
                              slot.count === 0
                                ? "rgba(255, 255, 255, 0.035)"
                                : `rgba(239, 68, 68, ${(0.14 + intensity * 0.84).toFixed(2)})`
                            const label = `${dayLabel} · ${formatHourRange(slot.hour)} · ${slot.count.toLocaleString("en-US")} ${slot.count === 1 ? "play" : "plays"}`

                            return (
                              <button
                                key={`${slot.day}-${slot.hour}`}
                                type="button"
                                aria-label={label}
                                onMouseEnter={() => setHoveredSlot(label)}
                                onFocus={() => setHoveredSlot(label)}
                                onMouseLeave={() => setHoveredSlot(null)}
                                className="h-6 w-full rounded-[4px] border border-white/[0.04] transition-colors hover:border-white/55 focus-visible:border-white/80"
                                style={{ backgroundColor: bg }}
                              />
                            )
                          })}
                        </div>
                      )
                    })}
                  </div>
                </div>
              </div>

              {peakMatrixSlot && peakMatrixSlot.count > 0 && (
                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.06] pt-3 font-mono text-xs text-zinc-500">
                  <span>
                    Peak window: {WEEKDAYS[peakMatrixSlot.day]}, {formatHourRange(peakMatrixSlot.hour)} (
                    {peakMatrixSlot.count.toLocaleString("en-US")} plays)
                  </span>
                  <span>24-hour local rhythm</span>
                </div>
              )}
              </div>
            </>
          ) : (
            <div>
              <div className="flex h-44 items-end gap-1.5 pt-4">
                {hourlyViews.map((item) => {
                  const pct = item.count > 0 ? Math.max(10, Math.round((item.count / maxHourlyCount) * 100)) : 4
                  const isPeak = item.hour === peakHour
                  const label = `${formatHourRange(item.hour)} · ${item.count.toLocaleString("en-US")} plays`
                  return (
                    <button
                      key={item.hour}
                      type="button"
                      aria-label={label}
                      onMouseEnter={() => setHoveredSlot(label)}
                      onFocus={() => setHoveredSlot(label)}
                      onMouseLeave={() => setHoveredSlot(null)}
                      className="group flex h-full flex-1 flex-col items-center justify-end gap-1.5"
                    >
                      <span
                        className={`w-full rounded-t-[3px] transition-colors ${
                          isPeak ? "bg-red-500" : "bg-white/20 group-hover:bg-white/40"
                        }`}
                        style={{ height: `${pct}%` }}
                      />
                    </button>
                  )
                })}
              </div>
              <div className="mt-3 flex justify-between font-mono text-[11px] text-zinc-500">
                <span>00:00</span>
                <span>06:00</span>
                <span>12:00</span>
                <span>18:00</span>
                <span>23:00</span>
              </div>
            </div>
          )}
        </div>

        {/* Right: Daypart Proportional Split + Weekday vs. Weekend */}
        <div className="space-y-6 rounded-2xl border border-white/[0.08] bg-white/[0.02] p-5 sm:p-6">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-zinc-500">
              Daypart split
            </p>
            <div className="mt-3 flex h-2.5 w-full gap-[2px] overflow-hidden rounded-full bg-white/[0.06]">
              {dayparts.map((part, index) => (
                <div
                  key={part.label}
                  className={`h-full first:rounded-l-full last:rounded-r-full ${daypartBarTone(part.isPeak, index)}`}
                  style={{ width: `${Math.max(part.count > 0 ? 2 : 0, part.pct)}%` }}
                />
              ))}
            </div>
            <div className="mt-4 space-y-2.5 text-sm">
              {dayparts.map((part, index) => (
                <div key={part.label} className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <span className={`h-2 w-2 rounded-full ${daypartBarTone(part.isPeak, index)}`} />
                    <span className={part.isPeak ? "font-medium text-white" : "text-zinc-300"}>
                      {part.label}
                    </span>
                    <span className="font-mono text-[11px] text-zinc-500">{part.range}</span>
                  </div>
                  <span
                    className={`font-mono text-xs tabular-nums ${
                      part.isPeak ? "font-semibold text-red-400" : "text-zinc-400"
                    }`}
                  >
                    {part.pct}%
                  </span>
                </div>
              ))}
            </div>
          </div>

          {advancedStats && (
            <div className="border-t border-white/[0.08] pt-5">
              <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-zinc-500">
                Weekday vs. Weekend
              </p>
              <div className="mt-2 flex items-baseline gap-2">
                <span className="font-mono text-2xl font-semibold tabular-nums text-white">
                  {advancedStats.weekendRatio > 0 ? `${advancedStats.weekendRatio.toFixed(2)}×` : "—"}
                </span>
                <span className="text-xs text-zinc-400">
                  {advancedStats.weekendRatio >= 1.05
                    ? "busier on weekends"
                    : advancedStats.weekendRatio > 0 && advancedStats.weekendRatio <= 0.95
                      ? "busier on weekdays"
                      : "steady all week"}
                </span>
              </div>
              <p className="mt-1.5 text-xs leading-5 text-zinc-500">
                {advancedStats.weekendAvg} videos per active weekend day vs. {advancedStats.weekdayAvg} on weekdays.{" "}
                {advancedStats.favoriteDay} is your heaviest day ({advancedStats.favoriteDayPercentage}%).
              </p>
            </div>
          )}
        </div>
      </div>
    </section>
  )
}

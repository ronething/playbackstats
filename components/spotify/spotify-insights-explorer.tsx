"use client"

import { useMemo, useState } from "react"
import {
  Clock3,
  Disc3,
  Layers3,
  Repeat2,
} from "lucide-react"

import PolarRhythmClock from "@/components/mobile/polar-rhythm-clock"
import SpotifyArtwork from "@/components/spotify/spotify-artwork"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip"
import type { SpotifyAnalysis } from "@/lib/spotify-analysis"

interface SpotifyInsightsExplorerProps {
  analysis: SpotifyAnalysis
}

function formatNumber(value: number, maximumFractionDigits = 1): string {
  return value.toLocaleString("en-US", { maximumFractionDigits })
}

function formatHours(hours: number): string {
  if (hours < 1) return `${Math.round(hours * 60)} min`
  return `${formatNumber(hours)} hr`
}

export default function SpotifyInsightsExplorer({ analysis }: SpotifyInsightsExplorerProps) {
  const [mobileClockMode, setMobileClockMode] = useState<"dial" | "matrix">("dial")
  const { comparison, listeningPattern } = analysis
  const maxHeatMinutes = Math.max(1, ...analysis.weekdayHours.map((item) => item.minutes))

  const polarSlots = useMemo(
    () =>
      analysis.hourly.map((slot) => ({
        hour: slot.hour,
        value: slot.minutes,
        formattedValue: `${Math.round(slot.minutes).toLocaleString("en-US")} min`,
      })),
    [analysis.hourly],
  )

  const peakHour = useMemo(() => {
    const best = analysis.hourly.reduce(
      (curBest, item) => (item.minutes > curBest.minutes ? item : curBest),
      analysis.hourly[0] ?? { hour: 20, minutes: 0, plays: 0 },
    )
    return best.hour
  }, [analysis.hourly])
  const peakHourLabel = `${String(peakHour).padStart(2, "0")}:00`

  const dayparts = useMemo(() => {
    const totalMinutes = Math.max(
      1,
      analysis.hourly.reduce((sum, item) => sum + item.minutes, 0),
    )
    const night = analysis.hourly
      .filter((h) => h.hour >= 22 || h.hour < 5)
      .reduce((sum, h) => sum + h.minutes, 0)
    const evening = analysis.hourly
      .filter((h) => h.hour >= 18 && h.hour < 22)
      .reduce((sum, h) => sum + h.minutes, 0)
    const afternoon = analysis.hourly
      .filter((h) => h.hour >= 12 && h.hour < 18)
      .reduce((sum, h) => sum + h.minutes, 0)
    const morning = analysis.hourly
      .filter((h) => h.hour >= 5 && h.hour < 12)
      .reduce((sum, h) => sum + h.minutes, 0)

    const raw = [
      { label: "Late Night", range: "22:00–05:00", minutes: night, pct: Math.round((night / totalMinutes) * 100) },
      { label: "Evening", range: "18:00–22:00", minutes: evening, pct: Math.round((evening / totalMinutes) * 100) },
      { label: "Afternoon", range: "12:00–18:00", minutes: afternoon, pct: Math.round((afternoon / totalMinutes) * 100) },
      { label: "Morning", range: "05:00–12:00", minutes: morning, pct: Math.round((morning / totalMinutes) * 100) },
    ]
    const topMinutes = Math.max(...raw.map((item) => item.minutes))
    return raw.map((item) => ({ ...item, isPeak: item.minutes === topMinutes && topMinutes > 0 }))
  }, [analysis.hourly])

  const maxWeekdayMinutes = Math.max(1, ...analysis.weekdays.map((w) => w.minutes))
  const favoriteWeekday = useMemo(
    () =>
      analysis.weekdays.reduce(
        (best, item) => (item.minutes > best.minutes ? item : best),
        analysis.weekdays[0] ?? { day: "Saturday", shortDay: "Sat", minutes: 0, plays: 0 },
      ),
    [analysis.weekdays],
  )

  const daypartBarTone = (isPeak: boolean, index: number) => {
    if (isPeak) return "bg-[#1DB954]"
    if (index === 0) return "bg-white/40"
    if (index === 1) return "bg-white/30"
    if (index === 2) return "bg-white/20"
    return "bg-white/10"
  }

  return (
    <section
      aria-labelledby="spotify-clock-title"
      translate="no"
      className="notranslate space-y-6 border-b border-white/[0.08] py-12 sm:py-14"
    >
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <span className="font-mono text-xs text-zinc-500">03 / LISTENING CLOCK &amp; ROTATION</span>
          <h2
            id="spotify-clock-title"
            className="mt-2 text-2xl font-semibold tracking-[-0.03em] text-white sm:text-3xl"
          >
            Your soundtrack peaks at{" "}
            <span className="font-mono tabular-nums text-[#4ade80]">{peakHourLabel}</span>
          </h2>
        </div>
        <p className="font-mono text-xs text-zinc-400">
          <span className="sm:hidden">Browser local timezone · Tap any hour wedge</span>
          <span className="hidden sm:inline">Browser local timezone · Hover or focus any cell for exact minutes</span>
        </p>
      </div>

      {/* 7x24 Weekday x Hour Matrix + Daypart & Weekday Split */}
      <div className="grid gap-6 lg:grid-cols-[1.42fr_0.58fr] lg:items-start">
        <Card className="min-w-0 border-white/[0.08] bg-white/[0.02] text-white">
          <CardHeader className="pb-3">
            <CardTitle className="text-base font-semibold">Your week, hour by hour</CardTitle>
            <p className="text-xs leading-5 text-zinc-400">
              Each cell combines the same weekday and hour across the selected period.
            </p>
          </CardHeader>
          <CardContent>
            <div className="mb-4 flex items-center justify-between gap-2 sm:hidden">
              <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-zinc-400">
                24h Rhythm
              </span>
              <div className="inline-flex rounded-lg border border-white/10 bg-black/40 p-0.5 text-[11px] font-semibold">
                <button
                  type="button"
                  onClick={() => setMobileClockMode("dial")}
                  className={`rounded-md px-2.5 py-1 transition-colors ${
                    mobileClockMode === "dial" ? "bg-[#1DB954] text-zinc-950" : "text-zinc-400"
                  }`}
                >
                  24h Dial
                </button>
                <button
                  type="button"
                  onClick={() => setMobileClockMode("matrix")}
                  className={`rounded-md px-2.5 py-1 transition-colors ${
                    mobileClockMode === "matrix" ? "bg-[#1DB954] text-zinc-950" : "text-zinc-400"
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
                  accentHex="#1DB954"
                />
              </div>
            )}

            <div className={mobileClockMode === "dial" ? "hidden sm:block" : "block"}>
            <TooltipProvider delayDuration={100} skipDelayDuration={50}>
              <div className="overflow-x-auto pb-2">
                <div className="min-w-[680px]">
                  <div
                    className="grid items-center gap-[4px]"
                    style={{ gridTemplateColumns: "44px repeat(24, minmax(16px, 1fr))" }}
                  >
                    <span />
                    {Array.from({ length: 24 }, (_, hour) => (
                      <span
                        key={hour}
                        className={`text-center font-mono text-[10px] tabular-nums ${
                          hour === peakHour ? "font-semibold text-[#4ade80]" : "text-zinc-600"
                        }`}
                      >
                        {hour % 3 === 0 || hour === peakHour ? String(hour).padStart(2, "0") : ""}
                      </span>
                    ))}
                    {analysis.weekdays.map((weekday, dayIndex) => (
                      <div key={weekday.day} className="contents">
                        <span
                          className={`pr-2 font-mono text-[11px] ${
                            dayIndex >= 5 ? "text-zinc-300" : "text-zinc-500"
                          }`}
                        >
                          {weekday.shortDay}
                        </span>
                        {analysis.weekdayHours
                          .filter((item) => item.day === weekday.day)
                          .map((item) => {
                            const intensity = item.minutes / maxHeatMinutes
                            const hourLabel = `${String(item.hour).padStart(2, "0")}:00`
                            const nextHourLabel = `${String((item.hour + 1) % 24).padStart(2, "0")}:00`
                            const timeRangeLabel = `${hourLabel}–${nextHourLabel}`
                            const playLabel = `${item.plays.toLocaleString()} qualified ${item.plays === 1 ? "play" : "plays"}`
                            return (
                              <Tooltip key={`${item.day}-${item.hour}`}>
                                <TooltipTrigger asChild>
                                  <button
                                    type="button"
                                    className="block h-6 w-full cursor-default rounded-[4px] border border-white/[0.04] p-0 transition-transform hover:scale-110 hover:ring-1 hover:ring-white/40 focus-visible:scale-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4ade80]"
                                    style={{
                                      backgroundColor:
                                        item.minutes === 0
                                          ? "rgba(255, 255, 255, 0.035)"
                                          : `rgba(29, 185, 84, ${(0.12 + intensity * 0.86).toFixed(2)})`,
                                    }}
                                    aria-label={`All ${item.day}s from ${hourLabel} to ${nextHourLabel}: ${formatNumber(item.minutes)} listening minutes and ${playLabel}, aggregated across the selected period`}
                                  />
                                </TooltipTrigger>
                                <TooltipContent
                                  side="top"
                                  sideOffset={8}
                                  className="border-white/10 bg-zinc-900 px-3 py-2 text-white shadow-xl shadow-black/40"
                                >
                                  <p className="text-xs font-semibold text-zinc-200">
                                    All {item.day}s · {timeRangeLabel}
                                  </p>
                                  <p className="mt-1 whitespace-nowrap text-xs text-zinc-400">
                                    <strong className="font-semibold text-white">{formatNumber(item.minutes)}</strong> listening minutes · {playLabel}
                                  </p>
                                  <p className="mt-1 text-[11px] text-zinc-500">Aggregated across the selected period</p>
                                </TooltipContent>
                              </Tooltip>
                            )
                          })}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </TooltipProvider>
            </div>

            {/* Compact 7-day Weekday Balance */}
            <div className="mt-4 border-t border-white/[0.06] pt-4">
              <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-zinc-500">
                  Day-of-week share
                </span>
                <span className="font-mono text-zinc-400">
                  {`Heaviest day: ${favoriteWeekday.day} (${formatHours(favoriteWeekday.minutes / 60)})`}
                </span>
              </div>
              <div className="grid grid-cols-7 gap-2">
                {analysis.weekdays.map((day) => {
                  const pct = Math.max(12, Math.round((day.minutes / maxWeekdayMinutes) * 100))
                  const isTop = day.day === favoriteWeekday.day
                  return (
                    <div key={day.day} className="flex flex-col items-center gap-1.5">
                      <div className="flex h-12 w-full items-end justify-center rounded-md bg-white/[0.02] p-1">
                        <div
                          className={`w-full rounded-t-[3px] ${isTop ? "bg-[#1DB954]" : "bg-white/20"}`}
                          style={{ height: `${pct}%` }}
                        />
                      </div>
                      <span className={`font-mono text-[10px] ${isTop ? "font-semibold text-[#4ade80]" : "text-zinc-500"}`}>
                        {day.shortDay}
                      </span>
                    </div>
                  )
                })}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Right: Daypart Split + Listening Shape */}
        <div className="space-y-4">
          <div className="rounded-2xl border border-white/[0.08] bg-white/[0.02] p-5">
            <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-zinc-500">
              Daypart split
            </p>
            <div className="mt-3 flex h-2.5 w-full gap-[2px] overflow-hidden rounded-full bg-white/[0.06]">
              {dayparts.map((part, index) => (
                <div
                  key={part.label}
                  className={`h-full first:rounded-l-full last:rounded-r-full ${daypartBarTone(part.isPeak, index)}`}
                  style={{ width: `${Math.max(part.minutes > 0 ? 2 : 0, part.pct)}%` }}
                />
              ))}
            </div>
            <div className="mt-4 space-y-2.5 text-sm">
              {dayparts.map((part, index) => (
                <div key={part.label} className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className={`h-2 w-2 rounded-full ${daypartBarTone(part.isPeak, index)}`} />
                    <span className={part.isPeak ? "font-medium text-white" : "text-zinc-300"}>
                      {part.label}
                    </span>
                    <span className="font-mono text-[11px] text-zinc-500">{part.range}</span>
                  </div>
                  <span
                    className={`font-mono text-xs tabular-nums ${
                      part.isPeak ? "font-semibold text-[#4ade80]" : "text-zinc-400"
                    }`}
                  >
                    {`${part.pct}%`}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-white/[0.08] bg-white/[0.02] p-5">
            <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-zinc-500">
              Listening shape
            </p>
            <div className="mt-3 grid grid-cols-2 gap-2.5">
              {[
                {
                  label: "Sessions",
                  value: listeningPattern.sessionCount.toLocaleString("en-US"),
                  icon: Clock3,
                },
                {
                  label: "Avg session",
                  value: `${formatNumber(listeningPattern.averageSessionMinutes)} min`,
                  icon: Layers3,
                },
                {
                  label: "Repeat rate",
                  value: `${formatNumber(listeningPattern.repeatRate)}%`,
                  icon: Repeat2,
                },
                {
                  label: "Weekend share",
                  value: `${formatNumber(listeningPattern.weekendShare)}%`,
                  icon: Disc3,
                },
              ].map((item) => {
                const Icon = item.icon
                return (
                  <div key={item.label} className="rounded-xl border border-white/[0.07] bg-black/20 p-3">
                    <Icon className="h-3.5 w-3.5 text-[#4ade80]" aria-hidden="true" />
                    <p className="mt-2.5 font-mono text-lg font-bold tabular-nums text-white">{item.value}</p>
                    <p className="mt-0.5 text-[11px] text-zinc-500">{item.label}</p>
                  </div>
                )
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Top Albums + Rising/Cooling Rotation */}
      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="border-white/[0.08] bg-white/[0.02] text-white">
          <CardHeader className="pb-3">
            <CardTitle className="text-base font-semibold">Albums you lived with</CardTitle>
            <p className="text-xs leading-5 text-zinc-400">
              Ranked by listening time. Album metadata is available in Extended Streaming History.
            </p>
          </CardHeader>
          <CardContent>
            {analysis.topAlbums.length > 0 ? (
              <div className="divide-y divide-white/[0.06] border-y border-white/[0.08]">
                {analysis.topAlbums.map((album, index) => (
                  <div key={`${album.artist}-${album.name}`} className="group flex items-center gap-3 px-1.5 py-2.5">
                    <span className="w-6 shrink-0 font-mono text-xs text-[#4ade80]">
                      {String(index + 1).padStart(2, "0")}
                    </span>
                    <SpotifyArtwork
                      trackUri={album.trackUri}
                      alt={`${album.name} album cover`}
                      className="h-10 w-10 rounded-lg border border-white/[0.1]"
                      iconClassName="h-4 w-4"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-white" title={album.name}>
                        {album.name}
                      </p>
                      <p className="mt-0.5 truncate text-xs text-zinc-500">
                        {`${album.artist} · ${album.uniqueTracks.toLocaleString("en-US")} tracks`}
                      </p>
                    </div>
                    <span className="shrink-0 font-mono text-sm font-semibold tabular-nums text-zinc-200">
                      {formatHours(album.hours)}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="rounded-2xl border border-amber-300/15 bg-amber-300/[0.06] p-4 text-sm leading-6 text-amber-100">
                Album rankings need Extended Streaming History.
              </p>
            )}
          </CardContent>
        </Card>

        <Card className="border-white/[0.08] bg-white/[0.02] text-white">
          <CardHeader className="pb-3">
            <CardTitle className="text-base font-semibold">Changing rotation</CardTitle>
            <p className="text-xs leading-5 text-zinc-400">
              Artists with the largest listening-time changes versus the comparison period.
            </p>
          </CardHeader>
          <CardContent>
            {comparison && (analysis.artistMovements.rising.length > 0 || analysis.artistMovements.cooling.length > 0) ? (
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <p className="mb-2 text-xs font-semibold uppercase tracking-[0.14em] text-emerald-300">Rising</p>
                  <div className="space-y-2">
                    {analysis.artistMovements.rising.map((artist) => (
                      <div key={artist.name} className="rounded-xl bg-emerald-400/[0.06] p-3 ring-1 ring-inset ring-emerald-400/10">
                        <p className="truncate text-sm font-medium text-white" title={artist.name}>{artist.name}</p>
                        <p className="mt-1 font-mono text-xs text-emerald-200">{`+${formatHours(artist.changeHours)}`}</p>
                      </div>
                    ))}
                  </div>
                </div>
                <div>
                  <p className="mb-2 text-xs font-semibold uppercase tracking-[0.14em] text-amber-300">Cooling</p>
                  <div className="space-y-2">
                    {analysis.artistMovements.cooling.map((artist) => (
                      <div key={artist.name} className="rounded-xl bg-amber-400/[0.06] p-3 ring-1 ring-inset ring-amber-400/10">
                        <p className="truncate text-sm font-medium text-white" title={artist.name}>{artist.name}</p>
                        <p className="mt-1 font-mono text-xs text-amber-200">{`${formatHours(Math.abs(artist.changeHours))} less`}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              <p className="rounded-2xl border border-white/[0.07] bg-black/20 p-4 text-sm leading-6 text-zinc-500">
                Choose Latest 12 months or a year with an earlier comparison period to see rising &amp; cooling artists.
              </p>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Behavior by listening surface table */}
      {analysis.platformBehavior.length > 0 ? (
        <Card className="min-w-0 border-white/[0.08] bg-white/[0.02] text-white">
          <CardHeader className="pb-3">
            <CardTitle className="text-base font-semibold">Behavior by listening surface</CardTitle>
            <p className="text-xs leading-5 text-zinc-400">
              Playback outcomes for the most-used platforms in Extended Streaming History.
            </p>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[620px] text-left text-sm">
                <thead className="font-mono text-xs uppercase tracking-[0.12em] text-zinc-500">
                  <tr>
                    <th className="pb-3 font-medium">Platform</th>
                    <th className="pb-3 text-right font-medium">Time</th>
                    <th className="pb-3 text-right font-medium">Events</th>
                    <th className="pb-3 text-right font-medium">Skipped</th>
                    <th className="pb-3 text-right font-medium">Ended naturally</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.06]">
                  {analysis.platformBehavior.map((platform) => (
                    <tr key={platform.name}>
                      <td className="max-w-[260px] truncate py-3 pr-4 text-zinc-200" title={platform.name}>
                        {platform.name}
                      </td>
                      <td className="py-3 text-right font-mono tabular-nums text-zinc-300">
                        {formatHours(platform.hours)}
                      </td>
                      <td className="py-3 text-right font-mono tabular-nums text-zinc-400">
                        {platform.events.toLocaleString("en-US")}
                      </td>
                      <td className="py-3 text-right font-mono tabular-nums text-zinc-400">
                        {platform.skipRate === undefined ? "—" : `${formatNumber(platform.skipRate)}%`}
                      </td>
                      <td className="py-3 text-right font-mono tabular-nums text-zinc-400">
                        {platform.trackDoneRate === undefined ? "—" : `${formatNumber(platform.trackDoneRate)}%`}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      ) : null}
    </section>
  )
}

"use client"

import { ArrowUpRight, CheckCircle2, Info, Radio, Shuffle, SkipForward, WifiOff } from "lucide-react"

import SpotifyArtwork from "@/components/spotify/spotify-artwork"
import type { SpotifyAnalysis } from "@/lib/spotify-analysis"
import { buildSpotifySearchUrl, buildSpotifyTrackLinks } from "@/lib/spotify-links"

interface SpotifySignatureMomentsProps {
  analysis: SpotifyAnalysis
}

const DATE_FMT = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
})

const SHORT_DATE_FMT = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  timeZone: "UTC",
})

function formatTimestamp(ts: number): string {
  return DATE_FMT.format(new Date(ts)).toUpperCase()
}

function formatDateKey(dateKey: string, short = false): string {
  const [year, month, day] = dateKey.split("-").map(Number)
  if (!year || !month || !day) return dateKey
  const date = new Date(Date.UTC(year, month - 1, day))
  return (short ? SHORT_DATE_FMT.format(date) : DATE_FMT.format(date)).toUpperCase()
}

function formatHours(hours: number): string {
  if (hours < 1) return `${Math.round(hours * 60)} min`
  return `${hours.toLocaleString("en-US", { maximumFractionDigits: 1 })} hr`
}

function formatPercentage(value: number | undefined): string {
  if (value === undefined) return "—"
  if (value > 0 && value < 0.1) return "<0.1%"
  return `${value.toLocaleString("en-US", { maximumFractionDigits: 1 })}%`
}

export default function SpotifySignatureMoments({ analysis }: SpotifySignatureMomentsProps) {
  const { summary, behavior, peakDay, bookends, platforms } = analysis
  const firstHref =
    buildSpotifyTrackLinks(bookends.first.trackUri)?.spotifyUrl ??
    buildSpotifySearchUrl(bookends.first.track, bookends.first.artist)
  const latestHref =
    buildSpotifyTrackLinks(bookends.latest.trackUri)?.spotifyUrl ??
    buildSpotifySearchUrl(bookends.latest.track, bookends.latest.artist)

  const streakSpanLabel =
    summary.longestStreakStart && summary.longestStreakEnd
      ? summary.longestStreakStart === summary.longestStreakEnd
        ? formatDateKey(summary.longestStreakStart, true)
        : `${formatDateKey(summary.longestStreakStart, true)} – ${formatDateKey(summary.longestStreakEnd, true)}`
      : null

  const avgDailyHours = summary.averageMinutesPerActiveDay / 60
  const peakMultiple = avgDailyHours > 0 ? (peakDay.hours / avgDailyHours).toFixed(1) : null

  const streakBarSlots = 32
  const activeStreakSlots = Math.min(
    streakBarSlots,
    Math.max(2, Math.round((summary.longestStreak / Math.max(30, summary.longestStreak)) * 24)),
  )

  const behaviorItems = [
    { label: "Skip rate", value: behavior.skipRate, icon: SkipForward },
    { label: "Ended naturally", value: behavior.trackDoneRate, icon: CheckCircle2 },
    { label: "Shuffle on", value: behavior.shuffleRate, icon: Shuffle },
    { label: "Offline", value: behavior.offlineRate, icon: WifiOff },
  ]

  return (
    <section aria-labelledby="spotify-moments-title" className="border-b border-white/[0.08] py-12 sm:py-14">
      <div className="mb-8">
        <span className="font-mono text-xs text-zinc-500">04 / SIGNATURE MOMENTS</span>
        <h2
          id="spotify-moments-title"
          className="mt-2 text-2xl font-semibold tracking-[-0.03em] text-white sm:text-3xl"
        >
          Milestones &amp; playback habits worth keeping
        </h2>
      </div>

      <div translate="no" className="notranslate grid gap-4 lg:grid-cols-12">
        {/* Tile 1: First & Latest Recorded Track Bookends */}
        <article className="flex flex-col justify-between rounded-2xl border border-white/[0.08] bg-[#111114] p-6 lg:col-span-7">
          <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-zinc-500">
            Bookends of this period
          </p>

          <div className="mt-5 grid gap-5 divide-y divide-white/[0.08] sm:grid-cols-2 sm:gap-6 sm:divide-x sm:divide-y-0">
            <div className="group flex flex-col">
              <span className="font-mono text-xs text-[#4ade80]">
                {`OPENED · ${formatTimestamp(bookends.first.timestamp)}`}
              </span>
              <div className="mt-3 flex items-start gap-3">
                <SpotifyArtwork
                  trackUri={bookends.first.trackUri}
                  alt={`${bookends.first.album || bookends.first.track} cover`}
                  className="h-14 w-14 rounded-xl border border-white/[0.1]"
                  iconClassName="h-5 w-5"
                />
                <div className="min-w-0 flex-1">
                  {firstHref ? (
                    <a
                      href={firstHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-start gap-1 text-base font-semibold leading-snug text-white transition-colors hover:text-[#4ade80]"
                    >
                      <span className="line-clamp-2">{bookends.first.track}</span>
                      <ArrowUpRight className="mt-0.5 h-3.5 w-3.5 shrink-0 text-zinc-500" aria-hidden="true" />
                    </a>
                  ) : (
                    <h3 className="line-clamp-2 text-base font-semibold leading-snug text-white">
                      {bookends.first.track}
                    </h3>
                  )}
                  <p className="mt-1 truncate text-xs text-zinc-400">
                    {`${bookends.first.artist}${bookends.first.album ? ` · ${bookends.first.album}` : ""}`}
                  </p>
                </div>
              </div>
            </div>

            <div className="group flex flex-col pt-5 sm:pl-6 sm:pt-0">
              <span className="font-mono text-xs text-zinc-400">
                {`LATEST · ${formatTimestamp(bookends.latest.timestamp)}`}
              </span>
              <div className="mt-3 flex items-start gap-3">
                <SpotifyArtwork
                  trackUri={bookends.latest.trackUri}
                  alt={`${bookends.latest.album || bookends.latest.track} cover`}
                  className="h-14 w-14 rounded-xl border border-white/[0.1]"
                  iconClassName="h-5 w-5"
                />
                <div className="min-w-0 flex-1">
                  {latestHref ? (
                    <a
                      href={latestHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-start gap-1 text-base font-semibold leading-snug text-white transition-colors hover:text-[#4ade80]"
                    >
                      <span className="line-clamp-2">{bookends.latest.track}</span>
                      <ArrowUpRight className="mt-0.5 h-3.5 w-3.5 shrink-0 text-zinc-500" aria-hidden="true" />
                    </a>
                  ) : (
                    <h3 className="line-clamp-2 text-base font-semibold leading-snug text-white">
                      {bookends.latest.track}
                    </h3>
                  )}
                  <p className="mt-1 truncate text-xs text-zinc-400">
                    {`${bookends.latest.artist}${bookends.latest.album ? ` · ${bookends.latest.album}` : ""}`}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </article>

        {/* Tile 2: Longest Streak */}
        <article className="flex flex-col justify-between rounded-2xl border border-white/[0.08] bg-white/[0.025] p-6 lg:col-span-5">
          <div className="flex items-center justify-between gap-2 font-mono text-[11px] uppercase tracking-[0.16em] text-zinc-500">
            <span>Longest streak</span>
            {streakSpanLabel && <span className="text-zinc-400">{streakSpanLabel}</span>}
          </div>

          <div className="my-5 flex items-baseline gap-2.5">
            <span className="font-mono text-5xl font-semibold tracking-[-0.04em] tabular-nums text-white">
              {summary.longestStreak.toLocaleString("en-US")}
            </span>
            <span className="text-sm text-zinc-400">
              {summary.longestStreak === 1 ? "day" : "consecutive days"}
            </span>
          </div>

          <div className="space-y-2.5">
            <div className="flex items-center gap-[3px]" aria-hidden="true">
              {Array.from({ length: streakBarSlots }, (_, index) => {
                const startOffset = Math.floor((streakBarSlots - activeStreakSlots) / 2)
                const active = index >= startOffset && index < startOffset + activeStreakSlots
                return (
                  <span
                    key={index}
                    className={`h-2 flex-1 rounded-[2px] ${active ? "bg-[#1DB954]" : "bg-white/[0.08]"}`}
                  />
                )
              })}
            </div>
            <p className="text-xs text-zinc-500">
              {`You average ${summary.averageMinutesPerActiveDay.toLocaleString("en-US", { maximumFractionDigits: 1 })} min per active listening day.`}
            </p>
          </div>
        </article>

        {/* Tile 3: Busiest Single Day */}
        <article className="flex flex-col justify-between rounded-2xl border border-white/[0.08] bg-white/[0.025] p-6 lg:col-span-5">
          <div className="flex items-center justify-between gap-2 font-mono text-[11px] uppercase tracking-[0.16em] text-zinc-500">
            <span>Busiest single day</span>
            <span className="text-[#4ade80]">{formatDateKey(peakDay.date)}</span>
          </div>

          <div className="my-5 flex items-baseline gap-2.5">
            <span className="font-mono text-5xl font-semibold tracking-[-0.04em] tabular-nums text-white">
              {formatHours(peakDay.hours)}
            </span>
            <span className="text-sm text-zinc-400">
              {`(${peakDay.plays.toLocaleString("en-US")} plays)`}
            </span>
          </div>

          <p className="text-xs leading-5 text-zinc-400">
            {peakMultiple && Number(peakMultiple) >= 1.5
              ? `${peakMultiple}× your active daily average`
              : "Your peak single-day listening session"}
            {peakDay.topArtist ? ` — led by ${peakDay.topArtist}.` : "."}
          </p>
        </article>

        {/* Tile 4: Extended Playback Behavior & Listening Surfaces */}
        <article className="flex flex-col justify-between rounded-2xl border border-white/[0.08] bg-[#111114] p-6 lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-zinc-500">
              How you press play
            </p>
            <span className="text-xs text-zinc-500">
              {behavior.hasExtendedData ? "Extended Streaming History" : "Requires Extended History"}
            </span>
          </div>

          {behavior.hasExtendedData ? (
            <div className="mt-5 space-y-5">
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {behaviorItems.map((item) => {
                  const Icon = item.icon
                  return (
                    <div key={item.label} className="rounded-xl border border-white/[0.07] bg-white/[0.02] p-3.5">
                      <Icon className="h-3.5 w-3.5 text-[#4ade80]" aria-hidden="true" />
                      <p className="mt-3 font-mono text-xl font-bold tabular-nums text-white">
                        {formatPercentage(item.value)}
                      </p>
                      <p className="mt-1 text-[11px] text-zinc-500">{item.label}</p>
                    </div>
                  )
                })}
              </div>

              {platforms.length > 0 && (
                <div className="border-t border-white/[0.07] pt-4">
                  <p className="mb-3 font-mono text-[10.5px] uppercase tracking-[0.14em] text-zinc-500">
                    Top listening surfaces
                  </p>
                  <div className="grid gap-3 sm:grid-cols-2">
                    {platforms.slice(0, 4).map((platform, index) => (
                      <div key={platform.name} className="space-y-1.5">
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <span className="flex min-w-0 items-center gap-1.5 text-zinc-300">
                            {index === 0 && <Radio className="h-3 w-3 shrink-0 text-[#4ade80]" aria-hidden="true" />}
                            <span className="truncate" title={platform.name}>{platform.name}</span>
                          </span>
                          <span className="shrink-0 font-mono tabular-nums text-zinc-400">
                            {`${platform.share}%`}
                          </span>
                        </div>
                        <div className="h-1.5 overflow-hidden rounded-full bg-white/[0.07]">
                          <div className="h-full rounded-full bg-[#1DB954]" style={{ width: `${platform.share}%` }} />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="mt-5 flex items-start gap-3 rounded-2xl border border-amber-300/15 bg-amber-300/[0.06] p-4 text-sm leading-6 text-amber-100">
              <Info className="mt-1 h-4 w-4 shrink-0" aria-hidden="true" />
              Upload Extended Streaming History to unlock skip, shuffle, offline, platform, album, and playback-reason insights.
            </div>
          )}
        </article>
      </div>
    </section>
  )
}

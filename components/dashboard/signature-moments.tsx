"use client"

import { ArrowUpRight } from "lucide-react"

import YoutubeThumbnail from "@/components/dashboard/youtube-thumbnail"
import type { YoutubeAdvancedStats, YoutubeChannelCount, YoutubeStats } from "@/lib/youtube-analysis"
import { getSafeYoutubeExternalUrl } from "@/lib/youtube-thumbnails"

interface SignatureMomentsProps {
  stats: YoutubeStats
  advancedStats: YoutubeAdvancedStats
  channelCounts: YoutubeChannelCount[]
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

function formatTimestamp(isoString: string): string {
  const date = new Date(isoString)
  return Number.isNaN(date.getTime()) ? isoString : DATE_FMT.format(date).toUpperCase()
}

function formatDateKey(dateKey: string, short = false): string {
  const [year, month, day] = dateKey.split("-").map(Number)
  if (!year || !month || !day) return dateKey
  const date = new Date(Date.UTC(year, month - 1, day))
  return (short ? SHORT_DATE_FMT.format(date) : DATE_FMT.format(date)).toUpperCase()
}

function buildHabitTags(
  stats: YoutubeStats,
  advancedStats: YoutubeAdvancedStats,
  channelCounts: YoutubeChannelCount[],
): { label: string; title: string; detail: string }[] {
  let timeTag: { label: string; title: string; detail: string }
  if (advancedStats.nightOwlScore >= 35) {
    timeTag = {
      label: "TIME SIGNATURE",
      title: "Night viewer",
      detail: `${advancedStats.nightOwlScore}% of plays after 22:00`,
    }
  } else if (advancedStats.earlyBirdScore >= 25) {
    timeTag = {
      label: "TIME SIGNATURE",
      title: "Morning viewer",
      detail: `${advancedStats.earlyBirdScore}% between 05:00–09:00`,
    }
  } else if (advancedStats.middayScore >= 22) {
    timeTag = {
      label: "TIME SIGNATURE",
      title: "Midday viewer",
      detail: `${advancedStats.middayScore}% around lunch hours`,
    }
  } else {
    timeTag = {
      label: "TIME SIGNATURE",
      title: "Evening regular",
      detail: `Peaks around ${String(advancedStats.peakHour).padStart(2, "0")}:00`,
    }
  }

  const top3Share = Math.round(
    (channelCounts.slice(0, 3).reduce((sum, c) => sum + c.count, 0) / Math.max(1, stats.totalVideos)) * 100,
  )
  const focusTag =
    advancedStats.topChannelPercentage >= 25
      ? {
          label: "FOCUS",
          title: "Channel loyalist",
          detail: `${advancedStats.topChannelPercentage}% to #1 · Top 3 = ${top3Share}%`,
        }
      : advancedStats.channelDiversity >= 0.72
        ? {
            label: "FOCUS",
            title: "Wide explorer",
            detail: `${stats.uniqueChannels.toLocaleString("en-US")} distinct channels`,
          }
        : {
            label: "FOCUS",
            title: "Balanced rotation",
            detail: `Top 3 creators = ${top3Share}%`,
          }

  const cadenceTag =
    advancedStats.weekendRatio >= 1.25
      ? {
          label: "CADENCE",
          title: "Weekend tilt",
          detail: `${advancedStats.weekendRatio.toFixed(2)}× busier Sat–Sun`,
        }
      : advancedStats.weekendRatio > 0 && advancedStats.weekendRatio <= 0.85
        ? {
            label: "CADENCE",
            title: "Weekday habit",
            detail: `${advancedStats.weekdayAvg} / active weekday`,
          }
        : {
            label: "CADENCE",
            title: "Steady pace",
            detail: `${advancedStats.dailyAverage} videos / day`,
          }

  return [timeTag, focusTag, cadenceTag]
}

export default function SignatureMoments({
  stats,
  advancedStats,
  channelCounts,
}: SignatureMomentsProps) {
  const firstVideo = advancedStats.firstVideo
  const latestVideo = advancedStats.latestVideo
  const firstHref = getSafeYoutubeExternalUrl(firstVideo.url)
  const latestHref = getSafeYoutubeExternalUrl(latestVideo?.url)

  const streakSpanLabel =
    advancedStats.longestStreakStart && advancedStats.longestStreakEnd
      ? advancedStats.longestStreakStart === advancedStats.longestStreakEnd
        ? formatDateKey(advancedStats.longestStreakStart, true)
        : `${formatDateKey(advancedStats.longestStreakStart, true)} – ${formatDateKey(advancedStats.longestStreakEnd, true)}`
      : null

  const peakMultiple =
    advancedStats.dailyAverage > 0
      ? (advancedStats.maxDailyViews / advancedStats.dailyAverage).toFixed(1)
      : null

  const habitTags = buildHabitTags(stats, advancedStats, channelCounts)
  const streakBarSlots = 32
  const activeStreakSlots = Math.min(streakBarSlots, Math.max(2, Math.round((advancedStats.longestStreak / Math.max(30, advancedStats.longestStreak)) * 24)))

  return (
    <section aria-labelledby="signature-moments-title" className="border-b border-white/[0.08] py-12 sm:py-14">
      <div className="mb-8">
        <span className="font-mono text-xs text-zinc-500">04 / SIGNATURE MOMENTS</span>
        <h2
          id="signature-moments-title"
          className="mt-2 text-2xl font-semibold tracking-[-0.03em] text-white sm:text-3xl"
        >
          Milestones worth keeping
        </h2>
      </div>

      <div translate="no" className="notranslate grid gap-4 lg:grid-cols-12">
        {/* Tile 1: First & Latest Watch Bookends with Real Thumbnails */}
        <article className="flex flex-col justify-between rounded-2xl border border-white/[0.08] bg-[#111114] p-6 lg:col-span-7">
          <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-zinc-500">
            Bookends of this period
          </p>

          <div
            className={`mt-5 grid gap-5 divide-y divide-white/[0.08] ${
              latestVideo ? "sm:grid-cols-2 sm:gap-6 sm:divide-x sm:divide-y-0" : ""
            }`}
          >
            {/* First Watch */}
            <div className="group flex flex-col">
              <span className="font-mono text-xs text-red-400">
                {`OPENED · ${formatTimestamp(firstVideo.date)}`}
              </span>
              <YoutubeThumbnail
                url={firstVideo.url}
                title={firstVideo.title}
                className="mt-3 rounded-xl border border-white/[0.08]"
              />
              {firstHref ? (
                <a
                  href={firstHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={(e) => e.stopPropagation()}
                  className="mt-3 inline-flex items-start gap-1 text-sm font-semibold leading-snug text-white transition-colors hover:text-red-300"
                >
                  <span className="line-clamp-2">{firstVideo.title}</span>
                  <ArrowUpRight className="mt-0.5 h-3.5 w-3.5 shrink-0 text-zinc-500" aria-hidden="true" />
                </a>
              ) : (
                <h3 className="mt-3 line-clamp-2 text-sm font-semibold leading-snug text-white">
                  {firstVideo.title}
                </h3>
              )}
              {firstVideo.channel && (
                <p className="mt-1 truncate text-xs text-zinc-400">{firstVideo.channel}</p>
              )}
            </div>

            {/* Latest Watch */}
            {latestVideo && (
              <div className="group flex flex-col pt-5 sm:pl-6 sm:pt-0">
                <span className="font-mono text-xs text-zinc-400">
                  {`LATEST · ${formatTimestamp(latestVideo.date)}`}
                </span>
                <YoutubeThumbnail
                  url={latestVideo.url}
                  title={latestVideo.title}
                  className="mt-3 rounded-xl border border-white/[0.08]"
                />
                {latestHref ? (
                  <a
                    href={latestHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={(e) => e.stopPropagation()}
                    className="mt-3 inline-flex items-start gap-1 text-sm font-semibold leading-snug text-white transition-colors hover:text-red-300"
                  >
                    <span className="line-clamp-2">{latestVideo.title}</span>
                    <ArrowUpRight className="mt-0.5 h-3.5 w-3.5 shrink-0 text-zinc-500" aria-hidden="true" />
                  </a>
                ) : (
                  <h3 className="mt-3 line-clamp-2 text-sm font-semibold leading-snug text-white">
                    {latestVideo.title}
                  </h3>
                )}
                {latestVideo.channel && (
                  <p className="mt-1 truncate text-xs text-zinc-400">{latestVideo.channel}</p>
                )}
              </div>
            )}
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
              {advancedStats.longestStreak.toLocaleString("en-US")}
            </span>
            <span className="text-sm text-zinc-400">
              {advancedStats.longestStreak === 1 ? "day" : "consecutive days"}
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
                    className={`h-2 flex-1 rounded-[2px] ${active ? "bg-red-500" : "bg-white/[0.08]"}`}
                  />
                )
              })}
            </div>
            <p className="text-xs text-zinc-500">
              {advancedStats.currentStreak > 1
                ? `Current active streak: ${advancedStats.currentStreak} days.`
                : "Longest unbroken run of days with at least one watch event."}
            </p>
          </div>
        </article>

        {/* Tile 3: Busiest Single Day */}
        <article className="flex flex-col justify-between rounded-2xl border border-white/[0.08] bg-white/[0.025] p-6 lg:col-span-5">
          <div className="flex items-center justify-between gap-2 font-mono text-[11px] uppercase tracking-[0.16em] text-zinc-500">
            <span>Busiest single day</span>
            <span className="text-red-400">{formatDateKey(advancedStats.maxDailyDate)}</span>
          </div>

          <div className="my-5 flex items-baseline gap-2.5">
            <span className="font-mono text-5xl font-semibold tracking-[-0.04em] tabular-nums text-white">
              {advancedStats.maxDailyViews.toLocaleString("en-US")}
            </span>
            <span className="text-sm text-zinc-400">videos in 24h</span>
          </div>

          <p className="text-xs leading-5 text-zinc-400">
            <span>
              {`${
                peakMultiple && Number(peakMultiple) >= 1.5
                  ? `${peakMultiple}× your daily average`
                  : "Your peak single-day count"
              }${advancedStats.maxDailyTopChannel ? ` — led by ${advancedStats.maxDailyTopChannel}.` : "."}`}
            </span>
          </p>
        </article>

        {/* Tile 4: Honest Viewing Habits Summary */}
        <article className="flex flex-col justify-between rounded-2xl border border-white/[0.08] bg-[#111114] p-6 lg:col-span-7">
          <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-zinc-500">
            Viewing habits summary
          </p>
          <div className="mt-5 grid gap-3.5 sm:grid-cols-3">
            {habitTags.map((tag) => (
              <div
                key={tag.label}
                className="rounded-xl border border-white/[0.07] bg-white/[0.02] p-4"
              >
                <div className="font-mono text-[10px] uppercase tracking-[0.14em] text-zinc-500">
                  {tag.label}
                </div>
                <div className="mt-2 text-base font-semibold text-white">{tag.title}</div>
                <div className="mt-1 text-xs leading-5 text-zinc-400">{tag.detail}</div>
              </div>
            ))}
          </div>
        </article>
      </div>
    </section>
  )
}

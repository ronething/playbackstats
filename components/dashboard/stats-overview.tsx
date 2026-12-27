"use client"

import type { YoutubePeriodComparison, YoutubeStats } from "@/lib/youtube-analysis"

interface StatsOverviewProps {
  stats: YoutubeStats
  activeDays?: number
  comparison?: YoutubePeriodComparison
  variant?: "youtube" | "youtube-music"
}

function formatPercentDelta(value: number | undefined): string | null {
  if (value === undefined || !Number.isFinite(value)) return null
  const prefix = value > 0 ? "+" : ""
  return `${prefix}${value.toLocaleString("en-US", { maximumFractionDigits: 1 })}%`
}

function formatSignedDelta(value: number | undefined, suffix: string): string | null {
  if (value === undefined || !Number.isFinite(value)) return null
  const prefix = value > 0 ? "+" : ""
  return `${prefix}${value.toLocaleString("en-US", { maximumFractionDigits: 1 })}${suffix}`
}

export default function StatsOverview({ stats, activeDays, comparison, variant = "youtube" }: StatsOverviewProps) {
  const isMusic = variant === "youtube-music"
  const effectiveActiveDays = activeDays ?? stats.daysDifference
  const activeShare = Math.min(100, Math.round((effectiveActiveDays / Math.max(1, stats.daysDifference)) * 100))
  const dailyPace = (stats.totalVideos / Math.max(1, stats.daysDifference)).toFixed(1)

  const metrics = [
    {
      label: isMusic ? "Music plays" : "Total videos",
      value: stats.totalVideos.toLocaleString("en-US"),
      subtext: `over ${stats.daysDifference.toLocaleString("en-US")} days`,
      delta: formatPercentDelta(comparison?.totalVideosChange),
      positive: (comparison?.totalVideosChange ?? 0) >= 0,
    },
    {
      label: "Active days",
      value: effectiveActiveDays.toLocaleString("en-US"),
      subtext: `${activeShare}% of the span`,
      delta: formatSignedDelta(comparison?.activeDaysChange, "d"),
      positive: (comparison?.activeDaysChange ?? 0) >= 0,
    },
    {
      label: isMusic ? "Unique artists" : "Unique channels",
      value: stats.uniqueChannels.toLocaleString("en-US"),
      subtext: isMusic ? "distinct artists" : "distinct creators",
      delta: formatPercentDelta(comparison?.uniqueChannelsChange),
      positive: (comparison?.uniqueChannelsChange ?? 0) >= 0,
    },
    {
      label: "Daily pace",
      value: dailyPace,
      subtext: isMusic ? "plays per day" : "videos per day",
      delta: formatSignedDelta(comparison?.dailyPaceChange, "/d"),
      positive: (comparison?.dailyPaceChange ?? 0) >= 0,
    },
  ]

  return (
    <section
      aria-label={isMusic ? "Key listening metrics" : "Key viewing metrics"}
      translate="no"
      className="notranslate border-b border-white/[0.08] pb-10"
    >
      <div className="grid grid-cols-2 gap-x-6 gap-y-8 divide-white/[0.08] lg:grid-cols-4 lg:gap-x-0 lg:divide-x">
        {metrics.map((metric, index) => (
          <div
            key={metric.label}
            className={`${index > 0 ? "lg:pl-8" : ""} ${index < metrics.length - 1 ? "lg:pr-6" : ""}`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-zinc-500">
                {metric.label}
              </span>
              {metric.delta && comparison && (
                <span
                  key="metric-delta"
                  title={`Compared with ${comparison.label}`}
                  className={`font-mono text-[11px] tabular-nums ${
                    metric.positive ? "text-red-300/90" : "text-zinc-400"
                  }`}
                >
                  {metric.delta}
                </span>
              )}
            </div>
            <div className="mt-2.5 font-mono text-3xl font-semibold tracking-[-0.04em] tabular-nums text-white sm:text-4xl">
              <span>{metric.value}</span>
            </div>
            <div className="mt-1.5 text-xs text-zinc-500">
              <span>{metric.subtext}</span>
              {metric.delta && comparison ? (
                <span key="metric-vs">{` · vs ${comparison.label}`}</span>
              ) : null}
            </div>
          </div>
        ))}
      </div>
    </section>
  )
}

"use client"

import { ArrowUpRight } from "lucide-react"

import DeepRankingsVault from "@/components/dashboard/deep-rankings-vault"
import YoutubeThumbnail from "@/components/dashboard/youtube-thumbnail"
import type { Locale } from "@/lib/i18n"
import type { PlusUpgradeRequest } from "@/lib/recap-plus-i18n"
import type {
  YoutubeChannelCount,
  YoutubeNormalizedRecord,
  YoutubeTopVideo,
} from "@/lib/youtube-analysis"
import { getSafeYoutubeExternalUrl } from "@/lib/youtube-thumbnails"

interface CreatorsAndReplaysProps {
  channelCounts: YoutubeChannelCount[]
  topVideos: YoutubeTopVideo[]
  totalVideos: number
  locale?: Locale
  isPlus?: boolean
  isSample?: boolean
  retainedRecords?: YoutubeNormalizedRecord[]
  onRequestPlusUpgrade?: (request?: PlusUpgradeRequest) => void
  variant?: "youtube" | "youtube-music"
}

export default function CreatorsAndReplays({
  channelCounts,
  topVideos,
  totalVideos,
  locale = "en",
  isPlus = false,
  isSample = false,
  retainedRecords,
  onRequestPlusUpgrade,
  variant = "youtube",
}: CreatorsAndReplaysProps) {
  const isMusic = variant === "youtube-music"
  const safeTotal = Math.max(1, totalVideos)
  const topCreator = channelCounts[0]
  const runnerUpCreators = channelCounts.slice(1, 10)
  const top3Combined = channelCounts.slice(0, 3).reduce((sum, channel) => sum + channel.count, 0)
  const top3Share = ((top3Combined / safeTotal) * 100).toFixed(1)

  const featuredVideo = topVideos[0]
  const featuredVideoUrl = getSafeYoutubeExternalUrl(featuredVideo?.id)
  const runnerUpVideos = topVideos.slice(1, 8)

  const featuredTicks = featuredVideo?.monthlyCounts?.length
    ? featuredVideo.monthlyCounts
    : []
  const maxTick = Math.max(1, ...featuredTicks)

  return (
    <section aria-labelledby="creators-replays-title" className="border-b border-white/[0.08] py-12 sm:py-14">
      <div className="mb-8 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <span className="font-mono text-xs text-zinc-500">
            {isMusic ? "01 / ARTISTS & REPLAYS" : "01 / CREATORS & REPLAYS"}
          </span>
          <h2
            id="creators-replays-title"
            translate="no"
            className="notranslate mt-2 text-2xl font-semibold tracking-[-0.03em] text-white sm:text-3xl"
          >
            {topCreator ? (
              <span key="has-top-creator">
                <span>You kept coming back to </span>
                <span className="text-red-400">{topCreator.name}</span>
              </span>
            ) : (
              <span key="no-top-creator">
                {isMusic ? "Your top artists and repeats" : "Your top creators and repeats"}
              </span>
            )}
          </h2>
        </div>
        <p className="text-sm text-zinc-400">
          {isMusic
            ? "Ranked by verified play frequency — no estimated listening time."
            : "Ranked by viewing frequency — no estimated watch time."}
        </p>
      </div>

      <div translate="no" className="notranslate grid gap-10 lg:grid-cols-[1.12fr_0.88fr] lg:gap-12">
        {/* LEFT: Top Creators Spotlight + Monochrome Ranking Ledger */}
        <div className="min-w-0">
          {topCreator ? (
            <>
              <div className="relative overflow-hidden rounded-2xl border border-white/[0.1] bg-[#111114] p-6">
                <div className="pointer-events-none absolute inset-y-0 left-0 w-1 bg-red-500" />
                <div className="flex items-start justify-between gap-4">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2 font-mono text-xs text-red-400">
                      <span>{isMusic ? "NO. 01 ARTIST" : "NO. 01 CREATOR"}</span>
                      <span className="text-zinc-600">·</span>
                      <span className="tabular-nums">
                        {`${((topCreator.count / safeTotal) * 100).toFixed(1)}% OF ALL PLAYS`}
                      </span>
                    </div>
                    <h3
                      className="mt-2 truncate text-2xl font-semibold tracking-[-0.03em] text-white sm:text-3xl"
                      title={topCreator.name}
                    >
                      {topCreator.name}
                    </h3>
                    {(topCreator.uniqueVideos || topCreator.activeMonths) && (
                      <p className="mt-1.5 text-sm text-zinc-400">
                        {topCreator.uniqueVideos ? (
                          <span key="unique-videos">
                            {`${topCreator.uniqueVideos.toLocaleString("en-US")} ${isMusic ? "unique tracks" : "unique videos"}`}
                          </span>
                        ) : null}
                        {topCreator.uniqueVideos && topCreator.activeMonths ? (
                          <span key="creator-sep"> · </span>
                        ) : null}
                        {topCreator.activeMonths ? (
                          <span key="active-months">
                            {`Active in ${topCreator.activeMonths} ${topCreator.activeMonths === 1 ? "month" : "months"}`}
                          </span>
                        ) : null}
                      </p>
                    )}
                  </div>
                  <div className="shrink-0 text-right">
                    <div className="font-mono text-3xl font-semibold tracking-tight tabular-nums text-white sm:text-4xl">
                      {topCreator.count.toLocaleString("en-US")}
                    </div>
                    <div className="mt-0.5 font-mono text-xs text-zinc-500">plays</div>
                  </div>
                </div>

                <div className="mt-5">
                  <div className="flex items-center justify-between font-mono text-[11px] text-zinc-500">
                    <span>{isMusic ? "Share of your YouTube Music history" : "Share of your watch history"}</span>
                    <span className="tabular-nums">{`Top 3 combined: ${top3Share}%`}</span>
                  </div>
                  <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-white/[0.06]">
                    <div
                      className="h-full rounded-full bg-red-500 transition-all duration-500"
                      style={{ width: `${Math.min(100, Math.max(4, (topCreator.count / safeTotal) * 100))}%` }}
                    />
                  </div>
                </div>
              </div>

              {runnerUpCreators.length > 0 && (
                <div className="mt-4">
                  <div className="mb-2 flex items-center justify-between px-3 font-mono text-[11px] uppercase tracking-[0.14em] text-zinc-500">
                    <span>{isMusic ? "Runner-up artists" : "Runner-up channels"}</span>
                    <span>Plays / Share</span>
                  </div>
                  <div className="divide-y divide-white/[0.06] border-y border-white/[0.08]">
                    {runnerUpCreators.map((channel, index) => {
                      const rank = String(index + 2).padStart(2, "0")
                      const relativeWidth = Math.max(6, (channel.count / Math.max(1, topCreator.count)) * 100)
                      const share = ((channel.count / safeTotal) * 100).toFixed(1)

                      return (
                        <div
                          key={channel.name}
                          className="group relative flex items-center gap-3.5 overflow-hidden px-3 py-3 transition-colors hover:bg-white/[0.03]"
                        >
                          <div
                            className="pointer-events-none absolute inset-y-0 left-0 bg-red-500/[0.07] transition-all group-hover:bg-red-500/[0.12]"
                            style={{ width: `${relativeWidth}%` }}
                          />
                          <span className="relative w-6 shrink-0 font-mono text-xs tabular-nums text-zinc-500">
                            {rank}
                          </span>
                          <div className="relative min-w-0 flex-1">
                            <p className="truncate text-sm font-medium text-zinc-100" title={channel.name}>
                              {channel.name}
                            </p>
                          </div>
                          <div className="relative flex shrink-0 items-baseline gap-2.5 font-mono tabular-nums">
                            <span className="text-sm font-semibold text-white">
                              {channel.count.toLocaleString("en-US")}
                            </span>
                            <span className="w-11 text-right text-xs text-zinc-500">{`${share}%`}</span>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                </div>
              )}
            </>
          ) : (
            <div className="rounded-2xl border border-white/[0.08] bg-white/[0.02] p-8 text-center text-sm text-zinc-400">
              Channel metadata was not included in this export.
            </div>
          )}
        </div>

        {/* RIGHT: #1 Most Replayed Cinema Ticket Stub (with Thumbnail) + Compact Thumbnail Ledger */}
        <div className="min-w-0">
          {featuredVideo ? (
            <>
              <article className="group relative overflow-hidden rounded-2xl border border-white/[0.1] bg-[#111114]">
                {/* Real 16:9 YouTube Thumbnail Header */}
                <div className="relative overflow-hidden border-b border-white/[0.08]">
                  <YoutubeThumbnail url={featuredVideo.id} title={featuredVideo.title} sizes="featured" />
                  <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#111114] via-[#111114]/25 to-black/35" />
                  <div className="absolute inset-x-4 top-3.5 flex items-center justify-between gap-2 font-mono text-[11px]">
                    <span className="rounded-md border border-red-400/35 bg-zinc-950/80 px-2 py-0.5 font-semibold text-red-300 backdrop-blur-sm">
                      MOST REPLAYED · #01
                    </span>
                    <span className="rounded-md border border-white/15 bg-zinc-950/80 px-2 py-0.5 font-semibold tabular-nums text-zinc-100 backdrop-blur-sm">
                      {`${featuredVideo.count.toLocaleString("en-US")}× PLAYED`}
                    </span>
                  </div>
                </div>

                <div className="p-5 sm:p-6">
                  {featuredVideoUrl ? (
                    <a
                      href={featuredVideoUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={(e) => e.stopPropagation()}
                      className="inline-flex items-start gap-1.5 text-lg font-semibold leading-snug tracking-[-0.02em] text-white transition-colors hover:text-red-300 sm:text-xl"
                    >
                      <span className="line-clamp-2">{featuredVideo.title}</span>
                      <ArrowUpRight className="mt-1 h-4 w-4 shrink-0 text-zinc-400" aria-hidden="true" />
                    </a>
                  ) : (
                    <h3 className="line-clamp-2 text-lg font-semibold leading-snug tracking-[-0.02em] text-white sm:text-xl">
                      {featuredVideo.title}
                    </h3>
                  )}

                  <div className="mt-2.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-zinc-400">
                    {featuredVideo.channel && (
                      <span key="featured-channel" className="font-medium text-zinc-200">
                        {featuredVideo.channel}
                      </span>
                    )}
                    {featuredVideo.channel && featuredVideo.activeMonths && (
                      <span key="featured-sep" className="text-zinc-600">·</span>
                    )}
                    {featuredVideo.activeMonths && (
                      <span key="featured-months" className="font-mono text-zinc-500">
                        {featuredVideo.activeMonths > 1
                          ? `Revisited across ${featuredVideo.activeMonths} months`
                          : "Watched in 1 month"}
                      </span>
                    )}
                  </div>

                  {featuredTicks.some((count) => count > 0) && (
                    <>
                      <div className="my-4 border-t border-dashed border-white/[0.12]" />
                      <div className="flex items-end justify-between gap-4">
                        <div>
                          <p className="font-mono text-[10.5px] uppercase tracking-[0.14em] text-zinc-500">
                            Replay cadence
                          </p>
                          <p className="mt-0.5 text-xs text-zinc-400">
                            Monthly repeat activity across the latest period
                          </p>
                        </div>
                        <div className="flex h-7 shrink-0 items-end gap-[3px]" aria-hidden="true">
                          {featuredTicks.map((value, idx) => {
                            const heightPct = value > 0 ? Math.max(20, Math.round((value / maxTick) * 100)) : 10
                            return (
                              <span
                                key={idx}
                                className={`w-1.5 rounded-t-[2px] ${
                                  value === maxTick && value > 0
                                    ? "bg-red-500"
                                    : value > 0
                                      ? "bg-white/30"
                                      : "bg-white/[0.08]"
                                }`}
                                style={{ height: `${heightPct}%` }}
                              />
                            )
                          })}
                        </div>
                      </div>
                    </>
                  )}
                </div>
              </article>

              {runnerUpVideos.length > 0 && (
                <div className="mt-4">
                  <div className="mb-2 flex items-center justify-between px-3 font-mono text-[11px] uppercase tracking-[0.14em] text-zinc-500">
                    <span>Also on repeat</span>
                    <span>Plays</span>
                  </div>
                  <div className="divide-y divide-white/[0.06] border-y border-white/[0.08]">
                    {runnerUpVideos.map((video, index) => {
                      const rank = String(index + 2).padStart(2, "0")
                      const href = getSafeYoutubeExternalUrl(video.id)
                      const content = (
                        <>
                          <span className="w-5 shrink-0 font-mono text-xs tabular-nums text-zinc-500">
                            {rank}
                          </span>
                          <YoutubeThumbnail
                            url={video.id}
                            title={video.title}
                            className="w-16 shrink-0 rounded-md border border-white/[0.08] sm:w-20"
                          />
                          <div className="min-w-0 flex-1">
                            <p
                              className="truncate text-sm font-medium text-zinc-100 transition-colors group-hover:text-red-300"
                              title={video.title}
                            >
                              {video.title}
                            </p>
                            {video.channel && (
                              <p className="mt-0.5 truncate text-xs text-zinc-500">{video.channel}</p>
                            )}
                          </div>
                          <span className="shrink-0 font-mono text-sm font-semibold tabular-nums text-zinc-200">
                            {`${video.count.toLocaleString("en-US")}×`}
                          </span>
                        </>
                      )

                      if (href) {
                        return (
                          <a
                            key={video.id}
                            href={href}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={(e) => e.stopPropagation()}
                            className="group flex items-center gap-3 px-2.5 py-2.5 transition-colors hover:bg-white/[0.03]"
                          >
                            {content}
                          </a>
                        )
                      }

                      return (
                        <div key={video.id} className="group flex items-center gap-3 px-2.5 py-2.5">
                          {content}
                        </div>
                      )
                    })}
                  </div>
                </div>
              )}
            </>
          ) : (
            <div className="rounded-2xl border border-white/[0.08] bg-white/[0.02] p-8 text-center text-sm text-zinc-400">
              No video ranking data available.
            </div>
          )}
        </div>
      </div>

      {onRequestPlusUpgrade && (
        <DeepRankingsVault
          platform="youtube"
          locale={locale}
          isPlus={isPlus}
          isSample={isSample}
          onRequestPlusUpgrade={onRequestPlusUpgrade}
          youtubeData={{
            channelCounts,
            topVideos,
            totalVideos,
            retainedRecords,
          }}
        />
      )}
    </section>
  )
}

"use client"

import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react"
import { Check, Download, Flame, Loader2, Lock, Pause, Play, Share2, X } from "lucide-react"

import StoryVideoExportControls from "@/components/dashboard/story-video-export-controls"
import YoutubeThumbnail from "@/components/dashboard/youtube-thumbnail"
import { trackEvent } from "@/lib/analytics"
import type { Locale } from "@/lib/i18n"
import { getRecapPlusCopy, type PlusFeatureSource, type PlusUpgradeRequest } from "@/lib/recap-plus-i18n"
import { buildAttributedShareUrl, buildShareMessage } from "@/lib/social-share"
import {
  canNativeShareCardImage,
  downloadShareCardBlob,
  getDefaultShareCardOptions,
  renderShareCardCanvas,
  shareShareCardBlob,
} from "@/lib/share-card-canvas"
import {
  YOUTUBE_MUSIC_SHARE_CARD_FILENAME,
  buildYoutubeMusicShareCardModel,
} from "@/lib/youtube-music-share-card"
import { YOUTUBE_SHARE_CARD_FILENAME, buildYoutubeShareCardModel } from "@/lib/youtube-share-card"
import type {
  YoutubeAdvancedStats,
  YoutubeChannelCount,
  YoutubeHourlyView,
  YoutubeMonthlyChapter,
  YoutubeStats,
  YoutubeTopVideo,
} from "@/lib/youtube-analysis"

interface StoryRecapDialogProps {
  open: boolean
  onClose: () => void
  onJumpToDnaCard: () => void
  locale?: Locale
  isPlus?: boolean
  isSample?: boolean
  roastVerdict?: string
  onRequestPlusUpgrade?: (source?: PlusFeatureSource, request?: PlusUpgradeRequest) => void
  periodLabel: string
  dateRangeLabel?: string
  stats: YoutubeStats
  advancedStats: YoutubeAdvancedStats | null
  channelCounts: YoutubeChannelCount[]
  topVideos: YoutubeTopVideo[]
  hourlyViews: YoutubeHourlyView[]
  monthlyChapters?: YoutubeMonthlyChapter[]
  variant?: "youtube" | "youtube-music"
}

const MONTH_SHORT_FMT = new Intl.DateTimeFormat("en-US", { month: "short", year: "2-digit", timeZone: "UTC" })

function formatChapterMonth(monthKey: string): string {
  const [year, month] = monthKey.split("-").map(Number)
  return MONTH_SHORT_FMT.format(new Date(Date.UTC(year, month - 1, 1)))
}

let cachedSupportsDisplayTransition: boolean | undefined

function canTransitionDisplay(): boolean {
  if (cachedSupportsDisplayTransition !== undefined) return cachedSupportsDisplayTransition
  if (typeof window === "undefined" || !window.CSS?.supports?.("transition-behavior", "allow-discrete") || !document.body) {
    return false
  }
  const probe = document.createElement("div")
  probe.style.cssText = "transition: display 1s allow-discrete !important; display: block;"
  document.body.appendChild(probe)
  void window.getComputedStyle(probe).display
  probe.style.display = "none"
  cachedSupportsDisplayTransition = window.getComputedStyle(probe).display === "block"
  probe.remove()
  return cachedSupportsDisplayTransition
}

const TOTAL_SLIDES = 7

export default function StoryRecapDialog({
  open,
  onClose,
  onJumpToDnaCard,
  locale = "en",
  isPlus = false,
  isSample = false,
  roastVerdict,
  onRequestPlusUpgrade,
  periodLabel,
  dateRangeLabel,
  stats,
  advancedStats,
  channelCounts,
  topVideos,
  hourlyViews,
  monthlyChapters,
  variant = "youtube",
}: StoryRecapDialogProps) {
  const isMusic = variant === "youtube-music"
  const shareCardFilename = isMusic ? YOUTUBE_MUSIC_SHARE_CARD_FILENAME : YOUTUBE_SHARE_CARD_FILENAME
  const buildCardModel = isMusic ? buildYoutubeMusicShareCardModel : buildYoutubeShareCardModel
  const plusCopy = getRecapPlusCopy(locale)
  const roastCopy = plusCopy.roast
  const dialogRef = useRef<HTMLDialogElement | null>(null)
  const maxSlideRef = useRef(0)
  const [slideIndex, setSlideIndex] = useState(0)
  const [paused, setPaused] = useState(false)
  const [exportState, setExportState] = useState<"idle" | "rendering" | "downloaded" | "shared" | "error">("idle")
  const [lastPosterPreviewUrl, setLastPosterPreviewUrl] = useState<string | null>(null)
  const canNativeShare = useSyncExternalStore(
    () => () => {},
    canNativeShareCardImage,
    () => false,
  )

  useEffect(() => {
    if (open && slideIndex > maxSlideRef.current) {
      maxSlideRef.current = slideIndex
    }
  }, [open, slideIndex])

  const closeAnimated = useCallback(async () => {
    const dialog = dialogRef.current
    if (!dialog || !dialog.open) {
      onClose()
      return
    }
    const maxSlideReached = maxSlideRef.current + 1
    trackEvent("story_recap_close", {
      platform: isMusic ? "youtube-music" : "youtube",
      locale,
      period: periodLabel,
      max_slide: maxSlideReached,
      completed: maxSlideReached >= TOTAL_SLIDES,
    })

    const supportsTopLayerExit =
      typeof window !== "undefined" &&
      Boolean(window.CSS?.supports?.("overlay", "auto")) &&
      canTransitionDisplay()

    if (!supportsTopLayerExit) {
      dialog.setAttribute("data-closing", "")
      const animations = dialog.getAnimations({ subtree: true })
      if (animations.length > 0) {
        await Promise.race([
          Promise.allSettled(animations.map((animation) => animation.finished)),
          new Promise((resolve) => window.setTimeout(resolve, 400)),
        ])
      }
      if (dialog.hasAttribute("data-closing")) {
        dialog.removeAttribute("data-closing")
      }
    }

    if (dialog.open) dialog.close()
    maxSlideRef.current = 0
    setSlideIndex(0)
    setPaused(false)
    setExportState("idle")
    onClose()
  }, [isMusic, locale, onClose, periodLabel])

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return

    if (open && !dialog.open) {
      maxSlideRef.current = 0
      dialog.showModal()
      trackEvent("story_recap_open", {
        platform: isMusic ? "youtube-music" : "youtube",
        locale,
        period: periodLabel,
      })
    } else if (!open && dialog.open) {
      dialog.close()
    }
  }, [open, periodLabel, isMusic, locale])

  // Safari fallback for <dialog closedby="any"> + intercept native cancel to animate exit.
  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return

    const handleCancel = (event: Event) => {
      event.preventDefault()
      void closeAnimated()
    }
    dialog.addEventListener("cancel", handleCancel)

    let removeBackdropListener: (() => void) | undefined
    if (!("closedBy" in HTMLDialogElement.prototype)) {
      const handleBackdropClick = (event: MouseEvent) => {
        if (event.target !== dialog) return
        const rect = dialog.getBoundingClientRect()
        const inside =
          rect.top <= event.clientY &&
          event.clientY <= rect.bottom &&
          rect.left <= event.clientX &&
          event.clientX <= rect.right
        if (!inside) void closeAnimated()
      }
      dialog.addEventListener("click", handleBackdropClick)
      removeBackdropListener = () => dialog.removeEventListener("click", handleBackdropClick)
    }

    return () => {
      dialog.removeEventListener("cancel", handleCancel)
      removeBackdropListener?.()
    }
  }, [closeAnimated])

  // Auto-advance timer (paused on final slide or when user pauses)
  useEffect(() => {
    if (!open || paused || slideIndex >= TOTAL_SLIDES - 1) return
    const timer = window.setTimeout(() => {
      setSlideIndex((current) => Math.min(TOTAL_SLIDES - 1, current + 1))
    }, 6500)
    return () => window.clearTimeout(timer)
  }, [open, paused, slideIndex])

  // Keyboard arrows + space navigation while open (ignored when typing or another modal is stacked on top)
  useEffect(() => {
    if (!open) return
    const handleKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null
      const activeDialog = target?.closest("dialog")
      if (activeDialog && activeDialog !== dialogRef.current) return
      const openDialogs = document.querySelectorAll("dialog[open]")
      if (openDialogs.length > 1 && openDialogs[openDialogs.length - 1] !== dialogRef.current) return

      const isTextControl =
        Boolean(target) &&
        (target!.tagName === "INPUT" ||
          target!.tagName === "TEXTAREA" ||
          target!.tagName === "SELECT" ||
          target!.isContentEditable)
      if (isTextControl) return

      if (event.key === "ArrowRight") {
        event.preventDefault()
        setSlideIndex((current) => Math.min(TOTAL_SLIDES - 1, current + 1))
      } else if (event.key === "ArrowLeft") {
        event.preventDefault()
        setSlideIndex((current) => Math.max(0, current - 1))
      } else if (event.key === " " && target?.tagName !== "BUTTON" && target?.tagName !== "A") {
        event.preventDefault()
        setPaused((current) => !current)
      }
    }
    window.addEventListener("keydown", handleKeyDown)
    return () => window.removeEventListener("keydown", handleKeyDown)
  }, [open])

  const standoutChapters = useMemo(() => {
    const source = monthlyChapters?.slice(-12) ?? []
    if (source.length <= 4) return source
    // Pick 4 evenly spaced highlights including the peak month
    const peak = source.reduce((best, item) => (item.count > best.count ? item : best), source[0])
    const picks = [
      source[0],
      source[Math.floor(source.length / 3)],
      source[Math.floor((source.length * 2) / 3)],
      source[source.length - 1],
    ]
    if (!picks.some((item) => item.month === peak.month)) {
      picks[1] = peak
    }
    const deduped = new Map<string, YoutubeMonthlyChapter>()
    for (const item of picks) deduped.set(item.month, item)
    return [...deduped.values()].sort((a, b) => a.month.localeCompare(b.month))
  }, [monthlyChapters])

  const peakChapterMonth = useMemo(() => {
    if (!standoutChapters.length) return ""
    return standoutChapters.reduce((best, item) => (item.count > best.count ? item : best), standoutChapters[0]).month
  }, [standoutChapters])

  const dailyPace = (stats.totalVideos / Math.max(1, stats.daysDifference)).toFixed(1)
  const activeDays = advancedStats?.activeDays ?? stats.daysDifference
  const topCreator = channelCounts[0]
  const topCreatorShare = topCreator
    ? ((topCreator.count / Math.max(1, stats.totalVideos)) * 100).toFixed(1)
    : "0"
  const topVideo = topVideos[0]
  const peakHour = advancedStats?.peakHour ?? 0
  const peakHourLabel = `${String(peakHour).padStart(2, "0")}:00`
  const maxHourly = Math.max(1, ...hourlyViews.map((h) => h.count))

  const editionTitle = periodLabel === "All time" ? "ALL-TIME RECAP" : `${periodLabel.toUpperCase()} RECAP`

  const renderDefaultStoryPosterBlob = async () => {
    const shareCardModel = buildCardModel({
      advancedStats,
      channelCounts,
      hourlyViews,
      topVideos,
      stats,
      periodLabel: periodLabel === "All time" ? undefined : periodLabel,
    })
    const canvas = document.createElement("canvas")
    const options = {
      ...getDefaultShareCardOptions(shareCardModel.defaultArtworkId),
      hideWatermark: isPlus,
    }
    return renderShareCardCanvas(canvas, shareCardModel, options)
  }

  const handleQuickDownload = async () => {
    if (exportState === "rendering") return
    setPaused(true)
    setExportState("rendering")
    try {
      const rendered = await renderDefaultStoryPosterBlob()
      setLastPosterPreviewUrl(rendered.previewUrl)
      downloadShareCardBlob(rendered.blob, shareCardFilename)
      setExportState("downloaded")
      trackEvent("story_recap_download_png", {
        platform: isMusic ? "youtube-music" : "youtube",
        locale,
        period: periodLabel,
      })
    } catch (error) {
      console.error("Story quick PNG export failed:", error)
      setExportState("error")
    }
  }

  const handleQuickShare = async () => {
    if (exportState === "rendering") return
    setExportState("rendering")
    try {
      const rendered = await renderDefaultStoryPosterBlob()
      const shareCardModel = buildCardModel({
        advancedStats,
        channelCounts,
        hourlyViews,
        topVideos,
        stats,
        periodLabel: periodLabel === "All time" ? undefined : periodLabel,
      })
      const sharePath = isMusic
        ? locale === "en"
          ? "/youtube-music"
          : `/${locale}/youtube-music`
        : locale === "en"
          ? "/"
          : `/${locale}`
      const shareUrl = buildAttributedShareUrl(`https://playbackstats.com${sharePath}`, "card")
      const shareText = `${buildShareMessage({
        platform: "youtube",
        archetypeTitle: shareCardModel.archetypeTitle,
        isSample,
      })} ${shareUrl}`
      const outcome = await shareShareCardBlob(
        rendered.blob,
        shareCardFilename,
        `My ${isMusic ? "YouTube Music" : "YouTube"} ${periodLabel} Recap`,
        shareText,
      )
      if (outcome === "shared") {
        setExportState("shared")
        trackEvent("story_recap_share_png", {
          platform: isMusic ? "youtube-music" : "youtube",
          locale,
          period: periodLabel,
        })
      } else {
        setExportState("idle")
      }
    } catch (error) {
      console.error("Story quick PNG share failed:", error)
      setExportState("error")
    }
  }

  const handleFinishToDna = async () => {
    trackEvent("story_recap_jump_dna", {
      platform: isMusic ? "youtube-music" : "youtube",
      locale,
      period: periodLabel,
    })
    await closeAnimated()
    onJumpToDnaCard()
  }

  return (
    <dialog
      ref={dialogRef}
      aria-label={isMusic ? "Interactive YouTube Music Story Recap" : "Interactive YouTube Story Recap"}
      {...({ closedby: "any" } as Record<string, string>)}
      className="story-recap-dialog"
    >
      <div className="relative flex h-[100dvh] w-full flex-col overflow-hidden rounded-none border-0 bg-[#0c0c0f] text-white shadow-2xl shadow-black/80 sm:h-[min(86dvh,720px)] sm:rounded-[1.75rem] sm:border sm:border-white/15">
        <div className="pointer-events-none absolute -top-24 left-1/2 h-72 w-72 -translate-x-1/2 rounded-full bg-red-500/20 blur-[100px]" />
        <div className="ps-grain absolute inset-0" />

        {/* Top Progress Bars + Controls */}
        <div className="relative z-20 px-5 pt-[max(1rem,env(safe-area-inset-top))] sm:pt-4">
          <div className="grid grid-cols-7 gap-1.5">
            {Array.from({ length: TOTAL_SLIDES }, (_, index) => (
              <button
                key={index}
                type="button"
                onClick={() => setSlideIndex(index)}
                aria-label={`Go to recap slide ${index + 1}`}
                className="h-1 overflow-hidden rounded-full bg-white/15"
              >
                <span
                  className={`block h-full rounded-full transition-all duration-300 ${
                    index < slideIndex
                      ? "w-full bg-white"
                      : index === slideIndex
                        ? "w-full bg-red-500"
                        : "w-0 bg-white"
                  }`}
                />
              </button>
            ))}
          </div>

          <div className="mt-3.5 flex items-center justify-between text-xs">
            <div className="flex items-center gap-2 font-mono text-[11px] tracking-[0.14em] text-zinc-400">
              <span className="h-2 w-2 rounded-full bg-red-500" />
              <span>
                {editionTitle} · {String(slideIndex + 1).padStart(2, "0")} / 0{TOTAL_SLIDES}
              </span>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setPaused((current) => !current)}
                aria-label={paused ? "Resume auto-advance" : "Pause auto-advance"}
                className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-white/10 bg-white/[0.05] text-zinc-200 transition-colors hover:bg-white/10"
              >
                {paused ? <Play className="h-3.5 w-3.5 fill-current" /> : <Pause className="h-3.5 w-3.5" />}
              </button>
              <button
                type="button"
                onClick={() => void closeAnimated()}
                aria-label="Close Story Recap"
                className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-white/10 bg-white/[0.05] text-zinc-200 transition-colors hover:bg-white/10"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Interactive Story Stage (tap left/right edges on mobile to navigate, hold to pause) */}
        <div
          className="relative z-10 flex flex-1 flex-col justify-center overflow-y-auto px-6 py-6 sm:px-8"
          onPointerDown={(event) => {
            const target = event.target as HTMLElement | null
            if (target?.closest("button, a, input")) return
            if (slideIndex < TOTAL_SLIDES - 1) setPaused(true)
          }}
          onPointerUp={() => {
            if (slideIndex < TOTAL_SLIDES - 1) setPaused(false)
          }}
          onPointerCancel={() => {
            if (slideIndex < TOTAL_SLIDES - 1) setPaused(false)
          }}
        >
          {slideIndex < TOTAL_SLIDES - 1 && (
            <>
              <button
                type="button"
                aria-label="Previous slide"
                onClick={() => setSlideIndex((current) => Math.max(0, current - 1))}
                className="absolute inset-y-0 left-0 z-10 w-[30%] cursor-pointer bg-transparent focus:outline-none sm:hidden"
              />
              <button
                type="button"
                aria-label="Next slide"
                onClick={() => setSlideIndex((current) => Math.min(TOTAL_SLIDES - 1, current + 1))}
                className="absolute inset-y-0 right-0 z-10 w-[70%] cursor-pointer bg-transparent focus:outline-none sm:hidden"
              />
            </>
          )}
          {slideIndex === 0 && (
            <div key="slide-0" className="story-slide-enter space-y-6">
              {dateRangeLabel && (
                <span className="inline-block rounded-md border border-red-400/30 bg-red-500/15 px-2.5 py-1 font-mono text-[11px] tracking-[0.18em] text-red-300">
                  {dateRangeLabel.toUpperCase()}
                </span>
              )}
              <h2 className="font-mono text-5xl font-semibold leading-[1.02] tracking-[-0.04em] tabular-nums text-white sm:text-6xl">
                {stats.totalVideos.toLocaleString("en-US")}
              </h2>
              <p className="text-xl font-medium leading-snug text-zinc-200">
                {isMusic ? "music plays across " : "videos watched across "}
                <span className="text-white">{stats.uniqueChannels.toLocaleString("en-US")}</span>{" "}
                {isMusic ? "artists." : "channels."}
              </p>
              <div className="grid grid-cols-2 gap-4 border-t border-white/10 pt-5 font-mono text-xs">
                <div>
                  <span className="text-zinc-500">ACTIVE DAYS</span>
                  <div className="mt-1 text-lg font-semibold tabular-nums text-white">
                    {activeDays.toLocaleString("en-US")}
                  </div>
                </div>
                <div>
                  <span className="text-zinc-500">DAILY PACE</span>
                  <div className="mt-1 text-lg font-semibold tabular-nums text-white">{dailyPace} / day</div>
                </div>
              </div>
            </div>
          )}

          {slideIndex === 1 && (
            <div key="slide-1" className="story-slide-enter space-y-6">
              <span className="font-mono text-xs uppercase tracking-[0.18em] text-zinc-400">
                {isMusic ? "The artist you returned to most" : "The creator you returned to most"}
              </span>
              {topCreator ? (
                <>
                  <div>
                    <h2 className="break-words text-4xl font-semibold leading-[1.06] tracking-[-0.04em] text-white sm:text-5xl">
                      {topCreator.name}
                    </h2>
                    <div className="mt-3 flex flex-wrap items-baseline gap-3 font-mono tabular-nums">
                      <span className="text-2xl font-semibold text-red-400">
                        {topCreator.count.toLocaleString("en-US")} plays
                      </span>
                      <span className="text-sm text-zinc-400">{topCreatorShare}% of your history</span>
                    </div>
                  </div>

                  {channelCounts.length > 1 && (
                    <div className="space-y-2 border-t border-white/10 pt-5 text-sm">
                      <div className="font-mono text-[11px] uppercase tracking-[0.14em] text-zinc-500">
                        Also in your rotation
                      </div>
                      {channelCounts.slice(1, 4).map((channel, idx) => (
                        <div key={channel.name} className="flex items-center justify-between gap-3 text-zinc-300">
                          <span className="truncate">
                            0{idx + 2} · {channel.name}
                          </span>
                          <span className="shrink-0 font-mono tabular-nums text-zinc-400">
                            {channel.count.toLocaleString("en-US")}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </>
              ) : (
                <p className="text-base text-zinc-400">Channel names were not included in this export.</p>
              )}
            </div>
          )}

          {slideIndex === 2 && (
            <div key="slide-2" className="story-slide-enter space-y-5">
              <span className="font-mono text-xs uppercase tracking-[0.18em] text-red-400">
                {isMusic ? "Most replayed track" : "Most replayed video"}
              </span>
              {topVideo ? (
                <div className="overflow-hidden rounded-2xl border border-white/15 bg-white/[0.03]">
                  <YoutubeThumbnail url={topVideo.id} title={topVideo.title} sizes="featured" />
                  <div className="p-5">
                    {topVideo.channel && (
                      <div className="font-mono text-xs text-zinc-400">{topVideo.channel}</div>
                    )}
                    <h2 className="mt-2 line-clamp-3 text-xl font-semibold leading-snug tracking-[-0.02em] text-white">
                      {topVideo.title}
                    </h2>
                    <div className="my-4 border-t border-dashed border-white/15" />
                    <div className="flex items-baseline justify-between gap-2 font-mono">
                      <span className="text-3xl font-semibold tabular-nums text-white">
                        {topVideo.count.toLocaleString("en-US")}×
                      </span>
                      <span className="text-xs text-zinc-400">
                        {topVideo.activeMonths && topVideo.activeMonths > 1
                          ? `Across ${topVideo.activeMonths} months`
                          : "Top watched video"}
                      </span>
                    </div>
                  </div>
                </div>
              ) : (
                <p className="text-base text-zinc-400">No video titles found in this period.</p>
              )}
            </div>
          )}

          {slideIndex === 3 && (
            <div key="slide-3" className="story-slide-enter space-y-6">
              <div>
                <span className="font-mono text-xs uppercase tracking-[0.18em] text-zinc-400">
                  Your timeline in chapters
                </span>
                <h2 className="mt-2 text-3xl font-semibold tracking-[-0.03em] text-white">
                  Different months, different obsessions.
                </h2>
              </div>

              {standoutChapters.length > 0 ? (
                <div className="divide-y divide-white/[0.08] border-y border-white/[0.08]">
                  {standoutChapters.map((chapter) => {
                    const isPeak = chapter.month === peakChapterMonth
                    return (
                      <div key={chapter.month} className="flex items-center justify-between gap-4 py-3.5">
                        <div className="min-w-0">
                          <div
                            className={`font-mono text-[11px] uppercase tracking-[0.14em] ${
                              isPeak ? "text-red-400" : "text-zinc-500"
                            }`}
                          >
                            <span>{`${formatChapterMonth(chapter.month)}${isPeak ? " · PEAK" : ""}`}</span>
                          </div>
                          <div className="mt-0.5 truncate text-base font-medium text-white">
                            {chapter.topChannel ?? `${chapter.activeDays} active days`}
                          </div>
                        </div>
                        <div className="shrink-0 text-right font-mono tabular-nums">
                          <div className="text-sm font-semibold text-zinc-100">
                            {chapter.count.toLocaleString("en-US")}
                          </div>
                          <div className="text-[11px] text-zinc-500">{isMusic ? "plays" : "videos"}</div>
                        </div>
                      </div>
                    )
                  })}
                </div>
              ) : (
                <p className="text-sm text-zinc-400">
                  <span>{`Busiest single day: ${advancedStats?.maxDailyDate ?? ""} (${advancedStats?.maxDailyViews ?? 0} ${isMusic ? "plays" : "videos"}).`}</span>
                </p>
              )}
            </div>
          )}

          {slideIndex === 4 && (
            <div key="slide-4" className="story-slide-enter space-y-6">
              <div>
                <span className="font-mono text-xs uppercase tracking-[0.18em] text-zinc-400">
                  {isMusic ? "Your listening clock" : "Your viewing clock"}
                </span>
                <h2 className="mt-2 text-4xl font-semibold tracking-[-0.04em] text-white">
                  Peak at <span className="font-mono tabular-nums text-red-400">{peakHourLabel}</span>
                </h2>
                {advancedStats && (
                  <p className="mt-2 text-sm leading-6 text-zinc-400">
                    {advancedStats.nightOwlScore >= 35
                      ? `${advancedStats.nightOwlScore}% of your viewing happened after 22:00.`
                      : `${advancedStats.favoriteDay} led the week with ${advancedStats.favoriteDayPercentage}% of plays.`}
                  </p>
                )}
              </div>

              <div className="flex h-28 items-end gap-1 rounded-2xl border border-white/10 bg-white/[0.02] p-4">
                {hourlyViews.map((slot) => {
                  const pct = slot.count > 0 ? Math.max(12, Math.round((slot.count / maxHourly) * 100)) : 6
                  return (
                    <span
                      key={slot.hour}
                      className={`flex-1 rounded-t-[2px] ${
                        slot.hour === peakHour ? "bg-red-500" : "bg-white/20"
                      }`}
                      style={{ height: `${pct}%` }}
                    />
                  )
                })}
              </div>

              <div className="flex justify-between font-mono text-[11px] text-zinc-500">
                <span>00:00</span>
                <span>06:00</span>
                <span>12:00</span>
                <span>18:00</span>
                <span>23:00</span>
              </div>
            </div>
          )}

          {slideIndex === 5 && (
            <div key="slide-5" className="story-slide-enter space-y-5">
              <div>
                <span className="inline-flex items-center gap-1.5 font-mono text-xs uppercase tracking-[0.18em] text-red-400">
                  <Flame className="h-3.5 w-3.5" aria-hidden="true" />
                  {roastCopy.eyebrow}
                </span>
                <h2 className="mt-2 text-2xl font-semibold tracking-[-0.03em] text-white sm:text-3xl">
                  {roastCopy.titleYoutube}
                </h2>
              </div>

              <div className="space-y-3.5 rounded-2xl border border-red-400/25 bg-gradient-to-br from-red-500/15 via-[#131116] to-amber-500/10 p-4">
                <p className="text-sm font-medium leading-6 text-white">
                  {topCreator
                    ? `“${topCreator.count.toLocaleString("en-US")} plays on ${topCreator.name} (${topCreatorShare}%) and peaking around ${peakHourLabel} isn't casual browsing —”`
                    : `“${stats.totalVideos.toLocaleString("en-US")} videos peaking around ${peakHourLabel} isn't casual browsing —”`}
                </p>
                <p className="rounded-xl border border-white/[0.08] bg-black/35 p-3 text-xs leading-5 text-zinc-200">
                  <span>Your comfort-loop diagnosis points straight to </span>
                  {isPlus ? (
                    <span className="text-zinc-200">
                      {roastVerdict || "late-night algorithmic loyalty and familiar dopamine."}
                    </span>
                  ) : (
                    <span aria-hidden="true" inert className="select-none text-zinc-400 blur-[4.5px]">
                      late-night algorithmic loyalty, repeat-video negotiations, and zero queue discipline after 10 PM.
                    </span>
                  )}
                </p>

                {roastVerdict && (
                  <p className="border-t border-white/10 pt-2.5 font-mono text-[11px] text-amber-200">
                    {roastCopy.receiptStamp}: {roastVerdict}
                  </p>
                )}

                {!isPlus && (
                  <button
                    type="button"
                    onClick={() => {
                      setPaused(true)
                      trackEvent("recap_plus_gate_click", {
                        platform: "youtube",
                        feature: "story_slide_roast",
                        surface: "story_dialog",
                        is_sample: Boolean(isSample),
                      })
                      onRequestPlusUpgrade?.("ai_roast", {
                        contextHighlight: roastVerdict
                          ? plusCopy.modal.highlightTemplates.roastVerdict.replace("{verdict}", roastVerdict)
                          : undefined,
                      })
                    }}
                    className="inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-xl bg-amber-300 px-3 text-xs font-semibold text-zinc-950 transition-colors hover:bg-amber-200"
                  >
                    <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{roastCopy.unlockChapterCta}</span>
                  </button>
                )}
              </div>
            </div>
          )}

          {slideIndex === 6 && (
            <div key="slide-6" className="story-slide-enter space-y-4">
              <div>
                <span className="font-mono text-xs uppercase tracking-[0.18em] text-red-400">
                  {isMusic ? "Your YouTube Music DNA" : "Your YouTube DNA"}
                </span>
                <h2 className="mt-1.5 text-2xl font-semibold tracking-[-0.03em] text-white sm:text-3xl">
                  Save your recap
                </h2>
              </div>

              <div className="space-y-2 rounded-2xl border border-white/15 bg-gradient-to-br from-red-500/15 via-[#121215] to-[#09090b] p-3.5 font-mono text-xs">
                <div className="flex justify-between gap-3 text-zinc-400">
                  <span>EDITION</span>
                  <span className="text-white">{periodLabel}</span>
                </div>
                <div className="flex justify-between gap-3 text-zinc-400">
                  <span>VIDEOS</span>
                  <span className="tabular-nums text-white">{stats.totalVideos.toLocaleString("en-US")}</span>
                </div>
                {topCreator && (
                  <div className="flex justify-between gap-3 text-zinc-400">
                    <span>#1 CREATOR</span>
                    <span className="truncate text-red-300">{topCreator.name}</span>
                  </div>
                )}
                {advancedStats && (
                  <div className="flex justify-between gap-3 text-zinc-400">
                    <span>STREAK · PEAK</span>
                    <span className="tabular-nums text-white">
                      {advancedStats.longestStreak}d · {peakHourLabel}
                    </span>
                  </div>
                )}
              </div>

              <div className="space-y-2.5">
                <StoryVideoExportControls
                  platform="youtube"
                  locale={locale}
                  compact
                  isPlus={isPlus}
                  isSample={isSample}
                  onBeforeExport={() => setPaused(true)}
                  onRequestPlusUpgrade={(req) => {
                    setPaused(true)
                    onRequestPlusUpgrade?.("story_video", req)
                  }}
                  youtubeInput={{
                    periodLabel,
                    dateRangeLabel,
                    stats,
                    advancedStats,
                    channelCounts,
                    topVideos,
                    hourlyViews,
                    roastVerdict,
                  }}
                />

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    disabled={exportState === "rendering"}
                    onClick={() => void handleQuickDownload()}
                    className="inline-flex h-9 items-center justify-center gap-1.5 rounded-xl border border-white/12 bg-white/[0.03] px-3 text-xs font-medium text-zinc-300 transition-colors hover:bg-white/[0.08] hover:text-white active:scale-[0.98] disabled:opacity-60"
                  >
                    {exportState === "rendering" ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                    ) : exportState === "downloaded" ? (
                      <Check className="h-3.5 w-3.5 text-emerald-300" aria-hidden="true" />
                    ) : (
                      <Download className="h-3.5 w-3.5 text-zinc-400" aria-hidden="true" />
                    )}
                    <span className="truncate">
                      {exportState === "rendering"
                        ? "Rendering…"
                        : exportState === "downloaded"
                          ? "Saved Poster PNG"
                          : isPlus
                            ? "Clean Poster PNG"
                            : "Poster PNG"}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => void handleFinishToDna()}
                    className="inline-flex h-9 items-center justify-center rounded-xl border border-white/12 bg-white/[0.03] px-3 text-xs font-medium text-zinc-300 transition-colors hover:bg-white/[0.08] hover:text-white active:scale-[0.98]"
                  >
                    <span className="truncate">DNA Studio →</span>
                  </button>
                </div>

                {!isPlus && exportState === "downloaded" && onRequestPlusUpgrade && (
                  <button
                    type="button"
                    onClick={() => {
                      trackEvent("story_post_download_nudge", {
                        platform: "youtube",
                        action: "unlock",
                      })
                      trackEvent("recap_plus_gate_click", {
                        platform: "youtube",
                        feature: "story_post_download_unlock",
                        surface: "story_dialog",
                        is_sample: Boolean(isSample),
                      })
                      onRequestPlusUpgrade("receipt_card", {
                        previewCardUrl: lastPosterPreviewUrl,
                        contextHighlight: plusCopy.modal.highlightTemplates.card.replace(
                          "{style}",
                          plusCopy.modal.jumpDna,
                        ),
                      })
                    }}
                    className="flex w-full items-center justify-between gap-2 rounded-xl border border-amber-300/30 bg-amber-400/10 px-3 py-2 text-left text-[11px] font-medium text-amber-100 transition-colors hover:bg-amber-400/20"
                  >
                    <span className="min-w-0 truncate">{plusCopy.shareCard.postDownloadPrompt}</span>
                    <span className="inline-flex shrink-0 items-center gap-1 font-semibold text-amber-200">
                      <Lock className="h-3 w-3" aria-hidden="true" />
                      <span>Plus</span>
                    </span>
                  </button>
                )}

                {canNativeShare && (
                  <button
                    type="button"
                    disabled={exportState === "rendering"}
                    onClick={() => void handleQuickShare()}
                    className="inline-flex h-8 w-full items-center justify-center gap-1.5 rounded-lg text-xs font-medium text-zinc-400 transition-colors hover:bg-white/[0.05] hover:text-zinc-200 disabled:opacity-60"
                  >
                    {exportState === "shared" ? (
                      <span key="story-shared" className="inline-flex items-center gap-1.5">
                        <Check className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Shared Poster</span>
                      </span>
                    ) : (
                      <span key="story-share" className="inline-flex items-center gap-1.5">
                        <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Share Poster</span>
                      </span>
                    )}
                  </button>
                )}

                {exportState === "error" && (
                  <p className="text-center text-xs text-red-300" aria-live="polite">
                    Could not export in this browser — try PNG export in DNA Studio below.
                  </p>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Mobile Touch Hint Footer (< sm) */}
        <div
          translate="no"
          className="notranslate relative z-20 flex items-center justify-between border-t border-white/[0.06] bg-black/35 px-5 pb-[max(1rem,env(safe-area-inset-bottom))] pt-3 backdrop-blur sm:hidden"
        >
          <span className="font-mono text-[11px] text-zinc-400">
            {slideIndex === TOTAL_SLIDES - 1 ? "Recap complete" : "Tap sides · Hold to pause"}
          </span>
          <button
            type="button"
            onClick={() => {
              if (slideIndex < TOTAL_SLIDES - 1) {
                setSlideIndex((current) => current + 1)
              } else {
                void closeAnimated()
              }
            }}
            className="inline-flex h-10 items-center gap-1.5 rounded-full bg-white px-4 text-xs font-semibold text-zinc-950 active:scale-[0.97]"
          >
            <span>{slideIndex === TOTAL_SLIDES - 1 ? "Done" : "Next"}</span>
          </button>
        </div>

        {/* Desktop Bottom Prev / Next Bar (sm+) */}
        <div
          translate="no"
          className="notranslate relative z-20 hidden items-center justify-between border-t border-white/[0.08] bg-black/30 px-5 py-3.5 backdrop-blur sm:flex"
        >
          <button
            type="button"
            disabled={slideIndex === 0}
            onClick={() => setSlideIndex((current) => Math.max(0, current - 1))}
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.04] px-3 py-1.5 text-xs font-medium text-zinc-300 transition-colors hover:bg-white/10 disabled:opacity-30"
          >
            <span>← Prev</span>
          </button>

          <span className="font-mono text-[11px] text-zinc-500">← / →</span>

          <button
            type="button"
            onClick={() => {
              if (slideIndex < TOTAL_SLIDES - 1) {
                setSlideIndex((current) => current + 1)
              } else {
                void closeAnimated()
              }
            }}
            className="inline-flex items-center gap-1.5 rounded-lg bg-white px-3.5 py-1.5 text-xs font-semibold text-zinc-950 transition-colors hover:bg-zinc-200"
          >
            <span>{slideIndex === TOTAL_SLIDES - 1 ? "Done" : "Next →"}</span>
          </button>
        </div>
      </div>
    </dialog>
  )
}

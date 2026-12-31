"use client"

import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { ChevronLeft, ChevronRight, Download, Loader2, X } from "lucide-react"

import { trackEvent } from "@/lib/analytics"
import type { Locale } from "@/lib/i18n"
import {
  downloadShareCardBlob,
  getDefaultShareCardOptions,
  renderShareCardCanvas,
} from "@/lib/share-card-canvas"
import {
  formatTikTokHourLabel,
  getTikTokWeekdayName,
  type TikTokDashboardData,
} from "@/lib/tiktok-analysis"
import {
  TIKTOK_SHARE_CARD_FILENAME,
  buildTikTokShareCardModel,
} from "@/lib/tiktok-share-card"

interface TikTokStoryDialogProps {
  open: boolean
  onClose: () => void
  onJumpToDnaCard: () => void
  data: TikTokDashboardData
  periodLabel: string
  locale?: Locale
  hideTotals?: boolean
  roastVerdict?: string
}

const TOTAL_SLIDES = 7

export default function TikTokStoryDialog({
  open,
  onClose,
  onJumpToDnaCard,
  data,
  periodLabel,
  locale = "en",
  hideTotals = false,
  roastVerdict,
}: TikTokStoryDialogProps) {
  const dialogRef = useRef<HTMLDialogElement | null>(null)
  const [slideIndex, setSlideIndex] = useState(0)
  const [prevOpen, setPrevOpen] = useState(open)
  if (open !== prevOpen) {
    setPrevOpen(open)
    if (open) setSlideIndex(0)
  }
  const [exporting, setExporting] = useState(false)
  const maxSlideRef = useRef(0)
  const trackedCloseRef = useRef(true)

  useEffect(() => {
    if (slideIndex > maxSlideRef.current) {
      maxSlideRef.current = slideIndex
    }
  }, [slideIndex])

  const handleClose = useCallback(() => {
    if (!trackedCloseRef.current) {
      trackedCloseRef.current = true
      const maxSlideReached = maxSlideRef.current + 1
      trackEvent("story_recap_close", {
        platform: "tiktok",
        locale,
        period: periodLabel,
        max_slide: maxSlideReached,
        completed: maxSlideReached >= TOTAL_SLIDES,
      })
    }
    onClose()
  }, [locale, onClose, periodLabel])

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return
    if (open) {
      maxSlideRef.current = 0
      trackedCloseRef.current = false
      if (!dialog.open) {
        dialog.showModal()
      }
      trackEvent("tiktok_story_open", { locale, period: periodLabel })
      trackEvent("story_recap_open", { platform: "tiktok", locale, period: periodLabel })
    } else if (dialog.open) {
      dialog.close()
    }
  }, [open, locale, periodLabel])

  const goNext = useCallback(() => {
    setSlideIndex((prev) => (prev < TOTAL_SLIDES - 1 ? prev + 1 : prev))
  }, [])

  const goPrev = useCallback(() => {
    setSlideIndex((prev) => (prev > 0 ? prev - 1 : prev))
  }, [])

  useEffect(() => {
    if (!open) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "ArrowRight" || event.key === " ") {
        event.preventDefault()
        goNext()
      } else if (event.key === "ArrowLeft") {
        event.preventDefault()
        goPrev()
      }
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [open, goNext, goPrev])

  const peakLabel = formatTikTokHourLabel(data.peakHour)
  const favDay = getTikTokWeekdayName(data.favoriteWeekdayIndex)

  const slides = useMemo(
    () => [
      {
        eyebrow: "01 / 07 · THE OPENING",
        hero: data.totalWatches.toLocaleString("en-US"),
        headline: "TikToks watched",
        body: `Between ${data.oldestLocalDate} and ${data.newestLocalDate} across ${data.activeDays} active days — estimated ~${data.estimatedWatchHours.toFixed(1)} hours (${data.cutoffSeconds / 60}m session cutoff).`,
        note: `${data.uniqueVideos.toLocaleString("en-US")} unique videos`,
      },
      {
        eyebrow: "02 / 07 · SWIPE PACE",
        hero: `${data.medianSwipeSec.toFixed(1)}s`,
        headline: "Median time before swiping",
        body: `${Math.round(data.quickSkipPct)}% of your feed was skipped in 5 seconds or less (mean ${data.meanSwipeSec.toFixed(1)}s inside active sessions).`,
        note: "Timestamp-verified pace",
      },
      {
        eyebrow: "03 / 07 · SCROLL CLOCK",
        hero: peakLabel,
        headline: "Your peak scrolling hour",
        body: `${data.peakHourCount.toLocaleString("en-US")} videos watched in this hour alone. ${Math.round(data.nightOwlPct)}% happened after 22:00, with ${favDay} as your heaviest weekday.`,
        note: `${data.pastMidnightDays} past-midnight days`,
      },
      {
        eyebrow: "04 / 07 · LONGEST MARATHON",
        hero: data.longestSession ? `${data.longestSession.videos}` : `${data.avgPerActiveDay}`,
        headline: data.longestSession ? "Videos in one continuous session" : "Videos per active day",
        body: data.longestSession
          ? `On ${data.longestSession.localDate} (${data.longestSession.localStartLabel}–${data.longestSession.localEndLabel}), you scrolled for an estimated ~${Math.round(data.longestSession.estimatedMinutes)} minutes straight.`
          : `You averaged ${data.avgVideosPerSession} videos per session across ${data.sessionCount} sessions.`,
        note: `${data.longestStreakDays}-day longest streak`,
      },
      {
        eyebrow: "05 / 07 · SNOWFLAKE AGE & LOOPS",
        hero: data.freshestExternalVideo ? `${data.freshestExternalVideo.ageMins}m` : `${data.rewatchUniqueCount}`,
        headline: data.freshestExternalVideo ? "Freshest external clip caught" : "Videos rewatched 2×+",
        body: data.oldestWatchedVideo
          ? `Decoded locally via 64-bit video IDs: your oldest deep-archive clip was published on ${data.oldestWatchedVideo.pubDate} (${data.oldestWatchedVideo.ageDays.toLocaleString()} days old), and you rewatched ${data.rewatchUniqueCount} videos.`
          : `You returned to ${data.rewatchUniqueCount} videos more than once across your archive.`,
        note: data.selfWatchCount > 0 ? `${data.selfWatchCount} self-post views filtered` : "64-bit BigInt decoded",
      },
      {
        eyebrow: data.engagementMode === "social" ? "06 / 07 · COMMENT & SEARCH DNA" : "06 / 07 · GHOST MODE & SEARCH DNA",
        hero:
          data.engagementMode === "social"
            ? data.topEmojis[0]?.emoji || `${data.totalComments}`
            : `${data.totalSearches}`,
        headline:
          data.engagementMode === "social"
            ? `${data.totalComments.toLocaleString()} comments dropped`
            : "Deliberate searches, zero comment trail",
        body:
          data.engagementMode === "social"
            ? `Your top search cluster was ${data.searchThemes[0]?.label ?? "General & Niche"}, while your comments averaged ${data.avgCommentLength} characters.`
            : `Zero comments and ${data.likesInWindow} in-window likes — yet ${data.totalSearches} searches led by ${data.searchThemes[0]?.label ?? "your core interests"}.`,
        note: data.engagementMode === "social" ? "Active social mode" : "Adaptive Ghost Mode",
      },
      {
        eyebrow: "07 / 07 · YOUR ARCHETYPE",
        hero: data.archetype.title,
        headline: data.archetype.badge,
        body: roastVerdict || data.archetype.tagline,
        note: data.archetype.traits.join(" · "),
      },
    ],
    [data, favDay, peakLabel, roastVerdict],
  )

  const activeSlide = slides[slideIndex] ?? slides[0]

  const handleDownloadPoster = async () => {
    setExporting(true)
    try {
      const model = buildTikTokShareCardModel({ data, periodLabel, hideTotals })
      const opts = {
        ...getDefaultShareCardOptions(model.defaultArtworkId),
        aspect: "9:16" as const,
        roastVerdict,
      }
      const canvas = document.createElement("canvas")
      const rendered = await renderShareCardCanvas(canvas, model, opts)
      downloadShareCardBlob(rendered.blob, TIKTOK_SHARE_CARD_FILENAME)
      trackEvent("tiktok_story_poster_download", { locale })
      trackEvent("story_recap_download_png", { platform: "tiktok", locale, period: periodLabel })
    } finally {
      setExporting(false)
    }
  }

  return (
    <dialog
      ref={dialogRef}
      onClose={handleClose}
      onClick={(event) => {
        if (event.target === dialogRef.current) handleClose()
      }}
      aria-labelledby="tiktok-story-title"
      className="m-0 h-[100dvh] max-h-[100dvh] w-screen max-w-none rounded-none border-0 bg-zinc-950 p-0 text-white shadow-2xl backdrop:bg-black/85 backdrop:backdrop-blur-md sm:m-auto sm:h-auto sm:max-h-[92dvh] sm:w-[min(94vw,410px)] sm:rounded-3xl sm:border sm:border-white/[0.12]"
    >
      <div className="relative flex min-h-[100dvh] flex-col justify-between overflow-hidden bg-[radial-gradient(circle_at_20%_0%,rgba(37,244,238,0.08),transparent_42%),radial-gradient(circle_at_80%_0%,rgba(254,44,85,0.14),transparent_50%),#09090b] px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-[max(1rem,env(safe-area-inset-top))] sm:min-h-[590px] sm:p-6">
        <div>
          <div className="flex gap-1.5" aria-hidden="true">
            {slides.map((_, idx) => (
              <div key={idx} className="h-0.5 flex-1 overflow-hidden rounded-full bg-white/15">
                <div
                  className="h-full rounded-full bg-[#FE2C55] transition-all duration-200"
                  style={{ width: idx <= slideIndex ? "100%" : "0%" }}
                />
              </div>
            ))}
          </div>

          <div className="mt-4 flex items-center justify-between gap-2">
            <span id="tiktok-story-title" className="font-mono text-[11px] uppercase tracking-[0.16em] text-zinc-400">
              TikTok Story · {periodLabel}
            </span>
            <button
              type="button"
              onClick={handleClose}
              aria-label="Close story recap"
              className="flex h-8 w-8 items-center justify-center rounded-full border border-white/10 bg-white/[0.05] text-zinc-400 transition-colors hover:bg-white/[0.12] hover:text-white"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className="relative my-auto py-8 text-left">
          {slideIndex < TOTAL_SLIDES - 1 && (
            <>
              <button
                type="button"
                aria-label="Previous slide"
                onClick={goPrev}
                className="absolute inset-y-0 left-0 z-10 w-[30%] cursor-pointer bg-transparent focus:outline-none sm:hidden"
              />
              <button
                type="button"
                aria-label="Next slide"
                onClick={goNext}
                className="absolute inset-y-0 right-0 z-10 w-[70%] cursor-pointer bg-transparent focus:outline-none sm:hidden"
              />
            </>
          )}
          <p className="font-mono text-xs uppercase tracking-[0.16em] text-[#FF6B8A]">
            {activeSlide.eyebrow}
          </p>
          <p className="mt-5 text-balance font-mono text-4xl font-semibold tracking-[-0.04em] tabular-nums text-white sm:text-5xl">
            {activeSlide.hero}
          </p>
          <h3 className="mt-3 text-xl font-semibold tracking-[-0.02em] text-zinc-100">{activeSlide.headline}</h3>
          <p className="mt-3 text-sm leading-6 text-zinc-400">{activeSlide.body}</p>
          <p className="mt-5 font-mono text-xs text-zinc-500">{activeSlide.note}</p>

          {slideIndex === TOTAL_SLIDES - 1 && (
            <div className="mt-6 flex flex-col gap-2">
              <button
                type="button"
                disabled={exporting}
                onClick={handleDownloadPoster}
                className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-[#FE2C55] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#EA284E] disabled:opacity-60"
              >
                {exporting ? (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                ) : (
                  <Download className="h-4 w-4" aria-hidden="true" />
                )}
                <span>Download 9:16 DNA Poster PNG</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  trackEvent("story_recap_jump_dna", { platform: "tiktok", locale, period: periodLabel })
                  handleClose()
                  onJumpToDnaCard()
                }}
                className="inline-flex h-10 items-center justify-center rounded-xl border border-white/12 bg-white/[0.04] px-4 text-xs font-medium text-zinc-200 transition-colors hover:bg-white/[0.1] hover:text-white"
              >
                Customize in Share Card Studio
              </button>
            </div>
          )}
        </div>

        <div className="flex items-center justify-between border-t border-white/[0.08] pt-4">
          <button
            type="button"
            onClick={goPrev}
            disabled={slideIndex === 0}
            className="inline-flex h-9 items-center gap-1 rounded-xl border border-white/10 bg-white/[0.04] px-3 text-xs font-medium text-zinc-200 transition-colors hover:bg-white/[0.1] disabled:opacity-35"
          >
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            <span>Prev</span>
          </button>

          <span className="font-mono text-xs tabular-nums text-zinc-500">
            {slideIndex + 1} / {TOTAL_SLIDES}
          </span>

          {slideIndex < TOTAL_SLIDES - 1 ? (
            <button
              type="button"
              onClick={goNext}
              className="inline-flex h-9 items-center gap-1 rounded-xl bg-white px-3.5 text-xs font-semibold text-zinc-950 transition-colors hover:bg-zinc-200"
            >
              <span>Next</span>
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </button>
          ) : (
            <button
              type="button"
              onClick={onClose}
              className="inline-flex h-9 items-center gap-1 rounded-xl bg-white px-3.5 text-xs font-semibold text-zinc-950 transition-colors hover:bg-zinc-200"
            >
              <span>Done</span>
            </button>
          )}
        </div>
      </div>
    </dialog>
  )
}

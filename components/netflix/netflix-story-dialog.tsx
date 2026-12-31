"use client"

import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { ChevronLeft, ChevronRight, X } from "lucide-react"

import StoryVideoExportControls from "@/components/dashboard/story-video-export-controls"
import { trackEvent } from "@/lib/analytics"
import type { Locale } from "@/lib/i18n"
import {
  formatNetflixCurrency,
  formatNetflixHourLabel,
  getNetflixWeekdayName,
  type NetflixAnalysis,
} from "@/lib/netflix-analysis"
import type { NetflixGenreSummary } from "@/lib/netflix-genres"
import type { PlusUpgradeRequest } from "@/lib/recap-plus-i18n"

interface NetflixStoryDialogProps {
  open: boolean
  onClose: () => void
  onJumpToDnaCard: () => void
  analysis: NetflixAnalysis
  genres?: NetflixGenreSummary
  locale?: Locale
  isPlus: boolean
  isSample?: boolean
  roastVerdict?: string
  onRequestPlusUpgrade?: (request?: PlusUpgradeRequest) => void
}

const TOTAL_SLIDES = 6

export default function NetflixStoryDialog({
  open,
  onClose,
  onJumpToDnaCard,
  analysis,
  genres,
  locale = "en",
  isPlus,
  isSample = false,
  roastVerdict,
  onRequestPlusUpgrade,
}: NetflixStoryDialogProps) {
  const dialogRef = useRef<HTMLDialogElement | null>(null)
  const maxSlideRef = useRef(0)
  const trackedCloseRef = useRef(true)
  const [slideIndex, setSlideIndex] = useState(0)
  const [prevOpen, setPrevOpen] = useState(open)
  if (open !== prevOpen) {
    setPrevOpen(open)
    if (open) setSlideIndex(0)
  }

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
        platform: "netflix",
        locale,
        period: analysis.rangeLabel,
        max_slide: maxSlideReached,
        completed: maxSlideReached >= TOTAL_SLIDES,
      })
    }
    onClose()
  }, [analysis.rangeLabel, locale, onClose])

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return
    if (open) {
      maxSlideRef.current = 0
      trackedCloseRef.current = false
      if (!dialog.open) dialog.showModal()
      trackEvent("netflix_story_open", { locale, period: analysis.rangeLabel, mode: analysis.mode })
      trackEvent("story_recap_open", { platform: "netflix", locale, period: analysis.rangeLabel })
    } else if (dialog.open) {
      dialog.close()
    }
  }, [open, locale, analysis.rangeLabel, analysis.mode])

  const goNext = useCallback(() => {
    setSlideIndex((prev) => (prev < TOTAL_SLIDES - 1 ? prev + 1 : prev))
  }, [])

  const goPrev = useCallback(() => {
    setSlideIndex((prev) => (prev > 0 ? prev - 1 : prev))
  }, [])

  useEffect(() => {
    if (!open) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight" || e.key === " ") {
        e.preventDefault()
        goNext()
      } else if (e.key === "ArrowLeft") {
        e.preventDefault()
        goPrev()
      }
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [open, goNext, goPrev])

  const slides = useMemo(() => {
    const isDeep = analysis.hasExactDuration
    const topShow = analysis.topShows[0]
    const topBinge = analysis.bingeStats.topSessions[0]
    const topDnf = analysis.dnfRadar.items[0]
    const roi = analysis.subscriptionRoi

    return [
      {
        eyebrow: isDeep ? "01 / 06 · EXACT WATCH TIME" : "01 / 06 · VERIFIED TITLES",
        hero: isDeep
          ? `${analysis.totalHours.toLocaleString("en-US")} hr`
          : `${analysis.totalPlays.toLocaleString("en-US")} plays`,
        headline: isDeep
          ? `${analysis.totalPlays.toLocaleString("en-US")} plays across ${analysis.uniqueShows} shows & films`
          : `${analysis.uniqueShows.toLocaleString("en-US")} unique shows & films`,
        body: isDeep
          ? `Equivalent to ${analysis.totalDaysEquiv} straight days of Netflix — after stripping ${analysis.trailerTax.count} autoplay hooks & trailers (${analysis.trailerTax.minutes} min).`
          : `Spread across ${analysis.activeDays.toLocaleString("en-US")} active days (${analysis.seriesSharePct}% TV series, ${100 - analysis.seriesSharePct}% feature films). Zero fabricated watch hours.`,
        badge: `${analysis.earliestDate || analysis.rangeLabel} → ${analysis.latestDate || "Now"}`,
      },
      {
        eyebrow: "02 / 06 · #1 OBSESSION",
        hero: topShow?.title ?? "Your #1 Title",
        headline: topShow
          ? isDeep
            ? `${topShow.hours.toFixed(1)} hours (${topShow.sharePct}% of total)`
            : `${topShow.plays} episodes watched`
          : "Top Show",
        body: topShow
          ? topShow.isSeries
            ? `Spanned ${topShow.activeDays} watching days, peaking at ${topShow.maxEpisodesInOneDay} episodes in a single sitting.`
            : `Your signature feature film choice across ${analysis.rangeLabel.toLowerCase()}.`
          : "Grouped locally across seasons and episodes.",
        badge: topShow ? `${topShow.firstDate.slice(0, 7)} – ${topShow.lastDate.slice(0, 7)}` : "NO. 01",
      },
      {
        eyebrow: "03 / 06 · BINGE VELOCITY",
        hero: `${analysis.longestStreak.days} days`,
        headline: topBinge
          ? `Peak binge: ${topBinge.episodes} eps of ${topBinge.showTitle}`
          : `${analysis.bingeStats.sessionCount} multi-episode binge days`,
        body: analysis.busiestDay
          ? `Your heaviest day was ${analysis.busiestDay.date}: ${analysis.busiestDay.plays} plays${isDeep ? ` (${analysis.busiestDay.hours.toFixed(1)} hr)` : ""}, led by ${analysis.busiestDay.topShow}.`
          : "Your longest consecutive streak of active Netflix days.",
        badge: `${analysis.bingeStats.sessionCount} BINGE SESSIONS`,
      },
      {
        eyebrow: isDeep ? "04 / 06 · ABANDONED / DNF RADAR" : "04 / 06 · SERIES VS MOVIES",
        hero: isDeep ? `${analysis.dnfRadar.totalCount}` : `${analysis.seriesSharePct}%`,
        headline: isDeep
          ? "Titles started & bailed on early"
          : "Share of plays spent on TV series",
        body: isDeep
          ? topDnf
            ? `Sampled ${analysis.dnfRadar.totalMinutesSampled} min across abandoned titles — including quitting "${topDnf.title}" after just ${topDnf.minutesWatched} min.`
            : "Impressive commitment: almost zero early drops detected in your GDPR history."
          : `${analysis.seriesCount} unique TV series vs ${analysis.moviesCount} standalone feature films. Drop your GDPR ViewingActivity.csv to unlock DNF radar & exact hours.`,
        badge: isDeep ? "DNF TELEMETRY" : "SERIES VS FILM",
      },
      {
        eyebrow: isDeep ? "05 / 06 · SCREENS & COST / HOUR" : "05 / 06 · VIEWING RHYTHM",
        hero:
          isDeep && roi && roi.costPerHour > 0
            ? `${formatNetflixCurrency(roi.costPerHour, roi.currency)}/h`
            : getNetflixWeekdayName(analysis.peakWeekdayIndex),
        headline:
          isDeep && roi
            ? `${roi.mode === "exact_billing" ? "Exact" : "Estimated"} cost per watch hour`
            : `${analysis.weekendPct}% watched on weekends`,
        body: isDeep
          ? `Primary screen: ${analysis.devices[0]?.label ?? "Smart TV"} (${analysis.devices[0]?.sharePct ?? 0}%). Peak local clock: ${getNetflixWeekdayName(analysis.peakWeekdayIndex)} at ${formatNetflixHourLabel(analysis.peakHour)}.`
          : `Most active on ${getNetflixWeekdayName(analysis.peakWeekdayIndex)}s, averaging ${analysis.dailyAveragePlays} plays on days you tune in.`,
        badge: analysis.hasTimeOfDay
          ? `PEAK ${formatNetflixHourLabel(analysis.peakHour)}`
          : `${analysis.weekendPct}% WEEKEND`,
      },
      {
        eyebrow: "06 / 06 · YOUR NETFLIX ARCHETYPE",
        hero: analysis.archetype.title,
        headline: analysis.archetype.tagline,
        body: genres?.topGenre
          ? `Top genre: ${genres.topGenre.label} (${genres.topGenre.sharePct}% of matched watch ${isDeep ? "time" : "plays"}). ${analysis.archetype.traits.join(" · ")}`
          : analysis.archetype.traits.join(" · "),
        badge: analysis.activeProfile ? `PROFILE: ${analysis.activeProfile.toUpperCase()}` : "NETFLIX DNA",
      },
    ]
  }, [analysis, genres])

  const slide = slides[slideIndex]

  return (
    <dialog
      ref={dialogRef}
      onCancel={(e) => {
        e.preventDefault()
        handleClose()
      }}
      onClick={(e) => {
        if (e.target === dialogRef.current) handleClose()
      }}
      aria-label="Netflix Story Recap"
      className="m-auto h-[100dvh] max-h-[100dvh] w-full max-w-none bg-transparent p-0 text-white backdrop:bg-black/85 backdrop:backdrop-blur-md sm:h-auto sm:max-h-[92dvh] sm:max-w-[440px] sm:p-3"
    >
      <div className="relative flex h-full w-full flex-col justify-between overflow-hidden bg-gradient-to-b from-[#1e0b0e] via-[#11090b] to-[#09090b] p-5 shadow-2xl sm:min-h-[680px] sm:rounded-[30px] sm:border sm:border-[#E50914]/30 sm:p-6">
        {/* Progress segments */}
        <div>
          <div className="flex gap-1.5">
            {slides.map((_, idx) => (
              <button
                key={idx}
                type="button"
                aria-label={`Slide ${idx + 1}`}
                onClick={() => setSlideIndex(idx)}
                className="h-1 flex-1 overflow-hidden rounded-full bg-white/15"
              >
                <span
                  className="block h-full rounded-full bg-[#E50914] transition-all"
                  style={{ width: idx <= slideIndex ? "100%" : "0%" }}
                />
              </button>
            ))}
          </div>

          <div className="mt-4 flex items-center justify-between gap-2">
            <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-[#FCA5A5]">
              {slide.eyebrow}
            </span>
            <button
              type="button"
              onClick={handleClose}
              aria-label="Close story recap"
              className="flex h-9 w-9 items-center justify-center rounded-full border border-white/10 bg-white/[0.06] text-zinc-300 transition-colors hover:bg-white/15 hover:text-white"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Slide Body */}
        <div className="my-auto py-8">
          <span className="inline-flex rounded-full border border-[#E50914]/35 bg-[#E50914]/15 px-3 py-1 font-mono text-[11px] font-semibold text-[#FCA5A5]">
            {slide.badge}
          </span>
          <h2 className="mt-5 text-balance text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
            {slide.hero}
          </h2>
          <p className="mt-3 text-base font-semibold text-zinc-200">{slide.headline}</p>
          <p className="mt-3 text-sm leading-6 text-zinc-400">{slide.body}</p>
        </div>

        {/* Footer Nav & Export Controls */}
        <div className="space-y-3 border-t border-white/10 pt-4">
          {slideIndex === TOTAL_SLIDES - 1 && (
            <div className="space-y-2.5">
              <button
                type="button"
                onClick={() => {
                  trackEvent("story_recap_jump_dna", {
                    platform: "netflix",
                    locale,
                    period: analysis.rangeLabel,
                  })
                  handleClose()
                  onJumpToDnaCard()
                }}
                className="flex h-10 w-full items-center justify-center rounded-xl bg-[#E50914] text-xs font-semibold text-white hover:bg-[#cc0812]"
              >
                Open Netflix DNA Card Studio
              </button>
              <StoryVideoExportControls
                platform="netflix"
                locale={locale}
                isPlus={isPlus}
                isSample={isSample}
                compact
                netflixInput={{
                  analysis,
                  roastVerdict,
                }}
                onRequestPlusUpgrade={onRequestPlusUpgrade}
              />
            </div>
          )}

          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              disabled={slideIndex === 0}
              onClick={goPrev}
              className="inline-flex h-10 items-center gap-1 rounded-xl border border-white/12 bg-white/[0.04] px-3.5 text-xs font-medium text-zinc-200 hover:bg-white/[0.1] disabled:opacity-35"
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
              Prev
            </button>
            <span className="font-mono text-xs text-zinc-500">
              {slideIndex + 1} / {TOTAL_SLIDES}
            </span>
            <button
              type="button"
              disabled={slideIndex === TOTAL_SLIDES - 1}
              onClick={goNext}
              className="inline-flex h-10 items-center gap-1 rounded-xl border border-white/12 bg-white/[0.08] px-3.5 text-xs font-semibold text-white hover:bg-white/[0.15] disabled:opacity-35"
            >
              Next
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>
    </dialog>
  )
}

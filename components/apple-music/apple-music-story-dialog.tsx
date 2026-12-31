"use client"

import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { ChevronLeft, ChevronRight, X } from "lucide-react"

import AppleMusicArtwork from "@/components/apple-music/apple-music-artwork"
import StoryVideoExportControls from "@/components/dashboard/story-video-export-controls"
import { trackEvent } from "@/lib/analytics"
import {
  formatAppleMusicHourLabel,
  formatCurrencyAmount,
  getAppleMusicWeekdayName,
  type AppleMusicAnalysis,
} from "@/lib/apple-music-analysis"
import type { Locale } from "@/lib/i18n"
import type { PlusUpgradeRequest } from "@/lib/recap-plus-i18n"

interface AppleMusicStoryDialogProps {
  open: boolean
  onClose: () => void
  onJumpToDnaCard: () => void
  analysis: AppleMusicAnalysis
  artworkMap: Record<string, string>
  locale?: Locale
  isPlus: boolean
  isSample?: boolean
  roastVerdict?: string
  onRequestPlusUpgrade?: (request?: PlusUpgradeRequest) => void
}

const TOTAL_SLIDES = 6

export default function AppleMusicStoryDialog({
  open,
  onClose,
  onJumpToDnaCard,
  analysis,
  artworkMap,
  locale = "en",
  isPlus,
  isSample = false,
  roastVerdict,
  onRequestPlusUpgrade,
}: AppleMusicStoryDialogProps) {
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

  const emitCloseOnce = useCallback(() => {
    if (trackedCloseRef.current) return
    trackedCloseRef.current = true
    const maxSlideReached = maxSlideRef.current + 1
    trackEvent("story_recap_close", {
      platform: "apple-music",
      locale,
      period: analysis.rangeLabel,
      max_slide: maxSlideReached,
      completed: maxSlideReached >= TOTAL_SLIDES,
    })
  }, [analysis.rangeLabel, locale])

  const handleClose = useCallback(() => {
    emitCloseOnce()
    onClose()
  }, [emitCloseOnce, onClose])

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return
    if (open) {
      maxSlideRef.current = 0
      trackedCloseRef.current = false
      if (!dialog.open) dialog.showModal()
      trackEvent("apple_music_story_open", { locale, period: analysis.rangeLabel })
      trackEvent("story_recap_open", { platform: "apple-music", locale, period: analysis.rangeLabel })
    } else if (dialog.open) {
      dialog.close()
    }
  }, [open, locale, analysis.rangeLabel])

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
    const topArtist = analysis.topArtists[0]
    const topAlbum = analysis.topAlbums[0]
    const topTrack = analysis.topTracks[0]
    const topLyric = analysis.lyrics.topSongs[0]
    const roi = analysis.subscriptionRoi
    const fallbackArt =
      (topAlbum?.trackId ? artworkMap[topAlbum.trackId] : undefined) ??
      (topTrack?.trackId ? artworkMap[topTrack.trackId] : undefined)

    return [
      {
        eyebrow: "01 / 06 · EXACT LISTENING TIME",
        hero: `${analysis.totalHours.toLocaleString("en-US")} hr`,
        headline: `${analysis.qualifiedPlays.toLocaleString("en-US")} qualified plays`,
        body: `Equivalent to ${analysis.totalDaysEquiv} non-stop days across ${analysis.activeDays.toLocaleString("en-US")} active days and ${analysis.uniqueArtists.toLocaleString("en-US")} artists.`,
        badge: `${analysis.earliestDate || analysis.rangeLabel} → ${analysis.latestDate || "Now"}`,
        art: fallbackArt,
      },
      {
        eyebrow: "02 / 06 · #1 ARTIST",
        hero: topArtist?.name ?? "Your #1 Artist",
        headline: topArtist ? `${topArtist.hours.toFixed(1)} hours (${topArtist.sharePct}%)` : "Top Artist",
        body: topArtist
          ? `${topArtist.plays.toLocaleString("en-US")} qualified plays across ${topArtist.uniqueTracks} unique tracks — anchoring your Apple Music catalog.`
          : "Resolved locally from your Apple Media Services archive.",
        badge: topArtist ? `${topArtist.firstDate.slice(0, 7)} – ${topArtist.lastDate.slice(0, 7)}` : "ALL-TIME #1",
        art: (topArtist?.sampleTrackId ? artworkMap[topArtist.sampleTrackId] : undefined) ?? fallbackArt,
      },
      {
        eyebrow: "03 / 06 · TOP ALBUM & TRACK",
        hero: topAlbum?.albumName || topTrack?.songName || "Top Record",
        headline: topAlbum
          ? `${topAlbum.hours.toFixed(1)} hr · ${topAlbum.artistName}`
          : topTrack
            ? `${topTrack.plays} plays · ${topTrack.artistName}`
            : "",
        body: topTrack
          ? `Your #1 track "${topTrack.songName}" racked up ${topTrack.plays} plays with a ${topTrack.completionPct}% natural completion rate.`
          : "Full-album immersion measured to the millisecond.",
        badge: "HIGH-RES ALBUM ARCHIVE",
        art:
          (topAlbum?.trackId ? artworkMap[topAlbum.trackId] : undefined) ??
          (topTrack?.trackId ? artworkMap[topTrack.trackId] : undefined) ??
          fallbackArt,
      },
      {
        eyebrow: "04 / 06 · APPLE TELEMETRY",
        hero: `${analysis.endReasons.naturalEnd.pct}%`,
        headline: "Tracks played to the final second",
        body: `Forward skips were just ${analysis.endReasons.skippedForward.pct}%. Primary hardware: ${analysis.devices[0]?.label ?? "iPhone"} (${analysis.devices[0]?.sharePct ?? 0}%), with ${analysis.habits.siriPct}% started via Siri.`,
        badge: `PEAK: ${getAppleMusicWeekdayName(analysis.peakWeekdayIndex).slice(0, 3).toUpperCase()} ${formatAppleMusicHourLabel(analysis.peakHour)}`,
        art: (analysis.topTracks[1]?.trackId ? artworkMap[analysis.topTracks[1].trackId] : undefined) ?? fallbackArt,
      },
      roi
        ? {
            eyebrow: "05 / 06 · SUBSCRIPTION ROI",
            hero: `${formatCurrencyAmount(roi.avgCostPerHour, roi.currency)} / hr`,
            headline: `${formatCurrencyAmount(roi.totalSpend, roi.currency, 0)} across ${roi.paidMonths} months`,
            body:
              roi.artistPayouts[0]
                ? `If your subscription went directly to your artists by listening time, ${roi.artistPayouts[0].name} would receive ${formatCurrencyAmount(roi.artistPayouts[0].payout, roi.currency)}.`
                : `Average cost per qualified play: ${formatCurrencyAmount(roi.avgCostPerPlay, roi.currency, 3)}.`,
            badge: roi.bestYear
              ? `BEST VALUE: ${roi.bestYear.year} (${formatCurrencyAmount(roi.bestYear.costPerHour, roi.currency)}/h)`
              : "SUBSCRIPTION ARCHIVE",
            art: (analysis.topAlbums[1]?.trackId ? artworkMap[analysis.topAlbums[1].trackId] : undefined) ?? fallbackArt,
          }
        : {
            eyebrow: "05 / 06 · LYRICS & STREAK",
            hero: topLyric ? `${topLyric.count}× Lyrics` : `${analysis.longestStreak.days} Days`,
            headline: topLyric ? topLyric.songName : "Longest unbroken streak",
            body: topLyric
              ? `You opened Apple Music lyrics ${analysis.lyrics.totalEvents.toLocaleString("en-US")} times (${analysis.lyrics.totalHours} hr), led by "${topLyric.songName}" by ${topLyric.artistName}.`
              : `Your longest listening streak ran from ${analysis.longestStreak.start} to ${analysis.longestStreak.end}.`,
            badge: `BIGGEST DAY: ${analysis.biggestDay.hours.toFixed(1)} HR`,
            art: (topLyric?.trackId ? artworkMap[topLyric.trackId] : undefined) ?? fallbackArt,
          },
      {
        eyebrow: "06 / 06 · YOUR LISTENER DNA",
        hero: analysis.archetype.title,
        headline: roastVerdict || analysis.archetype.tagline,
        body: `Download your 4-template DNA share card or render a 9:16 animated Story video with real album covers below.`,
        badge: "PLAYBACKSTATS.COM/APPLE-MUSIC",
        art: (analysis.topAlbums[2]?.trackId ? artworkMap[analysis.topAlbums[2].trackId] : undefined) ?? fallbackArt,
      },
    ]
  }, [analysis, artworkMap, roastVerdict])

  const activeSlide = slides[slideIndex] ?? slides[0]

  return (
    <dialog
      ref={dialogRef}
      onClose={handleClose}
      aria-label="Apple Music Story Recap"
      className="m-0 h-[100dvh] max-h-[100dvh] w-screen max-w-none overflow-y-auto rounded-none border-0 bg-zinc-950 p-0 text-white backdrop:bg-black/85 backdrop:backdrop-blur-md sm:m-auto sm:h-auto sm:max-h-[92dvh] sm:w-full sm:max-w-4xl sm:rounded-3xl sm:border sm:border-white/15"
    >
      <div className="grid gap-5 px-4 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-[max(1rem,env(safe-area-inset-top))] sm:gap-6 sm:p-7 lg:grid-cols-[340px_1fr]">
        {/* Mobile top close header */}
        <div className="flex items-center justify-between lg:hidden">
          <span className="font-mono text-[11px] uppercase tracking-[0.16em] text-zinc-400">
            Apple Music Story · {slideIndex + 1}/{TOTAL_SLIDES}
          </span>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Close Story Recap"
            className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/12 bg-white/[0.06] text-zinc-200 active:scale-[0.96]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Left: Apple Music Blurred Artwork 9:16 Story Card */}
        <div className="relative mx-auto flex aspect-[9/15.2] w-full max-w-[340px] flex-col justify-between overflow-hidden rounded-[28px] border border-white/15 bg-[#12090e] p-5 shadow-2xl">
          <button
            type="button"
            aria-label="Previous slide"
            onClick={goPrev}
            className="absolute inset-y-12 left-0 z-10 w-[30%] cursor-pointer bg-transparent focus:outline-none sm:hidden"
          />
          <button
            type="button"
            aria-label="Next slide"
            onClick={goNext}
            className="absolute inset-y-12 right-0 z-10 w-[70%] cursor-pointer bg-transparent focus:outline-none sm:hidden"
          />
          {activeSlide.art ? (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -inset-16 bg-cover bg-center opacity-60 blur-3xl saturate-150"
              style={{ backgroundImage: `url("${activeSlide.art}")` }}
            />
          ) : null}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/55 via-black/45 to-black/85"
          />

          <div className="relative z-10 flex items-center gap-1.5">
            {slides.map((_, idx) => (
              <button
                key={idx}
                type="button"
                aria-label={`Slide ${idx + 1}`}
                onClick={() => setSlideIndex(idx)}
                className={`h-1 flex-1 rounded-full transition-colors ${
                  idx < slideIndex ? "bg-white/80" : idx === slideIndex ? "bg-[#FB5C74]" : "bg-white/25"
                }`}
              />
            ))}
          </div>

          <div className="relative z-10 space-y-4 py-4">
            <p className="font-mono text-[10px] font-semibold tracking-[0.16em] text-white/70">
              {activeSlide.eyebrow}
            </p>
            <AppleMusicArtwork
              src={activeSlide.art}
              alt={activeSlide.hero}
              size="lg"
              resolution={600}
              className="h-32 w-32 rounded-2xl shadow-2xl"
            />
            <h3 className="text-3xl font-black leading-[1.08] tracking-tight text-white">
              {activeSlide.hero}
            </h3>
            <p className="text-sm font-semibold text-[#FDA4AF]">{activeSlide.headline}</p>
            <p className="text-xs leading-relaxed text-zinc-200">{activeSlide.body}</p>
            <span className="inline-block rounded-full border border-[#FA233B]/45 bg-[#FA233B]/20 px-3 py-1 font-mono text-[10px] font-semibold text-[#FECDD3]">
              {activeSlide.badge}
            </span>
          </div>

          <div className="relative z-10 flex items-center justify-between">
            <button
              type="button"
              onClick={goPrev}
              disabled={slideIndex === 0}
              className="inline-flex items-center gap-1 rounded-lg border border-white/15 bg-black/40 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-white/15 disabled:opacity-40"
            >
              <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
              Prev
            </button>
            <span className="font-mono text-[11px] text-white/75">
              {slideIndex + 1} / {TOTAL_SLIDES}
            </span>
            <button
              type="button"
              onClick={goNext}
              disabled={slideIndex === TOTAL_SLIDES - 1}
              className="inline-flex items-center gap-1 rounded-lg border border-white/15 bg-black/40 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-white/15 disabled:opacity-40"
            >
              Next
              <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Right: 9:16 Animated Story Video Export & Controls */}
        <div className="flex flex-col justify-between gap-4">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 className="text-xl font-bold text-white">Apple Music Story Recap</h2>
              <p className="mt-1 text-xs text-zinc-400">
                Swipe through your 6 highlights or export an animated 9:16 Story video with real album covers.
              </p>
            </div>
            <button
              type="button"
              onClick={handleClose}
              aria-label="Close Story Recap"
              className="rounded-xl border border-white/10 bg-white/[0.04] p-2 text-zinc-400 hover:bg-white/10 hover:text-white"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <StoryVideoExportControls
            platform="apple-music"
            locale={locale}
            isPlus={isPlus}
            isSample={isSample}
            compact
            onRequestPlusUpgrade={onRequestPlusUpgrade}
            appleMusicInput={{
              analysis,
              artworkUrlsByTrackId: artworkMap,
              roastVerdict,
            }}
          />

          <div className="flex flex-wrap items-center justify-end gap-2 border-t border-white/10 pt-3">
            <button
              type="button"
              onClick={() => {
                trackEvent("story_recap_jump_dna", {
                  platform: "apple-music",
                  locale,
                  period: analysis.rangeLabel,
                })
                handleClose()
                onJumpToDnaCard()
              }}
              className="rounded-xl border border-[#FA233B]/40 bg-[#FA233B]/15 px-4 py-2 text-xs font-semibold text-[#FECDD3] hover:bg-[#FA233B]/25"
            >
              Open Share Card Studio →
            </button>
          </div>
        </div>
      </div>
    </dialog>
  )
}

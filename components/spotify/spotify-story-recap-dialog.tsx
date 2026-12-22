"use client"

import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react"
import { Check, Disc3, Download, Flame, Loader2, Lock, Pause, Play, Share2, X } from "lucide-react"

import StoryVideoExportControls from "@/components/dashboard/story-video-export-controls"
import SpotifyArtwork from "@/components/spotify/spotify-artwork"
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
import type { SpotifyAnalysis, SpotifyMonthlyChapter } from "@/lib/spotify-analysis"
import { collectDistinctSpotifyArtworkUris } from "@/lib/spotify-artwork"
import { SPOTIFY_SHARE_CARD_FILENAME, buildSpotifyShareCardModel } from "@/lib/spotify-share-card"

interface SpotifyStoryRecapDialogProps {
  open: boolean
  onClose: () => void
  onJumpToDnaCard: () => void
  analysis: SpotifyAnalysis
  dateRangeLabel: string
  locale?: Locale
  isPlus?: boolean
  isSample?: boolean
  roastVerdict?: string
  onRequestPlusUpgrade?: (source?: PlusFeatureSource, request?: PlusUpgradeRequest) => void
}

const MONTH_SHORT_FMT = new Intl.DateTimeFormat("en-US", { month: "short", year: "2-digit", timeZone: "UTC" })

function formatChapterMonth(monthKey: string): string {
  const [year, month] = monthKey.split("-").map(Number)
  return MONTH_SHORT_FMT.format(new Date(Date.UTC(year, month - 1, 1)))
}

function formatHours(hours: number): string {
  if (hours < 1) return `${Math.round(hours * 60)} min`
  return `${hours.toLocaleString("en-US", { maximumFractionDigits: 1 })} hr`
}

let cachedSupportsDisplayTransition: boolean | undefined

function canTransitionDisplay(): boolean {
  if (cachedSupportsDisplayTransition !== undefined) return cachedSupportsDisplayTransition
  if (
    typeof window === "undefined" ||
    !window.CSS?.supports?.("transition-behavior", "allow-discrete") ||
    !document.body
  ) {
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

export default function SpotifyStoryRecapDialog({
  open,
  onClose,
  onJumpToDnaCard,
  analysis,
  dateRangeLabel,
  locale = "en",
  isPlus = false,
  isSample = false,
  roastVerdict,
  onRequestPlusUpgrade,
}: SpotifyStoryRecapDialogProps) {
  const plusCopy = getRecapPlusCopy(locale)
  const roastCopy = plusCopy.roast
  const dialogRef = useRef<HTMLDialogElement | null>(null)
  const nextButtonRef = useRef<HTMLButtonElement | null>(null)
  const closingProgrammaticallyRef = useRef(false)
  const maxSlideRef = useRef(0)
  const [slideIndex, setSlideIndex] = useState(0)
  const [paused, setPaused] = useState(false)
  const [exportState, setExportState] = useState<"idle" | "rendering" | "downloaded" | "shared" | "error">("idle")
  const [lastPosterPreviewUrl, setLastPosterPreviewUrl] = useState<string | null>(null)
  const [topTrackCover, setTopTrackCover] = useState<{ uri: string; url: string | null } | null>(null)
  const canNativeShare = useSyncExternalStore(
    () => () => {},
    canNativeShareCardImage,
    () => false,
  )

  const periodLabel = analysis.range.label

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
      platform: "spotify",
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

    if (dialog.open) {
      closingProgrammaticallyRef.current = true
      dialog.close()
      dialog.returnValue = ""
      closingProgrammaticallyRef.current = false
    }
    maxSlideRef.current = 0
    setSlideIndex(0)
    setPaused(false)
    setExportState("idle")
    onClose()
  }, [locale, onClose, periodLabel])

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return

    if (open && !dialog.open) {
      maxSlideRef.current = 0
      dialog.showModal()
      nextButtonRef.current?.focus()
      trackEvent("story_recap_open", { platform: "spotify", locale, period: periodLabel })
    } else if (!open && dialog.open) {
      closingProgrammaticallyRef.current = true
      dialog.close()
      dialog.returnValue = ""
      closingProgrammaticallyRef.current = false
    }
  }, [locale, open, periodLabel])

  // Sync React state whenever the browser natively closes <dialog> (e.g. closedby="any" backdrop click or Esc).
  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return

    const handleNativeClose = () => {
      dialog.returnValue = ""
      if (closingProgrammaticallyRef.current) return
      const maxSlideReached = maxSlideRef.current + 1
      trackEvent("story_recap_close", {
        platform: "spotify",
        locale,
        period: periodLabel,
        max_slide: maxSlideReached,
        completed: maxSlideReached >= TOTAL_SLIDES,
      })
      maxSlideRef.current = 0
      setSlideIndex(0)
      setPaused(false)
      setExportState("idle")
      onClose()
    }

    const handleCancel = (event: Event) => {
      event.preventDefault()
      void closeAnimated()
    }
    dialog.addEventListener("close", handleNativeClose)
    dialog.addEventListener("cancel", handleCancel)

    let removeBackdropListeners: (() => void) | undefined
    if (!("closedBy" in HTMLDialogElement.prototype)) {
      const isOutside = (event: PointerEvent) => {
        const rect = dialog.getBoundingClientRect()
        return (
          event.clientX < rect.left ||
          event.clientX > rect.right ||
          event.clientY < rect.top ||
          event.clientY > rect.bottom
        )
      }
      let pressedOutside = false
      const onPointerDown = (event: PointerEvent) => {
        pressedOutside = isOutside(event)
      }
      const onPointerUp = (event: PointerEvent) => {
        if (pressedOutside && isOutside(event)) {
          void closeAnimated()
        }
        pressedOutside = false
      }
      dialog.addEventListener("pointerdown", onPointerDown)
      dialog.addEventListener("pointerup", onPointerUp)
      removeBackdropListeners = () => {
        dialog.removeEventListener("pointerdown", onPointerDown)
        dialog.removeEventListener("pointerup", onPointerUp)
      }
    }

    return () => {
      dialog.removeEventListener("close", handleNativeClose)
      dialog.removeEventListener("cancel", handleCancel)
      removeBackdropListeners?.()
    }
  }, [closeAnimated, locale, onClose, periodLabel])

  // Auto-advance timer (paused on final slide or when user pauses)
  useEffect(() => {
    if (!open || paused || slideIndex >= TOTAL_SLIDES - 1) return
    const timer = window.setTimeout(() => {
      setSlideIndex((current) => Math.min(TOTAL_SLIDES - 1, current + 1))
    }, 6500)
    return () => window.clearTimeout(timer)
  }, [open, paused, slideIndex])

  // Keyboard navigation while open (ignored when typing or another modal is stacked above)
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
    const source = analysis.monthlyChapters.slice(-12)
    if (source.length <= 4) return source
    const peak = source.reduce((best, item) => (item.hours > best.hours ? item : best), source[0])
    const picks = [
      source[0],
      source[Math.floor(source.length / 3)],
      source[Math.floor((source.length * 2) / 3)],
      source[source.length - 1],
    ]
    if (!picks.some((item) => item.month === peak.month)) {
      picks[1] = peak
    }
    const deduped = new Map<string, SpotifyMonthlyChapter>()
    for (const item of picks) deduped.set(item.month, item)
    return [...deduped.values()].sort((a, b) => a.month.localeCompare(b.month))
  }, [analysis.monthlyChapters])

  const peakChapterMonth = useMemo(() => {
    if (!standoutChapters.length) return ""
    return standoutChapters.reduce((best, item) => (item.hours > best.hours ? item : best), standoutChapters[0]).month
  }, [standoutChapters])

  const topArtist = analysis.topArtists[0]
  const topTrack = analysis.topTracks[0]
  const topAlbum = analysis.topAlbums[0]
  const coverMosaicUris = useMemo(
    () => collectDistinctSpotifyArtworkUris(analysis.topTracks, analysis.topAlbums, 5),
    [analysis.topAlbums, analysis.topTracks],
  )
  const topTrackCoverUrl =
    topTrack?.trackUri && topTrackCover?.uri === topTrack.trackUri ? topTrackCover.url : null
  const peakHourEntry = analysis.hourly.reduce(
    (best, cur) => (cur.minutes > best.minutes ? cur : best),
    analysis.hourly[0] ?? { hour: 21, minutes: 0, plays: 0 },
  )
  const peakHour = peakHourEntry.hour
  const peakHourLabel = `${String(peakHour).padStart(2, "0")}:00`
  const maxHourlyMinutes = Math.max(1, ...analysis.hourly.map((h) => h.minutes))
  const favoriteWeekday = analysis.weekdays.reduce(
    (best, cur) => (cur.minutes > best.minutes ? cur : best),
    analysis.weekdays[0] ?? { day: "Saturday", shortDay: "Sat", minutes: 0, plays: 0 },
  )
  const editionTitle = periodLabel === "All time" ? "ALL-TIME WRAPPED" : `${periodLabel.toUpperCase()} WRAPPED`

  const renderDefaultStoryPosterBlob = async () => {
    const shareCardModel = buildSpotifyShareCardModel({ analysis })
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
      downloadShareCardBlob(rendered.blob, SPOTIFY_SHARE_CARD_FILENAME)
      setExportState("downloaded")
      trackEvent("story_recap_download_png", { platform: "spotify", locale, period: periodLabel })
    } catch (error) {
      console.error("Spotify story quick PNG export failed:", error)
      setExportState("error")
    }
  }

  const handleQuickShare = async () => {
    if (exportState === "rendering") return
    setExportState("rendering")
    try {
      const rendered = await renderDefaultStoryPosterBlob()
      const shareCardModel = buildSpotifyShareCardModel({ analysis })
      const shareUrl = buildAttributedShareUrl(
        `https://playbackstats.com${locale === "en" ? "/spotify" : `/${locale}/spotify`}`,
        "card",
      )
      const shareText = `${buildShareMessage({
        platform: "spotify",
        archetypeTitle: shareCardModel.archetypeTitle,
        isSample,
      })} ${shareUrl}`
      const outcome = await shareShareCardBlob(
        rendered.blob,
        SPOTIFY_SHARE_CARD_FILENAME,
        `My Spotify ${periodLabel} Recap`,
        shareText,
      )
      if (outcome === "shared") {
        setExportState("shared")
        trackEvent("story_recap_share_png", { platform: "spotify", locale, period: periodLabel })
      } else {
        setExportState("idle")
      }
    } catch (error) {
      console.error("Spotify story quick PNG share failed:", error)
      setExportState("error")
    }
  }

  const handleFinishToDna = async () => {
    trackEvent("story_recap_jump_dna", { platform: "spotify", locale, period: periodLabel })
    await closeAnimated()
    onJumpToDnaCard()
  }

  return (
    <dialog
      ref={dialogRef}
      aria-label="Interactive Spotify Story Recap"
      {...({ closedby: "any" } as Record<string, string>)}
      className="story-recap-dialog"
    >
      <div
        translate="no"
        className="notranslate relative flex h-[100dvh] w-full flex-col overflow-hidden rounded-none border-0 bg-[#0a0d0b] text-white shadow-2xl shadow-black/80 sm:h-[min(86dvh,720px)] sm:rounded-[1.75rem] sm:border sm:border-white/15"
      >
        <div className="pointer-events-none absolute -top-24 left-1/2 h-72 w-72 -translate-x-1/2 rounded-full bg-[#1DB954]/20 blur-[100px]" />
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
                        ? "w-full bg-[#1DB954]"
                        : "w-0 bg-white"
                  }`}
                />
              </button>
            ))}
          </div>

          <div className="mt-3.5 flex items-center justify-between text-xs">
            <div className="flex items-center gap-2 font-mono text-[11px] tracking-[0.14em] text-zinc-400">
              <span className="h-2 w-2 rounded-full bg-[#1DB954]" />
              <span>
                {`${editionTitle} · ${String(slideIndex + 1).padStart(2, "0")} / 0${TOTAL_SLIDES}`}
              </span>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setPaused((current) => !current)}
                aria-label={paused ? "Resume auto-advance" : "Pause auto-advance"}
                className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-white/10 bg-white/[0.05] text-zinc-200 transition-colors hover:bg-white/10"
              >
                {paused ? (
                  <span key="story-play" className="inline-flex items-center" aria-hidden="true">
                    <Play className="h-3.5 w-3.5 fill-current" />
                  </span>
                ) : (
                  <span key="story-pause" className="inline-flex items-center" aria-hidden="true">
                    <Pause className="h-3.5 w-3.5" />
                  </span>
                )}
              </button>
              <button
                type="button"
                onClick={() => void closeAnimated()}
                aria-label="Close Story Recap"
                className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-white/10 bg-white/[0.05] text-zinc-200 transition-colors hover:bg-white/10"
              >
                <X className="h-4 w-4" aria-hidden="true" />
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
              <span className="inline-block rounded-md border border-[#1DB954]/35 bg-[#1DB954]/15 px-2.5 py-1 font-mono text-[11px] tracking-[0.18em] text-[#4ade80]">
                {dateRangeLabel.toUpperCase()}
              </span>
              <h1 className="font-mono text-5xl font-semibold leading-[1.02] tracking-[-0.04em] tabular-nums text-white sm:text-6xl">
                {`${analysis.summary.totalHours.toLocaleString("en-US", { maximumFractionDigits: 1 })} hr`}
              </h1>
              <p className="text-xl font-medium leading-snug text-zinc-200">
                listened across{" "}
                <span className="text-white">{analysis.summary.uniqueArtists.toLocaleString("en-US")}</span> artists and{" "}
                <span className="text-white">{analysis.summary.totalPlays.toLocaleString("en-US")}</span> qualified plays.
              </p>

              {coverMosaicUris.length > 0 && (
                <div className="flex items-center gap-2 pt-1">
                  {coverMosaicUris.map((uri) => (
                    <SpotifyArtwork
                      key={uri}
                      trackUri={uri}
                      alt="Top soundtrack album cover"
                      priority={open}
                      className="h-11 w-11 rounded-lg border border-white/15 shadow-lg shadow-black/50"
                      iconClassName="h-4 w-4"
                    />
                  ))}
                </div>
              )}

              <div className="grid grid-cols-2 gap-4 border-t border-white/10 pt-5 font-mono text-xs">
                <div>
                  <span className="text-zinc-500">ACTIVE DAYS</span>
                  <div className="mt-1 text-lg font-semibold tabular-nums text-white">
                    {analysis.summary.activeDays.toLocaleString("en-US")}
                  </div>
                </div>
                <div>
                  <span className="text-zinc-500">DAILY AVG</span>
                  <div className="mt-1 text-lg font-semibold tabular-nums text-white">
                    {`${analysis.summary.averageMinutesPerActiveDay.toLocaleString("en-US", { maximumFractionDigits: 0 })} min / day`}
                  </div>
                </div>
              </div>
            </div>
          )}

          {slideIndex === 1 && (
            <div key="slide-1" className="story-slide-enter space-y-5">
              <span className="font-mono text-xs uppercase tracking-[0.18em] text-zinc-400">
                The artist you returned to most
              </span>
              {topArtist ? (
                <>
                  <div className="flex items-center gap-4">
                    <div className="flex items-end gap-1.5">
                      <SpotifyArtwork
                        trackUri={topArtist.representativeTrackUri}
                        alt={`${topArtist.name} album cover`}
                        priority={open}
                        className="h-20 w-20 rounded-2xl border border-white/15 shadow-2xl shadow-black/60"
                        iconClassName="h-7 w-7"
                      />
                      {topArtist.albumTrackUris && topArtist.albumTrackUris.length > 1 && (
                        <div className="flex flex-col gap-1.5">
                          {topArtist.albumTrackUris.slice(1, 3).map((uri) => (
                            <SpotifyArtwork
                              key={uri}
                              trackUri={uri}
                              alt={`${topArtist.name} album artwork`}
                              priority={open}
                              className="h-9 w-9 rounded-lg border border-white/15 shadow-md shadow-black/50"
                              iconClassName="h-3.5 w-3.5"
                            />
                          ))}
                        </div>
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <h2 className="break-words text-3xl font-semibold leading-[1.06] tracking-[-0.04em] text-white sm:text-4xl">
                        {topArtist.name}
                      </h2>
                      <div className="mt-2.5 flex flex-wrap items-baseline gap-2.5 font-mono tabular-nums">
                        <span className="text-xl font-semibold text-[#4ade80]">
                          {formatHours(topArtist.hours)}
                        </span>
                        <span className="text-xs text-zinc-400">
                          {`${topArtist.share}% of your time`}
                        </span>
                      </div>
                    </div>
                  </div>

                  {analysis.topArtists.length > 1 && (
                    <div className="space-y-2.5 border-t border-white/10 pt-4 text-sm">
                      <div className="font-mono text-[11px] uppercase tracking-[0.14em] text-zinc-500">
                        Also in your rotation
                      </div>
                      {analysis.topArtists.slice(1, 4).map((artist, idx) => (
                        <div key={artist.name} className="flex items-center justify-between gap-3 text-zinc-300">
                          <div className="flex min-w-0 items-center gap-2.5">
                            <span className="w-5 shrink-0 font-mono text-xs text-zinc-500">
                              {`0${idx + 2}`}
                            </span>
                            <SpotifyArtwork
                              trackUri={artist.representativeTrackUri}
                              alt={`${artist.name} album cover`}
                              priority={open}
                              className="h-7 w-7 rounded-md border border-white/10"
                              iconClassName="h-3.5 w-3.5"
                            />
                            <span className="truncate font-medium text-zinc-200">{artist.name}</span>
                          </div>
                          <span className="shrink-0 font-mono text-xs tabular-nums text-zinc-400">
                            {formatHours(artist.hours)}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </>
              ) : (
                <p className="text-base text-zinc-400">Artist names were not included in this export.</p>
              )}
            </div>
          )}

          {slideIndex === 2 && (
            <div key="slide-2" className="story-slide-enter space-y-4">
              <span className="font-mono text-xs uppercase tracking-[0.18em] text-[#4ade80]">
                Most replayed track
              </span>
              {topTrack ? (
                <div className="relative overflow-hidden rounded-2xl border border-white/15 bg-[#101412]">
                  {topTrackCoverUrl && (
                    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={topTrackCoverUrl}
                        alt=""
                        referrerPolicy="no-referrer"
                        className="h-full w-full scale-125 object-cover opacity-30 blur-2xl"
                      />
                      <div className="absolute inset-0 bg-gradient-to-b from-black/35 via-[#101412]/80 to-[#101412]/95" />
                    </div>
                  )}
                  <div className="relative z-10 p-5">
                    <div className="flex items-center gap-4">
                      <SpotifyArtwork
                        trackUri={topTrack.trackUri}
                        alt={`${topTrack.album || topTrack.name} album cover`}
                        priority={open}
                        onCoverUrlResolved={(url) => {
                          const uri = topTrack.trackUri
                          if (uri) {
                            setTopTrackCover((prev) =>
                              prev?.uri === uri && prev?.url === url ? prev : { uri, url },
                            )
                          }
                        }}
                        className="h-24 w-24 rounded-xl border border-white/20 shadow-2xl shadow-black/70 sm:h-28 sm:w-28"
                        iconClassName="h-8 w-8"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5 font-mono text-xs text-[#4ade80]">
                          <Disc3 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                          <span className="truncate">{topTrack.artist}</span>
                        </div>
                        <h2 className="mt-2 line-clamp-2 text-xl font-semibold leading-snug tracking-[-0.02em] text-white sm:text-2xl">
                          {topTrack.name}
                        </h2>
                        {topTrack.album && (
                          <p className="mt-1 truncate text-xs text-zinc-300/80">{topTrack.album}</p>
                        )}
                      </div>
                    </div>
                    <div className="my-4 border-t border-dashed border-white/15" />
                    <div className="flex items-baseline justify-between gap-2 font-mono">
                      <span className="text-3xl font-semibold tabular-nums text-white">
                        {`${topTrack.plays.toLocaleString("en-US")}×`}
                      </span>
                      <span className="text-xs text-zinc-300">
                        {`${formatHours(topTrack.hours)} · 30s+ plays`}
                      </span>
                    </div>
                  </div>
                </div>
              ) : (
                <p className="text-base text-zinc-400">No track titles found in this period.</p>
              )}

              {topAlbum && (
                <div className="flex items-center gap-3 rounded-xl border border-white/[0.08] bg-white/[0.03] px-3.5 py-2.5 text-xs">
                  <SpotifyArtwork
                    trackUri={topAlbum.trackUri}
                    alt={`${topAlbum.name} album cover`}
                    priority={open}
                    className="h-10 w-10 rounded-lg border border-white/10"
                    iconClassName="h-4 w-4"
                  />
                  <div className="min-w-0 flex-1">
                    <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-zinc-500">
                      Top album
                    </span>
                    <p className="mt-0.5 truncate font-medium text-white">
                      {`${topAlbum.name} — ${topAlbum.artist} (${formatHours(topAlbum.hours)})`}
                    </p>
                  </div>
                </div>
              )}
            </div>
          )}

          {slideIndex === 3 && (
            <div key="slide-3" className="story-slide-enter space-y-6">
              <div>
                <span className="font-mono text-xs uppercase tracking-[0.18em] text-zinc-400">
                  Your soundtrack in chapters
                </span>
                <h2 className="mt-2 text-3xl font-semibold tracking-[-0.03em] text-white">
                  Different months, different eras.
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
                              isPeak ? "text-[#4ade80]" : "text-zinc-500"
                            }`}
                          >
                            <span>{`${formatChapterMonth(chapter.month)}${isPeak ? " · PEAK" : ""}`}</span>
                          </div>
                          <div className="mt-0.5 truncate text-base font-medium text-white">
                            {chapter.topArtist ?? `${chapter.activeDays} active days`}
                          </div>
                        </div>
                        <div className="shrink-0 text-right font-mono tabular-nums">
                          <div className="text-sm font-semibold text-zinc-100">
                            {formatHours(chapter.hours)}
                          </div>
                          <div className="text-[11px] text-zinc-500">
                            {`${chapter.plays.toLocaleString("en-US")} plays`}
                          </div>
                        </div>
                      </div>
                    )
                  })}
                </div>
              ) : (
                <p className="text-sm text-zinc-400">
                  {`Busiest single day: ${analysis.peakDay.date} (${formatHours(analysis.peakDay.hours)}).`}
                </p>
              )}
            </div>
          )}

          {slideIndex === 4 && (
            <div key="slide-4" className="story-slide-enter space-y-5">
              <div>
                <span className="font-mono text-xs uppercase tracking-[0.18em] text-zinc-400">
                  Your listening clock
                </span>
                <h2 className="mt-2 text-4xl font-semibold tracking-[-0.04em] text-white">
                  Peak at <span className="font-mono tabular-nums text-[#4ade80]">{peakHourLabel}</span>
                </h2>
                <p className="mt-2 text-sm leading-6 text-zinc-400">
                  {`${favoriteWeekday.day} led your week · longest streak reached ${analysis.summary.longestStreak} consecutive days.`}
                </p>
              </div>

              <div>
                <div className="flex h-24 items-end gap-1 rounded-2xl border border-white/10 bg-white/[0.02] p-4">
                  {analysis.hourly.map((slot) => {
                    const pct =
                      slot.minutes > 0 ? Math.max(12, Math.round((slot.minutes / maxHourlyMinutes) * 100)) : 6
                    return (
                      <span
                        key={slot.hour}
                        className={`flex-1 rounded-t-[2px] ${
                          slot.hour === peakHour ? "bg-[#1DB954]" : "bg-white/20"
                        }`}
                        style={{ height: `${pct}%` }}
                      />
                    )
                  })}
                </div>
                <div className="mt-2 flex justify-between font-mono text-[11px] text-zinc-500">
                  <span>00:00</span>
                  <span>06:00</span>
                  <span>12:00</span>
                  <span>18:00</span>
                  <span>23:00</span>
                </div>
              </div>

              {analysis.behavior.hasExtendedData && (
                <div className="grid grid-cols-3 gap-2.5 border-t border-white/10 pt-4 font-mono text-xs">
                  <div className="rounded-xl border border-white/[0.07] bg-white/[0.02] p-3">
                    <span className="text-[10px] text-zinc-500">NATURAL END</span>
                    <div className="mt-1 text-base font-semibold text-[#4ade80]">
                      {analysis.behavior.trackDoneRate !== undefined ? `${analysis.behavior.trackDoneRate.toFixed(0)}%` : "—"}
                    </div>
                  </div>
                  <div className="rounded-xl border border-white/[0.07] bg-white/[0.02] p-3">
                    <span className="text-[10px] text-zinc-500">SKIP RATE</span>
                    <div className="mt-1 text-base font-semibold text-white">
                      {analysis.behavior.skipRate !== undefined ? `${analysis.behavior.skipRate.toFixed(0)}%` : "—"}
                    </div>
                  </div>
                  <div className="rounded-xl border border-white/[0.07] bg-white/[0.02] p-3">
                    <span className="text-[10px] text-zinc-500">SHUFFLE</span>
                    <div className="mt-1 text-base font-semibold text-white">
                      {analysis.behavior.shuffleRate !== undefined ? `${analysis.behavior.shuffleRate.toFixed(0)}%` : "—"}
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {slideIndex === 5 && (
            <div key="slide-5" className="story-slide-enter space-y-5">
              <div>
                <span className="inline-flex items-center gap-1.5 font-mono text-xs uppercase tracking-[0.18em] text-[#4ade80]">
                  <Flame className="h-3.5 w-3.5" aria-hidden="true" />
                  {roastCopy.eyebrow}
                </span>
                <h2 className="mt-2 text-2xl font-semibold tracking-[-0.03em] text-white sm:text-3xl">
                  {roastCopy.titleSpotify}
                </h2>
              </div>

              <div className="space-y-3.5 rounded-2xl border border-[#1DB954]/25 bg-gradient-to-br from-[#1DB954]/15 via-[#111512] to-amber-500/10 p-4">
                <p className="text-sm font-medium leading-6 text-white">
                  {topArtist
                    ? `“${formatHours(topArtist.hours)} on ${topArtist.name} (${topArtist.share}%) and peaking around ${peakHourLabel} isn't casual background music —”`
                    : `“${formatHours(analysis.summary.totalHours)} peaking around ${peakHourLabel} isn't casual background music —”`}
                </p>
                <p className="rounded-xl border border-white/[0.08] bg-black/35 p-3 text-xs leading-5 text-zinc-200">
                  <span>Your listening diagnosis points straight to </span>
                  {isPlus ? (
                    <span className="text-zinc-200">
                      {roastVerdict || "comfort-album loyalty and emotional repeat queues."}
                    </span>
                  ) : (
                    <span aria-hidden="true" inert className="select-none text-zinc-400 blur-[4.5px]">
                      comfort-album loyalty, midnight repeat queues, and pretending shuffle is actually random.
                    </span>
                  )}
                </p>

                {roastVerdict && (
                  <p className="border-t border-white/10 pt-2.5 font-mono text-[11px] text-amber-200">
                    {`${roastCopy.receiptStamp}: ${roastVerdict}`}
                  </p>
                )}

                {!isPlus && (
                  <button
                    type="button"
                    onClick={() => {
                      setPaused(true)
                      trackEvent("recap_plus_gate_click", {
                        platform: "spotify",
                        locale,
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
                <span className="font-mono text-xs uppercase tracking-[0.18em] text-[#4ade80]">
                  Your Spotify DNA
                </span>
                <h2 className="mt-1.5 text-2xl font-semibold tracking-[-0.03em] text-white sm:text-3xl">
                  Save your recap
                </h2>
              </div>

              <div className="space-y-2 rounded-2xl border border-white/15 bg-gradient-to-br from-[#1DB954]/15 via-[#111512] to-[#09090b] p-3.5 font-mono text-xs">
                <div className="flex justify-between gap-3 text-zinc-400">
                  <span>EDITION</span>
                  <span className="text-white">{periodLabel}</span>
                </div>
                <div className="flex justify-between gap-3 text-zinc-400">
                  <span>LISTENING TIME</span>
                  <span className="tabular-nums text-white">{formatHours(analysis.summary.totalHours)}</span>
                </div>
                {topArtist && (
                  <div className="flex justify-between gap-3 text-zinc-400">
                    <span>#1 ARTIST</span>
                    <span className="truncate text-[#4ade80]">{topArtist.name}</span>
                  </div>
                )}
                <div className="flex justify-between gap-3 text-zinc-400">
                  <span>STREAK · PEAK</span>
                  <span className="tabular-nums text-white">
                    {`${analysis.summary.longestStreak}d · ${peakHourLabel}`}
                  </span>
                </div>
              </div>

              <div className="space-y-2.5">
                <StoryVideoExportControls
                  platform="spotify"
                  locale={locale}
                  compact
                  isPlus={isPlus}
                  isSample={isSample}
                  onBeforeExport={() => setPaused(true)}
                  onRequestPlusUpgrade={(req) => {
                    setPaused(true)
                    onRequestPlusUpgrade?.("story_video", req)
                  }}
                  spotifyInput={{
                    analysis,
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
                      <span key="dl-spin" className="inline-flex items-center" aria-hidden="true">
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      </span>
                    ) : exportState === "downloaded" ? (
                      <span key="dl-ok" className="inline-flex items-center" aria-hidden="true">
                        <Check className="h-3.5 w-3.5 text-emerald-300" />
                      </span>
                    ) : (
                      <span key="dl-icon" className="inline-flex items-center" aria-hidden="true">
                        <Download className="h-3.5 w-3.5 text-zinc-400" />
                      </span>
                    )}
                    <span key="dl-label" className="truncate">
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
                        platform: "spotify",
                        locale,
                        action: "unlock",
                      })
                      trackEvent("recap_plus_gate_click", {
                        platform: "spotify",
                        locale,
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
        <div className="relative z-20 flex items-center justify-between border-t border-white/[0.06] bg-black/35 px-5 pb-[max(1rem,env(safe-area-inset-bottom))] pt-3 backdrop-blur sm:hidden">
          <span className="font-mono text-[11px] text-zinc-400">
            {slideIndex === TOTAL_SLIDES - 1 ? "Recap complete" : "Tap sides · Hold to pause"}
          </span>
          <div className="flex items-center gap-2">
            {slideIndex > 0 && (
              <button
                type="button"
                onClick={() => setSlideIndex((current) => Math.max(0, current - 1))}
                className="inline-flex h-10 items-center rounded-full border border-white/12 bg-white/[0.06] px-3.5 text-xs font-medium text-zinc-200 active:scale-[0.97]"
              >
                Back
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                if (slideIndex < TOTAL_SLIDES - 1) {
                  setSlideIndex((current) => current + 1)
                } else {
                  void closeAnimated()
                }
              }}
              className="inline-flex h-10 items-center rounded-full bg-white px-4 text-xs font-semibold text-zinc-950 active:scale-[0.97]"
            >
              {slideIndex === TOTAL_SLIDES - 1 ? "Done" : "Next"}
            </button>
          </div>
        </div>

        {/* Desktop Bottom Prev / Next Bar (sm+) */}
        <div className="relative z-20 hidden items-center justify-between border-t border-white/[0.08] bg-black/30 px-5 py-3.5 backdrop-blur sm:flex">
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
            ref={nextButtonRef}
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

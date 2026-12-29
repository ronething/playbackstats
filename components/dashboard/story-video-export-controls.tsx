"use client"

import { useEffect, useMemo, useRef, useState } from "react"
import { Check, Film, ImageIcon, Loader2, Lock, Pause, Play, Sparkles, VolumeX } from "lucide-react"

import { trackEvent } from "@/lib/analytics"
import type { Locale } from "@/lib/i18n"
import { getRecapPlusCopy, type PlusUpgradeRequest } from "@/lib/recap-plus-i18n"
import {
  createStoryPreviewDeck,
  exportAppleMusicStoryVideo,
  exportNetflixStoryVideo,
  exportSpotifyStoryVideo,
  exportStoryRecapVideo,
  loadStoryPreviewThumbnails,
  renderStoryPreviewFrame,
  STORY_PREVIEW_SLIDE_COUNT,
  STORY_PREVIEW_SLIDE_MS,
  STORY_VIDEO_TEMPLATES,
  type AppleMusicStoryVideoInput,
  type NetflixStoryVideoInput,
  type SpotifyStoryVideoInput,
  type StoryVideoInput,
  type StoryVideoTemplate,
} from "@/lib/story-video-export"

interface StoryVideoExportControlsProps {
  platform: "youtube" | "spotify" | "apple-music" | "netflix"
  locale?: Locale
  isPlus: boolean
  isSample?: boolean
  onRequestPlusUpgrade?: (request?: PlusUpgradeRequest) => void
  onBeforeExport?: () => void
  youtubeInput?: Omit<StoryVideoInput, "template" | "includeThumbnails" | "hideWatermark">
  spotifyInput?: Omit<SpotifyStoryVideoInput, "template" | "includeThumbnails" | "hideWatermark">
  appleMusicInput?: Omit<AppleMusicStoryVideoInput, "template" | "includeThumbnails" | "hideWatermark">
  netflixInput?: Omit<NetflixStoryVideoInput, "template" | "includeThumbnails" | "hideWatermark">
  compact?: boolean
}

export default function StoryVideoExportControls({
  platform,
  locale = "en",
  isPlus,
  isSample = false,
  onRequestPlusUpgrade,
  onBeforeExport,
  youtubeInput,
  spotifyInput,
  appleMusicInput,
  netflixInput,
  compact = false,
}: StoryVideoExportControlsProps) {
  const copy = getRecapPlusCopy(locale).video
  const containerRef = useRef<HTMLDivElement | null>(null)
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const [template, setTemplate] = useState<StoryVideoTemplate>("receipt")
  const [includeThumbnails, setIncludeThumbnails] = useState(true)
  const [hideWatermark, setHideWatermark] = useState(false)
  const [videoState, setVideoState] = useState<"idle" | "recording" | "done" | "error">("idle")
  const [videoProgress, setVideoProgress] = useState(0)
  const [stageText, setStageText] = useState("Rendering 9:16 Story Video…")
  const [savedFilename, setSavedFilename] = useState<string | null>(null)

  const [isPaused, setIsPaused] = useState(false)
  const [isNearViewport, setIsNearViewport] = useState(compact)
  const [isContentSkipped, setIsContentSkipped] = useState(false)
  const [activeSlide, setActiveSlide] = useState(0)
  const [thumbs, setThumbs] = useState<Map<string, HTMLImageElement>>(() => new Map())

  const activeTemplateMeta =
    STORY_VIDEO_TEMPLATES.find((item) => item.id === template) ?? STORY_VIDEO_TEMPLATES[0]

  const previewWidth = compact ? 234 : 360
  const previewHeight = compact ? 416 : 640

  const previewDeck = useMemo(
    () =>
      createStoryPreviewDeck({
        platform,
        youtubeInput: youtubeInput
          ? {
              ...youtubeInput,
              template,
              includeThumbnails,
              hideWatermark: isPlus && hideWatermark,
            }
          : undefined,
        spotifyInput: spotifyInput
          ? {
              ...spotifyInput,
              template,
              includeThumbnails,
              hideWatermark: isPlus && hideWatermark,
            }
          : undefined,
        appleMusicInput: appleMusicInput
          ? {
              ...appleMusicInput,
              template,
              includeThumbnails,
              hideWatermark: isPlus && hideWatermark,
            }
          : undefined,
        netflixInput: netflixInput
          ? {
              ...netflixInput,
              template,
              includeThumbnails,
              hideWatermark: isPlus && hideWatermark,
            }
          : undefined,
      }),
    [appleMusicInput, hideWatermark, includeThumbnails, isPlus, netflixInput, platform, spotifyInput, template, youtubeInput],
  )

  // Respect prefers-reduced-motion on initial mount
  useEffect(() => {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") return
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)")
    if (mq.matches) {
      setIsPaused(true)
    }
    const onChange = (event: MediaQueryListEvent) => {
      if (event.matches) setIsPaused(true)
    }
    mq.addEventListener("change", onChange)
    return () => mq.removeEventListener("change", onChange)
  }, [])

  // Pause background canvas loop when off-screen or skipped by content-visibility: auto
  useEffect(() => {
    const node = containerRef.current
    if (!node || typeof window === "undefined") return

    const onContentVisibility = (event: Event) => {
      const target = event.target
      if (target instanceof Element && (target === node || target.contains(node))) {
        const skipped = Boolean((event as Event & { skipped?: boolean }).skipped)
        setIsContentSkipped(skipped)
      }
    }
    document.addEventListener("contentvisibilityautostatechange", onContentVisibility, { capture: true })

    let observer: IntersectionObserver | undefined
    if (typeof IntersectionObserver !== "undefined") {
      observer = new IntersectionObserver(
        (entries) => {
          setIsNearViewport(entries.some((entry) => entry.isIntersecting))
        },
        { rootMargin: "200px 0px" },
      )
      observer.observe(node)
    }

    return () => {
      document.removeEventListener("contentvisibilityautostatechange", onContentVisibility, { capture: true })
      observer?.disconnect()
    }
  }, [])

  // Preload public YouTube thumbnails only once the preview enters pre-render range
  useEffect(() => {
    if (!previewDeck || !isNearViewport || isContentSkipped) return
    if (previewDeck.collageVideoUrls.length === 0 && !previewDeck.topItemThumbnailUrl) {
      setThumbs(new Map())
      return
    }
    let cancelled = false
    void loadStoryPreviewThumbnails(previewDeck).then((loaded) => {
      if (!cancelled) setThumbs(loaded)
    })
    return () => {
      cancelled = true
    }
  }, [isContentSkipped, isNearViewport, previewDeck])

  const shouldAnimate =
    Boolean(previewDeck) && isNearViewport && !isContentSkipped && !isPaused && videoState !== "recording"

  // Render static settled frame when paused or reduced-motion, or run 30fps loop when active
  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas || !previewDeck) return
    const ctx = canvas.getContext("2d")
    if (!ctx) return

    if (!shouldAnimate) {
      renderStoryPreviewFrame(ctx, previewWidth, previewHeight, template, previewDeck, thumbs, activeSlide, 1)
      return
    }

    let rafId = 0
    const totalCycleMs = STORY_PREVIEW_SLIDE_COUNT * STORY_PREVIEW_SLIDE_MS
    const offsetMs = activeSlide * STORY_PREVIEW_SLIDE_MS
    const startedAt = performance.now()
    let lastReportedSlide = activeSlide

    const tick = (now: number) => {
      const elapsed = (now - startedAt + offsetMs) % totalCycleMs
      const slideFloat = elapsed / STORY_PREVIEW_SLIDE_MS
      const slideIdx = Math.min(STORY_PREVIEW_SLIDE_COUNT - 1, Math.floor(slideFloat))
      const slideProg = slideFloat - slideIdx

      renderStoryPreviewFrame(ctx, previewWidth, previewHeight, template, previewDeck, thumbs, slideIdx, slideProg)
      if (slideIdx !== lastReportedSlide) {
        lastReportedSlide = slideIdx
        setActiveSlide(slideIdx)
      }
      rafId = window.requestAnimationFrame(tick)
    }

    rafId = window.requestAnimationFrame(tick)
    return () => window.cancelAnimationFrame(rafId)
    // activeSlide intentionally omitted from deps while running so loop does not reset every 2s
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [previewDeck, previewHeight, previewWidth, shouldAnimate, template, thumbs])

  // Update static frame immediately when user clicks a slide dot while paused
  useEffect(() => {
    if (shouldAnimate) return
    const canvas = canvasRef.current
    if (!canvas || !previewDeck) return
    const ctx = canvas.getContext("2d")
    if (!ctx) return
    renderStoryPreviewFrame(ctx, previewWidth, previewHeight, template, previewDeck, thumbs, activeSlide, 1)
  }, [activeSlide, previewDeck, previewHeight, previewWidth, shouldAnimate, template, thumbs])

  const handleSelectTemplate = (nextTemplate: StoryVideoTemplate) => {
    setTemplate(nextTemplate)
    setVideoState("idle")
    trackEvent("share_card_customize", {
      platform,
      control: "video_template",
      value: nextTemplate,
    })
  }

  const handleExport = async () => {
    if (videoState === "recording") return
    const surface = compact ? "story_dialog" : "dashboard_studio"
    if (!isPlus) {
      trackEvent("recap_plus_gate_click", {
        platform,
        feature: "story_video",
        template,
        surface,
        is_sample: Boolean(isSample),
      })
      const contextHighlight = getRecapPlusCopy(locale).modal.highlightTemplates.video.replace(
        "{template}",
        activeTemplateMeta.label,
      )
      let previewCardUrl: string | null = null
      try {
        const canvas = canvasRef.current
        if (canvas && canvas.width > 0 && canvas.height > 0) {
          previewCardUrl = canvas.toDataURL("image/png")
        }
      } catch {
        previewCardUrl = null
      }
      onRequestPlusUpgrade?.({ previewCardUrl, contextHighlight })
      return
    }

    onBeforeExport?.()
    setVideoState("recording")
    setVideoProgress(0)
    setSavedFilename(null)
    setStageText(includeThumbnails ? "Loading thumbnails…" : "Preparing canvas…")
    trackEvent("story_recap_video_export", {
      platform,
      template,
      surface,
      include_thumbnails: includeThumbnails,
      hide_watermark: hideWatermark,
    })

    try {
      const result =
        platform === "youtube" && youtubeInput
          ? await exportStoryRecapVideo(
              {
                ...youtubeInput,
                template,
                includeThumbnails,
                hideWatermark,
              },
              (pct, stage) => {
                setVideoProgress(pct)
                if (stage) setStageText(stage)
              },
            )
          : platform === "spotify" && spotifyInput
            ? await exportSpotifyStoryVideo(
                {
                  ...spotifyInput,
                  template,
                  includeThumbnails,
                  hideWatermark,
                },
                (pct, stage) => {
                  setVideoProgress(pct)
                  if (stage) setStageText(stage)
                },
              )
            : platform === "apple-music" && appleMusicInput
              ? await exportAppleMusicStoryVideo(
                  {
                    ...appleMusicInput,
                    template,
                    includeThumbnails,
                    hideWatermark,
                  },
                  (pct, stage) => {
                    setVideoProgress(pct)
                    if (stage) setStageText(stage)
                  },
                )
              : platform === "netflix" && netflixInput
                ? await exportNetflixStoryVideo(
                    {
                      ...netflixInput,
                      template,
                      includeThumbnails,
                      hideWatermark,
                    },
                    (pct, stage) => {
                      setVideoProgress(pct)
                      if (stage) setStageText(stage)
                    },
                  )
                : null

      if (!result) {
        trackEvent("story_recap_video_error", { platform, template, surface })
        setVideoState("error")
        return
      }
      setSavedFilename(result.filename)
      setVideoState("done")
      trackEvent("story_recap_video_complete", { platform, template, surface })
    } catch {
      trackEvent("story_recap_video_error", { platform, template, surface })
      setVideoState("error")
    }
  }

  // Order Receipt & Neon first so users immediately discover animated styles distinct from the base dark slides
  const orderedTemplates = useMemo(
    () => [
      STORY_VIDEO_TEMPLATES.find((t) => t.id === "receipt")!,
      STORY_VIDEO_TEMPLATES.find((t) => t.id === "neon")!,
      STORY_VIDEO_TEMPLATES.find((t) => t.id === "editorial")!,
    ],
    [],
  )

  if (compact) {
    return (
      <div
        ref={containerRef}
        translate="no"
        className="notranslate rounded-2xl border border-amber-400/30 bg-gradient-to-br from-amber-500/[0.12] via-[#121216] to-fuchsia-500/[0.08] p-3"
      >
        <div className="flex items-stretch gap-3">
          {/* Live 9:16 Animated Canvas Mini-Preview */}
          <div className="relative w-[88px] shrink-0 sm:w-[98px]">
            <div className="relative aspect-[9/16] w-full overflow-hidden rounded-xl border border-white/20 bg-zinc-950 shadow-lg shadow-black/50">
              <canvas
                ref={canvasRef}
                width={previewWidth}
                height={previewHeight}
                aria-label={`${activeTemplateMeta.label} 9:16 animated Story video preview`}
                className="block h-full w-full"
              />
              <button
                type="button"
                onClick={() => setIsPaused((prev) => !prev)}
                aria-label={isPaused ? copy.playPreviewLabel : copy.pausePreviewLabel}
                className="absolute right-1.5 top-1.5 inline-flex h-6 w-6 items-center justify-center rounded-full border border-white/20 bg-black/65 text-white backdrop-blur transition-colors hover:bg-black/85"
              >
                {isPaused ? (
                  <Play className="h-3 w-3 fill-current" aria-hidden="true" />
                ) : (
                  <Pause className="h-3 w-3 fill-current" aria-hidden="true" />
                )}
              </button>
              <div className="pointer-events-none absolute inset-x-1.5 bottom-1.5 flex gap-0.5">
                {Array.from({ length: STORY_PREVIEW_SLIDE_COUNT }, (_, idx) => (
                  <span
                    key={idx}
                    className={`h-0.5 flex-1 rounded-full ${
                      idx === activeSlide ? "bg-amber-300" : "bg-white/30"
                    }`}
                  />
                ))}
              </div>
            </div>
          </div>

          {/* Right Controls & Primary Action */}
          <div className="flex min-w-0 flex-1 flex-col justify-between gap-2">
            <div>
              <div className="flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-amber-300">
                <Sparkles className="h-3 w-3 shrink-0" aria-hidden="true" />
                <span className="truncate">{copy.livePreviewBadge}</span>
              </div>

              <div className="mt-1.5 grid grid-cols-3 gap-1">
                {orderedTemplates.map((item) => {
                  const selected = template === item.id
                  return (
                    <button
                      key={item.id}
                      type="button"
                      disabled={videoState === "recording"}
                      aria-pressed={selected}
                      onClick={() => handleSelectTemplate(item.id)}
                      className={`flex items-center justify-center gap-1 rounded-lg border px-1.5 py-1.5 text-[11px] font-semibold transition-colors ${
                        selected
                          ? "border-amber-300/60 bg-white/[0.14] text-white"
                          : "border-white/10 bg-black/35 text-zinc-400 hover:border-white/25 hover:text-zinc-200"
                      }`}
                    >
                      <span
                        aria-hidden="true"
                        className={`h-2 w-2 shrink-0 rounded-full bg-gradient-to-br ${item.swatch}`}
                      />
                      <span className="truncate">{item.shortLabel.split(" ")[0]}</span>
                    </button>
                  )
                })}
              </div>
            </div>

            <button
              type="button"
              disabled={videoState === "recording"}
              onClick={() => void handleExport()}
              className={`inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-xl px-3 text-xs font-semibold transition-all active:scale-[0.98] disabled:opacity-60 ${
                isPlus
                  ? "border border-emerald-400/40 bg-emerald-400 text-zinc-950 hover:bg-emerald-300"
                  : "bg-amber-300 text-zinc-950 hover:bg-amber-200"
              }`}
            >
              {videoState === "recording" ? (
                <span key="vid-rec" className="inline-flex min-w-0 items-center gap-1.5">
                  <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin" aria-hidden="true" />
                  <span className="truncate">{`${stageText} ${videoProgress}%`}</span>
                </span>
              ) : videoState === "done" ? (
                <span key="vid-done" className="inline-flex min-w-0 items-center gap-1.5">
                  <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span className="truncate">{`${copy.savedPrefix} ${activeTemplateMeta.shortLabel}`}</span>
                </span>
              ) : isPlus ? (
                <span key="vid-export" className="inline-flex min-w-0 items-center gap-1.5">
                  <Film className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span className="truncate">{`${copy.exportCtaPrefix} · ${activeTemplateMeta.shortLabel}`}</span>
                </span>
              ) : (
                <span key="vid-unlock" className="inline-flex min-w-0 items-center gap-1.5">
                  <Film className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span className="truncate">{`${copy.unlockCtaPrefix} ${activeTemplateMeta.shortLabel}`}</span>
                </span>
              )}
            </button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div
      ref={containerRef}
      translate="no"
      className="notranslate rounded-2xl border border-white/[0.08] bg-white/[0.025] p-5 sm:p-6"
    >
      <div className="flex flex-col gap-6 lg:grid lg:grid-cols-[224px_minmax(0,1fr)] lg:items-center lg:gap-8">
        {/* Left: Live 9:16 Looping Phone Canvas */}
        <div className="mx-auto flex w-52 flex-col items-center gap-2.5 lg:w-56">
          <div className="relative aspect-[9/16] w-full overflow-hidden rounded-2xl border border-white/15 bg-zinc-950 shadow-2xl shadow-black/60">
            <canvas
              ref={canvasRef}
              width={previewWidth}
              height={previewHeight}
              aria-label={`${activeTemplateMeta.label} 9:16 animated Story video preview`}
              className="block h-full w-full"
            />
            <span className="pointer-events-none absolute left-2.5 top-2.5 inline-flex items-center gap-1 rounded-full border border-amber-300/35 bg-zinc-950/80 px-2 py-0.5 font-mono text-[10px] font-semibold text-amber-200 backdrop-blur">
              <Sparkles className="h-2.5 w-2.5" aria-hidden="true" />
              {copy.livePreviewBadge}
            </span>
            <button
              type="button"
              onClick={() => setIsPaused((prev) => !prev)}
              aria-label={isPaused ? copy.playPreviewLabel : copy.pausePreviewLabel}
              className="absolute right-2.5 top-2.5 inline-flex h-7 w-7 items-center justify-center rounded-full border border-white/20 bg-zinc-950/80 text-white backdrop-blur transition-colors hover:bg-zinc-900"
            >
              {isPaused ? (
                <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
              ) : (
                <Pause className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
              )}
            </button>
          </div>

          {/* Interactive 6-slide scrub dots */}
          <div className="flex items-center gap-1.5" role="group" aria-label="Preview slides">
            {Array.from({ length: STORY_PREVIEW_SLIDE_COUNT }, (_, idx) => (
              <button
                key={idx}
                type="button"
                aria-label={`Preview slide ${idx + 1}`}
                onClick={() => {
                  setActiveSlide(idx)
                  setIsPaused(true)
                }}
                className={`h-1.5 rounded-full transition-all ${
                  idx === activeSlide ? "w-5 bg-amber-300" : "w-1.5 bg-white/25 hover:bg-white/50"
                }`}
              />
            ))}
          </div>
        </div>

        {/* Right: Heading, 3 Template Cards, Options, Primary CTA */}
        <div className="space-y-4">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <span
                className={`font-mono text-[11px] font-semibold uppercase tracking-[0.16em] ${
                  platform === "spotify" ? "text-[#4ade80]" : "text-red-400"
                }`}
              >
                {copy.eyebrow}
              </span>
              <h3 className="mt-1 text-lg font-semibold tracking-tight text-white sm:text-xl">{copy.title}</h3>
            </div>
            <span className="inline-flex shrink-0 items-center gap-1.5 self-start rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-1 font-mono text-[11px] text-zinc-300">
              <VolumeX className="h-3.5 w-3.5 text-amber-300" aria-hidden="true" />
              {copy.silentBadge}
            </span>
          </div>

          {/* 3 Template Selector Cards */}
          <div className="grid gap-2.5 sm:grid-cols-3">
            {orderedTemplates.map((item) => {
              const selected = template === item.id
              return (
                <button
                  key={item.id}
                  type="button"
                  disabled={videoState === "recording"}
                  aria-pressed={selected}
                  onClick={() => handleSelectTemplate(item.id)}
                  className={`flex flex-col items-start rounded-xl border px-3.5 py-3 text-left transition-colors ${
                    selected
                      ? "border-amber-300/50 bg-white/[0.11] text-white"
                      : "border-white/10 bg-black/25 text-zinc-400 hover:border-white/25 hover:text-zinc-200"
                  }`}
                >
                  <span className="flex w-full items-center gap-1.5">
                    <span
                      aria-hidden="true"
                      className={`h-2.5 w-2.5 shrink-0 rounded-full bg-gradient-to-br ${item.swatch}`}
                    />
                    <span className="truncate text-xs font-semibold">{item.label}</span>
                  </span>
                  <span className="mt-1 line-clamp-2 text-[11px] leading-4 text-zinc-400">{item.description}</span>
                </button>
              )
            })}
          </div>

          {/* Optional toggles */}
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-zinc-300">
            <label className="inline-flex cursor-pointer items-center gap-2 select-none">
              <input
                type="checkbox"
                checked={includeThumbnails}
                disabled={videoState === "recording"}
                onChange={(e) => {
                  setIncludeThumbnails(e.target.checked)
                  setVideoState("idle")
                }}
                className={`h-3.5 w-3.5 rounded ${platform === "spotify" ? "accent-[#1DB954]" : "accent-red-500"}`}
              />
              <ImageIcon className="h-3.5 w-3.5 text-zinc-400" aria-hidden="true" />
              <span>{platform === "spotify" ? copy.includeAlbumCovers : copy.includeThumbnails}</span>
            </label>
            <label className="inline-flex cursor-pointer items-center gap-2 select-none">
              <input
                type="checkbox"
                checked={hideWatermark}
                disabled={videoState === "recording"}
                onChange={(e) => {
                  setHideWatermark(e.target.checked)
                  setVideoState("idle")
                }}
                className="h-3.5 w-3.5 rounded accent-amber-300"
              />
              <span>{copy.hideWatermark}</span>
              {!isPlus && <Lock className="h-3 w-3 text-amber-300" aria-hidden="true" />}
            </label>
          </div>

          {/* Primary Export / Unlock CTA */}
          <button
            type="button"
            disabled={videoState === "recording"}
            onClick={() => void handleExport()}
            className={`inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl px-4 text-sm font-semibold transition-colors active:scale-[0.98] disabled:opacity-60 ${
              isPlus
                ? "border border-emerald-400/35 bg-emerald-400 text-zinc-950 hover:bg-emerald-300"
                : "bg-amber-300 text-zinc-950 hover:bg-amber-200"
            }`}
          >
            {videoState === "recording" ? (
              <span key="vid-rec" className="inline-flex items-center gap-2">
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                <span>{`${stageText} ${videoProgress}%`}</span>
              </span>
            ) : videoState === "done" ? (
              <span key="vid-done" className="inline-flex items-center gap-2">
                <Check className="h-4 w-4" aria-hidden="true" />
                <span>{`${copy.savedPrefix} ${activeTemplateMeta.shortLabel} 9:16`}</span>
              </span>
            ) : isPlus ? (
              <span key="vid-export" className="inline-flex items-center gap-2">
                <Film className="h-4 w-4" aria-hidden="true" />
                <span>{`${copy.exportCtaPrefix} · ${activeTemplateMeta.label}`}</span>
              </span>
            ) : (
              <span key="vid-unlock" className="inline-flex items-center gap-2">
                <Film className="h-4 w-4" aria-hidden="true" />
                <span>{`${copy.unlockCtaPrefix} ${activeTemplateMeta.shortLabel}`}</span>
              </span>
            )}
          </button>

          {/* Silent BGM positive explanation + status */}
          <p className="flex items-start gap-1.5 text-[11px] leading-4 text-zinc-400" aria-live="polite">
            <VolumeX className="mt-0.5 h-3.5 w-3.5 shrink-0 text-zinc-500" aria-hidden="true" />
            <span>
              {videoState === "error"
                ? copy.errorNote
                : videoState === "done" && savedFilename
                  ? `${copy.doneNotePrefix} ${savedFilename}`
                  : copy.silentExplain}
            </span>
          </p>
        </div>
      </div>
    </div>
  )
}

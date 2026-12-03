"use client"

import { useState } from "react"
import { Check, Film, ImageIcon, Loader2, Lock, VolumeX } from "lucide-react"

import { trackEvent } from "@/lib/analytics"
import { RECAP_PLUS_PRICE_LABEL } from "@/lib/recap-plus-config"
import {
  exportSpotifyStoryVideo,
  exportStoryRecapVideo,
  STORY_VIDEO_TEMPLATES,
  type SpotifyStoryVideoInput,
  type StoryVideoInput,
  type StoryVideoTemplate,
} from "@/lib/story-video-export"

interface StoryVideoExportControlsProps {
  platform: "youtube" | "spotify"
  isPlus: boolean
  onRequestPlusUpgrade?: () => void
  onBeforeExport?: () => void
  youtubeInput?: Omit<StoryVideoInput, "template" | "includeThumbnails" | "hideWatermark">
  spotifyInput?: Omit<SpotifyStoryVideoInput, "template" | "hideWatermark">
  compact?: boolean
}

export default function StoryVideoExportControls({
  platform,
  isPlus,
  onRequestPlusUpgrade,
  onBeforeExport,
  youtubeInput,
  spotifyInput,
  compact = false,
}: StoryVideoExportControlsProps) {
  const [template, setTemplate] = useState<StoryVideoTemplate>("editorial")
  const [includeThumbnails, setIncludeThumbnails] = useState(true)
  const [hideWatermark, setHideWatermark] = useState(false)
  const [videoState, setVideoState] = useState<"idle" | "recording" | "done" | "error">("idle")
  const [videoProgress, setVideoProgress] = useState(0)
  const [stageText, setStageText] = useState("Rendering 9:16 Story Video…")
  const [savedFilename, setSavedFilename] = useState<string | null>(null)

  const activeTemplateMeta =
    STORY_VIDEO_TEMPLATES.find((item) => item.id === template) ?? STORY_VIDEO_TEMPLATES[0]

  const handleExport = async () => {
    if (videoState === "recording") return
    if (!isPlus) {
      trackEvent("recap_plus_gate_click", {
        platform,
        feature: "story_video",
        template,
      })
      onRequestPlusUpgrade?.()
      return
    }

    onBeforeExport?.()
    setVideoState("recording")
    setVideoProgress(0)
    setSavedFilename(null)
    setStageText(platform === "youtube" && includeThumbnails ? "Loading thumbnails…" : "Preparing canvas…")
    trackEvent("story_recap_video_export", {
      platform,
      template,
      include_thumbnails: platform === "youtube" ? includeThumbnails : false,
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
                  hideWatermark,
                },
                (pct, stage) => {
                  setVideoProgress(pct)
                  if (stage) setStageText(stage)
                },
              )
            : null

      if (!result) {
        setVideoState("error")
        return
      }
      setSavedFilename(result.filename)
      setVideoState("done")
    } catch {
      setVideoState("error")
    }
  }

  return (
    <div
      className={
        compact
          ? "space-y-2.5 rounded-xl border border-white/10 bg-white/[0.03] p-3"
          : "space-y-4 rounded-2xl border border-white/[0.08] bg-white/[0.025] p-5 sm:p-6"
      }
    >
      {!compact && (
        <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <span
              className={`font-mono text-[11px] font-semibold uppercase tracking-[0.16em] ${
                platform === "spotify" ? "text-[#4ade80]" : "text-red-400"
              }`}
            >
              9:16 ANIMATED STORY VIDEO · 3 TEMPLATES
            </span>
            <h3 className="mt-1 text-lg font-semibold tracking-tight text-white">
              Export a vertical Story video for Reels, TikTok &amp; Shorts
            </h3>
          </div>
          <span className="inline-flex items-center gap-1.5 self-start rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-1 font-mono text-[11px] text-zinc-300 sm:self-auto">
            <VolumeX className="h-3.5 w-3.5 text-amber-300" aria-hidden="true" />
            Silent MP4 · Add trending audio
          </span>
        </div>
      )}

      {/* 3 Template Selector Pills */}
      <div className={`grid grid-cols-3 ${compact ? "gap-1.5" : "gap-2.5"}`}>
        {STORY_VIDEO_TEMPLATES.map((item) => {
          const selected = template === item.id
          return (
            <button
              key={item.id}
              type="button"
              disabled={videoState === "recording"}
              aria-pressed={selected}
              onClick={() => {
                setTemplate(item.id)
                setVideoState("idle")
              }}
              className={`flex flex-col items-start rounded-xl border text-left transition-colors ${
                compact ? "px-2.5 py-2" : "px-3.5 py-3"
              } ${
                selected
                  ? "border-white/40 bg-white/[0.11] text-white"
                  : "border-white/10 bg-black/25 text-zinc-400 hover:border-white/25 hover:text-zinc-200"
              }`}
            >
              <span className="flex w-full items-center gap-1.5">
                <span
                  aria-hidden="true"
                  className={`h-2.5 w-2.5 shrink-0 rounded-full bg-gradient-to-br ${item.swatch}`}
                />
                <span className={`truncate font-semibold ${compact ? "text-[11px]" : "text-xs"}`}>
                  {compact ? item.shortLabel : item.label}
                </span>
              </span>
              {!compact && (
                <span className="mt-1 line-clamp-2 text-[11px] leading-4 text-zinc-400">{item.description}</span>
              )}
            </button>
          )
        })}
      </div>

      {/* Optional toggles */}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-zinc-300">
        {platform === "youtube" && (
          <label className="inline-flex cursor-pointer items-center gap-2 select-none">
            <input
              type="checkbox"
              checked={includeThumbnails}
              disabled={videoState === "recording"}
              onChange={(e) => {
                setIncludeThumbnails(e.target.checked)
                setVideoState("idle")
              }}
              className="h-3.5 w-3.5 rounded accent-red-500"
            />
            <ImageIcon className="h-3.5 w-3.5 text-zinc-400" aria-hidden="true" />
            <span>Include video thumbnails</span>
          </label>
        )}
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
          <span>Hide watermark</span>
        </label>
      </div>

      {/* Primary Export / Unlock CTA */}
      <button
        type="button"
        disabled={videoState === "recording"}
        onClick={() => void handleExport()}
        className={`inline-flex w-full items-center justify-center gap-2 rounded-xl border font-semibold transition-colors active:scale-[0.98] disabled:opacity-60 ${
          compact ? "h-10 px-3 text-xs" : "h-11 px-4 text-sm"
        } ${
          isPlus
            ? "border-emerald-400/35 bg-emerald-500/15 text-emerald-100 hover:bg-emerald-500/25"
            : "border-amber-400/35 bg-amber-400/15 text-amber-100 hover:bg-amber-400/25"
        }`}
      >
        {videoState === "recording" ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            <span>
              {stageText} {videoProgress}%
            </span>
          </>
        ) : videoState === "done" ? (
          <>
            <Check className="h-4 w-4" aria-hidden="true" />
            <span>Saved {activeTemplateMeta.shortLabel} 9:16 Video</span>
          </>
        ) : isPlus ? (
          <>
            <Film className="h-4 w-4" aria-hidden="true" />
            <span>Export 9:16 Video · {activeTemplateMeta.label}</span>
          </>
        ) : (
          <>
            <Lock className="h-3.5 w-3.5 text-amber-300" aria-hidden="true" />
            <span>
              Unlock Plus ({RECAP_PLUS_PRICE_LABEL}) · Export {activeTemplateMeta.shortLabel} Video
            </span>
          </>
        )}
      </button>

      {/* Silent BGM positive explanation + status */}
      <p className="flex items-start gap-1.5 text-[11px] leading-4 text-zinc-400" aria-live="polite">
        <VolumeX className="mt-0.5 h-3.5 w-3.5 shrink-0 text-zinc-500" aria-hidden="true" />
        <span>
          {videoState === "error"
            ? "Could not record video in this browser — try Chrome/Edge or export a static PNG below."
            : videoState === "done" && savedFilename
              ? `Saved ${savedFilename} locally (silent 1080×1920) — add your favorite trending audio in Reels, TikTok, or Shorts.`
              : "Exported silent (no baked-in BGM) so you can pair it with trending audio on Reels, TikTok, or Shorts without copyright strikes."}
        </span>
      </p>
    </div>
  )
}

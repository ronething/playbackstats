"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import { ExternalLink, Loader2, Pause, Play, Volume2, X } from "lucide-react"

import AppleMusicArtwork from "@/components/apple-music/apple-music-artwork"
import { trackEvent } from "@/lib/analytics"
import { isTrustedApplePreviewUrl } from "@/lib/apple-music-artwork"
import { cn } from "@/lib/utils"

export interface AppleMusicPreviewTrack {
  key: string
  trackId?: string
  songName: string
  artistName: string
  artworkUrl?: string
  previewUrl: string
  appleMusicUrl?: string | null
}

function formatSeconds(sec: number): string {
  if (!Number.isFinite(sec) || sec < 0) return "0:00"
  const total = Math.floor(sec)
  const mins = Math.floor(total / 60)
  const rem = total % 60
  return `${mins}:${String(rem).padStart(2, "0")}`
}

export function useAppleMusicPreviewPlayer() {
  const audioRef = useRef<HTMLAudioElement | null>(null)
  const activeKeyRef = useRef<string | null>(null)

  const [activeTrack, setActiveTrack] = useState<AppleMusicPreviewTrack | null>(null)
  const [isPlaying, setIsPlaying] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [currentTime, setCurrentTime] = useState(0)
  const [duration, setDuration] = useState(30)
  const [error, setError] = useState<string | null>(null)

  const stop = useCallback(() => {
    const audio = audioRef.current
    if (audio) {
      audio.pause()
      audio.removeAttribute("src")
      audio.load()
    }
    activeKeyRef.current = null
    setActiveTrack(null)
    setIsPlaying(false)
    setIsLoading(false)
    setCurrentTime(0)
    setDuration(30)
    setError(null)
  }, [])

  useEffect(() => {
    return () => {
      const audio = audioRef.current
      if (audio) {
        audio.pause()
        audio.removeAttribute("src")
        audio.load()
      }
    }
  }, [])

  const ensureAudio = useCallback(() => {
    if (audioRef.current) return audioRef.current
    const audio = new window.Audio()
    audio.preload = "none"
    audio.addEventListener("loadedmetadata", () => {
      if (Number.isFinite(audio.duration) && audio.duration > 0) {
        setDuration(audio.duration)
      }
    })
    audio.addEventListener("timeupdate", () => {
      setCurrentTime(audio.currentTime)
    })
    audio.addEventListener("playing", () => {
      setIsPlaying(true)
      setIsLoading(false)
      setError(null)
    })
    audio.addEventListener("pause", () => {
      setIsPlaying(false)
      setIsLoading(false)
    })
    audio.addEventListener("waiting", () => {
      setIsLoading(true)
    })
    audio.addEventListener("ended", () => {
      setIsPlaying(false)
      setCurrentTime(0)
    })
    audio.addEventListener("error", () => {
      if (!activeKeyRef.current) return
      setIsPlaying(false)
      setIsLoading(false)
      setError("Preview unavailable in this browser or region.")
    })
    audioRef.current = audio
    return audio
  }, [])

  const toggleTrack = useCallback(
    (track: AppleMusicPreviewTrack) => {
      if (!isTrustedApplePreviewUrl(track.previewUrl)) return
      const audio = ensureAudio()

      // Clicking the active track toggles pause/resume
      if (activeKeyRef.current === track.key) {
        if (!audio.paused) {
          audio.pause()
        } else {
          setError(null)
          setIsLoading(true)
          void audio.play().catch(() => {
            setIsLoading(false)
            setIsPlaying(false)
            setError("Tap Play again to start audio.")
          })
        }
        return
      }

      // Switch to new track (strictly user-initiated)
      audio.pause()
      activeKeyRef.current = track.key
      setActiveTrack(track)
      setCurrentTime(0)
      setDuration(30)
      setError(null)
      setIsLoading(true)

      audio.src = track.previewUrl
      audio.currentTime = 0
      trackEvent("apple_music_preview_play", { has_track_id: Boolean(track.trackId) })

      void audio.play().catch(() => {
        if (activeKeyRef.current !== track.key) return
        setIsLoading(false)
        setIsPlaying(false)
        setError("Playback blocked or unavailable.")
      })
    },
    [ensureAudio],
  )

  const seek = useCallback((seconds: number) => {
    const audio = audioRef.current
    if (!audio || !activeKeyRef.current) return
    const clamped = Math.max(0, Math.min(seconds, audio.duration || 30))
    audio.currentTime = clamped
    setCurrentTime(clamped)
  }, [])

  const progressPct = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0

  return {
    activeTrack,
    isPlaying,
    isLoading,
    currentTime,
    duration,
    progressPct,
    error,
    toggleTrack,
    seek,
    stop,
  }
}

interface AppleMusicCoverPlayButtonProps {
  src?: string | null
  alt: string
  size?: "xs" | "sm" | "md"
  previewTrack?: AppleMusicPreviewTrack | null
  isActive: boolean
  isPlaying: boolean
  isLoading: boolean
  onToggle: (track: AppleMusicPreviewTrack) => void
}

export function AppleMusicCoverPlayButton({
  src,
  alt,
  size = "md",
  previewTrack,
  isActive,
  isPlaying,
  isLoading,
  onToggle,
}: AppleMusicCoverPlayButtonProps) {
  if (!previewTrack) {
    return <AppleMusicArtwork src={src} alt={alt} size={size} resolution={300} />
  }

  const circleClass = size === "xs" ? "h-6 w-6" : "h-7 w-7"
  const iconClass = size === "xs" ? "h-3 w-3" : "h-3.5 w-3.5"

  return (
    <button
      type="button"
      onClick={() => onToggle(previewTrack)}
      aria-pressed={isActive && isPlaying}
      aria-label={
        isActive && isPlaying
          ? `Pause 30s preview of ${previewTrack.songName}`
          : `Play 30s preview of ${previewTrack.songName}`
      }
      className={cn(
        "group/play relative shrink-0 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FB5C74]",
        isActive && "ring-2 ring-[#FA233B]",
      )}
    >
      <AppleMusicArtwork src={src} alt={alt} size={size} resolution={300} />
      <span
        aria-hidden="true"
        className={cn(
          "absolute inset-0 flex items-center justify-center rounded-[inherit] bg-black/50 transition-opacity",
          isActive
            ? "opacity-100"
            : "opacity-0 group-hover/play:opacity-100 group-focus-visible/play:opacity-100",
        )}
      >
        <span
          className={cn(
            "inline-flex items-center justify-center rounded-full bg-[#FA233B] text-white shadow-lg shadow-black/50 transition-transform group-hover/play:scale-105",
            circleClass,
          )}
        >
          {isActive && isLoading ? (
            <Loader2 className={cn("animate-spin", iconClass)} />
          ) : isActive && isPlaying ? (
            <Pause className={cn("fill-current", iconClass)} />
          ) : (
            <Play className={cn("ml-0.5 fill-current", iconClass)} />
          )}
        </span>
      </span>
    </button>
  )
}

interface AppleMusicAlbumPlayButtonProps {
  previewTrack: AppleMusicPreviewTrack | null
  isActive: boolean
  isPlaying: boolean
  isLoading: boolean
  onToggle: (track: AppleMusicPreviewTrack) => void
}

export function AppleMusicAlbumPlayButton({
  previewTrack,
  isActive,
  isPlaying,
  isLoading,
  onToggle,
}: AppleMusicAlbumPlayButtonProps) {
  if (!previewTrack) return null
  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation()
        onToggle(previewTrack)
      }}
      aria-pressed={isActive && isPlaying}
      aria-label={
        isActive && isPlaying
          ? `Pause 30s preview of ${previewTrack.songName}`
          : `Play 30s preview of ${previewTrack.songName}`
      }
      className={cn(
        "absolute bottom-2.5 right-2.5 z-10 inline-flex h-10 w-10 items-center justify-center rounded-full border shadow-xl shadow-black/60 backdrop-blur-md transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FB5C74] active:scale-95",
        isActive
          ? "border-white/30 bg-[#FA233B] text-white opacity-100"
          : "border-white/25 bg-black/65 text-white opacity-90 hover:scale-105 hover:border-white/35 hover:bg-[#FA233B] sm:opacity-80 sm:group-hover:opacity-100",
      )}
    >
      {isActive && isLoading ? (
        <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
      ) : isActive && isPlaying ? (
        <Pause className="h-4 w-4 fill-current" aria-hidden="true" />
      ) : (
        <Play className="ml-0.5 h-4 w-4 fill-current" aria-hidden="true" />
      )}
    </button>
  )
}

interface AppleMusicPreviewDockProps {
  activeTrack: AppleMusicPreviewTrack | null
  isPlaying: boolean
  isLoading: boolean
  currentTime: number
  duration: number
  progressPct: number
  error: string | null
  onToggle: (track: AppleMusicPreviewTrack) => void
  onSeek: (seconds: number) => void
  onClose: () => void
  hideOnMobile?: boolean
}

export function AppleMusicPreviewDock({
  activeTrack,
  isPlaying,
  isLoading,
  currentTime,
  duration,
  progressPct,
  error,
  onToggle,
  onSeek,
  onClose,
  hideOnMobile = false,
}: AppleMusicPreviewDockProps) {
  if (!activeTrack) return null

  return (
    <aside
      aria-label="Apple Music 30-second audio preview"
      className={cn(
        "fixed bottom-[calc(5.25rem+env(safe-area-inset-bottom))] left-1/2 z-40 w-[calc(100%-1.5rem)] max-w-2xl -translate-x-1/2 rounded-2xl border border-[#FA233B]/35 bg-zinc-950/95 px-3 py-2.5 shadow-2xl shadow-black/75 backdrop-blur-xl sm:px-4 sm:py-3 lg:bottom-4",
        hideOnMobile && "hidden lg:block",
      )}
    >
      <div className="flex items-center gap-3">
        <AppleMusicArtwork
          src={activeTrack.artworkUrl}
          alt={activeTrack.songName}
          size="xs"
          resolution={300}
        />

        <button
          type="button"
          onClick={() => onToggle(activeTrack)}
          aria-label={isPlaying ? "Pause preview" : "Resume preview"}
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#FA233B] text-white shadow-md shadow-[#FA233B]/30 transition-transform hover:brightness-110 active:scale-95"
        >
          {isLoading ? (
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          ) : isPlaying ? (
            <Pause className="h-4 w-4 fill-current" aria-hidden="true" />
          ) : (
            <Play className="ml-0.5 h-4 w-4 fill-current" aria-hidden="true" />
          )}
        </button>

        <div className="min-w-0 flex-1">
          <div className="flex items-baseline justify-between gap-2">
            <div className="min-w-0">
              <p className="truncate text-xs font-semibold text-white sm:text-sm">
                {activeTrack.songName}
              </p>
              <p className="truncate text-[11px] text-zinc-400">{activeTrack.artistName}</p>
            </div>
            <span className="shrink-0 font-mono text-[11px] tabular-nums text-zinc-400">
              {formatSeconds(currentTime)} / {formatSeconds(duration)}
            </span>
          </div>

          <div className="mt-2 flex items-center gap-2">
            <input
              type="range"
              min={0}
              max={duration || 30}
              step={0.1}
              value={Math.min(currentTime, duration || 30)}
              onChange={(e) => onSeek(Number(e.target.value))}
              aria-label="Seek preview position"
              className="ps-audio-range h-1.5 w-full cursor-pointer rounded-full bg-white/15"
              style={{
                background: `linear-gradient(to right, #FA233B ${progressPct}%, rgba(255,255,255,0.14) ${progressPct}%)`,
              }}
            />
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="Close audio preview"
          className="rounded-lg p-1.5 text-zinc-400 transition-colors hover:bg-white/10 hover:text-white"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      <div className="mt-2 flex items-center justify-between gap-2 border-t border-white/[0.07] pt-1.5 text-[10.5px] text-zinc-400 sm:pt-2 sm:text-[11px]">
        <span className="inline-flex min-w-0 items-center gap-1.5">
          <Volume2 className="h-3 w-3 shrink-0 text-[#FB5C74]" aria-hidden="true" />
          {error ? (
            <span className="truncate text-amber-300">{error}</span>
          ) : (
            <span className="truncate">30s preview · courtesy of iTunes / Apple Music</span>
          )}
        </span>
        {activeTrack.appleMusicUrl ? (
          <a
            href={activeTrack.appleMusicUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex shrink-0 items-center gap-1 font-medium text-[#FDA4AF] underline-offset-4 hover:text-white hover:underline"
          >
            <span>Open in Apple Music</span>
            <ExternalLink className="h-3 w-3" aria-hidden="true" />
          </a>
        ) : null}
      </div>
    </aside>
  )
}

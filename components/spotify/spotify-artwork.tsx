"use client"

import { useEffect, useRef, useState } from "react"
import { Disc3 } from "lucide-react"

import {
  extractSpotifyTrackId,
  getCachedSpotifyTrackArtwork,
  resolveSpotifyTrackArtwork,
} from "@/lib/spotify-artwork"

interface SpotifyArtworkProps {
  trackUri?: string
  alt: string
  className?: string
  iconClassName?: string
  priority?: boolean
  onCoverUrlResolved?: (url: string | null) => void
}

export default function SpotifyArtwork({
  trackUri,
  alt,
  className = "",
  iconClassName = "h-4 w-4",
  priority = false,
  onCoverUrlResolved,
}: SpotifyArtworkProps) {
  const containerRef = useRef<HTMLDivElement | null>(null)
  const onCoverResolvedRef = useRef(onCoverUrlResolved)
  const trackId = extractSpotifyTrackId(trackUri)
  const cachedSrc = trackId ? getCachedSpotifyTrackArtwork(trackUri) : null

  const [inView, setInView] = useState(priority)
  const [resolved, setResolved] = useState<{ forId: string; url: string | null } | null>(null)
  const [failedSrc, setFailedSrc] = useState<string | null>(null)

  useEffect(() => {
    onCoverResolvedRef.current = onCoverUrlResolved
  }, [onCoverUrlResolved])

  useEffect(() => {
    if (priority || inView || !trackId) return
    const node = containerRef.current
    if (!node || typeof IntersectionObserver === "undefined") {
      return
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setInView(true)
          observer.disconnect()
        }
      },
      { rootMargin: "240px 0px" },
    )
    observer.observe(node)
    return () => observer.disconnect()
  }, [inView, priority, trackId])

  const shouldLoad = Boolean(trackId && (priority || inView || typeof IntersectionObserver === "undefined"))

  useEffect(() => {
    if (!shouldLoad || !trackId || !trackUri) return
    if (cachedSrc) {
      onCoverResolvedRef.current?.(cachedSrc)
      return
    }
    let cancelled = false
    void resolveSpotifyTrackArtwork(trackUri).then((url) => {
      if (cancelled) return
      setResolved({ forId: trackId, url })
      onCoverResolvedRef.current?.(url)
    })
    return () => {
      cancelled = true
    }
  }, [cachedSrc, shouldLoad, trackId, trackUri])

  const activeSrc =
    cachedSrc ?? (trackId && resolved?.forId === trackId ? resolved.url : null)
  const showImage = Boolean(activeSrc && activeSrc !== failedSrc)

  return (
    <div
      ref={containerRef}
      className={`relative aspect-square shrink-0 overflow-hidden bg-gradient-to-br from-[#1DB954]/15 via-zinc-900 to-zinc-950 ${className}`}
    >
      {showImage && activeSrc ? (
        /* eslint-disable-next-line @next/next/no-img-element */
        <img
          src={activeSrc}
          alt={alt}
          width={300}
          height={300}
          loading={priority ? "eager" : "lazy"}
          decoding="async"
          referrerPolicy="no-referrer"
          onError={() => setFailedSrc(activeSrc)}
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.04]"
        />
      ) : (
        <div
          aria-hidden="true"
          className="flex h-full w-full items-center justify-center text-emerald-300/45"
        >
          <Disc3 className={iconClassName} />
        </div>
      )}
    </div>
  )
}

"use client"

import { useState } from "react"

import { resizeAppleArtworkUrl } from "@/lib/apple-music-artwork"
import { cn } from "@/lib/utils"

interface AppleMusicArtworkProps {
  src?: string | null
  alt: string
  size?: "xs" | "sm" | "md" | "lg" | "square"
  resolution?: 300 | 600
  className?: string
  children?: React.ReactNode
}

function monogram(label: string): string {
  const clean = label.trim()
  if (!clean) return "♪"
  if (/[\u4e00-\u9fff\u3040-\u30ff]/.test(clean[0])) {
    return clean.slice(0, 2)
  }
  return clean
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0] || "")
    .join("")
    .toUpperCase()
    .slice(0, 2)
}

const SIZE_CLASSES: Record<NonNullable<AppleMusicArtworkProps["size"]>, string> = {
  xs: "h-9 w-9 rounded-[9px] text-[11px]",
  sm: "h-11 w-11 rounded-[10px] text-xs",
  md: "h-13 w-13 h-[52px] w-[52px] rounded-xl text-xs",
  lg: "h-24 w-24 rounded-2xl text-lg",
  square: "aspect-square w-full rounded-[14px] text-lg",
}

export default function AppleMusicArtwork({
  src,
  alt,
  size = "sm",
  resolution = 300,
  className,
  children,
}: AppleMusicArtworkProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null)
  const resolvedSrc = src ? resizeAppleArtworkUrl(src, resolution) : null
  const showImage = Boolean(resolvedSrc && failedSrc !== resolvedSrc)

  return (
    <div
      className={cn(
        "relative flex shrink-0 items-center justify-center overflow-hidden border border-white/[0.13] bg-gradient-to-br from-[#3d0f1d] via-[#1c1016] to-[#121216] font-bold text-white/80 shadow-lg shadow-black/40",
        SIZE_CLASSES[size],
        className,
      )}
    >
      {showImage && resolvedSrc ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={resolvedSrc}
          alt={alt}
          decoding="async"
          referrerPolicy="no-referrer"
          crossOrigin="anonymous"
          onError={() => setFailedSrc(resolvedSrc)}
          className="h-full w-full object-cover"
        />
      ) : (
        <span aria-hidden="true" className="select-none tracking-tight">
          {monogram(alt)}
        </span>
      )}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 rounded-[inherit] shadow-[inset_0_1px_0_rgba(255,255,255,0.2)]"
      />
      {children}
    </div>
  )
}

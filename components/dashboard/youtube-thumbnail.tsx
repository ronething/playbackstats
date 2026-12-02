"use client"

import { useState } from "react"
import { Film } from "lucide-react"

import { getYoutubeThumbnailUrl } from "@/lib/youtube-thumbnails"

interface YoutubeThumbnailProps {
  url?: string
  title: string
  className?: string
  sizes?: "compact" | "featured"
}

export default function YoutubeThumbnail({
  url,
  title,
  className = "",
  sizes = "compact",
}: YoutubeThumbnailProps) {
  const mqUrl = getYoutubeThumbnailUrl(url, "mqdefault")
  const hqUrl = getYoutubeThumbnailUrl(url, "hqdefault")
  const [fallbackState, setFallbackState] = useState<{ forUrl: string; step: "hq" | "none" } | null>(null)

  const stepForCurrent = mqUrl && fallbackState?.forUrl === mqUrl ? fallbackState.step : "mq"
  const activeSrc = stepForCurrent === "mq" ? mqUrl : stepForCurrent === "hq" ? hqUrl : null

  if (!activeSrc || !mqUrl) {
    return (
      <div
        aria-hidden="true"
        className={`flex aspect-video items-center justify-center overflow-hidden bg-zinc-900/90 text-zinc-600 ${className}`}
      >
        <Film className={sizes === "featured" ? "h-7 w-7 opacity-60" : "h-4 w-4 opacity-60"} />
      </div>
    )
  }

  return (
    <div className={`relative aspect-video overflow-hidden bg-zinc-900 ${className}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={activeSrc}
        alt={`Thumbnail for ${title}`}
        width={320}
        height={180}
        loading={sizes === "featured" ? "eager" : "lazy"}
        decoding="async"
        referrerPolicy="no-referrer"
        onError={() => {
          if (stepForCurrent === "mq" && hqUrl) {
            setFallbackState({ forUrl: mqUrl, step: "hq" })
          } else {
            setFallbackState({ forUrl: mqUrl, step: "none" })
          }
        }}
        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
      />
    </div>
  )
}

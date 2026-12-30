"use client"

import type { NetflixGenreMeta } from "@/lib/netflix-genres"
import { cn } from "@/lib/utils"

interface NetflixPosterTileProps {
  title: string
  isSeries: boolean
  genres?: readonly Pick<NetflixGenreMeta, "id" | "label" | "color">[]
  size?: "sm" | "md"
  className?: string
}

const LEADING_ARTICLE_RE = /^(?:the|a|an|la|le|les|el|los|las|der|die|das)\s+/i
const CJK_CHAR_RE = /[\u3040-\u30ff\u4e00-\u9fff\uac00-\ud7af]/

function hashTitle(title: string): number {
  let h = 2166136261
  for (let i = 0; i < title.length; i += 1) {
    h ^= title.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return Math.abs(h)
}

function buildPosterMonogram(rawTitle: string): { text: string; compact: boolean } {
  const clean = rawTitle.trim()
  if (!clean) return { text: "NF", compact: false }

  if (/^\d{4}$/.test(clean)) {
    return { text: clean, compact: true }
  }

  if (CJK_CHAR_RE.test(clean[0])) {
    return { text: clean.slice(0, 2), compact: false }
  }

  const base = clean.split(":")[0]?.trim() || clean
  const rawWords = base.split(/[\s\-—]+/).filter(Boolean)
  const words =
    rawWords.length >= 3 && LEADING_ARTICLE_RE.test(`${rawWords[0]} `)
      ? rawWords.slice(1)
      : rawWords

  if (words.length >= 2) {
    const letters = `${words[0][0] ?? ""}${words[1][0] ?? ""}`.toUpperCase()
    if (letters) return { text: letters, compact: false }
  }

  const single = words[0] ?? clean
  return { text: single.slice(0, 2).toUpperCase(), compact: false }
}

const FALLBACK_ACCENTS = [
  ["#E50914", "#991B1B"],
  ["#F97316", "#9A3412"],
  ["#A855F7", "#581C87"],
  ["#38BDF8", "#1E3A8A"],
  ["#10B981", "#065F46"],
  ["#EC4899", "#831843"],
] as const

const SIZE_CLASSES: Record<NonNullable<NetflixPosterTileProps["size"]>, string> = {
  sm: "h-11 w-[30px] rounded-[7px]",
  md: "h-[68px] w-[46px] rounded-[10px]",
}

/**
 * Zero-copyright, 100% browser-local 2:3 cinema poster tile colored by matched static genre.
 */
export default function NetflixPosterTile({
  title,
  isSeries,
  genres,
  size = "md",
  className,
}: NetflixPosterTileProps) {
  const hash = hashTitle(title)
  const fallbackPair = FALLBACK_ACCENTS[hash % FALLBACK_ACCENTS.length]
  // Prioritize a distinctive non-Drama genre as primary poster glow so Sci-Fi/Anime/Comedy/Crime shows stand out visually
  const orderedGenres =
    genres && genres.length > 1 && genres[0]?.id === "drama"
      ? [...genres.slice(1), genres[0]]
      : genres
  const primaryColor = orderedGenres?.[0]?.color ?? fallbackPair[0]
  const secondaryColor =
    orderedGenres?.[1]?.color ?? (orderedGenres?.[0]?.color ? "#271419" : fallbackPair[1])
  const angle = 130 + (hash % 4) * 18
  const { text, compact } = buildPosterMonogram(title)

  return (
    <div
      aria-hidden="true"
      className={cn(
        "relative flex shrink-0 select-none flex-col justify-between overflow-hidden border border-white/[0.15] bg-[#0e0a0c] shadow-lg shadow-black/45",
        SIZE_CLASSES[size],
        className,
      )}
      style={{
        backgroundImage: [
          `radial-gradient(circle at 22% 18%, ${primaryColor}5c 0%, transparent 66%)`,
          `radial-gradient(circle at 86% 88%, ${secondaryColor}42 0%, transparent 64%)`,
          `linear-gradient(${angle}deg, #1a1115 0%, #0d0a0c 58%, #150e12 100%)`,
        ].join(", "),
      }}
    >
      {/* Top format micro-label */}
      {size === "md" ? (
        <div className="flex items-center justify-between px-1.5 pt-1">
          <span className="font-mono text-[7px] font-bold uppercase tracking-[0.14em] text-white/65">
            {isSeries ? "TV" : "FILM"}
          </span>
          <span
            className="h-1.5 w-1.5 rounded-full"
            style={{ backgroundColor: primaryColor }}
          />
        </div>
      ) : (
        <span className="block h-1" />
      )}

      {/* Center typographic poster monogram */}
      <span
        className={cn(
          "px-0.5 text-center font-black leading-none tracking-[-0.04em] text-white/95 drop-shadow-[0_2px_6px_rgba(0,0,0,0.65)]",
          size === "md"
            ? compact
              ? "text-[11px]"
              : "text-[17px]"
            : compact
              ? "text-[8px]"
              : "text-[11px]",
        )}
      >
        {text}
      </span>

      {/* Bottom dual-genre cinema accent stripe */}
      <span
        className={cn("block w-full", size === "md" ? "h-[3px]" : "h-[2px]")}
        style={{
          backgroundImage: `linear-gradient(90deg, ${primaryColor}, ${secondaryColor})`,
        }}
      />

      {/* Subtle inner glass highlight */}
      <span className="pointer-events-none absolute inset-0 rounded-[inherit] shadow-[inset_0_1px_0_rgba(255,255,255,0.22)]" />
    </div>
  )
}

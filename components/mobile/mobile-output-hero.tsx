"use client"

import { useState } from "react"
import { ReceiptText, Sparkles, Smartphone } from "lucide-react"

import { trackEvent } from "@/lib/analytics"
import type { Locale } from "@/lib/i18n"

export type OutputHeroPlatform = "youtube" | "youtube-music" | "spotify" | "tiktok" | "apple-music" | "netflix"

interface MobileOutputHeroProps {
  platform: OutputHeroPlatform
  locale?: Locale
}

interface PlatformShowcaseSpec {
  accentText: string
  accentBorder: string
  accentRadial: string
  posterArt: string
  storyArt: string
  badge: string
  posterHeadline: string
  posterMetric: string
  posterSub: string
  receiptTitle: string
  receiptRows: ReadonlyArray<[string, string]>
  storyBadge: string
  storyStat: string
  storyCaption: string
}

const CARD_KEYS = ["receipt", "poster", "story"] as const

const SHOWCASE_BY_PLATFORM: Record<OutputHeroPlatform, PlatformShowcaseSpec> = {
  youtube: {
    accentText: "text-red-300",
    accentBorder: "border-red-500/35",
    accentRadial: "radial-gradient(ellipse at center, rgba(239,68,68,0.22) 0%, rgba(244,63,94,0.08) 45%, transparent 72%)",
    posterArt: "/share-art/mobile/yt-cinema-prism.webp",
    storyArt: "/share-art/mobile/yt-night-owl.webp",
    badge: "SAMPLE · YOUTUBE",
    posterHeadline: "836",
    posterMetric: "videos · 16 channels",
    posterSub: "Peak 07:00 · Veritasium #1",
    receiptTitle: "PLAYBACK RECEIPT",
    receiptRows: [
      ["01 VERITASIUM", "153"],
      ["02 FIRESHIP", "98"],
      ["03 KURZGESAGT", "84"],
    ],
    storyBadge: "STORY 01/07",
    storyStat: "295d",
    storyCaption: "Active streak · Local 9:16",
  },
  "youtube-music": {
    accentText: "text-rose-300",
    accentBorder: "border-rose-500/35",
    accentRadial: "radial-gradient(ellipse at center, rgba(244,63,94,0.22) 0%, rgba(239,68,68,0.08) 45%, transparent 72%)",
    posterArt: "/share-art/mobile/yt-night-owl.webp",
    storyArt: "/share-art/mobile/sp-midnight-audio.webp",
    badge: "SAMPLE · YT MUSIC",
    posterHeadline: "1,527",
    posterMetric: "plays · 14 artists",
    posterSub: "Topic channels cleaned",
    receiptTitle: "YT MUSIC RECEIPT",
    receiptRows: [
      ["01 FRED AGAIN..", "218"],
      ["02 DAFT PUNK", "176"],
      ["03 TAME IMPALA", "142"],
    ],
    storyBadge: "RECAP 01/06",
    storyStat: "23:00",
    storyCaption: "Night owl peak · 9:16",
  },
  spotify: {
    accentText: "text-[#4ade80]",
    accentBorder: "border-[#1DB954]/40",
    accentRadial: "radial-gradient(ellipse at center, rgba(29,185,84,0.22) 0%, rgba(52,211,153,0.08) 45%, transparent 72%)",
    posterArt: "/share-art/mobile/sp-evening-vinyl.webp",
    storyArt: "/share-art/mobile/sp-midnight-audio.webp",
    badge: "SAMPLE · SPOTIFY",
    posterHeadline: "128.9h",
    posterMetric: "exact listening · 16 artists",
    posterSub: "Tame Impala #1 · 515 days",
    receiptTitle: "STREAMING RECEIPT",
    receiptRows: [
      ["01 TAME IMPALA", "24.2h"],
      ["02 FRANK OCEAN", "18.6h"],
      ["03 FRED AGAIN..", "15.1h"],
    ],
    storyBadge: "WRAPPED 01/07",
    storyStat: "92%",
    storyCaption: "Natural completion · 9:16",
  },
  tiktok: {
    accentText: "text-[#FF859D]",
    accentBorder: "border-[#FE2C55]/40",
    accentRadial: "radial-gradient(ellipse at center, rgba(254,44,85,0.22) 0%, rgba(37,244,238,0.08) 45%, transparent 72%)",
    posterArt: "/share-art/mobile/yt-night-owl.webp",
    storyArt: "/share-art/mobile/yt-cinema-prism.webp",
    badge: "SAMPLE · TIKTOK",
    posterHeadline: "15.6k",
    posterMetric: "clips · 13.0s median pace",
    posterSub: "Peak 22:00 · 260 comments",
    receiptTitle: "SCROLL RECEIPT",
    receiptRows: [
      ["PEAK HOUR", "22:00"],
      ["QUICK SKIPS", "26%"],
      ["ACTIVE DAYS", "262d"],
    ],
    storyBadge: "STORY 01/07",
    storyStat: "13.0s",
    storyCaption: "Median swipe · 9:16",
  },
  "apple-music": {
    accentText: "text-[#FDA4AF]",
    accentBorder: "border-[#FA233B]/40",
    accentRadial: "radial-gradient(ellipse at center, rgba(250,35,59,0.22) 0%, rgba(251,92,116,0.08) 45%, transparent 72%)",
    posterArt: "/share-art/mobile/sp-evening-vinyl.webp",
    storyArt: "/share-art/mobile/sp-midnight-audio.webp",
    badge: "SAMPLE · REPLAY+",
    posterHeadline: "256.2h",
    posterMetric: "4,951 qualified plays",
    posterSub: "HomePod · Atmos · Lyrics",
    receiptTitle: "REPLAY+ RECEIPT",
    receiptRows: [
      ["EXACT TIME", "256.2h"],
      ["COMPLETION", "94%"],
      ["COST / HR", "$0.48"],
    ],
    storyBadge: "REPLAY 01/07",
    storyStat: "256h",
    storyCaption: "Album collage · 9:16",
  },
  netflix: {
    accentText: "text-[#FCA5A5]",
    accentBorder: "border-[#E50914]/45",
    accentRadial: "radial-gradient(ellipse at center, rgba(229,9,20,0.24) 0%, rgba(248,113,113,0.08) 45%, transparent 72%)",
    posterArt: "/share-art/mobile/yt-cinema-prism.webp",
    storyArt: "/share-art/mobile/yt-night-owl.webp",
    badge: "SAMPLE · NETFLIX",
    posterHeadline: "148.5h",
    posterMetric: "exact hours · trailers cut",
    posterSub: "DNF Radar · Multi-profile",
    receiptTitle: "NETFLIX RECEIPT",
    receiptRows: [
      ["TRAILERS CUT", "68"],
      ["ABANDONED", "7"],
      ["COST / HR", "$0.64"],
    ],
    storyBadge: "WRAPPED 01/06",
    storyStat: "148h",
    storyCaption: "Dual-track · 9:16",
  },
}

const TAB_LABELS: Record<Locale, [string, string, string]> = {
  en: ["Receipt", "DNA Poster", "9:16 Story"],
  de: ["Beleg", "DNA-Poster", "9:16 Story"],
  fr: ["Reçu", "Affiche ADN", "Story 9:16"],
  es: ["Recibo", "Póster DNA", "Story 9:16"],
  ja: ["レシート", "DNAカード", "9:16 ストーリー"],
}

export default function MobileOutputHero({ platform, locale = "en" }: MobileOutputHeroProps) {
  const spec = SHOWCASE_BY_PLATFORM[platform]
  const labels = TAB_LABELS[locale] ?? TAB_LABELS.en
  // 0 = left receipt, 1 = center poster (default), 2 = right story
  const [activeIndex, setActiveIndex] = useState<0 | 1 | 2>(1)

  const selectCard = (nextIndex: 0 | 1 | 2, trigger: "card" | "pill") => {
    if (nextIndex !== activeIndex) {
      trackEvent("mobile_hero_card_switch", {
        platform,
        card: CARD_KEYS[nextIndex],
        trigger,
        locale,
      })
    }
    setActiveIndex(nextIndex)
  }

  const getCardStyle = (index: 0 | 1 | 2) => {
    const rel = (index - activeIndex + 3) % 3
    if (rel === 0) {
      return "z-30 translate-x-0 translate-y-0 rotate-0 scale-100 opacity-100 shadow-[0_18px_40px_rgba(0,0,0,0.65)]"
    }
    return rel === 2
      ? "z-10 -translate-x-[68%] translate-y-3 -rotate-[8deg] scale-[0.86] opacity-75"
      : "z-10 translate-x-[68%] translate-y-3 rotate-[8deg] scale-[0.86] opacity-75"
  }

  return (
    <div className="sm:hidden" style={{ contain: "layout style paint" }}>
      <div className="relative mx-auto flex h-[196px] w-full max-w-[330px] items-center justify-center overflow-visible">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{ background: spec.accentRadial }}
        />

        {/* Card 0: Thermal Receipt preview */}
        <button
          type="button"
          onClick={() => selectCard(0, "card")}
          aria-pressed={activeIndex === 0}
          aria-label={`Preview ${labels[0]}`}
          className={`absolute h-[176px] w-[140px] overflow-hidden rounded-2xl border border-zinc-200/20 bg-[#f6f3ec] p-3 text-left text-zinc-900 transition-[transform,opacity] duration-300 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white ${getCardStyle(0)}`}
        >
          <div className="flex items-center justify-between border-b border-dashed border-zinc-400/70 pb-1.5 font-mono text-[8px] font-bold tracking-[0.14em] text-zinc-700">
            <span>{spec.receiptTitle}</span>
            <ReceiptText className="h-3 w-3 text-zinc-600" aria-hidden="true" />
          </div>
          <div className="mt-2 space-y-1.5 font-mono text-[8.5px]">
            {spec.receiptRows.map(([k, v]) => (
              <div key={k} className="flex items-center justify-between gap-1 border-b border-dotted border-zinc-300 pb-1">
                <span className="truncate font-semibold text-zinc-800">{k}</span>
                <span className="shrink-0 tabular-nums text-zinc-600">{v}</span>
              </div>
            ))}
          </div>
          <div className="mt-2.5 flex items-center justify-between font-mono text-[7.5px] uppercase tracking-[0.14em] text-zinc-500">
            <span>SAMPLE</span>
            <span>LOCAL PNG</span>
          </div>
          <div
            aria-hidden="true"
            className="mt-1.5 h-3 w-full opacity-75"
            style={{
              backgroundImage:
                "repeating-linear-gradient(90deg, #18181b 0 2px, transparent 2px 4px, #18181b 4px 5px, transparent 5px 8px)",
            }}
          />
        </button>

        {/* Card 1: Center Editorial DNA Poster (mobile-sized WebP art, LCP candidate) */}
        <button
          type="button"
          onClick={() => selectCard(1, "card")}
          aria-pressed={activeIndex === 1}
          aria-label={`Preview ${labels[1]}`}
          className={`absolute h-[184px] w-[154px] overflow-hidden rounded-2xl border ${spec.accentBorder} bg-zinc-950 text-left transition-[transform,opacity] duration-300 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white ${getCardStyle(1)}`}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={spec.posterArt}
            alt=""
            width={320}
            height={429}
            loading="eager"
            decoding="async"
            fetchPriority="high"
            className="absolute inset-0 h-full w-full object-cover opacity-55"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-zinc-950 via-zinc-950/65 to-zinc-950/20" />
          <div className="relative flex h-full flex-col justify-between p-3">
            <div className="flex items-center justify-between gap-1">
              <span className="whitespace-nowrap rounded-full bg-black/75 px-1.5 py-0.5 font-mono text-[7.5px] font-semibold uppercase tracking-[0.1em] text-zinc-200">
                {spec.badge}
              </span>
              <Sparkles className={`h-3 w-3 shrink-0 ${spec.accentText}`} aria-hidden="true" />
            </div>
            <div>
              <p className="font-mono text-3xl font-bold leading-none tracking-tight text-white tabular-nums">
                {spec.posterHeadline}
              </p>
              <p className="mt-1 text-[10px] font-medium text-zinc-200">{spec.posterMetric}</p>
              <p className={`mt-1 truncate font-mono text-[8.5px] ${spec.accentText}`}>
                {spec.posterSub}
              </p>
            </div>
          </div>
        </button>

        {/* Card 2: 9:16 Story Recap Preview (deprioritized secondary image) */}
        <button
          type="button"
          onClick={() => selectCard(2, "card")}
          aria-pressed={activeIndex === 2}
          aria-label={`Preview ${labels[2]}`}
          className={`absolute h-[176px] w-[134px] overflow-hidden rounded-2xl border border-white/15 bg-zinc-900 text-left transition-[transform,opacity] duration-300 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white ${getCardStyle(2)}`}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={spec.storyArt}
            alt=""
            width={320}
            height={429}
            loading="lazy"
            decoding="async"
            fetchPriority="low"
            className="absolute inset-0 h-full w-full object-cover opacity-50"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-black/55 via-black/30 to-zinc-950/95" />
          <div className="relative flex h-full flex-col justify-between p-2.5">
            <div className="space-y-1.5">
              <div className="flex gap-1">
                <span className="h-0.5 flex-1 rounded-full bg-white" />
                <span className="h-0.5 flex-1 rounded-full bg-white/35" />
                <span className="h-0.5 flex-1 rounded-full bg-white/20" />
              </div>
              <div className="flex items-center justify-between font-mono text-[7.5px] uppercase tracking-[0.14em] text-zinc-200">
                <span>{spec.storyBadge}</span>
                <Smartphone className="h-2.5 w-2.5 text-zinc-300" aria-hidden="true" />
              </div>
            </div>
            <div>
              <p className="font-mono text-2xl font-bold leading-none text-white tabular-nums">
                {spec.storyStat}
              </p>
              <p className="mt-1 text-[9px] leading-3.5 text-zinc-300">{spec.storyCaption}</p>
            </div>
          </div>
        </button>
      </div>

      {/* Interactive card switcher pills */}
      <div className="mt-2 flex items-center justify-center gap-1.5" role="group" aria-label="Sample output preview selector">
        {labels.map((label, idx) => {
          const cardIdx = idx as 0 | 1 | 2
          const isActive = activeIndex === cardIdx
          return (
            <button
              key={label}
              type="button"
              onClick={() => selectCard(cardIdx, "pill")}
              aria-pressed={isActive}
              className={`rounded-full px-2.5 py-1 text-[11px] font-medium transition-colors ${
                isActive
                  ? "bg-white/15 text-white"
                  : "text-zinc-500 hover:text-zinc-300"
              }`}
            >
              {label}
            </button>
          )
        })}
      </div>
    </div>
  )
}

"use client"

import { useState } from "react"
import { ArrowUpRight, Play, ShieldCheck } from "lucide-react"

import { trackEvent } from "@/lib/analytics"
import { getLandingContent, type Locale } from "@/lib/i18n"
import {
  PROMO_VIDEO_EMBED_URL,
  PROMO_VIDEO_ID,
  PROMO_VIDEO_POSTER,
  PROMO_VIDEO_URL,
} from "@/lib/promo-video"

interface PromoVideoShowcaseProps {
  locale: Locale
  variant?: "landing" | "guide"
}

export default function PromoVideoShowcase({ locale, variant = "landing" }: PromoVideoShowcaseProps) {
  const [isPlaying, setIsPlaying] = useState(false)
  const content = getLandingContent(locale).video
  const isGuide = variant === "guide"

  const handlePlay = () => {
    trackEvent("promo_video_play", { locale, video_id: PROMO_VIDEO_ID, surface: variant })
    setIsPlaying(true)
  }

  return (
    <section
      aria-labelledby="demo-video-title"
      className={
        isGuide
          ? "mt-20 rounded-3xl border border-white/[0.08] bg-white/[0.02] p-6 sm:mt-24 sm:p-8"
          : "border-b border-white/[0.07] py-16 sm:py-20"
      }
    >
      <div className={isGuide ? "w-full" : "mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8"}>
        <div className="grid gap-8 lg:grid-cols-[0.78fr_1.22fr] lg:items-center lg:gap-12">
          <div className="max-w-xl">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-red-300">
              {content.eyebrow}
            </p>
            <h2
              id="demo-video-title"
              className="mt-4 text-balance text-3xl font-bold tracking-tight text-white sm:text-4xl"
            >
              {content.title}
            </h2>
            <p className="mt-4 text-base leading-7 text-zinc-400">
              {content.description}
            </p>
            <ul className="mt-6 space-y-2.5 text-sm text-zinc-300">
              {content.highlights.map((item) => (
                <li key={item} className="flex items-start gap-2.5">
                  <span
                    className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-red-400"
                    aria-hidden="true"
                  />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="relative">
            <div
              className="pointer-events-none absolute -inset-4 rounded-[2rem] bg-red-500/[0.08] blur-2xl"
              aria-hidden="true"
            />
            <div className="relative overflow-hidden rounded-3xl border border-white/10 bg-zinc-950/90 shadow-2xl shadow-black/50">
              <div className="relative aspect-video w-full bg-zinc-950">
                {isPlaying ? (
                  <iframe
                    src={PROMO_VIDEO_EMBED_URL}
                    title={content.iframeTitle}
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                    referrerPolicy="strict-origin-when-cross-origin"
                    allowFullScreen
                    className="h-full w-full border-0"
                  />
                ) : (
                  <button
                    type="button"
                    onClick={handlePlay}
                    aria-label={content.playAriaLabel}
                    className="group relative block h-full w-full cursor-pointer overflow-hidden text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-white/80"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={PROMO_VIDEO_POSTER}
                      alt={content.posterAlt}
                      width={1280}
                      height={720}
                      loading="lazy"
                      decoding="async"
                      fetchPriority="low"
                      className="block h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.02] motion-reduce:transition-none"
                    />
                    <div
                      className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-black/15 transition-opacity group-hover:from-black/65"
                      aria-hidden="true"
                    />
                    <span className="pointer-events-none absolute bottom-3 right-3 inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-zinc-950/80 px-2.5 py-1 font-mono text-[11px] font-medium text-zinc-200 backdrop-blur-sm sm:bottom-4 sm:right-4 sm:px-3">
                      <span className="h-1.5 w-1.5 rounded-full bg-red-400" />
                      {content.durationLabel}
                    </span>
                    <span className="pointer-events-none absolute inset-0 flex items-center justify-center">
                      <span className="inline-flex items-center gap-2 whitespace-nowrap rounded-full border border-white/25 bg-red-500/95 px-4 py-2.5 text-xs font-semibold text-white shadow-2xl shadow-black/60 transition-transform duration-200 group-hover:scale-105 group-hover:bg-red-500 motion-reduce:transition-none sm:gap-2.5 sm:px-6 sm:py-3.5 sm:text-base">
                        <Play className="h-4 w-4 fill-current sm:h-5 sm:w-5" aria-hidden="true" />
                        <span>{content.playLabel}</span>
                      </span>
                    </span>
                  </button>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.08] bg-zinc-950/90 px-4 py-3 text-xs text-zinc-400 sm:px-5">
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-red-300" aria-hidden="true" />
                  <span>{content.privacyNote}</span>
                </span>
                <a
                  href={PROMO_VIDEO_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-medium text-zinc-300 underline-offset-4 transition-colors hover:text-white hover:underline"
                >
                  {content.watchOnYoutube}
                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

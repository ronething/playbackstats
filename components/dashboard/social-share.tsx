"use client"

import { useMemo } from "react"

import SocialShareBar from "@/components/dashboard/social-share-bar"
import NewYearPromoCard from "@/components/new-year-promo-card"
import ShareCardStudio from "@/components/share-card-studio"
import { localizeHome, type Locale } from "@/lib/i18n"
import type { PlusUpgradeRequest } from "@/lib/recap-plus-i18n"
import type { ShareCardTemplate } from "@/lib/share-card-canvas"
import type {
  YoutubeAdvancedStats,
  YoutubeChannelCount,
  YoutubeHourlyView,
  YoutubeStats,
  YoutubeTopVideo,
} from "@/lib/youtube-analysis"
import {
  YOUTUBE_SHARE_CARD_FILENAME,
  buildYoutubeShareCardModel,
} from "@/lib/youtube-share-card"

interface SocialShareProps {
  advancedStats: YoutubeAdvancedStats | null
  channelCounts: YoutubeChannelCount[]
  hourlyViews?: YoutubeHourlyView[]
  topVideos?: YoutubeTopVideo[]
  stats: YoutubeStats
  periodLabel?: string
  locale?: Locale
  isPlus?: boolean
  isSample?: boolean
  roastVerdict?: string
  requestedTemplate?: ShareCardTemplate | null
  onRequestPlusUpgrade?: (request?: PlusUpgradeRequest) => void
}

export default function SocialShare({
  advancedStats,
  channelCounts,
  hourlyViews,
  topVideos,
  stats,
  periodLabel,
  locale = "en",
  isPlus = false,
  isSample = false,
  roastVerdict,
  requestedTemplate,
  onRequestPlusUpgrade,
}: SocialShareProps) {
  const shareUrl = `https://playbackstats.com${localizeHome(locale)}`
  const shareCardModel = useMemo(
    () =>
      buildYoutubeShareCardModel({
        advancedStats,
        channelCounts,
        hourlyViews,
        topVideos,
        stats,
        periodLabel,
      }),
    [advancedStats, channelCounts, hourlyViews, topVideos, stats, periodLabel],
  )

  return (
    <section id="dna-studio" aria-labelledby="export-share-title" className="space-y-6 pt-12 sm:pt-14">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <span className="font-mono text-xs text-zinc-500">05 / EXPORT &amp; SHARE</span>
          <h2
            id="export-share-title"
            className="mt-2 text-2xl font-semibold tracking-[-0.03em] text-white sm:text-3xl"
          >
            Take your viewing DNA with you
          </h2>
        </div>
        <p className="text-sm text-zinc-400">
          Rendered 100% locally in your browser — never uploaded.
        </p>
      </div>

      {/* Full interactive ShareCardStudio (Poster free w/ badge; Ticket, Cover, Receipt, Video Collage & Custom Photo in Plus) */}
      <ShareCardStudio
        model={shareCardModel}
        heading="Your YouTube DNA card"
        headingId="youtube-dna-title"
        description="Customize style, aspect ratio, video collage or custom photo backdrop—then export a crisp PNG."
        defaultFilename={YOUTUBE_SHARE_CARD_FILENAME}
        locale={locale}
        isPlus={isPlus}
        isSample={isSample}
        roastVerdict={roastVerdict}
        requestedTemplate={requestedTemplate}
        onRequestPlusUpgrade={onRequestPlusUpgrade}
      />

      <NewYearPromoCard surface="youtube" />

      <SocialShareBar
        platform="youtube"
        baseUrl={shareUrl}
        locale={locale}
        archetypeTitle={shareCardModel.archetypeTitle}
        isSample={isSample}
      />
    </section>
  )
}

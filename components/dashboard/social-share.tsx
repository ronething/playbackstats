"use client"

import { useMemo } from "react"
import {
  FacebookShareButton,
  TwitterShareButton,
  WhatsappShareButton,
  FacebookIcon,
  XIcon,
  WhatsappIcon,
  RedditIcon,
} from "react-share"

import NewYearPromoCard from "@/components/new-year-promo-card"
import ShareCardStudio from "@/components/share-card-studio"
import { trackEvent } from "@/lib/analytics"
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

const SHARE_TITLE = "I found my YouTube viewing personality with Playback Stats. What does your history say about you?"

// Custom Reddit share button since react-share uses wrong URL (web/submit instead of reddit.com/submit)
function CustomRedditShareButton({ url, title, children }: { url: string; title: string; children: React.ReactNode }) {
  const handleClick = () => {
    trackEvent("social_link_share", { platform: "youtube", network: "reddit" })
    const redditUrl = `https://www.reddit.com/submit?url=${encodeURIComponent(url)}&title=${encodeURIComponent(title)}`
    window.open(redditUrl, "_blank", "noopener,noreferrer,width=600,height=600")
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      className="cursor-pointer transition-transform hover:scale-110"
      aria-label="Share on Reddit"
    >
      {children}
    </button>
  )
}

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
    <section id="dna-studio" aria-labelledby="export-share-title" className="scroll-mt-24 space-y-6 pt-12 sm:pt-14">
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

      {/* Social Share Strip */}
      <div className="flex flex-col items-center justify-between gap-4 rounded-2xl border border-white/[0.08] bg-white/[0.02] px-5 py-4 sm:flex-row">
        <div className="text-center sm:text-left">
          <h3 className="text-sm font-semibold text-white">Share Playback Stats</h3>
          <p className="mt-0.5 text-xs leading-5 text-zinc-400">
            Shares the public website link only. Attach your DNA card if you want.
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-2.5">
          <FacebookShareButton
            url={shareUrl}
            onClick={() => trackEvent("social_link_share", { platform: "youtube", network: "facebook", locale })}
            className="transition-transform hover:scale-110"
          >
            <FacebookIcon size={36} round />
          </FacebookShareButton>

          <TwitterShareButton
            url={shareUrl}
            title={SHARE_TITLE}
            onClick={() => trackEvent("social_link_share", { platform: "youtube", network: "twitter", locale })}
            className="transition-transform hover:scale-110"
          >
            <XIcon size={36} round />
          </TwitterShareButton>

          <WhatsappShareButton
            url={shareUrl}
            title={SHARE_TITLE}
            onClick={() => trackEvent("social_link_share", { platform: "youtube", network: "whatsapp", locale })}
            className="transition-transform hover:scale-110"
          >
            <WhatsappIcon size={36} round />
          </WhatsappShareButton>

          <CustomRedditShareButton url={shareUrl} title={SHARE_TITLE}>
            <RedditIcon size={36} round />
          </CustomRedditShareButton>
        </div>
      </div>
    </section>
  )
}

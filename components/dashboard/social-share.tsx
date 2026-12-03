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
import { Coffee, Heart } from "lucide-react"

import NewYearPromoCard from "@/components/new-year-promo-card"
import ShareCardStudio from "@/components/share-card-studio"
import { Button } from "@/components/ui/button"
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

const SHARE_URL = "https://playbackstats.com"
const SHARE_TITLE = "I found my YouTube viewing personality with Playback Stats. What does your history say about you?"
const KOFI_URL = "https://ko-fi.com/ashing"

// Custom Reddit share button since react-share uses wrong URL (web/submit instead of reddit.com/submit)
function CustomRedditShareButton({ url, title, children }: { url: string; title: string; children: React.ReactNode }) {
  const handleClick = () => {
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
  isPlus?: boolean
  roastVerdict?: string
  requestedTemplate?: ShareCardTemplate | null
  onRequestPlusUpgrade?: () => void
}

export default function SocialShare({
  advancedStats,
  channelCounts,
  hourlyViews,
  topVideos,
  stats,
  periodLabel,
  isPlus = false,
  roastVerdict,
  requestedTemplate,
  onRequestPlusUpgrade,
}: SocialShareProps) {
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

      {/* Full interactive ShareCardStudio (all 4 templates incl. Plus Receipt, 4 artworks, photo upload, toggles, zoom) */}
      <ShareCardStudio
        model={shareCardModel}
        heading="Your YouTube DNA card"
        headingId="youtube-dna-title"
        description="Customize style, aspect ratio, backdrop artwork, or visible sections—then download or copy a crisp PNG."
        defaultFilename={YOUTUBE_SHARE_CARD_FILENAME}
        isPlus={isPlus}
        roastVerdict={roastVerdict}
        requestedTemplate={requestedTemplate}
        onRequestPlusUpgrade={onRequestPlusUpgrade}
      />

      {/* Existing 2027 New Year AI video promo card (preserved intact with Rybbit tracking) */}
      <NewYearPromoCard surface="youtube" />

      {/* Social Share + Ko-fi Support Strip */}
      <div className="grid gap-4 lg:grid-cols-[0.9fr_1.1fr]">
        <div className="flex flex-col items-center justify-between gap-4 rounded-2xl border border-white/[0.08] bg-white/[0.02] px-5 py-4 sm:flex-row">
          <div className="text-center sm:text-left">
            <h3 className="text-sm font-semibold text-white">Share Playback Stats</h3>
            <p className="mt-0.5 text-xs leading-5 text-zinc-400">
              Shares the public website link only. Attach your DNA card if you want.
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-2.5">
            <FacebookShareButton url={SHARE_URL} className="transition-transform hover:scale-110">
              <FacebookIcon size={36} round />
            </FacebookShareButton>

            <TwitterShareButton url={SHARE_URL} title={SHARE_TITLE} className="transition-transform hover:scale-110">
              <XIcon size={36} round />
            </TwitterShareButton>

            <WhatsappShareButton url={SHARE_URL} title={SHARE_TITLE} className="transition-transform hover:scale-110">
              <WhatsappIcon size={36} round />
            </WhatsappShareButton>

            <CustomRedditShareButton url={SHARE_URL} title={SHARE_TITLE}>
              <RedditIcon size={36} round />
            </CustomRedditShareButton>
          </div>
        </div>

        <div className="flex flex-col items-center justify-between gap-4 rounded-2xl border border-white/[0.08] bg-white/[0.02] px-5 py-4 sm:flex-row">
          <div className="flex items-center gap-3 text-center sm:text-left">
            <span className="hidden h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/[0.04] text-zinc-300 sm:flex">
              <Coffee className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <h4 className="text-sm font-semibold text-white">Enjoying Playback Stats?</h4>
              <p className="mt-0.5 text-xs leading-5 text-zinc-400">
                Free, open source, and 100% local. Support ongoing development on Ko-fi.
              </p>
            </div>
          </div>
          <Button
            asChild
            variant="outline"
            className="h-10 shrink-0 border-white/15 bg-white/[0.04] text-zinc-100 hover:bg-white/10 hover:text-white"
          >
            <a
              href={KOFI_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2"
            >
              <Heart className="h-4 w-4 fill-current text-red-400" aria-hidden="true" />
              Support on Ko-fi
            </a>
          </Button>
        </div>
      </div>
    </section>
  )
}

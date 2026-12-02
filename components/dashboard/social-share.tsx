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
}

export default function SocialShare({
  advancedStats,
  channelCounts,
  hourlyViews,
  topVideos,
  stats,
  periodLabel,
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
    <div className="flex flex-col items-center gap-6 px-4 py-8">
      <div className="w-full max-w-4xl">
        <ShareCardStudio
          model={shareCardModel}
          heading="Your YouTube DNA card"
          headingId="youtube-dna-title"
          description="Customize style, aspect ratio, backdrop artwork, or visible sections—then download or copy a crisp PNG."
          defaultFilename={YOUTUBE_SHARE_CARD_FILENAME}
        />
      </div>

      <div className="w-full max-w-4xl">
        <NewYearPromoCard surface="youtube" />
      </div>

      <div className="space-y-2 text-center">
        <h3 className="text-lg font-semibold">Share Playback Stats</h3>
        <p className="text-sm text-muted-foreground">
          These buttons share the public website only. Add your DNA card to the post if you want.
        </p>
      </div>

      <div className="flex flex-wrap items-center justify-center gap-3">
        <FacebookShareButton url={SHARE_URL} className="transition-transform hover:scale-110">
          <FacebookIcon size={40} round />
        </FacebookShareButton>

        <TwitterShareButton url={SHARE_URL} title={SHARE_TITLE} className="transition-transform hover:scale-110">
          <XIcon size={40} round />
        </TwitterShareButton>

        <WhatsappShareButton url={SHARE_URL} title={SHARE_TITLE} className="transition-transform hover:scale-110">
          <WhatsappIcon size={40} round />
        </WhatsappShareButton>

        <CustomRedditShareButton url={SHARE_URL} title={SHARE_TITLE}>
          <RedditIcon size={40} round />
        </CustomRedditShareButton>
      </div>

      <div className="flex w-full max-w-4xl flex-col items-center justify-between gap-4 rounded-2xl border border-white/[0.08] bg-white/[0.025] px-5 py-4 sm:flex-row">
        <div className="flex items-center gap-3 text-center sm:text-left">
          <span className="hidden h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-orange-400/20 bg-orange-500/10 text-orange-300 sm:flex">
            <Coffee className="h-5 w-5" aria-hidden="true" />
          </span>
          <div>
            <h4 className="text-sm font-semibold text-white">Enjoying Playback Stats?</h4>
            <p className="text-xs leading-5 text-zinc-400">
              This analyzer is free, open source, and runs locally. Support development on Ko-fi.
            </p>
          </div>
        </div>
        <Button
          asChild
          variant="outline"
          className="h-10 shrink-0 border-orange-400/25 bg-orange-500/10 text-orange-100 hover:bg-orange-500/20 hover:text-white"
        >
          <a
            href={KOFI_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-2"
          >
            <Heart className="h-4 w-4 fill-current" aria-hidden="true" />
            Support on Ko-fi
          </a>
        </Button>
      </div>
    </div>
  )
}

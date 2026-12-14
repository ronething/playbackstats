"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { ArrowRight, ExternalLink, Play } from "lucide-react"

import SpotifyInteractivePreview from "@/components/spotify/spotify-interactive-preview"
import SpotifyUpload from "@/components/spotify/spotify-upload"
import { Button } from "@/components/ui/button"
import { trackEvent, type AnalyticsProperties } from "@/lib/analytics"
import type { SpotifyAnalysisRange, SpotifyDataset } from "@/lib/spotify-analysis"
import { setSpotifyDatasetSession } from "@/lib/spotify-dataset-store"

export type SpotifyGuideSlug =
  | "spotify-extended-streaming-history"
  | "how-to-see-old-spotify-wrapped"
  | "how-to-see-spotify-hours-listened"

interface SpotifyGuideActionsProps {
  guide: SpotifyGuideSlug
  primaryHref?: string
  primaryLabel?: string
  openPrivacyLabel?: string
  privacyFirst?: boolean
  samplePeriod?: "2026" | "all"
  sampleLabel?: string
  showSampleCta?: boolean
}

export function SpotifyGuideActions({
  guide,
  primaryHref = "#guide-upload",
  primaryLabel = "Analyze your Spotify ZIP",
  openPrivacyLabel = "Open Spotify Account Privacy",
  privacyFirst = false,
  samplePeriod = "2026",
  sampleLabel = "Try interactive sample",
  showSampleCta = true,
}: SpotifyGuideActionsProps) {
  const router = useRouter()

  const handleOpenSample = () => {
    trackEvent("sample_recap_open", {
      platform: "spotify",
      surface: "guide_hero",
      guide,
      period: samplePeriod,
    })
    router.push(samplePeriod === "2026" ? "/spotify?sample=1&period=2026" : "/spotify?sample=1")
  }

  const primaryBtn = (
    <Button
      asChild
      variant={privacyFirst ? "outline" : "default"}
      className={
        privacyFirst
          ? "h-11 border-white/15 bg-white/[0.05] text-white hover:bg-white/[0.1] hover:text-white"
          : "h-11 bg-[#1DB954] font-semibold text-zinc-950 hover:bg-[#1ed760]"
      }
    >
      <Link
        href={primaryHref}
        onClick={() =>
          trackEvent("guide_primary_cta_click", {
            platform: "spotify",
            guide,
            target: primaryHref,
          })
        }
      >
        <span>{primaryLabel}</span>
        <ArrowRight className="ml-2 h-4 w-4" aria-hidden="true" />
      </Link>
    </Button>
  )

  const privacyBtn = (
    <Button
      asChild
      variant={privacyFirst ? "default" : "outline"}
      className={
        privacyFirst
          ? "h-11 bg-[#1DB954] font-semibold text-zinc-950 hover:bg-[#1ed760]"
          : "h-11 border-white/15 bg-white/[0.05] text-white hover:bg-white/[0.1] hover:text-white"
      }
    >
      <a
        href="https://www.spotify.com/account/privacy/"
        target="_blank"
        rel="noopener noreferrer"
        onClick={() =>
          trackEvent("spotify_privacy_outbound_click", {
            platform: "spotify",
            surface: `guide_hero_${guide}`,
          })
        }
      >
        <span>{openPrivacyLabel}</span>
        <ExternalLink className="ml-2 h-4 w-4" aria-hidden="true" />
      </a>
    </Button>
  )

  return (
    <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
      {privacyFirst ? (
        <>
          {privacyBtn}
          {primaryBtn}
        </>
      ) : (
        <>
          {primaryBtn}
          {privacyBtn}
        </>
      )}
      {showSampleCta && (
        <Button
          type="button"
          variant="ghost"
          onClick={handleOpenSample}
          className="h-11 border border-[#1DB954]/30 bg-[#1DB954]/10 px-4 font-medium text-emerald-100 hover:bg-[#1DB954]/20 hover:text-white"
        >
          <Play className="mr-2 h-3.5 w-3.5 fill-current text-[#4ade80]" aria-hidden="true" />
          <span>{sampleLabel}</span>
        </Button>
      )}
    </div>
  )
}

interface SpotifyGuideInlineUploadProps {
  guide: SpotifyGuideSlug
  defaultRange?: SpotifyAnalysisRange
}

export function SpotifyGuideInlineUpload({
  guide,
  defaultRange = "all",
}: SpotifyGuideInlineUploadProps) {
  const router = useRouter()

  const handleComplete = (dataset: SpotifyDataset) => {
    setSpotifyDatasetSession({ dataset, range: defaultRange })
    router.push("/spotify")
  }

  const handleOpenSample = () => {
    trackEvent("sample_recap_open", {
      platform: "spotify",
      surface: "guide_upload",
      guide,
    })
    router.push(defaultRange === "year:2026" ? "/spotify?sample=1&period=2026" : "/spotify?sample=1")
  }

  return (
    <SpotifyUpload
      surface="guide"
      onComplete={handleComplete}
      onOpenSample={handleOpenSample}
    />
  )
}

interface SpotifyGuidePreviewProps {
  guide: SpotifyGuideSlug
  defaultPeriod?: "2026" | "all"
  heading?: string
  subheading?: string
  className?: string
}

export function SpotifyGuidePreview({
  guide,
  defaultPeriod = "2026",
  heading,
  subheading,
  className = "mt-16 scroll-mt-24 sm:mt-20",
}: SpotifyGuidePreviewProps) {
  const router = useRouter()

  const handleOpenSample = (
    nextRange: SpotifyAnalysisRange,
    surface: string,
    meta?: AnalyticsProperties,
  ) => {
    trackEvent("sample_recap_open", {
      platform: "spotify",
      surface,
      guide,
      ...meta,
    })
    router.push(nextRange === "year:2026" ? "/spotify?sample=1&period=2026" : "/spotify?sample=1")
  }

  return (
    <SpotifyInteractivePreview
      onOpenSample={handleOpenSample}
      embedded
      uploadHref="#guide-upload"
      defaultPeriod={defaultPeriod}
      heading={heading}
      subheading={subheading}
      className={className}
    />
  )
}

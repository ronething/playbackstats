"use client"

import { useMemo } from "react"

import ShareCardStudio from "@/components/share-card-studio"
import type { PlusUpgradeRequest } from "@/lib/recap-plus-i18n"
import type { ShareCardTemplate } from "@/lib/share-card-canvas"
import type { SpotifyAnalysis } from "@/lib/spotify-analysis"
import {
  SPOTIFY_SHARE_CARD_FILENAME,
  buildSpotifyShareCardModel,
} from "@/lib/spotify-share-card"

interface SpotifyDnaCardProps {
  analysis: SpotifyAnalysis
  isPlus?: boolean
  isSample?: boolean
  roastVerdict?: string
  requestedTemplate?: ShareCardTemplate | null
  onRequestPlusUpgrade?: (request?: PlusUpgradeRequest) => void
}

export default function SpotifyDnaCard({
  analysis,
  isPlus = false,
  isSample = false,
  roastVerdict,
  requestedTemplate,
  onRequestPlusUpgrade,
}: SpotifyDnaCardProps) {
  const shareCardModel = useMemo(() => buildSpotifyShareCardModel({ analysis }), [analysis])

  return (
    <ShareCardStudio
      model={shareCardModel}
      heading="Your Spotify DNA card"
      headingId="spotify-dna-title"
      description="Switch between poster, ticket, cover, or receipt layouts, adjust format and visible modules, or use your own backdrop photo."
      defaultFilename={SPOTIFY_SHARE_CARD_FILENAME}
      isPlus={isPlus}
      isSample={isSample}
      roastVerdict={roastVerdict}
      requestedTemplate={requestedTemplate}
      onRequestPlusUpgrade={onRequestPlusUpgrade}
    />
  )
}

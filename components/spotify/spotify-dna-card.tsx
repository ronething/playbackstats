"use client"

import { useMemo } from "react"

import ShareCardStudio from "@/components/share-card-studio"
import type { SpotifyAnalysis } from "@/lib/spotify-analysis"
import {
  SPOTIFY_SHARE_CARD_FILENAME,
  buildSpotifyShareCardModel,
} from "@/lib/spotify-share-card"

interface SpotifyDnaCardProps {
  analysis: SpotifyAnalysis
}

export default function SpotifyDnaCard({ analysis }: SpotifyDnaCardProps) {
  const shareCardModel = useMemo(() => buildSpotifyShareCardModel({ analysis }), [analysis])

  return (
    <ShareCardStudio
      model={shareCardModel}
      heading="Your Spotify DNA card"
      headingId="spotify-dna-title"
      description="Switch between poster, ticket, or cover layouts, adjust format and visible modules, or use your own backdrop photo."
      defaultFilename={SPOTIFY_SHARE_CARD_FILENAME}
    />
  )
}

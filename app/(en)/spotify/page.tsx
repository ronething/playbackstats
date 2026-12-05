import type { Metadata } from "next"

import SpotifyLandingView from "@/components/spotify/spotify-landing-view"
import { buildSpotifyMetadata } from "@/lib/spotify-i18n"

export const metadata: Metadata = buildSpotifyMetadata("en")

export default function SpotifyPage() {
  return <SpotifyLandingView locale="en" />
}

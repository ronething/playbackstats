import type { Metadata } from "next"

import YoutubeMusicLandingView from "@/components/youtube-music/youtube-music-landing-view"
import { buildYoutubeMusicMetadata } from "@/lib/youtube-music-i18n"

export const metadata: Metadata = buildYoutubeMusicMetadata("en")

export default function YoutubeMusicPage() {
  return <YoutubeMusicLandingView locale="en" />
}

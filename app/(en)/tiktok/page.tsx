import type { Metadata } from "next"

import TikTokLandingView from "@/components/tiktok/tiktok-landing-view"
import { buildTikTokMetadata } from "@/lib/tiktok-i18n"

export const metadata: Metadata = buildTikTokMetadata("en")

export default function TikTokPage() {
  return <TikTokLandingView locale="en" />
}

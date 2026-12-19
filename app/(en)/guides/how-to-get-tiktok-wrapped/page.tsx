import type { Metadata } from "next"

import TikTokWrappedGuideView from "@/components/guides/tiktok-wrapped-guide-view"
import { buildTikTokGuideMetadata } from "@/lib/localized-tiktok-guides"

export const metadata: Metadata = buildTikTokGuideMetadata("en")

export default function HowToGetTikTokWrappedGuidePage() {
  return <TikTokWrappedGuideView locale="en" />
}

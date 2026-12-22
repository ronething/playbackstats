import type { Metadata } from "next"

import AppleMusicGuideView from "@/components/guides/apple-music-guide-view"
import { buildAppleMusicGuideMetadata } from "@/lib/localized-apple-music-guides"

export const metadata: Metadata = buildAppleMusicGuideMetadata("en")

export default function AppleMusicPlayActivityGuidePage() {
  return <AppleMusicGuideView locale="en" />
}

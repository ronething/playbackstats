import type { Metadata } from "next"

import AppleMusicLandingView from "@/components/apple-music/apple-music-landing-view"
import { buildAppleMusicMetadata } from "@/lib/apple-music-i18n"

export const metadata: Metadata = buildAppleMusicMetadata("en")

export default function AppleMusicPage() {
  return <AppleMusicLandingView locale="en" />
}

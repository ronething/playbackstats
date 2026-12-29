import type { Metadata } from "next"

import NetflixGuideView from "@/components/guides/netflix-guide-view"
import { buildNetflixGuideMetadata } from "@/lib/localized-netflix-guides"

export const metadata: Metadata = buildNetflixGuideMetadata("en")

export default function NetflixGuidePage() {
  return <NetflixGuideView locale="en" />
}

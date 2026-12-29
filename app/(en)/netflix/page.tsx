import type { Metadata } from "next"

import NetflixLandingView from "@/components/netflix/netflix-landing-view"
import { buildNetflixMetadata } from "@/lib/netflix-i18n"

export const metadata: Metadata = buildNetflixMetadata("en")

export default function NetflixPage() {
  return <NetflixLandingView locale="en" />
}

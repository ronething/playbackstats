import type { Metadata } from "next"
import { notFound } from "next/navigation"

import SpotifyOldWrappedGuideView from "@/components/guides/spotify-old-wrapped-guide-view"
import {
  buildLocalizedSpotifyGuideMetadata,
  isLocalizedSpotifyGuideLocale,
  localizedSpotifyGuideLocales,
} from "@/lib/localized-spotify-guides"

interface LocalizedSpotifyGuidePageProps {
  params: Promise<{ locale: string }>
}

export const dynamicParams = false

export function generateStaticParams() {
  return localizedSpotifyGuideLocales.map((locale) => ({ locale }))
}

export async function generateMetadata({ params }: LocalizedSpotifyGuidePageProps): Promise<Metadata> {
  const { locale } = await params
  if (!isLocalizedSpotifyGuideLocale(locale)) return {}
  return buildLocalizedSpotifyGuideMetadata(locale, "how-to-see-old-spotify-wrapped")
}

export default async function LocalizedSpotifyOldWrappedGuidePage({
  params,
}: LocalizedSpotifyGuidePageProps) {
  const { locale } = await params
  if (!isLocalizedSpotifyGuideLocale(locale)) notFound()

  return <SpotifyOldWrappedGuideView locale={locale} />
}

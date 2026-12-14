import type { Metadata } from "next"
import { notFound } from "next/navigation"

import SpotifyExtendedHistoryGuideView from "@/components/guides/spotify-extended-history-guide-view"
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
  return buildLocalizedSpotifyGuideMetadata(locale, "spotify-extended-streaming-history")
}

export default async function LocalizedSpotifyExtendedHistoryGuidePage({
  params,
}: LocalizedSpotifyGuidePageProps) {
  const { locale } = await params
  if (!isLocalizedSpotifyGuideLocale(locale)) notFound()

  return <SpotifyExtendedHistoryGuideView locale={locale} />
}

import type { Metadata } from "next"
import { notFound } from "next/navigation"

import SpotifyLandingView from "@/components/spotify/spotify-landing-view"
import {
  buildSpotifyMetadata,
  isLocalizedSpotifyLocale,
  localizedSpotifyLocales,
} from "@/lib/spotify-i18n"

interface LocalizedSpotifyPageProps {
  params: Promise<{ locale: string }>
}

export const dynamicParams = false

export function generateStaticParams() {
  return localizedSpotifyLocales.map((locale) => ({ locale }))
}

export async function generateMetadata({ params }: LocalizedSpotifyPageProps): Promise<Metadata> {
  const { locale } = await params
  if (!isLocalizedSpotifyLocale(locale)) return {}
  return buildSpotifyMetadata(locale)
}

export default async function LocalizedSpotifyPage({ params }: LocalizedSpotifyPageProps) {
  const { locale } = await params
  if (!isLocalizedSpotifyLocale(locale)) notFound()

  return <SpotifyLandingView locale={locale} />
}

import type { Metadata } from "next"
import { notFound } from "next/navigation"

import YoutubeMusicLandingView from "@/components/youtube-music/youtube-music-landing-view"
import {
  buildYoutubeMusicMetadata,
  isLocalizedYoutubeMusicLocale,
  localizedYoutubeMusicLocales,
} from "@/lib/youtube-music-i18n"

interface LocalizedYoutubeMusicPageProps {
  params: Promise<{ locale: string }>
}

export const dynamicParams = false

export function generateStaticParams() {
  return localizedYoutubeMusicLocales.map((locale) => ({ locale }))
}

export async function generateMetadata({ params }: LocalizedYoutubeMusicPageProps): Promise<Metadata> {
  const { locale } = await params
  if (!isLocalizedYoutubeMusicLocale(locale)) return {}
  return buildYoutubeMusicMetadata(locale)
}

export default async function LocalizedYoutubeMusicPage({ params }: LocalizedYoutubeMusicPageProps) {
  const { locale } = await params
  if (!isLocalizedYoutubeMusicLocale(locale)) notFound()

  return <YoutubeMusicLandingView locale={locale} />
}

import type { Metadata } from "next"
import { notFound } from "next/navigation"

import MostWatchedChannelsGuideView from "@/components/guides/most-watched-channels-guide-view"
import {
  buildLocalizedGuideMetadata,
  isLocalizedGuideLocale,
  localizedGuideLocales,
} from "@/lib/localized-guides"

interface LocalizedGuidePageProps {
  params: Promise<{ locale: string }>
}

export const dynamicParams = false

export function generateStaticParams() {
  return localizedGuideLocales.map((locale) => ({ locale }))
}

export async function generateMetadata({ params }: LocalizedGuidePageProps): Promise<Metadata> {
  const { locale } = await params
  if (!isLocalizedGuideLocale(locale)) return {}
  return buildLocalizedGuideMetadata(locale, "how-to-see-most-watched-youtube-channels")
}

export default async function LocalizedMostWatchedChannelsGuidePage({ params }: LocalizedGuidePageProps) {
  const { locale } = await params
  if (!isLocalizedGuideLocale(locale)) notFound()

  return <MostWatchedChannelsGuideView locale={locale} />
}

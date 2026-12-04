import type { Metadata } from "next"
import { notFound } from "next/navigation"

import RecapNotShowingGuideView from "@/components/guides/recap-not-showing-guide-view"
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
  return buildLocalizedGuideMetadata(locale, "youtube-recap-not-showing")
}

export default async function LocalizedRecapNotShowingGuidePage({ params }: LocalizedGuidePageProps) {
  const { locale } = await params
  if (!isLocalizedGuideLocale(locale)) notFound()

  return <RecapNotShowingGuideView locale={locale} />
}

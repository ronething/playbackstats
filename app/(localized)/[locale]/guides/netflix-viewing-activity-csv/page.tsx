import type { Metadata } from "next"
import { notFound } from "next/navigation"

import NetflixGuideView from "@/components/guides/netflix-guide-view"
import {
  buildNetflixGuideMetadata,
  isLocalizedNetflixGuideLocale,
  localizedNetflixGuideLocales,
} from "@/lib/localized-netflix-guides"

interface LocalizedNetflixGuidePageProps {
  params: Promise<{ locale: string }>
}

export const dynamicParams = false

export function generateStaticParams() {
  return localizedNetflixGuideLocales.map((locale) => ({ locale }))
}

export async function generateMetadata({
  params,
}: LocalizedNetflixGuidePageProps): Promise<Metadata> {
  const { locale } = await params
  if (!isLocalizedNetflixGuideLocale(locale)) return {}
  return buildNetflixGuideMetadata(locale)
}

export default async function LocalizedNetflixGuidePage({
  params,
}: LocalizedNetflixGuidePageProps) {
  const { locale } = await params
  if (!isLocalizedNetflixGuideLocale(locale)) notFound()

  return <NetflixGuideView locale={locale} />
}

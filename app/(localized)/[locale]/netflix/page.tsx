import type { Metadata } from "next"
import { notFound } from "next/navigation"

import NetflixLandingView from "@/components/netflix/netflix-landing-view"
import {
  buildNetflixMetadata,
  isLocalizedNetflixLocale,
  localizedNetflixLocales,
} from "@/lib/netflix-i18n"

interface LocalizedNetflixPageProps {
  params: Promise<{ locale: string }>
}

export const dynamicParams = false

export function generateStaticParams() {
  return localizedNetflixLocales.map((locale) => ({ locale }))
}

export async function generateMetadata({ params }: LocalizedNetflixPageProps): Promise<Metadata> {
  const { locale } = await params
  if (!isLocalizedNetflixLocale(locale)) return {}
  return buildNetflixMetadata(locale)
}

export default async function LocalizedNetflixPage({ params }: LocalizedNetflixPageProps) {
  const { locale } = await params
  if (!isLocalizedNetflixLocale(locale)) notFound()

  return <NetflixLandingView locale={locale} />
}

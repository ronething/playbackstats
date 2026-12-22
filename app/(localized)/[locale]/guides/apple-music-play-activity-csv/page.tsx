import type { Metadata } from "next"
import { notFound } from "next/navigation"

import AppleMusicGuideView from "@/components/guides/apple-music-guide-view"
import {
  buildAppleMusicGuideMetadata,
  isLocalizedAppleMusicGuideLocale,
  localizedAppleMusicGuideLocales,
} from "@/lib/localized-apple-music-guides"

interface LocalizedAppleMusicGuidePageProps {
  params: Promise<{ locale: string }>
}

export const dynamicParams = false

export function generateStaticParams() {
  return localizedAppleMusicGuideLocales.map((locale) => ({ locale }))
}

export async function generateMetadata({ params }: LocalizedAppleMusicGuidePageProps): Promise<Metadata> {
  const { locale } = await params
  if (!isLocalizedAppleMusicGuideLocale(locale)) return {}
  return buildAppleMusicGuideMetadata(locale)
}

export default async function LocalizedAppleMusicGuidePage({
  params,
}: LocalizedAppleMusicGuidePageProps) {
  const { locale } = await params
  if (!isLocalizedAppleMusicGuideLocale(locale)) notFound()

  return <AppleMusicGuideView locale={locale} />
}

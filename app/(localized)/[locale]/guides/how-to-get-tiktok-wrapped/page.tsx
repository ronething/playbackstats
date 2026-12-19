import type { Metadata } from "next"
import { notFound } from "next/navigation"

import TikTokWrappedGuideView from "@/components/guides/tiktok-wrapped-guide-view"
import {
  buildTikTokGuideMetadata,
  isLocalizedTikTokGuideLocale,
  localizedTikTokGuideLocales,
} from "@/lib/localized-tiktok-guides"

interface LocalizedTikTokGuidePageProps {
  params: Promise<{ locale: string }>
}

export const dynamicParams = false

export function generateStaticParams() {
  return localizedTikTokGuideLocales.map((locale) => ({ locale }))
}

export async function generateMetadata({ params }: LocalizedTikTokGuidePageProps): Promise<Metadata> {
  const { locale } = await params
  if (!isLocalizedTikTokGuideLocale(locale)) return {}
  return buildTikTokGuideMetadata(locale)
}

export default async function LocalizedTikTokWrappedGuidePage({
  params,
}: LocalizedTikTokGuidePageProps) {
  const { locale } = await params
  if (!isLocalizedTikTokGuideLocale(locale)) notFound()

  return <TikTokWrappedGuideView locale={locale} />
}

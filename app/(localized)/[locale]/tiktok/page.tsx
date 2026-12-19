import type { Metadata } from "next"
import { notFound } from "next/navigation"

import TikTokLandingView from "@/components/tiktok/tiktok-landing-view"
import {
  buildTikTokMetadata,
  isLocalizedTikTokLocale,
  localizedTikTokLocales,
} from "@/lib/tiktok-i18n"

interface LocalizedTikTokPageProps {
  params: Promise<{ locale: string }>
}

export const dynamicParams = false

export function generateStaticParams() {
  return localizedTikTokLocales.map((locale) => ({ locale }))
}

export async function generateMetadata({ params }: LocalizedTikTokPageProps): Promise<Metadata> {
  const { locale } = await params
  if (!isLocalizedTikTokLocale(locale)) return {}
  return buildTikTokMetadata(locale)
}

export default async function LocalizedTikTokPage({ params }: LocalizedTikTokPageProps) {
  const { locale } = await params
  if (!isLocalizedTikTokLocale(locale)) notFound()

  return <TikTokLandingView locale={locale} />
}

import type { Metadata } from "next"
import { notFound } from "next/navigation"

import AppleMusicLandingView from "@/components/apple-music/apple-music-landing-view"
import {
  buildAppleMusicMetadata,
  isLocalizedAppleMusicLocale,
  localizedAppleMusicLocales,
} from "@/lib/apple-music-i18n"

interface LocalizedAppleMusicPageProps {
  params: Promise<{ locale: string }>
}

export const dynamicParams = false

export function generateStaticParams() {
  return localizedAppleMusicLocales.map((locale) => ({ locale }))
}

export async function generateMetadata({ params }: LocalizedAppleMusicPageProps): Promise<Metadata> {
  const { locale } = await params
  if (!isLocalizedAppleMusicLocale(locale)) return {}
  return buildAppleMusicMetadata(locale)
}

export default async function LocalizedAppleMusicPage({ params }: LocalizedAppleMusicPageProps) {
  const { locale } = await params
  if (!isLocalizedAppleMusicLocale(locale)) notFound()

  return <AppleMusicLandingView locale={locale} />
}

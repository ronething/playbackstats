import type { Metadata } from "next"

import { getLandingContent, locales, localizeHome, type Locale } from "@/lib/i18n"

const baseUrl = "https://playbackstats.com"

export function buildLandingMetadata(locale: Locale): Metadata {
  const content = getLandingContent(locale)
  const canonical = locale === "en" ? baseUrl : `${baseUrl}${localizeHome(locale)}`
  const languageAlternates = Object.fromEntries(
    locales.map((alternateLocale) => [
      alternateLocale,
      alternateLocale === "en" ? baseUrl : `${baseUrl}${localizeHome(alternateLocale)}`,
    ]),
  )

  return {
    title: content.meta.title,
    description: content.meta.description,
    alternates: {
      canonical,
      languages: {
        ...languageAlternates,
        "x-default": baseUrl,
      },
    },
    openGraph: {
      type: "website",
      url: canonical,
      title: content.meta.title,
      description: content.meta.socialDescription,
      siteName: "Playback Stats",
      locale: content.meta.ogLocale,
      alternateLocale: locales
        .filter((alternateLocale) => alternateLocale !== locale)
        .map((alternateLocale) => getLandingContent(alternateLocale).meta.ogLocale),
      images: [
        {
          url: "/og-youtube.jpg",
          width: 1200,
          height: 630,
          alt: "Playback Stats YouTube Watch History Analyzer",
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: content.meta.title,
      description: content.meta.socialDescription,
      images: ["/og-youtube.jpg"],
    },
    robots: {
      index: true,
      follow: true,
    },
  }
}

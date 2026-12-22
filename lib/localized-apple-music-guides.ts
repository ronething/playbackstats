import type { Metadata } from "next"

import type { Locale } from "./i18n"
import { PLAYBACK_STATS_SITE_URL } from "./json-ld"

export const APPLE_MUSIC_GUIDE_SLUG = "apple-music-play-activity-csv"

export const localizedAppleMusicGuideLocales = ["de", "fr", "es", "ja"] as const
export type LocalizedAppleMusicGuideLocale = (typeof localizedAppleMusicGuideLocales)[number]

export function isLocalizedAppleMusicGuideLocale(value: string): value is LocalizedAppleMusicGuideLocale {
  return (localizedAppleMusicGuideLocales as readonly string[]).includes(value)
}

export function localizeAppleMusicGuidePath(locale: Locale = "en"): string {
  return locale === "en"
    ? `/guides/${APPLE_MUSIC_GUIDE_SLUG}`
    : `/${locale}/guides/${APPLE_MUSIC_GUIDE_SLUG}`
}

export function getAppleMusicGuideAlternates(): Record<string, string> {
  return {
    en: `${PLAYBACK_STATS_SITE_URL}/guides/${APPLE_MUSIC_GUIDE_SLUG}`,
    de: `${PLAYBACK_STATS_SITE_URL}/de/guides/${APPLE_MUSIC_GUIDE_SLUG}`,
    fr: `${PLAYBACK_STATS_SITE_URL}/fr/guides/${APPLE_MUSIC_GUIDE_SLUG}`,
    es: `${PLAYBACK_STATS_SITE_URL}/es/guides/${APPLE_MUSIC_GUIDE_SLUG}`,
    ja: `${PLAYBACK_STATS_SITE_URL}/ja/guides/${APPLE_MUSIC_GUIDE_SLUG}`,
    "x-default": `${PLAYBACK_STATS_SITE_URL}/guides/${APPLE_MUSIC_GUIDE_SLUG}`,
  }
}

export function getAppleMusicGuideAlternateLinks(currentLocale: Locale) {
  const labels: Record<Locale, string> = {
    en: "English",
    de: "Deutsch",
    fr: "Français",
    es: "Español",
    ja: "日本語",
  }
  return (["en", "de", "fr", "es", "ja"] as const)
    .filter((l) => l !== currentLocale)
    .map((l) => ({ locale: l, label: labels[l], href: localizeAppleMusicGuidePath(l) }))
}

export interface AppleMusicGuideContent {
  meta: { title: string; description: string }
  structuredData: {
    headline: string
    description: string
    appleMusicBreadcrumbName: string
    pageBreadcrumbName: string
  }
  hero: {
    backLabel: string
    badge: string
    title: string
    description: string
    openPrivacyLabel: string
    seeStepsLabel: string
    trySampleLabel: string
  }
  stepsSection: {
    title: string
    subtitle: string
    steps: ReadonlyArray<{ title: string; detail: string; tip?: string }>
  }
  filesSection: {
    title: string
    caption: string
    rows: ReadonlyArray<{ file: string; size: string; role: string; notes: string }>
  }
  faqSection: {
    title: string
    items: ReadonlyArray<{ question: string; answer: string }>
  }
  nextSection: {
    title: string
    description: string
    primaryCta: string
    spotifyCta: string
    youtubeCta: string
  }
}

const EN_GUIDE: AppleMusicGuideContent = {
  meta: {
    title: "Apple Music Play Activity.csv & Privacy ZIP Export Guide (2026) | Playback Stats",
    description:
      "Step-by-step guide to downloading your Apple Media Services ZIP from privacy.apple.com, understanding Part 1 vs Part 2 (Game Center), and analyzing Apple Music Play Activity.csv locally.",
  },
  structuredData: {
    headline: "How to Export and Analyze Apple Music Play Activity.csv (Privacy ZIP Guide)",
    description:
      "Download your official Apple Media Services export from privacy.apple.com, pick Part 1 over Game Center Part 2, and calculate exact lifetime Apple Music stats privately in your browser.",
    appleMusicBreadcrumbName: "Apple Music Stats",
    pageBreadcrumbName: "Apple Music Play Activity.csv Guide",
  },
  hero: {
    backLabel: "Back to Apple Music Analyzer",
    badge: "Official Apple Privacy Export · iOS, Android, Mac & Windows",
    title: "How to Download & Analyze Apple Music Play Activity.csv",
    description:
      "Request your full lifetime Apple Music history from privacy.apple.com, avoid the tiny Game Center Part 2 confusion, and turn your nested ZIP into exact hours, album covers, and subscription ROI — 100% locally.",
    openPrivacyLabel: "Open privacy.apple.com",
    seeStepsLabel: "Jump to 4 steps",
    trySampleLabel: "Explore live sample",
  },
  stepsSection: {
    title: "4 steps to request your Apple Media Services export",
    subtitle: "Apple usually emails your download links within 1 to 7 days.",
    steps: [
      {
        title: "1. Sign in at privacy.apple.com",
        detail: "Open privacy.apple.com in any browser, sign in with your Apple Account, and choose 'Request a copy of your data'.",
      },
      {
        title: "2. Check ONLY 'Apple Media Services information'",
        detail: "Leave iCloud Photos, iCloud Drive, and Mail unchecked so Apple builds a compact music archive instead of a multi-gigabyte photo backup.",
        tip: "Only 1 checkbox is needed for all Apple Music history.",
      },
      {
        title: "3. Download Part 1 (skip tiny Game Center Part 2)",
        detail: "When Apple emails you, you will often see two ZIP parts: Part 1 (large, 10–100+ MB) contains Apple_Media_Services.zip with your entire Apple Music history; Part 2 (~2 KB) contains only Game Center Data.json.",
        tip: "No need to unzip — drop Part 1 directly (or both ZIPs together).",
      },
      {
        title: "4. Drop the ZIP into Playback Stats",
        detail: "Our browser Web Worker recursively unpacks the nested ZIP, streams Play Activity.csv, runs a 7-tier join with Daily Tracks.csv to recover artists & album cover IDs, and discards IP/device/billing PII in memory.",
      },
    ],
  },
  filesSection: {
    title: "What is inside Apple_Media_Services.zip?",
    caption: "Breakdown of files inside the official Apple Media Services privacy archive",
    rows: [
      {
        file: "Apple Music Play Activity.csv",
        size: "20–300+ MB",
        role: "Primary telemetry",
        notes: "Millisecond durations, UTC offsets, End Reason Type, devices (iPhone/HomePod/Mac), Siri, Dolby Atmos, and LYRIC_DISPLAY events. Has no Artist column.",
      },
      {
        file: "Apple Music - Play History Daily Tracks.csv",
        size: "2–15 MB",
        role: "Artist & Cover ID index",
        notes: "Contains Track Description ('Artist - Song'), Track Identifier (for 600px album covers), UTC Hours, Play Count, and Skip Count. Works standalone too.",
      },
      {
        file: "Apple Music - Track Play History.csv & Library Tracks.json.zip",
        size: "0.1–5 MB",
        role: "Fallback join tables",
        notes: "Provides secondary artist matching for rare titles and library metadata (note that Library Tracks is a nested .json.zip).",
      },
      {
        file: "Subscription State Life Cycle.csv",
        size: "~150 KB",
        role: "Optional ROI easter egg",
        notes: "Strictly filtered in-memory to Product Type = AppleMusic (dates, plan, currency, price only). iCloud, App Store, addresses, and payment info are ignored.",
      },
      {
        file: "Part 2: Game Center/Game Center Data.json & Click Activity.csv",
        size: "2 KB / 20+ MB",
        role: "Ignored by design",
        notes: "Contains zero playback history; skipped completely for privacy and speed.",
      },
    ],
  },
  faqSection: {
    title: "Export troubleshooting FAQ",
    items: [
      {
        question: "Why does Play Activity.csv contain LYRIC_DISPLAY and PLAY_START rows?",
        answer:
          "Apple logs PLAY_START (0ms), PLAY_END (actual play duration), and LYRIC_DISPLAY (time spent reading lyrics) in the same CSV. Naive parsers double-count lyrics time or inflate play counts. Playback Stats filters strictly to PLAY_END for listening hours and turns LYRIC_DISPLAY into a separate Lyrics Obsession card.",
      },
      {
        question: "Can I upload only Apple Music - Play History Daily Tracks.csv?",
        answer:
          "Yes! Daily Tracks.csv is ~20x smaller than Play Activity.csv and still includes Artist - Song, Track Identifier for real album art, Play Count, Skip Count, and UTC Hours (which we calibrate to your local timezone for a full 7x24 heatmap).",
      },
      {
        question: "Why doesn't Playback Stats read Apple Music Click Activity.csv?",
        answer:
          "Click Activity.csv is often 20MB+ of raw UI taps and character-by-character search keystrokes from only the last two years. Skipping it keeps processing instant and protects sensitive browsing telemetry.",
      },
    ],
  },
  nextSection: {
    title: "Ready to see your all-time Apple Music stats?",
    description:
      "Open the interactive analyzer with your Part 1 ZIP or test the live sample dashboard first.",
    primaryCta: "Open Apple Music Analyzer",
    spotifyCta: "Spotify Analyzer",
    youtubeCta: "YouTube Analyzer",
  },
}

const LOCALIZED_TITLES: Record<
  LocalizedAppleMusicGuideLocale,
  {
    title: string
    h1: string
    back: string
    open: string
    nextSection: AppleMusicGuideContent["nextSection"]
  }
> = {
  de: {
    title: "Apple Music Play Activity.csv & Datenschutz-ZIP Anleitung (2026) | Playback Stats",
    h1: "Apple Music Play Activity.csv herunterladen & lokal analysieren",
    back: "Zurück zum Apple Music Analyzer",
    open: "privacy.apple.com öffnen",
    nextSection: {
      title: "Bereit für deine gesamte Apple Music Statistik?",
      description:
        "Öffne den interaktiven Analyzer mit deinem Teil-1-ZIP oder teste zuerst das Live-Beispiel-Dashboard.",
      primaryCta: "Apple Music Analyzer öffnen",
      spotifyCta: "Spotify Analyzer",
      youtubeCta: "YouTube Analyzer",
    },
  },
  fr: {
    title: "Guide Apple Music Play Activity.csv & ZIP Apple Privacy (2026) | Playback Stats",
    h1: "Télécharger et analyser Apple Music Play Activity.csv",
    back: "Retour à l'analyseur Apple Music",
    open: "Ouvrir privacy.apple.com",
    nextSection: {
      title: "Prêt à explorer vos statistiques Apple Music à vie ?",
      description:
        "Ouvrez l'analyseur interactif avec votre ZIP Partie 1 ou testez d'abord l'exemple en direct.",
      primaryCta: "Ouvrir l'analyseur Apple Music",
      spotifyCta: "Analyseur Spotify",
      youtubeCta: "Analyseur YouTube",
    },
  },
  es: {
    title: "Guía Apple Music Play Activity.csv y ZIP de Privacidad (2026) | Playback Stats",
    h1: "Cómo descargar y analizar Apple Music Play Activity.csv",
    back: "Volver al analizador de Apple Music",
    open: "Abrir privacy.apple.com",
    nextSection: {
      title: "¿Listo para ver tus estadísticas históricas de Apple Music?",
      description:
        "Abre el analizador interactivo con tu ZIP Parte 1 o prueba primero el panel de ejemplo en vivo.",
      primaryCta: "Abrir analizador de Apple Music",
      spotifyCta: "Analizador de Spotify",
      youtubeCta: "Analizador de YouTube",
    },
  },
  ja: {
    title: "Apple Music Play Activity.csv ダウンロード手順＆解析ガイド（2026）| Playback Stats",
    h1: "Apple Music Play Activity.csv の取得方法とローカル解析ガイド",
    back: "Apple Music アナライザーに戻る",
    open: "privacy.apple.com を開く",
    nextSection: {
      title: "生涯の Apple Music 統計を見てみませんか？",
      description:
        "パート 1 の ZIP をそのまま読み込むか、まずはライブサンプルのダッシュボードをお試しください。",
      primaryCta: "Apple Music アナライザーを開く",
      spotifyCta: "Spotify アナライザー",
      youtubeCta: "YouTube アナライザー",
    },
  },
}

export function getAppleMusicGuideContent(locale: Locale = "en"): AppleMusicGuideContent {
  if (locale === "en") return EN_GUIDE
  const loc = LOCALIZED_TITLES[locale]
  return {
    ...EN_GUIDE,
    meta: { ...EN_GUIDE.meta, title: loc.title },
    structuredData: { ...EN_GUIDE.structuredData, headline: loc.h1 },
    hero: {
      ...EN_GUIDE.hero,
      backLabel: loc.back,
      title: loc.h1,
      openPrivacyLabel: loc.open,
    },
    nextSection: loc.nextSection,
  }
}

export function buildAppleMusicGuideMetadata(locale: Locale = "en"): Metadata {
  const content = getAppleMusicGuideContent(locale)
  const canonicalUrl = `${PLAYBACK_STATS_SITE_URL}${localizeAppleMusicGuidePath(locale)}`
  return {
    title: content.meta.title,
    description: content.meta.description,
    alternates: {
      canonical: canonicalUrl,
      languages: getAppleMusicGuideAlternates(),
    },
    openGraph: {
      title: content.meta.title,
      description: content.meta.description,
      url: canonicalUrl,
      siteName: "Playback Stats",
      type: "article",
    },
    twitter: {
      card: "summary_large_image",
      title: content.meta.title,
      description: content.meta.description,
    },
  }
}

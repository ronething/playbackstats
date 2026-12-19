import type { Metadata } from "next"

import { localeNames, type Locale } from "@/lib/i18n"

const baseUrl = "https://playbackstats.com"

export const localizedTikTokGuideLocales = ["de", "fr", "es", "ja"] as const
export type LocalizedTikTokGuideLocale = (typeof localizedTikTokGuideLocales)[number]

export const TIKTOK_GUIDE_SLUG = "how-to-get-tiktok-wrapped" as const

const guideOgLocales: Record<Locale, string> = {
  en: "en_US",
  de: "de_DE",
  fr: "fr_FR",
  es: "es_ES",
  ja: "ja_JP",
}

export function isLocalizedTikTokGuideLocale(
  value: string | null | undefined,
): value is LocalizedTikTokGuideLocale {
  return Boolean(value && (localizedTikTokGuideLocales as readonly string[]).includes(value))
}

export function localizeTikTokGuidePath(locale: Locale): string {
  return isLocalizedTikTokGuideLocale(locale)
    ? `/${locale}/guides/${TIKTOK_GUIDE_SLUG}`
    : `/guides/${TIKTOK_GUIDE_SLUG}`
}

export function getTikTokGuideLanguageAlternates(): Record<string, string> {
  const enUrl = `${baseUrl}/guides/${TIKTOK_GUIDE_SLUG}`
  return {
    en: enUrl,
    ...Object.fromEntries(
      localizedTikTokGuideLocales.map((locale) => [locale, `${baseUrl}/${locale}/guides/${TIKTOK_GUIDE_SLUG}`]),
    ),
    "x-default": enUrl,
  }
}

export function getTikTokGuideAlternateLinks(
  currentLocale: Locale,
): Array<{ locale: Locale; href: string; label: string }> {
  const allLocales: Locale[] = ["en", ...localizedTikTokGuideLocales]
  return allLocales
    .filter((candidate) => candidate !== currentLocale)
    .map((candidate) => ({
      locale: candidate,
      href: localizeTikTokGuidePath(candidate),
      label: localeNames[candidate],
    }))
}

export interface TikTokGuideContent {
  meta: {
    title: string
    description: string
    ogDescription: string
    ogImageAlt: string
  }
  structuredData: {
    headline: string
    description: string
    tiktokBreadcrumbName: string
    pageBreadcrumbName: string
  }
  backLabel: string
  badge: string
  h1Prefix: string
  h1Highlight: string
  h1Suffix: string
  intro: string
  quickAnswerLabel: string
  quickAnswerBody: string
  formatNoticeLabel: string
  formatNoticeBody: string
  openTikTokLabel: string
  seeStepsLabel: string
  tryHeavyLabel: string
  tryLurkerLabel: string
  stepsSection: {
    eyebrow: string
    title: string
    desktopNote: string
    items: Array<{ title: string; description: string }>
  }
  compareSection: {
    eyebrow: string
    title: string
    caption: string
    columns: [string, string, string, string]
    rows: Array<{ dimension: string; jsonExport: string; txtExport: string; inApp: string }>
  }
  multiZipSection: {
    eyebrow: string
    title: string
    body: string
    bullets: [string, string, string]
  }
  privacySection: {
    readEyebrow: string
    readTitle: string
    readItems: string[]
    dropEyebrow: string
    dropTitle: string
    dropItems: string[]
    hackSafetyTitle: string
    hackSafetyBody: string
  }
  faqSection: {
    eyebrow: string
    title: string
    items: Array<{ question: string; answer: string }>
  }
  nextSection: {
    title: string
    body: string
    primaryCta: string
    youtubeCta: string
    spotifyCta: string
  }
}

const EN_GUIDE: TikTokGuideContent = {
  meta: {
    title: "How to Get TikTok Wrapped 2026: Export JSON (Not TXT) & Analyze Privately | Playback Stats",
    description:
      "Step-by-step guide to getting your TikTok Wrapped 2026 on mobile or desktop web. Learn why JSON beats TXT, how to merge multiple ZIPs past 180 days, and why local analysis keeps your account safe.",
    ogDescription:
      "Request TikTok JSON (never TXT), drop the ZIP straight into your browser, and build a private TikTok Wrapped 2026 without uploading your data or logging in.",
    ogImageAlt: "How to Get TikTok Wrapped 2026 JSON Export Guide",
  },
  structuredData: {
    headline: "How to Get TikTok Wrapped 2026 (JSON Export Guide & Safety FAQ)",
    description:
      "Download your official TikTok data in JSON format on mobile or web, avoid the TXT mistake, merge multiple ZIPs beyond 180 days, and generate your TikTok Wrapped locally.",
    tiktokBreadcrumbName: "TikTok Analyzer",
    pageBreadcrumbName: "How to Get TikTok Wrapped",
  },
  backLabel: "TikTok Analyzer",
  badge: "TikTok Wrapped 2026 · Export & Safety Guide",
  h1Prefix: "How to get",
  h1Highlight: "TikTok Wrapped 2026",
  h1Suffix: "(JSON export guide)",
  intro:
    "Still wondering if TikTok Wrapped 2026 is out? TikTok does not ship an official in-app Wrapped like Spotify — but you can generate your full private TikTok Wrapped on mobile or web in minutes using TikTok’s official JSON data download.",
  quickAnswerLabel: "Quick answer",
  quickAnswerBody:
    "Open TikTok Settings and privacy → Account → Download your data (or tiktok.com/setting/download-your-data on web), switch the file format from TXT to JSON, download your ZIP within 4 days, and drop it into Playback Stats locally in your browser.",
  formatNoticeLabel: "Critical rule — pick JSON, NOT TXT:",
  formatNoticeBody:
    "TikTok defaults to TXT on many devices. TXT files translate headings into your app language and break recap tools. Switch to JSON before tapping Request data.",
  openTikTokLabel: "Open TikTok Download Data",
  seeStepsLabel: "See 4-step walkthrough",
  tryHeavyLabel: "Try heavy sample",
  tryLurkerLabel: "Try silent sample",
  stepsSection: {
    eyebrow: "Mobile app & desktop web",
    title: "Download your TikTok JSON data in 4 steps",
    desktopNote:
      "Doing TikTok Wrapped on desktop web? Go straight to tiktok.com/setting/download-your-data — the exact same Request data and Download data tabs work in Chrome, Safari, Firefox, or Edge.",
    items: [
      {
        title: "Open Download your data",
        description:
          "In the TikTok app: tap Profile → Menu (☰) → Settings and privacy → Account → Download your data. On computer web: open tiktok.com/setting/download-your-data while signed in.",
      },
      {
        title: "Choose All data (or Activity) and select JSON",
        description:
          "Under Select data to download, pick All data (or custom-check Activity, Likes and Favorites, Searches, and Comments). Under Select file format, switch from TXT to JSON — this is the #1 mistake people make.",
      },
      {
        title: "Wait for Ready & save the ZIP within 4 days",
        description:
          "Tap Request data. TikTok usually prepares the archive within a few minutes to a few hours and notifies you inside the Download data tab. Save the .zip file before TikTok expires the download link after 4 days.",
      },
      {
        title: "Drop the ZIP directly into Playback Stats",
        description:
          "No need to unzip! Drop the .zip file (or multiple past .zip files to merge past 180 days) into the box above. Playback Stats parses user_data_tiktok.json 100% locally inside your browser tab.",
      },
    ],
  },
  compareSection: {
    eyebrow: "Why format matters",
    title: "TikTok JSON export vs. TXT export vs. In-App Activity",
    caption: "Comparison of TikTok JSON data export, TXT export, and TikTok in-app Watch History",
    columns: ["Feature", "TikTok JSON (.zip)", "TikTok TXT (.zip)", "TikTok In-App History"],
    rows: [
      {
        dimension: "Machine-safe timestamps",
        jsonExport: "Consistent UTC timestamps for exact swipe pace & 24h local clock",
        txtExport: "Language-dependent text headings; breaks parsers",
        inApp: "Visual scroll list only; no stats or export",
      },
      {
        dimension: "64-bit Video IDs (Snowflake)",
        jsonExport: "Clean video URLs so we decode upload dates & rewatch loops locally",
        txtExport: "Unstructured lines; hard to match across likes & posts",
        inApp: "No bulk rewatch counter or age breakdown",
      },
      {
        dimension: "Multi-export merge (>180d)",
        jsonExport: "Drop 2+ JSON ZIPs together to deduplicate into a full-year timeline",
        txtExport: "Not supported",
        inApp: "Capped at recent 180 days",
      },
      {
        dimension: "Works in Playback Stats",
        jsonExport: "Yes — 2026 modernized & legacy schemas auto-detected",
        txtExport: "Rejected with instant JSON switch instructions",
        inApp: "Requires official JSON export first",
      },
    ],
  },
  multiZipSection: {
    eyebrow: "Beat the 180-day cap",
    title: "Merge multiple TikTok ZIP exports into a full-year Wrapped",
    body: "TikTok generally retains only the latest ~180 days of Watch History inside each individual export. If you downloaded an archive earlier this year (or start saving one every 3–6 months), you can select all of them together in Playback Stats.",
    bullets: [
      "Automatic timestamp + video ID deduplication removes overlapping weeks cleanly.",
      "Mix 2026 modernized exports (Your Activity) and older legacy exports (Activity) seamlessly.",
      "Unlock year filters (e.g., 2025 vs. 2026) once your merged exports span multiple calendar years.",
    ],
  },
  privacySection: {
    readEyebrow: "Allowlist fields read locally",
    readTitle: "What Playback Stats reads",
    readItems: [
      "Watch History timestamps & public video links (for swipe pace, sessions, clock, and Snowflake age)",
      "Search terms & timestamps (with a 1-click privacy blur button inside the dashboard)",
      "Likes, comments, shares, and hashtags (adaptive layout switches to Ghost Mode when sparse)",
      "Post dates only (used solely to filter out self-watches from freshest external video stats)",
    ],
    dropEyebrow: "Immediately discarded on read",
    dropTitle: "What is dropped & never stored",
    dropItems: [
      "Direct Messages (DMs) and 2026 Tako AI Chat History are never parsed or displayed",
      "Login History IP addresses, email address, phone number, username, and date of birth",
      "Status List advertising & device IDs (IDFA, GAID, IDFV, UID, DID, Web ID)",
      "Expiring signed TikTok CDN video URLs from your own Posts section",
    ],
    hackSafetyTitle: "Can someone hack your TikTok account from your downloaded data?",
    hackSafetyBody:
      "No — TikTok’s data export does NOT contain your password, 2FA secrets, or active login cookies. Still, the file does include private info like DMs, IPs, and Tako AI chats, so you should NEVER upload it to an untrusted server. Playback Stats processes the ZIP 100% locally in your browser with zero file upload, and our source code is MIT open-source on GitHub.",
  },
  faqSection: {
    eyebrow: "Good to know",
    title: "TikTok Wrapped & JSON Export FAQ",
    items: [
      {
        question: "Is TikTok Wrapped 2026 officially out?",
        answer:
          "No. TikTok still does not publish an official Spotify-style Wrapped inside the app. Generating your recap from TikTok’s official JSON data export is the only way to see total videos watched, swipe pace, peak scroll hours, and search patterns.",
      },
      {
        question: "Can you do TikTok Wrapped on desktop web?",
        answer:
          "Yes. Sign in on desktop at tiktok.com/setting/download-your-data, request a JSON export, download the ZIP when ready, and drop it straight into Playback Stats on the same computer.",
      },
      {
        question: "How long does TikTok take to prepare my data download?",
        answer:
          "Most TikTok JSON exports finish within 5 minutes to a few hours (occasionally up to 1–3 days for very large accounts). Once Ready, TikTok keeps the ZIP available for 4 days.",
      },
      {
        question: "I accidentally downloaded TXT — can I convert it?",
        answer:
          "We do not recommend converting TXT files because TikTok localizes TXT labels and drops reliable structure. Simply go back to Download your data in TikTok, select JSON format, and submit a fresh request.",
      },
      {
        question: "What if I rarely comment or like videos on TikTok?",
        answer:
          "Playback Stats is built for silent scrollers too. Even with 0 comments and 0 shares, your Watch History and Search History still power Swipe Pace, Est. Watch Time, 24-Hour Clock, Snowflake Video Age, Rewatch Loops, and Ghost Mode.",
      },
      {
        question: "Does Playback Stats upload my TikTok ZIP to a server?",
        answer:
          "Never. Archive extraction, JSON allowlist parsing, charts, and DNA Share Card rendering all run strictly inside your browser tab memory. Refreshing or closing the tab clears your dataset.",
      },
    ],
  },
  nextSection: {
    title: "Ready to decode your TikTok watch history?",
    body: "Drop your TikTok JSON .zip (or test both our Heavy Social and Silent Scroller samples) inside Playback Stats — completely private, with zero login.",
    primaryCta: "Open TikTok Analyzer",
    youtubeCta: "YouTube History Analyzer",
    spotifyCta: "Spotify History Analyzer",
  },
}

const DE_GUIDE: TikTokGuideContent = {
  ...EN_GUIDE,
  meta: {
    title: "TikTok Wrapped 2026 bekommen: JSON (nicht TXT) exportieren & lokal auswerten | Playback Stats",
    description:
      "Schritt-für-Schritt-Anleitung für dein TikTok Wrapped 2026 am Handy oder PC. Warum JSON statt TXT Pflicht ist, wie Multi-ZIP über 180 Tage hinaus funktioniert und warum dein Account sicher bleibt.",
    ogDescription:
      "TikTok JSON (kein TXT) anfordern, ZIP direkt im Browser ablegen und TikTok Wrapped 2026 ohne Login oder Server-Upload erstellen.",
    ogImageAlt: "Anleitung für TikTok Wrapped 2026 JSON-Export",
  },
  structuredData: {
    headline: "TikTok Wrapped 2026 erstellen: JSON-Export-Anleitung & Sicherheits-FAQ",
    description:
      "Lade deine offiziellen TikTok-Daten als JSON herunter, vermeide den TXT-Fehler, kombiniere mehrere ZIPs und analysiere alles lokal im Browser.",
    tiktokBreadcrumbName: "TikTok Analyzer",
    pageBreadcrumbName: "TikTok Wrapped Anleitung",
  },
  backLabel: "TikTok Analyzer",
  badge: "TikTok Wrapped 2026 · Export- & Sicherheitsguide",
  h1Prefix: "So bekommst du dein",
  h1Highlight: "TikTok Wrapped 2026",
  h1Suffix: "(JSON-Anleitung)",
  intro:
    "TikTok bietet weiterhin kein offizielles Jahres-Wrapped in der App. Mit deinem offiziellen TikTok-JSON-Datenexport erstellst du dein komplettes TikTok Wrapped 2026 in wenigen Minuten direkt im Browser – sicher und ohne Upload.",
  quickAnswerLabel: "Kurzantwort",
  quickAnswerBody:
    "Öffne in TikTok Einstellungen und Datenschutz → Konto → Deine Daten herunterladen (oder tiktok.com/setting/download-your-data am PC), wechsle das Dateiformat von TXT auf JSON, lade die ZIP innerhalb von 4 Tagen herunter und ziehe sie lokal in Playback Stats.",
  formatNoticeLabel: "Wichtigste Regel – JSON statt TXT wählen:",
  formatNoticeBody:
    "TikTok wählt oft standardmäßig TXT. TXT ändert Überschriften je nach Sprache und funktioniert nicht zuverlässig. Vor „Daten anfordern“ unbedingt auf JSON umstellen.",
  openTikTokLabel: "TikTok-Datenexport öffnen",
  seeStepsLabel: "4-Schritte-Anleitung ansehen",
  tryHeavyLabel: "Social-Beispiel testen",
  tryLurkerLabel: "Silent-Scroller-Beispiel",
  nextSection: {
    title: "Bereit für deinen TikTok-Wiedergabeverlauf?",
    body: "Ziehe deine TikTok-JSON-.zip-Datei lokal in Playback Stats oder teste beide Beispiel-Datensätze ohne Login.",
    primaryCta: "TikTok Analyzer öffnen",
    youtubeCta: "YouTube Analyzer",
    spotifyCta: "Spotify Analyzer",
  },
}

const FR_GUIDE: TikTokGuideContent = {
  ...EN_GUIDE,
  meta: {
    title: "Comment avoir son Wrapped TikTok 2026 : export JSON (pas TXT) & analyse privée | Playback Stats",
    description:
      "Guide étape par étape pour obtenir votre Wrapped TikTok 2026 sur mobile ou PC. Pourquoi choisir JSON plutôt que TXT, fusionner plusieurs ZIP au-delà de 180 jours et protéger votre compte.",
    ogDescription:
      "Téléchargez votre export TikTok en JSON (et non TXT), déposez le ZIP dans votre navigateur et créez votre Wrapped TikTok 2026 sans envoi serveur.",
    ogImageAlt: "Guide Wrapped TikTok 2026 export JSON",
  },
  structuredData: {
    headline: "Comment obtenir son Wrapped TikTok 2026 (guide JSON & sécurité)",
    description:
      "Téléchargez vos données officielles TikTok au format JSON sur mobile ou web, évitez le piège TXT et générez votre Wrapped TikTok 100 % en local.",
    tiktokBreadcrumbName: "Analyseur TikTok",
    pageBreadcrumbName: "Comment avoir son Wrapped TikTok",
  },
  backLabel: "Analyseur TikTok",
  badge: "Wrapped TikTok 2026 · Guide d’export & sécurité",
  h1Prefix: "Comment obtenir votre",
  h1Highlight: "Wrapped TikTok 2026",
  h1Suffix: "(guide JSON)",
  intro:
    "Vous vous demandez si un Wrapped TikTok 2026 officiel est disponible ? TikTok ne propose toujours pas de récapitulatif annuel natif, mais votre export JSON officiel permet de créer un Wrapped TikTok complet sur mobile ou ordinateur en quelques minutes.",
  quickAnswerLabel: "Réponse rapide",
  quickAnswerBody:
    "Ouvrez TikTok → Paramètres et confidentialité → Compte → Télécharger vos données (ou tiktok.com/setting/download-your-data sur web), changez le format de TXT à JSON, téléchargez le ZIP sous 4 jours puis déposez-le localement dans Playback Stats.",
  formatNoticeLabel: "Point essentiel — choisissez JSON, jamais TXT :",
  formatNoticeBody:
    "Le format TXT change selon la langue de l’application et ne peut pas être analysé proprement. Sélectionnez JSON avant de demander votre archive.",
  openTikTokLabel: "Ouvrir le téléchargement TikTok",
  seeStepsLabel: "Voir les 4 étapes",
  tryHeavyLabel: "Exemple actif",
  tryLurkerLabel: "Exemple discret",
  nextSection: {
    title: "Prêt à explorer votre historique TikTok ?",
    body: "Déposez votre archive JSON TikTok localement ou testez nos deux exemples interactifs sans connexion.",
    primaryCta: "Ouvrir l’analyseur TikTok",
    youtubeCta: "Analyseur YouTube",
    spotifyCta: "Analyseur Spotify",
  },
}

const ES_GUIDE: TikTokGuideContent = {
  ...EN_GUIDE,
  meta: {
    title: "Cómo hacer tu TikTok Wrapped 2026: exportar JSON (no TXT) y analizar en privado | Playback Stats",
    description:
      "Guía paso a paso para obtener tu TikTok Wrapped 2026 en móvil o PC. Por qué elegir JSON en lugar de TXT, cómo unir varios ZIP para superar los 180 días y por qué es 100 % seguro.",
    ogDescription:
      "Solicita tu archivo oficial de TikTok en formato JSON (no TXT), arrastra el ZIP a tu navegador y genera tu TikTok Wrapped 2026 sin subir archivos.",
    ogImageAlt: "Guía cómo obtener TikTok Wrapped 2026 JSON",
  },
  structuredData: {
    headline: "Cómo obtener tu TikTok Wrapped 2026 (guía JSON y seguridad)",
    description:
      "Descarga tus datos oficiales de TikTok en formato JSON desde el móvil o la web, evita el error de TXT y analiza tu historial localmente.",
    tiktokBreadcrumbName: "Analizador de TikTok",
    pageBreadcrumbName: "Cómo obtener TikTok Wrapped",
  },
  backLabel: "Analizador de TikTok",
  badge: "TikTok Wrapped 2026 · Guía JSON y seguridad",
  h1Prefix: "Cómo sacar tu",
  h1Highlight: "TikTok Wrapped 2026",
  h1Suffix: "(guía JSON)",
  intro:
    "¿Te preguntas si va a haber un TikTok Wrapped 2026 oficial? TikTok todavía no incluye un resumen anual oficial en la app, pero puedes crear tu TikTok Wrapped completo desde el móvil o PC usando tu descarga oficial en formato JSON.",
  quickAnswerLabel: "Respuesta rápida",
  quickAnswerBody:
    "Entra en TikTok → Ajustes y privacidad → Cuenta → Descargar tus datos (o tiktok.com/setting/download-your-data en la web), cambia el formato de TXT a JSON, descarga el ZIP en un plazo de 4 días y súbelo localmente en Playback Stats.",
  formatNoticeLabel: "Regla clave — elige JSON, NO TXT:",
  formatNoticeBody:
    "El formato TXT cambia sus títulos según el idioma y rompe el análisis. Selecciona siempre JSON antes de pulsar Solicitar datos.",
  openTikTokLabel: "Abrir descarga de TikTok",
  seeStepsLabel: "Ver guía en 4 pasos",
  tryHeavyLabel: "Probar ejemplo activo",
  tryLurkerLabel: "Probar ejemplo silencioso",
  nextSection: {
    title: "¿Listo para analizar tu historial de TikTok?",
    body: "Arrastra tu archivo JSON .zip de TikTok o prueba nuestros dos ejemplos locales sin iniciar sesión.",
    primaryCta: "Abrir analizador de TikTok",
    youtubeCta: "Analizador de YouTube",
    spotifyCta: "Analizador de Spotify",
  },
}

const JA_GUIDE: TikTokGuideContent = {
  ...EN_GUIDE,
  meta: {
    title: "TikTok Wrapped 2026 のやり方：JSON形式の取得手順と安全性ガイド | Playback Stats",
    description:
      "スマホ・PCから TikTok Wrapped 2026 を作る完全ガイド。TXTではなくJSONを選ぶ理由、複数ZIPマージで180日制限を超えるコツ、アカウント乗っ取りの心配がない理由を解説。",
    ogDescription:
      "TikTok公式データをJSON形式でダウンロードし、ブラウザ内で安全にローカル解析する手順をわかりやすく解説。",
    ogImageAlt: "TikTok Wrapped 2026 JSON 取得ガイド",
  },
  structuredData: {
    headline: "TikTok Wrapped 2026 の作り方（JSON取得手順・安全性FAQ）",
    description:
      "スマホまたはPCからTikTok公式データをJSON形式で取得し、TXT形式の落とし穴を避けて完全ローカルでTikTok Wrappedを作成する方法。",
    tiktokBreadcrumbName: "TikTok アナライザー",
    pageBreadcrumbName: "TikTok Wrapped のやり方",
  },
  backLabel: "TikTok アナライザー",
  badge: "TikTok Wrapped 2026 · JSON取得＆安全ガイド",
  h1Prefix: "",
  h1Highlight: "TikTok Wrapped 2026",
  h1Suffix: "のやり方（JSON取得ガイド）",
  intro:
    "TikTok公式の年間まとめ（TikTok Wrapped 2026）はアプリ内にはまだありませんが、TikTok公式のデータダウンロード機能でJSON形式のZIPを取得すれば、スマホでもPCでも数分で安全に作成できます。",
  quickAnswerLabel: "最短まとめ",
  quickAnswerBody:
    "TikTokの「設定とプライバシー → アカウント → データをダウンロード」（PCは tiktok.com/setting/download-your-data）を開き、ファイル形式を TXT から JSON に切り替えて申請。4日以内にZIPを保存して、Playback Stats にドロップすればブラウザ内で即解析されます。",
  formatNoticeLabel: "最重要ポイント — 必ず TXT ではなく JSON を選択：",
  formatNoticeBody:
    "初期設定の TXT 形式は言語によって見出しが変わり解析できません。必ず「JSON」に切り替えてから申請してください。",
  openTikTokLabel: "TikTok データダウンロードを開く",
  seeStepsLabel: "4ステップ手順を見る",
  tryHeavyLabel: "ヘビー例を試す",
  tryLurkerLabel: "見る専例を試す",
  nextSection: {
    title: "TikTok の視聴履歴を今すぐローカル解析",
    body: "取得した TikTok JSON .zip をドロップするか、2種類のサンプル（ヘビー／見る専）で画面をすぐ体験できます。",
    primaryCta: "TikTok アナライザーを開く",
    youtubeCta: "YouTube アナライザー",
    spotifyCta: "Spotify アナライザー",
  },
}

const GUIDE_CONTENT_BY_LOCALE: Record<Locale, TikTokGuideContent> = {
  en: EN_GUIDE,
  de: DE_GUIDE,
  fr: FR_GUIDE,
  es: ES_GUIDE,
  ja: JA_GUIDE,
}

export function getTikTokGuideContent(locale: Locale = "en"): TikTokGuideContent {
  return GUIDE_CONTENT_BY_LOCALE[locale] ?? EN_GUIDE
}

export function buildTikTokGuideMetadata(locale: Locale): Metadata {
  const content = getTikTokGuideContent(locale)
  const canonical = `${baseUrl}${localizeTikTokGuidePath(locale)}`
  const allLocales: Locale[] = ["en", "de", "fr", "es", "ja"]

  return {
    title: content.meta.title,
    description: content.meta.description,
    alternates: {
      canonical,
      languages: getTikTokGuideLanguageAlternates(),
    },
    openGraph: {
      type: "article",
      url: canonical,
      siteName: "Playback Stats",
      locale: guideOgLocales[locale],
      alternateLocale: allLocales.filter((l) => l !== locale).map((l) => guideOgLocales[l]),
      title: content.meta.title,
      description: content.meta.ogDescription,
      images: [{ url: "/og-youtube.jpg", width: 1200, height: 630, alt: content.meta.ogImageAlt }],
    },
    twitter: {
      card: "summary_large_image",
      title: content.meta.title,
      description: content.meta.ogDescription,
      images: ["/og-youtube.jpg"],
    },
    robots: {
      index: true,
      follow: true,
    },
  }
}

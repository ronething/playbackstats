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
    title: "How to Get TikTok Wrapped 2026: Export JSON or TXT ZIP & Analyze Privately | Playback Stats",
    description:
      "Step-by-step guide to getting your TikTok Wrapped 2026 on mobile or desktop web. Supports both JSON and standard TXT ZIPs locally, multi-ZIP merge past 180 days, and zero server uploads.",
    ogDescription:
      "Download your official TikTok data (JSON recommended, TXT ZIP also supported), drop the ZIP straight into your browser, and build a private TikTok Wrapped 2026 without logging in.",
    ogImageAlt: "How to Get TikTok Wrapped 2026 Export Guide",
  },
  structuredData: {
    headline: "How to Get TikTok Wrapped 2026 (JSON & TXT Export Guide & Safety FAQ)",
    description:
      "Download your official TikTok data in JSON or TXT format on mobile or web, merge multiple ZIPs beyond 180 days, and generate your TikTok Wrapped 100% locally.",
    tiktokBreadcrumbName: "TikTok Analyzer",
    pageBreadcrumbName: "How to Get TikTok Wrapped",
  },
  backLabel: "TikTok Analyzer",
  badge: "TikTok Wrapped 2026 · Export & Safety Guide",
  h1Prefix: "How to get",
  h1Highlight: "TikTok Wrapped 2026",
  h1Suffix: "(JSON & TXT export guide)",
  intro:
    "Still wondering if TikTok Wrapped 2026 is out? TikTok does not ship an official in-app Wrapped like Spotify — but you can generate your full private TikTok Wrapped on mobile or web in minutes using TikTok’s official data download (both JSON and standard TXT ZIPs work locally).",
  quickAnswerLabel: "Quick answer",
  quickAnswerBody:
    "Open TikTok Settings and privacy → Account → Download your data (or tiktok.com/setting/download-your-data on web), choose JSON (recommended for the richest stats — already have a TXT ZIP? You can drop it right in too), download your ZIP within 4 days, and drop the whole ZIP into Playback Stats locally.",
  formatNoticeLabel: "JSON recommended — TXT ZIPs supported too:",
  formatNoticeBody:
    "New request? Pick JSON for the cleanest timestamps and multi-ZIP merge. Already downloaded a TXT ZIP from TikTok? Don’t re-request — drop the full .zip file directly (no need to unzip single .txt files).",
  openTikTokLabel: "Open TikTok Download Data",
  seeStepsLabel: "See 4-step walkthrough",
  tryHeavyLabel: "Try heavy sample",
  tryLurkerLabel: "Try silent sample",
  stepsSection: {
    eyebrow: "Mobile app & desktop web",
    title: "Download your TikTok data ZIP in 4 steps",
    desktopNote:
      "Doing TikTok Wrapped on desktop web? Go straight to tiktok.com/setting/download-your-data — the exact same Request data and Download data tabs work in Chrome, Safari, Firefox, or Edge.",
    items: [
      {
        title: "Open Download your data",
        description:
          "In the TikTok app: tap Profile → Menu (☰) → Settings and privacy → Account → Download your data. On computer web: open tiktok.com/setting/download-your-data while signed in.",
      },
      {
        title: "Choose All data (or Activity) and pick JSON",
        description:
          "Under Select data to download, pick All data (or custom-check Activity, Likes and Favorites, Searches, and Comments). Under Select file format, JSON gives the richest coverage — though standard TikTok TXT ZIP exports also parse locally.",
      },
      {
        title: "Wait for Ready & save the ZIP within 4 days",
        description:
          "Tap Request data. TikTok usually prepares the archive within a few minutes to a few hours and notifies you inside the Download data tab. Save the .zip file before TikTok expires the download link after 4 days.",
      },
      {
        title: "Drop the full ZIP directly into Playback Stats",
        description:
          "No need to unzip! Drop the whole .zip file (JSON or TXT — or multiple past .zip files to merge past 180 days) into the box above. Playback Stats parses your history 100% locally inside your browser tab.",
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
        txtExport: "Supported locally in Playback Stats; occasional regional layout differences",
        inApp: "Visual scroll list only; no stats or export",
      },
      {
        dimension: "64-bit Video IDs (Snowflake)",
        jsonExport: "Clean video URLs so we decode upload dates & rewatch loops locally",
        txtExport: "Decoded from Watch History.txt links inside your full ZIP",
        inApp: "No bulk rewatch counter or age breakdown",
      },
      {
        dimension: "Multi-export merge (>180d)",
        jsonExport: "Drop 2+ ZIPs together to deduplicate into a full-year timeline",
        txtExport: "Works when merged with JSON or TXT ZIPs containing watch history",
        inApp: "Capped at recent 180 days",
      },
      {
        dimension: "Works in Playback Stats",
        jsonExport: "Best choice — 2026 modernized & legacy schemas auto-detected",
        txtExport: "Yes — upload the full TXT .zip (or Watch History.txt) directly",
        inApp: "Requires official TikTok data export first",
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
        question: "I already downloaded TXT — will it work?",
        answer:
          "Yes! Drop your full TikTok TXT .zip archive (or your Watch History.txt file) directly into Playback Stats — our browser parser supports standard TikTok TXT exports locally while still skipping private DMs and IPs. For brand-new requests, we still recommend picking JSON for the cleanest field coverage.",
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
    title: "TikTok Wrapped 2026 bekommen: JSON & TXT ZIP exportieren & lokal auswerten | Playback Stats",
    description:
      "Schritt-für-Schritt-Anleitung für dein TikTok Wrapped 2026 am Handy oder PC. Unterstützt JSON- und Standard-TXT-ZIPs lokal, Multi-ZIP über 180 Tage hinaus und ohne Server-Upload.",
    ogDescription:
      "TikTok JSON (oder vorhandenes TXT-ZIP) direkt im Browser ablegen und TikTok Wrapped 2026 ohne Login oder Server-Upload erstellen.",
    ogImageAlt: "Anleitung für TikTok Wrapped 2026 Export",
  },
  structuredData: {
    headline: "TikTok Wrapped 2026 erstellen: JSON- & TXT-Export-Anleitung & Sicherheits-FAQ",
    description:
      "Lade deine offiziellen TikTok-Daten als JSON oder TXT-ZIP herunter, kombiniere mehrere ZIPs und analysiere alles lokal im Browser.",
    tiktokBreadcrumbName: "TikTok Analyzer",
    pageBreadcrumbName: "TikTok Wrapped Anleitung",
  },
  backLabel: "TikTok Analyzer",
  badge: "TikTok Wrapped 2026 · Export- & Sicherheitsguide",
  h1Prefix: "So bekommst du dein",
  h1Highlight: "TikTok Wrapped 2026",
  h1Suffix: "(JSON- & TXT-Anleitung)",
  intro:
    "TikTok bietet weiterhin kein offizielles Jahres-Wrapped in der App. Mit deinem offiziellen TikTok-Datenexport (JSON empfohlen, Standard-TXT-ZIP ebenfalls lokal unterstützt) erstellst du dein komplettes TikTok Wrapped 2026 in wenigen Minuten direkt im Browser.",
  quickAnswerLabel: "Kurzantwort",
  quickAnswerBody:
    "Öffne in TikTok Einstellungen und Datenschutz → Konto → Deine Daten herunterladen (oder tiktok.com/setting/download-your-data am PC), wähle idealerweise JSON (bereits ein TXT-ZIP heruntergeladen? Einfach komplett hineinziehen!), lade die ZIP innerhalb von 4 Tagen herunter und ziehe sie lokal in Playback Stats.",
  formatNoticeLabel: "JSON empfohlen – TXT-ZIP funktioniert auch:",
  formatNoticeBody:
    "Bei neuer Anfrage empfehlen wir JSON für die vollständigsten Felder. Du hast schon ein TXT-ZIP von TikTok? Lade einfach das komplette .zip hoch (nicht in einzelne .txt-Dateien entpacken).",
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
    title: "Comment avoir son Wrapped TikTok 2026 : export JSON ou TXT ZIP & analyse privée | Playback Stats",
    description:
      "Guide étape par étape pour obtenir votre Wrapped TikTok 2026 sur mobile ou PC. Compatible JSON et ZIP TXT standards en local, fusion multi-ZIP au-delà de 180 jours et sans envoi serveur.",
    ogDescription:
      "Téléchargez votre export TikTok en JSON (ou utilisez directement votre ZIP TXT déjà téléchargé) et créez votre Wrapped TikTok 2026 100 % en local.",
    ogImageAlt: "Guide Wrapped TikTok 2026 export JSON et TXT",
  },
  structuredData: {
    headline: "Comment obtenir son Wrapped TikTok 2026 (guide JSON & TXT et sécurité)",
    description:
      "Téléchargez vos données officielles TikTok au format JSON ou ZIP TXT sur mobile ou web et générez votre Wrapped TikTok 100 % en local.",
    tiktokBreadcrumbName: "Analyseur TikTok",
    pageBreadcrumbName: "Comment avoir son Wrapped TikTok",
  },
  backLabel: "Analyseur TikTok",
  badge: "Wrapped TikTok 2026 · Guide d’export & sécurité",
  h1Prefix: "Comment obtenir votre",
  h1Highlight: "Wrapped TikTok 2026",
  h1Suffix: "(guide JSON & TXT)",
  intro:
    "Vous vous demandez si un Wrapped TikTok 2026 officiel est disponible ? TikTok ne propose toujours pas de récapitulatif annuel natif, mais votre export officiel (JSON recommandé, ZIP TXT standard également supporté) permet de créer votre Wrapped TikTok en quelques minutes.",
  quickAnswerLabel: "Réponse rapide",
  quickAnswerBody:
    "Ouvrez TikTok → Paramètres et confidentialité → Compte → Télécharger vos données (ou tiktok.com/setting/download-your-data sur web), choisissez JSON de préférence (ou importez directement votre ZIP TXT existant), téléchargez le ZIP sous 4 jours puis déposez-le localement dans Playback Stats.",
  formatNoticeLabel: "JSON recommandé — ZIP TXT aussi compatible :",
  formatNoticeBody:
    "Pour une nouvelle demande, choisissez JSON afin d’obtenir les statistiques les plus complètes. Vous avez déjà un ZIP TXT ? Déposez directement le fichier .zip complet sans le décompresser.",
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
    title: "Cómo hacer tu TikTok Wrapped 2026: exportar JSON o ZIP TXT y analizar en privado | Playback Stats",
    description:
      "Guía paso a paso para obtener tu TikTok Wrapped 2026 en móvil o PC. Compatible con ZIP JSON y TXT estándar en local, unión de varios ZIP y 100 % privado.",
    ogDescription:
      "Descarga tus datos oficiales de TikTok en JSON (o sube directamente tu ZIP TXT ya descargado) y genera tu TikTok Wrapped 2026 sin subir archivos.",
    ogImageAlt: "Guía cómo obtener TikTok Wrapped 2026 JSON y TXT",
  },
  structuredData: {
    headline: "Cómo obtener tu TikTok Wrapped 2026 (guía JSON y TXT y seguridad)",
    description:
      "Descarga tus datos oficiales de TikTok en formato JSON o ZIP TXT desde el móvil o la web y analiza tu historial localmente.",
    tiktokBreadcrumbName: "Analizador de TikTok",
    pageBreadcrumbName: "Cómo obtener TikTok Wrapped",
  },
  backLabel: "Analizador de TikTok",
  badge: "TikTok Wrapped 2026 · Guía de exportación y seguridad",
  h1Prefix: "Cómo sacar tu",
  h1Highlight: "TikTok Wrapped 2026",
  h1Suffix: "(guía JSON y TXT)",
  intro:
    "¿Te preguntas si va a haber un TikTok Wrapped 2026 oficial? TikTok todavía no incluye un resumen anual oficial en la app, pero puedes crear tu TikTok Wrapped completo desde el móvil o PC con tu descarga oficial (JSON recomendado y ZIP TXT estándar también compatible).",
  quickAnswerLabel: "Respuesta rápida",
  quickAnswerBody:
    "Entra en TikTok → Ajustes y privacidad → Cuenta → Descargar tus datos (o tiktok.com/setting/download-your-data en la web), elige JSON preferiblemente (si ya bajaste un ZIP TXT, súbelo directo), descarga el ZIP en 4 días y súbelo completo en Playback Stats.",
  formatNoticeLabel: "JSON recomendado — ZIP TXT también funciona:",
  formatNoticeBody:
    "Si haces una solicitud nueva, elige JSON para obtener todos los campos. ¿Ya descargaste un archivo TXT? Sube el archivo .zip completo sin descomprimir.",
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
    title: "TikTok Wrapped 2026 のやり方：JSON・TXT ZIP取得手順と安全性ガイド | Playback Stats",
    description:
      "スマホ・PCから TikTok Wrapped 2026 を作る完全ガイド。JSON形式（推奨）と標準TXT形式ZIPの両方をブラウザ内でローカル解析、複数ZIPマージや安全性まで詳しく解説。",
    ogDescription:
      "TikTok公式データ（JSON推奨・TXT ZIPも対応）をダウンロードし、ブラウザ内で安全にローカル解析する手順をわかりやすく解説。",
    ogImageAlt: "TikTok Wrapped 2026 エクスポート取得ガイド",
  },
  structuredData: {
    headline: "TikTok Wrapped 2026 の作り方（JSON・TXT取得手順・安全性FAQ）",
    description:
      "スマホまたはPCからTikTok公式データ（JSON推奨・TXT ZIP対応）を取得し、完全ローカルでTikTok Wrappedを作成する方法。",
    tiktokBreadcrumbName: "TikTok アナライザー",
    pageBreadcrumbName: "TikTok Wrapped のやり方",
  },
  backLabel: "TikTok アナライザー",
  badge: "TikTok Wrapped 2026 · データ取得＆安全ガイド",
  h1Prefix: "",
  h1Highlight: "TikTok Wrapped 2026",
  h1Suffix: "のやり方（JSON・TXT対応ガイド）",
  intro:
    "TikTok公式の年間まとめ（TikTok Wrapped 2026）はアプリ内にはまだありませんが、TikTok公式のデータダウンロード機能（JSON形式推奨・標準TXT形式ZIPにも対応）を使えば、スマホでもPCでも数分で安全に作成できます。",
  quickAnswerLabel: "最短まとめ",
  quickAnswerBody:
    "TikTokの「設定とプライバシー → アカウント → データをダウンロード」（PCは tiktok.com/setting/download-your-data）を開き、JSON形式で申請（すでにTXT形式のZIPをお持ちの場合もそのまま解析できます）。4日以内にZIPを保存して、解凍せずに Playback Stats にドロップすれば即解析されます。",
  formatNoticeLabel: "JSON 推奨（TXT 形式の ZIP にも対応）：",
  formatNoticeBody:
    "これから新規申請する場合は最も精度が高い JSON 形式がおすすめです。すでに TXT 形式でダウンロード済みの場合は、解凍せずそのまま .zip ファイル全体を読み込んでください。",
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
      images: [{ url: "/og-tiktok.jpg", width: 1200, height: 630, alt: content.meta.ogImageAlt }],
    },
    twitter: {
      card: "summary_large_image",
      title: content.meta.title,
      description: content.meta.ogDescription,
      images: ["/og-tiktok.jpg"],
    },
    robots: {
      index: true,
      follow: true,
    },
  }
}

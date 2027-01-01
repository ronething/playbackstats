import type { Metadata } from "next"

import type { Locale } from "@/lib/i18n"

const baseUrl = "https://playbackstats.com"

export const localizedTikTokLocales = ["de", "fr", "es", "ja"] as const
export type LocalizedTikTokLocale = (typeof localizedTikTokLocales)[number]

const tikTokOgLocales: Record<Locale, string> = {
  en: "en_US",
  de: "de_DE",
  fr: "fr_FR",
  es: "es_ES",
  ja: "ja_JP",
}

export function isLocalizedTikTokLocale(value: string | null | undefined): value is LocalizedTikTokLocale {
  return Boolean(value && (localizedTikTokLocales as readonly string[]).includes(value))
}

export function localizeTikTokPath(locale: Locale): string {
  return isLocalizedTikTokLocale(locale) ? `/${locale}/tiktok` : "/tiktok"
}

export function getTikTokLanguageAlternates(): Record<string, string> {
  const enUrl = `${baseUrl}/tiktok`
  return {
    en: enUrl,
    ...Object.fromEntries(localizedTikTokLocales.map((locale) => [locale, `${baseUrl}/${locale}/tiktok`])),
    "x-default": enUrl,
  }
}

export interface TikTokLocaleContent {
  meta: {
    appName: string
    title: string
    description: string
    socialDescription: string
    ogImageAlt: string
  }
  hero: {
    badge: string
    titleLead: string
    titleHighlight: string
    titleTail: string
    description: string
    tryHeavySample: string
    tryLurkerSample: string
    exportGuideCta: string
    trustPills: [string, string, string]
    promises: Array<{ title: string; detail: string }>
  }
  upload: {
    dropTitle: string
    dropSubtitle: string
    selectFiles: string
    tryHeavy: string
    tryLurker: string
    multiZipNote: string
    privacyNote: string
    txtErrorCta: string
    stages: {
      reading_files: string
      extracting_zip: string
      parsing_json: string
      merging_records: string
      analyzing: string
    }
  }
  dashboard: {
    sampleBannerHeavy: string
    sampleBannerLurker: string
    switchHeavy: string
    switchLurker: string
    uploadOwn: string
    playStory: string
    allTime: string
    last12Months: string
    verifiedBadge: string
    estBadgePrefix: string
    localTimeBadge: string
    kpiWatched: string
    kpiEstTime: string
    kpiSwipePace: string
    kpiPeakHour: string
    cutoffLabel: string
    swipeTitle: string
    swipeSub: string
    sessionsTitle: string
    sessionsSub: string
    clockTitle: string
    clockSub: string
    calendarTitle: string
    calendarSub: string
    searchTitle: string
    searchBlurOn: string
    searchBlurOff: string
    snowflakeTitle: string
    snowflakeSub: string
    adaptiveSocialTitle: string
    adaptiveSilentTitle: string
    rewatchesTitle: string
    rewatchesSub: string
    viewOnTikTok: string
    shareStudioTitle: string
    shareStudioSub: string
    hideTotalsOn: string
    hideTotalsOff: string
    csvTitle: string
    csvSub: string
    resetLabel: string
  }
  discoveries: {
    eyebrow: string
    title: string
    description: string
    items: Array<{ title: string; description: string }>
  }
  method: {
    eyebrow: string
    title: string
    description: string
    details: Array<{ title: string; description: string }>
    honestyNote: string
  }
  exportSection: {
    eyebrow: string
    title: string
    description: string
    openTikTokLabel: string
    guideLinkLabel: string
    steps: Array<{ step: string; title: string; detail: string }>
  }
  faq: {
    eyebrow: string
    title: string
    items: Array<{ question: string; answer: string }>
  }
}

const EN_CONTENT: TikTokLocaleContent = {
  meta: {
    appName: "TikTok Wrapped & Watch History Analyzer",
    title: "TikTok Wrapped 2026 & Watch History Analyzer (Private, No Login) | Playback Stats",
    description:
      "Turn your official TikTok JSON export into a private TikTok Wrapped 2026 inside your browser. Decode swipe pace, estimated watch hours, 24-hour scroll clock, search rabbit holes, and video age with zero server upload.",
    socialDescription:
      "Analyze your official TikTok JSON export 100% locally in your browser. Explore swipe pace, estimated watch hours, late-night peaks, search themes, and shareable TikTok DNA cards.",
    ogImageAlt: "Playback Stats TikTok Wrapped and Watch History Analyzer",
  },
  hero: {
    badge: "TikTok Wrapped 2026 · 100% Browser-Local",
    titleLead: "Decode your",
    titleHighlight: "TikTok watch history",
    titleTail: ", swipe pace & scroll clock.",
    description:
      "Drop your official TikTok JSON .zip (or merge multiple exports to go beyond TikTok’s ~180-day watch window). Parsed completely locally in your browser — DMs, Tako AI chats, login IPs, and device IDs are dropped immediately.",
    tryHeavySample: "Try heavy social sample",
    tryLurkerSample: "Try silent scroller sample",
    exportGuideCta: "How to export TikTok JSON",
    trustPills: [
      "Zero login · Zero file upload",
      "2026 & legacy JSON auto-detected",
      "Multi-ZIP merge deduplication",
    ],
    promises: [
      {
        title: "Honest watch time + verified swipe pace",
        detail: "Clear Est. session math (3m / 5m / 10m cutoff) paired with exact timestamp-verified swipe speed.",
      },
      {
        title: "Adaptive for lurkers & power commenters",
        detail: "Zero comments? The dashboard adapts into Ghost Mode instead of showing empty broken charts.",
      },
      {
        title: "Strict privacy allowlist (MIT open source)",
        detail: "Direct Messages, Tako AI chats, IPs, and IDFA/GAID device identifiers are discarded on read.",
      },
    ],
  },
  upload: {
    dropTitle: "Drop your TikTok JSON .zip or user_data_tiktok.json",
    dropSubtitle: "Select one or multiple TikTok JSON exports to merge across time windows. Everything stays in this tab.",
    selectFiles: "Choose TikTok ZIP / JSON",
    tryHeavy: "Heavy Social Sample",
    tryLurker: "Silent Scroller Sample",
    multiZipNote: "Multi-ZIP merge supported · JSON recommended for fullest data, standard TXT exports parsed locally too",
    privacyNote: "100% client-side in your browser · No TikTok login · Strict PII allowlist",
    txtErrorCta: "See the JSON vs. TXT export guide",
    stages: {
      reading_files: "Reading selected file(s) locally…",
      extracting_zip: "Extracting user_data_tiktok.json in browser…",
      parsing_json: "Allowlist-parsing activity & dropping PII…",
      merging_records: "Deduplicating & merging exports…",
      analyzing: "Computing swipe pace, sessions & Snowflake IDs…",
    },
  },
  dashboard: {
    sampleBannerHeavy: "Viewing Heavy Social sample (2 merged exports, rich Comment & Emoji DNA).",
    sampleBannerLurker: "Viewing Silent Scroller sample (0 comments — showcasing Adaptive Ghost Mode).",
    switchHeavy: "Heavy Social sample",
    switchLurker: "Silent Scroller sample",
    uploadOwn: "Analyze your own TikTok ZIP",
    playStory: "Play 7-Slide Story Recap",
    allTime: "All time",
    last12Months: "Latest 12m",
    verifiedBadge: "Verified",
    estBadgePrefix: "Est.",
    localTimeBadge: "Local time",
    kpiWatched: "Videos Watched",
    kpiEstTime: "Est. Watch Time",
    kpiSwipePace: "Median Swipe Pace",
    kpiPeakHour: "Peak & Night Owl",
    cutoffLabel: "Session cutoff",
    swipeTitle: "Swipe Pace & Attention Span",
    swipeSub: "Exact intervals between consecutive watch timestamps inside active sessions (1–180s).",
    sessionsTitle: "Top 5 Longest Binge Sessions",
    sessionsSub: "Continuous scroll marathons grouped by your chosen inactivity cutoff.",
    clockTitle: "24-Hour Scroll Rhythm",
    clockSub: "Converted from raw TikTok UTC timestamps into your local clock.",
    calendarTitle: "Activity Heatmap & Streak",
    calendarSub: "Daily scroll volume and weekday cadence across your exported span.",
    searchTitle: "Search Rabbit Holes",
    searchBlurOn: "Hide queries",
    searchBlurOff: "Show queries",
    snowflakeTitle: "Video Age via 64-Bit Snowflake ID",
    snowflakeSub: "Decoded purely from video IDs locally using BigInt — zero external API calls.",
    adaptiveSocialTitle: "Comment & Emoji DNA",
    adaptiveSilentTitle: "Ghost Mode · Silent Scroller",
    rewatchesTitle: "Most Rewatched TikToks",
    rewatchesSub: "Videos that showed up in your watch history more than once.",
    viewOnTikTok: "Open on TikTok",
    shareStudioTitle: "TikTok DNA Share Card Studio",
    shareStudioSub: "Generate high-resolution 4:5 or 9:16 PNG cards locally — free Poster or Recap Plus themes.",
    hideTotalsOn: "Hide totals on card",
    hideTotalsOff: "Showing totals on card",
    csvTitle: "Cleaned TikTok CSV Export",
    csvSub: "Download an anonymized summary or cleaned watch-history CSV built locally in your browser.",
    resetLabel: "Upload another export",
  },
  discoveries: {
    eyebrow: "What this analyzer uncovers",
    title: "Built around what TikTok JSON actually contains",
    description:
      "TikTok’s official export omits video titles and creators, so we engineered every module around verified timestamps, 64-bit video IDs, search history, and adaptive engagement signals.",
    items: [
      {
        title: "Verified Swipe Pace & Binge Anatomy",
        description:
          "See how fast your thumb judges a clip (median seconds per video, ≤5s instant-skip share) plus your longest continuous marathons with transparent 3m / 5m / 10m cutoff controls.",
      },
      {
        title: "True Local 24-Hour Clock (UTC Bug Fixed)",
        description:
          "TikTok writes raw UTC timestamps without a Z suffix. We enforce UTC parsing and convert to your local timezone so late-night spikes aren’t shifted by 8+ hours.",
      },
      {
        title: "64-Bit Snowflake Video Age & Rewatch Loops",
        description:
          "Decode exact upload dates from 19-digit TikTok video IDs with BigInt — find your oldest archive rabbit hole, freshest external viral catch (self-posts auto-excluded), and repeat loops.",
      },
      {
        title: "Adaptive Layout for Lurkers & Commenters",
        description:
          "Heavy commenters unlock Emoji DNA and reply stats; silent scrollers seamlessly switch to Ghost Mode, search obsession clusters, and creator hashtag footprints.",
      },
    ],
  },
  method: {
    eyebrow: "Transparent methodology & privacy",
    title: "Honest estimates, strict allowlist, zero uploads",
    description:
      "Most TikTok Wrapped clones hide how watch hours are guessed or ask you to upload raw archives to a backend. Playback Stats keeps every byte inside your browser tab and shows the math openly.",
    details: [
      {
        title: "Transparent Est. Watch Time",
        description:
          "TikTok JSON logs when each video started, not when you closed the app. We sum within-session gaps and let you toggle 3m / 5m / 10m session cutoffs right on the dashboard.",
      },
      {
        title: "Multi-ZIP Merge Beyond ~180 Days",
        description:
          "TikTok usually caps Watch History around the latest 6 months. Drop multiple past ZIP exports at once and we deduplicate overlapping timestamps automatically.",
      },
      {
        title: "Strict Allowlist PII Dropper",
        description:
          "We read only activity timestamps, video links, searches, likes, comments, shares, post dates, and counts. DMs, Tako AI chats, login IPs, email/phone, and IDFA/GAID rows are dropped immediately.",
      },
    ],
    honestyNote:
      "Open-source (MIT) at github.com/ronething/playbackstats (MIT). Optional AI Roast sends only a short anonymized aggregate summary (never raw watch history, DMs, or personal identifiers).",
  },
  exportSection: {
    eyebrow: "How to get your file",
    title: "Export TikTok JSON in 4 quick steps",
    description:
      "Works on both the TikTok mobile app and desktop web. JSON is recommended for the richest stats, and standard TikTok TXT ZIP exports also parse locally.",
    openTikTokLabel: "Open TikTok Download Data",
    guideLinkLabel: "Read full TikTok Wrapped export guide",
    steps: [
      {
        step: "01",
        title: "Open Download your data in TikTok",
        detail: "Go to Profile → Menu (☰) → Settings and privacy → Account → Download your data (or tiktok.com/setting/download-your-data on desktop).",
      },
      {
        step: "02",
        title: "Select All data (or Activity) and pick JSON",
        detail: "JSON gives the cleanest timestamps and multi-ZIP coverage. Already downloaded a TXT ZIP? You can drop the full .zip file right in without re-requesting.",
      },
      {
        step: "03",
        title: "Download the ZIP within 4 days",
        detail: "TikTok typically prepares your archive in minutes to a few hours and keeps the download link active for 4 days.",
      },
      {
        step: "04",
        title: "Drop the ZIP directly here (no unzipping)",
        detail: "Select one or multiple TikTok .zip files (or user_data_tiktok.json) above. Parsing finishes in seconds inside your browser.",
      },
    ],
  },
  faq: {
    eyebrow: "Frequently asked questions",
    title: "TikTok Wrapped 2026 & Privacy FAQ",
    items: [
      {
        question: "Is there an official TikTok Wrapped 2026?",
        answer:
          "No — unlike Spotify Wrapped or YouTube Recap, TikTok still does not release a full official in-app TikTok Wrapped. Community tools like Playback Stats build your TikTok Wrapped privately from TikTok’s official JSON data download.",
      },
      {
        question: "Is it safe to use my TikTok downloaded data? Can a site hack my account?",
        answer:
          "Your TikTok data export does NOT contain your password or active login cookies, so nobody can take over your account from it. Even better, Playback Stats never uploads your ZIP to any server — parsing runs 100% inside your browser tab, and sensitive fields (DMs, Tako AI chats, login IPs, email, phone, and device IDs) are discarded immediately.",
      },
      {
        question: "Does Playback Stats support TikTok TXT exports as well as JSON?",
        answer:
          "Yes — standard TikTok TXT .zip archives (and Watch History.txt) now parse 100% locally in your browser while skipping private DMs and IPs. For brand-new export requests, JSON is still recommended for the cleanest timestamps and schema coverage.",
      },
      {
        question: "Why does my TikTok Watch History only cover about 6 months?",
        answer:
          "TikTok limits Watch History inside each data export to roughly the past 180 days. If you exported your data earlier in the year, drop multiple TikTok ZIP files together and Playback Stats will merge and deduplicate them into a longer timeline.",
      },
      {
        question: "How accurate is Estimated Watch Time for TikTok?",
        answer:
          "Because TikTok’s export logs video start timestamps without exact playback end times, watch hours are always an estimate. We mark it clearly as Est., let you inspect 3m / 5m / 10m session cutoffs, and pair it with 100% verified metrics like total watches, median swipe pace, and peak hours.",
      },
      {
        question: "Can I get my TikTok Wrapped on desktop web or mobile?",
        answer:
          "Yes — you can request your JSON export on either the TikTok mobile app or desktop web (tiktok.com/setting/download-your-data), and drop the ZIP straight into Playback Stats from either phone or computer.",
      },
    ],
  },
}

const DE_CONTENT: TikTokLocaleContent = {
  ...EN_CONTENT,
  meta: {
    appName: "TikTok Wrapped & Wiedergabeverlauf-Analyzer",
    title: "TikTok Wrapped 2026 & Wiedergabeverlauf analysieren (Privat, Lokal) | Playback Stats",
    description:
      "Verwandle deinen offiziellen TikTok-JSON-Export direkt im Browser in dein privates TikTok Wrapped 2026: Swipe-Tempo, geschätzte Watch-Time, 24-Stunden-Uhr, Suchtrends und Videoalter – ohne Upload.",
    socialDescription:
      "Analysiere deinen TikTok-JSON-Export 100 % lokal im Browser: Swipe-Tempo, geschätzte Stunden, Nacht-Peaks und TikTok-DNA-Karten ohne Login.",
    ogImageAlt: "Playback Stats TikTok Wrapped 2026 Analyzer",
  },
  hero: {
    ...EN_CONTENT.hero,
    badge: "TikTok Wrapped 2026 · 100 % lokal im Browser",
    titleLead: "Analysiere deinen",
    titleHighlight: "TikTok-Wiedergabeverlauf",
    titleTail: ", Swipe-Tempo & Scroll-Uhr.",
    description:
      "Ziehe deine offizielle TikTok-JSON-.zip-Datei hierher (oder kombiniere mehrere Exporte über das 180-Tage-Limit hinaus). Alles läuft lokal im Browser – DMs, Tako-KI-Chats, IPs und Geräte-IDs werden sofort verworfen.",
    tryHeavySample: "Social-Beispiel testen",
    tryLurkerSample: "Silent-Scroller-Beispiel",
    exportGuideCta: "Anleitung: TikTok JSON exportieren",
    trustPills: [
      "Kein Login · Kein Datei-Upload",
      "Erkennt 2026- & Legacy-JSON",
      "Multi-ZIP-Zusammenführung",
    ],
  },
  upload: {
    ...EN_CONTENT.upload,
    dropTitle: "TikTok JSON .zip oder user_data_tiktok.json hier ablegen",
    dropSubtitle: "Wähle eine oder mehrere JSON-Exportdateien aus. Alle Daten bleiben lokal in diesem Tab.",
    selectFiles: "TikTok ZIP / JSON wählen",
    tryHeavy: "Social-Beispiel",
    tryLurker: "Silent-Scroller-Beispiel",
    multiZipNote: "Multi-ZIP-Merge aktiv · JSON empfohlen, Standard-TXT-Exporte werden ebenfalls lokal gelesen",
    privacyNote: "100 % lokal im Browser · Kein TikTok-Login · Strikte Datenschutz-Allowlist",
    txtErrorCta: "Zur JSON-vs.-TXT-Exportanleitung",
  },
  dashboard: {
    ...EN_CONTENT.dashboard,
    sampleBannerHeavy: "Du siehst das Social-Beispiel (2 kombinierte Exporte inkl. Kommentar- & Emoji-DNA).",
    sampleBannerLurker: "Du siehst das Silent-Scroller-Beispiel (0 Kommentare – adaptiver Ghost-Modus).",
    switchHeavy: "Social-Beispiel",
    switchLurker: "Silent-Scroller-Beispiel",
    uploadOwn: "Eigene TikTok-ZIP analysieren",
    playStory: "7-Slide Story Recap starten",
    allTime: "Gesamt",
    last12Months: "Letzte 12 Mon.",
    resetLabel: "Anderen Export laden",
  },
  exportSection: {
    ...EN_CONTENT.exportSection,
    eyebrow: "So bekommst du deine Datei",
    title: "TikTok JSON in 4 Schritten exportieren",
    description: "Funktioniert in der TikTok-App und am Desktop. JSON ist empfohlen — vorhandene TXT-ZIPs werden ebenfalls lokal gelesen.",
    openTikTokLabel: "TikTok-Datenexport öffnen",
    guideLinkLabel: "Komplette TikTok-Wrapped-Anleitung lesen",
  },
  faq: {
    ...EN_CONTENT.faq,
    eyebrow: "Häufige Fragen",
    title: "TikTok Wrapped 2026 & Datenschutz FAQ",
    items: [
      {
        question: "Gibt es ein offizielles TikTok Wrapped 2026?",
        answer:
          "Nein – TikTok bietet weiterhin kein vollständiges offizielles Jahres-Wrapped in der App. Mit Playback Stats erstellst du dein TikTok Wrapped 2026 privat aus deinem offiziellen JSON-Datenexport.",
      },
      {
        question: "Ist mein TikTok-Datenexport sicher? Kann jemand meinen Account hacken?",
        answer:
          "Dein TikTok-Export enthält weder dein Passwort noch Login-Cookies. Zudem lädt Playback Stats deine ZIP-Datei niemals auf einen Server hoch – die Auswertung läuft komplett lokal im Browser und verwirft DMs, Tako-Chats, IPs und Werbe-IDs sofort.",
      },
      {
        question: "Funktioniert Playback Stats auch mit TikTok-TXT-Exporten?",
        answer:
          "Ja — Standard-TXT-.zip-Archive (und Watch History.txt) werden lokal im Browser unterstützt. Für neue Exporte empfehlen wir weiterhin JSON für die stabilsten Zeitstempel und Felder.",
      },
      {
        question: "Warum reicht mein TikTok-Verlauf oft nur ca. 180 Tage zurück?",
        answer:
          "TikTok begrenzt den Wiedergabeverlauf pro Export meist auf rund 6 Monate. Wenn du mehrere ältere ZIP-Dateien gleichzeitig hochlädst, führt Playback Stats sie automatisch dedupliziert zusammen.",
      },
    ],
  },
}

const FR_CONTENT: TikTokLocaleContent = {
  ...EN_CONTENT,
  meta: {
    appName: "Wrapped TikTok & Analyseur d’historique",
    title: "Wrapped TikTok 2026 & Analyseur d’historique (Privé, Sans Connexion) | Playback Stats",
    description:
      "Transformez votre export JSON officiel TikTok en Wrapped TikTok 2026 privé directement dans votre navigateur : vitesse de swipe, temps estimé, horloge 24 h et recherches sans envoi serveur.",
    socialDescription:
      "Analysez votre export JSON TikTok 100 % en local dans votre navigateur : vitesse de swipe, heures estimées, pics nocturnes et carte TikTok DNA sans connexion.",
    ogImageAlt: "Playback Stats Wrapped TikTok 2026",
  },
  hero: {
    ...EN_CONTENT.hero,
    badge: "Wrapped TikTok 2026 · 100 % local dans le navigateur",
    titleLead: "Décryptez votre",
    titleHighlight: "Wrapped TikTok",
    titleTail: ", vitesse de swipe & horloge 24 h.",
    description:
      "Déposez votre archive officielle TikTok JSON (.zip) — ou fusionnez plusieurs exports pour dépasser la limite des 180 jours. Tout est analysé localement : messages privés, chats Tako IA, IP et identifiants appareil sont ignorés.",
    tryHeavySample: "Tester l’exemple actif",
    tryLurkerSample: "Tester l’exemple discret",
    exportGuideCta: "Guide : comment obtenir son Wrapped TikTok",
    trustPills: [
      "Sans connexion · Zéro upload",
      "JSON 2026 & anciens formats",
      "Fusion multi-ZIP sans doublons",
    ],
  },
  upload: {
    ...EN_CONTENT.upload,
    dropTitle: "Déposez votre .zip JSON TikTok ou user_data_tiktok.json",
    dropSubtitle: "Sélectionnez un ou plusieurs exports JSON TikTok à fusionner. Tout reste dans cet onglet.",
    selectFiles: "Choisir un ZIP / JSON TikTok",
    tryHeavy: "Exemple actif",
    tryLurker: "Exemple discret",
    multiZipNote: "Fusion multi-ZIP incluse · JSON recommandé, les exports TXT standards sont aussi lus localement",
    privacyNote: "100 % local dans votre navigateur · Sans compte TikTok · Liste blanche stricte",
    txtErrorCta: "Voir le guide JSON vs TXT",
  },
  dashboard: {
    ...EN_CONTENT.dashboard,
    sampleBannerHeavy: "Exemple actif affiché (2 exports fusionnés avec ADN des commentaires & emojis).",
    sampleBannerLurker: "Exemple discret affiché (0 commentaire — mode fantôme adaptatif).",
    switchHeavy: "Exemple actif",
    switchLurker: "Exemple discret",
    uploadOwn: "Analyser mon propre ZIP TikTok",
    playStory: "Lancer le Story Recap (7 slides)",
    allTime: "Tout",
    last12Months: "12 derniers mois",
    resetLabel: "Charger un autre export",
  },
  exportSection: {
    ...EN_CONTENT.exportSection,
    eyebrow: "Obtenir votre fichier",
    title: "Exporter votre JSON TikTok en 4 étapes",
    description: "Fonctionne sur l’app mobile TikTok et sur ordinateur. JSON est recommandé, mais les ZIP TXT standards sont aussi pris en charge en local.",
    openTikTokLabel: "Ouvrir le téléchargement TikTok",
    guideLinkLabel: "Lire le guide complet Wrapped TikTok",
  },
  faq: {
    ...EN_CONTENT.faq,
    eyebrow: "Questions fréquentes",
    title: "FAQ Wrapped TikTok 2026 & confidentialité",
    items: [
      {
        question: "Existe-t-il un Wrapped TikTok 2026 officiel ?",
        answer:
          "Non, TikTok ne propose toujours pas de récapitulatif annuel officiel complet dans l’application. Playback Stats crée votre Wrapped TikTok 2026 en local à partir de votre export JSON officiel.",
      },
      {
        question: "Peut-on se faire pirater en utilisant son fichier de données TikTok ?",
        answer:
          "Votre export TikTok ne contient ni votre mot de passe ni vos cookies de session. De plus, Playback Stats n’envoie jamais votre ZIP sur un serveur : l’analyse tourne à 100 % dans votre navigateur et ignore immédiatement les messages privés, chats Tako IA, IP et identifiants publicitaires.",
      },
      {
        question: "Les exports TikTok TXT fonctionnent-ils aussi dans Playback Stats ?",
        answer:
          "Oui — les archives ZIP TXT standards de TikTok sont désormais analysées 100 % en local. Pour une nouvelle demande, JSON reste recommandé pour une couverture complète.",
      },
      {
        question: "Pourquoi l’historique TikTok ne couvre-t-il que ~180 jours ?",
        answer:
          "TikTok limite généralement l’historique de visionnage à environ 6 mois par export. Vous pouvez déposer plusieurs archives ZIP à la fois : Playback Stats les fusionne sans doublons.",
      },
    ],
  },
}

const ES_CONTENT: TikTokLocaleContent = {
  ...EN_CONTENT,
  meta: {
    appName: "TikTok Wrapped y Analizador de Historial",
    title: "TikTok Wrapped 2026 y Analizador de Historial (Privado, Sin Login) | Playback Stats",
    description:
      "Convierte tu archivo oficial JSON de TikTok en tu TikTok Wrapped 2026 privado dentro del navegador: ritmo de swipe, horas estimadas, reloj 24 h y búsquedas sin subir archivos.",
    socialDescription:
      "Analiza tu exportación JSON de TikTok 100 % en local en tu navegador: velocidad de swipe, horas estimadas, picos nocturnos y tarjeta TikTok DNA sin iniciar sesión.",
    ogImageAlt: "Playback Stats TikTok Wrapped 2026",
  },
  hero: {
    ...EN_CONTENT.hero,
    badge: "TikTok Wrapped 2026 · 100 % local en tu navegador",
    titleLead: "Descifra tu",
    titleHighlight: "TikTok Wrapped",
    titleTail: ", ritmo de swipe y reloj 24 h.",
    description:
      "Sube localmente tu archivo oficial TikTok JSON (.zip) — o combina varios archivos para superar el límite de ~180 días. Todo se procesa en tu dispositivo: mensajes privados, chats de Tako IA, IPs e IDs de dispositivo se descartan al instante.",
    tryHeavySample: "Probar ejemplo activo",
    tryLurkerSample: "Probar ejemplo silencioso",
    exportGuideCta: "Cómo sacar tu TikTok Wrapped (JSON)",
    trustPills: [
      "Sin login · Cero subidas",
      "Compatible con JSON 2026 y previos",
      "Fusión multi-ZIP sin duplicados",
    ],
  },
  upload: {
    ...EN_CONTENT.upload,
    dropTitle: "Arrastra tu .zip JSON de TikTok o user_data_tiktok.json",
    dropSubtitle: "Selecciona uno o varios archivos JSON de TikTok. Nada sale de esta pestaña.",
    selectFiles: "Elegir ZIP / JSON de TikTok",
    tryHeavy: "Ejemplo activo",
    tryLurker: "Ejemplo silencioso",
    multiZipNote: "Soporta varios ZIP · JSON recomendado, también analiza localmente exportaciones TXT estándar",
    privacyNote: "100 % local en tu navegador · Sin cuenta de TikTok · Lista blanca estricta",
    txtErrorCta: "Ver guía JSON vs TXT",
  },
  dashboard: {
    ...EN_CONTENT.dashboard,
    sampleBannerHeavy: "Viendo ejemplo activo (2 archivos combinados con ADN de comentarios y emojis).",
    sampleBannerLurker: "Viendo ejemplo silencioso (0 comentarios — modo fantasma adaptativo).",
    switchHeavy: "Ejemplo activo",
    switchLurker: "Ejemplo silencioso",
    uploadOwn: "Analizar mi propio ZIP de TikTok",
    playStory: "Ver Story Recap (7 pantallas)",
    allTime: "Todo",
    last12Months: "Últimos 12m",
    resetLabel: "Cargar otro archivo",
  },
  exportSection: {
    ...EN_CONTENT.exportSection,
    eyebrow: "Cómo conseguir tu archivo",
    title: "Descarga tu JSON de TikTok en 4 pasos",
    description: "Funciona en la app móvil y en la web. Recomendamos JSON para solicitudes nuevas, y los ZIP TXT estándar también funcionan en local.",
    openTikTokLabel: "Abrir descarga de datos de TikTok",
    guideLinkLabel: "Ver guía completa de TikTok Wrapped",
  },
  faq: {
    ...EN_CONTENT.faq,
    eyebrow: "Preguntas frecuentes",
    title: "Preguntas sobre TikTok Wrapped 2026 y privacidad",
    items: [
      {
        question: "¿Va a haber un TikTok Wrapped 2026 oficial?",
        answer:
          "TikTok sigue sin lanzar un TikTok Wrapped oficial completo dentro de la app. Playback Stats genera tu resumen anual de forma privada usando tu descarga oficial de datos en formato JSON.",
      },
      {
        question: "¿Es seguro usar mi archivo de datos de TikTok? ¿Me pueden hackear?",
        answer:
          "Tu archivo de TikTok no incluye contraseña ni cookies de sesión. Además, Playback Stats nunca sube tu ZIP a ningún servidor: todo corre localmente en tu navegador y descarta mensajes directos, chats de Tako IA, IPs e IDs de dispositivo.",
      },
      {
        question: "¿También funciona con exportaciones TXT de TikTok?",
        answer:
          "Sí — los archivos ZIP TXT estándar de TikTok ya se analizan 100 % en local. Para solicitudes nuevas seguimos recomendando JSON por ofrecer los datos más completos.",
      },
      {
        question: "¿Por qué el historial de TikTok solo cubre unos 180 días?",
        answer:
          "TikTok suele limitar el historial de visualización a unos 6 meses por solicitud. Si guardaste archivos anteriores, selecciona varios ZIP a la vez y los fusionaremos sin duplicados.",
      },
    ],
  },
}

const JA_CONTENT: TikTokLocaleContent = {
  ...EN_CONTENT,
  meta: {
    appName: "TikTok Wrapped・視聴履歴アナライザー",
    title: "TikTok Wrapped 2026・視聴履歴アナライザー（完全ローカル・ログイン不要） | Playback Stats",
    description:
      "TikTok公式のJSONデータエクスポートをブラウザ内で完全ローカル解析。スワイプ速度、推定視聴時間、24時間視聴クロック、検索傾向、動画の公開日分布まで安全に可視化します。",
    socialDescription:
      "TikTok公式JSONデータをサーバー送信なしでローカル解析。スワイプ速度・推定視聴時間・深夜ピーク・シェア用TikTok DNAカードを作成できます。",
    ogImageAlt: "Playback Stats TikTok Wrapped 2026 アナライザー",
  },
  hero: {
    ...EN_CONTENT.hero,
    badge: "TikTok Wrapped 2026 · 完全ブラウザローカル解析",
    titleLead: "あなたの",
    titleHighlight: "TikTok 視聴履歴",
    titleTail: "・スワイプ速度・深夜リズムを可視化。",
    description:
      "TikTok公式の JSON .zip をそのままドロップするだけ（複数ZIPの重複排除マージで180日制限も突破可能）。DM・Tako AIチャット・ログインIP・端末IDは読み込み時に即破棄されます。",
    tryHeavySample: "ヘビーユーザー例を見る",
    tryLurkerSample: "見る専（無言）例を見る",
    exportGuideCta: "TikTok JSON の取得手順を見る",
    trustPills: [
      "ログイン不要・サーバー送信ゼロ",
      "2026年新形式・旧形式を自動判別",
      "複数ZIPマージ対応",
    ],
  },
  upload: {
    ...EN_CONTENT.upload,
    dropTitle: "TikTok の JSON .zip または user_data_tiktok.json をドロップ",
    dropSubtitle: "複数のZIPファイルを選択すると自動で重複排除マージします。ファイルはタブ外へ送信されません。",
    selectFiles: "TikTok ZIP / JSON を選択",
    tryHeavy: "ヘビー例を見る",
    tryLurker: "見る専例を見る",
    multiZipNote: "複数ZIPマージ対応 · JSON形式を推奨（標準的なTXT形式のエクスポートもブラウザ内で解析対応）",
    privacyNote: "ブラウザ内で完結・TikTokログイン不要・ホワイトリスト抽出のみ",
    txtErrorCta: "JSON と TXT の違い・取得ガイドを見る",
  },
  dashboard: {
    ...EN_CONTENT.dashboard,
    sampleBannerHeavy: "ヘビーユーザー用サンプルを表示中（2つのZIPを統合・コメント＆絵文字DNAあり）。",
    sampleBannerLurker: "見る専サンプルを表示中（コメント0件 — ゴーストモードへ自動適応）。",
    switchHeavy: "ヘビー例",
    switchLurker: "見る専例",
    uploadOwn: "自分のTikTok ZIPを解析する",
    playStory: "7ページのStory Recapを再生",
    allTime: "全期間",
    last12Months: "直近12か月",
    resetLabel: "別のデータを読み込む",
  },
  exportSection: {
    ...EN_CONTENT.exportSection,
    eyebrow: "データの取得方法",
    title: "TikTok JSON データを4ステップで取得",
    description: "スマホアプリ・PCブラウザどちらからでも申請できます。ファイル形式を必ず JSON にしてください。",
    openTikTokLabel: "TikTok データダウンロードを開く",
    guideLinkLabel: "TikTok Wrapped 取得ガイドを読む",
  },
  faq: {
    ...EN_CONTENT.faq,
    eyebrow: "よくある質問",
    title: "TikTok Wrapped 2026・プライバシーFAQ",
    items: [
      {
        question: "TikTok 公式の TikTok Wrapped 2026 はありますか？",
        answer:
          "いいえ。Spotify Wrapped や YouTube ハイライトのような公式の年間まとめは TikTok アプリ内にはありません。Playback Stats を使えば、公式のJSONデータダウンロードから安全に TikTok Wrapped を作成できます。",
      },
      {
        question: "TikTok のデータファイルを使うとアカウントが乗っ取られる心配はありますか？",
        answer:
          "TikTok のデータエクスポートにはパスワードやログインCookieは含まれません。さらに Playback Stats はファイルを一切サーバーへ送信せず、ブラウザ内で DM・Tako AI チャット・IP・端末IDを即座に破棄して解析します。",
      },
      {
        question: "TXT 形式のエクスポートでも解析できますか？",
        answer:
          "はい。標準的な TikTok の TXT 形式 .zip（および Watch History.txt）もブラウザ内でローカル解析できます。これから新規申請する場合は、最も精度の高い JSON 形式をおすすめします。",
      },
      {
        question: "視聴履歴が約180日分しか入っていないのはなぜですか？",
        answer:
          "TikTok は1回のエクスポートに含まれる視聴履歴を直近約6か月に制限しています。過去に取得した ZIP と一緒に複数選択すると、重複を除いて自動で結合できます。",
      },
    ],
  },
}

const CONTENT_BY_LOCALE: Record<Locale, TikTokLocaleContent> = {
  en: EN_CONTENT,
  de: DE_CONTENT,
  fr: FR_CONTENT,
  es: ES_CONTENT,
  ja: JA_CONTENT,
}

export function getTikTokContent(locale: Locale = "en"): TikTokLocaleContent {
  return CONTENT_BY_LOCALE[locale] ?? EN_CONTENT
}

export function buildTikTokMetadata(locale: Locale): Metadata {
  const content = getTikTokContent(locale)
  const canonical = `${baseUrl}${localizeTikTokPath(locale)}`
  const allLocales: Locale[] = ["en", "de", "fr", "es", "ja"]

  return {
    title: content.meta.title,
    description: content.meta.description,
    alternates: {
      canonical,
      languages: getTikTokLanguageAlternates(),
    },
    openGraph: {
      type: "website",
      url: canonical,
      title: content.meta.title,
      description: content.meta.socialDescription,
      siteName: "Playback Stats",
      locale: tikTokOgLocales[locale],
      alternateLocale: allLocales.filter((l) => l !== locale).map((l) => tikTokOgLocales[l]),
      images: [
        {
          url: "/og-tiktok.jpg",
          width: 1200,
          height: 630,
          alt: content.meta.ogImageAlt,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: content.meta.title,
      description: content.meta.socialDescription,
      images: ["/og-tiktok.jpg"],
    },
    robots: {
      index: true,
      follow: true,
    },
  }
}

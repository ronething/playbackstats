import type { Metadata } from "next"

import type { Locale } from "./i18n"
import { PLAYBACK_STATS_SITE_URL } from "./json-ld"

export const localizedAppleMusicLocales = ["de", "fr", "es", "ja"] as const
export type LocalizedAppleMusicLocale = (typeof localizedAppleMusicLocales)[number]

export function isLocalizedAppleMusicLocale(value: string): value is LocalizedAppleMusicLocale {
  return (localizedAppleMusicLocales as readonly string[]).includes(value)
}

export function localizeAppleMusicPath(locale: Locale = "en"): string {
  return locale === "en" ? "/apple-music" : `/${locale}/apple-music`
}

export function getAppleMusicLanguageAlternates(): Record<string, string> {
  return {
    en: `${PLAYBACK_STATS_SITE_URL}/apple-music`,
    de: `${PLAYBACK_STATS_SITE_URL}/de/apple-music`,
    fr: `${PLAYBACK_STATS_SITE_URL}/fr/apple-music`,
    es: `${PLAYBACK_STATS_SITE_URL}/es/apple-music`,
    ja: `${PLAYBACK_STATS_SITE_URL}/ja/apple-music`,
    "x-default": `${PLAYBACK_STATS_SITE_URL}/apple-music`,
  }
}

export interface AppleMusicContent {
  meta: {
    appName: string
    title: string
    description: string
    ogTitle: string
    ogDescription: string
  }
  hero: {
    badge: string
    titlePrefix: string
    titleHighlight: string
    titleSuffix: string
    description: string
    exploreSample: string
    openingSample: string
    previewFirst: string
    loadingDashboard: string
    trustLine: string
    promises: ReadonlyArray<{ label: string; detail: string }>
  }
  upload: {
    title: string
    subtitle: string
    selectFiles: string
    selectFolder: string
    trySample: string
    privacyNote: string
    part2HintTitle: string
    part2HintBody: string
    dailyFallbackTitle: string
    dailyFallbackBody: string
  }
  discoveries: {
    eyebrow: string
    title: string
    description: string
    items: ReadonlyArray<{ title: string; description: string }>
  }
  exportSection: {
    eyebrow: string
    title: string
    description: string
    openPrivacyLabel: string
    readGuideLabel: string
    steps: ReadonlyArray<{ title: string; detail: string }>
  }
  faq: {
    title: string
    items: ReadonlyArray<{ question: string; answer: string }>
  }
}

const EN_CONTENT: AppleMusicContent = {
  meta: {
    appName: "Apple Music Stats & Replay Analyzer",
    title: "Apple Music Stats & Replay Analyzer — All-Time Hours, Skips & Album Art | Playback Stats",
    description:
      "Analyze your official Apple Media Services export locally in your browser. See lifetime Apple Music hours, album cover gallery, HomePod & Siri stats, lyrics views, and subscription cost per hour — no Apple ID login.",
    ogTitle: "Apple Music Lifetime Stats & Replay Analyzer | Playback Stats",
    ogDescription:
      "Every Apple Music hour, skip, album cover, and HomePod session since day one — parsed 100% locally in your browser.",
  },
  hero: {
    badge: "100% Browser-Local · No Apple ID Login or Sync Errors",
    titlePrefix: "Every Apple Music hour,",
    titleHighlight: "skip, and album",
    titleSuffix: " since day one.",
    description:
      "Apple Music Replay hides all-time stats, and third-party sync apps break on Android. Drop your official Apple Privacy ZIP for exact hours, album art galleries, HomePod & Siri telemetry, lyrics views, and subscription ROI.",
    exploreSample: "Explore Live Sample",
    openingSample: "Opening Sample…",
    previewFirst: "Preview sample below",
    loadingDashboard: "Apple Music Listening Dashboard",
    trustLine:
      "Allowlist parser reads only Apple Music activity and optional Apple Music subscription totals in Worker memory — IP addresses, GPS coordinates, device IDs, Click Activity, and Game Center are ignored.",
    promises: [
      {
        label: "3-Level Nested ZIP + 7-Tier Join",
        detail: "Drop Part 1 ZIP directly (no unzipping). Recovers artists & track IDs across Daily Tracks + Play Activity.",
      },
      {
        label: "HomePod, Siri & Lyrics Telemetry",
        detail: "See exact natural completion %, forward skips, Dolby Atmos, Siri voice ratio, and LYRIC_DISPLAY obsessions.",
      },
      {
        label: "Subscription ROI & Artist Payouts",
        detail: "Optional cost-per-hour breakdown & direct-to-artist split (auto-hides silently for Apple One / $0 bundles).",
      },
    ],
  },
  upload: {
    title: "Drop Apple Media Services ZIP (Part 1)",
    subtitle: "Supports localized outer ZIPs, Apple_Media_Services.zip, Play Activity.csv, or Daily Tracks.csv — no unzipping needed.",
    selectFiles: "Select Apple ZIP / CSV",
    selectFolder: "Choose Folder",
    trySample: "Try Sample",
    privacyNote: "100% local Web Worker parsing. IP addresses, coordinates, device IDs & Click Activity are never read or uploaded.",
    part2HintTitle: "Part 2 (Game Center) detected — no Apple Music data inside",
    part2HintBody:
      "Apple splits Media Services exports into a large Part 1 ZIP (your Apple Music history) and a tiny Part 2 ZIP (Game Center only). Select Part 1 — or drop both ZIPs together and we will skip Part 2 automatically.",
    dailyFallbackTitle: "Lightweight Daily Tracks mode active",
    dailyFallbackBody:
      "Loaded Play History Daily Tracks.csv directly with full artist rankings, UTC-calibrated 7x24 heatmap, skip rate, and real album artwork. Drop the full Part 1 ZIP anytime to unlock Siri, lyrics, and subscription ROI.",
  },
  discoveries: {
    eyebrow: "BEYOND APPLE MUSIC REPLAY",
    title: "Lifetime telemetry that official Replay never shows",
    description:
      "Built specifically for the real quirks of Apple's privacy export: nested archives, missing artist columns in Play Activity, UTC-only daily hours, and multi-part Game Center splits.",
    items: [
      {
        title: "Exact All-Time Hours & 600px Album Gallery",
        description:
          "Stream 100MB+ Play Activity.csv locally without browser crashes, resolve artists via 7-tier join, and load real high-res Apple Music album covers in one batched lookup.",
      },
      {
        title: "End Reasons, HomePod & Siri Voice Shift",
        description:
          "Compare NATURAL_END_OF_TRACK vs TRACK_SKIPPED_FORWARDS, watch your hardware evolve from iPhone to HomePod, and inspect Dolby Atmos Spatial Audio counts.",
      },
      {
        title: "Lyrics Obsessions & Forgotten Gems",
        description:
          "Separates LYRIC_DISPLAY events so they never inflate your hours — turning them into a dedicated Lyrics leaderboard alongside tracks you loved years ago and stopped playing.",
      },
      {
        title: "Subscription Cost-Per-Hour & Artist Payouts",
        description:
          "Filters strictly Product Type = AppleMusic (never iCloud, App Store, or payment details) to reveal your best-value year, price hikes, and direct-to-artist payout split.",
      },
    ],
  },
  exportSection: {
    eyebrow: "HOW TO EXPORT FROM APPLE PRIVACY",
    title: "Get your official Apple Music data in 4 steps",
    description:
      "Works identically whether you listen on iPhone, Android, Mac, Windows, or HomePod — no developer token or third-party app sync required.",
    openPrivacyLabel: "Open privacy.apple.com",
    readGuideLabel: "Read full Apple Music CSV guide",
    steps: [
      {
        title: "Sign in at privacy.apple.com",
        detail: "Choose 'Request a copy of your data' under Manage your data.",
      },
      {
        title: "Select ONLY Apple Media Services information",
        detail: "Skip iCloud Photos and Drive so the export stays compact and arrives faster (typically 1–7 days).",
      },
      {
        title: "Download Part 1 (the larger ZIP)",
        detail: "Apple often sends two ZIPs: Part 1 holds Apple Music, while tiny Part 2 holds Game Center. Drop Part 1 directly — no unzipping needed.",
      },
      {
        title: "Drop it here for instant local stats",
        detail: "Everything runs inside your browser's Web Worker. Nothing leaves your device.",
      },
    ],
  },
  faq: {
    title: "Apple Music Stats FAQ",
    items: [
      {
        question: "Why did Apple send two ZIP files (one large, one tiny)?",
        answer:
          "Apple groups Media Services exports by internal service. Part 1 (usually 10–100+ MB) contains Apple_Media_Services.zip with all of your Apple Music CSV and JSON history. Part 2 (often ~2 KB) contains only Game Center Data.json. You only need Part 1 — or drop both together and Playback Stats automatically ignores Part 2.",
      },
      {
        question: "Why does Apple Music Play Activity.csv have no Artist column, and how do you fix it?",
        answer:
          "Apple omits Artist Name and Track ID from Apple Music Play Activity.csv. Playback Stats runs a 7-tier local join against Apple Music - Play History Daily Tracks.csv, Track Play History.csv, and Library Tracks.json.zip using UTC date, normalized song title, and exact duration to recover 99%+ of catalog artists and album cover IDs.",
      },
      {
        question: "Does this work if stats.fm Apple Music sync is broken or if I use Android?",
        answer:
          "Yes. Because this analyzer reads Apple's official privacy export directly in your browser, it never relies on Apple Music OAuth tokens or background sync — it works identically for iOS, Android, macOS, Windows, and HomePod listeners.",
      },
      {
        question: "Is it safe to drop my Apple Media Services ZIP? What about my IP address and billing info?",
        answer:
          "Your file never leaves your browser (zero upload endpoint, open-source MIT code). Our allowlist parser skips Click Activity.csv, Stores Activity, iCloud, App Store purchases, IP addresses, GPS coordinates, device IDs, and payment methods. For the optional subscription ROI card, it reads only AppleMusic plan dates, currency, and price in memory and auto-hides for $0/Apple One accounts.",
      },
    ],
  },
}

const DE_CONTENT: AppleMusicContent = {
  ...EN_CONTENT,
  meta: {
    appName: "Apple Music Statistik & Replay Analyzer",
    title: "Apple Music Statistik & Replay Analyzer — Alle Hörstunden, Skips & Cover | Playback Stats",
    description:
      "Analysiere deinen offiziellen Apple Media Services Export 100 % lokal im Browser: lebenslange Hörstunden, Album-Galerie, HomePod- & Siri-Anteil, Songtext-Aufrufe und Abo-Kosten pro Stunde.",
    ogTitle: "Apple Music Lebenszeit-Statistik & Replay Analyzer | Playback Stats",
    ogDescription:
      "Alle Apple Music Hörstunden, Skips, Albumcover und HomePod-Sessions seit Tag eins — 100 % lokal im Browser.",
  },
  hero: {
    ...EN_CONTENT.hero,
    badge: "100 % lokal im Browser · Kein Apple-ID-Login & keine Sync-Fehler",
    titlePrefix: "Jede Apple Music Stunde,",
    titleHighlight: "jeder Skip & jedes Album",
    titleSuffix: " seit Tag eins.",
    description:
      "Apple Music Replay verbirgt Lebenszeit-Daten und Sync-Apps streiken oft unter Android. Zieh dein offizielles Apple-Datenschutz-ZIP hier rein für exakte Hörstunden, Album-Galerie, HomePod/Siri-Daten und Abo-ROI.",
    exploreSample: "Live-Beispiel öffnen",
    openingSample: "Beispiel wird geladen…",
    previewFirst: "Vorschau unten ansehen",
    loadingDashboard: "Apple Music Hörstatistik",
  },
  upload: {
    ...EN_CONTENT.upload,
    title: "Apple Media Services ZIP (Teil 1) hier ablegen",
    subtitle: "Unterstützt äußere ZIP-Teile, Apple_Media_Services.zip, Play Activity.csv oder Daily Tracks.csv ohne Entpacken.",
    selectFiles: "Apple ZIP / CSV wählen",
    selectFolder: "Ordner wählen",
    trySample: "Beispiel testen",
    part2HintTitle: "Teil 2 (Game Center) erkannt — keine Apple Music Daten enthalten",
    part2HintBody:
      "Apple teilt Exporte oft in Teil 1 (groß, enthält Apple Music) und Teil 2 (winzig, nur Game Center). Wähle Teil 1 — oder lade beide ZIPs zusammen hoch.",
  },
  exportSection: {
    ...EN_CONTENT.exportSection,
    title: "So lädst du deinen Apple Music Export in 4 Schritten herunter",
    openPrivacyLabel: "privacy.apple.com öffnen",
    readGuideLabel: "Komplette Export-Anleitung lesen",
  },
}

const FR_CONTENT: AppleMusicContent = {
  ...EN_CONTENT,
  meta: {
    appName: "Analyseur Apple Music Stats & Replay",
    title: "Apple Music Stats & Replay — Heures totales, skips & pochettes | Playback Stats",
    description:
      "Analysez votre export officiel Apple Media Services 100 % localement : heures d'écoute à vie, galerie d'albums, HomePod & Siri, paroles consultées et coût par heure d'abonnement.",
    ogTitle: "Apple Music Stats à vie & Replay Analyzer | Playback Stats",
    ogDescription:
      "Chaque heure, skip, pochette d'album et session HomePod depuis le premier jour — analysé 100 % dans votre navigateur.",
  },
  hero: {
    ...EN_CONTENT.hero,
    badge: "100 % local dans le navigateur · Sans connexion Apple ID",
    titlePrefix: "Chaque heure Apple Music,",
    titleHighlight: "skip et album",
    titleSuffix: " depuis le premier jour.",
    description:
      "Apple Music Replay masque l'historique complet et la synchro échoue souvent sur Android. Déposez votre ZIP Apple Privacy officiel pour obtenir vos heures exactes, pochettes HD, stats HomePod/Siri et ROI d'abonnement.",
    exploreSample: "Explorer l'exemple interactif",
    openingSample: "Ouverture de l'exemple…",
    previewFirst: "Voir l'aperçu ci-dessous",
    loadingDashboard: "Tableau de bord Apple Music",
  },
  upload: {
    ...EN_CONTENT.upload,
    title: "Déposez votre ZIP Apple Media Services (Partie 1)",
    subtitle: "Compatible avec les ZIP imbriqués, Apple_Media_Services.zip, Play Activity.csv ou Daily Tracks.csv sans dézipper.",
    selectFiles: "Choisir ZIP / CSV Apple",
    selectFolder: "Choisir un dossier",
    trySample: "Tester l'exemple",
    part2HintTitle: "Partie 2 (Game Center) détectée — aucune donnée Apple Music",
    part2HintBody:
      "Apple sépare souvent l'export en Partie 1 (volumineuse, contenant Apple Music) et Partie 2 (minuscule, Game Center uniquement). Sélectionnez la Partie 1 ou déposez les deux ZIP ensemble.",
  },
  exportSection: {
    ...EN_CONTENT.exportSection,
    title: "Exporter votre historique Apple Music en 4 étapes",
    openPrivacyLabel: "Ouvrir privacy.apple.com",
    readGuideLabel: "Lire le guide complet Apple Music",
  },
}

const ES_CONTENT: AppleMusicContent = {
  ...EN_CONTENT,
  meta: {
    appName: "Analizador de Apple Music Stats y Replay",
    title: "Apple Music Stats & Replay — Horas totales, skips y portadas | Playback Stats",
    description:
      "Analiza tu exportación oficial de Apple Media Services 100 % local en tu navegador: horas históricas, galería de álbumes, HomePod y Siri, letras vistas y coste por hora de suscripción.",
    ogTitle: "Apple Music Stats históricos y Replay | Playback Stats",
    ogDescription:
      "Cada hora, skip, portada de álbum y sesión de HomePod desde el primer día — 100 % privado en tu navegador.",
  },
  hero: {
    ...EN_CONTENT.hero,
    badge: "100 % local en el navegador · Sin iniciar sesión en Apple ID",
    titlePrefix: "Cada hora de Apple Music,",
    titleHighlight: "skip y álbum",
    titleSuffix: " desde el primer día.",
    description:
      "Apple Music Replay oculta tus estadísticas históricas y las apps de sincronización fallan en Android. Suelta tu ZIP oficial de privacidad de Apple para ver horas exactas, galería de portadas, HomePod/Siri y ROI.",
    exploreSample: "Explorar ejemplo en vivo",
    openingSample: "Abriendo ejemplo…",
    previewFirst: "Ver vista previa abajo",
    loadingDashboard: "Panel de Apple Music",
  },
  upload: {
    ...EN_CONTENT.upload,
    title: "Suelta tu ZIP de Apple Media Services (Parte 1)",
    subtitle: "Compatible con ZIP anidados, Apple_Media_Services.zip, Play Activity.csv o Daily Tracks.csv sin descomprimir.",
    selectFiles: "Elegir ZIP / CSV de Apple",
    selectFolder: "Elegir carpeta",
    trySample: "Probar ejemplo",
    part2HintTitle: "Parte 2 (Game Center) detectada — sin datos de Apple Music",
    part2HintBody:
      "Apple suele dividir la descarga en Parte 1 (grande, con Apple Music) y Parte 2 (pequeña, solo Game Center). Selecciona la Parte 1 o arrastra ambos ZIP juntos.",
  },
  exportSection: {
    ...EN_CONTENT.exportSection,
    title: "Cómo exportar tus datos de Apple Music en 4 pasos",
    openPrivacyLabel: "Abrir privacy.apple.com",
    readGuideLabel: "Leer guía completa de Apple Music",
  },
}

const JA_CONTENT: AppleMusicContent = {
  ...EN_CONTENT,
  meta: {
    appName: "Apple Music 統計・Replay アナライザー",
    title: "Apple Music 統計・Replay アナライザー — 累計再生時間・スキップ率・アルバムアート | Playback Stats",
    description:
      "公式の Apple メディアサービス情報 ZIP をブラウザ内だけで安全に解析。生涯の Apple Music 再生時間、高画質アルバムギャラリー、HomePod・Siri 比率、歌詞表示ランキング、月額コスパまで可視化します。",
    ogTitle: "Apple Music 生涯統計 & Replay アナライザー | Playback Stats",
    ogDescription:
      "初日からの再生時間・スキップ率・アルバムアート・HomePod 履歴をブラウザ完全ローカルで解析。",
  },
  hero: {
    ...EN_CONTENT.hero,
    badge: "100% ブラウザ内処理 · Apple ID ログイン不要・同期エラーなし",
    titlePrefix: "初日からの Apple Music、",
    titleHighlight: "再生時間・スキップ・アルバム",
    titleSuffix: "を丸ごと可視化。",
    description:
      "公式 Replay では見られない生涯統計や、Android で同期が壊れやすい問題を完全解消。Apple プライバシー公式 ZIP をドロップするだけで、正確な再生時間・アルバムアート・HomePod/Siri・月額コスパまで即座に分析できます。",
    exploreSample: "サンプルを今すぐ体験",
    openingSample: "サンプルを開いています…",
    previewFirst: "下のプレビューを見る",
    loadingDashboard: "Apple Music 統計ダッシュボード",
  },
  upload: {
    ...EN_CONTENT.upload,
    title: "Apple メディアサービス情報 ZIP（パート 1）をドロップ",
    subtitle: "多層 ZIP・Apple_Media_Services.zip・Play Activity.csv・Daily Tracks.csv に解凍不要で対応。",
    selectFiles: "Apple ZIP / CSV を選択",
    selectFolder: "フォルダを選択",
    trySample: "サンプルを試す",
    part2HintTitle: "パート 2（Game Center のみ）が選択されました",
    part2HintBody:
      "Apple のエクスポートは容量の大きいパート 1（Apple Music 本体）と数 KB のパート 2（Game Center のみ）に分かれることがあります。パート 1 を選ぶか、2 つまとめてドロップしてください。",
  },
  exportSection: {
    ...EN_CONTENT.exportSection,
    title: "Apple 公式プライバシーから 4 ステップで取得",
    openPrivacyLabel: "privacy.apple.com を開く",
    readGuideLabel: "詳しいエクスポート手順を見る",
  },
}

const CONTENT_BY_LOCALE: Record<Locale, AppleMusicContent> = {
  en: EN_CONTENT,
  de: DE_CONTENT,
  fr: FR_CONTENT,
  es: ES_CONTENT,
  ja: JA_CONTENT,
}

export function getAppleMusicContent(locale: Locale = "en"): AppleMusicContent {
  return CONTENT_BY_LOCALE[locale] ?? EN_CONTENT
}

export function buildAppleMusicMetadata(locale: Locale = "en"): Metadata {
  const content = getAppleMusicContent(locale)
  const canonicalPath = localizeAppleMusicPath(locale)
  const canonicalUrl = `${PLAYBACK_STATS_SITE_URL}${canonicalPath}`

  return {
    title: content.meta.title,
    description: content.meta.description,
    alternates: {
      canonical: canonicalUrl,
      languages: getAppleMusicLanguageAlternates(),
    },
    openGraph: {
      title: content.meta.ogTitle,
      description: content.meta.ogDescription,
      url: canonicalUrl,
      siteName: "Playback Stats",
      type: "website",
    },
    twitter: {
      card: "summary_large_image",
      title: content.meta.ogTitle,
      description: content.meta.ogDescription,
    },
  }
}

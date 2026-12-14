import type { Metadata } from "next"

import { defaultLocale, locales, type Locale } from "@/lib/i18n"

const baseUrl = "https://playbackstats.com"

export const localizedSpotifyLocales = ["de", "fr", "es", "ja"] as const
export type LocalizedSpotifyLocale = (typeof localizedSpotifyLocales)[number]

export function isLocalizedSpotifyLocale(value: string | null | undefined): value is LocalizedSpotifyLocale {
  return Boolean(value && (localizedSpotifyLocales as readonly string[]).includes(value))
}

export function localizeSpotifyPath(locale: Locale): string {
  return locale === defaultLocale ? "/spotify" : `/${locale}/spotify`
}

export function getSpotifyLanguageAlternates(): Record<string, string> {
  const enUrl = `${baseUrl}/spotify`
  return {
    en: enUrl,
    ...Object.fromEntries(
      localizedSpotifyLocales.map((locale) => [locale, `${baseUrl}/${locale}/spotify`]),
    ),
    "x-default": enUrl,
  }
}

export interface SpotifyUploadCopy {
  title: string
  subtitleBeforeZip: string
  subtitleAfterZip: string
  chooseZipOrJson: string
  chooseFolder: string
  privacyLine: string
  waitPrompt: string
  exportStepsLink: string
  waitBodyBeforeStrong: string
  waitBodyStrong: string
  waitBodyAfterStrong: string
  openPrivacy: string
  trySample: string
  openingSample: string
  copyDesktopLabel: string
  copiedDesktopLabel: string
  bestResultsBeforeZip: string
  bestResultsMiddle: string
  bestResultsAfterStandard: string
  analyzeCta: string
  clearSelectionAria: string
  fileSingular: string
  filePlural: string
  selectedSuffix: string
  ignoredSuffix: string
  moreFilesPrefix: string
  moreFilesSuffix: string
  stageExtracting: string
  stageReading: string
  stageDedup: string
  stageBuilding: string
  stageReady: string
  errors: {
    unsupportedFormat: string
    zipTooLarge: string
    jsonTooLarge: string
    totalJsonTooLarge: string
    emptyHistory: string
    youtubeExport: string
    technicalLogsOnly: string
    invalidJson: string
    noMatchInZip: string
    openYoutubeAnalyzer: string
    openSpotifyPrivacy: string
    zipMemoryLimit: string
    zipReadFailed: string
    genericFailed: string
  }
}

export interface SpotifyPreviewCopy {
  badge: string
  heading: string
  subheading: string
  periodAriaLabel: string
  period2026: string
  periodAll: string
  tablistAriaLabel: string
  tabs: {
    artists: string
    habits: string
    roast: string
  }
  kpiHours: string
  kpiPlays: string
  kpiActiveDays: string
  kpiStreak: string
  daysUnit: string
  topArtistsHeading: string
  sampleTag: string
  topTracksHeading: string
  qualifiedPlaysTag: string
  vaultHint: string
  habitsEyebrow: string
  habitsDescription: string
  metricNaturalEnd: string
  metricSkipRate: string
  metricShuffle: string
  metricOffline: string
  habitsTipBeforeStrong: string
  habitsTipStrong: string
  habitsTipAfterStrong: string
  devicesEyebrow: string
  devicesDescription: string
  weekdayShare: string
  weekendShare: string
  weekdayRange: string
  weekendRange: string
  roastBadge: string
  receiptHeader: string
  receiptTotalHours: string
  receiptQualifiedPlays: string
  receiptLongestStreak: string
  receiptDaysUnit: string
  receiptFooter: string
  openSampleCta: string
  openingSampleCta: string
  requestExportCta: string
  copyDesktopLabel: string
  copiedDesktopLabel: string
  uploadZipCta: string
}

export interface SpotifyPageContent {
  meta: {
    title: string
    description: string
    ogDescription: string
    twitterDescription: string
    ogLocale: string
    ogImageAlt: string
    appName: string
  }
  hero: {
    badge: string
    titlePrefix: string
    titleHighlight: string
    titleSuffix?: string
    description: string
    exploreSample: string
    openingSample: string
    previewFirst: string
    loadingDashboard: string
    promises: ReadonlyArray<{ label: string; detail: string }>
    trustLine: string
  }
  upload: SpotifyUploadCopy
  preview: SpotifyPreviewCopy
  discoveries: {
    eyebrow: string
    title: string
    description: string
    items: ReadonlyArray<{ title: string; description: string }>
  }
  method: {
    eyebrow: string
    title: string
    description: string
    details: ReadonlyArray<{ title: string; description: string }>
    podcastNote: string
  }
  exportSection: {
    eyebrow: string
    title: string
    description: string
    openPrivacyLabel: string
    extendedGuideLabel: string
    oldWrappedGuideLabel: string
    hoursGuideLabel: string
    steps: ReadonlyArray<{ title: string; description: string }>
  }
  privacy: {
    title: string
    description: string
    facts: ReadonlyArray<readonly [string, string]>
  }
  faq: {
    eyebrow: string
    title: string
    items: ReadonlyArray<{ question: string; answer: string }>
  }
  youtubeBanner: {
    eyebrow: string
    title: string
    primaryCta: string
    secondaryCta: string
  }
}

export const spotifyContent: Record<Locale, SpotifyPageContent> = {
  en: {
    meta: {
      title: "Spotify Listening History Analyzer — Lifetime Stats Beyond Wrapped | Playback Stats",
      description:
        "Analyze your Spotify streaming history ZIP or JSON locally—no login required. See lifetime hours listened, past years (2016–2026) beyond Spotify Wrapped, top artists, tracks, and habits.",
      ogDescription:
        "Go beyond Spotify Wrapped 2026 without logging in. Turn your Spotify ZIP or JSON history into lifetime hours listened, past-year stats, and private charts in your browser.",
      twitterDescription:
        "Private, no-login Spotify history analyzer for lifetime listening hours, past years (2016–2026) beyond Wrapped, top artists, and habits.",
      ogLocale: "en_US",
      ogImageAlt: "Playback Stats Spotify Listening History Analyzer",
      appName: "Playback Stats — Spotify Listening History Analyzer",
    },
    hero: {
      badge: "100% local — your files never leave this browser",
      titlePrefix: "Analyze your",
      titleHighlight: "Spotify listening history",
      description:
        "Go beyond Spotify Wrapped 2026 without logging in. Import your Spotify export ZIP or streaming-history JSON files to explore lifetime hours listened, revisit past years (2016–2026), and uncover top artists, tracks, streaks, and playback habits privately in your browser.",
      exploreSample: "Explore interactive sample",
      openingSample: "Opening sample…",
      previewFirst: "Preview stats first",
      loadingDashboard: "Loading your Spotify dashboard…",
      promises: [
        { label: "Your timeline", detail: "Monthly and yearly listening trends" },
        { label: "Your favorites", detail: "Artists and tracks ranked clearly" },
        { label: "Your rhythm", detail: "Hours, weekdays, and streaks" },
      ],
      trustLine:
        "No Spotify login, API key, or server upload. Core insights are generated deterministically in your tab without AI. Optional AI Roast and track players run only after you explicitly click them.",
    },
    upload: {
      title: "Bring your Spotify history",
      subtitleBeforeZip: "Drop your Spotify export",
      subtitleAfterZip: "or JSON files here, or choose an unzipped folder.",
      chooseZipOrJson: "Choose ZIP or JSON",
      chooseFolder: "Choose export folder",
      privacyLine: "Files stay in this browser tab and are never uploaded",
      waitPrompt: "Don't have your Spotify ZIP yet?",
      exportStepsLink: "Export steps",
      waitBodyBeforeStrong: "Spotify takes a few days to email",
      waitBodyStrong: "Extended streaming history",
      waitBodyAfterStrong:
        "(leave Technical Logs unchecked, then confirm the email). Explore the live sample while you wait.",
      openPrivacy: "Open Spotify Privacy",
      trySample: "Try sample recap",
      openingSample: "Opening sample…",
      copyDesktopLabel: "Copy link for desktop",
      copiedDesktopLabel: "Link copied",
      bestResultsBeforeZip: "Best results:",
      bestResultsMiddle: "or",
      bestResultsAfterStandard: "from Extended Streaming History. Standard",
      analyzeCta: "Analyze my listening history",
      clearSelectionAria: "Clear selected files",
      fileSingular: "file",
      filePlural: "files",
      selectedSuffix: "selected",
      ignoredSuffix: "other or duplicate files skipped",
      moreFilesPrefix: "+",
      moreFilesSuffix: "more files",
      stageExtracting: "Extracting",
      stageReading: "Reading",
      stageDedup: "Removing overlap and duplicate records",
      stageBuilding: "Building your listening story",
      stageReady: "Your dashboard is ready",
      errors: {
        unsupportedFormat:
          "No Spotify ZIP or JSON files were found. Choose your Spotify export ZIP, its streaming-history JSON files, or the unzipped folder.",
        zipTooLarge: "The selected Spotify ZIP archive exceeds the local archive size limit.",
        jsonTooLarge: "One of the selected JSON files exceeds the 250 MB per-file local processing limit.",
        totalJsonTooLarge: "The selected streaming-history JSON files exceed the 1 GB local processing limit.",
        emptyHistory:
          "No music streaming records were found in these JSON files. Make sure you selected Streaming_History_Audio_*.json (or StreamingHistory_music_*.json) with at least one played track.",
        youtubeExport:
          "This looks like a YouTube Takeout export, not Spotify streaming history. Open the YouTube Analyzer to process this exact file privately in your browser.",
        technicalLogsOnly:
          "These look like Spotify Technical Log Information or video/podcast-only history files, which do not include music streams. Request Spotify Account Data or Extended Streaming History and select Streaming_History_Audio_*.json.",
        invalidJson:
          "This JSON file appears incomplete or damaged and could not be parsed. Re-download the unmodified file or select the original Spotify ZIP archive directly.",
        noMatchInZip:
          "No Spotify streaming-history JSON files were found inside this ZIP. Make sure it is your Spotify Account Data or Extended Streaming History archive (containing Streaming_History_Audio_*.json or endsong_*.json).",
        openYoutubeAnalyzer: "Open YouTube Analyzer",
        openSpotifyPrivacy: "Open Spotify Privacy settings",
        zipMemoryLimit:
          "This Spotify ZIP archive exceeds the local safety limit. Unzip it and select the streaming-history JSON files directly.",
        zipReadFailed:
          "This ZIP archive could not be read locally. Try selecting the unzipped streaming-history JSON files instead.",
        genericFailed: "We could not analyze those files. Check that they are unmodified Spotify ZIP or JSON exports.",
      },
    },
    preview: {
      badge: "Interactive sample preview",
      heading: "See what Extended Streaming History unlocks — before your ZIP arrives",
      subheading:
        "Sample Extended History dataset (18 months, 1,674 qualified 30s+ plays). Switch views or periods below, or open the full sample dashboard in one click.",
      periodAriaLabel: "Sample preview period",
      period2026: "2026",
      periodAll: "All-time",
      tablistAriaLabel: "Spotify sample preview sections",
      tabs: {
        artists: "Top Artists & Tracks",
        habits: "Extended Habits",
        roast: "AI Roast & Receipt",
      },
      kpiHours: "Listening time",
      kpiPlays: "Qualified 30s+ plays",
      kpiActiveDays: "Active days",
      kpiStreak: "Longest streak",
      daysUnit: "days",
      topArtistsHeading: "Top Artists by listening hours",
      sampleTag: "Sample",
      topTracksHeading: "Most-replayed 30s+ tracks",
      qualifiedPlaysTag: "Qualified plays",
      vaultHint: "Full dashboard also unlocks Top 100 Vault, instant history search, and CSV exports.",
      habitsEyebrow: "Playback behavior (Extended History)",
      habitsDescription:
        "Spotify Wrapped hides how you actually listen. Extended Streaming History exposes skip rate, natural completions, shuffle habits, and offline playback.",
      metricNaturalEnd: "Played to natural end",
      metricSkipRate: "Skip rate",
      metricShuffle: "Shuffle listening",
      metricOffline: "Offline playback",
      habitsTipBeforeStrong: "Tip: Request",
      habitsTipStrong: "Extended streaming history",
      habitsTipAfterStrong: "on Spotify Privacy for these metrics plus track preview embeds.",
      devicesEyebrow: "Devices & weekly cadence",
      devicesDescription:
        "Compare where your listening hours happen and whether your playlists peak during weekday focus blocks or weekend sessions.",
      weekdayShare: "Weekday share",
      weekendShare: "Weekend share",
      weekdayRange: "Mon–Fri",
      weekendRange: "Sat–Sun",
      roastBadge: "Sample AI Roast preview",
      receiptHeader: "SPOTIFY RECEIPT",
      receiptTotalHours: "TOTAL HOURS",
      receiptQualifiedPlays: "QUALIFIED 30S+ PLAYS",
      receiptLongestStreak: "LONGEST STREAK",
      receiptDaysUnit: "DAYS",
      receiptFooter: "SAMPLE · SHAREABLE PNG & 9:16 STORY",
      openSampleCta: "Explore full sample dashboard",
      openingSampleCta: "Opening sample dashboard…",
      requestExportCta: "Request Spotify export",
      copyDesktopLabel: "Copy link for desktop",
      copiedDesktopLabel: "Link copied",
      uploadZipCta: "Upload my ZIP",
    },
    discoveries: {
      eyebrow: "Inside your history",
      title: "Spotify listening stats, with context",
      description:
        "Spotify's streaming-history export is a timeline of playback events. This analyzer turns those records into listening patterns you can scan, compare, and understand.",
      items: [
        {
          title: "The shape of your time",
          description: "Follow listening hours from your earliest recorded stream across months, years, weekdays, and every hour on the clock.",
        },
        {
          title: "Favorites with context",
          description: "See top artists ranked by listening hours, top tracks by qualified 30-second plays, and top albums from Extended History.",
        },
        {
          title: "A story grounded in data",
          description: "Build a custom Wrapped for any past year, spot rising and cooling artists across periods, and track streaks and repeat favorites.",
        },
        {
          title: "How you listen",
          description: "Extended exports reveal skip rate, shuffle, offline playback, devices used, and natural-ending patterns.",
        },
      ],
    },
    method: {
      eyebrow: "How the analysis works",
      title: "What this Spotify history analyzer calculates",
      description:
        "Playback Stats reads recognized music records from Standard Streaming History or Extended Streaming History. It uses Spotify's own timestamps and milliseconds played, keeps the analysis in memory, and separates total listening time from qualified plays of at least 30 seconds.",
      details: [
        {
          title: "Listening time and trends",
          description:
            "Sum Spotify's ms_played values into lifetime and yearly hours, earliest recorded stream date, active days, monthly timelines, weekdays, and hours of the day.",
        },
        {
          title: "Artists, tracks, albums, and repeats",
          description:
            "Rank top artists by listening time, top tracks by qualified 30s+ plays, and top albums, while highlighting rising and cooling artists across periods.",
        },
        {
          title: "Extended-history behavior",
          description:
            "When those fields exist, compare listening devices, skip rate, shuffle listening, offline playback, and tracks played to their natural end.",
        },
      ],
      podcastNote:
        "Podcast episodes and audiobook chapters are intentionally excluded so music rankings stay comparable. Behavior metrics appear only when the selected export actually contains those extended fields.",
    },
    exportSection: {
      eyebrow: "Bring your own data",
      title: "How to export Spotify history",
      description:
        "Extended Streaming History covers every stream since your account opened (2016–2026 and earlier), going far beyond Spotify Wrapped or the smaller 1-year Account Data package.",
      openPrivacyLabel: "Open Spotify Account Privacy",
      extendedGuideLabel: "Step-by-step guide: How to request & download Spotify Extended Streaming History",
      oldWrappedGuideLabel: "How to see old Spotify Wrapped (2025, 2024, 2023 & all-time)",
      hoursGuideLabel: "How to see total hours listened on Spotify (free)",
      steps: [
        {
          title: "Request your data",
          description: "Open Spotify Account Privacy and request Extended Streaming History for the fullest analysis.",
        },
        {
          title: "Download your export",
          description:
            "When Spotify emails the archive, save the ZIP file on your device—no unzipping required, though unzipped folders also work.",
        },
        {
          title: "Choose the ZIP or history files",
          description:
            "Drop my_spotify_data.zip directly, select your Streaming_History_Audio_*.json files, or choose the unzipped Account Data folder.",
        },
        {
          title: "Explore locally",
          description: "The browser keeps only safe listening fields in memory and builds your dashboard in this tab.",
        },
      ],
    },
    privacy: {
      title: "Personal data should stay personal",
      description:
        "The parser allowlists only listening fields. It never keeps IP addresses, usernames, country codes, search queries, user agents, or technical-log payloads.",
      facts: [
        ["Browser only", "No upload endpoint"],
        ["Memory only", "Refresh to clear"],
        ["Open source", "Inspect every rule"],
      ],
    },
    faq: {
      eyebrow: "Good to know",
      title: "Spotify listening history analyzer FAQ",
      items: [
        {
          question: "Can I see Spotify stats without logging in?",
          answer:
            "Yes. Playback Stats does not require a login or connect to your Spotify account. You only sign in to Spotify separately when requesting your data export, then analyze the downloaded ZIP or JSON files locally here.",
        },
        {
          question: "How is this different from Spotify Wrapped 2026?",
          answer:
            "Spotify Wrapped 2026 highlights roughly January through mid-November inside the Spotify mobile app and hides previous years' story slideshows once a new cycle begins. Playback Stats analyzes your own export locally any day of the year so you can inspect lifetime hours listened, revisit any past year (2016–2026), and see skip, shuffle, and repeat habits.",
        },
        {
          question: "Can I see my total lifetime hours listened on Spotify?",
          answer:
            "Yes. Requesting Extended Streaming History gives you exact milliseconds played (ms_played) for every music stream since your account opened. Playback Stats sums those records locally into lifetime hours and days listened—or filters them down to any single year—free and without connecting your account.",
        },
        {
          question: "Does my Spotify data get uploaded?",
          answer:
            "No. JSON parsing and analysis happen inside this browser tab. There is no file-upload API, account connection, or server-side storage. If you choose to play a track, your browser then connects directly to Spotify's official embedded player for that track.",
        },
        {
          question: "Which export should I use?",
          answer:
            "Extended Streaming History is recommended because it covers the lifetime of your account and includes album, platform, skip, shuffle, and offline fields. Standard music history is supported as a smaller fallback.",
        },
        {
          question: "Should I select Technical Log Information?",
          answer:
            "No. Technical logs contain device, network, authentication, and diagnostic events, not the listening history needed here. The folder picker automatically skips them when possible.",
        },
        {
          question: "Why are plays marked 30s+?",
          answer:
            "The dashboard uses a transparent 30-second threshold for its qualified-play rankings. Total listening hours still include every music listening event in the import.",
        },
        {
          question: "Are podcasts and audiobooks included?",
          answer:
            "No. This is a music-history analyzer. Podcast episodes and audiobook chapters use different fields in Spotify exports, so the parser excludes them instead of mixing spoken audio into artist and track rankings.",
        },
        {
          question: "What if I import both standard and extended history?",
          answer:
            "The analyzer prefers the richer extended records and omits standard-history records that fall inside the same covered date range. Standard records outside that range can still extend the timeline.",
        },
        {
          question: "How far back will my Spotify stats go?",
          answer:
            "The dashboard covers every valid music record in the files you select. Extended Streaming History is designed to cover the lifetime of your account, while the standard account-data export usually provides a smaller history.",
        },
        {
          question: "What happens to my Spotify stats when I refresh?",
          answer:
            "The selected files and generated dashboard stay in this browser tab's memory only. Refreshing or closing the tab clears them, so you can select the export again whenever you want to rebuild the analysis.",
        },
        {
          question: "Can I see my top Spotify albums, skip rate, and devices used?",
          answer:
            "Yes. When you import Spotify Extended Streaming History, the free dashboard automatically breaks down your top albums, skip rate, natural track completion rate, shuffle share, offline playback, and listening time by device.",
        },
        {
          question: "Can I make a Spotify Wrapped for any past year or compare years?",
          answer:
            "Yes. Switch between All-time, Latest 12 months, or any individual past year in your export (such as 2025, 2024, or 2023) to revisit your rankings, earliest recorded stream date, and rising or cooling artists between periods—without connecting your Spotify account.",
        },
        {
          question: "Can I preview tracks from my history?",
          answer:
            "Extended Streaming History includes Spotify Track URIs. When one is available, the dashboard can open Spotify's official player after you click Play. Playback length and availability depend on Spotify, your region, browser, and Spotify session. Standard history has no Track URI, so it uses a Spotify search link instead.",
        },
      ],
    },
    youtubeBanner: {
      eyebrow: "YouTube",
      title: "Also want your YouTube watch history stats and top channels?",
      primaryCta: "YouTube Analyzer",
      secondaryCta: "Top channels guide",
    },
  },

  de: {
    meta: {
      title: "Spotify-Hörverlauf analysieren — Gesamte Hörzeit & Stats über Wrapped hinaus | Playback Stats",
      description:
        "Analysiere deinen Erweiterten Streaming-Verlauf (ZIP oder JSON) direkt im Browser – ohne Spotify-Login. Gesamte Hörstunden, frühere Jahre (2016–2026), Top-Artists, Skip-Rate und Hörgewohnheiten.",
      ogDescription:
        "Mehr als Spotify Wrapped 2026 – ganz ohne Konto-Verknüpfung. Lade dein Spotify-Export-ZIP lokal im Browser für gesamte Hörzeit, Jahresvergleiche und private Charts.",
      twitterDescription:
        "Spotify-Hörverlauf lokal im Browser auswerten: gesamte Hörstunden, frühere Jahre (2016–2026) über Wrapped hinaus, Top-Artists und Skip-Verhalten.",
      ogLocale: "de_DE",
      ogImageAlt: "Playback Stats — Spotify-Hörverlauf lokal analysieren",
      appName: "Playback Stats — Spotify-Hörverlauf-Analyzer",
    },
    hero: {
      badge: "100 % lokal – deine Dateien verlassen diesen Browser nie",
      titlePrefix: "Analysiere deinen",
      titleHighlight: "Spotify-Hörverlauf",
      description:
        "Sieh deutlich mehr als bei Spotify Wrapped 2026 – ganz ohne Login. Ziehe dein Spotify-Export-ZIP oder deine JSON-Dateien direkt hier hinein und entdecke gesamte Hörstunden, einzelne Jahre (2016–2026), Top-Artists, Dauerbrenner, Serien und Skip-Gewohnheiten.",
      exploreSample: "Interaktives Beispiel öffnen",
      openingSample: "Beispiel wird geöffnet…",
      previewFirst: "Erst Vorschau ansehen",
      loadingDashboard: "Spotify-Dashboard wird geladen…",
      promises: [
        { label: "Dein Zeitverlauf", detail: "Monats- und Jahrestrends im Blick" },
        { label: "Deine Favoriten", detail: "Artists nach Zeit, Songs nach 30s+-Plays" },
        { label: "Dein Hörrhythmus", detail: "Uhrzeiten, Wochentage und Serien" },
      ],
      trustLine:
        "Kein Spotify-Login, kein API-Key, kein Server-Upload. Alle Basis-Auswertungen entstehen rein deterministisch lokal im Tab – optionaler KI-Roast und Track-Player laufen erst nach deinem Klick.",
    },
    upload: {
      title: "Spotify-Export laden",
      subtitleBeforeZip: "Ziehe dein Spotify-Export-",
      subtitleAfterZip: "oder JSON-Dateien hierher, oder wähle den entpackten Ordner.",
      chooseZipOrJson: "ZIP oder JSON wählen",
      chooseFolder: "Export-Ordner wählen",
      privacyLine: "Dateien bleiben im Tab und werden nirgendwo hochgeladen",
      waitPrompt: "Noch kein Spotify-ZIP auf dem Gerät?",
      exportStepsLink: "Export-Schritte",
      waitBodyBeforeStrong: "Spotify braucht ein paar Tage für den",
      waitBodyStrong: "Erweiterten Streaming-Verlauf",
      waitBodyAfterStrong:
        "(„Technische Protokolldaten“ deaktiviert lassen und E-Mail bestätigen). Schau dir solange das Live-Beispiel an.",
      openPrivacy: "Spotify-Datenschutz öffnen",
      trySample: "Beispiel-Recap testen",
      openingSample: "Beispiel wird geöffnet…",
      copyDesktopLabel: "Link für Desktop kopieren",
      copiedDesktopLabel: "Link kopiert",
      bestResultsBeforeZip: "Am besten geeignet:",
      bestResultsMiddle: "oder",
      bestResultsAfterStandard: "aus dem Erweiterten Streaming-Verlauf. Standard-",
      analyzeCta: "Hörverlauf jetzt auswerten",
      clearSelectionAria: "Ausgewählte Dateien entfernen",
      fileSingular: "Datei",
      filePlural: "Dateien",
      selectedSuffix: "ausgewählt",
      ignoredSuffix: "andere oder doppelte Dateien übersprungen",
      moreFilesPrefix: "+",
      moreFilesSuffix: "weitere Dateien",
      stageExtracting: "Entpacke",
      stageReading: "Lese",
      stageDedup: "Entferne Überschneidungen und Duplikate",
      stageBuilding: "Erstelle deine Hör-Auswertung",
      stageReady: "Dein Dashboard ist bereit",
      errors: {
        unsupportedFormat:
          "Keine Spotify-ZIP- oder JSON-Dateien gefunden. Wähle dein Spotify-Export-ZIP, die Streaming-History-JSONs oder den entpackten Ordner.",
        zipTooLarge: "Das ausgewählte Spotify-ZIP überschreitet das lokale Größenlimit.",
        jsonTooLarge: "Eine der JSON-Dateien überschreitet das lokale Limit von 250 MB pro Datei.",
        totalJsonTooLarge: "Die ausgewählten JSON-Dateien überschreiten zusammen das lokale Limit von 1 GB.",
        emptyHistory:
          "In diesen JSON-Dateien wurden keine Musik-Streams gefunden. Wähle Streaming_History_Audio_*.json (oder StreamingHistory_music_*.json) mit abgespielten Titeln aus.",
        youtubeExport:
          "Das sieht nach einem YouTube-Takeout-Export statt nach einem Spotify-Export aus. Öffne die YouTube-Analyse, um genau diese Datei lokal im Browser auszuwerten.",
        technicalLogsOnly:
          "Das sind offenbar „Technische Protokolldaten“ oder reine Video-/Podcast-Verlaufsdateien ohne Musik-Streams. Fordere „Kontodaten“ oder „Erweiterter Streaming-Verlauf“ an und wähle Streaming_History_Audio_*.json.",
        invalidJson:
          "Diese JSON-Datei ist unvollständig oder beschädigt und konnte nicht gelesen werden. Lade sie unverändert erneut herunter oder wähle direkt das originale Spotify-ZIP.",
        noMatchInZip:
          "In diesem ZIP wurden keine Spotify-Streaming-History-JSON-Dateien gefunden. Prüfe, ob es dein Archiv für „Kontodaten“ oder „Erweiterter Streaming-Verlauf“ ist (mit Streaming_History_Audio_*.json).",
        openYoutubeAnalyzer: "YouTube-Analyse öffnen",
        openSpotifyPrivacy: "Spotify-Datenschutz öffnen",
        zipMemoryLimit:
          "Dieses Spotify-ZIP überschreitet das lokale Speicherlimit. Entpacke es kurz und wähle die Streaming-History-JSON-Dateien direkt aus.",
        zipReadFailed:
          "Das ZIP-Archiv konnte lokal nicht gelesen werden. Entpacke es und wähle die JSON-Dateien direkt aus.",
        genericFailed:
          "Die Dateien konnten nicht ausgewertet werden. Prüfe, ob es sich um unveränderte Spotify-ZIP- oder JSON-Exporte handelt.",
      },
    },
    preview: {
      badge: "Interaktive Beispielvorschau",
      heading: "Was dein Erweiterter Streaming-Verlauf verrät – schon bevor das ZIP ankommt",
      subheading:
        "Beispiel-Datensatz (18 Monate, 1.674 gewertete 30s+-Plays). Wechsle unten zwischen Ansichten und Zeiträumen oder öffne mit einem Klick das komplette Beispiel-Dashboard.",
      periodAriaLabel: "Vorschau-Zeitraum",
      period2026: "2026",
      periodAll: "Gesamt",
      tablistAriaLabel: "Bereiche der Spotify-Beispielvorschau",
      tabs: {
        artists: "Top-Artists & Songs",
        habits: "Hörverhalten (Extended)",
        roast: "KI-Roast & Quittung",
      },
      kpiHours: "Hörzeit",
      kpiPlays: "Gewertete 30s+-Plays",
      kpiActiveDays: "Aktive Tage",
      kpiStreak: "Längste Serie",
      daysUnit: "Tage",
      topArtistsHeading: "Top-Artists nach Hörstunden",
      sampleTag: "Beispiel",
      topTracksHeading: "Meistgespielte 30s+-Songs",
      qualifiedPlaysTag: "Gewertete Plays",
      vaultHint: "Im vollen Dashboard warten außerdem Top-100-Vault, Sofortsuche und CSV-Export.",
      habitsEyebrow: "Wiedergabe-Gewohnheiten (Erweiterter Verlauf)",
      habitsDescription:
        "Spotify Wrapped zeigt nicht, wie du wirklich hörst. Erst der Erweiterte Streaming-Verlauf liefert Skip-Rate, bis zum Ende gehörte Songs, Shuffle-Anteil und Offline-Hören.",
      metricNaturalEnd: "Bis zum Ende gehört",
      metricSkipRate: "Skip-Rate",
      metricShuffle: "Shuffle aktiv",
      metricOffline: "Offline gehört",
      habitsTipBeforeStrong: "Tipp: Fordere unter Spotify-Datenschutz den",
      habitsTipStrong: "Erweiterten Streaming-Verlauf",
      habitsTipAfterStrong: "an – damit bekommst du alle Metriken plus Spotify-Track-Vorschauen.",
      devicesEyebrow: "Geräte & Wochenrhythmus",
      devicesDescription:
        "Vergleiche, auf welchen Geräten deine Hörstunden zusammenkommen und ob deine Musik eher unter der Woche oder am Wochenende läuft.",
      weekdayShare: "Werktagsanteil",
      weekendShare: "Wochenendanteil",
      weekdayRange: "Mo–Fr",
      weekendRange: "Sa–So",
      roastBadge: "Beispiel-KI-Roast",
      receiptHeader: "SPOTIFY-QUITTUNG",
      receiptTotalHours: "GESAMTSTUNDEN",
      receiptQualifiedPlays: "GEWERTETE 30S+-PLAYS",
      receiptLongestStreak: "LÄNGSTE SERIE",
      receiptDaysUnit: "TAGE",
      receiptFooter: "BEISPIEL · TEILBARES PNG & 9:16-STORY",
      openSampleCta: "Komplettes Beispiel-Dashboard öffnen",
      openingSampleCta: "Beispiel-Dashboard wird geöffnet…",
      requestExportCta: "Spotify-Daten anfordern",
      copyDesktopLabel: "Link für Desktop kopieren",
      copiedDesktopLabel: "Link kopiert",
      uploadZipCta: "Eigenes ZIP hochladen",
    },
    discoveries: {
      eyebrow: "Einblick in deine Historie",
      title: "Spotify-Statistiken mit echtem Kontext",
      description:
        "Spotifys Datenexport ist ein vollständiges Protokoll deiner Musikwiedergabe. Dieses Tool macht daraus übersichtliche Trends, Rankings und Muster, die du jederzeit vergleichen kannst.",
      items: [
        {
          title: "Deine Hörzeit im Zeitverlauf",
          description: "Verfolge Hörstunden ab deinem frühesten erfassten Stream über Monate, Jahre, Wochentage und alle 24 Stunden.",
        },
        {
          title: "Favoriten ehrlich gerankt",
          description: "Top-Artists nach echter Hörzeit, Top-Songs nach 30-Sekunden-Plays und Top-Alben aus dem Erweiterten Verlauf.",
        },
        {
          title: "Daten statt Bauchgefühl",
          description: "Erstelle dein eigenes Wrapped für jedes frühere Jahr, entdecke Aufsteiger-/Absteiger-Artists und deine Serien.",
        },
        {
          title: "Wie du wirklich hörst",
          description: "Erweiterte Exporte zeigen Skip-Rate, Shuffle, Offline-Nutzung, Geräte und Track-Enden.",
        },
      ],
    },
    method: {
      eyebrow: "So rechnet der Analyzer",
      title: "Was aus deinem Spotify-Export berechnet wird",
      description:
        "Playback Stats liest erkannte Musik-Einträge aus den Kontodaten (Standard) oder dem Erweiterten Streaming-Verlauf. Zeitstempel und Millisekunden (ms_played) stammen direkt aus Spotifys Export; gesamte Hörzeit und gewertete 30s+-Plays bleiben sauber getrennt.",
      details: [
        {
          title: "Hörzeit & Entwicklung",
          description:
            "Summiert Spotifys ms_played-Werte zu exakten Gesamt- und Jahresstunden inklusive frühestem Stream-Datum, aktiven Tagen und Tageszeitprofil.",
        },
        {
          title: "Artists, Songs, Alben & Trends",
          description:
            "Sortiert Top-Artists nach Hörstunden, Top-Songs nach 30s+-Plays und Top-Alben – plus Aufsteiger- und Absteiger-Artists im Zeitvergleich.",
        },
        {
          title: "Erweitertes Wiedergabeverhalten",
          description:
            "Sind die Felder im Export vorhanden, siehst du Geräte-Anteile, Skip-Rate, Shuffle, Offline-Wiedergabe und vollständig abgespielte Titel.",
        },
      ],
      podcastNote:
        "Podcast-Folgen und Hörbuchkapitel werden bewusst herausgefiltert, damit Musik-Rankings vergleichbar bleiben. Verhaltens-Metriken erscheinen nur, wenn dein Export die entsprechenden Felder enthält.",
    },
    exportSection: {
      eyebrow: "Eigene Daten mitbringen",
      title: "So forderst du deinen Spotify-Verlauf an",
      description:
        "Der Erweiterte Streaming-Verlauf umfasst jeden einzelnen Stream seit Erstellung deines Kontos (z. B. 2016–2026) – deutlich mehr als Spotify Wrapped oder das 1-Jahres-Paket der Kontodaten.",
      openPrivacyLabel: "Spotify-Datenschutzeinstellungen öffnen",
      extendedGuideLabel: "Schritt-für-Schritt-Anleitung: Erweiterten Streaming-Verlauf anfordern (EN)",
      oldWrappedGuideLabel: "Altes Spotify Wrapped (2025, 2024, 2023) erneut ansehen (EN)",
      hoursGuideLabel: "Gesamte Spotify-Hörstunden kostenlos berechnen (EN)",
      steps: [
        {
          title: "Daten bei Spotify anfordern",
          description:
            "Öffne die Spotify-Datenschutzeinstellungen und aktiviere „Erweiterter Streaming-Verlauf“. „Technische Protokolldaten“ brauchst du nicht.",
        },
        {
          title: "ZIP-Archiv herunterladen",
          description:
            "Bestätige die E-Mail von Spotify und lade my_spotify_data.zip herunter – Entpacken ist nicht nötig (entpackte Ordner funktionieren aber ebenfalls).",
        },
        {
          title: "ZIP oder JSON auswählen",
          description:
            "Ziehe my_spotify_data.zip direkt oben hinein oder wähle deine Streaming_History_Audio_*.json-Dateien aus.",
        },
        {
          title: "Lokal im Browser auswerten",
          description:
            "Dein Browser übernimmt nur die sicheren Musik-Felder in den Arbeitsspeicher und baut dein Dashboard direkt in diesem Tab.",
        },
      ],
    },
    privacy: {
      title: "Deine Hördaten gehören dir",
      description:
        "Der Parser übernimmt per Allowlist ausschließlich Musik-Metadaten. IP-Adressen, Nutzernamen, Ländercodes, Suchanfragen, User-Agents und technische Logs werden konsequent verworfen.",
      facts: [
        ["Nur im Browser", "Kein Upload-Endpunkt"],
        ["Nur im RAM", "Reload löscht alles"],
        ["Open Source", "Jede Regel prüfbar"],
      ],
    },
    faq: {
      eyebrow: "Gut zu wissen",
      title: "Häufige Fragen zum Spotify-Hörverlauf-Analyzer",
      items: [
        {
          question: "Kann ich Spotify-Statistiken ohne Login ansehen?",
          answer:
            "Ja. Playback Stats benötigt weder ein Spotify-Login noch OAuth-Zugriff. Du meldest dich nur direkt bei Spotify an, um deinen Datenexport herunterzuladen, und wertest das ZIP oder die JSON-Dateien danach lokal hier aus.",
        },
        {
          question: "Was ist der Unterschied zu Spotify Wrapped 2026?",
          answer:
            "Spotify Wrapped fasst nur etwa Januar bis Mitte November in der mobilen App zusammen und blendet alte Wrapped-Storys nach der Saison aus. Hier kannst du das ganze Jahr über deine gesamte Hörzeit, frühere Jahre (2016–2026) sowie Skip-, Shuffle- und Geräte-Muster analysieren.",
        },
        {
          question: "Kann ich meine gesamten Spotify-Hörstunden aller Zeiten kostenlos sehen?",
          answer:
            "Ja. Anders als bei Diensten mit kostenpflichtigem Import (z. B. stats.fm Plus) summiert Playback Stats alle ms_played-Werte aus deinem Erweiterten Streaming-Verlauf kostenlos und lokal zu deinen exakten Gesamtstunden.",
        },
        {
          question: "Werden meine Spotify-Dateien auf einen Server hochgeladen?",
          answer:
            "Nein. Das Einlesen und Berechnen läuft komplett in diesem Browser-Tab ohne Upload-API oder Server-Speicherung. Erst wenn du aktiv auf Play klickst, lädt dein Browser den offiziellen Spotify-Embed-Player für diesen einzelnen Song.",
        },
        {
          question: "Welchen Export sollte ich anfordern – Kontodaten oder Erweiterten Verlauf?",
          answer:
            "Für lebenslange Statistiken, alle Jahre, Alben, Track-Vorschauen und Skip-/Shuffle-Werte nimm unbedingt den „Erweiterten Streaming-Verlauf“. Die normalen „Kontodaten“ decken meist nur das letzte Jahr ab, funktionieren aber als schnellerer Einstieg ebenfalls.",
        },
        {
          question: "Warum werden Plays ab 30 Sekunden extra gezählt?",
          answer:
            "In deine gesamte Hörzeit fließt jede gehörte Millisekunde ein. Für die Song-Rankings zählen wir Plays ab 30 Sekunden, damit kurz angetippte oder sofort übersprungene Titel deine Favoriten nicht verfälschen.",
        },
        {
          question: "Kann ich auch meine Top-Alben, Skip-Rate und genutzten Geräte sehen?",
          answer:
            "Ja. Mit dem Erweiterten Streaming-Verlauf zeigt das kostenlose Dashboard automatisch deine Top-Alben, Skip-Rate, vollständige Wiedergaben, Shuffle-Anteil, Offline-Nutzung sowie die Hörzeit pro Gerät.",
        },
        {
          question: "Kann ich ein eigenes Spotify Wrapped für frühere Jahre erstellen und vergleichen?",
          answer:
            "Ja. Wechsle direkt zwischen Gesamtzeitraum, den letzten 12 Monaten oder jedem einzelnen Jahr deines Exports (z. B. 2025, 2024, 2023) und sieh früheste Aufzeichnung sowie Aufsteiger- und Absteiger-Artists im Jahresvergleich.",
        },
        {
          question: "Was passiert mit meinen Daten, wenn ich die Seite neu lade?",
          answer:
            "Deine ausgewählten Dateien und das erzeugte Dashboard bleiben ausschließlich im Arbeitsspeicher dieses Tabs. Beim Aktualisieren oder Schließen werden sie sofort verworfen.",
        },
      ],
    },
    youtubeBanner: {
      eyebrow: "YouTube",
      title: "Willst du auch deinen YouTube-Wiedergabeverlauf und deine Top-Kanäle sehen?",
      primaryCta: "YouTube-Analyzer",
      secondaryCta: "Top-Kanäle-Anleitung",
    },
  },

  fr: {
    meta: {
      title: "Analyser l’historique d’écoute Spotify — Heures & stats au-delà de Wrapped | Playback Stats",
      description:
        "Analysez votre historique Spotify (ZIP ou JSON) localement sans connexion. Calculez vos heures d’écoute totales, revisitez vos années passées (2016–2026) au-delà de Spotify Wrapped, vos top artistes et vos habitudes.",
      ogDescription:
        "Allez plus loin que Spotify Wrapped 2026 sans connecter votre compte. Importez votre ZIP ou JSON Spotify en local pour vos heures totales, vos années passées et vos graphiques privés.",
      twitterDescription:
        "Analyseur privé d’historique Spotify sans connexion : heures d’écoute totales, années passées (2016–2026) au-delà de Wrapped, top artistes et habitudes.",
      ogLocale: "fr_FR",
      ogImageAlt: "Playback Stats — Analyseur d’historique d’écoute Spotify",
      appName: "Playback Stats — Analyseur d’historique Spotify",
    },
    hero: {
      badge: "100 % local — vos fichiers ne quittent jamais ce navigateur",
      titlePrefix: "Analysez votre",
      titleHighlight: "historique d’écoute Spotify",
      description:
        "Allez au-delà de Spotify Wrapped 2026 sans jamais connecter votre compte. Importez votre archive ZIP ou vos fichiers JSON Spotify pour explorer vos heures d’écoute depuis le début, comparer vos années (2016–2026) et découvrir vos artistes, titres, séries et habitudes en privé.",
      exploreSample: "Explorer l’exemple interactif",
      openingSample: "Ouverture de l’exemple…",
      previewFirst: "Voir l’aperçu d’abord",
      loadingDashboard: "Chargement du tableau de bord Spotify…",
      promises: [
        { label: "Votre chronologie", detail: "Tendances mois par mois et année par année" },
        { label: "Vos favoris", detail: "Artistes par durée, titres par écoutes 30 s+" },
        { label: "Votre rythme", detail: "Heures de pic, jours et séries" },
      ],
      trustLine:
        "Aucune connexion Spotify, clé API ni envoi vers un serveur. Les analyses principales sont calculées de façon déterministe dans votre onglet ; le Roast IA et les extraits ne se lancent qu’à votre clic.",
    },
    upload: {
      title: "Importez votre historique Spotify",
      subtitleBeforeZip: "Déposez votre archive Spotify",
      subtitleAfterZip: "ou vos fichiers JSON ici, ou sélectionnez le dossier décompressé.",
      chooseZipOrJson: "Choisir un ZIP ou JSON",
      chooseFolder: "Choisir le dossier",
      privacyLine: "Vos fichiers restent dans cet onglet et ne sont jamais envoyés",
      waitPrompt: "Vous n’avez pas encore votre archive Spotify ?",
      exportStepsLink: "Étapes d’export",
      waitBodyBeforeStrong: "Spotify met quelques jours à envoyer l’",
      waitBodyStrong: "Historique de streaming étendu",
      waitBodyAfterStrong:
        "(laissez les journaux techniques décochés, puis confirmez l’e-mail). Testez l’exemple en attendant.",
      openPrivacy: "Ouvrir Confidentialité Spotify",
      trySample: "Essayer l’exemple",
      openingSample: "Ouverture…",
      copyDesktopLabel: "Copier le lien pour ordinateur",
      copiedDesktopLabel: "Lien copié",
      bestResultsBeforeZip: "Idéal :",
      bestResultsMiddle: "ou",
      bestResultsAfterStandard: "de l’Historique de streaming étendu. Les fichiers standard",
      analyzeCta: "Analyser mon historique d’écoute",
      clearSelectionAria: "Effacer les fichiers sélectionnés",
      fileSingular: "fichier",
      filePlural: "fichiers",
      selectedSuffix: "sélectionné(s)",
      ignoredSuffix: "fichiers ignorés ou en double",
      moreFilesPrefix: "+",
      moreFilesSuffix: "autres fichiers",
      stageExtracting: "Extraction de",
      stageReading: "Lecture de",
      stageDedup: "Suppression des doublons et chevauchements",
      stageBuilding: "Création de votre bilan d’écoute",
      stageReady: "Votre tableau de bord est prêt",
      errors: {
        unsupportedFormat:
          "Aucun fichier ZIP ou JSON Spotify détecté. Sélectionnez votre archive ZIP Spotify, vos fichiers JSON d’historique ou le dossier décompressé.",
        zipTooLarge: "L’archive ZIP sélectionnée dépasse la limite de taille locale.",
        jsonTooLarge: "L’un des fichiers JSON dépasse la limite locale de 250 Mo par fichier.",
        totalJsonTooLarge: "Les fichiers JSON sélectionnés dépassent la limite totale de 1 Go en local.",
        emptyHistory:
          "Aucune écoute musicale trouvée dans ces fichiers JSON. Sélectionnez Streaming_History_Audio_*.json (ou StreamingHistory_music_*.json) contenant au moins un titre écouté.",
        youtubeExport:
          "Ce fichier ressemble à un export YouTube Google Takeout plutôt qu’à un export Spotify. Ouvrez l’analyse YouTube pour traiter ce fichier localement dans votre navigateur.",
        technicalLogsOnly:
          "Ces fichiers correspondent aux « Informations de journal technique » ou uniquement aux vidéos/podcasts, sans historique musical. Demandez « Données du compte » ou « Historique de streaming étendu » et choisissez Streaming_History_Audio_*.json.",
        invalidJson:
          "Ce fichier JSON semble incomplet ou endommagé et n’a pas pu être lu. Téléchargez-le à nouveau sans le modifier ou sélectionnez directement l’archive ZIP Spotify d’origine.",
        noMatchInZip:
          "Aucun fichier JSON d’historique Spotify n’a été trouvé dans ce ZIP. Vérifiez qu’il s’agit bien de l’archive « Données du compte » ou « Historique de streaming étendu » (contenant Streaming_History_Audio_*.json).",
        openYoutubeAnalyzer: "Ouvrir l’analyse YouTube",
        openSpotifyPrivacy: "Ouvrir la confidentialité Spotify",
        zipMemoryLimit:
          "Cette archive ZIP dépasse la limite de mémoire locale. Décompressez-la et sélectionnez directement les fichiers JSON d’historique.",
        zipReadFailed:
          "Impossible de lire cette archive ZIP en local. Essayez de la décompresser et de sélectionner les fichiers JSON directement.",
        genericFailed:
          "Impossible d’analyser ces fichiers. Vérifiez qu’il s’agit bien d’exports ZIP ou JSON officiels de Spotify.",
      },
    },
    preview: {
      badge: "Aperçu interactif",
      heading: "Ce que révèle l’Historique de streaming étendu — avant même de recevoir votre ZIP",
      subheading:
        "Jeu de données d’exemple (18 mois, 1 674 écoutes qualifiées 30 s+). Changez d’onglet ou de période ci-dessous, ou ouvrez le tableau de bord complet en un clic.",
      periodAriaLabel: "Période de l’aperçu",
      period2026: "2026",
      periodAll: "Tout",
      tablistAriaLabel: "Sections de l’aperçu Spotify",
      tabs: {
        artists: "Top artistes & titres",
        habits: "Habitudes détaillées",
        roast: "Roast IA & Reçu",
      },
      kpiHours: "Temps d’écoute",
      kpiPlays: "Écoutes qualifiées 30 s+",
      kpiActiveDays: "Jours actifs",
      kpiStreak: "Meilleure série",
      daysUnit: "j",
      topArtistsHeading: "Top artistes par heures d’écoute",
      sampleTag: "Exemple",
      topTracksHeading: "Titres les plus rejoués (30 s+)",
      qualifiedPlaysTag: "Écoutes 30 s+",
      vaultHint: "Le tableau de bord complet débloque aussi le Top 100, la recherche instantanée et l’export CSV.",
      habitsEyebrow: "Habitudes de lecture (Historique étendu)",
      habitsDescription:
        "Spotify Wrapped ne montre pas comment vous écoutez vraiment. L’Historique étendu révèle le taux de skip, les titres écoutés jusqu’au bout, le mode aléatoire et l’écoute hors ligne.",
      metricNaturalEnd: "Écoutés jusqu’au bout",
      metricSkipRate: "Taux de skip",
      metricShuffle: "Mode aléatoire",
      metricOffline: "Hors ligne",
      habitsTipBeforeStrong: "Astuce : demandez l’",
      habitsTipStrong: "Historique de streaming étendu",
      habitsTipAfterStrong: "sur Confidentialité Spotify pour obtenir ces métriques et les lecteurs intégrés.",
      devicesEyebrow: "Appareils & rythme hebdomadaire",
      devicesDescription:
        "Comparez où se concentrent vos heures d’écoute et si vos playlists dominent en semaine ou le week-end.",
      weekdayShare: "Semaine",
      weekendShare: "Week-end",
      weekdayRange: "Lun–Ven",
      weekendRange: "Sam–Dim",
      roastBadge: "Aperçu Roast IA",
      receiptHeader: "REÇU SPOTIFY",
      receiptTotalHours: "HEURES TOTALES",
      receiptQualifiedPlays: "ÉCOUTES 30 S+",
      receiptLongestStreak: "SÉRIE RECORD",
      receiptDaysUnit: "JOURS",
      receiptFooter: "EXEMPLE · PNG PARTAGEABLE & STORY 9:16",
      openSampleCta: "Ouvrir le tableau de bord d’exemple",
      openingSampleCta: "Ouverture du tableau de bord…",
      requestExportCta: "Demander mon export Spotify",
      copyDesktopLabel: "Copier le lien pour ordinateur",
      copiedDesktopLabel: "Lien copié",
      uploadZipCta: "Importer mon ZIP",
    },
    discoveries: {
      eyebrow: "Au cœur de vos écoutes",
      title: "Vos statistiques Spotify, avec du vrai contexte",
      description:
        "L’export Spotify est une chronologie complète de vos lectures. Cet outil transforme ces fichiers bruts en courbes, classements et habitudes faciles à lire et à comparer.",
      items: [
        {
          title: "La forme de votre temps d’écoute",
          description: "Suivez vos heures depuis votre première écoute enregistrée, mois par mois, année par année et sur 24 heures.",
        },
        {
          title: "Des classements lisibles",
          description: "Top artistes par durée réelle, top titres par écoutes 30 s+ et top albums issus de l’historique étendu.",
        },
        {
          title: "Des repères fondés sur vos données",
          description: "Créez votre propre Wrapped pour n’importe quelle année passée et suivez vos artistes en hausse ou en retrait.",
        },
        {
          title: "Votre manière d’écouter",
          description: "L’export étendu dévoile votre taux de skip, le mode aléatoire, l’écoute hors ligne et vos appareils.",
        },
      ],
    },
    method: {
      eyebrow: "Méthode de calcul",
      title: "Ce que calcule cet analyseur Spotify",
      description:
        "Playback Stats lit les écoutes musicales issues des Données du compte ou de l’Historique de streaming étendu. Il utilise directement les horodatages et les durées ms_played de Spotify en mémoire, en distinguant le temps total des écoutes qualifiées de 30 secondes et plus.",
      details: [
        {
          title: "Durée d’écoute et tendances",
          description:
            "Additionne chaque valeur ms_played en heures totales et annuelles, avec votre date de première écoute enregistrée, jours actifs et profil horaire.",
        },
        {
          title: "Artistes, titres, albums et évolution",
          description:
            "Classe vos top artistes par heures, vos top titres par écoutes 30 s+ et vos top albums, tout en mettant en lumière vos artistes en hausse et en baisse.",
        },
        {
          title: "Comportement de lecture avancé",
          description:
            "Lorsque ces champs sont présents, compare appareils, taux de skip, mode aléatoire, hors ligne et écoutes complètes.",
        },
      ],
      podcastNote:
        "Les podcasts et livres audio sont exclus volontairement afin que vos classements musicaux restent cohérents. Les indicateurs de comportement apparaissent uniquement lorsqu’ils figurent dans votre export.",
    },
    exportSection: {
      eyebrow: "Avec vos propres fichiers",
      title: "Comment exporter votre historique Spotify",
      description:
        "L’Historique de streaming étendu couvre chaque écoute depuis la création de votre compte (2016–2026 et avant), bien au-delà de Spotify Wrapped ou de l’export annuel classique.",
      openPrivacyLabel: "Ouvrir Confidentialité du compte Spotify",
      extendedGuideLabel: "Guide pas à pas : demander et télécharger l’Historique de streaming étendu (EN)",
      oldWrappedGuideLabel: "Revoir ses anciens Spotify Wrapped (2025, 2024, 2023) (EN)",
      hoursGuideLabel: "Calculer ses heures totales d’écoute Spotify gratuitement (EN)",
      steps: [
        {
          title: "Demander vos données",
          description:
            "Ouvrez Confidentialité Spotify et cochez « Historique de streaming étendu » (laissez les journaux techniques décochés).",
        },
        {
          title: "Télécharger l’archive ZIP",
          description:
            "Confirmez l’e-mail de Spotify puis enregistrez my_spotify_data.zip — inutile de décompresser (un dossier décompressé fonctionne aussi).",
        },
        {
          title: "Importer le ZIP ou les JSON",
          description:
            "Déposez directement my_spotify_data.zip ci-dessus ou sélectionnez vos fichiers Streaming_History_Audio_*.json.",
        },
        {
          title: "Explorer en local",
          description:
            "Le navigateur ne conserve en mémoire que les champs musicaux utiles pour construire votre tableau de bord dans cet onglet.",
        },
      ],
    },
    privacy: {
      title: "Vos données personnelles restent privées",
      description:
        "L’analyseur n’extrait qu’une liste stricte de champs musicaux. Adresses IP, identifiants, pays, recherches, user-agents et journaux techniques ne sont jamais conservés.",
      facts: [
        ["100 % navigateur", "Aucun serveur d’upload"],
        ["Mémoire vive seule", "Actualisez pour effacer"],
        ["Open source", "Code vérifiable"],
      ],
    },
    faq: {
      eyebrow: "Bon à savoir",
      title: "Questions fréquentes sur l’analyseur Spotify",
      items: [
        {
          question: "Puis-je voir mes statistiques Spotify sans me connecter ?",
          answer:
            "Oui. Playback Stats ne demande aucune connexion OAuth ni accès à votre compte. Vous vous connectez uniquement sur le site officiel de Spotify pour demander votre export, puis vous analysez le ZIP ou les JSON en local ici.",
        },
        {
          question: "Quelle est la différence avec Spotify Wrapped 2026 ?",
          answer:
            "Spotify Wrapped 2026 couvre environ janvier à mi-novembre sur l’application mobile et masque les rétrospectives des années précédentes. Playback Stats vous permet d’explorer toute votre histoire, vos heures cumulées, chaque année (2016–2026) et vos skips toute l’année.",
        },
        {
          question: "Comment connaître mon nombre total d’heures d’écoute sur Spotify gratuitement ?",
          answer:
            "L’Historique de streaming étendu contient la durée exacte (ms_played) de chaque titre écouté depuis l’ouverture de votre compte. Playback Stats additionne gratuitement ces durées dans votre navigateur, sans abonnement tiers.",
        },
        {
          question: "Mes fichiers Spotify sont-ils envoyés sur un serveur ?",
          answer:
            "Non. Tout le traitement s’effectue dans la mémoire de cet onglet. Il n’existe aucune API d’upload. Si vous cliquez sur Lecture pour un titre, votre navigateur charge directement le lecteur officiel Spotify.",
        },
        {
          question: "Quel export Spotify choisir ?",
          answer:
            "L’Historique de streaming étendu est recommandé pour accéder à toutes vos années, aux albums, aux liens de lecture et aux statistiques de skip/aléatoire. Les Données du compte (environ 1 an) fonctionnent aussi en complément.",
        },
        {
          question: "Pourquoi distinguer le temps total des écoutes 30 s+ ?",
          answer:
            "Le temps total inclut chaque milliseconde écoutée. Le seuil de 30 secondes évite que les titres passés au bout de quelques secondes ne faussent votre classement des chansons les plus écoutées.",
        },
        {
          question: "Puis-je voir mes top albums Spotify, mon taux de skip et mes appareils ?",
          answer:
            "Oui. Avec l’Historique de streaming étendu, le tableau de bord gratuit affiche automatiquement vos top albums, votre taux de skip, vos écoutes terminées naturellement, le mode aléatoire, le hors ligne et la répartition par appareil.",
        },
        {
          question: "Puis-je recréer un Spotify Wrapped pour n’importe quelle année passée ?",
          answer:
            "Oui. Filtrez sur toute la durée, les 12 derniers mois ou chaque année de votre export (2025, 2024, 2023…) pour consulter vos classements, votre date de première écoute et l’évolution de vos artistes d’une période à l’autre, sans connexion Spotify.",
        },
        {
          question: "Que deviennent mes statistiques si j’actualise la page ?",
          answer:
            "Les fichiers et le tableau de bord restent uniquement dans la mémoire vive de cet onglet. Un rafraîchissement ou la fermeture de l’onglet efface tout instantanément.",
        },
      ],
    },
    youtubeBanner: {
      eyebrow: "YouTube",
      title: "Envie aussi de voir vos chaînes YouTube les plus regardées ?",
      primaryCta: "Analyseur YouTube",
      secondaryCta: "Guide top chaînes",
    },
  },

  es: {
    meta: {
      title: "Analizar historial de Spotify — Horas totales y estadísticas más allá de Wrapped | Playback Stats",
      description:
        "Analiza tu historial de reproducción de Spotify (ZIP o JSON) en local y sin iniciar sesión. Consulta tus horas escuchadas totales, años anteriores (2016–2026) más allá de Spotify Wrapped, top artistas y hábitos.",
      ogDescription:
        "Ve mucho más allá de Spotify Wrapped 2026 sin vincular tu cuenta. Importa tu ZIP o JSON de Spotify en tu navegador para ver horas totales, años pasados y gráficas privadas.",
      twitterDescription:
        "Analizador privado del historial de Spotify sin login: horas totales escuchadas, años pasados (2016–2026) más allá de Wrapped, top artistas y hábitos.",
      ogLocale: "es_ES",
      ogImageAlt: "Playback Stats — Analizador del historial de Spotify",
      appName: "Playback Stats — Analizador de historial de Spotify",
    },
    hero: {
      badge: "100 % local — tus archivos nunca salen de este navegador",
      titlePrefix: "Analiza tu",
      titleHighlight: "historial de Spotify",
      description:
        "Ve más allá de Spotify Wrapped 2026 sin iniciar sesión. Importa tu archivo ZIP o JSON de Spotify para descubrir tus horas totales escuchadas, revivir años anteriores (2016–2026) y explorar tus artistas, canciones, rachas y hábitos de reproducción en privado.",
      exploreSample: "Explorar ejemplo interactivo",
      openingSample: "Abriendo ejemplo…",
      previewFirst: "Ver vista previa primero",
      loadingDashboard: "Cargando tu panel de Spotify…",
      promises: [
        { label: "Tu línea de tiempo", detail: "Tendencias por mes y por año" },
        { label: "Tus favoritos", detail: "Artistas por horas y temas por 30 s+" },
        { label: "Tu ritmo", detail: "Horarios, días de la semana y rachas" },
      ],
      trustLine:
        "Sin iniciar sesión en Spotify, sin clave API y sin subir archivos a ningún servidor. Las métricas principales se calculan de forma local; el Roast con IA y los reproductores solo se activan si haces clic.",
    },
    upload: {
      title: "Trae tu historial de Spotify",
      subtitleBeforeZip: "Suelta aquí tu exportación",
      subtitleAfterZip: "o tus archivos JSON de Spotify, o elige la carpeta descomprimida.",
      chooseZipOrJson: "Elegir ZIP o JSON",
      chooseFolder: "Elegir carpeta",
      privacyLine: "Tus archivos se quedan en esta pestaña y nunca se suben",
      waitPrompt: "¿Todavía no tienes tu ZIP de Spotify?",
      exportStepsLink: "Pasos de exportación",
      waitBodyBeforeStrong: "Spotify tarda unos días en enviarte el",
      waitBodyStrong: "Historial de reproducción ampliado",
      waitBodyAfterStrong:
        "(deja desmarcada la Información técnica del registro y confirma el correo). Mientras esperas, explora el ejemplo interactivo.",
      openPrivacy: "Abrir Privacidad de Spotify",
      trySample: "Probar ejemplo",
      openingSample: "Abriendo ejemplo…",
      copyDesktopLabel: "Copiar enlace para PC",
      copiedDesktopLabel: "Enlace copiado",
      bestResultsBeforeZip: "Mejores resultados:",
      bestResultsMiddle: "o",
      bestResultsAfterStandard: "del Historial de reproducción ampliado. También funcionan los archivos estándar",
      analyzeCta: "Analizar mi historial de Spotify",
      clearSelectionAria: "Quitar archivos seleccionados",
      fileSingular: "archivo",
      filePlural: "archivos",
      selectedSuffix: "seleccionados",
      ignoredSuffix: "otros archivos o duplicados omitidos",
      moreFilesPrefix: "+",
      moreFilesSuffix: "archivos más",
      stageExtracting: "Extrayendo",
      stageReading: "Leyendo",
      stageDedup: "Eliminando solapamientos y duplicados",
      stageBuilding: "Construyendo tu resumen musical",
      stageReady: "Tu panel está listo",
      errors: {
        unsupportedFormat:
          "No se encontraron archivos ZIP o JSON de Spotify. Elige tu ZIP de Spotify, los JSON de historial de reproducción o la carpeta descomprimida.",
        zipTooLarge: "El archivo ZIP de Spotify supera el límite de tamaño local.",
        jsonTooLarge: "Uno de los archivos JSON supera el límite local de 250 MB por archivo.",
        totalJsonTooLarge: "Los archivos JSON seleccionados superan el límite local total de 1 GB.",
        emptyHistory:
          "No se encontraron reproducciones de música en estos archivos JSON. Asegúrate de elegir Streaming_History_Audio_*.json (o StreamingHistory_music_*.json) con canciones reproducidas.",
        youtubeExport:
          "Este archivo parece una exportación de YouTube de Google Takeout, no de Spotify. Abre el analizador de YouTube para procesar este mismo archivo en tu navegador.",
        technicalLogsOnly:
          "Estos archivos parecen ser «Información técnica del registro» o solo historial de video/pódcast, sin reproducciones de música. Solicita «Datos de la cuenta» o «Historial de reproducción ampliado» y elige Streaming_History_Audio_*.json.",
        invalidJson:
          "Este archivo JSON parece incompleto o dañado y no se pudo leer. Vuelve a descargarlo sin modificar o selecciona directamente el archivo ZIP original de Spotify.",
        noMatchInZip:
          "No se encontraron archivos JSON de historial de Spotify dentro de este ZIP. Comprueba que sea el archivo de «Datos de la cuenta» o «Historial de reproducción ampliado» (con Streaming_History_Audio_*.json).",
        openYoutubeAnalyzer: "Abrir analizador de YouTube",
        openSpotifyPrivacy: "Abrir privacidad de Spotify",
        zipMemoryLimit:
          "Este ZIP de Spotify supera el límite seguro de memoria local. Descomprímelo y selecciona directamente los archivos JSON.",
        zipReadFailed:
          "No se pudo leer este ZIP en local. Intenta descomprimirlo y elegir directamente los archivos JSON de historial.",
        genericFailed:
          "No pudimos analizar esos archivos. Comprueba que sean exportaciones ZIP o JSON originales de Spotify.",
      },
    },
    preview: {
      badge: "Vista previa interactiva",
      heading: "Mira todo lo que desbloquea tu historial ampliado — antes de que llegue tu ZIP",
      subheading:
        "Datos de ejemplo (18 meses, 1.674 reproducciones válidas de 30 s+). Cambia de pestaña o periodo aquí abajo, o abre el panel de ejemplo completo en un clic.",
      periodAriaLabel: "Periodo de vista previa",
      period2026: "2026",
      periodAll: "Histórico",
      tablistAriaLabel: "Secciones de vista previa de Spotify",
      tabs: {
        artists: "Top artistas y canciones",
        habits: "Hábitos avanzados",
        roast: "Roast IA y recibo",
      },
      kpiHours: "Horas escuchadas",
      kpiPlays: "Reproducciones 30 s+",
      kpiActiveDays: "Días activos",
      kpiStreak: "Mejor racha",
      daysUnit: "días",
      topArtistsHeading: "Top artistas por horas escuchadas",
      sampleTag: "Ejemplo",
      topTracksHeading: "Canciones más repetidas (30 s+)",
      qualifiedPlaysTag: "Reproducciones 30 s+",
      vaultHint: "El panel completo también incluye Top 100, búsqueda en tu historial y exportación a CSV.",
      habitsEyebrow: "Hábitos de reproducción (Historial ampliado)",
      habitsDescription:
        "Spotify Wrapped no muestra cómo escuchas realmente. El Historial ampliado revela tu tasa de saltos, temas escuchados hasta el final, modo aleatorio y escucha sin conexión.",
      metricNaturalEnd: "Escuchadas completas",
      metricSkipRate: "Tasa de saltos",
      metricShuffle: "Modo aleatorio",
      metricOffline: "Sin conexión",
      habitsTipBeforeStrong: "Consejo: solicita el",
      habitsTipStrong: "Historial de reproducción ampliado",
      habitsTipAfterStrong: "en Privacidad de Spotify para ver estas métricas y reproducir vistas previas.",
      devicesEyebrow: "Dispositivos y ritmo semanal",
      devicesDescription:
        "Compara desde qué dispositivos acumulas más horas y si escuchas más música entre semana o el fin de semana.",
      weekdayShare: "Entre semana",
      weekendShare: "Fin de semana",
      weekdayRange: "Lun–Vie",
      weekendRange: "Sáb–Dom",
      roastBadge: "Vista previa de Roast IA",
      receiptHeader: "RECIBO DE SPOTIFY",
      receiptTotalHours: "HORAS TOTALES",
      receiptQualifiedPlays: "REPRODUCCIONES 30 S+",
      receiptLongestStreak: "MEJOR RACHA",
      receiptDaysUnit: "DÍAS",
      receiptFooter: "EJEMPLO · PNG COMPARTIBLE E HISTORIA 9:16",
      openSampleCta: "Abrir panel de ejemplo completo",
      openingSampleCta: "Abriendo panel de ejemplo…",
      requestExportCta: "Solicitar datos a Spotify",
      copyDesktopLabel: "Copiar enlace para PC",
      copiedDesktopLabel: "Enlace copiado",
      uploadZipCta: "Subir mi ZIP",
    },
    discoveries: {
      eyebrow: "Dentro de tu historial",
      title: "Estadísticas de Spotify con verdadero contexto",
      description:
        "Tu exportación de Spotify registra cada reproducción con fecha y duración exacta. Este analizador convierte esos datos en patrones claros que puedes comparar año a año.",
      items: [
        {
          title: "La forma de tu tiempo",
          description: "Sigue tus horas desde tu primera reproducción registrada por mes, año, día de la semana y franja horaria.",
        },
        {
          title: "Favoritos bien medidos",
          description: "Top artistas por horas reales, top canciones por reproducciones válidas de 30 s+ y top álbumes del historial ampliado.",
        },
        {
          title: "Tu historia respaldada por datos",
          description: "Crea tu propio Wrapped para cualquier año pasado, detecta artistas al alza o a la baja y sigue tus rachas.",
        },
        {
          title: "Cómo escuchas música",
          description: "El historial ampliado destapa tasa de saltos, modo aleatorio, modo offline y dispositivos.",
        },
      ],
    },
    method: {
      eyebrow: "Cómo funciona el cálculo",
      title: "Qué calcula este analizador del historial de Spotify",
      description:
        "Playback Stats lee los registros musicales de tus Datos de la cuenta o del Historial de reproducción ampliado. Usa directamente las marcas de tiempo y milisegundos (ms_played) de Spotify en memoria, separando el tiempo total de las reproducciones válidas de al menos 30 segundos.",
      details: [
        {
          title: "Horas escuchadas y tendencias",
          description:
            "Suma los valores ms_played de Spotify en horas totales y anuales, fecha de tu primera escucha registrada, días activos y reloj de 24 horas.",
        },
        {
          title: "Artistas, canciones, álbumes y cambios",
          description:
            "Clasifica top artistas por tiempo, top temas por reproducciones 30 s+ y top álbumes, mostrando también artistas en subida y enfriamiento entre periodos.",
        },
        {
          title: "Comportamiento del historial ampliado",
          description:
            "Cuando existen esos campos, compara dispositivos, tasa de saltos, modo aleatorio, reproducción sin conexión y canciones completas.",
        },
      ],
      podcastNote:
        "Los pódcasts y audiolibros se excluyen a propósito para mantener limpios tus rankings musicales. Las métricas de comportamiento solo aparecen si tu exportación incluye esos campos ampliados.",
    },
    exportSection: {
      eyebrow: "Usa tus propios datos",
      title: "Cómo descargar tu historial de Spotify",
      description:
        "El Historial de reproducción ampliado abarca cada canción desde que creaste tu cuenta (2016–2026 y antes), mucho más completo que Spotify Wrapped o los Datos de la cuenta de 1 año.",
      openPrivacyLabel: "Abrir Privacidad de la cuenta de Spotify",
      extendedGuideLabel: "Guía paso a paso: solicitar y descargar el Historial de reproducción ampliado (EN)",
      oldWrappedGuideLabel: "Cómo ver tu Spotify Wrapped de años anteriores (2025, 2024, 2023) (EN)",
      hoursGuideLabel: "Cómo ver el total de horas escuchadas en Spotify gratis (EN)",
      steps: [
        {
          title: "Solicita tus datos",
          description:
            "Entra en Privacidad de Spotify y marca «Historial de reproducción ampliado». Deja sin marcar la información técnica del registro.",
        },
        {
          title: "Descarga tu archivo ZIP",
          description:
            "Confirma el correo de Spotify y guarda my_spotify_data.zip cuando llegue: no hace falta descomprimirlo (aunque las carpetas descomprimidas también funcionan).",
        },
        {
          title: "Elige el ZIP o los JSON",
          description:
            "Arrastra my_spotify_data.zip arriba o selecciona tus archivos Streaming_History_Audio_*.json.",
        },
        {
          title: "Explora en privado",
          description:
            "El navegador solo conserva en memoria los campos musicales seguros y arma tu panel al instante en esta pestaña.",
        },
      ],
    },
    privacy: {
      title: "Tus datos personales siguen siendo tuyos",
      description:
        "El analizador aplica una lista blanca estricta de campos musicales. Nunca guarda direcciones IP, nombres de usuario, códigos de país, búsquedas ni registros técnicos.",
      facts: [
        ["Solo navegador", "Sin servidor de subida"],
        ["Solo memoria", "Recarga para borrar"],
        ["Código abierto", "Reglas auditables"],
      ],
    },
    faq: {
      eyebrow: "Conviene saber",
      title: "Preguntas frecuentes sobre el analizador de Spotify",
      items: [
        {
          question: "¿Puedo ver mis estadísticas de Spotify sin iniciar sesión?",
          answer:
            "Sí. Playback Stats no pide login ni permisos OAuth sobre tu cuenta. Solo entras en Spotify por tu cuenta para solicitar tu copia de datos y luego analizas el ZIP o los JSON en local aquí.",
        },
        {
          question: "¿En qué se diferencia de Spotify Wrapped 2026?",
          answer:
            "Spotify Wrapped 2026 resume aproximadamente de enero a mediados de noviembre en la app móvil y oculta las historias de años pasados. Aquí puedes revisar cualquier día del año tus horas históricas totales, comparar 2016–2026 y ver saltos, modo aleatorio y dispositivos.",
        },
        {
          question: "¿Puedo calcular gratis mis horas totales escuchadas en Spotify desde siempre?",
          answer:
            "Sí. El Historial de reproducción ampliado trae los milisegundos exactos (ms_played) de cada canción desde que abriste tu cuenta. Playback Stats suma tus horas totales gratis y en tu navegador, sin pagar suscripciones.",
        },
        {
          question: "¿Se suben mis archivos de Spotify a algún servidor?",
          answer:
            "No. El análisis ocurre dentro de esta pestaña sin API de subida ni almacenamiento externo. Solo si haces clic en reproducir una canción, tu navegador carga el reproductor oficial incrustado de Spotify.",
        },
        {
          question: "¿Qué exportación debo pedir: Datos de la cuenta o Historial ampliado?",
          answer:
            "Recomendamos el Historial de reproducción ampliado porque incluye toda la vida de tu cuenta, álbumes, enlaces de canciones y datos de saltos/aleatorio. Los Datos de la cuenta (último año) también son compatibles como alternativa más rápida.",
        },
        {
          question: "¿Por qué se marcan las reproducciones de 30 s+?",
          answer:
            "Tus horas totales incluyen cada milisegundo escuchado, pero el ranking de canciones exige al menos 30 segundos para que los toques accidentales o saltos inmediatos no alteren tus temas favoritos.",
        },
        {
          question: "¿Puedo ver mis álbumes más escuchados, tasa de saltos y dispositivos usados?",
          answer:
            "Sí. Al importar el Historial de reproducción ampliado, el panel gratuito muestra automáticamente tus álbumes más escuchados, tasa de saltos, canciones terminadas de forma natural, modo aleatorio, uso sin conexión y horas por dispositivo.",
        },
        {
          question: "¿Puedo generar un Spotify Wrapped de cualquier año pasado o comparar años?",
          answer:
            "Sí. Cambia entre Todo el historial, Últimos 12 meses o cualquier año individual incluido en tu archivo (2025, 2024, 2023…) para revisar rankings, fecha de primera reproducción y artistas que subieron o bajaron entre periodos, sin iniciar sesión.",
        },
        {
          question: "¿Qué pasa con mis datos cuando recargo la página?",
          answer:
            "Los archivos seleccionados y tu panel viven solo en la memoria de esta pestaña. Al recargar o cerrar la pestaña desaparecen de inmediato.",
        },
      ],
    },
    youtubeBanner: {
      eyebrow: "YouTube",
      title: "¿También quieres ver tus canales más vistos y estadísticas de YouTube?",
      primaryCta: "Analizador de YouTube",
      secondaryCta: "Guía de top canales",
    },
  },

  ja: {
    meta: {
      title: "Spotify 再生履歴を分析 — まとめ(Wrapped)を超える総再生時間＆年別統計 | Playback Stats",
      description:
        "Spotify の拡張ストリーミング履歴（ZIP / JSON）をログイン不要・ブラウザ完結で分析。Spotify まとめ（Wrapped 2026）では見られない全期間の総再生時間、過去年（2016〜2026）、トップアーティスト、スキップ率まで可視化します。",
      ogDescription:
        "Spotify ログイン不要でローカル分析。my_spotify_data.zip を読み込むだけで、全期間の累計再生時間・年別ランキング・時間帯ヒートマップを作成できます。",
      twitterDescription:
        "ログイン不要・ブラウザ内完結の Spotify 再生履歴アナライザー。累計再生時間、過去年の振り返り、スキップ率・聴取リズムをプライベートに分析。",
      ogLocale: "ja_JP",
      ogImageAlt: "Playback Stats — Spotify 再生履歴アナライザー",
      appName: "Playback Stats — Spotify 再生履歴アナライザー",
    },
    hero: {
      badge: "100% ローカル処理 — ファイルはブラウザの外へ送信されません",
      titlePrefix: "",
      titleHighlight: "Spotify 再生履歴",
      titleSuffix: "をプライベート分析",
      description:
        "Spotify まとめ（Wrapped 2026）の枠を超えて、アカウント作成時からの累計再生時間・過去年（2016〜2026）の振り返り・トップアーティスト・リピート曲・スキップ傾向まで、ログイン不要でブラウザ内だけで可視化します。",
      exploreSample: "インタラクティブ見本を開く",
      openingSample: "サンプルを開いています…",
      previewFirst: "まずは画面イメージを見る",
      loadingDashboard: "Spotify ダッシュボードを読み込んでいます…",
      promises: [
        { label: "聴取タイムライン", detail: "月別・年別の再生時間推移" },
        { label: "お気に入り傾向", detail: "再生時間順アーティスト＆30秒以上再生曲" },
        { label: "聴取リズム", detail: "時間帯・曜日ヒートマップ＆連続記録" },
      ],
      trustLine:
        "Spotify ログイン・API キー・サーバーアップロードは一切不要。基本分析はタブ内で完結し、AI毒舌診断や試聴プレイヤーはクリックした時だけ動作します。",
    },
    upload: {
      title: "Spotify の履歴データを読み込む",
      subtitleBeforeZip: "Spotify のデータエクスポート",
      subtitleAfterZip: "または JSON ファイルをドロップするか、解凍済みフォルダを選択してください。",
      chooseZipOrJson: "ZIP / JSON を選択",
      chooseFolder: "フォルダを選択",
      privacyLine: "ファイルはこのタブ内だけで解析され、外部送信されません",
      waitPrompt: "まだ Spotify の ZIP ファイルをお持ちでないですか？",
      exportStepsLink: "取得手順を見る",
      waitBodyBeforeStrong: "Spotify から",
      waitBodyStrong: "拡張ストリーミング履歴",
      waitBodyAfterStrong:
        "が届くまで通常数日かかります（「技術ログ情報」は外し、確認メールを承認）。待つ間にサンプルを体験できます。",
      openPrivacy: "Spotify プライバシー設定を開く",
      trySample: "サンプルを試す",
      openingSample: "サンプルを開いています…",
      copyDesktopLabel: "PC用にリンクをコピー",
      copiedDesktopLabel: "コピーしました",
      bestResultsBeforeZip: "おすすめ：",
      bestResultsMiddle: "または",
      bestResultsAfterStandard: "（拡張ストリーミング履歴）。標準の",
      analyzeCta: "再生履歴を分析する",
      clearSelectionAria: "選択したファイルをクリア",
      fileSingular: "件のファイル",
      filePlural: "件のファイル",
      selectedSuffix: "を選択中",
      ignoredSuffix: "件の対象外・重複ファイルをスキップ",
      moreFilesPrefix: "ほか",
      moreFilesSuffix: "件のファイル",
      stageExtracting: "解凍中：",
      stageReading: "読み込み中：",
      stageDedup: "重複・期間被りレコードを整理しています",
      stageBuilding: "リスニング傾向を集計しています",
      stageReady: "ダッシュボードの準備ができました",
      errors: {
        unsupportedFormat:
          "Spotify の ZIP または JSON ファイルが見つかりませんでした。my_spotify_data.zip、ストリーミング履歴 JSON、または解凍済みフォルダを選択してください。",
        zipTooLarge: "選択された Spotify ZIP ファイルはローカル処理の上限サイズを超えています。",
        jsonTooLarge: "選択された JSON ファイルの中に 250 MB の上限を超えるものがあります。",
        totalJsonTooLarge: "選択された JSON ファイルの合計サイズがローカル処理上限（1 GB）を超えています。",
        emptyHistory:
          "この JSON ファイル内に音楽の再生レコードが見つかりませんでした。再生履歴を含む Streaming_History_Audio_*.json（または StreamingHistory_music_*.json）を選択しているかご確認ください。",
        youtubeExport:
          "Spotify ではなく YouTube の Google Takeout ファイルのようです。YouTube 分析ページを開くと、このファイルをそのままブラウザ内でローカル集計できます。",
        technicalLogsOnly:
          "「技術ログ情報」または動画・ポッドキャスト専用ファイルのため、音楽の再生履歴が含まれていません。「アカウントデータ」または「拡張ストリーミング履歴」をリクエストし、Streaming_History_Audio_*.json を選択してください。",
        invalidJson:
          "JSON ファイルが破損しているか不完全なため読み込めませんでした。未加工のファイルを再ダウンロードするか、元の Spotify ZIP アーカイブをそのまま選択してください。",
        noMatchInZip:
          "この ZIP 内に Spotify の再生履歴 JSON が見つかりませんでした。Streaming_History_Audio_*.json や endsong_*.json を含む「アカウントデータ」または「拡張ストリーミング履歴」の ZIP かご確認ください。",
        openYoutubeAnalyzer: "YouTube 分析を開く",
        openSpotifyPrivacy: "Spotify プライバシー設定を開く",
        zipMemoryLimit:
          "この ZIP はブラウザの安全上限サイズを超えています。いったん解凍し、中の Streaming_History_Audio_*.json を直接選択してください。",
        zipReadFailed:
          "ZIP アーカイブをローカルで読み込めませんでした。解凍して JSON ファイルを直接選択してお試しください。",
        genericFailed:
          "ファイルを解析できませんでした。未加工の Spotify 公式 ZIP / JSON エクスポートかご確認ください。",
      },
    },
    preview: {
      badge: "インタラクティブ・サンプルプレビュー",
      heading: "拡張ストリーミング履歴で分かること — ZIP が届く前に体験",
      subheading:
        "サンプルデータ（18ヶ月・30秒以上の有効再生 1,674回）です。下のタブや期間を切り替えたり、ワンクリックでフル版のサンプル画面を開けます。",
      periodAriaLabel: "プレビュー期間の切り替え",
      period2026: "2026年",
      periodAll: "全期間",
      tablistAriaLabel: "Spotify サンプルプレビューのタブ",
      tabs: {
        artists: "トップアーティスト＆曲",
        habits: "スキップ＆再生傾向",
        roast: "AI毒舌診断＆レシート",
      },
      kpiHours: "総再生時間",
      kpiPlays: "30秒以上の再生",
      kpiActiveDays: "聴いた日数",
      kpiStreak: "最長連続記録",
      daysUnit: "日",
      topArtistsHeading: "再生時間順 トップアーティスト",
      sampleTag: "サンプル",
      topTracksHeading: "リピートが多い曲（30秒以上）",
      qualifiedPlaysTag: "有効再生数",
      vaultHint: "フル版では Top 100 一覧・履歴の即時検索・CSV 書き出しも使えます。",
      habitsEyebrow: "聴き方のクセ（拡張ストリーミング履歴）",
      habitsDescription:
        "Spotify まとめでは分からないスキップ率、最後まで聴き切った割合、シャッフル比率、オフライン再生まで細かく可視化します。",
      metricNaturalEnd: "最後まで完聴",
      metricSkipRate: "スキップ率",
      metricShuffle: "シャッフル再生",
      metricOffline: "オフライン再生",
      habitsTipBeforeStrong: "ヒント：Spotify プライバシー設定で",
      habitsTipStrong: "拡張ストリーミング履歴",
      habitsTipAfterStrong: "をリクエストすると、これらの指標と公式プレイヤー試聴が使えます。",
      devicesEyebrow: "再生デバイス＆曜日バランス",
      devicesDescription: "どの端末でどれだけ聴いているか、平日と週末の聴取バランスを比較できます。",
      weekdayShare: "平日の割合",
      weekendShare: "週末の割合",
      weekdayRange: "月〜金",
      weekendRange: "土日",
      roastBadge: "サンプル AI毒舌診断",
      receiptHeader: "SPOTIFY レシート",
      receiptTotalHours: "総再生時間",
      receiptQualifiedPlays: "30秒以上の再生",
      receiptLongestStreak: "最長連続記録",
      receiptDaysUnit: "日",
      receiptFooter: "サンプル · シェア用 PNG ＆ 9:16 ストーリー対応",
      openSampleCta: "フル版のサンプルダッシュボードを開く",
      openingSampleCta: "サンプルを開いています…",
      requestExportCta: "Spotify データを取得",
      copyDesktopLabel: "PC用にリンクをコピー",
      copiedDesktopLabel: "コピーしました",
      uploadZipCta: "自分の ZIP を読み込む",
    },
    discoveries: {
      eyebrow: "履歴から見えること",
      title: "数字だけじゃない、文脈つきの Spotify 統計",
      description:
        "Spotify のデータエクスポートには、1曲ごとの再生時刻と再生ミリ秒が記録されています。見やすいグラフと指標に変換して、自分の音楽ライフを俯瞰できます。",
      items: [
        {
          title: "聴取時間のカーブ",
          description: "最初の再生記録日から月別・年別の推移、曜日×24時間のヒートマップまで一目で把握できます。",
        },
        {
          title: "納得感のあるランキング",
          description: "アーティストは実再生時間、楽曲は30秒以上の有効再生回数、さらに拡張履歴からトップアルバムも集計します。",
        },
        {
          title: "データに基づく発見",
          description: "過去の任意年ごとのマイまとめ（Wrapped）作成に加え、急上昇・落ち着いたアーティストの変化や連続日数を算出。",
        },
        {
          title: "聴き方のクセまで可視化",
          description: "拡張履歴ならスキップ率・シャッフル・オフライン・端末比率・完聴率まで確認可能。",
        },
      ],
    },
    method: {
      eyebrow: "集計ロジック",
      title: "この Spotify 履歴アナライザーが計算する内容",
      description:
        "Playback Stats は標準のアカウントデータまたは拡張ストリーミング履歴から音楽再生レコードを読み取ります。Spotify 公式のタイムスタンプと再生ミリ秒（ms_played）のみをメモリ上で集計し、総再生時間と30秒以上の有効再生回数を明確に分けて表示します。",
      details: [
        {
          title: "総再生時間と推移",
          description: "全レコードの ms_played を合計し、全期間・年別の総再生時間、最古の再生記録日、聴取日数、時間帯分布を算出します。",
        },
        {
          title: "アーティスト・曲・アルバムと推移",
          description: "再生時間ベースのトップアーティスト、30秒以上再生ベースのトップ楽曲、トップアルバムに加え、期間比較での上昇／減少アーティストも表示します。",
        },
        {
          title: "拡張履歴の再生行動",
          description: "拡張フィールドが含まれる場合、再生端末・スキップ率・シャッフル率・オフライン率・完聴率を比較できます。",
        },
      ],
      podcastNote:
        "音楽ランキングの精度を保つため、ポッドキャストやオーディオブックのエピソードは対象外にしています。行動指標は対応フィールドを含むエクスポートを読み込んだ時のみ表示されます。",
    },
    exportSection: {
      eyebrow: "自分のデータで試す",
      title: "Spotify 再生履歴の取得ステップ",
      description:
        "拡張ストリーミング履歴にはアカウント作成時からの全再生記録が含まれており、Spotify まとめ（Wrapped）や直近1年のみのアカウントデータより遥かに深い分析が可能です。",
      openPrivacyLabel: "Spotify アカウントのプライバシー設定を開く",
      extendedGuideLabel: "詳細ガイド：Spotify 拡張ストリーミング履歴の申請・ダウンロード方法（英語）",
      oldWrappedGuideLabel: "過去の Spotify まとめ（2025・2024・2023）を振り返る方法（英語）",
      hoursGuideLabel: "Spotify の全期間・総再生時間を無料で見る方法（英語）",
      steps: [
        {
          title: "プライバシー設定から申請",
          description:
            "Spotify のプライバシー設定を開き、「拡張ストリーミング履歴」にチェックを入れてリクエストします（「技術ログ情報」は不要です）。",
        },
        {
          title: "ZIP ファイルを保存",
          description:
            "確認メールを承認後、Spotify から届いた my_spotify_data.zip を保存します。解凍せずそのまま読み込めます（解凍フォルダも対応）。",
        },
        {
          title: "ZIP または JSON を選択",
          description:
            "my_spotify_data.zip をそのままドロップするか、Streaming_History_Audio_*.json を選択してください。",
        },
        {
          title: "ブラウザ内で即座に分析",
          description:
            "安全な再生フィールドだけをタブのメモリに読み込み、その場でダッシュボードを生成します。",
        },
      ],
    },
    privacy: {
      title: "個人データは手元に残すべきです",
      description:
        "パーサーは許可リスト方式で音楽再生フィールドのみを読み取ります。IP アドレス、ユーザー名、国コード、検索履歴、端末ログは一切保持しません。",
      facts: [
        ["ブラウザ完結", "送信エンドポイントなし"],
        ["メモリ上のみ", "再読み込みで即消去"],
        ["オープンソース", "全ロジックを公開"],
      ],
    },
    faq: {
      eyebrow: "よくある質問",
      title: "Spotify 再生履歴アナライザー FAQ",
      items: [
        {
          question: "Spotify にログインせずに統計を見られますか？",
          answer:
            "はい。Playback Stats は Spotify 連携（OAuth）やログインを必要としません。ご自身で Spotify 公式からデータエクスポートをダウンロードし、このブラウザ上で ZIP / JSON をローカル分析する仕組みです。",
        },
        {
          question: "Spotify まとめ（Wrapped 2026）との違いは何ですか？",
          answer:
            "公式の Spotify まとめはアプリ内で1月〜11月中旬ごろを振り返る期間限定イベントで、過去の年のストーリーは見返せなくなります。Playback Stats なら季節を問わず、全期間の累計再生時間や2016〜2026年の各年比較、スキップ率まで自由に確認できます。",
        },
        {
          question: "全期間の総再生時間（何時間聴いたか）を無料で計算できますか？",
          answer:
            "はい。有料プランが必要な外部アプリ（stats.fm Plus 等）を使わなくても、拡張ストリーミング履歴の ms_played をブラウザ内で直接合算し、全期間および年別の正確な再生時間を無料で算出できます。",
        },
        {
          question: "アップロードした Spotify データはサーバーに保存されますか？",
          answer:
            "いいえ。ファイル解析とグラフ描画はすべてこのタブ内で完結し、アップロード用 API もサーバー保存もありません。曲の再生ボタンを押した場合のみ、ブラウザが Spotify 公式の埋め込みプレイヤーへ直接接続します。",
        },
        {
          question: "「アカウントデータ」と「拡張ストリーミング履歴」のどちらを申請すべきですか？",
          answer:
            "全期間の累計再生時間・過去年の比較・アルバム別集計・スキップ率を見るには「拡張ストリーミング履歴」がおすすめです。直近約1年分の「アカウントデータ」にも対応しています。",
        },
        {
          question: "なぜ30秒以上の再生を別に集計しているのですか？",
          answer:
            "総再生時間にはすべての再生ミリ秒を含めますが、曲別ランキングでは誤タップや即スキップの影響を省くため、30秒以上聴いた再生を有効カウントとして集計しています。",
        },
        {
          question: "トップアルバムやスキップ率、再生端末ごとの割合も見られますか？",
          answer:
            "はい。拡張ストリーミング履歴を読み込むと、無料ダッシュボード上でトップアルバム、スキップ率、自然完聴率、シャッフル比率、オフライン再生比率、端末ごとの聴取時間を自動で表示します。",
        },
        {
          question: "過去の任意の年で自分用の Spotify まとめを作ったり年別比較はできますか？",
          answer:
            "はい。全期間・直近12か月・任意の過去年（2025年・2024年・2023年など）を切り替えてランキングや最初の記録日、期間をまたいだアーティストの増減トレンドをログイン不要で確認できます。",
        },
        {
          question: "ページを再読み込みするとデータはどうなりますか？",
          answer:
            "読み込んだファイルと分析結果はこのタブのメモリ上にしか存在しないため、再読み込みやタブを閉じる操作で即座に消去されます。",
        },
      ],
    },
    youtubeBanner: {
      eyebrow: "YouTube",
      title: "YouTube の視聴履歴やよく見たチャンネルも分析してみませんか？",
      primaryCta: "YouTube アナライザー",
      secondaryCta: "よく見たチャンネル解説",
    },
  },
}

export function getSpotifyContent(locale: Locale): SpotifyPageContent {
  return spotifyContent[locale] ?? spotifyContent.en
}

export function buildSpotifyMetadata(locale: Locale): Metadata {
  const content = getSpotifyContent(locale)
  const canonical = `${baseUrl}${localizeSpotifyPath(locale)}`

  return {
    title: content.meta.title,
    description: content.meta.description,
    alternates: {
      canonical,
      languages: getSpotifyLanguageAlternates(),
    },
    openGraph: {
      type: "website",
      url: canonical,
      siteName: "Playback Stats",
      locale: content.meta.ogLocale,
      alternateLocale: locales
        .filter((alternateLocale) => alternateLocale !== locale)
        .map((alternateLocale) => getSpotifyContent(alternateLocale).meta.ogLocale),
      title: content.meta.title,
      description: content.meta.ogDescription,
      images: [
        {
          url: "/og-spotify.jpg",
          width: 1200,
          height: 630,
          alt: content.meta.ogImageAlt,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: content.meta.title,
      description: content.meta.twitterDescription,
      images: ["/og-spotify.jpg"],
    },
    robots: {
      index: true,
      follow: true,
    },
  }
}

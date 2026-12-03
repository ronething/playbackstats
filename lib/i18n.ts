import type { ImportErrorGuidance, YoutubeImportErrorCode } from "@/lib/youtube-import"

export const locales = ["en", "de", "fr", "es", "ja"] as const
export type Locale = (typeof locales)[number]

export const defaultLocale: Locale = "en"

export const localeNames: Record<Locale, string> = {
  en: "English",
  de: "Deutsch",
  fr: "Français",
  es: "Español",
  ja: "日本語",
}

interface LandingContent {
  meta: {
    title: string
    description: string
    socialDescription: string
    ogLocale: string
  }
  promo: {
    label: string
    mobileDescription: string
    desktopDescription: string
    action: string
    ariaLabel: string
  }
  nav: {
    homeAriaLabel: string
    navigationAriaLabel: string
    guide: string
    language: string
    skipToContent: string
    github: string
  }
  hero: {
    badge: string
    titlePrefix: string
    titleHighlight: string
    titleSuffix?: string
    description: string
    trustLine: string
  }
  promises: Array<{ label: string; detail: string }>
  video: {
    eyebrow: string
    title: string
    description: string
    highlights: string[]
    durationLabel: string
    playLabel: string
    playAriaLabel: string
    posterAlt: string
    iframeTitle: string
    privacyNote: string
    watchOnYoutube: string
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
    jsonGuide: string
    channelGuide: string
    limitationTitle: string
    limitationDescription: string
  }
  export: {
    eyebrow: string
    title: string
    description: string
    action: string
    guideAction: string
    steps: Array<{ title: string; description: string }>
  }
  privacy: {
    title: string
    description: string
    facts: Array<{ title: string; detail: string }>
  }
  faq: {
    eyebrow: string
    title: string
    items: Array<{ question: string; answer: string }>
  }
  footer: {
    privacyStatement: string
    jsonGuide: string
    topChannels: string
    topVideos: string
    recapFix: string
    spotifyGuide: string
    privacy: string
    terms: string
  }
  upload: {
    chooseAriaLabel: string
    dropTitle: string
    idleTitle: string
    descriptionStart: string
    chooseFile: string
    formats: string
    localNote: string
    mobileFileHint: string
    inAppBrowserTip: string
    noFilePrompt: string
    openTakeout: string
    seeExportSteps: string
    processedLocally: string
    removeFile: string
    analyze: string
    progress: {
      archive: string
      json: string
      html: string
      summaries: string
      saving: string
      opening: string
    }
    errors: Record<YoutubeImportErrorCode, ImportErrorGuidance>
  }
  dashboard: {
    intlLocale: string
    preparingTitle: string
    preparingSubtitle: string
    emptyTitle: string
    emptyDescription: string
    backToHome: string
    snapshotTitle: string
    snapshotDescription: string
    chooseFileAgain: string
    playStoryAllTime: string
    playStoryPeriod: string
    dnaShareCard: string
    filteredLabel: string
    noMatchTitle: string
    noMatchDescription: string
    resetFilters: string
  }
}

export function isLocale(value: string | null | undefined): value is Locale {
  return locales.includes(value as Locale)
}

export function localizeHome(locale: Locale): string {
  return locale === defaultLocale ? "/" : `/${locale}`
}

export const landingContent: Record<Locale, LandingContent> = {
  en: {
    meta: {
      title: "YouTube Watch History Analyzer & Stats | Playback Stats",
      description:
        "Import a Google Takeout ZIP or watch-history.json to analyze YouTube viewing stats, top channels, streaks, and trends—privately in your browser.",
      socialDescription: "Analyze your YouTube watch history from Google Takeout with private viewing stats, channel rankings, streaks, and trends.",
      ogLocale: "en_US",
    },
    promo: {
      label: "New Year 2027 AI",
      mobileDescription: "1 photo → 2027 fireworks video.",
      desktopDescription: "Wrapping up 2026? Turn 1 photo into a 10s \"Goodbye 2026, Hello 2027\" fireworks video.",
      action: "Create yours",
      ariaLabel: "Create a New Year 2027 AI fireworks video from one photo",
    },
    nav: {
      homeAriaLabel: "Playback Stats home",
      navigationAriaLabel: "Playback Stats navigation",
      guide: "Export guide",
      language: "Language",
      skipToContent: "Skip to content",
      github: "View Playback Stats on GitHub",
    },
    hero: {
      badge: "100% local — your file never leaves this browser",
      titlePrefix: "Analyze your",
      titleHighlight: "YouTube watch history",
      description:
        "Import your Google Takeout ZIP or watch-history.json to explore viewing stats, top channels, routines, and repeat favorites without sending the file to a server.",
      trustLine: "No YouTube login, API key, or server upload. Your browser builds a compact dashboard from the exported JSON.",
    },
    promises: [
      { label: "Your timeline", detail: "Daily activity across your export" },
      { label: "Your channels", detail: "Creators ranked by repeat views" },
      { label: "Your rhythm", detail: "Hours, streaks, and viewing habits" },
    ],
    video: {
      eyebrow: "77-second walkthrough",
      title: "See what your YouTube recap looks like",
      description:
        "Preview the editorial dashboard, 6-slide Story Recap, 7×24 viewing clock, and custom DNA share cards before importing your own Takeout export.",
      highlights: [
        "Filter by 2026, All Time, or exclude YouTube Music, Shorts, and ads",
        "Interactive 6-slide Story Recap and most-replayed video thumbnails",
        "One-click Poster, Ticket, and Cover PNG export rendered locally",
      ],
      durationLabel: "1:17 · DEMO",
      playLabel: "Play 1:17 walkthrough",
      playAriaLabel: "Play the 1 minute 17 second Playback Stats walkthrough video",
      posterAlt: "Playback Stats YouTube watch history dashboard, Story Mode, viewing clock, and DNA share card preview",
      iframeTitle: "Analyze Years of Your YouTube Watch History — 100% Privately (Playback Stats)",
      privacyNote: "Loads YouTube’s privacy-enhanced player only after you click Play.",
      watchOnYoutube: "Watch on YouTube",
    },
    discoveries: {
      eyebrow: "Inside your history",
      title: "YouTube watch history stats, with context",
      description: "This YouTube history analyzer turns your export into patterns you can scan, compare, and understand.",
      items: [
        { title: "Viewing trends", description: "Follow how your viewing changes over days, months, and the full life of your Google history." },
        { title: "Repeat favorites", description: "Find the videos and channels you returned to, with rankings grounded in your own history." },
        { title: "Personal patterns", description: "See your peak hour, favorite day, longest streak, and the shape of your viewing personality." },
        { title: "Private by design", description: "The browser keeps only compact chart data. Your original Takeout file never reaches a server." },
      ],
    },
    method: {
      eyebrow: "How the analysis works",
      title: "What this YouTube history analyzer measures",
      description:
        "Google Takeout's watch-history.json is a chronological list of viewing events. Playback Stats reads each valid video title, channel, and timestamp, then groups those records into useful comparisons without contacting YouTube or Google.",
      details: [
        { title: "Viewing activity", description: "Count watch events by day, month, weekday, and hour to see when your YouTube activity rises or falls." },
        { title: "Videos and channels", description: "Rank repeat videos, compare channel frequency, and measure how concentrated or varied your viewing history is." },
        { title: "Habits over time", description: "Find your first recorded video, busiest day, peak viewing hour, favorite weekday, and longest active streak." },
      ],
      jsonGuide: "Read the watch-history.json field guide",
      channelGuide: "See how channel rankings work",
      limitationTitle: "A deliberate limitation",
      limitationDescription:
        "YouTube's export does not include dependable watch duration for each history event. The dashboard therefore reports views and viewing patterns, not a made-up total watch-time number.",
    },
    export: {
      eyebrow: "Bring your own data",
      title: "How to export YouTube history",
      description: "Google Takeout lets you download watch history without granting this site access to your account.",
      action: "Open Google Takeout",
      guideAction: "See what is inside watch-history.json",
      steps: [
        { title: "Open Google Takeout", description: "Sign in, deselect everything, then choose YouTube and YouTube Music." },
        { title: "Select history (HTML or JSON)", description: "Keep only history under All YouTube data included. The default HTML works out of the box, or switch to JSON under Multiple formats for faster parsing and exact UTC timestamps." },
        { title: "Download the export", description: "Keep the ZIP intact, or unzip it and locate watch-history.json or watch-history.html inside the YouTube history folder." },
        { title: "Explore locally", description: "Choose the Takeout ZIP, watch-history.json, or watch-history.html here. Parsing and analysis run inside this browser tab." },
      ],
    },
    privacy: {
      title: "Personal data should stay personal",
      description:
        "The original Takeout file is read locally and never sent to Playback Stats. Only compact dashboard summaries are stored for the current browser session.",
      facts: [
        { title: "Browser only", detail: "No upload endpoint" },
        { title: "Session only", detail: "Close to clear" },
        { title: "Open source", detail: "Inspect every rule" },
      ],
    },
    faq: {
      eyebrow: "Good to know",
      title: "YouTube history analyzer FAQ",
      items: [
        { question: "How do I see my YouTube stats as a viewer?", answer: "Export your YouTube and YouTube Music history with Google Takeout, then select the Takeout ZIP or resulting watch-history.json file here. Playback Stats turns those viewer records into channel rankings, viewing trends, streaks, and other personal stats without connecting to your YouTube account." },
        { question: "Does my YouTube history get uploaded?", answer: "No. The file is read and summarized locally in your browser. Playback Stats has no upload endpoint for history files." },
        { question: "Do I need a Google or Playback Stats login?", answer: "No. Export the file from Google Takeout, then analyze it without connecting an account or API key." },
        { question: "How far back will the dashboard go?", answer: "The dashboard goes back to the earliest valid watch record in your export. It cannot recover activity from periods when YouTube History was paused, items you deleted or Google removed through auto-delete, or records excluded by your Google activity settings." },
        { question: "What happens when I refresh?", answer: "The original file is never retained. Compact YouTube dashboard data stays only in this browser session and can be cleared by closing it." },
        { question: "Can this calculate my total YouTube watch time?", answer: "No. Google Takeout watch history records when a video was watched, but it does not provide reliable minutes watched for each event. Playback Stats reports viewing activity rather than inventing a watch-time estimate." },
        { question: "Why might the totals differ from YouTube itself?", answer: "The analyzer can only count valid records present in the exported JSON. Deleted history, paused history, private or unavailable videos, and changes to your Google activity settings can affect what the export contains." },
      ],
    },
    footer: {
      privacyStatement: "Your history stays on your device",
      jsonGuide: "JSON guide",
      topChannels: "Top channels",
      topVideos: "Top videos",
      recapFix: "YouTube Recap fix",
      spotifyGuide: "Spotify export guide",
      privacy: "Privacy",
      terms: "Terms",
    },
    upload: {
      chooseAriaLabel: "Choose a Google Takeout ZIP, watch-history.json, or watch-history.html file",
      dropTitle: "Drop it here",
      idleTitle: "Bring your YouTube history",
      descriptionStart: "Drop the Takeout ZIP, JSON, or HTML here, or",
      chooseFile: "choose a file",
      formats: "Takeout .zip, watch-history.json, or watch-history.html",
      localNote: "Archive checks, extraction, and analysis stay in this tab",
      mobileFileHint: "On your phone, check Files → Downloads for takeout-*.zip, watch-history.json, or watch-history.html.",
      inAppBrowserTip: "Using an in-app browser? If the file picker won’t open, tap ⋯ and open this page in Chrome or Safari.",
      noFilePrompt: "Need your file first?",
      openTakeout: "Open Google Takeout",
      seeExportSteps: "3-step guide",
      processedLocally: "processed locally",
      removeFile: "Remove file",
      analyze: "Analyze my watch history",
      progress: {
        archive: "Checking archive and extracting history...",
        json: "Reading JSON locally...",
        html: "Streaming HTML history locally...",
        summaries: "Building private viewing summaries...",
        saving: "Saving this dashboard in the current tab...",
        opening: "Opening your dashboard...",
      },
      errors: {
        html_format: { title: "We could not read the dates in this HTML export", message: "Google Takeout HTML files use localized timestamps, and this file's date format could not be parsed reliably.", action: "In Google Takeout, open Multiple formats under YouTube and YouTube Music, switch history from HTML to JSON, then export again." },
        unsupported_format: { title: "This file type is not supported", message: "Choose a Google Takeout ZIP archive, watch-history.json, or watch-history.html file.", action: "Use an unmodified .zip, .json, or .html file. If your file lives in iCloud or Google Drive, download it onto your device first instead of selecting an undownloaded folder or placeholder." },
        malformed_json: { title: "The history JSON is damaged", message: "The file could not be decoded as valid JSON.", action: "Download the Takeout export again, or choose the original ZIP so Playback Stats can locate the file." },
        incorrect_takeout_path: { title: "YouTube watch history was not found", message: "This archive does not contain recognizable YouTube watch history (it may only include subscriptions or playlists).", action: "In Google Takeout, open YouTube and YouTube Music → All YouTube data included, make sure 'history' is checked, then import the ZIP or its watch-history file." },
        empty_history: { title: "No viewing records were found", message: "The selected history is empty or contains no supported YouTube viewing events.", action: "Check that watch history was enabled and that the export contains the dates you expect." },
        memory_exhaustion: { title: "This export is too large to process safely", message: "The file or archive exceeds a local safety limit, or this browser ran out of memory.", action: "Unzip the archive and select watch-history.json or watch-history.html directly, close other tabs, or try a desktop browser." },
        browser_failure: { title: "The browser could not read this export", message: "A local browser or storage operation failed before the dashboard was ready.", action: "Try again in an up-to-date browser. Your selected file was not uploaded." },
      },
    },
    dashboard: {
      intlLocale: "en-US",
      preparingTitle: "Preparing your viewing archive",
      preparingSubtitle: "Loading your local session data",
      emptyTitle: "Import your YouTube history to open your dashboard",
      emptyDescription: "No saved session was found in this tab. Drop your Takeout ZIP or watch-history.json below to generate your private recap right here.",
      backToHome: "Back to home",
      snapshotTitle: "Showing your saved session summary",
      snapshotDescription: "Your full watch history stays in browser memory only and clears on page reload. Select your file again to filter by year or exclude YouTube Music.",
      chooseFileAgain: "Choose file again",
      playStoryAllTime: "Play Story Recap",
      playStoryPeriod: "Play {period} Story",
      dnaShareCard: "DNA Share Card",
      filteredLabel: "{count} filtered",
      noMatchTitle: "No videos match the current filters",
      noMatchDescription: "All records in this period were excluded by your active toggles. Turn off a filter or reset to inspect your watch history again.",
      resetFilters: "Reset filters",
    },
  },
  de: {
    meta: {
      title: "YouTube-Wiedergabeverlauf analysieren | Playback Stats",
      description: "Importiere eine Google-Takeout-ZIP oder watch-history.json und analysiere YouTube-Statistiken, Top-Kanäle, Serien und Trends privat im Browser.",
      socialDescription: "Analysiere deinen YouTube-Wiedergabeverlauf aus Google Takeout mit privaten Statistiken, Kanal-Rankings, Serien und Trends.",
      ogLocale: "de_DE",
    },
    promo: {
      label: "Neujahr 2027 KI",
      mobileDescription: "Mach aus 1 Foto ein 2027-Feuerwerksvideo.",
      desktopDescription: "2026 im Rückblick? Verwandle 1 Foto in ein 10-Sek.-Feuerwerksvideo für 2027.",
      action: "Jetzt erstellen",
      ariaLabel: "Ein Neujahr-2027-KI-Feuerwerksvideo aus einem Foto erstellen",
    },
    nav: {
      homeAriaLabel: "Playback Stats Startseite",
      navigationAriaLabel: "Playback Stats Navigation",
      guide: "Export-Anleitung",
      language: "Sprache",
      skipToContent: "Zum Inhalt springen",
      github: "Playback Stats auf GitHub ansehen",
    },
    hero: {
      badge: "100 % lokal — deine Datei verlässt diesen Browser nie",
      titlePrefix: "Analysiere deinen",
      titleHighlight: "YouTube-Wiedergabeverlauf",
      description: "Importiere deine Google-Takeout-ZIP oder watch-history.json und entdecke Statistiken, Top-Kanäle, Routinen und wiederholte Favoriten, ohne die Datei an einen Server zu senden.",
      trustLine: "Kein YouTube-Login, API-Schlüssel oder Server-Upload. Dein Browser erstellt aus dem exportierten JSON ein kompaktes Dashboard.",
    },
    promises: [
      { label: "Deine Zeitleiste", detail: "Tägliche Aktivität im gesamten Export" },
      { label: "Deine Kanäle", detail: "Creator nach wiederholten Aufrufen sortiert" },
      { label: "Dein Rhythmus", detail: "Uhrzeiten, Serien und Sehgewohnheiten" },
    ],
    video: {
      eyebrow: "77-Sekunden-Einblick",
      title: "So sieht dein YouTube-Recap aus",
      description:
        "Schau dir das Dashboard, den 6-teiligen Story-Recap, die 7×24-Aktivitätsuhr und die DNA-Share-Cards an, bevor du deinen Takeout-Export lädst.",
      highlights: [
        "Nach 2026 oder Gesamtzeitraum filtern sowie Music, Shorts & Werbung ausblenden",
        "Interaktiver 6-Slide-Story-Recap und meistgespielte Videos mit Vorschaubildern",
        "Poster-, Ticket- und Cover-PNG direkt lokal im Browser exportieren",
      ],
      durationLabel: "1:17 · DEMO",
      playLabel: "Demo abspielen (1:17)",
      playAriaLabel: "Playback Stats Demo-Video (1 Minute 17 Sekunden) abspielen",
      posterAlt: "Vorschau auf das Playback Stats YouTube-Dashboard, Story-Modus, Aktivitätsuhr und DNA-Share-Card",
      iframeTitle: "Analyze Years of Your YouTube Watch History — 100% Privately (Playback Stats)",
      privacyNote: "Lädt den datenschutzfreundlichen YouTube-Player erst nach deinem Klick.",
      watchOnYoutube: "Auf YouTube ansehen",
    },
    discoveries: {
      eyebrow: "In deinem Verlauf",
      title: "YouTube-Verlaufsstatistiken mit Kontext",
      description: "Dieser YouTube-Verlaufs-Analyzer verwandelt deinen Export in Muster, die du überblicken, vergleichen und verstehen kannst.",
      items: [
        { title: "Wiedergabetrends", description: "Verfolge, wie sich deine Nutzung über Tage, Monate und den gesamten Google-Verlauf verändert." },
        { title: "Wiederholte Favoriten", description: "Finde Videos und Kanäle, zu denen du zurückgekehrt bist – auf Basis deines eigenen Verlaufs." },
        { title: "Persönliche Muster", description: "Entdecke Spitzenzeiten, Lieblingstage, längste Serien und die Form deiner Sehgewohnheiten." },
        { title: "Privat konzipiert", description: "Der Browser speichert nur kompakte Diagrammdaten. Deine ursprüngliche Takeout-Datei erreicht keinen Server." },
      ],
    },
    method: {
      eyebrow: "So funktioniert die Analyse",
      title: "Was dieser YouTube-Verlaufs-Analyzer misst",
      description: "Google Takeouts watch-history.json ist eine chronologische Liste von Wiedergabeereignissen. Playback Stats liest gültige Videotitel, Kanäle und Zeitstempel und gruppiert sie in nützliche Vergleiche, ohne YouTube oder Google zu kontaktieren.",
      details: [
        { title: "Wiedergabeaktivität", description: "Zähle Ereignisse nach Tag, Monat, Wochentag und Stunde, um Veränderungen deiner YouTube-Aktivität zu erkennen." },
        { title: "Videos und Kanäle", description: "Ordne wiederholte Videos, vergleiche Kanalhäufigkeiten und erkenne, wie vielfältig dein Verlauf ist." },
        { title: "Gewohnheiten im Zeitverlauf", description: "Finde dein erstes Video, den aktivsten Tag, die Spitzenzeit, den Lieblingswochentag und die längste aktive Serie." },
      ],
      jsonGuide: "Feldbeschreibung für watch-history.json lesen",
      channelGuide: "So funktionieren Kanal-Rankings",
      limitationTitle: "Eine bewusste Einschränkung",
      limitationDescription: "YouTubes Export enthält keine verlässliche Wiedergabedauer für einzelne Verlaufsereignisse. Das Dashboard zeigt daher Aufrufe und Muster statt einer erfundenen Gesamtwiedergabezeit.",
    },
    export: {
      eyebrow: "Deine eigenen Daten",
      title: "So exportierst du deinen YouTube-Verlauf",
      description: "Mit Google Takeout kannst du deinen Wiedergabeverlauf herunterladen, ohne dieser Website Zugriff auf dein Konto zu geben.",
      action: "Google Takeout öffnen",
      guideAction: "Inhalt von watch-history.json ansehen",
      steps: [
        { title: "Google Takeout öffnen", description: "Melde dich an, wähle alles ab und dann YouTube und YouTube Music aus." },
        { title: "Nur Verlauf wählen (HTML oder JSON)", description: "Lasse unter „Alle YouTube-Daten enthalten“ nur den Verlauf aktiv. Standard-HTML funktioniert direkt; JSON unter „Mehrere Formate“ ist optional schneller und nutzt exakte UTC-Zeitstempel." },
        { title: "Export herunterladen", description: "Behalte die ZIP-Datei oder entpacke sie und suche watch-history.json bzw. Wiedergabeverlauf.html im YouTube-Ordner." },
        { title: "Lokal entdecken", description: "Wähle hier die Takeout-ZIP, JSON- oder HTML-Datei. Import und Analyse laufen in diesem Browser-Tab." },
      ],
    },
    privacy: {
      title: "Persönliche Daten sollten persönlich bleiben",
      description: "Die ursprüngliche Takeout-Datei wird lokal gelesen und nie an Playback Stats gesendet. Nur kompakte Dashboard-Zusammenfassungen bleiben in der aktuellen Browsersitzung.",
      facts: [
        { title: "Nur im Browser", detail: "Kein Upload-Endpunkt" },
        { title: "Nur diese Sitzung", detail: "Schließen zum Löschen" },
        { title: "Open Source", detail: "Jede Regel einsehbar" },
      ],
    },
    faq: {
      eyebrow: "Gut zu wissen",
      title: "FAQ zur YouTube-Verlaufsanalyse",
      items: [
        { question: "Wie kann ich meine YouTube-Statistiken als Zuschauer sehen?", answer: "Exportiere deinen YouTube- und YouTube-Music-Verlauf mit Google Takeout und wähle hier die Takeout-ZIP oder watch-history.json aus. Playback Stats erstellt daraus Kanal-Rankings, Trends, Serien und persönliche Statistiken, ohne dein YouTube-Konto zu verbinden." },
        { question: "Wird mein YouTube-Verlauf hochgeladen?", answer: "Nein. Die Datei wird lokal in deinem Browser gelesen und zusammengefasst. Playback Stats besitzt keinen Upload-Endpunkt für Verlaufsdateien." },
        { question: "Brauche ich ein Google- oder Playback-Stats-Login?", answer: "Nein. Exportiere die Datei über Google Takeout und analysiere sie ohne Kontoanbindung oder API-Schlüssel." },
        { question: "Wie weit reicht das Dashboard zurück?", answer: "Bis zum frühesten gültigen Eintrag im Export. Zeiträume mit pausiertem YouTube-Verlauf, gelöschte oder automatisch entfernte Einträge und durch Aktivitätseinstellungen ausgeschlossene Daten lassen sich nicht wiederherstellen." },
        { question: "Was passiert beim Aktualisieren?", answer: "Die Originaldatei wird nie gespeichert. Kompakte Dashboard-Daten bleiben nur in dieser Browsersitzung und lassen sich durch Schließen löschen." },
        { question: "Kann die gesamte YouTube-Wiedergabezeit berechnet werden?", answer: "Nein. Google Takeout erfasst, wann ein Video angesehen wurde, aber keine verlässlichen Minuten pro Ereignis. Playback Stats zeigt Aktivität, statt eine Wiedergabezeit zu erfinden." },
        { question: "Warum können die Summen von YouTube abweichen?", answer: "Gezählt werden nur gültige Datensätze im exportierten JSON. Gelöschter oder pausierter Verlauf, private oder nicht verfügbare Videos und geänderte Aktivitätseinstellungen beeinflussen den Export." },
      ],
    },
    footer: {
      privacyStatement: "Dein Verlauf bleibt auf deinem Gerät",
      jsonGuide: "JSON-Anleitung",
      topChannels: "Top-Kanäle",
      topVideos: "Top-Videos",
      recapFix: "YouTube-Recap-Hilfe",
      spotifyGuide: "Spotify-Export-Guide",
      privacy: "Datenschutz",
      terms: "Bedingungen",
    },
    upload: {
      chooseAriaLabel: "Google-Takeout-ZIP, watch-history.json oder watch-history.html auswählen",
      dropTitle: "Hier ablegen",
      idleTitle: "YouTube-Verlauf hinzufügen",
      descriptionStart: "Takeout-ZIP, JSON oder HTML hier ablegen oder",
      chooseFile: "Datei auswählen",
      formats: "Takeout .zip, watch-history.json oder watch-history.html",
      localNote: "Prüfung, Entpacken und Analyse bleiben in diesem Tab",
      mobileFileHint: "Auf dem Smartphone findest du takeout-*.zip, watch-history.json oder Wiedergabeverlauf.html unter Dateien → Downloads.",
      inAppBrowserTip: "In einer In-App-Ansicht? Falls sich die Dateiauswahl nicht öffnet, tippe auf ⋯ und öffne die Seite in Chrome oder Safari.",
      noFilePrompt: "Noch keine Datei?",
      openTakeout: "Google Takeout öffnen",
      seeExportSteps: "Kurzanleitung",
      processedLocally: "lokal verarbeitet",
      removeFile: "Datei entfernen",
      analyze: "Wiedergabeverlauf analysieren",
      progress: {
        archive: "Archiv wird geprüft und Verlauf extrahiert...",
        json: "JSON wird lokal gelesen...",
        html: "HTML-Verlauf wird lokal gestreamt...",
        summaries: "Private Zusammenfassung wird erstellt...",
        saving: "Dashboard wird in diesem Tab gespeichert...",
        opening: "Dashboard wird geöffnet...",
      },
      errors: {
        html_format: { title: "Zeitstempel in diesem HTML-Export nicht erkannt", message: "Google-Takeout-HTML nutzt lokalisierte Datumsangaben, die in dieser Datei nicht zuverlässig gelesen werden konnten.", action: "Öffne in Google Takeout unter YouTube und YouTube Music „Mehrere Formate“, stelle den Verlauf auf JSON um und exportiere erneut." },
        unsupported_format: { title: "Dieser Dateityp wird nicht unterstützt", message: "Wähle das ursprüngliche Takeout-ZIP-Archiv oder deine Verlaufsdatei als JSON bzw. HTML.", action: "Verwende eine unveränderte .zip-, .json- oder .html-Datei." },
        malformed_json: { title: "Die Verlaufsdatei ist beschädigt", message: "Die Datei konnte nicht als gültiges JSON gelesen werden.", action: "Lade den Takeout-Export erneut herunter oder wähle die ursprüngliche ZIP-Datei." },
        incorrect_takeout_path: { title: "Kein YouTube-Wiedergabeverlauf gefunden", message: "Die Datei gehört offenbar zu einem anderen Export oder das Archiv enthält keinen erkennbaren YouTube-Verlauf.", action: "Nimm in Takeout den Verlauf von YouTube und YouTube Music auf und importiere ZIP, JSON oder HTML erneut." },
        empty_history: { title: "Keine Wiedergabeeinträge gefunden", message: "Der ausgewählte Verlauf ist leer oder enthält keine unterstützten YouTube-Ereignisse.", action: "Prüfe, ob der Wiedergabeverlauf aktiviert war und die erwarteten Daten enthält." },
        memory_exhaustion: { title: "Dieser Export ist für eine sichere Verarbeitung zu groß", message: "Die Datei überschreitet ein lokales Limit oder der Browser hat nicht genug Speicher.", action: "Entpacke das Archiv und wähle watch-history.json oder .html direkt, schließe andere Tabs oder nutze einen Desktop-Browser." },
        browser_failure: { title: "Der Browser konnte den Export nicht lesen", message: "Ein lokaler Browser- oder Speichervorgang ist vor dem Dashboard fehlgeschlagen.", action: "Versuche es in einem aktuellen Browser erneut. Die Datei wurde nicht hochgeladen." },
      },
    },
    dashboard: {
      intlLocale: "de-DE",
      preparingTitle: "Dein Wiedergabearchiv wird vorbereitet",
      preparingSubtitle: "Lokale Sitzungsdaten werden geladen",
      emptyTitle: "YouTube-Verlauf importieren",
      emptyDescription: "In diesem Tab wurde keine aktive Sitzung gefunden. Wähle unten deine Takeout-ZIP oder watch-history.json, um dein privates Dashboard direkt hier zu erstellen.",
      backToHome: "Zur Startseite",
      snapshotTitle: "Gespeicherte Sitzungszusammenfassung",
      snapshotDescription: "Der vollständige Verlauf bleibt nur im Arbeitsspeicher und wird beim Neuladen gelöscht. Wähle deine Datei erneut, um nach Jahr zu filtern oder YouTube Music auszuschließen.",
      chooseFileAgain: "Datei erneut wählen",
      playStoryAllTime: "Story Recap abspielen",
      playStoryPeriod: "{period} Story abspielen",
      dnaShareCard: "DNA-Share-Card",
      filteredLabel: "{count} gefiltert",
      noMatchTitle: "Keine Videos entsprechen den aktuellen Filtern",
      noMatchDescription: "Alle Einträge in diesem Zeitraum wurden durch aktive Filter ausgeblendet. Schalte einen Filter aus oder setze alles zurück.",
      resetFilters: "Filter zurücksetzen",
    },
  },
  fr: {
    meta: {
      title: "Analyser l’historique YouTube et vos statistiques | Playback Stats",
      description: "Importez une archive Google Takeout ou watch-history.json pour analyser vos statistiques YouTube, chaînes favorites, séries et tendances en privé dans votre navigateur.",
      socialDescription: "Analysez votre historique YouTube depuis Google Takeout avec des statistiques privées, classements de chaînes, séries et tendances.",
      ogLocale: "fr_FR",
    },
    promo: {
      label: "Nouvel An 2027 IA",
      mobileDescription: "Transformez 1 photo en vidéo feux d’artifice 2027.",
      desktopDescription: "Bilan 2026 terminé ? Transformez 1 photo en vidéo feux d’artifice 2027 de 10 s.",
      action: "Créer la vôtre",
      ariaLabel: "Créer une vidéo IA de feux d’artifice du Nouvel An 2027 à partir d’une photo",
    },
    nav: {
      homeAriaLabel: "Accueil Playback Stats",
      navigationAriaLabel: "Navigation Playback Stats",
      guide: "Guide d’export",
      language: "Langue",
      skipToContent: "Aller au contenu",
      github: "Voir Playback Stats sur GitHub",
    },
    hero: {
      badge: "100 % local — votre fichier ne quitte jamais ce navigateur",
      titlePrefix: "Analysez votre",
      titleHighlight: "historique YouTube",
      description: "Importez votre archive Google Takeout ou watch-history.json pour explorer statistiques, chaînes favorites, habitudes et vidéos revues sans envoyer le fichier à un serveur.",
      trustLine: "Sans connexion YouTube, clé API ni envoi au serveur. Votre navigateur crée un tableau de bord compact depuis le JSON exporté.",
    },
    promises: [
      { label: "Votre chronologie", detail: "Activité quotidienne sur tout l’export" },
      { label: "Vos chaînes", detail: "Créateurs classés par vues répétées" },
      { label: "Votre rythme", detail: "Heures, séries et habitudes de visionnage" },
    ],
    video: {
      eyebrow: "Aperçu en 77 secondes",
      title: "Découvrez votre récapitulatif YouTube en action",
      description:
        "Explorez le tableau de bord éditorial, la Story en 6 diapositives, l’horloge 7×24 et les cartes ADN personnalisables avant d’importer votre export Takeout.",
      highlights: [
        "Filtrez 2026 ou tout l’historique et masquez YouTube Music, Shorts ou pubs",
        "Story interactive en 6 écrans et vidéos les plus revues avec miniatures",
        "Export PNG en un clic (Poster, Ticket ou Cover) généré localement",
      ],
      durationLabel: "1:17 · DÉMO",
      playLabel: "Voir la démo (1:17)",
      playAriaLabel: "Lire la vidéo de présentation Playback Stats (1 minute 17)",
      posterAlt: "Aperçu du tableau de bord YouTube Playback Stats, du mode Story, de l’horloge et de la carte ADN",
      iframeTitle: "Analyze Years of Your YouTube Watch History — 100% Privately (Playback Stats)",
      privacyNote: "Le lecteur YouTube sans cookie ne se charge qu’après votre clic.",
      watchOnYoutube: "Voir sur YouTube",
    },
    discoveries: {
      eyebrow: "Dans votre historique",
      title: "Les statistiques de votre historique YouTube, avec leur contexte",
      description: "Cet analyseur transforme votre export YouTube en tendances faciles à parcourir, comparer et comprendre.",
      items: [
        { title: "Tendances de visionnage", description: "Suivez l’évolution de vos visionnages au fil des jours, des mois et de tout votre historique Google." },
        { title: "Vidéos favorites", description: "Retrouvez les vidéos et chaînes que vous avez revues, avec un classement fondé sur votre historique." },
        { title: "Habitudes personnelles", description: "Découvrez votre heure de pointe, votre jour favori, votre plus longue série et vos habitudes." },
        { title: "Privé par conception", description: "Le navigateur ne conserve que des données graphiques compactes. Votre fichier Takeout original n’atteint jamais un serveur." },
      ],
    },
    method: {
      eyebrow: "Fonctionnement de l’analyse",
      title: "Ce que mesure cet analyseur d’historique YouTube",
      description: "Le fichier watch-history.json de Google Takeout est une liste chronologique des visionnages. Playback Stats lit chaque titre, chaîne et horodatage valides, puis regroupe ces entrées en comparaisons utiles sans contacter YouTube ni Google.",
      details: [
        { title: "Activité de visionnage", description: "Comptez les visionnages par jour, mois, jour de la semaine et heure pour suivre l’évolution de votre activité YouTube." },
        { title: "Vidéos et chaînes", description: "Classez les vidéos revues, comparez les chaînes et mesurez la diversité de votre historique." },
        { title: "Habitudes dans le temps", description: "Retrouvez votre première vidéo, votre journée la plus active, votre heure de pointe, votre jour favori et votre plus longue série." },
      ],
      jsonGuide: "Lire le guide des champs de watch-history.json",
      channelGuide: "Comprendre le classement des chaînes",
      limitationTitle: "Une limite volontaire",
      limitationDescription: "L’export YouTube ne fournit pas de durée de visionnage fiable pour chaque événement. Le tableau de bord présente donc les vues et habitudes plutôt qu’une durée totale inventée.",
    },
    export: {
      eyebrow: "Vos propres données",
      title: "Comment exporter votre historique YouTube",
      description: "Google Takeout vous permet de télécharger votre historique sans donner à ce site l’accès à votre compte.",
      action: "Ouvrir Google Takeout",
      guideAction: "Voir le contenu de watch-history.json",
      steps: [
        { title: "Ouvrir Google Takeout", description: "Connectez-vous, désélectionnez tout, puis choisissez YouTube et YouTube Music." },
        { title: "Choisir l’historique (HTML ou JSON)", description: "Ne gardez que l’historique dans les données incluses. Le format HTML par défaut fonctionne directement ; JSON dans « Plusieurs formats » est optionnel, plus rapide et fournit des horodatages UTC exacts." },
        { title: "Télécharger l’export", description: "Gardez l’archive ZIP intacte, ou décompressez-la et trouvez watch-history.json ou l’historique HTML dans le dossier YouTube." },
        { title: "Explorer localement", description: "Choisissez ici l’archive Takeout, le JSON ou le HTML. L’import et l’analyse se font dans cet onglet." },
      ],
    },
    privacy: {
      title: "Vos données personnelles doivent rester personnelles",
      description: "Le fichier Takeout original est lu localement et n’est jamais envoyé à Playback Stats. Seuls des résumés compacts restent dans la session actuelle du navigateur.",
      facts: [
        { title: "Navigateur uniquement", detail: "Aucun point d’envoi" },
        { title: "Session uniquement", detail: "Fermez pour effacer" },
        { title: "Open source", detail: "Chaque règle est consultable" },
      ],
    },
    faq: {
      eyebrow: "Bon à savoir",
      title: "FAQ de l’analyseur d’historique YouTube",
      items: [
        { question: "Comment voir mes statistiques YouTube en tant que spectateur ?", answer: "Exportez vos historiques YouTube et YouTube Music avec Google Takeout, puis choisissez ici l’archive Takeout ou watch-history.json. Playback Stats transforme ces entrées en classements de chaînes, tendances, séries et statistiques personnelles sans connecter votre compte YouTube." },
        { question: "Mon historique YouTube est-il envoyé ?", answer: "Non. Le fichier est lu et résumé localement dans votre navigateur. Playback Stats ne possède aucun point d’envoi pour les fichiers d’historique." },
        { question: "Ai-je besoin d’un compte Google ou Playback Stats ?", answer: "Non. Exportez le fichier depuis Google Takeout, puis analysez-le sans connecter de compte ni de clé API." },
        { question: "Jusqu’où remonte le tableau de bord ?", answer: "Jusqu’à la première entrée valide de l’export. Il ne peut pas récupérer les périodes où l’historique YouTube était suspendu, les éléments supprimés ou effacés automatiquement, ni les données exclues par vos paramètres d’activité." },
        { question: "Que se passe-t-il lorsque j’actualise la page ?", answer: "Le fichier original n’est jamais conservé. Les données compactes du tableau de bord restent uniquement dans cette session et peuvent être effacées en la fermant." },
        { question: "L’outil peut-il calculer mon temps total passé sur YouTube ?", answer: "Non. L’historique Google Takeout indique quand une vidéo a été regardée, mais pas une durée fiable pour chaque événement. Playback Stats présente l’activité sans inventer une durée." },
        { question: "Pourquoi les totaux peuvent-ils différer de ceux de YouTube ?", answer: "L’analyseur ne compte que les entrées valides du JSON exporté. Un historique supprimé ou suspendu, des vidéos privées ou indisponibles et les paramètres d’activité peuvent modifier le contenu de l’export." },
      ],
    },
    footer: {
      privacyStatement: "Votre historique reste sur votre appareil",
      jsonGuide: "Guide JSON",
      topChannels: "Chaînes favorites",
      topVideos: "Vidéos favorites",
      recapFix: "Aide YouTube Recap",
      spotifyGuide: "Guide d’export Spotify",
      privacy: "Confidentialité",
      terms: "Conditions",
    },
    upload: {
      chooseAriaLabel: "Choisir une archive Google Takeout ZIP, watch-history.json ou watch-history.html",
      dropTitle: "Déposez-le ici",
      idleTitle: "Ajoutez votre historique YouTube",
      descriptionStart: "Déposez l’archive Takeout, le JSON ou le HTML ici, ou",
      chooseFile: "choisissez un fichier",
      formats: "Takeout .zip, watch-history.json ou watch-history.html",
      localNote: "Vérification, extraction et analyse restent dans cet onglet",
      mobileFileHint: "Sur mobile, cherchez takeout-*.zip, watch-history.json ou votre historique HTML dans Fichiers → Téléchargements.",
      inAppBrowserTip: "Navigateur intégré ? Si le sélecteur de fichiers ne s’ouvre pas, appuyez sur ⋯ puis ouvrez dans Chrome ou Safari.",
      noFilePrompt: "Pas encore de fichier ?",
      openTakeout: "Ouvrir Google Takeout",
      seeExportSteps: "Guide rapide",
      processedLocally: "traité localement",
      removeFile: "Retirer le fichier",
      analyze: "Analyser mon historique",
      progress: {
        archive: "Vérification de l’archive et extraction...",
        json: "Lecture locale du JSON...",
        html: "Lecture locale du HTML en flux continu...",
        summaries: "Création de votre résumé privé...",
        saving: "Enregistrement du tableau de bord dans cet onglet...",
        opening: "Ouverture de votre tableau de bord...",
      },
      errors: {
        html_format: { title: "Dates non reconnues dans cet export HTML", message: "Les fichiers HTML de Google Takeout utilisent des dates localisées que nous n’avons pas pu lire de manière fiable ici.", action: "Dans Google Takeout, ouvrez « Plusieurs formats » sous YouTube et YouTube Music, passez l’historique en JSON puis exportez à nouveau." },
        unsupported_format: { title: "Ce type de fichier n’est pas pris en charge", message: "Choisissez l’archive Google Takeout ZIP originale, watch-history.json ou watch-history.html.", action: "Utilisez un fichier .zip, .json ou .html non modifié." },
        malformed_json: { title: "Le fichier d’historique est endommagé", message: "Le fichier n’a pas pu être décodé comme un JSON valide.", action: "Téléchargez de nouveau l’export Takeout ou choisissez l’archive ZIP originale." },
        incorrect_takeout_path: { title: "Historique YouTube introuvable", message: "Ce fichier semble provenir d’un autre export ou l’archive ne contient aucun historique YouTube reconnu.", action: "Incluez l’historique YouTube et YouTube Music dans Takeout, puis importez l’archive ou le fichier d’historique." },
        empty_history: { title: "Aucun visionnage trouvé", message: "L’historique sélectionné est vide ou ne contient aucun événement YouTube pris en charge.", action: "Vérifiez que l’historique était activé et que l’export couvre les dates attendues." },
        memory_exhaustion: { title: "Cet export est trop volumineux pour être traité en toute sécurité", message: "Le fichier dépasse une limite locale ou le navigateur manque de mémoire.", action: "Décompressez le ZIP et choisissez watch-history.json ou .html directement, fermez d’autres onglets ou utilisez un ordinateur." },
        browser_failure: { title: "Le navigateur n’a pas pu lire cet export", message: "Une opération locale du navigateur ou du stockage a échoué avant l’ouverture du tableau de bord.", action: "Réessayez dans un navigateur à jour. Le fichier sélectionné n’a pas été téléversé." },
      },
    },
    dashboard: {
      intlLocale: "fr-FR",
      preparingTitle: "Préparation de votre archive",
      preparingSubtitle: "Chargement des données locales de cette session",
      emptyTitle: "Importez votre historique YouTube",
      emptyDescription: "Aucune session enregistrée n’a été trouvée dans cet onglet. Sélectionnez votre archive Takeout ZIP ou watch-history.json ci-dessous pour générer votre récapitulatif ici.",
      backToHome: "Retour à l’accueil",
      snapshotTitle: "Résumé de session enregistré",
      snapshotDescription: "Votre historique complet reste uniquement en mémoire et disparaît à l’actualisation. Sélectionnez de nouveau votre fichier pour filtrer par année ou exclure YouTube Music.",
      chooseFileAgain: "Choisir le fichier",
      playStoryAllTime: "Lancer le Story Recap",
      playStoryPeriod: "Voir la Story {period}",
      dnaShareCard: "Carte ADN",
      filteredLabel: "{count} filtrés",
      noMatchTitle: "Aucune vidéo ne correspond aux filtres actifs",
      noMatchDescription: "Toutes les entrées de cette période ont été exclues par vos filtres. Désactivez un filtre ou réinitialisez l’affichage.",
      resetFilters: "Réinitialiser les filtres",
    },
  },
  es: {
    meta: {
      title: "Analizar historial de YouTube y estadísticas | Playback Stats",
      description:
        "Importa tu archivo ZIP de Google Takeout o watch-history.json para analizar estadísticas de YouTube, canales más vistos, rachas y tendencias en privado desde tu navegador.",
      socialDescription:
        "Analiza tu historial de reproducciones de YouTube desde Google Takeout con estadísticas privadas, ranking de canales, rachas y tendencias.",
      ogLocale: "es_ES",
    },
    promo: {
      label: "Año Nuevo 2027 IA",
      mobileDescription: "Convierte 1 foto en un video de fuegos artificiales 2027.",
      desktopDescription: "¿Resumen de 2026 listo? Convierte 1 foto en un video vertical de 10 s con fuegos artificiales 2027.",
      action: "Crear el tuyo",
      ariaLabel: "Crear un video de fuegos artificiales de Año Nuevo 2027 con IA a partir de una foto",
    },
    nav: {
      homeAriaLabel: "Inicio de Playback Stats",
      navigationAriaLabel: "Navegación de Playback Stats",
      guide: "Guía de exportación",
      language: "Idioma",
      skipToContent: "Ir al contenido",
      github: "Ver Playback Stats en GitHub",
    },
    hero: {
      badge: "100 % local — tu archivo nunca sale de este navegador",
      titlePrefix: "Analiza tu",
      titleHighlight: "historial de YouTube",
      description:
        "Importa tu ZIP de Google Takeout o watch-history.json para descubrir tus canales más vistos, videos repetidos, horarios y rachas sin subir el archivo a ningún servidor.",
      trustLine:
        "Sin iniciar sesión en YouTube, sin clave API y sin subidas al servidor. Tu navegador genera un panel compacto directamente desde el JSON exportado.",
    },
    promises: [
      { label: "Tu cronología", detail: "Actividad diaria a lo largo de tu historial" },
      { label: "Tus canales", detail: "Creadores ordenados por reproducciones repetidas" },
      { label: "Tu ritmo", detail: "Horas pico, rachas y hábitos de consumo" },
    ],
    video: {
      eyebrow: "Recorrido en 77 segundos",
      title: "Mira cómo se ve tu resumen de YouTube",
      description:
        "Explora el panel editorial, el Story Recap de 6 pantallas, el reloj 7×24 y las tarjetas ADN personalizables antes de importar tu archivo de Takeout.",
      highlights: [
        "Filtra por 2026 o todo el historial y excluye YouTube Music, Shorts y anuncios",
        "Story Recap interactivo de 6 diapositivas y miniaturas de tus videos más repetidos",
        "Descarga tu tarjeta ADN en PNG (Poster, Ticket o Cover) en un clic",
      ],
      durationLabel: "1:17 · DEMO",
      playLabel: "Ver demo de 1:17",
      playAriaLabel: "Reproducir video de presentación de Playback Stats de 1 minuto y 17 segundos",
      posterAlt: "Vista previa del panel de YouTube de Playback Stats, modo Story, reloj de actividad y tarjeta ADN",
      iframeTitle: "Analyze Years of Your YouTube Watch History — 100% Privately (Playback Stats)",
      privacyNote: "El reproductor de YouTube sin cookies solo se carga al pulsar Reproducir.",
      watchOnYoutube: "Ver en YouTube",
    },
    discoveries: {
      eyebrow: "Dentro de tu historial",
      title: "Estadísticas de tu historial de YouTube, con contexto",
      description:
        "Este analizador convierte tu exportación de Google Takeout en patrones claros que puedes comparar, explorar y entender.",
      items: [
        {
          title: "Tendencias de visualización",
          description: "Sigue cómo cambia tu actividad en YouTube por días, meses y a lo largo de todo tu historial de Google.",
        },
        {
          title: "Favoritos repetidos",
          description: "Descubre qué videos y canales ves una y otra vez, calculado directamente a partir de tu propio historial.",
        },
        {
          title: "Patrones personales",
          description: "Identifica tu hora pico, tu día favorito, tu racha más larga y cómo evoluciona tu ritmo de visualización.",
        },
        {
          title: "Privado por diseño",
          description: "El navegador solo guarda datos resumidos para los gráficos. Tu archivo original de Takeout nunca llega a un servidor.",
        },
      ],
    },
    method: {
      eyebrow: "Cómo funciona el análisis",
      title: "Qué mide este analizador del historial de YouTube",
      description:
        "El archivo watch-history.json de Google Takeout es una lista cronológica de reproducciones. Playback Stats lee cada título, canal y marca de tiempo válidos y los agrupa en comparaciones útiles sin contactar con YouTube ni Google.",
      details: [
        {
          title: "Actividad de reproducción",
          description: "Cuenta eventos por día, mes, día de la semana y hora para ver cómo cambia tu uso de YouTube.",
        },
        {
          title: "Videos y canales",
          description: "Ordena videos repetidos, compara la frecuencia de cada canal y mide la variedad de tu historial.",
        },
        {
          title: "Hábitos a lo largo del tiempo",
          description: "Encuentra tu primer video registrado, tu día más activo, tu hora pico, tu día favorito y tu racha más larga.",
        },
      ],
      jsonGuide: "Leer la guía de campos de watch-history.json",
      channelGuide: "Cómo se calcula el ranking de canales",
      limitationTitle: "Una limitación transparente",
      limitationDescription:
        "La exportación de YouTube no incluye una duración fiable de reproducción para cada evento. Por eso el panel muestra reproducciones y hábitos reales en lugar de inventar horas totales vistas.",
    },
    export: {
      eyebrow: "Tus propios datos",
      title: "Cómo exportar tu historial de YouTube",
      description:
        "Google Takeout te permite descargar tu historial de reproducciones sin dar acceso a tu cuenta a este sitio.",
      action: "Abrir Google Takeout",
      guideAction: "Ver qué contiene watch-history.json",
      steps: [
        {
          title: "Abre Google Takeout",
          description: "Inicia sesión, desmarca todo y selecciona únicamente YouTube y YouTube Music.",
        },
        {
          title: "Elige el historial (HTML o JSON)",
          description: "En «Todos los datos de YouTube incluidos» deja solo el historial. El HTML por defecto funciona directamente; cambiar a JSON en «Varios formatos» es opcional para un análisis más rápido y marcas de tiempo UTC exactas.",
        },
        {
          title: "Descarga la exportación",
          description: "Conserva el archivo ZIP tal cual, o descomprímelo y busca watch-history.json o historial-de-reproducciones.html dentro de la carpeta de YouTube.",
        },
        {
          title: "Explora en local",
          description: "Selecciona aquí el ZIP de Takeout, el JSON o el HTML. La extracción y el análisis se ejecutan dentro de esta pestaña.",
        },
      ],
    },
    privacy: {
      title: "Tus datos personales deben seguir siendo privados",
      description:
        "El archivo original de Takeout se lee de forma local y nunca se envía a Playback Stats. Solo se conservan resúmenes compactos durante esta sesión del navegador.",
      facts: [
        { title: "Solo en el navegador", detail: "Sin servidor de subida" },
        { title: "Solo en esta sesión", detail: "Cierra para borrar" },
        { title: "Código abierto", detail: "Revisa cada regla" },
      ],
    },
    faq: {
      eyebrow: "Conviene saber",
      title: "Preguntas frecuentes sobre el historial de YouTube",
      items: [
        {
          question: "¿Cómo puedo ver mis estadísticas de YouTube como espectador?",
          answer:
            "Exporta tu historial de YouTube y YouTube Music en formato JSON con Google Takeout y selecciona aquí el ZIP o watch-history.json. Playback Stats genera rankings de canales, tendencias, rachas y estadísticas personales sin conectar tu cuenta.",
        },
        {
          question: "¿Se sube mi historial de YouTube a algún servidor?",
          answer:
            "No. El archivo se lee y resume localmente dentro de tu navegador. Playback Stats no tiene ningún servidor ni endpoint para recibir archivos de historial.",
        },
        {
          question: "¿Necesito iniciar sesión con Google o crear una cuenta?",
          answer:
            "No. Solo exporta el archivo desde Google Takeout y analízalo aquí sin conectar tu cuenta ni usar claves API.",
        },
        {
          question: "¿Hasta qué fecha hacia atrás llega el análisis?",
          answer:
            "Hasta el registro válido más antiguo presente en tu exportación. No puede recuperar periodos con el historial en pausa, elementos borrados o eliminados automáticamente ni datos excluidos por tu configuración de Google.",
        },
        {
          question: "¿Qué pasa si recargo o cierro la página?",
          answer:
            "El archivo original nunca se almacena. Solo un resumen compacto permanece en la sesión actual del navegador y se borra al cerrarla.",
        },
        {
          question: "¿Puede calcular mis horas totales vistas en YouTube?",
          answer:
            "No. Google Takeout registra cuándo viste cada video, pero no cuántos minutos reprodujiste. Playback Stats muestra actividad real en lugar de inventar tiempos estimados.",
        },
        {
          question: "¿Por qué los totales pueden diferir de YouTube?",
          answer:
            "El analizador solo cuenta los registros válidos del JSON exportado. El historial pausado o borrado, los videos eliminados o privados y el filtro de anuncios pueden cambiar las cifras.",
        },
      ],
    },
    footer: {
      privacyStatement: "Tu historial permanece en tu dispositivo",
      jsonGuide: "Guía JSON",
      topChannels: "Canales más vistos",
      topVideos: "Videos más vistos",
      recapFix: "Solución YouTube Recap",
      spotifyGuide: "Guía de Spotify",
      privacy: "Privacidad",
      terms: "Términos",
    },
    upload: {
      chooseAriaLabel: "Seleccionar un ZIP de Google Takeout, watch-history.json o watch-history.html",
      dropTitle: "Suéltalo aquí",
      idleTitle: "Carga tu historial de YouTube",
      descriptionStart: "Arrastra el ZIP de Takeout, JSON o HTML aquí, o",
      chooseFile: "elige un archivo",
      formats: "Takeout .zip, watch-history.json o watch-history.html",
      localNote: "Validación, extracción y análisis ocurren en esta pestaña",
      mobileFileHint: "En el móvil, busca takeout-*.zip, watch-history.json o tu historial HTML en Archivos → Descargas.",
      inAppBrowserTip: "¿Usas un navegador integrado? Si no se abre el selector de archivos, toca ⋯ y ábrelo en Chrome o Safari.",
      noFilePrompt: "¿Aún no tienes el archivo?",
      openTakeout: "Abrir Google Takeout",
      seeExportSteps: "Guía paso a paso",
      processedLocally: "procesado localmente",
      removeFile: "Quitar archivo",
      analyze: "Analizar mi historial",
      progress: {
        archive: "Comprobando el archivo ZIP y extrayendo el historial...",
        json: "Leyendo el JSON localmente...",
        html: "Procesando el historial HTML localmente...",
        summaries: "Generando tus estadísticas privadas...",
        saving: "Guardando el panel en esta pestaña...",
        opening: "Abriendo tu panel...",
      },
      errors: {
        html_format: {
          title: "No pudimos leer las fechas de este archivo HTML",
          message: "El HTML de Google Takeout usa fechas localizadas cuyo formato no pudimos interpretar con precisión en este archivo.",
          action: "En Google Takeout, abre «Varios formatos» en YouTube y YouTube Music, cambia el historial a JSON y vuelve a exportar.",
        },
        unsupported_format: {
          title: "Este tipo de archivo no es compatible",
          message: "Elige el archivo ZIP original de Google Takeout, watch-history.json o watch-history.html.",
          action: "Usa un archivo .zip, .json o .html sin modificar.",
        },
        malformed_json: {
          title: "El archivo JSON del historial está dañado",
          message: "No se pudo decodificar el archivo como un JSON válido.",
          action: "Vuelve a descargar la exportación de Takeout o selecciona el ZIP original.",
        },
        incorrect_takeout_path: {
          title: "No se encontró el historial de YouTube",
          message: "Parece un archivo de otra exportación o el archivo no contiene un historial de YouTube reconocible.",
          action: "Incluye el historial de YouTube y YouTube Music dentro de Takeout e importa el ZIP o el archivo de historial.",
        },
        empty_history: {
          title: "No se encontraron reproducciones",
          message: "El historial seleccionado está vacío o no contiene eventos compatibles de YouTube.",
          action: "Comprueba que el historial de reproducciones estaba activado y que incluye las fechas esperadas.",
        },
        memory_exhaustion: {
          title: "Esta exportación supera el límite seguro de memoria",
          message: "El archivo de historial excede el límite local o el navegador se quedó sin memoria.",
          action: "Descomprime el ZIP y elige watch-history.json o .html directamente, cierra otras pestañas o prueba en un navegador de escritorio.",
        },
        browser_failure: {
          title: "El navegador no pudo leer esta exportación",
          message: "Falló una operación local del navegador o del almacenamiento antes de abrir el panel.",
          action: "Inténtalo de nuevo en un navegador actualizado. El archivo seleccionado no se subió a ningún servidor.",
        },
      },
    },
    dashboard: {
      intlLocale: "es-ES",
      preparingTitle: "Preparando tu archivo de reproducciones",
      preparingSubtitle: "Cargando los datos locales de esta sesión",
      emptyTitle: "Importa tu historial de YouTube para ver tu panel",
      emptyDescription: "No hay ninguna sesión guardada en esta pestaña. Selecciona tu ZIP de Takeout o watch-history.json abajo para generar tu resumen privado aquí mismo.",
      backToHome: "Volver al inicio",
      snapshotTitle: "Mostrando el resumen guardado de esta sesión",
      snapshotDescription: "El historial completo solo permanece en memoria y se limpia al recargar. Vuelve a elegir tu archivo para filtrar por año o excluir YouTube Music.",
      chooseFileAgain: "Elegir archivo otra vez",
      playStoryAllTime: "Ver Story Recap",
      playStoryPeriod: "Ver Story {period}",
      dnaShareCard: "Tarjeta ADN",
      filteredLabel: "{count} filtrados",
      noMatchTitle: "Ningún video coincide con los filtros activos",
      noMatchDescription: "Todos los registros de este periodo quedaron excluidos por los filtros. Desactiva alguno o restablece los filtros para volver a ver tu historial.",
      resetFilters: "Restablecer filtros",
    },
  },
  ja: {
    meta: {
      title: "YouTube 視聴履歴を分析・チャンネルランキング | Playback Stats",
      description:
        "Google Takeout（データ エクスポート）の ZIP や watch-history.json を読み込むだけで、YouTube のよく見るチャンネル・一番見た動画・視聴傾向をブラウザ内で安全に分析。ログイン不要・サーバー送信なし。",
      socialDescription:
        "Google Takeout の視聴履歴（ZIP / JSON）をブラウザ内で安全に分析。よく見るチャンネルランキング、繰り返し見た動画、視聴リズムや連続視聴記録をログイン不要で可視化します。",
      ogLocale: "ja_JP",
    },
    promo: {
      label: "2027 新年 AI",
      mobileDescription: "写真1枚で2027年カウントダウン花火動画を作成。",
      desktopDescription: "2026年の振り返りに。写真1枚から10秒の「2027年花火動画」をAIで作成できます。",
      action: "今すぐ作成",
      ariaLabel: "写真1枚から2027年新年AI花火動画を作成する",
    },
    nav: {
      homeAriaLabel: "Playback Stats ホーム",
      navigationAriaLabel: "Playback Stats ナビゲーション",
      guide: "エクスポート手順",
      language: "言語",
      skipToContent: "本文へスキップ",
      github: "GitHub で Playback Stats を見る",
    },
    hero: {
      badge: "100% ローカル処理 — ファイルはブラウザ外へ送信されません",
      titlePrefix: "",
      titleHighlight: "YouTube 視聴履歴",
      titleSuffix: "をブラウザで分析",
      description:
        "Google Takeout（Google データ エクスポート）の ZIP または watch-history.json を読み込むだけで、よく見るチャンネル、繰り返し再生した動画、時間帯別の視聴リズムや連続視聴記録をサーバー送信なしで分析できます。",
      trustLine:
        "YouTube ログイン・API キー・サーバーアップロードはすべて不要。エクスポートした JSON から、お使いのブラウザ内だけでダッシュボードを生成します。",
    },
    promises: [
      { label: "視聴タイムライン", detail: "履歴全体の日別・月別の視聴推移" },
      { label: "よく見るチャンネル", detail: "再生回数ベースでクリエイターをランキング" },
      { label: "視聴リズム", detail: "ピーク時間帯・曜日傾向・連続視聴日数" },
    ],
    video: {
      eyebrow: "77秒デモ動画",
      title: "分析ダッシュボードの仕上がりを動画で見る",
      description:
        "Google Takeout を書き出す前に、エディトリアル風の分析画面、6スライドのストーリーモード、7×24 時間帯ヒートマップ、DNA シェアカードの実際の動きを確認できます。",
      highlights: [
        "2026年・全期間の切り替えや YouTube Music・ショート・広告の除外に対応",
        "サムネイル付きのリピート再生ランキングと6ページの Story Recap",
        "Poster / Ticket / Cover の3スタイルで高画質 PNG をワンクリック保存",
      ],
      durationLabel: "1:17 · DEMO",
      playLabel: "1分17秒のデモを再生",
      playAriaLabel: "Playback Stats の1分17秒デモ動画を再生する",
      posterAlt: "Playback Stats の YouTube 視聴履歴ダッシュボード・ストーリーモード・視聴クロック・DNA シェアカードのプレビュー",
      iframeTitle: "Analyze Years of Your YouTube Watch History — 100% Privately (Playback Stats)",
      privacyNote: "再生ボタンを押すまで YouTube プレイヤーは読み込まれません（Privacy-Enhanced モード）。",
      watchOnYoutube: "YouTube で見る",
    },
    discoveries: {
      eyebrow: "履歴からわかること",
      title: "YouTube 視聴履歴の統計を、背景ごと見える化",
      description:
        "YouTube ハイライト（Recap）の期間外や全期間の振り返りにも対応。エクスポートした再生履歴を、比較・発見しやすいグラフにまとめます。",
      items: [
        {
          title: "視聴トレンドの推移",
          description: "日別・月別・年単位で、YouTube の視聴ペースがどのように変化してきたかを振り返れます。",
        },
        {
          title: "よく見るチャンネル・一番見た動画",
          description: "何度も再生した動画や常連チャンネルを、実際の再生履歴データにもとづいてランキング表示します。",
        },
        {
          title: "自分だけの視聴パターン",
          description: "最も視聴が多い時間帯や曜日、最長の連続視聴日数（ストリーク）、視聴タイプを確認できます。",
        },
        {
          title: "プライバシー最優先の設計",
          description: "ブラウザ内に保持するのは集計済みの軽量データのみ。元の Takeout ファイルがサーバーに送られることはありません。",
        },
      ],
    },
    method: {
      eyebrow: "分析のしくみ",
      title: "この YouTube 視聴履歴アナライザーで集計できること",
      description:
        "Google Takeout から出力される watch-history.json（日本語環境では再生履歴.json の場合もあります）は、視聴イベントを時系列に記録したファイルです。Playback Stats は有効な動画タイトル・チャンネル名・視聴日時を読み取り、YouTube や Google に接続せずに統計グラフを作成します。",
      details: [
        {
          title: "視聴アクティビティ",
          description: "日別・月別・曜日別・時間帯別の再生イベント数を集計し、視聴の増減やリズムを可視化します。",
        },
        {
          title: "動画とチャンネルのランキング",
          description: "繰り返し見た動画やよく見るチャンネルの頻度を集計し、視聴の偏りや多様性を数値化します。",
        },
        {
          title: "長期的な視聴習慣",
          description: "記録上いちばん最初の動画、最も多く視聴した日、ピーク時間帯、よく見る曜日、最長連続視聴日数を抽出します。",
        },
      ],
      jsonGuide: "watch-history.json のデータ構造ガイドを読む",
      channelGuide: "チャンネルランキングの集計方法を見る",
      limitationTitle: "総視聴時間を表示しない理由",
      limitationDescription:
        "YouTube のエクスポートデータには各動画の正確な視聴時間（何分再生したか）が含まれていません。そのため本ツールでは推測値を作らず、再生回数や視聴パターンなど事実に基づく指標のみを表示します。",
    },
    export: {
      eyebrow: "データの取得方法",
      title: "YouTube 視聴履歴をエクスポートする手順",
      description:
        "Google Takeout（Google データ エクスポート）を使えば、本サイトにアカウント権限を渡すことなく再生履歴をダウンロードできます。",
      action: "Google Takeout を開く",
      guideAction: "watch-history.json の中身を確認する",
      steps: [
        {
          title: "Google Takeout を開く",
          description: "ログイン後「選択をすべて解除」を押し、「YouTube と YouTube Music」にチェックを入れます。",
        },
        {
          title: "「履歴」を選択（HTML・JSON 両対応）",
          description: "「YouTube のすべてのデータが含まれます」で「履歴」だけを残します。初期設定の HTML のままでもそのまま分析でき、「複数の形式」で JSON にするとより高速で正確な UTC タイムスタンプで処理できます。",
        },
        {
          title: "エクスポートをダウンロード",
          description: "ZIP ファイルのまま保存するか、解凍して YouTube フォルダ内の再生履歴.html / watch-history.json を用意します。",
        },
        {
          title: "ブラウザ内でそのまま分析",
          description: "Takeout の ZIP・JSON・HTML ファイルをこのページで選択してください。解凍から集計まですべてこのタブ内で完結します。",
        },
      ],
    },
    privacy: {
      title: "個人の視聴データは、手元の端末だけに",
      description:
        "元の Takeout ファイルはブラウザ内で直接読み込まれ、Playback Stats のサーバーへ送信されることはありません。現在のブラウザセッション中のみ、軽量な集計結果を保持します。",
      facts: [
        { title: "ブラウザ内完結", detail: "アップロード先なし" },
        { title: "セッション限定", detail: "タブを閉じれば消去" },
        { title: "オープンソース", detail: "全コードを公開中" },
      ],
    },
    faq: {
      eyebrow: "よくある質問",
      title: "YouTube 視聴履歴分析の FAQ",
      items: [
        {
          question: "自分の YouTube 視聴ランキングやよく見るチャンネルを確認するには？",
          answer:
            "Google Takeout（Google データ エクスポート）で「YouTube と YouTube Music」の履歴を JSON 形式で出力し、ZIP ファイルまたは watch-history.json（再生履歴.json）をここで選択してください。YouTube アカウントに連携することなく、よく見るチャンネルランキング、一番見た動画、視聴トレンドや連続視聴日数を集計できます。",
        },
        {
          question: "YouTube ハイライト（Recap）が表示されない・見れない場合でも使えますか？",
          answer:
            "はい。公式の YouTube ハイライトは公開時期や対象条件に制限がありますが、Playback Stats なら Google Takeout の再生履歴を使って、特定の年・直近12か月・全期間の視聴統計をいつでも確認できます。",
        },
        {
          question: "YouTube の視聴履歴ファイルはサーバーにアップロードされますか？",
          answer:
            "いいえ。ファイルはお使いのブラウザ内でのみ読み込まれ集計されます。Playback Stats には履歴ファイルを受け取るサーバーアップロード機能自体がありません。",
        },
        {
          question: "Google アカウントや Playback Stats へのログインは必要ですか？",
          answer:
            "不要です。Google Takeout から履歴データをダウンロードして選択するだけで、アカウント連携や API キーなしで分析できます。",
        },
        {
          question: "いつまでの視聴履歴をさかのぼって分析できますか？",
          answer:
            "エクスポートファイルに含まれる最も古い有効な視聴記録までさかのぼれます。ただし、再生履歴を一時停止していた期間、手動削除または自動削除された履歴、Google アクティビティ設定で除外された項目は復元できません。",
        },
        {
          question: "ページを再読み込みしたり閉じたりするとデータはどうなりますか？",
          answer:
            "元のファイルが保存されることはありません。集計済みの軽量なダッシュボードデータのみ現在のブラウザセッションに一時保存され、タブを閉じると消去されます。",
        },
        {
          question: "YouTube の総視聴時間（合計何時間見たか）は確認できますか？",
          answer:
            "いいえ。Google Takeout の再生履歴には「いつ動画を再生したか」は記録されますが、各動画の正確な視聴分数は含まれません。そのため Playback Stats では不正確な推定時間を作らず、再生回数や視聴リズムなどの正確な集計結果を表示します。",
        },
        {
          question: "集計結果が YouTube 公式の表示や記憶と少し違うのはなぜですか？",
          answer:
            "本ツールはエクスポートされた JSON 内の有効な記録のみを集計します。削除済み・非公開の動画、履歴の一時停止、自動削除設定、YouTube 広告の除外フィルター設定などにより件数が異なる場合があります。",
        },
      ],
    },
    footer: {
      privacyStatement: "視聴履歴は端末内にとどまります",
      jsonGuide: "JSON ガイド",
      topChannels: "よく見るチャンネル",
      topVideos: "よく見る動画",
      recapFix: "YouTube ハイライト対処法",
      spotifyGuide: "Spotify エクスポート手順",
      privacy: "プライバシー",
      terms: "利用規約",
    },
    upload: {
      chooseAriaLabel: "Google Takeout ZIP、watch-history.json、または再生履歴.html を選択",
      dropTitle: "ここにドロップしてください",
      idleTitle: "YouTube 視聴履歴を読み込む",
      descriptionStart: "Takeout の ZIP・JSON・HTML をドロップ、または",
      chooseFile: "ファイルを選択",
      formats: "Takeout .zip / watch-history.json / 再生履歴.html",
      localNote: "検証・解凍・分析まですべてこのタブ内で処理されます",
      mobileFileHint: "スマホでは「ファイル → ダウンロード」内に takeout-*.zip や再生履歴.html / .json が保存されます。",
      inAppBrowserTip: "アプリ内ブラウザでファイルが開けない場合は、⋯ メニューから Chrome / Safari で開いてください。",
      noFilePrompt: "まだファイルをお持ちでないですか？",
      openTakeout: "Google Takeout を開く",
      seeExportSteps: "エクスポート手順",
      processedLocally: "ローカル処理",
      removeFile: "ファイルを削除",
      analyze: "視聴履歴を分析する",
      progress: {
        archive: "アーカイブを確認して履歴を抽出しています...",
        json: "JSON をブラウザ内で読み込んでいます...",
        html: "HTML 履歴をブラウザ内で順次読み込んでいます...",
        summaries: "プライベートの視聴統計を集計しています...",
        saving: "このタブにダッシュボードを保存しています...",
        opening: "ダッシュボードを開いています...",
      },
      errors: {
        html_format: {
          title: "この HTML ファイルの日時形式を読み取れませんでした",
          message: "Google Takeout の HTML は言語別の独自日時表記を使っており、このファイルの日時を正確に解析できませんでした。",
          action: "Google Takeout の「YouTube と YouTube Music」で「複数の形式」を開き、履歴を JSON に変更して再度エクスポートしてください。",
        },
        unsupported_format: {
          title: "対応していないファイル形式です",
          message: "元の Takeout ZIP アーカイブ、watch-history.json、または再生履歴.html を選択してください。",
          action: "未編集の .zip、.json、または .html ファイルを使用してください。",
        },
        malformed_json: {
          title: "履歴 JSON が破損しています",
          message: "有効な JSON ファイルとして読み込めませんでした。",
          action: "Google Takeout から再度ダウンロードするか、元の ZIP ファイルをそのまま選択してください。",
        },
        incorrect_takeout_path: {
          title: "YouTube の再生履歴が見つかりませんでした",
          message: "別のエクスポートファイルか、アーカイブ内に認識可能な YouTube 視聴履歴が含まれていません。",
          action: "Google Takeout で「YouTube と YouTube Music」の履歴を含めて出力し、ZIP または履歴ファイルを選択してください。",
        },
        empty_history: {
          title: "視聴記録が見つかりませんでした",
          message: "選択された履歴が空か、対応する YouTube の視聴イベントが含まれていません。",
          action: "YouTube の再生履歴がオンになっていたか、対象期間のデータが含まれているか確認してください。",
        },
        memory_exhaustion: {
          title: "ファイルが大きすぎて安全に処理できません",
          message: "ファイルまたはアーカイブがローカル制限を超えているか、ブラウザのメモリが不足しています。",
          action: "ZIP を解凍して watch-history.json や再生履歴.html を直接選択するか、他のタブを閉じて PC 版ブラウザでお試しください。",
        },
        browser_failure: {
          title: "ブラウザでエクスポートを読み込めませんでした",
          message: "ダッシュボードの準備中にブラウザまたはストレージのローカル処理が失敗しました。",
          action: "最新版のブラウザで再度お試しください。選択したファイルはアップロードされていません。",
        },
      },
    },
    dashboard: {
      intlLocale: "ja-JP",
      preparingTitle: "視聴アーカイブを準備しています",
      preparingSubtitle: "このタブ内のローカルデータを読み込み中",
      emptyTitle: "YouTube 視聴履歴を読み込んで表示",
      emptyDescription: "このタブには保存済みの分析データがありません。下のフォームから Takeout の ZIP または watch-history.json を選択すると、その場でダッシュボードを作成できます。",
      backToHome: "ホームに戻る",
      snapshotTitle: "保存済みのサマリーを表示中",
      snapshotDescription: "元の全履歴データはブラウザのメモリ内のみに保持され、再読み込み時に消去されます。年別フィルターや YouTube Music 除外を使うにはファイルを再選択してください。",
      chooseFileAgain: "ファイルを再選択",
      playStoryAllTime: "ストーリー再生",
      playStoryPeriod: "{period} ストーリー再生",
      dnaShareCard: "DNA シェアカード",
      filteredLabel: "{count} 件を除外",
      noMatchTitle: "現在のフィルター条件に一致する動画がありません",
      noMatchDescription: "選択した期間のすべての記録がフィルターで除外されています。条件を緩めるかリセットしてください。",
      resetFilters: "フィルターをリセット",
    },
  },
}

export function getLandingContent(locale: Locale): LandingContent {
  return landingContent[locale]
}

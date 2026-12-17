import type { Metadata } from "next"

import { defaultLocale, locales, type Locale } from "@/lib/i18n"

const baseUrl = "https://playbackstats.com"

export const localizedYoutubeMusicLocales = ["de", "fr", "es", "ja"] as const
export type LocalizedYoutubeMusicLocale = (typeof localizedYoutubeMusicLocales)[number]

export function isLocalizedYoutubeMusicLocale(
  value: string | null | undefined,
): value is LocalizedYoutubeMusicLocale {
  return Boolean(value && (localizedYoutubeMusicLocales as readonly string[]).includes(value))
}

export function localizeYoutubeMusicPath(locale: Locale): string {
  return locale === defaultLocale ? "/youtube-music" : `/${locale}/youtube-music`
}

export function getYoutubeMusicLanguageAlternates(): Record<string, string> {
  const enUrl = `${baseUrl}/youtube-music`
  return {
    en: enUrl,
    ...Object.fromEntries(
      localizedYoutubeMusicLocales.map((locale) => [locale, `${baseUrl}/${locale}/youtube-music`]),
    ),
    "x-default": enUrl,
  }
}

export interface YoutubeMusicContent {
  meta: {
    appName: string
    title: string
    description: string
    socialDescription: string
    ogLocale: string
    ogImageAlt: string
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
    promises: readonly [
      { label: string; detail: string },
      { label: string; detail: string },
      { label: string; detail: string },
    ]
    trustLine: string
    loadingDashboard: string
  }
  upload: {
    title: string
    subtitle: string
    chooseFile: string
    chooseFolder: string
    privacyLine: string
    loadedTakeoutPrefix: string
    loadedTakeoutCta: string
    trySample: string
    openingSample: string
    noMusicTitle: string
    noMusicBody: string
    openRegularYoutube: string
    exportStepsLink: string
    openTakeout: string
    analyzeCta: string
  }
  discoveries: {
    eyebrow: string
    title: string
    description: string
    items: readonly [
      { title: string; description: string },
      { title: string; description: string },
      { title: string; description: string },
      { title: string; description: string },
    ]
  }
  method: {
    eyebrow: string
    title: string
    description: string
    details: readonly [
      { title: string; description: string },
      { title: string; description: string },
      { title: string; description: string },
    ]
    honestyNote: string
  }
  exportSection: {
    eyebrow: string
    title: string
    description: string
    openTakeoutLabel: string
    guideLinkLabel: string
    steps: readonly [
      { step: string; title: string; detail: string },
      { step: string; title: string; detail: string },
      { step: string; title: string; detail: string },
    ]
  }
  faq: {
    eyebrow: string
    title: string
    items: readonly { question: string; answer: string }[]
  }
  dashboard: {
    sampleTitle: string
    sampleBody: string
    copyDesktop: string
    copiedDesktop: string
    uploadCta: string
    topicCleanedNote: string
    periodAll: string
    periodLast12: string
    playStory: string
    uploadAnother: string
    dnaHeading: string
    dnaDescription: string
    switchToYoutube: string
  }
}

const youtubeMusicContent: Record<Locale, YoutubeMusicContent> = {
  en: {
    meta: {
      appName: "YouTube Music Recap & Stats Analyzer",
      title: "YouTube Music Recap & Stats Analyzer — Any Year & All-Time | Playback Stats",
      description:
        "See your YouTube Music Recap, top artists, most-replayed tracks, and 24-hour listening habits for 2026 or all-time from Google Takeout — 100% locally in your browser with no login.",
      socialDescription:
        "Analyze your YouTube Music listening history privately in your browser: top artists with '- Topic' cleaned, repeat tracks, listening clock, and shareable DNA cards.",
      ogLocale: "en_US",
      ogImageAlt: "Playback Stats YouTube Music Recap and Listening Stats Analyzer",
    },
    hero: {
      badge: "YouTube Music Recap · 100% Browser-Local",
      titlePrefix: "Your",
      titleHighlight: "YouTube Music Recap",
      titleSuffix: ", anytime & all-time.",
      description:
        "Official YouTube Music Recap missing, incomplete, or stuck on one season? Drop your Google Takeout ZIP or watch-history file to isolate YouTube Music plays, clean '- Topic' artist channels, and explore any year privately.",
      exploreSample: "Explore sample YouTube Music recap",
      openingSample: "Opening sample recap...",
      previewFirst: "How it works & export steps",
      promises: [
        {
          label: "Auto-isolates YouTube Music",
          detail: "Filters music.youtube.com & YouTube Music records out of your regular Takeout export.",
        },
        {
          label: "Cleans '- Topic' artists",
          detail: "Merges auto-generated Topic channels into clean artist rankings automatically.",
        },
        {
          label: "No login, never uploaded",
          detail: "Web Worker ZIP/JSON/HTML parsing runs strictly inside your browser tab.",
        },
      ],
      trustLine:
        "Already exported Google Takeout for YouTube? It already contains your YouTube Music history — drop the exact same ZIP or watch-history.json here.",
      loadingDashboard: "YouTube Music listening dashboard",
    },
    upload: {
      title: "Drop your Google Takeout ZIP or watch-history file",
      subtitle: "Supports Takeout .zip, watch-history.json, and watch-history.html — we extract only YouTube Music plays.",
      chooseFile: "Choose Takeout ZIP / JSON / HTML",
      chooseFolder: "Or select Takeout folder",
      privacyLine: "Processed locally in your browser · Never uploaded · No Google sign-in",
      loadedTakeoutPrefix: "You already loaded a Takeout file in this session",
      loadedTakeoutCta: "Analyze YouTube Music plays now",
      trySample: "Try interactive sample",
      openingSample: "Opening sample...",
      noMusicTitle: "No YouTube Music plays found in this export",
      noMusicBody:
        "Your Google Takeout file parsed cleanly, but every entry was regular YouTube video history rather than YouTube Music.",
      openRegularYoutube: "Open regular YouTube Dashboard instead",
      exportStepsLink: "See export steps",
      openTakeout: "Open Google Takeout",
      analyzeCta: "Analyze YouTube Music History",
    },
    discoveries: {
      eyebrow: "WHAT YOU UNCOVER",
      title: "Every artist, replay obsession, and late-night listening loop — without waiting for December",
      description:
        "Official YouTube Music Recap disappears between seasons and skips older years. Your Takeout archive keeps every recorded play ready for instant year-by-year analysis.",
      items: [
        {
          title: "Clean Top Artists (no '- Topic' duplicates)",
          description:
            "Google Takeout labels official YouTube Music audio tracks under 'Artist - Topic'. We normalize those suffixes automatically so your top artists rank cleanly.",
        },
        {
          title: "Most-Replayed Songs & Obsession Streaks",
          description:
            "See which tracks you kept looping, your busiest music listening day, longest consecutive listening streak, and earliest recorded YouTube Music play.",
        },
        {
          title: "Any Year or All-Time Recap",
          description:
            "Filter to 2026, 2025, older years, latest 12 months, or your entire YouTube Music archive — with year-over-year pace comparisons when prior data exists.",
        },
        {
          title: "Listening Clock, Story Recap & DNA Cards",
          description:
            "Map your 24-hour listening rhythm and 7×24 weekday heatmap, step through an interactive Story Recap, preview an AI music roast, and export shareable DNA cards.",
        },
      ],
    },
    method: {
      eyebrow: "TRANSPARENT METHODOLOGY",
      title: "Honest play counts from Google Takeout — zero invented listening hours",
      description:
        "Google Takeout records exact YouTube Music play events, titles, artist channels, and timestamps, but does not include how many seconds you listened to each track.",
      details: [
        {
          title: "How YouTube Music is isolated",
          description:
            "We retain records tagged with the YouTube Music header, product tag, or music.youtube.com URL while automatically excluding ads and non-video activity.",
        },
        {
          title: "Why we rank by exact plays",
          description:
            "Instead of guessing fake minutes or hours, every artist and track leaderboard is ranked strictly by verified play events from your Takeout archive.",
        },
        {
          title: "100% browser-local privacy",
          description:
            "Your ZIP, JSON, or HTML export stays inside local browser memory. Optional AI Roast sends only a short aggregate summary — never your raw history file.",
        },
      ],
      honestyNote:
        "Note: If you listened to music videos inside the main YouTube app (www.youtube.com) rather than YouTube Music, those plays appear on our main YouTube analyzer rather than here.",
    },
    exportSection: {
      eyebrow: "EXPORT IN 2 MINUTES",
      title: "How to download your YouTube Music history from Google Takeout",
      description:
        "YouTube Music history is bundled inside the same Google Takeout export as YouTube. Selecting only YouTube history keeps the download small and fast.",
      openTakeoutLabel: "Open Google Takeout (YouTube)",
      guideLinkLabel: "Read official Recap troubleshooting guide",
      steps: [
        {
          step: "01",
          title: "Select only YouTube & YouTube Music",
          detail:
            "In Google Takeout, click 'Deselect all', scroll down to 'YouTube and YouTube Music', and open 'All YouTube data included' to keep only 'history'.",
        },
        {
          step: "02",
          title: "Switch format to JSON (or keep HTML)",
          detail:
            "Open 'Multiple formats' and set history to JSON for the cleanest artist metadata (we also support Takeout HTML exports if you already downloaded one).",
        },
        {
          step: "03",
          title: "Drop the ZIP directly here",
          detail:
            "No need to unzip — drop the downloaded Takeout .zip file or watch-history.json into the box above for instant local analysis.",
        },
      ],
    },
    faq: {
      eyebrow: "FAQ",
      title: "YouTube Music Recap & Stats Questions",
      items: [
        {
          question: "Why isn't my official YouTube Music Recap showing up?",
          answer:
            "Official YouTube Music Recap requires at least 10 hours of listening in a season, an updated app, and paused auto-delete settings. Even if the official Recap banner never appears, Google Takeout still exports your recorded plays so you can build your own recap immediately.",
        },
        {
          question: "Does Google Takeout include YouTube Music separately from YouTube?",
          answer:
            "Yes. Inside YouTube and YouTube Music → history (watch-history.json or watch-history.html), tracks played on YouTube Music are explicitly tagged with the YouTube Music header and music.youtube.com links. Playback Stats isolates those automatically.",
        },
        {
          question: "Why do YouTube Music artists say '- Topic' in raw Takeout files?",
          answer:
            "YouTube automatically generates '- Topic' channels for official music catalog tracks. This analyzer strips trailing '- Topic' suffixes so an artist's plays are merged cleanly instead of fragmented.",
        },
        {
          question: "Can this show exact listening minutes or hours on YouTube Music?",
          answer:
            "No — Google Takeout does not export per-play duration for YouTube or YouTube Music. Rather than fabricating estimated hours, Playback Stats reports verified play counts, active days, streaks, repeat tracks, and hourly rhythms.",
        },
        {
          question: "Is my Google Takeout file uploaded to a server?",
          answer:
            "Never. All ZIP decompression, JSON/HTML parsing, and chart generation happen locally inside your browser tab via Web Workers.",
        },
      ],
    },
    dashboard: {
      sampleTitle: "Interactive sample YouTube Music recap",
      sampleBody: " — explore clean artist rankings, listening clock, AI Roast preview, and DNA card. Ready for your own Takeout?",
      copyDesktop: "Copy link for desktop",
      copiedDesktop: "Link copied",
      uploadCta: "Upload my Takeout",
      topicCleanedNote: "'- Topic' suffixes auto-cleaned",
      periodAll: "All time",
      periodLast12: "Last 12m",
      playStory: "Play Story Recap",
      uploadAnother: "Upload another file",
      dnaHeading: "Your YouTube Music DNA card",
      dnaDescription:
        "Switch between Poster, Ticket, Cover, or Receipt layouts, add a thumbnail collage, or drop in your own photo backdrop.",
      switchToYoutube: "View full YouTube History",
    },
  },
  de: {
    meta: {
      appName: "YouTube Music Recap & Statistik-Analyzer",
      title: "YouTube Music Recap & Stats — Jedes Jahr & All-Time | Playback Stats",
      description:
        "Analysiere dein YouTube Music Recap, Top-Künstler, meistgespielte Songs und 24h-Hörgewohnheiten für 2026 oder alle Jahre lokal im Browser aus Google Takeout.",
      socialDescription:
        "Privater YouTube Music Recap Analyzer im Browser: Top-Künstler ohne '- Topic'-Zusatz, Lieblingssongs, Hör-Uhr und teilbare DNA-Karten.",
      ogLocale: "de_DE",
      ogImageAlt: "Playback Stats YouTube Music Recap und Statistik-Analyzer",
    },
    hero: {
      badge: "YouTube Music Recap · 100 % lokal im Browser",
      titlePrefix: "Dein",
      titleHighlight: "YouTube Music Recap",
      titleSuffix: ", jederzeit & für alle Jahre.",
      description:
        "Dein offizielles YouTube Music Recap fehlt oder zeigt nur eine Saison? Ziehe deine Google-Takeout-ZIP oder watch-history.json hier hinein – wir filtern automatisch YouTube-Music-Wiedergaben heraus und bereinigen '- Topic'-Kanäle.",
      exploreSample: "Beispiel-Recap ansehen",
      openingSample: "Beispiel wird geöffnet...",
      previewFirst: "Export-Anleitung ansehen",
      promises: [
        {
          label: "Filtert YouTube Music automatisch",
          detail: "Trennt music.youtube.com- und YouTube-Music-Einträge sauber von normalen Videos.",
        },
        {
          label: "Bereinigt '- Topic'-Künstler",
          detail: "Entfernt automatische Topic-Zusätze für saubere Künstler-Rankings.",
        },
        {
          label: "Kein Login, kein Upload",
          detail: "ZIP-, JSON- und HTML-Auswertung läuft vollständig lokal in deinem Browser.",
        },
      ],
      trustLine:
        "Du hast Google Takeout bereits für YouTube exportiert? Dein YouTube-Music-Verlauf ist bereits enthalten – einfach dieselbe ZIP-Datei laden.",
      loadingDashboard: "YouTube Music Dashboard",
    },
    upload: {
      title: "Google Takeout ZIP oder watch-history-Datei ablegen",
      subtitle: "Unterstützt Takeout .zip, watch-history.json und watch-history.html – nur YouTube Music wird ausgewertet.",
      chooseFile: "Takeout ZIP / JSON / HTML wählen",
      chooseFolder: "Oder Takeout-Ordner wählen",
      privacyLine: "Lokal im Browser verarbeitet · Kein Server-Upload · Kein Google-Login",
      loadedTakeoutPrefix: "Du hast in dieser Sitzung bereits eine Takeout-Datei geladen",
      loadedTakeoutCta: "YouTube Music daraus analysieren",
      trySample: "Interaktives Beispiel testen",
      openingSample: "Beispiel wird geöffnet...",
      noMusicTitle: "Keine YouTube-Music-Wiedergaben in diesem Export gefunden",
      noMusicBody:
        "Deine Google-Takeout-Datei wurde erfolgreich gelesen, enthielt aber ausschließlich reguläre YouTube-Videos.",
      openRegularYoutube: "Stattdessen YouTube-Dashboard öffnen",
      exportStepsLink: "Export-Schritte",
      openTakeout: "Google Takeout öffnen",
      analyzeCta: "YouTube Music Verlauf analysieren",
    },
    discoveries: {
      eyebrow: "DEINE EINBLICKE",
      title: "Alle Künstler, Dauerschleifen und Nacht-Sessions — unabhängig vom offiziellen Recap",
      description:
        "Das offizielle YouTube Music Recap verschwindet nach der Saison. Mit deinem Google-Takeout-Archiv siehst du jedes Jahr und All-Time auf einen Blick.",
      items: [
        {
          title: "Saubere Top-Künstler (ohne '- Topic')",
          description:
            "Google Takeout markiert offizielle Musiktitel oft als 'Künstler - Topic'. Wir bereinigen diese Endungen automatisch für präzise Rankings.",
        },
        {
          title: "Meistgehörte Songs & Hör-Serien",
          description:
            "Entdecke deine absoluten Wiederholungs-Hits, deinen aktivsten Musiktag, längste Serien und deinen ältesten gespeicherten Track.",
        },
        {
          title: "Jedes Jahr oder Gesamtverlauf",
          description:
            "Filtere nach 2026, 2025, früheren Jahren, den letzten 12 Monaten oder All-Time inklusive Vorjahresvergleich.",
        },
        {
          title: "24h-Hör-Uhr, Story Recap & DNA-Karten",
          description:
            "Visualisiere deine Tageszeiten und 7×24-Heatmap, spiele dein Story Recap ab und exportiere Poster- oder Kassenbon-Karten.",
        },
      ],
    },
    method: {
      eyebrow: "TRANSPARENTE METHODIK",
      title: "Echte Wiedergabezahlen statt geschätzter Hörstunden",
      description:
        "Google Takeout speichert exakte Abspielereignisse, Songtitel, Künstler und Zeitstempel, jedoch keine sekundengenaue Abspieldauer.",
      details: [
        {
          title: "Präzise YouTube-Music-Trennung",
          description:
            "Ausgewertet werden Einträge mit YouTube-Music-Header oder music.youtube.com-URL; Werbung und Nicht-Video-Einträge werden gefiltert.",
        },
        {
          title: "Ranking nach verifizierten Plays",
          description:
            "Statt künstliche Stunden zu erfinden, basieren alle Top-Listen transparent auf deinen tatsächlichen Wiedergaben.",
        },
        {
          title: "100 % Browser-Privatsphäre",
          description:
            "Deine Exportdatei verlässt nie dein Gerät. Beim optionalen KI-Roast wird nur eine kurze aggregierte Zusammenfassung gesendet.",
        },
      ],
      honestyNote:
        "Hinweis: Musikvideos, die du in der regulären YouTube-App (www.youtube.com) geschaut hast, erscheinen in unserem Haupt-YouTube-Analyzer.",
    },
    exportSection: {
      eyebrow: "IN 2 MINUTEN EXPORTIERT",
      title: "So lädst du deinen YouTube-Music-Verlauf über Google Takeout herunter",
      description:
        "Dein YouTube-Music-Verlauf steckt im selben Takeout-Paket wie YouTube. Wähle nur den Verlauf aus, damit die ZIP klein bleibt.",
      openTakeoutLabel: "Google Takeout öffnen",
      guideLinkLabel: "Hilfe bei fehlendem YouTube Recap lesen",
      steps: [
        {
          step: "01",
          title: "Nur YouTube und YouTube Music wählen",
          detail:
            "Klicke in Google Takeout zuerst auf „Auswahl aufheben“, wähle „YouTube und YouTube Music“ und behalte unter den enthaltenen Daten nur „Verlauf“.",
        },
        {
          step: "02",
          title: "Format auf JSON umstellen",
          detail:
            "Öffne „Mehrere Formate“ und wähle JSON für die saubersten Künstlerdaten (HTML-Exporte werden ebenfalls unterstützt).",
        },
        {
          step: "03",
          title: "ZIP direkt hier ablegen",
          detail:
            "Entpacken ist nicht nötig – lade die heruntergeladene .zip- oder watch-history.json-Datei oben direkt in den Browser.",
        },
      ],
    },
    faq: {
      eyebrow: "FAQ",
      title: "Häufige Fragen zu YouTube Music Recap & Stats",
      items: [
        {
          question: "Warum wird mein offizielles YouTube Music Recap nicht angezeigt?",
          answer:
            "Das offizielle Recap setzt genügend Hörzeit, eine aktuelle App und deaktiviertes automatisches Löschen voraus. Über Google Takeout kannst du deine gespeicherten Wiedergaben trotzdem jederzeit sofort auswerten.",
        },
        {
          question: "Enthält Google Takeout meinen YouTube-Music-Verlauf?",
          answer:
            "Ja. In YouTube und YouTube Music → Verlauf sind YouTube-Music-Tracks eindeutig mit Header und music.youtube.com-Link gekennzeichnet und werden hier automatisch getrennt.",
        },
        {
          question: "Warum steht bei vielen Künstlern '- Topic' im Export?",
          answer:
            "YouTube legt für offizielle Katalog-Tracks automatisch Topic-Kanäle an. Playback Stats bereinigt diese Endung automatisch, damit Künstler korrekt zusammengefasst werden.",
        },
        {
          question: "Kann ich meine exakten YouTube-Music-Hörstunden sehen?",
          answer:
            "Google Takeout exportiert keine exakte Abspieldauer pro Track. Deshalb zeigen wir verifizierte Wiedergabezahlen, aktive Tage, Serien und Uhrzeiten statt erfundener Stunden.",
        },
      ],
    },
    dashboard: {
      sampleTitle: "Interaktiver YouTube-Music-Beispielrückblick",
      sampleBody: " — teste bereinigte Künstler-Rankings, Hör-Uhr, KI-Roast und DNA-Karte. Bereit für dein Takeout?",
      copyDesktop: "Link für Desktop kopieren",
      copiedDesktop: "Link kopiert",
      uploadCta: "Eigenes Takeout laden",
      topicCleanedNote: "'- Topic'-Zusätze automatisch bereinigt",
      periodAll: "Gesamt",
      periodLast12: "Letzte 12M",
      playStory: "Story Recap abspielen",
      uploadAnother: "Andere Datei laden",
      dnaHeading: "Deine YouTube Music DNA-Karte",
      dnaDescription:
        "Wechsle zwischen Poster, Ticket, Cover oder Kassenbon, füge eine Cover-Collage hinzu oder nutze dein eigenes Hintergrundbild.",
      switchToYoutube: "Gesamten YouTube-Verlauf ansehen",
    },
  },
  fr: {
    meta: {
      appName: "Analyseur YouTube Music Recap & Stats",
      title: "YouTube Music Recap & Stats — Chaque Année & Tout Temps | Playback Stats",
      description:
        "Consultez votre YouTube Music Recap, vos artistes les plus écoutés, vos titres en boucle et votre horloge d’écoute 2026 ou depuis le début depuis Google Takeout, 100 % en local.",
      socialDescription:
        "Analysez votre historique YouTube Music localement : artistes nettoyés sans '- Topic', titres répétés, horloge 24 h et cartes ADN partageables.",
      ogLocale: "fr_FR",
      ogImageAlt: "Playback Stats Analyseur YouTube Music Recap et Statistiques",
    },
    hero: {
      badge: "YouTube Music Recap · 100 % local dans le navigateur",
      titlePrefix: "Votre",
      titleHighlight: "YouTube Music Recap",
      titleSuffix: ", à tout moment et depuis le début.",
      description:
        "Votre YouTube Music Recap officiel n’apparaît pas ou manque de recul ? Déposez votre archive Google Takeout pour isoler automatiquement vos écoutes YouTube Music et nettoyer les chaînes '- Topic'.",
      exploreSample: "Explorer l’exemple YouTube Music",
      openingSample: "Ouverture de l’exemple...",
      previewFirst: "Étapes d’export Google Takeout",
      promises: [
        {
          label: "Isole YouTube Music automatiquement",
          detail: "Sépare les écoutes music.youtube.com de vos vidéos YouTube classiques.",
        },
        {
          label: "Nettoie les chaînes '- Topic'",
          detail: "Fusionne automatiquement les chaînes Topic pour un top artistes propre.",
        },
        {
          label: "Sans connexion, sans envoi",
          detail: "Lecture ZIP, JSON et HTML entièrement locale dans votre navigateur.",
        },
      ],
      trustLine:
        "Vous avez déjà téléchargé Google Takeout pour YouTube ? Votre historique YouTube Music est déjà dedans : déposez le même fichier ZIP ici.",
      loadingDashboard: "Tableau de bord YouTube Music",
    },
    upload: {
      title: "Déposez votre ZIP Google Takeout ou watch-history",
      subtitle: "Compatible Takeout .zip, watch-history.json et watch-history.html — seules les écoutes YouTube Music sont retenues.",
      chooseFile: "Choisir un ZIP / JSON / HTML Takeout",
      chooseFolder: "Ou sélectionner un dossier Takeout",
      privacyLine: "Analysé localement · Jamais envoyé sur serveur · Aucune connexion Google",
      loadedTakeoutPrefix: "Vous avez déjà chargé un fichier Takeout dans cette session",
      loadedTakeoutCta: "Analyser YouTube Music maintenant",
      trySample: "Essayer l’exemple interactif",
      openingSample: "Ouverture de l’exemple...",
      noMusicTitle: "Aucune écoute YouTube Music trouvée dans cet export",
      noMusicBody:
        "Votre export Google Takeout a bien été lu, mais il ne contenait que des vidéos YouTube classiques.",
      openRegularYoutube: "Ouvrir le tableau de bord YouTube classique",
      exportStepsLink: "Voir les étapes d’export",
      openTakeout: "Ouvrir Google Takeout",
      analyzeCta: "Analyser l’historique YouTube Music",
    },
    discoveries: {
      eyebrow: "CE QUE VOUS DÉCOUVREZ",
      title: "Top artistes, obsessions en boucle et habitudes nocturnes — sans attendre décembre",
      description:
        "Le Recap officiel disparaît après la saison et ignore les années précédentes. Votre archive Takeout vous donne un bilan complet sur chaque année.",
      items: [
        {
          title: "Top artistes propre (sans '- Topic')",
          description:
            "Google Takeout enregistre souvent les pistes officielles sous 'Artiste - Topic'. Nous nettoyons ce suffixe automatiquement.",
        },
        {
          title: "Titres les plus répétés & séries",
          description:
            "Identifiez vos morceaux en boucle, votre journée musicale record, votre plus longue série et votre toute première écoute enregistrée.",
        },
        {
          title: "Bilan par année ou depuis le début",
          description:
            "Filtrez sur 2026, 2025, les 12 derniers mois ou tout votre historique, avec comparaison par rapport à la période précédente.",
        },
        {
          title: "Horloge 24 h, Story Recap & cartes ADN",
          description:
            "Explorez votre rythme heure par heure et votre heatmap 7×24, lancez le Story Recap, testez le Roast IA et exportez vos cartes.",
        },
      ],
    },
    method: {
      eyebrow: "MÉTHODOLOGIE TRANSPARENTE",
      title: "Des comptages d’écoutes vérifiés — sans heures inventées",
      description:
        "Google Takeout enregistre chaque écoute YouTube Music avec son horodatage, son titre et son artiste, mais n’exporte pas la durée écoutée en secondes.",
      details: [
        {
          title: "Filtrage dédié YouTube Music",
          description:
            "Nous retenons uniquement les entrées portant l’en-tête YouTube Music ou un lien music.youtube.com, en excluant les publicités.",
        },
        {
          title: "Classement par écoutes réelles",
          description:
            "Plutôt que d’estimer des heures fictives, chaque classement repose strictement sur le nombre d’écoutes enregistrées.",
        },
        {
          title: "Confidentialité 100 % locale",
          description:
            "Votre fichier reste dans votre navigateur. Le Roast IA optionnel n’envoie qu’un court résumé agrégé, jamais votre historique brut.",
        },
      ],
      honestyNote:
        "Remarque : les clips musicaux regardés dans l’application YouTube principale (www.youtube.com) apparaissent dans notre analyseur YouTube principal.",
    },
    exportSection: {
      eyebrow: "EXPORT EN 2 MINUTES",
      title: "Comment exporter votre historique YouTube Music depuis Google Takeout",
      description:
        "L’historique YouTube Music est inclus dans le même export Takeout que YouTube. Ne cochez que l’historique pour obtenir un ZIP léger.",
      openTakeoutLabel: "Ouvrir Google Takeout",
      guideLinkLabel: "Lire le guide si le Recap officiel ne s’affiche pas",
      steps: [
        {
          step: "01",
          title: "Sélectionnez uniquement YouTube et YouTube Music",
          detail:
            "Dans Google Takeout, cliquez sur « Tout désélectionner », cochez « YouTube et YouTube Music » et gardez seulement « historique ».",
        },
        {
          step: "02",
          title: "Choisissez le format JSON",
          detail:
            "Dans « Formats multiples », passez l’historique en JSON pour des métadonnées d’artistes optimales (HTML également accepté).",
        },
        {
          step: "03",
          title: "Déposez directement le ZIP ici",
          detail:
            "Inutile de décompresser : déposez le fichier .zip ou watch-history.json ci-dessus pour lancer l’analyse locale.",
        },
      ],
    },
    faq: {
      eyebrow: "FAQ",
      title: "Questions fréquentes sur YouTube Music Recap",
      items: [
        {
          question: "Pourquoi mon YouTube Music Recap officiel n’apparaît-il pas ?",
          answer:
            "Le Recap officiel exige un seuil d’écoute saisonnier, une application à jour et la désactivation de la suppression automatique. Votre export Google Takeout vous permet tout de même d’analyser vos écoutes immédiatement.",
        },
        {
          question: "Google Takeout inclut-il YouTube Music séparément ?",
          answer:
            "Oui. Dans l’historique YouTube et YouTube Music, les morceaux écoutés sur YouTube Music sont balisés avec l’en-tête YouTube Music et les liens music.youtube.com.",
        },
        {
          question: "Pourquoi les artistes contiennent-ils '- Topic' dans le fichier brut ?",
          answer:
            "YouTube génère des chaînes '- Topic' pour les titres officiels du catalogue musical. Playback Stats supprime ce suffixe pour regrouper chaque artiste proprement.",
        },
        {
          question: "Puis-je voir mon temps total d’écoute en heures sur YouTube Music ?",
          answer:
            "Non : Google Takeout ne fournit pas la durée écoutée par titre. Nous affichons donc des comptages d’écoutes vérifiés, vos jours actifs, vos séries et vos pics horaires sans rien inventer.",
        },
      ],
    },
    dashboard: {
      sampleTitle: "Récapitulatif YouTube Music interactif (exemple)",
      sampleBody: " — explorez le top artistes nettoyé, l’horloge 24 h, le Roast IA et la carte ADN.",
      copyDesktop: "Copier le lien pour ordinateur",
      copiedDesktop: "Lien copié",
      uploadCta: "Importer mon Takeout",
      topicCleanedNote: "Suffixes '- Topic' nettoyés automatiquement",
      periodAll: "Tout",
      periodLast12: "12 mois",
      playStory: "Lancer le Story Recap",
      uploadAnother: "Importer un autre fichier",
      dnaHeading: "Votre carte ADN YouTube Music",
      dnaDescription:
        "Passez du Poster au Ticket, Cover ou Ticket de caisse, ajoutez un collage de vignettes ou votre propre photo.",
      switchToYoutube: "Voir tout l’historique YouTube",
    },
  },
  es: {
    meta: {
      appName: "Analizador de YouTube Music Recap y Estadísticas",
      title: "YouTube Music Recap y Stats — Cualquier Año e Histórico | Playback Stats",
      description:
        "Consulta tu YouTube Music Recap, artistas más escuchados, canciones repetidas y reloj de escucha de 2026 o todo tu historial desde Google Takeout, 100 % local en tu navegador.",
      socialDescription:
        "Analiza tu historial de YouTube Music en tu navegador: artistas sin '- Topic', temas en bucle, reloj 24 h y tarjetas ADN compartibles.",
      ogLocale: "es_ES",
      ogImageAlt: "Playback Stats Analizador de YouTube Music Recap y Estadísticas",
    },
    hero: {
      badge: "YouTube Music Recap · 100 % local en el navegador",
      titlePrefix: "Tu",
      titleHighlight: "YouTube Music Recap",
      titleSuffix: ", cuando quieras y de todos los años.",
      description:
        "¿No te aparece el YouTube Music Recap oficial o quieres ver años anteriores? Arrastra tu ZIP de Google Takeout para aislar tus reproducciones de YouTube Music y limpiar canales '- Topic' al instante.",
      exploreSample: "Explorar ejemplo de YouTube Music",
      openingSample: "Abriendo ejemplo...",
      previewFirst: "Cómo exportar desde Google Takeout",
      promises: [
        {
          label: "Aísla YouTube Music al instante",
          detail: "Separa las escuchas de music.youtube.com de tus videos normales de YouTube.",
        },
        {
          label: "Limpia artistas '- Topic'",
          detail: "Elimina los sufijos automáticos Topic para un ranking real de artistas.",
        },
        {
          label: "Sin inicio de sesión ni subidas",
          detail: "Lectura local de ZIP, JSON y HTML directamente en tu navegador.",
        },
      ],
      trustLine:
        "¿Ya descargaste Google Takeout para YouTube? Tu historial de YouTube Music ya viene incluido: usa exactamente el mismo ZIP aquí.",
      loadingDashboard: "Panel de YouTube Music",
    },
    upload: {
      title: "Arrastra tu ZIP de Google Takeout o watch-history",
      subtitle: "Compatible con Takeout .zip, watch-history.json y watch-history.html — extrae solo YouTube Music.",
      chooseFile: "Elegir ZIP / JSON / HTML de Takeout",
      chooseFolder: "O elegir carpeta de Takeout",
      privacyLine: "Procesado en tu navegador · Nunca se sube · Sin cuenta de Google",
      loadedTakeoutPrefix: "Ya tienes un archivo Takeout cargado en esta sesión",
      loadedTakeoutCta: "Analizar YouTube Music ahora",
      trySample: "Probar ejemplo interactivo",
      openingSample: "Abriendo ejemplo...",
      noMusicTitle: "No se encontraron reproducciones de YouTube Music en este archivo",
      noMusicBody:
        "Tu archivo de Google Takeout se leyó correctamente, pero solo contenía historial de videos normales de YouTube.",
      openRegularYoutube: "Abrir el panel normal de YouTube",
      exportStepsLink: "Ver pasos de exportación",
      openTakeout: "Abrir Google Takeout",
      analyzeCta: "Analizar historial de YouTube Music",
    },
    discoveries: {
      eyebrow: "QUÉ DESCUBRES",
      title: "Artistas favoritos, obsesiones en bucle y hábitos nocturnos sin esperar a diciembre",
      description:
        "El Recap oficial desaparece entre temporadas y omite años anteriores. Tu archivo de Google Takeout te da estadísticas reales de cada año.",
      items: [
        {
          title: "Top artistas limpio (sin '- Topic')",
          description:
            "Takeout suele etiquetar temas oficiales como 'Artista - Topic'. Nosotros normalizamos ese sufijo automáticamente.",
        },
        {
          title: "Canciones más repetidas y rachas",
          description:
            "Descubre los temas que más repetiste, tu día pico de música, tu racha más larga y la primera canción registrada.",
        },
        {
          title: "Cualquier año o histórico completo",
          description:
            "Filtra 2026, 2025, años anteriores, últimos 12 meses o todo tu historial con comparativa frente al periodo previo.",
        },
        {
          title: "Reloj 24 h, Story Recap y tarjetas ADN",
          description:
            "Explora tu mapa de calor 7×24, reproduce el Story Recap interactivo, prueba el Roast IA y descarga tarjetas listas para compartir.",
        },
      ],
    },
    method: {
      eyebrow: "METODOLOGÍA HONESTA",
      title: "Reproducciones verificadas de Google Takeout — sin inventar horas",
      description:
        "Google Takeout guarda cada reproducción con título, artista y fecha exacta, pero no incluye los segundos escuchados de cada tema.",
      details: [
        {
          title: "Filtrado exacto de YouTube Music",
          description:
            "Conservamos únicamente registros con encabezado YouTube Music o enlaces music.youtube.com, excluyendo anuncios.",
        },
        {
          title: "Rankings por reproducciones reales",
          description:
            "En lugar de fabricar horas estimadas, cada top de artistas y canciones se ordena por eventos verificados de tu archivo.",
        },
        {
          title: "Privacidad 100 % local",
          description:
            "Tu archivo nunca sale del dispositivo. El Roast IA opcional solo envía un breve resumen agregado, nunca tu historial.",
        },
      ],
      honestyNote:
        "Nota: los videoclips vistos dentro de la app normal de YouTube (www.youtube.com) aparecen en nuestro analizador principal de YouTube.",
    },
    exportSection: {
      eyebrow: "EXPORTA EN 2 MINUTOS",
      title: "Cómo descargar tu historial de YouTube Music con Google Takeout",
      description:
        "El historial de YouTube Music viene en el mismo paquete de Takeout que YouTube. Selecciona solo el historial para que la descarga sea rápida.",
      openTakeoutLabel: "Abrir Google Takeout",
      guideLinkLabel: "Ver guía si no aparece tu YouTube Recap",
      steps: [
        {
          step: "01",
          title: "Elige solo YouTube y YouTube Music",
          detail:
            "En Google Takeout pulsa «Desmarcar todo», marca «YouTube y YouTube Music» y deja seleccionada únicamente la opción «historial».",
        },
        {
          step: "02",
          title: "Cambia el formato a JSON",
          detail:
            "Abre «Varios formatos» y selecciona JSON para conservar los mejores datos de artistas (también admitimos HTML).",
        },
        {
          step: "03",
          title: "Arrastra el ZIP directamente aquí",
          detail:
            "No hace falta descomprimir: suelta el archivo .zip o watch-history.json arriba y obtén tu resumen al instante.",
        },
      ],
    },
    faq: {
      eyebrow: "FAQ",
      title: "Preguntas frecuentes sobre YouTube Music Recap",
      items: [
        {
          question: "¿Por qué no me aparece el YouTube Music Recap oficial?",
          answer:
            "El Recap oficial requiere suficientes horas escuchadas en la temporada, app actualizada y no tener activado el borrado automático. Aun así, Google Takeout conserva tus reproducciones para analizarlas aquí al instante.",
        },
        {
          question: "¿Google Takeout incluye YouTube Music por separado?",
          answer:
            "Sí. Dentro del historial de YouTube y YouTube Music, las escuchas de YouTube Music llevan el encabezado YouTube Music y enlaces music.youtube.com que separamos automáticamente.",
        },
        {
          question: "¿Por qué los artistas aparecen con '- Topic' en Takeout?",
          answer:
            "YouTube genera canales '- Topic' para pistas oficiales del catálogo musical. Playback Stats limpia ese sufijo automáticamente para unificar cada artista.",
        },
        {
          question: "¿Puedo ver las horas exactas escuchadas en YouTube Music?",
          answer:
            "No: Google Takeout no exporta duración por reproducción. Por eso mostramos conteos verificados, días activos, rachas y horarios pico sin inventar horas.",
        },
      ],
    },
    dashboard: {
      sampleTitle: "Resumen interactivo de YouTube Music (ejemplo)",
      sampleBody: " — explora artistas limpios, reloj de escucha, vista previa de Roast IA y tarjeta ADN.",
      copyDesktop: "Copiar enlace para PC",
      copiedDesktop: "Enlace copiado",
      uploadCta: "Subir mi Takeout",
      topicCleanedNote: "Sufijos '- Topic' limpiados automáticamente",
      periodAll: "Todo",
      periodLast12: "Últimos 12m",
      playStory: "Reproducir Story Recap",
      uploadAnother: "Subir otro archivo",
      dnaHeading: "Tu tarjeta ADN de YouTube Music",
      dnaDescription:
        "Alterna entre Póster, Ticket, Portada o Recibo térmico, añade collage de portadas o tu propia foto de fondo.",
      switchToYoutube: "Ver historial completo de YouTube",
    },
  },
  ja: {
    meta: {
      appName: "YouTube Music ハイライト＆再生統計アナライザー",
      title: "YouTube Music ハイライト＆再生履歴分析 — 全期間・年別 | Playback Stats",
      description:
        "Google Takeout の履歴から YouTube Music の年間ハイライト・人気アーティスト・リピート曲・時間帯別傾向をブラウザ内完結で無料分析。ログイン不要、データ送信なし。",
      socialDescription:
        "YouTube Music の再生履歴をブラウザだけでローカル分析。「- Topic」表記を自動整理し、人気アーティスト・リピート曲・共有DNAカードを作成。",
      ogLocale: "ja_JP",
      ogImageAlt: "Playback Stats YouTube Music ハイライト・再生統計アナライザー",
    },
    hero: {
      badge: "YouTube Music ハイライト · ブラウザ内完結",
      titlePrefix: "あなたの",
      titleHighlight: "YouTube Music ハイライト",
      titleSuffix: "をいつでも全期間で。",
      description:
        "公式の YouTube Music ハイライトが表示されない・過去の年も振り返りたい方へ。Google Takeout の ZIP や watch-history.json を読み込むだけで、YouTube Music の再生だけを自動抽出し「- Topic」表記もきれいに整理します。",
      exploreSample: "サンプルでハイライトを体験",
      openingSample: "サンプルを開いています...",
      previewFirst: "Takeout 書き出し手順を見る",
      promises: [
        {
          label: "YouTube Music だけを自動抽出",
          detail: "通常の YouTube 動画履歴から music.youtube.com 再生分だけを正確に分離します。",
        },
        {
          label: "「- Topic」表記を自動整理",
          detail: "公式音源のトピックチャンネル名を統合し、見やすいアーティストランキングを作成。",
        },
        {
          label: "ログイン不要・完全ローカル",
          detail: "ZIP・JSON・HTML の解析はすべてお使いのブラウザ内で完結します。",
        },
      ],
      trustLine:
        "すでに YouTube 用に書き出した Google Takeout ZIP をお持ちなら、そのファイルに YouTube Music 履歴も含まれています。そのまま読み込めます。",
      loadingDashboard: "YouTube Music 分析ダッシュボード",
    },
    upload: {
      title: "Google Takeout の ZIP または watch-history をドロップ",
      subtitle: "Takeout .zip / watch-history.json / watch-history.html に対応。YouTube Music の再生記録だけを自動抽出します。",
      chooseFile: "Takeout ZIP / JSON / HTML を選択",
      chooseFolder: "または Takeout フォルダを選択",
      privacyLine: "ブラウザ内でローカル処理 · サーバー送信なし · Google ログイン不要",
      loadedTakeoutPrefix: "このセッションで読み込み済みの Takeout データがあります",
      loadedTakeoutCta: "このまま YouTube Music を分析",
      trySample: "サンプル画面を体験",
      openingSample: "サンプルを開いています...",
      noMusicTitle: "この書き出しデータに YouTube Music の再生履歴が見つかりませんでした",
      noMusicBody:
        "Google Takeout ファイル自体は正常に読み込めましたが、含まれていたのは通常の YouTube 動画履歴のみでした。",
      openRegularYoutube: "通常の YouTube ダッシュボードで見る",
      exportStepsLink: "書き出し手順を見る",
      openTakeout: "Google Takeout を開く",
      analyzeCta: "YouTube Music 履歴を分析",
    },
    discoveries: {
      eyebrow: "わかること",
      title: "公式ハイライトを待たずに、全期間のアーティスト・中毒曲・深夜ループを可視化",
      description:
        "公式のシーズン別ハイライトは期間外に見られなくなりがちです。Google Takeout があれば、2026年・過去年・全期間をいつでも振り返れます。",
      items: [
        {
          title: "「- Topic」を統合したアーティスト順位",
          description:
            "Takeout 上で「アーティスト名 - Topic」と記録される公式音源を自動正規化し、本来のアーティスト名で集計します。",
        },
        {
          title: "リピート回数＆連続再生ストリーク",
          description:
            "何度も繰り返した中毒曲、最も聴いた1日、最長連続日数、記録上もっとも古い再生曲まで一気に確認できます。",
        },
        {
          title: "年別・直近12か月・全期間フィルタ",
          description:
            "2026年・2025年・過去年や全期間をワンクリックで切り替え。前年データがあればペース増減も自動比較します。",
        },
        {
          title: "24時間クロック・Story Recap・DNAカード",
          description:
            "曜日×時間帯ヒートマップ、ストーリー再生、AI毒舌診断プレビュー、共有用DNAカード書き出しまで対応。",
        },
      ],
    },
    method: {
      eyebrow: "集計の透明性",
      title: "架空の再生時間は作らず、実測の再生回数だけで正確に集計",
      description:
        "Google Takeout には曲名・アーティスト・再生時刻は正確に記録されますが、1曲ごとの再生秒数は含まれていません。",
      details: [
        {
          title: "YouTube Music の抽出基準",
          description:
            "YouTube Music ヘッダーまたは music.youtube.com URL を持つ再生のみを抽出し、広告や動画外アクティビティを除外します。",
        },
        {
          title: "実測回数ベースのランキング",
          description:
            "推測の再生時間を水増しせず、検証可能な再生回数・アクティブ日数・リピート回数でランキングを作成します。",
        },
        {
          title: "完全ブラウザローカル処理",
          description:
            "ZIP や履歴ファイルは一切アップロードされません。任意の AI 毒舌診断でも短い集計サマリーのみ送信されます。",
        },
      ],
      honestyNote:
        "補足：通常の YouTube アプリ（www.youtube.com）で再生したMVや音楽動画は、メインの YouTube 視聴履歴アナライザー側で集計されます。",
    },
    exportSection: {
      eyebrow: "2分で書き出し",
      title: "Google Takeout で YouTube Music の履歴をダウンロードする手順",
      description:
        "YouTube Music の履歴は YouTube と同じ Takeout 項目に含まれます。履歴だけを選ぶと ZIP が軽くなり数分で完了します。",
      openTakeoutLabel: "Google Takeout を開く",
      guideLinkLabel: "公式ハイライトが表示されない時の対処ガイド",
      steps: [
        {
          step: "01",
          title: "「YouTube と YouTube Music」の履歴だけ選択",
          detail:
            "Google Takeout で最初に「選択をすべて解除」を押し、「YouTube と YouTube Music」内の「履歴」だけを残します。",
        },
        {
          step: "02",
          title: "形式を JSON に変更（HTML も対応）",
          detail:
            "「複数の形式」から履歴を JSON に設定するとアーティスト情報が最も正確に取れます（既存 HTML でも解析可能です）。",
        },
        {
          step: "03",
          title: "ZIP をそのままドロップ",
          detail:
            "解凍は不要です。ダウンロードした Takeout の .zip または watch-history.json を上のエリアに読み込むだけです。",
        },
      ],
    },
    faq: {
      eyebrow: "よくある質問",
      title: "YouTube Music ハイライト・統計 FAQ",
      items: [
        {
          question: "公式の YouTube Music ハイライトが表示されないのはなぜ？",
          answer:
            "公式ハイライトは一定以上の再生時間・アプリ更新・自動削除オフなどの条件が必要です。表示されない場合でも、Google Takeout に履歴が残っていればここで今すぐ振り返れます。",
        },
        {
          question: "Google Takeout に YouTube Music の履歴も含まれていますか？",
          answer:
            "はい。「YouTube と YouTube Music → 履歴」の中に YouTube Music ヘッダーや music.youtube.com のリンク付きで記録されており、自動で分離されます。",
        },
        {
          question: "生データに「- Topic」が付くのはなぜ？",
          answer:
            "YouTube が公式カタログ音源用に自動生成するトピックチャンネル名のためです。本ツールでは末尾の「- Topic」を自動除去して見やすく集計します。",
        },
        {
          question: "正確な合計再生時間（時間・分）は分かりますか？",
          answer:
            "いいえ。Google Takeout には曲ごとの再生秒数が含まれないため、推測で時間を作らず、正確な再生回数・連続日数・リピート回数・時間帯傾向を表示しています。",
        },
      ],
    },
    dashboard: {
      sampleTitle: "YouTube Music インタラクティブ見本",
      sampleBody: " — 整理済みアーティスト順位・時間帯グラフ・AI毒舌プレビュー・DNAカードを体験できます。",
      copyDesktop: "PC用にリンクをコピー",
      copiedDesktop: "コピーしました",
      uploadCta: "自分の Takeout を読み込む",
      topicCleanedNote: "「- Topic」表記を自動整理済み",
      periodAll: "全期間",
      periodLast12: "直近12か月",
      playStory: "Story Recap を再生",
      uploadAnother: "別のファイルを読み込む",
      dnaHeading: "YouTube Music DNA カード",
      dnaDescription:
        "ポスター・チケット・カバー・レシートの各レイアウト切替や、サムネイルコラージュ・背景写真カスタムに対応しています。",
      switchToYoutube: "通常の YouTube 履歴を見る",
    },
  },
}

export function getYoutubeMusicContent(locale: Locale = "en"): YoutubeMusicContent {
  return youtubeMusicContent[locale] ?? youtubeMusicContent.en
}

export function buildYoutubeMusicMetadata(locale: Locale = "en"): Metadata {
  const content = getYoutubeMusicContent(locale)
  const canonical = `${baseUrl}${localizeYoutubeMusicPath(locale)}`
  const alternateOgLocales = locales
    .filter((candidate) => candidate !== locale)
    .map((candidate) => getYoutubeMusicContent(candidate).meta.ogLocale)

  return {
    title: content.meta.title,
    description: content.meta.description,
    alternates: {
      canonical,
      languages: getYoutubeMusicLanguageAlternates(),
    },
    openGraph: {
      type: "website",
      url: canonical,
      title: content.meta.title,
      description: content.meta.socialDescription,
      siteName: "Playback Stats",
      locale: content.meta.ogLocale,
      alternateLocale: alternateOgLocales,
      images: [
        {
          url: "/og-youtube.jpg",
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
      images: ["/og-youtube.jpg"],
    },
    robots: {
      index: true,
      follow: true,
    },
  }
}

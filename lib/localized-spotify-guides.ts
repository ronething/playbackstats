import type { Metadata } from "next"

import { localeNames, type Locale } from "@/lib/i18n"

const baseUrl = "https://playbackstats.com"

export const localizedSpotifyGuideLocales = ["de", "fr", "es", "ja"] as const
export type LocalizedSpotifyGuideLocale = (typeof localizedSpotifyGuideLocales)[number]

export type LocalizedSpotifyGuideSlug =
  | "spotify-extended-streaming-history"
  | "how-to-see-old-spotify-wrapped"

const spotifyGuideOgLocales: Record<Locale, string> = {
  en: "en_US",
  de: "de_DE",
  fr: "fr_FR",
  es: "es_ES",
  ja: "ja_JP",
}

export function isLocalizedSpotifyGuideLocale(
  value: string | null | undefined,
): value is LocalizedSpotifyGuideLocale {
  return Boolean(value && (localizedSpotifyGuideLocales as readonly string[]).includes(value))
}

export function localizeSpotifyGuidePath(locale: Locale, slug: LocalizedSpotifyGuideSlug): string {
  return isLocalizedSpotifyGuideLocale(locale) ? `/${locale}/guides/${slug}` : `/guides/${slug}`
}

export function getSpotifyGuideLanguageAlternates(slug: LocalizedSpotifyGuideSlug): Record<string, string> {
  const enUrl = `${baseUrl}/guides/${slug}`
  return {
    en: enUrl,
    ...Object.fromEntries(
      localizedSpotifyGuideLocales.map((locale) => [locale, `${baseUrl}/${locale}/guides/${slug}`]),
    ),
    "x-default": enUrl,
  }
}

export function getSpotifyGuideAlternateLinks(
  slug: LocalizedSpotifyGuideSlug,
  currentLocale: Locale,
): Array<{ locale: Locale; href: string; label: string }> {
  const allLocales: Locale[] = ["en", ...localizedSpotifyGuideLocales]
  return allLocales
    .filter((candidate) => candidate !== currentLocale)
    .map((candidate) => ({
      locale: candidate,
      href: localizeSpotifyGuidePath(candidate, slug),
      label: localeNames[candidate],
    }))
}

export interface SpotifyExtendedGuideContent {
  meta: {
    title: string
    description: string
    ogDescription: string
    ogImageAlt: string
    twitterDescription: string
  }
  structuredData: {
    headline: string
    description: string
    spotifyBreadcrumbName: string
    pageBreadcrumbName: string
  }
  breadcrumbAriaLabel: string
  backLabel: string
  badge: string
  h1Prefix: string
  h1Highlight: string
  h1Suffix?: string
  intro: string
  quickAnswerLabel: string
  quickAnswerBeforeStrong: string
  quickAnswerStrong: string
  quickAnswerMiddle: string
  quickAnswerAfterZip: string
  formatNoticeLabel: string
  formatNoticeBeforeZip: string
  formatNoticeMiddle: string
  formatNoticeAfterJson: string
  openPrivacyLabel: string
  seeStepsLabel: string
  sampleLabel: string
  stepsSection: {
    eyebrow: string
    title: string
    items: Array<{ title: string; description: string }>
  }
  compareSection: {
    eyebrow: string
    title: string
    ariaLabel: string
    caption: string
    columns: [string, string, string, string]
    rows: Array<{
      dimension: string
      extended: string
      standard: string
      wrapped: string
    }>
  }
  privacyFieldsSection: {
    keptEyebrow: string
    keptTitle: string
    keptItems: string[]
    ignoredEyebrow: string
    ignoredTitle: string
    ignoredItems: string[]
  }
  faqSection: {
    eyebrow: string
    title: string
    items: Array<{ question: string; answer: string }>
  }
  nextSection: {
    title: string
    description: string
    primaryCta: string
    oldWrappedCta: string
    hoursGuideCta: string
    youtubeCta: string
  }
}

export interface SpotifyOldWrappedGuideContent {
  meta: {
    title: string
    description: string
    ogDescription: string
    ogImageAlt: string
    twitterDescription: string
  }
  structuredData: {
    headline: string
    description: string
    spotifyBreadcrumbName: string
    pageBreadcrumbName: string
  }
  breadcrumbAriaLabel: string
  backLabel: string
  badge: string
  h1Prefix: string
  h1Highlight: string
  h1Suffix?: string
  intro: string
  quickAnswerLabel: string
  quickAnswerBeforePlaylist: string
  quickAnswerPlaylist: string
  quickAnswerMiddle: string
  quickAnswerStrongMetrics: string
  quickAnswerBeforeExtended: string
  quickAnswerExtended: string
  quickAnswerAfterZip: string
  formatNoticeLabel: string
  formatNoticeBeforeZip: string
  formatNoticeAfterZip: string
  openPrivacyLabel: string
  seeStepsLabel: string
  sampleLabel: string
  officialSection: {
    eyebrow: string
    title: string
    description: string
    items: Array<{ title: string; description: string }>
  }
  compareSection: {
    eyebrow: string
    title: string
    ariaLabel: string
    caption: string
    columns: [string, string, string]
    rows: Array<{
      dimension: string
      spotify: string
      playback: string
    }>
  }
  stepsSection: {
    eyebrow: string
    title: string
    description: string
    items: Array<{ title: string; description: string }>
  }
  previewSection: {
    heading: string
    subheading: string
  }
  boundariesSection: {
    title: string
    description: string
    items: string[]
  }
  faqSection: {
    eyebrow: string
    title: string
    items: Array<{ question: string; answer: string }>
  }
  nextSection: {
    badge: string
    title: string
    description: string
    primaryCta: string
    extendedGuideCta: string
    hoursGuideCta: string
    youtubeCta: string
  }
}

export const spotifyExtendedGuides: Record<LocalizedSpotifyGuideLocale, SpotifyExtendedGuideContent> = {
  de: {
    meta: {
      title: "Spotify Erweiterter Streaming-Verlauf: Anfordern & lokal analysieren (2026) | Playback Stats",
      description:
        "Schritt-für-Schritt-Anleitung für deinen Erweiterten Streaming-Verlauf bei Spotify (my_spotify_data.zip). Hörstunden, vergangene Jahre und Hörgewohnheiten privat im Browser auswerten.",
      ogDescription:
        "Fordere deinen Erweiterten Streaming-Verlauf bei Spotify an, lade my_spotify_data.zip ohne Entpacken im Browser und sieh deine lebenslangen Hörstunden privat an.",
      ogImageAlt: "Anleitung: Spotify Erweiterter Streaming-Verlauf exportieren und analysieren",
      twitterDescription:
        "Spotify Erweiterten Streaming-Verlauf anfordern und my_spotify_data.zip direkt im Browser analysieren – ohne Login oder Upload.",
    },
    structuredData: {
      headline: "Spotify Erweiterter Streaming-Verlauf: Exportieren & lokal analysieren",
      description:
        "Anleitung zum Anfordern und lokalen Analysieren von Spotifys Erweitertem Streaming-Verlauf (Streaming_History_Audio_*.json).",
      spotifyBreadcrumbName: "Spotify-Analyser",
      pageBreadcrumbName: "Spotify Erweiterter Streaming-Verlauf",
    },
    breadcrumbAriaLabel: "Brotkrümel-Navigation",
    backLabel: "Spotify-Analyser",
    badge: "Spotify-Datenexport-Anleitung",
    h1Prefix: "Spotify",
    h1Highlight: "Erweiterten Streaming-Verlauf",
    h1Suffix: " exportieren & analysieren",
    intro:
      "Du möchtest lebenslange Spotify-Statistiken über Spotify Wrapped hinaus sehen? Der Erweiterte Streaming-Verlauf enthält jeden Musikstream seit Kontoerstellung – und Playback Stats wertet die Dateien privat direkt in deinem Browser aus, ganz ohne Spotify-Login.",
    quickAnswerLabel: "Kurzantwort",
    quickAnswerBeforeStrong: "Wähle auf Spotifys Datenschutzseite ",
    quickAnswerStrong: "Erweiterter Streaming-Verlauf",
    quickAnswerMiddle: " aus, bestätige die E-Mail und ziehe ",
    quickAnswerAfterZip:
      " direkt in den lokalen Analyser, um gesamte Hörstunden, frühere Jahre und Skip-/Shuffle-Gewohnheiten privat anzusehen.",
    formatNoticeLabel: "Kein Entpacken nötig:",
    formatNoticeBeforeZip: "Lege ",
    formatNoticeMiddle: " direkt ab oder wähle entpackte ",
    formatNoticeAfterJson: "-Dateien bzw. den Export-Ordner.",
    openPrivacyLabel: "Spotify-Datenschutz öffnen",
    seeStepsLabel: "4-Schritte-Anleitung ansehen",
    sampleLabel: "2026-Beispiel testen",
    stepsSection: {
      eyebrow: "Schritt für Schritt",
      title: "Erweiterten Streaming-Verlauf anfordern und importieren",
      items: [
        {
          title: "Spotify-Datenschutzseite öffnen",
          description:
            "Melde dich unter spotify.com/account/privacy an, scrolle zu „Deine Daten herunterladen“ und aktiviere „Erweiterter Streaming-Verlauf“. Lasse „Technische Protokollinformationen“ deaktiviert.",
        },
        {
          title: "Bestätigungs-E-Mail anklicken",
          description:
            "Spotify sendet sofort eine Bestätigungs-E-Mail – klicke auf Bestätigen, damit die Erstellung startet. Meist kommt das Archiv nach wenigen Tagen (Spotify nennt bis zu 30 Tage).",
        },
        {
          title: "my_spotify_data.zip herunterladen",
          description:
            "Sobald der Download-Link per E-Mail eintrifft, speichere my_spotify_data.zip auf deinem Gerät. Entpacken ist nicht nötig – Playback Stats liest die ZIP-Datei direkt im Browser.",
        },
        {
          title: "ZIP oben im lokalen Analyser laden",
          description:
            "Wähle my_spotify_data.zip, einzelne Streaming_History_Audio_*.json-Dateien oder den entpackten Ordner im Analyser oben auf dieser Seite. Alles bleibt in deinem Browser-Tab.",
        },
      ],
    },
    compareSection: {
      eyebrow: "Export-Vergleich",
      title: "Erweiterter Streaming-Verlauf vs. Kontodaten vs. Wrapped",
      ariaLabel: "Vergleich von Erweitertem Streaming-Verlauf, Kontodaten und Spotify Wrapped",
      caption:
        "Vergleich zwischen Spotify Erweitertem Streaming-Verlauf, Standard-Kontodaten und Spotify Wrapped",
      columns: ["Kriterium", "Erweiterter Streaming-Verlauf", "Standard-Kontodaten", "Spotify Wrapped"],
      rows: [
        {
          dimension: "Zeitraum",
          extended: "Gesamte Lebensdauer deines Spotify-Kontos",
          standard: "In der Regel nur das letzte ~1 Jahr",
          wrapped: "Kuratierter Jahresrückblick für das laufende Jahr",
        },
        {
          dimension: "Dateinamen",
          extended: "Streaming_History_Audio_YYYY-YYYY_N.json",
          standard: "StreamingHistory_music_N.json",
          wrapped: "In-App-Story-Karten (kein JSON-Export)",
        },
        {
          dimension: "Hörverhalten",
          extended: "Enthält skipped, shuffle, offline, platform und reason_end",
          standard: "Nur endTime, artistName, trackName und msPlayed",
          wrapped: "Nur grobe Zusammenfassungskarten",
        },
        {
          dimension: "Song-Verknüpfungen",
          extended: "Enthält spotify_track_uri für direkte Track-Embeds",
          standard: "Keine Track-URI (Fallback auf Spotify-Suche)",
          wrapped: "Offizielle Wrapped-Playlist in Spotify",
        },
      ],
    },
    privacyFieldsSection: {
      keptEyebrow: "Lokal ausgewertete Felder",
      keptTitle: "Was Playback Stats liest",
      keptItems: [
        "Zeitstempel (ts) und Abspieldauer (ms_played) für exakte Hörstunden, Serien und Jahresvergleiche",
        "Song-, Künstler- und Album-Metadaten sowie spotify_track_uri für optionale Spotify-Embeds",
        "Wiedergabe-Flags (skipped, shuffle, offline, platform, reason_end) für Hörgewohnheiten",
      ],
      ignoredEyebrow: "Datenschutz-Allowlist",
      ignoredTitle: "Was ignoriert wird",
      ignoredItems: [
        "IP-Adressen, User-Agents und Ländercodes werden beim lokalen Parsen sofort verworfen",
        "Podcast-Episoden und Hörbuchkapitel werden ausgeklammert, damit Musik-Rankings vergleichbar bleiben",
        "Technische Log-Dateien, Suchanfragen und Kontokennungen werden nie eingelesen",
      ],
    },
    faqSection: {
      eyebrow: "Gut zu wissen",
      title: "Häufige Fragen zum Erweiterten Streaming-Verlauf",
      items: [
        {
          question: "Wie lange dauert der Erweiterte Streaming-Verlauf bei Spotify?",
          answer:
            "Spotify nennt offiziell bis zu 30 Tage, viele Exporte treffen jedoch schon nach wenigen Tagen ein. Wichtig ist, dass du direkt den Bestätigungslink in Spotifys E-Mail anklickst.",
        },
        {
          question: "Soll ich „Kontodaten“ oder „Erweiterter Streaming-Verlauf“ auswählen?",
          answer:
            "Für lebenslange Hörstunden, Album-Rankings, Track-URIs und Skip-/Shuffle-Statistiken wähle „Erweiterter Streaming-Verlauf“. Wenn du vorab schneller das letzte Jahr sehen möchtest, kannst du zusätzlich „Kontodaten“ anfordern – Playback Stats führt beide zusammen und entfernt Duplikate.",
        },
        {
          question: "Worin liegt der Unterschied zu Spotify Wrapped 2026?",
          answer:
            "Spotify Wrapped zeigt nur einen saisonalen Ausschnitt in der App. Mit dem Erweiterten Streaming-Verlauf kannst du jederzeit jedes vergangene Jahr, All-Time-Hörstunden und qualifizierte 30-Sekunden-Plays prüfen.",
        },
        {
          question: "Muss ich my_spotify_data.zip vorher entpacken?",
          answer:
            "Nein. Playback Stats extrahiert Streaming_History_Audio_*.json direkt im Browser aus my_spotify_data.zip und überspringt technische Logs automatisch.",
        },
        {
          question: "Soll ich „Technische Protokollinformationen“ mit anfordern?",
          answer:
            "Nein. Technische Logs blähen das Archiv stark auf und werden für Musikstatistiken nicht benötigt.",
        },
        {
          question: "Werden meine Spotify-Dateien hochgeladen oder mein Konto verbunden?",
          answer:
            "Nein. Das Auslesen und Analysieren passiert ausschließlich im Arbeitsspeicher deines Browser-Tabs. Beim Neuladen oder Schließen werden die Daten verworfen.",
        },
      ],
    },
    nextSection: {
      title: "Deine gesamten Spotify-Statistiken lokal entdecken",
      description:
        "Ziehe my_spotify_data.zip, einen entpackten Ordner oder Streaming_History_Audio_*.json-Dateien in den Spotify-Analyser, um Jahre zu vergleichen, Heatmaps zu prüfen und deine Spotify-DNA-Karte zu erstellen.",
      primaryCta: "Spotify-Analyser öffnen",
      oldWrappedCta: "Altes Spotify Wrapped ansehen",
      hoursGuideCta: "Gesamte Spotify-Hörstunden (EN)",
      youtubeCta: "YouTube-Verlauf analysieren",
    },
  },
  fr: {
    meta: {
      title: "Historique de streaming étendu Spotify : demander et analyser localement (2026) | Playback Stats",
      description:
        "Guide étape par étape pour demander votre Historique de streaming étendu Spotify (my_spotify_data.zip) et analyser vos heures d’écoute et années passées localement dans votre navigateur.",
      ogDescription:
        "Demandez votre Historique de streaming étendu Spotify, déposez my_spotify_data.zip sans décompresser et explorez vos statistiques d’écoute privées dans votre navigateur.",
      ogImageAlt: "Guide Historique de streaming étendu Spotify",
      twitterDescription:
        "Demandez l’Historique de streaming étendu Spotify et analysez my_spotify_data.zip localement dans votre navigateur, sans connexion.",
    },
    structuredData: {
      headline: "Comment exporter et analyser l’Historique de streaming étendu Spotify",
      description:
        "Guide pour demander l’Historique de streaming étendu Spotify (Streaming_History_Audio_*.json) et l’analyser en privé dans votre navigateur.",
      spotifyBreadcrumbName: "Analyseur Spotify",
      pageBreadcrumbName: "Historique de streaming étendu Spotify",
    },
    breadcrumbAriaLabel: "Fil d’Ariane",
    backLabel: "Analyseur Spotify",
    badge: "Guide d’export Spotify",
    h1Prefix: "Exporter et analyser votre",
    h1Highlight: "Historique de streaming étendu Spotify",
    intro:
      "Vous voulez voir vos statistiques Spotify depuis la création de votre compte, au-delà de Spotify Wrapped ? L’Historique de streaming étendu contient chaque écoute audio – et Playback Stats analyse ces fichiers JSON localement dans votre navigateur sans vous connecter à Spotify.",
    quickAnswerLabel: "Réponse rapide",
    quickAnswerBeforeStrong: "Cochez ",
    quickAnswerStrong: "Historique de streaming étendu",
    quickAnswerMiddle: " sur la page Confidentialité de Spotify, confirmez l’e-mail puis déposez ",
    quickAnswerAfterZip:
      " dans l’analyseur local pour voir vos heures totales, années passées et habitudes d’écoute sans connexion.",
    formatNoticeLabel: "Sans décompression :",
    formatNoticeBeforeZip: "Déposez directement ",
    formatNoticeMiddle: " ou sélectionnez vos fichiers ",
    formatNoticeAfterJson: " / dossier décompressé.",
    openPrivacyLabel: "Ouvrir la confidentialité Spotify",
    seeStepsLabel: "Voir le guide en 4 étapes",
    sampleLabel: "Tester l’exemple 2026",
    stepsSection: {
      eyebrow: "Étape par étape",
      title: "Demander et importer votre Historique de streaming étendu",
      items: [
        {
          title: "Ouvrir la page Confidentialité Spotify",
          description:
            "Connectez-vous sur spotify.com/account/privacy, descendez jusqu’à « Télécharger vos données » et cochez « Historique de streaming étendu ». Laissez « Informations techniques » décoché.",
        },
        {
          title: "Confirmer l’e-mail de demande",
          description:
            "Spotify envoie immédiatement un e-mail de confirmation : cliquez sur Confirmer pour lancer la préparation. L’archive arrive souvent en quelques jours (Spotify indique jusqu’à 30 jours).",
        },
        {
          title: "Télécharger my_spotify_data.zip",
          description:
            "Lorsque Spotify vous envoie le lien par e-mail, enregistrez my_spotify_data.zip. Inutile de décompresser l’archive : Playback Stats lit directement le ZIP dans votre navigateur.",
        },
        {
          title: "Importer le ZIP dans l’analyseur local",
          description:
            "Sélectionnez my_spotify_data.zip, vos fichiers Streaming_History_Audio_*.json ou le dossier décompressé dans l’analyseur en haut de cette page. Tout reste dans votre onglet.",
        },
      ],
    },
    compareSection: {
      eyebrow: "Comparatif des exports",
      title: "Historique étendu vs Données du compte vs Wrapped",
      ariaLabel: "Comparaison entre Historique de streaming étendu, Données du compte et Spotify Wrapped",
      caption:
        "Comparaison entre Historique de streaming étendu Spotify, Données du compte standard et Spotify Wrapped",
      columns: ["Critère", "Historique étendu", "Données du compte", "Spotify Wrapped"],
      rows: [
        {
          dimension: "Période couverte",
          extended: "Toute l’historique de votre compte Spotify",
          standard: "Généralement la dernière année (~1 an)",
          wrapped: "Sélection annuelle pour l’année en cours",
        },
        {
          dimension: "Noms de fichiers",
          extended: "Streaming_History_Audio_YYYY-YYYY_N.json",
          standard: "StreamingHistory_music_N.json",
          wrapped: "Cartes interactives dans l’app (sans JSON)",
        },
        {
          dimension: "Habitudes d’écoute",
          extended: "Inclut skipped, shuffle, offline, platform et reason_end",
          standard: "Uniquement endTime, artistName, trackName et msPlayed",
          wrapped: "Cartes récapitulatives globales uniquement",
        },
        {
          dimension: "Liens de lecture",
          extended: "Inclut spotify_track_uri pour les lecteurs intégrés exacts",
          standard: "Pas d’URI de titre (lien de recherche en secours)",
          wrapped: "Playlist Wrapped officielle dans Spotify",
        },
      ],
    },
    privacyFieldsSection: {
      keptEyebrow: "Champs analysés localement",
      keptTitle: "Ce que lit Playback Stats",
      keptItems: [
        "Horodatages (ts) et durée d’écoute (ms_played) pour les heures exactes, séries et comparaisons par année",
        "Métadonnées titre, artiste et album ainsi que spotify_track_uri pour les aperçus Spotify optionnels",
        "Indicateurs de lecture (skipped, shuffle, offline, platform, reason_end) pour résumer vos habitudes",
      ],
      ignoredEyebrow: "Liste d’exclusion privée",
      ignoredTitle: "Ce qui est ignoré",
      ignoredItems: [
        "Les adresses IP, User-Agent et codes pays sont ignorés immédiatement lors de la lecture locale",
        "Les épisodes de podcast et livres audio sont exclus pour garder un classement musical homogène",
        "Les journaux techniques, recherches et identifiants de compte ne sont jamais importés",
      ],
    },
    faqSection: {
      eyebrow: "Bon à savoir",
      title: "FAQ sur l’Historique de streaming étendu",
      items: [
        {
          question: "Combien de temps faut-il pour recevoir l’Historique de streaming étendu ?",
          answer:
            "Spotify annonce jusqu’à 30 jours, mais beaucoup d’archives arrivent en quelques jours. Pensez bien à cliquer sur le lien de confirmation reçu par e-mail juste après la demande.",
        },
        {
          question: "Dois-je choisir « Données du compte » ou « Historique de streaming étendu » ?",
          answer:
            "Choisissez l’Historique de streaming étendu pour les heures totales, les albums, les URI de titres et les statistiques de skip/shuffle. Si vous demandez aussi les Données du compte pour aller plus vite sur 1 an, Playback Stats fusionne les deux sans doublons.",
        },
        {
          question: "Quelle différence avec Spotify Wrapped 2026 ?",
          answer:
            "Spotify Wrapped résume une période limitée dans l’application mobile. L’Historique étendu vous permet d’inspecter chaque année complète, votre total à vie et les lectures qualifiées de 30 s+ à tout moment.",
        },
        {
          question: "Faut-il décompresser my_spotify_data.zip avant l’import ?",
          answer:
            "Non. Playback Stats extrait automatiquement Streaming_History_Audio_*.json depuis my_spotify_data.zip directement dans votre navigateur.",
        },
        {
          question: "Faut-il cocher « Informations techniques » ?",
          answer:
            "Non. Les journaux techniques ajoutent des fichiers très volumineux inutiles pour vos statistiques d’écoute.",
        },
        {
          question: "Playback Stats envoie-t-il mes fichiers Spotify sur un serveur ?",
          answer:
            "Non. Toute l’analyse s’exécute dans la mémoire de votre onglet de navigateur, sans connexion Spotify ni téléversement.",
        },
      ],
    },
    nextSection: {
      title: "Explorez toutes vos statistiques Spotify en privé",
      description:
        "Déposez my_spotify_data.zip, votre dossier décompressé ou vos fichiers Streaming_History_Audio_*.json dans l’analyseur pour comparer vos années et générer votre carte ADN Spotify.",
      primaryCta: "Ouvrir l’analyseur Spotify",
      oldWrappedCta: "Voir les anciens Spotify Wrapped",
      hoursGuideCta: "Heures totales d’écoute (EN)",
      youtubeCta: "Analyseur d’historique YouTube",
    },
  },
  es: {
    meta: {
      title: "Historial de reproducción ampliado de Spotify: cómo pedirlo y analizarlo (2026) | Playback Stats",
      description:
        "Guía paso a paso para solicitar tu Historial de reproducción ampliado de Spotify (my_spotify_data.zip) y ver tus horas totales, años anteriores y hábitos localmente en el navegador.",
      ogDescription:
        "Solicita tu Historial de reproducción ampliado de Spotify, arrastra my_spotify_data.zip sin descomprimir y explora tus estadísticas históricas en privado.",
      ogImageAlt: "Guía del Historial de reproducción ampliado de Spotify",
      twitterDescription:
        "Pide tu Historial de reproducción ampliado de Spotify y analiza my_spotify_data.zip en tu navegador sin iniciar sesión.",
    },
    structuredData: {
      headline: "Cómo exportar y analizar el Historial de reproducción ampliado de Spotify",
      description:
        "Solicita el Historial de reproducción ampliado de Spotify (Streaming_History_Audio_*.json) y analízalo de forma privada en tu navegador.",
      spotifyBreadcrumbName: "Analizador de Spotify",
      pageBreadcrumbName: "Historial de reproducción ampliado de Spotify",
    },
    breadcrumbAriaLabel: "Ruta de navegación",
    backLabel: "Analizador de Spotify",
    badge: "Guía de exportación de Spotify",
    h1Prefix: "Cómo exportar y analizar tu",
    h1Highlight: "Historial de reproducción ampliado de Spotify",
    intro:
      "¿Quieres ver tus estadísticas históricas de Spotify más allá de Spotify Wrapped? El Historial de reproducción ampliado guarda cada reproducción desde que creaste tu cuenta, y Playback Stats lo analiza localmente en tu navegador sin conectar tu cuenta.",
    quickAnswerLabel: "Respuesta rápida",
    quickAnswerBeforeStrong: "Marca ",
    quickAnswerStrong: "Historial de reproducción ampliado",
    quickAnswerMiddle: " en la página de Privacidad de Spotify, confirma el correo y suelta ",
    quickAnswerAfterZip:
      " en el analizador local para ver tus horas totales, años pasados y hábitos de escucha sin iniciar sesión.",
    formatNoticeLabel: "Sin descomprimir:",
    formatNoticeBeforeZip: "Suelta ",
    formatNoticeMiddle: " directamente, o elige archivos ",
    formatNoticeAfterJson: " o la carpeta descomprimida.",
    openPrivacyLabel: "Abrir Privacidad de Spotify",
    seeStepsLabel: "Ver guía en 4 pasos",
    sampleLabel: "Probar ejemplo 2026",
    stepsSection: {
      eyebrow: "Paso a paso",
      title: "Solicita e importa tu Historial de reproducción ampliado",
      items: [
        {
          title: "Abre la página de Privacidad de Spotify",
          description:
            "Inicia sesión en spotify.com/account/privacy, baja hasta «Descarga tus datos» y marca «Historial de reproducción ampliado». Deja sin marcar «Información técnica de registro».",
        },
        {
          title: "Confirma el correo de solicitud",
          description:
            "Spotify te envía un correo de confirmación al instante: haz clic en Confirmar para iniciar la preparación. Suele llegar en pocos días (Spotify indica hasta 30 días).",
        },
        {
          title: "Descarga my_spotify_data.zip",
          description:
            "Cuando Spotify te envíe el enlace por correo, guarda my_spotify_data.zip. No necesitas descomprimirlo: Playback Stats lee el ZIP directamente en tu navegador.",
        },
        {
          title: "Suelta el ZIP en el analizador local",
          description:
            "Selecciona my_spotify_data.zip, archivos Streaming_History_Audio_*.json o la carpeta descomprimida en el analizador de arriba. Todo se procesa localmente en tu pestaña.",
        },
      ],
    },
    compareSection: {
      eyebrow: "Comparación de exportaciones",
      title: "Historial ampliado vs. Datos de la cuenta vs. Wrapped",
      ariaLabel: "Comparación entre Historial de reproducción ampliado, Datos de la cuenta y Spotify Wrapped",
      caption:
        "Comparación entre el Historial de reproducción ampliado de Spotify, Datos de la cuenta y Spotify Wrapped",
      columns: ["Aspecto", "Historial ampliado", "Datos de la cuenta", "Spotify Wrapped"],
      rows: [
        {
          dimension: "Rango histórico",
          extended: "Todo el historial desde que creaste tu cuenta",
          standard: "Normalmente solo el último ~1 año",
          wrapped: "Resumen curado del año en curso",
        },
        {
          dimension: "Nombres de archivo",
          extended: "Streaming_History_Audio_YYYY-YYYY_N.json",
          standard: "StreamingHistory_music_N.json",
          wrapped: "Tarjetas interactivas en la app (sin JSON)",
        },
        {
          dimension: "Métricas de uso",
          extended: "Incluye skipped, shuffle, offline, platform y reason_end",
          standard: "Solo endTime, artistName, trackName y msPlayed",
          wrapped: "Solo tarjetas de resumen general",
        },
        {
          dimension: "Enlaces de canciones",
          extended: "Incluye spotify_track_uri para reproductores embebidos exactos",
          standard: "Sin URI de canción (usa enlace de búsqueda)",
          wrapped: "Playlist oficial de Wrapped en Spotify",
        },
      ],
    },
    privacyFieldsSection: {
      keptEyebrow: "Campos analizados localmente",
      keptTitle: "Qué lee Playback Stats",
      keptItems: [
        "Fechas (ts) y duración reproducida (ms_played) para horas exactas, rachas y comparativas anuales",
        "Metadatos de canción, artista y álbum más spotify_track_uri para reproductores opcionales de Spotify",
        "Señales de reproducción (skipped, shuffle, offline, platform, reason_end) para resumir hábitos",
      ],
      ignoredEyebrow: "Filtro de privacidad",
      ignoredTitle: "Qué se ignora",
      ignoredItems: [
        "Direcciones IP, agentes de usuario y códigos de país se descartan durante el análisis local",
        "Episodios de pódcast y audiolibros se excluyen para mantener comparables los rankings musicales",
        "Registros técnicos, búsquedas e identificadores de cuenta nunca se importan",
      ],
    },
    faqSection: {
      eyebrow: "Conviene saber",
      title: "Preguntas frecuentes sobre el Historial ampliado",
      items: [
        {
          question: "¿Cuánto tarda en llegar el Historial de reproducción ampliado de Spotify?",
          answer:
            "Spotify indica que puede tardar hasta 30 días, aunque muchas solicitudes llegan en pocos días. Asegúrate de confirmar el enlace del correo que Spotify envía justo tras pedirlo.",
        },
        {
          question: "¿Debo marcar «Datos de la cuenta» o «Historial de reproducción ampliado»?",
          answer:
            "Elige «Historial de reproducción ampliado» para ver tus horas de por vida, álbumes, URI de canciones y métricas de saltos/aleatorio. Si también pides Datos de la cuenta para revisar el último año antes, Playback Stats combina ambos y elimina duplicados.",
        },
        {
          question: "¿En qué se diferencia de Spotify Wrapped 2026?",
          answer:
            "Spotify Wrapped resume una ventana anual en la app móvil. El Historial ampliado te permite inspeccionar cualquier año completo, tus horas históricas y reproducciones calificadas de 30 s+ cuando quieras.",
        },
        {
          question: "¿Tengo que descomprimir my_spotify_data.zip antes?",
          answer:
            "No. Playback Stats extrae Streaming_History_Audio_*.json directamente desde my_spotify_data.zip en tu navegador y omite registros técnicos automáticamente.",
        },
        {
          question: "¿Debo marcar «Información técnica de registro»?",
          answer:
            "No. Esos registros técnicos añaden archivos pesados que no se usan para calcular estadísticas musicales.",
        },
        {
          question: "¿Playback Stats sube mis archivos o conecta con mi cuenta de Spotify?",
          answer:
            "No. Todo el análisis ocurre exclusivamente en la memoria de tu pestaña y se borra al recargar o cerrar.",
        },
      ],
    },
    nextSection: {
      title: "Explora tus estadísticas históricas de Spotify en local",
      description:
        "Arrastra my_spotify_data.zip, la carpeta descomprimida o tus archivos Streaming_History_Audio_*.json al analizador para comparar años y crear tu tarjeta ADN de Spotify.",
      primaryCta: "Abrir analizador de Spotify",
      oldWrappedCta: "Ver Spotify Wrapped anteriores",
      hoursGuideCta: "Guía de horas totales (EN)",
      youtubeCta: "Analizador de historial de YouTube",
    },
  },
  ja: {
    meta: {
      title: "Spotify 拡張ストリーミング履歴の申請・ダウンロード・分析手順（2026）| Playback Stats",
      description:
        "Spotify の「拡張ストリーミング履歴」（my_spotify_data.zip）を申請し、ログイン不要・ブラウザ完結で生涯再生時間や過去年の統計を分析する手順を分かりやすく解説。",
      ogDescription:
        "Spotify 拡張ストリーミング履歴を申請し、my_spotify_data.zip を解凍せずにブラウザへドロップして生涯再生時間や再生傾向を安全に分析。",
      ogImageAlt: "Spotify 拡張ストリーミング履歴の申請・分析ガイド",
      twitterDescription:
        "Spotify 拡張ストリーミング履歴の取り寄せ方と、my_spotify_data.zip のローカル分析手順（ログイン不要）。",
    },
    structuredData: {
      headline: "Spotify 拡張ストリーミング履歴を申請・ローカル分析する方法",
      description:
        "Spotify の拡張ストリーミング履歴（Streaming_History_Audio_*.json）を取得し、ブラウザ内だけで安全に分析する手順。",
      spotifyBreadcrumbName: "Spotify 分析ツール",
      pageBreadcrumbName: "Spotify 拡張ストリーミング履歴ガイド",
    },
    breadcrumbAriaLabel: "パンくずリスト",
    backLabel: "Spotify 分析ツールへ戻る",
    badge: "Spotify データエクスポート手順",
    h1Prefix: "Spotify ",
    h1Highlight: "拡張ストリーミング履歴",
    h1Suffix: "の申請・分析ガイド",
    intro:
      "Spotify まとめ（Wrapped）だけでは見られない全期間の総再生時間や過去の年別ランキングを確認したい方へ。Spotify 公式の「拡張ストリーミング履歴」を使えば、アカウント作成からの全再生ログをログイン不要・ブラウザ完結で安全に分析できます。",
    quickAnswerLabel: "最短ステップ",
    quickAnswerBeforeStrong: "Spotify のアカウントプライバシー画面で",
    quickAnswerStrong: "「拡張ストリーミング履歴」",
    quickAnswerMiddle: "を申請し、確認メールを承認して届いた ",
    quickAnswerAfterZip:
      " をそのままローカル分析フォームへ読み込むだけで、生涯再生時間・過去年の推移・スキップ率まで確認できます。",
    formatNoticeLabel: "解凍不要:",
    formatNoticeBeforeZip: "",
    formatNoticeMiddle: " をそのまま選択できます。解凍済みの ",
    formatNoticeAfterJson: " ファイルやフォルダも読み込み可能です。",
    openPrivacyLabel: "Spotify プライバシーページを開く",
    seeStepsLabel: "4 ステップ手順を見る",
    sampleLabel: "2026年サンプルを試す",
    stepsSection: {
      eyebrow: "ステップガイド",
      title: "拡張ストリーミング履歴を申請して読み込む手順",
      items: [
        {
          title: "Spotify プライバシーページを開く",
          description:
            "spotify.com/account/privacy にログインし、「データのダウンロード」から「拡張ストリーミング履歴」にチェックを入れます。「技術ログ情報」は不要なので外したままにします。",
        },
        {
          title: "確認メールのリンクをクリック",
          description:
            "申請直後に Spotify から確認メールが届きます。メール内の確認ボタンを押すと準備が開始されます（通常は数日〜公式案内上は最大30日）。",
        },
        {
          title: "my_spotify_data.zip を保存",
          description:
            "準備完了メールが届いたら my_spotify_data.zip を保存します。解凍は不要で、Playback Stats がブラウザ内で直接 ZIP を展開します。",
        },
        {
          title: "ページ上部のフォームからローカル分析",
          description:
            "my_spotify_data.zip、または解凍した Streaming_History_Audio_*.json やフォルダを選択してください。解析はすべてブラウザタブ内だけで完結します。",
        },
      ],
    },
    compareSection: {
      eyebrow: "エクスポート比較",
      title: "拡張ストリーミング履歴 vs アカウントデータ vs Spotify まとめ",
      ariaLabel: "Spotify 拡張ストリーミング履歴・アカウントデータ・Spotify まとめの比較",
      caption: "Spotify 拡張ストリーミング履歴、アカウントデータ、Spotify まとめの違い",
      columns: ["項目", "拡張ストリーミング履歴", "アカウントデータ", "Spotify まとめ"],
      rows: [
        {
          dimension: "対象期間",
          extended: "アカウント開始からの全期間",
          standard: "通常は直近約 1 年間のみ",
          wrapped: "その年のハイライト集計期間",
        },
        {
          dimension: "ファイル名",
          extended: "Streaming_History_Audio_YYYY-YYYY_N.json",
          standard: "StreamingHistory_music_N.json",
          wrapped: "アプリ内ストーリーのみ（JSONなし）",
        },
        {
          dimension: "再生行動データ",
          extended: "skipped・shuffle・offline・platform・reason_end を収録",
          standard: "endTime・artistName・trackName・msPlayed のみ",
          wrapped: "概要カードのみ",
        },
        {
          dimension: "曲の再生リンク",
          extended: "spotify_track_uri により正確な公式プレイヤー連携が可能",
          standard: "Track URI なし（Spotify 検索リンクで代替）",
          wrapped: "Spotify 内の公式プレイリスト",
        },
      ],
    },
    privacyFieldsSection: {
      keptEyebrow: "ローカルで解析する項目",
      keptTitle: "Playback Stats が読み取る情報",
      keptItems: [
        "再生日時（ts）と再生ミリ秒（ms_played）による正確な総再生時間・連続日数・年別比較",
        "曲名・アーティスト名・アルバム名および任意再生用の spotify_track_uri",
        "再生フラグ（skipped・shuffle・offline・platform・reason_end）による聴き方の傾向",
      ],
      ignoredEyebrow: "プライバシー保護",
      ignoredTitle: "読み取らない・破棄する情報",
      ignoredItems: [
        "IP アドレス、ユーザーエージェント、国コードはローカル読み込み時に即時破棄されます",
        "ポッドキャストやオーディオブックは除外し、音楽ランキングの精度を保ちます",
        "技術ログファイル、検索履歴、アカウント識別情報は一切読み込みません",
      ],
    },
    faqSection: {
      eyebrow: "よくある質問",
      title: "Spotify 拡張ストリーミング履歴 FAQ",
      items: [
        {
          question: "拡張ストリーミング履歴はどれくらいで届きますか？",
          answer:
            "Spotify の公式案内では最大 30 日とされていますが、実際には数日で届くケースが多くあります。申請直後の確認メール内リンクを忘れずにクリックしてください。",
        },
        {
          question: "「アカウントデータ」と「拡張ストリーミング履歴」はどちらを選ぶべきですか？",
          answer:
            "全期間の総再生時間、アルバム別ランキング、スキップ率やデバイス内訳を見るには「拡張ストリーミング履歴」を選んでください。直近 1 年を先に試したい場合はアカウントデータも併用でき、重複は自動で除外されます。",
        },
        {
          question: "Spotify まとめ（Wrapped）2026 との違いは何ですか？",
          answer:
            "Spotify まとめは年末シーズン限定の集計ですが、拡張ストリーミング履歴を使えばいつでも 1 月〜12 月の全期間や過去の年別データ、30 秒以上再生した実質再生回数を確認できます。",
        },
        {
          question: "my_spotify_data.zip は事前に解凍が必要ですか？",
          answer:
            "不要です。ZIP のまま選択すると、ブラウザ内で音楽履歴 JSON のみを自動抽出し、不要な技術ログはスキップします。",
        },
        {
          question: "「技術ログ情報」にもチェックを入れるべきですか？",
          answer:
            "不要です。ファイルサイズが非常に大きくなるだけで分析には使用しません。",
        },
        {
          question: "データがサーバーへ送信されたり、Spotify 連携が必要になりますか？",
          answer:
            "いいえ。ログイン連携もサーバー送信も一切行わず、すべて現在のブラウザタブ内のメモリ上で処理され、タブを閉じると消去されます。",
        },
      ],
    },
    nextSection: {
      title: "Spotify の生涯再生データをブラウザで安全に分析",
      description:
        "my_spotify_data.zip や解凍済みフォルダを読み込むだけで、年別比較・曜日時間帯ヒートマップ・Spotify DNA カードをローカル生成できます。",
      primaryCta: "Spotify 分析ツールを開く",
      oldWrappedCta: "過去の Spotify まとめを見る方法",
      hoursGuideCta: "総再生時間の確認ガイド（英語）",
      youtubeCta: "YouTube 視聴履歴を分析する",
    },
  },
}

export const spotifyOldWrappedGuides: Record<LocalizedSpotifyGuideLocale, SpotifyOldWrappedGuideContent> = {
  de: {
    meta: {
      title: "Altes Spotify Wrapped ansehen (2025, 2024, 2023 & All-Time) | Playback Stats",
      description:
        "Finde alte Spotify-Wrapped-Playlists („Deine Top-Songs 2025, 2024, 2023“) in der App – und erstelle fehlende Wrapped-Statistiken, Hörstunden und Top-Künstler lokal aus dem Erweiterten Streaming-Verlauf.",
      ogDescription:
        "Finde vergangene Spotify-Wrapped-Playlists in der App und rekonstruiere Hörstunden, Top-Künstler und Share-Karten für 2025, 2024, 2023 oder All-Time privat im Browser.",
      ogImageAlt: "Anleitung: Altes Spotify Wrapped ansehen",
      twitterDescription:
        "Alte Spotify-Wrapped-Playlists finden und fehlende Jahresstatistiken privat aus deinem Spotify-Export wiederherstellen.",
    },
    structuredData: {
      headline: "Altes Spotify Wrapped ansehen (2025, 2024, 2023 & All-Time)",
      description:
        "So findest du alte Spotify-Wrapped-Playlists in Spotify und rekonstruierst vergangene Jahresstatistiken lokal aus dem Erweiterten Streaming-Verlauf.",
      spotifyBreadcrumbName: "Spotify-Analyser",
      pageBreadcrumbName: "Altes Spotify Wrapped ansehen",
    },
    breadcrumbAriaLabel: "Brotkrümel-Navigation",
    backLabel: "Spotify-Analyser",
    badge: "Vergangenes Spotify Wrapped & All-Time-Archiv",
    h1Prefix: "So siehst du",
    h1Highlight: "altes Spotify Wrapped",
    h1Suffix: " aus früheren Jahren",
    intro:
      "Sobald ein neues Jahr beginnt, blendet Spotify die interaktiven Wrapped-Stories von 2025, 2024 und 2023 aus. Deine alten „Deine Top-Songs“-Playlists findest du trotzdem noch in der App – und mit deinem Erweiterten Streaming-Verlauf kannst du komplette Jahresstatistiken lokal wiederherstellen.",
    quickAnswerLabel: "Kurzantwort",
    quickAnswerBeforePlaylist: "Für reine Playlists suche in Spotify nach ",
    quickAnswerPlaylist: "Deine Top-Songs 2025",
    quickAnswerMiddle: " (oder dem gewünschten Jahr). Für ",
    quickAnswerStrongMetrics: "fehlende Hörstunden, Top-Künstler, Serien und DNA-Karten",
    quickAnswerBeforeExtended: " aus früheren Jahren fordere ",
    quickAnswerExtended: "Erweiterter Streaming-Verlauf",
    quickAnswerAfterZip: " an und importiere my_spotify_data.zip lokal.",
    formatNoticeLabel: "Mehrjahres-Umschalter:",
    formatNoticeBeforeZip: "Lade ",
    formatNoticeAfterZip:
      " ohne Entpacken und wechsle direkt zwischen 2025, 2024, 2023, 2026 oder All-Time.",
    openPrivacyLabel: "Spotify-Datenschutz öffnen",
    seeStepsLabel: "3-Schritte-Anleitung ansehen",
    sampleLabel: "Mehrjahres-Beispiel testen",
    officialSection: {
      eyebrow: "Methode 1 · Direkt in Spotify",
      title: "Alte Wrapped-Playlists sofort in Spotify finden",
      description:
        "Wenn du nur Songs aus einem früheren Wrapped erneut hören willst, brauchst du keinen Export – Spotify archiviert deine persönlichen Top-100-Playlists.",
      items: [
        {
          title: "Nach „Deine Top-Songs YYYY“ suchen",
          description:
            "Öffne Spotify und suche nach „Deine Top-Songs 2025“, „Deine Top-Songs 2024“ oder „Deine Top-Songs 2023“. Spotify zeigt deine persönlichen Top-100-Playlists auch nach Ablauf der Story an.",
        },
        {
          title: "Bibliothek & „Für dich erstellt“ prüfen",
          description:
            "Hast du frühere Wrapped-Playlists gespeichert, filtere deine Bibliothek nach Playlists und suche nach dem jeweiligen Jahr.",
        },
        {
          title: "Was Spotify dauerhaft ausblendet",
          description:
            "Nach der Wrapped-Saison entfernt Spotify die interaktiven Story-Karten – alte Minutenangaben, Top-Künstler-Anteile und Jahresvergleiche sind in der App nicht mehr sichtbar.",
        },
      ],
    },
    compareSection: {
      eyebrow: "Was sich wiederherstellen lässt",
      title: "Offizielles Spotify-Archiv vs. lokale Jahresrekonstruktion",
      ariaLabel: "Vergleich zwischen offiziellem Spotify-Archiv und Playback Stats",
      caption: "Vergleich zwischen Spotifys Wrapped-Archiv und Playback Stats mit Erweitertem Streaming-Verlauf",
      columns: ["Funktion", "Spotify-App-Archiv", "Playback Stats (Erweiterter Verlauf)"],
      rows: [
        {
          dimension: "Alte Top-Songs-Playlists",
          spotify: "Über die Suche nach „Deine Top-Songs YYYY“ verfügbar",
          playback: "Rankt deine Top 100 Songs nach qualifizierten 30s+-Plays für jedes Jahr",
        },
        {
          dimension: "Hörstunden früherer Jahre",
          spotify: "Nach Ende der Wrapped-Kampagne ausgeblendet",
          playback: "Exakte Stunden & Minuten aus ms_played für jedes Jahr seit Kontoerstellung",
        },
        {
          dimension: "Top-Künstler & Jahresvergleich",
          spotify: "Für 2025, 2024, 2023 oder früher nicht mehr abrufbar",
          playback: "Ein-Klick-Jahreswechsel (2026, 2025, 2024, … oder All-Time) mit Aufsteigern",
        },
        {
          dimension: "November–Dezember-Lücke",
          spotify: "Wrapped stoppt die Zählung meist Mitte November",
          playback: "Enthält den vollen Zeitraum vom 1. Jan bis 31. Dez für jedes abgeschlossene Jahr",
        },
        {
          dimension: "Teilbare Rückblick-Karten",
          spotify: "Nach Ablauf der Story-Slideshow nicht mehr verfügbar",
          playback: "Erstellt lokale DNA-, Ticket-, Receipt-Karten und interaktive Story-Recaps",
        },
      ],
    },
    stepsSection: {
      eyebrow: "Methode 2 · Vollständige Jahresstatistiken",
      title: "2025, 2024, 2023 oder All-Time Wrapped in 3 Schritten nachbauen",
      description:
        "Mit deiner ZIP aus dem Erweiterten Streaming-Verlauf kannst du dein Konto Jahr für Jahr filtern, Künstler-Trends vergleichen und Karten für jede Ära exportieren.",
      items: [
        {
          title: "Erweiterten Streaming-Verlauf anfordern",
          description:
            "Öffne den Spotify-Datenschutz, aktiviere „Erweiterter Streaming-Verlauf“ (nicht nur 1-Jahres-Kontodaten), lasse technische Logs deaktiviert und bestätige die E-Mail.",
        },
        {
          title: "my_spotify_data.zip speichern",
          description:
            "Lade my_spotify_data.zip herunter, sobald der Link eintrifft (meist in wenigen Tagen, laut Spotify bis zu 30 Tage). Entpacken ist nicht nötig.",
        },
        {
          title: "Lokal importieren und Jahr wählen",
          description:
            "Ziehe die ZIP oben in den Analyser und wähle anschließend 2025, 2024, 2023, 2026 oder All-Time im Zeitraum-Umschalter.",
        },
      ],
    },
    previewSection: {
      heading: "Mehrjahres- und 2026-Statistiken vorab als Beispiel ansehen",
      subheading:
        "Wechsle in diesem Beispiel-Datensatz zwischen All-Time und 2026 – mit deinem eigenen Export springst du zu jedem Jahr deiner Spotify-Historie.",
    },
    boundariesSection: {
      title: "Zwei Hinweise vor dem Start",
      description:
        "Playback Stats liest ausschließlich deinen offiziellen Spotify-Export – es verbindet sich nie mit deinem Konto und erfindet keine Daten.",
      items: [
        "Wähle unbedingt „Erweiterter Streaming-Verlauf“ (nicht nur „Kontodaten“), damit auch Jahre vor dem letzten Jahr enthalten sind.",
        "Spotify erstellt das Archiv asynchron – oft innerhalb weniger Tage, offiziell bis zu 30 Tage.",
        "Podcasts und Hörbücher werden ausgeschlossen, damit Musik-Rankings und Hörstunden sauber bleiben.",
      ],
    },
    faqSection: {
      eyebrow: "Gut zu wissen",
      title: "FAQ zu altem Spotify Wrapped",
      items: [
        {
          question: "Kann man alte Spotify-Wrapped-Stories aus 2025 oder 2024 noch einmal abspielen?",
          answer:
            "Nein. Spotify schaltet die interaktive Story nach Saisonende ab. Deine alten „Deine Top-Songs YYYY“-Playlists bleiben aber durchsuchbar, und alle Jahresstatistiken lassen sich über den Erweiterten Streaming-Verlauf lokal wiederherstellen.",
        },
        {
          question: "Wie finde ich meine Spotify-Wrapped-Playlist von 2025, 2024 oder 2023?",
          answer:
            "Suche in Spotify nach „Deine Top-Songs 2025“ (oder dem gewünschten Jahr) und speichere die Playlist in deiner Bibliothek.",
        },
        {
          question: "Warum reichen Standard-Kontodaten nicht für ältere Wrapped-Jahre?",
          answer:
            "Standard-Kontodaten decken in der Regel nur das letzte Jahr ab. Nur der Erweiterte Streaming-Verlauf enthält frühere Jahre wie 2024, 2023 oder 2022.",
        },
        {
          question: "Zählen Ende November und Dezember bei Playback Stats mit?",
          answer:
            "Ja. Da der Erweiterte Streaming-Verlauf jeden Tag protokolliert, umfasst jedes Jahr bei Playback Stats den kompletten Zeitraum vom 1. Januar bis 31. Dezember.",
        },
      ],
    },
    nextSection: {
      badge: "100 % lokal im Browser",
      title: "Jedes Jahr deiner Spotify-Historie privat erkunden",
      description:
        "Du hast deinen Export schon? Öffne den Spotify-Analyser, vergleiche 2026 mit früheren Jahren oder lies unsere vollständige Export-Anleitung.",
      primaryCta: "Spotify-Analyser öffnen",
      extendedGuideCta: "Erweiterter Streaming-Verlauf Guide",
      hoursGuideCta: "Gesamte Spotify-Hörstunden (EN)",
      youtubeCta: "YouTube-Verlauf analysieren",
    },
  },
  fr: {
    meta: {
      title: "Comment voir ses anciens Spotify Wrapped (2025, 2024, 2023 et à vie) | Playback Stats",
      description:
        "Retrouvez vos anciennes playlists Spotify Wrapped (« Vos tops titres 2025, 2024, 2023 ») dans l’app et reconstruisez vos statistiques passées localement depuis l’Historique étendu.",
      ogDescription:
        "Retrouvez vos playlists Wrapped passées dans Spotify et reconstruisez vos heures d’écoute, top artistes et cartes partageables pour chaque année localement.",
      ogImageAlt: "Guide : voir ses anciens Spotify Wrapped",
      twitterDescription:
        "Retrouvez vos anciens Spotify Wrapped et reconstruisez vos statistiques passées en privé depuis votre export Spotify.",
    },
    structuredData: {
      headline: "Comment voir ses anciens Spotify Wrapped (2025, 2024, 2023 et à vie)",
      description:
        "Retrouvez vos anciennes playlists Wrapped dans Spotify et reconstruisez vos statistiques annuelles localement avec l’Historique de streaming étendu.",
      spotifyBreadcrumbName: "Analyseur Spotify",
      pageBreadcrumbName: "Anciens Spotify Wrapped",
    },
    breadcrumbAriaLabel: "Fil d’Ariane",
    backLabel: "Analyseur Spotify",
    badge: "Anciens Spotify Wrapped & archive complète",
    h1Prefix: "Comment revoir ses",
    h1Highlight: "anciens Spotify Wrapped",
    h1Suffix: " des années passées",
    intro:
      "Spotify retire les stories interactives Wrapped de 2025, 2024 et 2023 dès la nouvelle année – mais vous pouvez toujours retrouver vos playlists « Vos tops titres » dans l’app et reconstruire chaque bilan annuel localement grâce à votre Historique de streaming étendu.",
    quickAnswerLabel: "Réponse rapide",
    quickAnswerBeforePlaylist: "Pour les playlists seules, cherchez ",
    quickAnswerPlaylist: "Vos tops titres 2025",
    quickAnswerMiddle: " dans Spotify. Pour retrouver ",
    quickAnswerStrongMetrics: "vos heures d’écoute, top artistes, séries et cartes ADN",
    quickAnswerBeforeExtended: " des années passées, demandez ",
    quickAnswerExtended: "Historique de streaming étendu",
    quickAnswerAfterZip: " et importez my_spotify_data.zip localement.",
    formatNoticeLabel: "Multi-années :",
    formatNoticeBeforeZip: "Déposez directement ",
    formatNoticeAfterZip:
      " (sans décompresser) pour basculer entre 2025, 2024, 2023, 2026 ou Tout l’historique.",
    openPrivacyLabel: "Ouvrir la confidentialité Spotify",
    seeStepsLabel: "Voir les 3 étapes",
    sampleLabel: "Tester l’exemple multi-années",
    officialSection: {
      eyebrow: "Méthode 1 · Dans Spotify",
      title: "Retrouver vos anciennes playlists Wrapped dès maintenant",
      description:
        "Si vous voulez seulement réécouter vos titres d’une année précédente, aucun export n’est nécessaire : Spotify conserve vos playlists personnalisées.",
      items: [
        {
          title: "Chercher « Vos tops titres YYYY »",
          description:
            "Ouvrez Spotify et recherchez « Vos tops titres 2025 », « Vos tops titres 2024 » ou « Vos tops titres 2023 » pour accéder à vos top 100 archivés.",
        },
        {
          title: "Vérifier Votre Bibliothèque",
          description:
            "Si vous aviez sauvegardé vos anciennes playlists Wrapped, filtrez Votre Bibliothèque par Playlists puis recherchez l’année.",
        },
        {
          title: "Ce que Spotify supprime définitivement",
          description:
            "Une fois la saison terminée, Spotify retire les cartes story interactives : les minutes totales, parts d’artistes et comparaisons annuelles ne sont plus visibles dans l’app.",
        },
      ],
    },
    compareSection: {
      eyebrow: "Ce que vous pouvez récupérer",
      title: "Archive officielle Spotify vs reconstruction locale par année",
      ariaLabel: "Comparaison entre l’archive officielle Spotify et Playback Stats",
      caption: "Comparaison entre l’archive Wrapped de Spotify et l’analyse locale Playback Stats",
      columns: ["Fonctionnalité", "Archive app Spotify", "Playback Stats (Historique étendu)"],
      rows: [
        {
          dimension: "Anciennes playlists Top Titres",
          spotify: "Disponibles en cherchant « Vos tops titres YYYY »",
          playback: "Classe votre Top 100 par écoutes qualifiées 30 s+ pour chaque année",
        },
        {
          dimension: "Heures et minutes des années passées",
          spotify: "Masquées après la fin de la campagne Wrapped",
          playback: "Heures et minutes exactes calculées via ms_played pour chaque année",
        },
        {
          dimension: "Top artistes et évolution annuelle",
          spotify: "Inaccessible pour 2025, 2024, 2023 ou avant",
          playback: "Sélecteur d’année en un clic (2026, 2025, 2024… ou À vie) avec tendances",
        },
        {
          dimension: "Fin novembre et décembre",
          spotify: "Wrapped arrête généralement le suivi mi-novembre",
          playback: "Couvre du 1er janvier au 31 décembre pour chaque année complète",
        },
        {
          dimension: "Cartes partageables",
          spotify: "Indisponibles une fois les stories retirées",
          playback: "Génère des cartes ADN, Ticket, Reçu et Story récap localement pour chaque année",
        },
      ],
    },
    stepsSection: {
      eyebrow: "Méthode 2 · Statistiques complètes par année",
      title: "Reconstruire Wrapped 2025, 2024, 2023 ou à vie en 3 étapes",
      description:
        "Une fois votre archive ZIP reçue, filtrez votre historique année par année, comparez les artistes en hausse et exportez une carte pour chaque période.",
      items: [
        {
          title: "Demander l’Historique de streaming étendu",
          description:
            "Ouvrez la page Confidentialité Spotify, cochez « Historique de streaming étendu » (pas seulement les Données du compte sur 1 an), laissez les logs techniques décochés et confirmez l’e-mail.",
        },
        {
          title: "Enregistrer my_spotify_data.zip",
          description:
            "Téléchargez my_spotify_data.zip dès réception du lien (souvent sous quelques jours, jusqu’à 30 jours selon Spotify). Pas besoin de décompresser.",
        },
        {
          title: "Importer localement et changer d’année",
          description:
            "Déposez le ZIP en haut de cette page, puis choisissez 2025, 2024, 2023, 2026 ou Tout l’historique dans le sélecteur d’édition.",
        },
      ],
    },
    previewSection: {
      heading: "Aperçu multi-années et 2026 avant l’arrivée de votre ZIP",
      subheading:
        "Basculez entre Tout l’historique et 2026 dans cet exemple — votre propre export vous permet d’explorer chaque année de votre compte.",
    },
    boundariesSection: {
      title: "Deux points à connaître avant de commencer",
      description:
        "Playback Stats lit uniquement votre export officiel Spotify : il ne se connecte jamais à votre compte et n’invente aucune donnée.",
      items: [
        "Cochez bien « Historique de streaming étendu » (et pas uniquement « Données du compte ») pour récupérer les années antérieures.",
        "Spotify prépare l’archive de manière asynchrone — généralement quelques jours, jusqu’à 30 jours maximum.",
        "Les podcasts et livres audio sont exclus pour garder des classements musicaux cohérents.",
      ],
    },
    faqSection: {
      eyebrow: "Bon à savoir",
      title: "FAQ sur les anciens Spotify Wrapped",
      items: [
        {
          question: "Peut-on revoir les stories interactives Spotify Wrapped de 2025 ou 2024 ?",
          answer:
            "Non. Spotify désactive l’expérience story après la saison. Vous pouvez toutefois retrouver les playlists « Vos tops titres YYYY » et reconstruire vos statistiques complètes avec votre Historique étendu.",
        },
        {
          question: "Comment retrouver ma playlist Spotify Wrapped 2025, 2024 ou 2023 ?",
          answer:
            "Cherchez « Vos tops titres 2025 » (ou l’année voulue) dans Spotify puis enregistrez la playlist dans Votre Bibliothèque.",
        },
        {
          question: "Pourquoi les Données du compte ne montrent-elles pas les années précédentes ?",
          answer:
            "Les Données du compte standard ne couvrent généralement que les 12 derniers mois. L’Historique de streaming étendu contient tout votre passé.",
        },
        {
          question: "Playback Stats inclut-il fin novembre et décembre ?",
          answer:
            "Oui. Votre Historique étendu enregistre tous les jours de l’année, du 1er janvier au 31 décembre.",
        },
      ],
    },
    nextSection: {
      badge: "Analyse 100 % navigateur",
      title: "Explorez chaque année de votre historique Spotify en privé",
      description:
        "Vous avez déjà votre archive ? Ouvrez l’analyseur pour comparer 2026 aux années passées ou consultez le guide complet d’export.",
      primaryCta: "Ouvrir l’analyseur Spotify",
      extendedGuideCta: "Guide Historique étendu",
      hoursGuideCta: "Guide des heures totales (EN)",
      youtubeCta: "Analyseur d’historique YouTube",
    },
  },
  es: {
    meta: {
      title: "Cómo ver Spotify Wrapped anteriores (2025, 2024, 2023 e histórico) | Playback Stats",
      description:
        "Encuentra tus playlists de Spotify Wrapped pasados («Tus canciones favoritas de 2025, 2024, 2023») en la app y reconstruye tus horas y top artistas localmente con tu Historial ampliado.",
      ogDescription:
        "Encuentra tus playlists de Wrapped anteriores y reconstruye tus horas escuchadas, artistas top y tarjetas compartibles de cualquier año localmente.",
      ogImageAlt: "Guía: cómo ver Spotify Wrapped anteriores",
      twitterDescription:
        "Encuentra playlists de Spotify Wrapped pasados y reconstruye estadísticas anuales completas en privado desde tu exportación.",
    },
    structuredData: {
      headline: "Cómo ver Spotify Wrapped anteriores (2025, 2024, 2023 e histórico)",
      description:
        "Encuentra playlists de Spotify Wrapped anteriores en Spotify y reconstruye estadísticas completas de cualquier año con tu Historial ampliado.",
      spotifyBreadcrumbName: "Analizador de Spotify",
      pageBreadcrumbName: "Ver Spotify Wrapped anteriores",
    },
    breadcrumbAriaLabel: "Ruta de navegación",
    backLabel: "Analizador de Spotify",
    badge: "Spotify Wrapped pasados y archivo histórico",
    h1Prefix: "Cómo ver",
    h1Highlight: "Spotify Wrapped anteriores",
    h1Suffix: " de años pasados",
    intro:
      "Spotify oculta las historias interactivas de Wrapped de 2025, 2024 y 2023 cuando empieza un nuevo año, pero todavía puedes abrir tus playlists «Tus canciones favoritas» en la app y reconstruir estadísticas completas año por año con tu Historial de reproducción ampliado.",
    quickAnswerLabel: "Respuesta rápida",
    quickAnswerBeforePlaylist: "Si solo buscas las playlists, busca ",
    quickAnswerPlaylist: "Tus canciones favoritas de 2025",
    quickAnswerMiddle: " dentro de Spotify. Para recuperar ",
    quickAnswerStrongMetrics: "horas totales, artistas top, rachas y tarjetas ADN",
    quickAnswerBeforeExtended: " de años anteriores, solicita ",
    quickAnswerExtended: "Historial de reproducción ampliado",
    quickAnswerAfterZip: " e importa my_spotify_data.zip localmente.",
    formatNoticeLabel: "Selector por año:",
    formatNoticeBeforeZip: "Suelta ",
    formatNoticeAfterZip:
      " sin descomprimir para alternar entre 2025, 2024, 2023, 2026 o Todo el historial.",
    openPrivacyLabel: "Abrir Privacidad de Spotify",
    seeStepsLabel: "Ver guía en 3 pasos",
    sampleLabel: "Probar ejemplo multianual",
    officialSection: {
      eyebrow: "Método 1 · Dentro de Spotify",
      title: "Encuentra tus playlists de Wrapped anteriores ahora mismo",
      description:
        "Si solo quieres volver a escuchar tus canciones más sonadas de años pasados, no necesitas exportar nada: Spotify conserva las playlists generadas.",
      items: [
        {
          title: "Busca «Tus canciones favoritas de YYYY»",
          description:
            "Abre Spotify y busca «Tus canciones favoritas de 2025», «2024» o «2023» (o «Your Top Songs YYYY»). Spotify sigue mostrando tus playlists top 100 archivadas.",
        },
        {
          title: "Revisa Tu Biblioteca y Hecho para ti",
          description:
            "Si guardaste tus playlists Wrapped anteriores, filtra Tu Biblioteca por Playlists y busca el año para localizarlas al instante.",
        },
        {
          title: "Qué oculta Spotify para siempre",
          description:
            "Al acabar la campaña de Wrapped, Spotify retira las tarjetas interactivas: ya no muestra minutos totales, cuotas de artistas ni comparativas de años pasados en la app.",
        },
      ],
    },
    compareSection: {
      eyebrow: "Qué puedes recuperar",
      title: "Archivo oficial de Spotify vs. reconstrucción local por año",
      ariaLabel: "Comparación entre el archivo oficial de Spotify y Playback Stats",
      caption: "Comparación entre el archivo oficial de Spotify Wrapped y el análisis local de Playback Stats",
      columns: ["Función", "Archivo en la app de Spotify", "Playback Stats (Historial ampliado)"],
      rows: [
        {
          dimension: "Playlists de Top Canciones",
          spotify: "Disponibles buscando «Tus canciones favoritas de YYYY»",
          playback: "Ordena tu Top 100 por reproducciones calificadas de 30 s+ de cualquier año",
        },
        {
          dimension: "Horas y minutos de años pasados",
          spotify: "Ocultos tras finalizar la temporada Wrapped",
          playback: "Horas y minutos exactos sumados desde ms_played para cada año",
        },
        {
          dimension: "Top artistas y comparativa anual",
          spotify: "No disponible para 2025, 2024, 2023 ni anteriores",
          playback: "Selector en un clic (2026, 2025, 2024… o Histórico) con artistas en ascenso",
        },
        {
          dimension: "Final de noviembre y diciembre",
          spotify: "Wrapped suele cortar el conteo a mediados de noviembre",
          playback: "Incluye del 1 de enero al 31 de diciembre completos en cada año",
        },
        {
          dimension: "Tarjetas para compartir",
          spotify: "No disponibles cuando desaparecen las historias",
          playback: "Genera tarjetas ADN, Ticket, Recibo e historias recap localmente por año",
        },
      ],
    },
    stepsSection: {
      eyebrow: "Método 2 · Estadísticas completas por año",
      title: "Reconstruye Wrapped 2025, 2024, 2023 o histórico en 3 pasos",
      description:
        "Con tu ZIP del Historial de reproducción ampliado puedes dividir tu cuenta por año, comparar artistas frente al año anterior y exportar tarjetas para cualquier etapa.",
      items: [
        {
          title: "Solicita el Historial de reproducción ampliado",
          description:
            "Abre Privacidad de Spotify, marca «Historial de reproducción ampliado» (no solo Datos de la cuenta de 1 año), deja sin marcar los registros técnicos y confirma el correo.",
        },
        {
          title: "Guarda my_spotify_data.zip",
          description:
            "Cuando llegue el correo de Spotify (suele tardar unos días; Spotify indica hasta 30 días), descarga my_spotify_data.zip sin descomprimirlo.",
        },
        {
          title: "Impórtalo arriba y elige cualquier año",
          description:
            "Suelta el ZIP en el analizador de arriba y cambia libremente entre 2025, 2024, 2023, 2026 o Todo el historial.",
        },
      ],
    },
    previewSection: {
      heading: "Explora estadísticas multianuales y de 2026 mientras llega tu ZIP",
      subheading:
        "Alterna entre Todo el historial y 2026 en este ejemplo: tu propia exportación desbloquea cada año registrado en tu cuenta.",
    },
    boundariesSection: {
      title: "Dos detalles importantes antes de empezar",
      description:
        "Playback Stats solo analiza tu exportación oficial de Spotify: nunca inicia sesión ni inventa datos faltantes.",
      items: [
        "Asegúrate de marcar «Historial de reproducción ampliado» (no solo «Datos de la cuenta») para incluir años anteriores.",
        "Spotify prepara el archivo de forma asíncrona: normalmente tarda unos días y como máximo 30 días.",
        "Los pódcasts y audiolibros se excluyen para mantener precisas las horas y rankings musicales.",
      ],
    },
    faqSection: {
      eyebrow: "Conviene saber",
      title: "Preguntas frecuentes sobre Spotify Wrapped anteriores",
      items: [
        {
          question: "¿Se pueden volver a ver las historias de Spotify Wrapped de 2025 o 2024?",
          answer:
            "No. Spotify retira la presentación interactiva al terminar la campaña. Aun así puedes encontrar las playlists «Tus canciones favoritas de YYYY» y reconstruir todas tus métricas localmente con tu Historial ampliado.",
        },
        {
          question: "¿Cómo encuentro mi playlist de Spotify Wrapped 2025, 2024 o 2023?",
          answer:
            "Busca «Tus canciones favoritas de 2025» (o el año deseado) en Spotify y guárdala en Tu Biblioteca.",
        },
        {
          question: "¿Por qué Datos de la cuenta no muestra mis años antiguos de Wrapped?",
          answer:
            "Datos de la cuenta suele cubrir únicamente los últimos ~12 meses. Solo el Historial de reproducción ampliado incluye 2024, 2023, 2022 y anteriores.",
        },
        {
          question: "¿Playback Stats cuenta finales de noviembre y diciembre?",
          answer:
            "Sí. Tu Historial ampliado registra cada día del año, así que cada edición anual abarca del 1 de enero al 31 de diciembre.",
        },
      ],
    },
    nextSection: {
      badge: "Análisis 100 % en el navegador",
      title: "Explora cada año de tu historial de Spotify en privado",
      description:
        "¿Ya tienes tu exportación? Abre el analizador para comparar 2026 con años anteriores o consulta la guía paso a paso del Historial ampliado.",
      primaryCta: "Abrir analizador de Spotify",
      extendedGuideCta: "Guía del Historial ampliado",
      hoursGuideCta: "Guía de horas totales (EN)",
      youtubeCta: "Analizador de historial de YouTube",
    },
  },
  ja: {
    meta: {
      title: "過去の Spotify まとめ（Wrapped）を見る方法（2025・2024・2023・全期間）| Playback Stats",
      description:
        "Spotify アプリ内で過去の「あなたのトップソング 2025・2024・2023」プレイリストを探す方法と、拡張ストリーミング履歴から消えた過去年の再生時間・トップアーティストをローカル再現する手順。",
      ogDescription:
        "過去の Spotify まとめプレイリストの探し方と、2025・2024・2023年や全期間の再生時間・アーティスト統計をブラウザで再現する方法。",
      ogImageAlt: "過去の Spotify まとめ（Wrapped）を見る方法ガイド",
      twitterDescription:
        "過去の Spotify まとめプレイリストの探し方と、拡張ストリーミング履歴から過去年の統計を再現する手順。",
    },
    structuredData: {
      headline: "過去の Spotify まとめ（Wrapped）を見る方法（2025・2024・2023・全期間）",
      description:
        "Spotify アプリで過去のトップソングを見つける方法と、拡張ストリーミング履歴から過去年の再生統計をローカル復元する手順。",
      spotifyBreadcrumbName: "Spotify 分析ツール",
      pageBreadcrumbName: "過去の Spotify まとめを見る方法",
    },
    breadcrumbAriaLabel: "パンくずリスト",
    backLabel: "Spotify 分析ツールへ戻る",
    badge: "過去の Spotify まとめ・全期間アーカイブ",
    h1Prefix: "",
    h1Highlight: "過去の Spotify まとめ",
    h1Suffix: "（2025・2024・2023）を見る方法",
    intro:
      "Spotify まとめ（Wrapped）のストーリーカードはシーズン終了後にアプリから消えてしまいます。それでも過去の「あなたのトップソング」プレイリストはアプリ内で探すことができ、さらに「拡張ストリーミング履歴」を使えば過去年の総再生時間やトップアーティストをいつでもブラウザ内で再現できます。",
    quickAnswerLabel: "最短の答え",
    quickAnswerBeforePlaylist: "プレイリストだけ見たい場合は Spotify アプリで ",
    quickAnswerPlaylist: "あなたのトップソング 2025",
    quickAnswerMiddle: "（または見たい年）を検索してください。消えてしまった",
    quickAnswerStrongMetrics: "過去年の再生時間・トップアーティスト・連続日数・シェアカード",
    quickAnswerBeforeExtended: "を復元したい場合は、",
    quickAnswerExtended: "拡張ストリーミング履歴",
    quickAnswerAfterZip: "を申請して my_spotify_data.zip をローカル読み込みします。",
    formatNoticeLabel: "複数年切り替え:",
    formatNoticeBeforeZip: "",
    formatNoticeAfterZip:
      " を解凍せず読み込むだけで、2025・2024・2023・2026年・全期間をワンクリックで切り替えられます。",
    openPrivacyLabel: "Spotify プライバシーページを開く",
    seeStepsLabel: "3 ステップ手順を見る",
    sampleLabel: "複数年サンプルを試す",
    officialSection: {
      eyebrow: "方法 1 · Spotify アプリ内で探す",
      title: "過去の Spotify まとめプレイリストを今すぐ見つける",
      description:
        "当時の曲を聴き返すだけであればデータ申請は不要です。Spotify アカウント内に過去年のトップ 100 プレイリストが残っています。",
      items: [
        {
          title: "「あなたのトップソング YYYY」で検索",
          description:
            "Spotify アプリの検索欄で「あなたのトップソング 2025」「あなたのトップソング 2024」（または “Your Top Songs 2023”）を検索すると、過去年の専用トップ 100 が表示されます。",
        },
        {
          title: "マイライブラリ・メイド・フォー・ユーを確認",
          description:
            "過去に保存（お気に入り追加）したまとめプレイリストは、マイライブラリを「プレイリスト」で絞り込み年号検索するとすぐに見つかります。",
        },
        {
          title: "公式アプリでは二度と見られない項目",
          description:
            "まとめ期間が終わるとストーリースライドは削除され、過去年の総再生時間・アーティスト割合・前年比トレンドはアプリ内では確認できなくなります。",
        },
      ],
    },
    compareSection: {
      eyebrow: "復元できるデータ比較",
      title: "Spotify 公式アーカイブ vs ローカル年別再現",
      ariaLabel: "Spotify 公式アーカイブと Playback Stats の比較",
      caption: "Spotify 公式の過去まとめアーカイブと Playback Stats（拡張ストリーミング履歴）の比較",
      columns: ["項目", "Spotify アプリ内アーカイブ", "Playback Stats（拡張履歴）"],
      rows: [
        {
          dimension: "過去のトップソング",
          spotify: "「あなたのトップソング YYYY」検索で視聴可能",
          playback: "任意の年の 30 秒以上実質再生回数ベースで Top 100 を集計",
        },
        {
          dimension: "過去年の総再生時間",
          spotify: "まとめシーズン終了後に非表示",
          playback: "アカウント開始以降の全期間・各年の正確な再生時間を ms_played から合算",
        },
        {
          dimension: "トップアーティスト・前年比",
          spotify: "2025・2024・2023年以前は閲覧不可",
          playback: "2026・2025・2024年や全期間をワンクリック切替＋急上昇アーティスト表示",
        },
        {
          dimension: "11月中旬〜12月の集計漏れ",
          spotify: "公式まとめは例年 11 月中旬頃で集計を締め切り",
          playback: "1 月 1 日〜12 月 31 日の 1 年間フル記録をカバー",
        },
        {
          dimension: "シェア用カード・ストーリー",
          spotify: "ストーリー終了後は再作成不可",
          playback: "任意の年で DNA・チケット・レシートカードとストーリーリキャップをローカル生成",
        },
      ],
    },
    stepsSection: {
      eyebrow: "方法 2 · 過去年の詳細統計を再現",
      title: "2025・2024・2023年・全期間のまとめを 3 ステップで復元",
      description:
        "拡張ストリーミング履歴の ZIP が届いたら、1 年単位での深掘り、前年とのトレンド比較、DNA カードの作成までブラウザ内で行えます。",
      items: [
        {
          title: "拡張ストリーミング履歴を申請",
          description:
            "Spotify プライバシー画面で「拡張ストリーミング履歴」を選択（「アカウントデータ」のみではなく拡張履歴を選択）。技術ログ情報は外し、確認メールを承認します。",
        },
        {
          title: "my_spotify_data.zip を保存",
          description:
            "数日〜最大 30 日ほどで届くダウンロードリンクから my_spotify_data.zip を保存します。解凍は不要です。",
        },
        {
          title: "上部のフォームで読み込み年を選択",
          description:
            "ページ上部の分析フォームに ZIP を読み込むと、2025・2024・2023・2026年・全期間を自由に切り替えられます。",
        },
      ],
    },
    previewSection: {
      heading: "ZIP が届く前に複数年・2026年サンプルを体験",
      subheading:
        "下のサンプルで全期間と 2026 年を切り替えて確認できます。ご自身のデータではアカウントにあるすべての年へ移動可能です。",
    },
    boundariesSection: {
      title: "始める前に知っておきたい 2 つのポイント",
      description:
        "Playback Stats は公式エクスポートのみをローカル解析します。アカウント連携やデータ推測は一切行いません。",
      items: [
        "昨年より前のデータを含めるには、必ず「アカウントデータ」ではなく「拡張ストリーミング履歴」を選択してください。",
        "拡張履歴の作成には通常数日（公式案内では最大 30 日）かかります。",
        "ポッドキャストとオーディオブックは除外し、純粋な音楽再生の統計を正確に集計します。",
      ],
    },
    faqSection: {
      eyebrow: "よくある質問",
      title: "過去の Spotify まとめ FAQ",
      items: [
        {
          question: "2025 年や 2024 年の Spotify まとめストーリーをもう一度見られますか？",
          answer:
            "いいえ。公式ストーリーはシーズン終了後に公開終了となります。過去の「あなたのトップソング YYYY」プレイリストは検索できますが、総再生時間やアーティスト内訳を再現するには拡張ストリーミング履歴が必要です。",
        },
        {
          question: "2025・2024・2023 年のトップソングプレイリストの探し方は？",
          answer:
            "Spotify アプリの検索で「あなたのトップソング 2025」など年号を入れて検索し、ライブラリへ保存してください。",
        },
        {
          question: "通常の「アカウントデータ」では過去の年が見られないのはなぜですか？",
          answer:
            "標準のアカウントデータには通常直近約 1 年分しか含まれないためです。2024 年以前を見るには「拡張ストリーミング履歴」が必要です。",
        },
        {
          question: "11 月後半や 12 月の再生履歴も集計に含まれますか？",
          answer:
            "はい。拡張ストリーミング履歴には毎日の再生が記録されているため、1 月 1 日〜12 月 31 日まで抜けなく集計されます。",
        },
      ],
    },
    nextSection: {
      badge: "100% ブラウザ完結分析",
      title: "過去すべての年の Spotify 履歴を安全に振り返る",
      description:
        "すでに ZIP をお持ちなら今すぐ分析できます。申請手順の詳細は拡張ストリーミング履歴ガイドをご覧ください。",
      primaryCta: "Spotify 分析ツールを開く",
      extendedGuideCta: "拡張ストリーミング履歴ガイド",
      hoursGuideCta: "総再生時間の確認ガイド（英語）",
      youtubeCta: "YouTube 視聴履歴を分析する",
    },
  },
}

export function buildLocalizedSpotifyGuideMetadata(
  locale: LocalizedSpotifyGuideLocale,
  slug: LocalizedSpotifyGuideSlug,
): Metadata {
  const canonicalUrl = `${baseUrl}/${locale}/guides/${slug}`
  const languages = getSpotifyGuideLanguageAlternates(slug)
  const alternateLocale = (["en", ...localizedSpotifyGuideLocales] as Locale[])
    .filter((candidate) => candidate !== locale)
    .map((candidate) => spotifyGuideOgLocales[candidate])

  const meta =
    slug === "spotify-extended-streaming-history"
      ? spotifyExtendedGuides[locale].meta
      : spotifyOldWrappedGuides[locale].meta

  return {
    title: meta.title,
    description: meta.description,
    alternates: {
      canonical: canonicalUrl,
      languages,
    },
    openGraph: {
      type: "article",
      url: canonicalUrl,
      siteName: "Playback Stats",
      locale: spotifyGuideOgLocales[locale],
      alternateLocale,
      title: meta.title,
      description: meta.ogDescription,
      images: [{ url: "/og-spotify.jpg", width: 1200, height: 630, alt: meta.ogImageAlt }],
    },
    twitter: {
      card: "summary_large_image",
      title: meta.title,
      description: meta.twitterDescription,
      images: ["/og-spotify.jpg"],
    },
    robots: {
      index: true,
      follow: true,
    },
  }
}

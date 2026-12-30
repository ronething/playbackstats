import type { Metadata } from "next"

import { locales, type Locale } from "./i18n.ts"
import { PLAYBACK_STATS_SITE_URL } from "./json-ld.ts"

const NETFLIX_OG_IMAGE = {
  url: "/og-youtube.jpg",
  width: 1200,
  height: 630,
  alt: "Playback Stats Netflix Wrapped & Viewing History Analyzer",
}

export const localizedNetflixLocales = ["de", "fr", "es", "ja"] as const
export type LocalizedNetflixLocale = (typeof localizedNetflixLocales)[number]

export function isLocalizedNetflixLocale(value: string): value is LocalizedNetflixLocale {
  return localizedNetflixLocales.includes(value as LocalizedNetflixLocale)
}

export function localizeNetflixPath(locale: Locale): string {
  return locale === "en" ? "/netflix" : `/${locale}/netflix`
}

export function getNetflixLanguageAlternates(): Record<string, string> {
  const entries = locales.map((locale) => [
    locale,
    `${PLAYBACK_STATS_SITE_URL}${localizeNetflixPath(locale)}`,
  ])
  return {
    ...Object.fromEntries(entries),
    "x-default": `${PLAYBACK_STATS_SITE_URL}/netflix`,
  }
}

export interface NetflixLandingContent {
  meta: {
    appName: string
    title: string
    description: string
    ogTitle: string
    ogDescription: string
  }
  hero: {
    eyebrow: string
    titleLead: string
    titleAccent: string
    titleTail: string
    description: string
    previewSampleCta: string
    openingSampleLabel: string
    howToExportCta: string
    trustBadges: [string, string, string]
    promises: [
      { title: string; detail: string },
      { title: string; detail: string },
      { title: string; detail: string },
    ]
  }
  upload: {
    dropTitle: string
    dropSubtitle: string
    selectFileLabel: string
    selectFolderLabel: string
    privacyNote: string
    trySampleLabel: string
    openingSampleLabel: string
    acceptedSummary: string
    trackQuickBadge: string
    trackDeepBadge: string
  }
  discoveries: {
    eyebrow: string
    title: string
    description: string
    items: [
      { title: string; description: string },
      { title: string; description: string },
      { title: string; description: string },
      { title: string; description: string },
    ]
  }
  exportSection: {
    eyebrow: string
    title: string
    description: string
    openQuickUrlLabel: string
    openPrivacyUrlLabel: string
    readGuideLabel: string
    steps: [
      { title: string; detail: string },
      { title: string; detail: string },
      { title: string; detail: string },
      { title: string; detail: string },
    ]
  }
  faq: {
    title: string
    items: Array<{ question: string; answer: string }>
  }
}

const NETFLIX_CONTENT: Record<Locale, NetflixLandingContent> = {
  en: {
    meta: {
      appName: "Playback Stats — Netflix Wrapped & Viewing History Analyzer",
      title: "Netflix Wrapped & Viewing History Analyzer — Exact Hours, DNF Radar & Cost/Hr | Playback Stats",
      description:
        "Turn your Netflix viewing history into an instant private Netflix Wrapped inside your browser. Dual-track parser supports 1-click NetflixViewingHistory.csv AND full GDPR ViewingActivity.csv for exact watch hours, trailer stripping, abandoned show radar, and cost per hour.",
      ogTitle: "Netflix Wrapped & Viewing History Analyzer (Dual-Track, Zero Upload) | Playback Stats",
      ogDescription:
        "Analyze your 1-click Netflix CSV or full GDPR privacy ZIP locally. Exact watch hours, autoplay trailers stripped, abandoned show DNF radar, multi-profile switcher, and subscription cost per hour.",
    },
    hero: {
      eyebrow: "Netflix Wrapped · Dual-Track · 100% Browser-Local",
      titleLead: "Every Netflix hour,",
      titleAccent: "abandoned pilot,",
      titleTail: "and midnight binge.",
      description:
        "Netflix has never shipped a personal Wrapped. Drop your instant 1-click NetflixViewingHistory.csv for immediate series & binge stats, or drop your full Netflix privacy ZIP (ViewingActivity.csv) to unlock exact watch hours, stripped autoplay trailers, DNF abandoned-show radar, multi-profile filters, and real subscription cost per hour.",
      previewSampleCta: "Explore interactive Netflix sample",
      openingSampleLabel: "Loading sample…",
      howToExportCta: "Quick CSV vs GDPR ZIP guide",
      trustBadges: [
        "100% local in browser",
        "Zero login or upload",
        "Honest Quick CSV + Deep GDPR",
      ],
      promises: [
        {
          title: "Dual-Track Honesty",
          detail: "Instant 2-column CSV never fabricates watch hours; GDPR ViewingActivity.csv unlocks exact HH:MM:SS duration.",
        },
        {
          title: "Trailers Stripped & DNF Radar",
          detail: "Cuts autoplay hooks & previews from your watch time and flags every movie or pilot you bailed on early.",
        },
        {
          title: "Multi-Profile & Cost / Hour",
          detail: "Switch household profiles cleanly and turn BillingHistory.csv into your true Netflix cost per watch hour.",
        },
      ],
    },
    upload: {
      dropTitle: "Drop your Netflix ZIP or CSV here",
      dropSubtitle: "Works with instant NetflixViewingHistory.csv OR full GDPR netflix-report.zip / ViewingActivity.csv",
      selectFileLabel: "Select ZIP or CSV",
      selectFolderLabel: "Select unzipped folder",
      privacyNote: "Strict local allowlist: only reads ViewingActivity.csv, NetflixViewingHistory.csv, BillingHistory.csv (amounts only), and MyList.csv. Never uploads a single byte.",
      trySampleLabel: "Try live Netflix sample",
      openingSampleLabel: "Opening sample…",
      acceptedSummary: "NetflixViewingHistory.csv · ViewingActivity.csv · netflix-report.zip",
      trackQuickBadge: "Track A · Instant 2-Col CSV (0 wait)",
      trackDeepBadge: "Track B · Full GDPR ZIP (Exact Hours + DNF + Cost/Hr)",
    },
    discoveries: {
      eyebrow: "Built for what Netflix exports actually contain",
      title: "Why dual-track beats every generic Netflix Wrapped",
      description:
        "Most unofficial Netflix analyzers only read the 2-column quick CSV and invent fake watch hours by multiplying row counts. Playback Stats stays honest on Quick CSV and goes deep on official GDPR archives.",
      items: [
        {
          title: "Exact Watch Hours with Autoplay Trailers Stripped",
          description:
            "ViewingActivity.csv logs HH:MM:SS duration plus Supplemental Video Type. We separate HOOK, TRAILER, TEASER, and RECAP noise so menu browsing never inflates your watch time.",
        },
        {
          title: "Abandoned Show & Movie DNF Radar",
          description:
            "See every film you quit under 15 minutes and every series you sampled for 1–2 episodes and never resumed — ranked with exact minutes watched before bailing.",
        },
        {
          title: "True Local 24-Hour Clock & Device Breakdown",
          description:
            "Converts Netflix UTC Start Time to your local clock, maps Smart TV vs Apple TV vs Phone vs Browser hours, and cleanly isolates household profiles.",
        },
        {
          title: "Real Subscription Cost Per Hour & My List Graveyard",
          description:
            "Optionally reads BillingHistory.csv invoice totals (ignoring card/address fields) for your real $/hour value, and flags My List titles still sitting unwatched.",
        },
      ],
    },
    exportSection: {
      eyebrow: "Two ways to export",
      title: "Start in 10 seconds with Quick CSV — or unlock Deep Telemetry with GDPR ZIP",
      description:
        "Need stats right now? Download NetflixViewingHistory.csv instantly from your profile settings. Want exact hours, 24h viewing clock, DNF radar, and cost per hour? Request your official Netflix privacy ZIP and drop it straight in when the email arrives.",
      openQuickUrlLabel: "Open Netflix Viewing Activity (Instant CSV)",
      openPrivacyUrlLabel: "Request Full Netflix GDPR Archive",
      readGuideLabel: "Read full Quick CSV vs GDPR ZIP guide",
      steps: [
        {
          title: "Track A (Instant): Download NetflixViewingHistory.csv",
          detail: "Go to Netflix Account → Profiles → your profile → Viewing activity → scroll down and click Download all. Zero wait time — drop it immediately for shows, streaks, and binge days.",
        },
        {
          title: "Track B (Full Telemetry): Request Personal Info ZIP",
          detail: "Visit netflix.com/account/getmyinfo and submit a data request. Netflix emails your netflix-report.zip (typically 1–3 days).",
        },
        {
          title: "Drop the ZIP directly — no unzipping required",
          detail: "Our streaming Web Worker reads only CONTENT_INTERACTION/ViewingActivity.csv, optional PAYMENT_AND_BILLING/BillingHistory.csv totals, and MyList.csv — skipping Clickstream, IP logs, and payment details.",
        },
        {
          title: "Switch profiles, inspect DNF radar & export DNA Cards",
          detail: "Filter any year or all-time, pick your household profile, replay your 6-slide Netflix Story, and download free high-res DNA posters.",
        },
      ],
    },
    faq: {
      title: "Netflix Wrapped & Viewing History FAQ",
      items: [
        {
          question: "Does Netflix have an official Netflix Wrapped?",
          answer:
            "No. Netflix publishes global Top 10 engagement reports, but has never shipped a personalized Netflix Wrapped showing your own watch hours, streaks, or abandoned shows. Playback Stats builds a private one locally from your official Netflix export.",
        },
        {
          question: "What is the difference between NetflixViewingHistory.csv and ViewingActivity.csv?",
          answer:
            "NetflixViewingHistory.csv is an instant 1-click download containing only two columns (Title and Date) — great for immediate series rankings and streaks, without watch duration. ViewingActivity.csv comes inside Netflix's official personal data ZIP and adds exact HH:MM:SS Duration, UTC Start Time, Profile Name, Device Type, and Supplemental Video Type (trailers/hooks).",
        },
        {
          question: "Do you upload my Netflix history or billing file to a server?",
          answer:
            "Never. Every ZIP extraction, CSV parse, chart calculation, and PNG card export runs 100% inside your browser tab via a local Web Worker. We also apply a strict allowlist that ignores Clickstream, IP addresses, device IDs, and payment card columns.",
        },
        {
          question: "Why don't you show watch hours for the 1-click NetflixViewingHistory.csv?",
          answer:
            "Because the 2-column CSV does not include how long you watched each title (a 10-minute bail and a 3-hour movie look identical). Rather than inventing fake hours, Playback Stats reports verified title plays, series grouping, streaks, and binge days on Quick CSV — and unlocks exact hours when you drop ViewingActivity.csv.",
        },
        {
          question: "Can I separate my own profile from a shared family Netflix account?",
          answer:
            "Yes. When you drop a GDPR ViewingActivity.csv or ZIP, Playback Stats automatically detects every Profile Name in your household so you can inspect one profile at a time or view the combined household total.",
        },
      ],
    },
  },
  de: {
    meta: {
      appName: "Playback Stats — Netflix Wrapped & Wiedergabeverlauf Analyzer",
      title: "Netflix Wrapped & Wiedergabeverlauf auswerten — Echte Stunden, Abbruch-Radar & Kosten/Std | Playback Stats",
      description:
        "Erstelle dein privates Netflix Wrapped direkt im Browser ohne Upload. Unterstützt den schnellen 1-Klick-CSV-Export UND das komplette DSGVO-Archiv (ViewingActivity.csv) mit exakten Stunden, Trailer-Filter, Abbruch-Radar und Kosten pro Stunde.",
      ogTitle: "Netflix Wrapped & Verlauf Analyzer (Dual-Track, 100 % lokal) | Playback Stats",
      ogDescription:
        "1-Klick-CSV sofort auswerten oder DSGVO-ZIP für echte Stunden, entfernte Autoplay-Trailer, abgebrochene Serien und Abo-Kosten pro Stunde nutzen.",
    },
    hero: {
      eyebrow: "Netflix Wrapped · Dual-Track · 100 % lokal im Browser",
      titleLead: "Jede Netflix-Stunde,",
      titleAccent: "abgebrochene Serie,",
      titleTail: "und Mitternachts-Binge.",
      description:
        "Netflix bietet kein eigenes persönliches Wrapped. Lade sofort deine NetflixViewingHistory.csv für Serien-Rankings und Streaks hoch — oder dein DSGVO-Archiv (ViewingActivity.csv) für exakte Stunden, gefilterte Autoplay-Trailer, Abbruch-Radar, Profil-Filter und echte Kosten pro Stunde.",
      previewSampleCta: "Interaktives Netflix-Beispiel öffnen",
      openingSampleLabel: "Beispiel wird geladen…",
      howToExportCta: "Schnell-CSV vs. DSGVO-ZIP Guide",
      trustBadges: [
        "100 % lokal im Browser",
        "Kein Login, kein Upload",
        "Ehrliches Schnell-CSV + DSGVO",
      ],
      promises: [
        {
          title: "Dual-Track ohne Fantasiezahlen",
          detail: "Beim 2-Spalten-CSV werden keine Stunden erfunden; ViewingActivity.csv liefert exakte HH:MM:SS-Dauer.",
        },
        {
          title: "Trailer-Filter & Abbruch-Radar",
          detail: "Entfernt Autoplay-Hooks und Trailer aus der Zeit und zeigt Filme & Serien, die du früh abgebrochen hast.",
        },
        {
          title: "Mehrere Profile & Kosten/Std",
          detail: "Filtere Haushaltsprofile sauber und berechne aus BillingHistory.csv deinen echten Preis pro Sehstunde.",
        },
      ],
    },
    upload: {
      dropTitle: "Netflix-ZIP oder CSV hier ablegen",
      dropSubtitle: "Funktioniert mit NetflixViewingHistory.csv ODER komplettem DSGVO-ZIP / ViewingActivity.csv",
      selectFileLabel: "ZIP oder CSV wählen",
      selectFolderLabel: "Entpackten Ordner wählen",
      privacyNote: "Strikte lokale Allowlist: liest nur ViewingActivity.csv, NetflixViewingHistory.csv, BillingHistory.csv (nur Beträge) und MyList.csv. Kein Byte verlässt dein Gerät.",
      trySampleLabel: "Netflix-Beispiel testen",
      openingSampleLabel: "Beispiel startet…",
      acceptedSummary: "NetflixViewingHistory.csv · ViewingActivity.csv · netflix-report.zip",
      trackQuickBadge: "Track A · Sofort-CSV (0 Wartezeit)",
      trackDeepBadge: "Track B · DSGVO-ZIP (Exakte Stunden + Abbruch-Radar + Kosten/Std)",
    },
    discoveries: {
      eyebrow: "Für echte Netflix-Daten gebaut",
      title: "Warum Dual-Track jedes einfache Netflix Wrapped schlägt",
      description:
        "Viele Tools raten Stunden aus dem 2-Spalten-CSV. Playback Stats bleibt beim Sofort-CSV ehrlich und holt beim DSGVO-Export jedes echte Telemetrie-Detail heraus.",
      items: [
        {
          title: "Exakte Sehstunden ohne Autoplay-Trailer",
          description:
            "ViewingActivity.csv speichert HH:MM:SS-Dauer und Supplemental Video Type. HOOK, TRAILER und TEASER werden sauber herausgefiltert.",
        },
        {
          title: "Abbruch-Radar (DNF)",
          description:
            "Entdecke jeden Film, den du unter 15 Minuten beendet hast, und jede Serie, bei der nach 1–2 Folgen Schluss war.",
        },
        {
          title: "Lokale 24-Stunden-Uhr & Geräte-Split",
          description:
            "Rechnet UTC-Startzeiten in deine lokale Uhrzeit um, vergleicht Smart TV, Apple TV, Handy & Browser und trennt Profile sauber.",
        },
        {
          title: "Abo-Kosten pro Stunde & Mein-Liste-Friedhof",
          description:
            "Wertet optional BillingHistory.csv-Beträge für deine echten €/Std aus und zeigt vorgemerkte Titel, die du nie gestartet hast.",
        },
      ],
    },
    exportSection: {
      eyebrow: "Zwei Export-Wege",
      title: "In 10 Sekunden mit Schnell-CSV starten — oder tief eintauchen mit DSGVO-ZIP",
      description:
        "Für sofortige Serien-Statistiken lade NetflixViewingHistory.csv herunter. Für echte Stunden, 24h-Uhr, Abbruch-Radar und Kosten/Std fordere dein offizielles DSGVO-Archiv an.",
      openQuickUrlLabel: "Netflix Wiedergabeverlauf öffnen (Sofort-CSV)",
      openPrivacyUrlLabel: "Komplettes Netflix DSGVO-Archiv anfordern",
      readGuideLabel: "Zur kompletten Export-Anleitung",
      steps: [
        {
          title: "Track A (Sofort): NetflixViewingHistory.csv herunterladen",
          detail: "Konto → Profile → dein Profil → Titelverlauf → unten auf Alle herunterladen klicken und direkt hier ablegen.",
        },
        {
          title: "Track B (Tiefenanalyse): Persönliche Daten anfordern",
          detail: "Unter netflix.com/account/getmyinfo deine Daten anfordern. Das ZIP-Archiv kommt meist nach 1–3 Tagen per E-Mail.",
        },
        {
          title: "ZIP direkt ablegen — ohne Entpacken",
          detail: "Unser Web Worker liest lokal nur ViewingActivity.csv, optionale BillingHistory.csv-Beträge und MyList.csv — IP-Logs und Zahlungsdaten werden ignoriert.",
        },
        {
          title: "Profil wählen, DNF-Radar prüfen & DNA-Karte teilen",
          detail: "Nach Jahr oder Gesamtzeit filtern, 6-Slide-Story ansehen und hochauflösende PNG-Poster lokal speichern.",
        },
      ],
    },
    faq: {
      title: "Häufige Fragen zu Netflix Wrapped",
      items: [
        {
          question: "Gibt es ein offizielles Netflix Wrapped?",
          answer:
            "Nein. Netflix veröffentlicht globale Top-10-Listen, aber kein persönliches Jahres-Wrapped. Playback Stats erstellt dein privates Wrapped komplett lokal aus deinem offiziellen Export.",
        },
        {
          question: "Worin unterscheiden sich NetflixViewingHistory.csv und ViewingActivity.csv?",
          answer:
            "NetflixViewingHistory.csv ist sofort verfügbar, enthält aber nur Titel und Datum. ViewingActivity.csv aus dem DSGVO-ZIP bietet zusätzlich genaue HH:MM:SS-Dauer, UTC-Startzeit, Profilname, Gerät und Trailer-Markierungen.",
        },
        {
          question: "Werden meine Netflix-Daten hochgeladen?",
          answer:
            "Niemals. ZIP-Entpackung, CSV-Analyse und Bild-Export laufen zu 100 % in deinem Browser-Tab.",
        },
        {
          question: "Kann ich mein Profil aus einem Familienkonto isolieren?",
          answer:
            "Ja. Beim DSGVO-Export erkennt Playback Stats automatisch alle Profile im Haushalt und bietet einen Profil-Umschalter.",
        },
      ],
    },
  },
  fr: {
    meta: {
      appName: "Playback Stats — Netflix Wrapped & Analyseur d’historique",
      title: "Netflix Wrapped & Historique de visionnage — Heures exactes, Radar DNF & Coût/h | Playback Stats",
      description:
        "Transformez votre historique Netflix en un Netflix Wrapped 100 % privé dans votre navigateur. Double mode : CSV rapide en 1 clic OU archive RGPD complète (ViewingActivity.csv) avec heures exactes, bandes-annonces filtrées, séries abandonnées et coût par heure.",
      ogTitle: "Netflix Wrapped & Analyseur d’historique (Double mode, 100 % local) | Playback Stats",
      ogDescription:
        "Analysez votre CSV rapide ou votre ZIP RGPD Netflix localement : heures exactes, bandes-annonces retirées, radar d’abandons, multi-profils et coût/heure.",
    },
    hero: {
      eyebrow: "Netflix Wrapped · Double mode · 100 % local",
      titleLead: "Chaque heure Netflix,",
      titleAccent: "série abandonnée,",
      titleTail: "et marathon nocturne.",
      description:
        "Netflix n’a jamais lancé de Wrapped personnel. Déposez votre NetflixViewingHistory.csv en 1 clic pour un bilan immédiat, ou votre archive RGPD (ViewingActivity.csv) pour débloquer les heures exactes, le filtre anti-bandes-annonces, le radar d’abandons DNF, le sélecteur de profil et le coût réel par heure.",
      previewSampleCta: "Explorer l’exemple Netflix interactif",
      openingSampleLabel: "Chargement…",
      howToExportCta: "Guide CSV rapide vs ZIP RGPD",
      trustBadges: [
        "100 % local dans le navigateur",
        "Sans connexion ni upload",
        "CSV rapide honnête + RGPD complet",
      ],
      promises: [
        {
          title: "Double mode sans chiffres inventés",
          detail: "Le CSV 2 colonnes n’invente aucune heure ; ViewingActivity.csv fournit la durée exacte HH:MM:SS.",
        },
        {
          title: "Bandes-annonces retirées & Radar DNF",
          detail: "Écarte les aperçus automatiques et repère les films et pilotes abandonnés trop tôt.",
        },
        {
          title: "Multi-profils & Coût / heure",
          detail: "Isolez votre profil familial et calculez votre vrai prix horaire depuis BillingHistory.csv.",
        },
      ],
    },
    upload: {
      dropTitle: "Déposez votre ZIP ou CSV Netflix ici",
      dropSubtitle: "Compatible avec NetflixViewingHistory.csv OU le ZIP RGPD netflix-report.zip / ViewingActivity.csv",
      selectFileLabel: "Choisir un ZIP ou CSV",
      selectFolderLabel: "Choisir un dossier décompressé",
      privacyNote: "Liste blanche locale stricte : lit uniquement ViewingActivity.csv, NetflixViewingHistory.csv, BillingHistory.csv (montants seuls) et MyList.csv. Aucun envoi serveur.",
      trySampleLabel: "Essayer l’exemple Netflix",
      openingSampleLabel: "Ouverture…",
      acceptedSummary: "NetflixViewingHistory.csv · ViewingActivity.csv · netflix-report.zip",
      trackQuickBadge: "Mode A · CSV rapide 2 colonnes (immédiat)",
      trackDeepBadge: "Mode B · ZIP RGPD complet (Heures exactes + DNF + Coût/h)",
    },
    discoveries: {
      eyebrow: "Conçu pour les vraies données Netflix",
      title: "Pourquoi le double mode surclasse les outils Netflix Wrapped basiques",
      description:
        "La plupart des sites multiplient les lignes du CSV rapide pour inventer des heures. Playback Stats reste transparent sur le CSV rapide et exploite toute la télémétrie RGPD.",
      items: [
        {
          title: "Heures exactes sans aperçus automatiques",
          description:
            "ViewingActivity.csv distingue les vraies lectures des HOOK, TRAILER et TEASER afin de ne jamais gonfler votre temps total.",
        },
        {
          title: "Radar d’abandons (DNF)",
          description:
            "Retrouvez chaque film quitté avant 15 min et chaque série stoppée après 1 ou 2 épisodes avec la durée exacte.",
        },
        {
          title: "Horloge locale 24h & Répartition des écrans",
          description:
            "Convertit l’heure UTC en heure locale, compare Smart TV, Apple TV, mobile et navigateur, et sépare chaque profil.",
        },
        {
          title: "Coût réel par heure & Cimetière Ma Liste",
          description:
            "Calcule votre coût horaire depuis BillingHistory.csv (sans données bancaires) et liste les titres sauvegardés jamais lancés.",
        },
      ],
    },
    exportSection: {
      eyebrow: "Deux façons d’exporter",
      title: "Démarrez en 10 secondes en CSV rapide — ou débloquez tout avec le ZIP RGPD",
      description:
        "Téléchargez NetflixViewingHistory.csv immédiatement depuis votre profil, ou demandez votre archive RGPD pour les heures exactes, le radar DNF et le coût par heure.",
      openQuickUrlLabel: "Ouvrir l’historique Netflix (CSV instantané)",
      openPrivacyUrlLabel: "Demander l’archive RGPD Netflix",
      readGuideLabel: "Lire le guide complet CSV vs RGPD",
      steps: [
        {
          title: "Mode A (Instantané) : Télécharger NetflixViewingHistory.csv",
          detail: "Compte Netflix → Profils → Activité de visionnage → Tout télécharger. Glissez le fichier ici pour vos séries et marathons.",
        },
        {
          title: "Mode B (Complet) : Demander vos informations personnelles",
          detail: "Rendez-vous sur netflix.com/account/getmyinfo. Netflix vous envoie le ZIP sous 1 à 3 jours.",
        },
        {
          title: "Déposez le ZIP directement sans décompresser",
          detail: "Notre Web Worker lit uniquement ViewingActivity.csv, les totaux BillingHistory.csv et MyList.csv en ignorant Clickstream et IP.",
        },
        {
          title: "Filtrez par profil et exportez votre carte ADN",
          detail: "Choisissez une année ou tout l’historique, lancez votre Story 6 slides et téléchargez votre affiche PNG gratuite.",
        },
      ],
    },
    faq: {
      title: "FAQ Netflix Wrapped & Historique",
      items: [
        {
          question: "Netflix propose-t-il un Netflix Wrapped officiel ?",
          answer:
            "Non. Netflix ne publie pas de rétrospective personnelle. Playback Stats génère votre bilan localement à partir de votre export officiel.",
        },
        {
          question: "Quelle différence entre NetflixViewingHistory.csv et ViewingActivity.csv ?",
          answer:
            "Le CSV rapide ne contient que Titre et Date. ViewingActivity.csv dans le ZIP RGPD ajoute la durée exacte HH:MM:SS, l’heure UTC, le profil, l’appareil et le type de bande-annonce.",
        },
        {
          question: "Mes données Netflix sont-elles envoyées sur un serveur ?",
          answer:
            "Jamais. Toute l’analyse s’exécute localement dans votre navigateur.",
        },
        {
          question: "Puis-je isoler mon propre profil sur un compte partagé ?",
          answer:
            "Oui. Avec ViewingActivity.csv, un sélecteur de profil permet d’isoler chaque membre du foyer.",
        },
      ],
    },
  },
  es: {
    meta: {
      appName: "Playback Stats — Netflix Wrapped y Analizador de Historial",
      title: "Netflix Wrapped e Historial de Netflix — Horas exactas, Radar DNF y Coste/h | Playback Stats",
      description:
        "Convierte tu historial de Netflix en un Netflix Wrapped 100 % privado en tu navegador. Doble modo: CSV rápido en 1 clic O archivo RGPD completo (ViewingActivity.csv) con horas exactas, tráilers filtrados, series abandonadas y coste por hora.",
      ogTitle: "Netflix Wrapped y Analizador de Historial (Doble modo, 100 % local) | Playback Stats",
      ogDescription:
        "Analiza tu CSV rápido o ZIP RGPD de Netflix localmente: horas reales, sin tráilers automáticos, radar de abandonos, perfiles y coste por hora.",
    },
    hero: {
      eyebrow: "Netflix Wrapped · Doble modo · 100 % local",
      titleLead: "Cada hora de Netflix,",
      titleAccent: "serie abandonada,",
      titleTail: "y maratón nocturno.",
      description:
        "Netflix nunca ha lanzado un Wrapped personal. Arrastra tu NetflixViewingHistory.csv instantáneo para ver series y rachas, o sube tu ZIP de privacidad (ViewingActivity.csv) para desbloquear horas exactas, filtro de tráilers, radar de abandonos DNF, selector de perfil y coste real por hora.",
      previewSampleCta: "Explorar ejemplo interactivo de Netflix",
      openingSampleLabel: "Cargando ejemplo…",
      howToExportCta: "Guía CSV rápido vs ZIP RGPD",
      trustBadges: [
        "100 % local en tu navegador",
        "Sin login ni subidas",
        "CSV rápido honesto + RGPD",
      ],
      promises: [
        {
          title: "Doble modo sin horas inventadas",
          detail: "El CSV de 2 columnas nunca inventa horas; ViewingActivity.csv aporta la duración exacta HH:MM:SS.",
        },
        {
          title: "Sin tráilers y Radar DNF",
          detail: "Elimina avances automáticos y detecta películas y pilotos que dejaste a medias.",
        },
        {
          title: "Multi-perfil y Coste / hora",
          detail: "Separa los perfiles del hogar y calcula tu coste por hora real con BillingHistory.csv.",
        },
      ],
    },
    upload: {
      dropTitle: "Arrastra tu ZIP o CSV de Netflix aquí",
      dropSubtitle: "Admite NetflixViewingHistory.csv O el ZIP oficial netflix-report.zip / ViewingActivity.csv",
      selectFileLabel: "Elegir ZIP o CSV",
      selectFolderLabel: "Elegir carpeta descomprimida",
      privacyNote: "Lista blanca local estricta: solo lee ViewingActivity.csv, NetflixViewingHistory.csv, BillingHistory.csv (solo importes) y MyList.csv. Nada sale de tu dispositivo.",
      trySampleLabel: "Probar ejemplo de Netflix",
      openingSampleLabel: "Abriendo ejemplo…",
      acceptedSummary: "NetflixViewingHistory.csv · ViewingActivity.csv · netflix-report.zip",
      trackQuickBadge: "Modo A · CSV rápido (0 espera)",
      trackDeepBadge: "Modo B · ZIP RGPD (Horas exactas + DNF + Coste/h)",
    },
    discoveries: {
      eyebrow: "Diseñado para los datos reales de Netflix",
      title: "Por qué el doble modo supera a cualquier Netflix Wrapped genérico",
      description:
        "Otros analizadores inventan horas multiplicando filas del CSV rápido. Playback Stats es honesto en el CSV rápido y exprime al máximo la telemetría del archivo RGPD.",
      items: [
        {
          title: "Horas exactas sin tráilers automáticos",
          description:
            "ViewingActivity.csv registra duración HH:MM:SS y Supplemental Video Type para excluir HOOK, TRAILER y TEASER.",
        },
        {
          title: "Radar de abandonos (DNF)",
          description:
            "Descubre las películas que dejaste antes de 15 min y las series que no pasaron del segundo episodio.",
        },
        {
          title: "Reloj local 24h y desglose de dispositivos",
          description:
            "Convierte horas UTC a tu zona horaria, compara Smart TV, Apple TV, móvil y navegador, y filtra por perfil.",
        },
        {
          title: "Coste por hora real y Cementerio de Mi Lista",
          description:
            "Calcula tu coste/hora con BillingHistory.csv (sin datos de tarjeta) y detecta títulos guardados que nunca viste.",
        },
      ],
    },
    exportSection: {
      eyebrow: "Dos formas de exportar",
      title: "Empieza en 10 segundos con CSV rápido — o desbloquea todo con el ZIP RGPD",
      description:
        "Descarga NetflixViewingHistory.csv al instante para ver tus series y rachas, o solicita tu archivo de privacidad para obtener horas exactas, reloj 24h, radar DNF y coste por hora.",
      openQuickUrlLabel: "Abrir actividad de Netflix (CSV al instante)",
      openPrivacyUrlLabel: "Solicitar archivo RGPD de Netflix",
      readGuideLabel: "Leer guía completa CSV vs ZIP",
      steps: [
        {
          title: "Modo A (Instantáneo): Descarga NetflixViewingHistory.csv",
          detail: "Cuenta → Perfiles → Actividad de visionado → Descargar todo. Arrástralo aquí sin esperar.",
        },
        {
          title: "Modo B (Completo): Solicita tu información personal",
          detail: "Entra en netflix.com/account/getmyinfo y pide tu archivo ZIP (suele llegar en 1–3 días).",
        },
        {
          title: "Arrastra el ZIP directamente sin descomprimir",
          detail: "Nuestro Web Worker lee solo ViewingActivity.csv, importes de BillingHistory.csv y MyList.csv, ignorando IP y pagos.",
        },
        {
          title: "Filtra tu perfil y descarga tu tarjeta DNA",
          detail: "Elige año o historial completo, reproduce tu Story de 6 diapositivas y exporta tu póster PNG gratis.",
        },
      ],
    },
    faq: {
      title: "Preguntas frecuentes sobre Netflix Wrapped",
      items: [
        {
          question: "¿Tiene Netflix un Netflix Wrapped oficial?",
          answer:
            "No. Netflix nunca ha lanzado un resumen personal tipo Spotify Wrapped. Playback Stats lo genera localmente desde tu exportación oficial.",
        },
        {
          question: "¿En qué se diferencian NetflixViewingHistory.csv y ViewingActivity.csv?",
          answer:
            "NetflixViewingHistory.csv solo incluye Título y Fecha. ViewingActivity.csv dentro del ZIP RGPD añade duración exacta HH:MM:SS, hora UTC, perfil, dispositivo y etiquetas de tráiler.",
        },
        {
          question: "¿Subís mi historial o facturación a algún servidor?",
          answer:
            "Nunca. Todo el procesamiento ocurre localmente en tu navegador.",
        },
        {
          question: "¿Puedo separar mi perfil en una cuenta compartida?",
          answer:
            "Sí. Con ViewingActivity.csv puedes cambiar de perfil familiar con un clic.",
        },
      ],
    },
  },
  ja: {
    meta: {
      appName: "Playback Stats — Netflix まとめ＆視聴履歴アナライザー",
      title: "Netflix 視聴履歴アナライザー＆年間まとめ — 正確な視聴時間・途中離脱レーダー・1時間コスパ | Playback Stats",
      description:
        "Netflix の公式エクスポートをブラウザ完結でプライベート分析。即時ダウンロードの NetflixViewingHistory.csv と、正確な視聴時間・予告編除外・途中離脱レーダー・月額コスパまで解禁する完全データZIP（ViewingActivity.csv）のデュアル対応。",
      ogTitle: "Netflix まとめ＆視聴履歴アナライザー（デュアル対応・完全ローカル）| Playback Stats",
      ogDescription:
        "簡易CSVなら10秒で分析、公式ZIPなら正確な視聴時間・自動再生予告編の除外・途中離脱レーダー・プロフィール切替・1時間あたりコスパをローカル算出。",
    },
    hero: {
      eyebrow: "Netflix まとめ · デュアル解析 · 100% ブラウザ完結",
      titleLead: "Netflix の視聴時間も、",
      titleAccent: "1話切り作品も、",
      titleTail: "深夜の一気見も。",
      description:
        "Netflix には公式の個人向け年間まとめがありません。すぐ落とせる NetflixViewingHistory.csv で作品ランキングと連続視聴を即確認、さらに公式データZIP（ViewingActivity.csv）を入れれば正確な視聴時間、自動再生予告編の除外、途中離脱（DNF）レーダー、家族プロフィール切替、1時間あたりコスパまでローカル解析できます。",
      previewSampleCta: "Netflix サンプル画面を見る",
      openingSampleLabel: "サンプル読込中…",
      howToExportCta: "簡易CSV vs 公式ZIP 取得ガイド",
      trustBadges: [
        "100% ブラウザ内処理",
        "ログイン・送信一切なし",
        "簡易CSVも公式ZIPも誠実解析",
      ],
      promises: [
        {
          title: "デュアル解析・時間捏造ゼロ",
          detail: "2列CSVでは視聴時間を推測せず再生数と連続視聴を正確に集計。ViewingActivity.csvで秒単位の視聴時間を算出。",
        },
        {
          title: "予告編除外＆途中離脱レーダー",
          detail: "自動再生のフックや予告編を自動除外し、15分未満で閉じた映画や1〜2話切りドラマを可視化。",
        },
        {
          title: "プロフィール切替＆1時間コスパ",
          detail: "家族アカウントのプロフィールを分離し、BillingHistory.csv から実質1時間あたりの料金を算出。",
        },
      ],
    },
    upload: {
      dropTitle: "Netflix の ZIP または CSV をここにドロップ",
      dropSubtitle: "即ダウンロードの NetflixViewingHistory.csv と完全版 netflix-report.zip / ViewingActivity.csv の両対応",
      selectFileLabel: "ZIP / CSV を選択",
      selectFolderLabel: "解凍済みフォルダを選択",
      privacyNote: "厳格なローカル許可リスト：ViewingActivity.csv、NetflixViewingHistory.csv、BillingHistory.csv（金額のみ）、MyList.csv 以外（IP・決済詳細・Clickstream）は一切読み込みません。",
      trySampleLabel: "Netflix サンプルを試す",
      openingSampleLabel: "サンプル起動中…",
      acceptedSummary: "NetflixViewingHistory.csv · ViewingActivity.csv · netflix-report.zip",
      trackQuickBadge: "モードA · 簡易2列CSV（待ち時間ゼロ）",
      trackDeepBadge: "モードB · 公式データZIP（正確な時間＋離脱レーダー＋コスパ）",
    },
    discoveries: {
      eyebrow: "Netflix 公式エクスポートの実データに最適化",
      title: "デュアル対応が従来の簡易ツールと決定的に違う理由",
      description:
        "多くの非公式ツールは簡易CSVの行数から視聴時間を適当に推測します。Playback Stats は簡易CSVでは誠実な再生数集計を貫き、公式ZIPでは全テレメトリを解き放ちます。",
      items: [
        {
          title: "自動再生・予告編を除外した正確な視聴時間",
          description:
            "ViewingActivity.csv の HH:MM:SS 再生時間と Supplemental Video Type を解析し、HOOK・TRAILER・TEASER を本編時間から厳密に除外します。",
        },
        {
          title: "1話切り＆途中離脱（DNF）レーダー",
          description:
            "15分未満で見るのをやめた映画や、1〜2話で止まったまま放置したシリーズを視聴分数つきで一覧化。",
        },
        {
          title: "ローカル24時間視聴時計＆デバイス比率",
          description:
            "UTC 開始時刻を日本時間などのローカル時刻へ正確に変換。テレビ・Apple TV・スマホ・PCの比率やプロフィール別切替に対応。",
        },
        {
          title: "実質1時間コスパ＆マイリスト墓場",
          description:
            "BillingHistory.csv の請求金額（カード情報除外）から1時間あたり単価を算出し、マイリストに入れたまま未視聴の作品も掘り起こします。",
        },
      ],
    },
    exportSection: {
      eyebrow: "2つのエクスポート方法",
      title: "簡易CSVなら10秒で開始、公式ZIPならフル解析を解禁",
      description:
        "今すぐ試したい方はプロフィール設定から NetflixViewingHistory.csv を即ダウンロード。正確な視聴時間・24時間時計・離脱レーダーを見たい方は公式データZIPを申請してください。",
      openQuickUrlLabel: "Netflix 視聴履歴を開く（即時CSV）",
      openPrivacyUrlLabel: "公式データZIPを申請する",
      readGuideLabel: "詳しい取得手順ガイドを読む",
      steps: [
        {
          title: "モードA（即時）：NetflixViewingHistory.csv を取得",
          detail: "アカウント → プロフィール → 視聴履歴 → 「すべてダウンロード」で即保存。そのままドロップできます。",
        },
        {
          title: "モードB（完全版）：個人データZIPを申請",
          detail: "netflix.com/account/getmyinfo からデータ取得を申請。通常1〜3日でダウンロードリンクが届きます。",
        },
        {
          title: "ZIP を解凍せずそのままドロップ",
          detail: "Web Worker がローカルで ViewingActivity.csv・請求金額・MyList.csv のみを抽出し、IPログや決済詳細は無視します。",
        },
        {
          title: "プロフィール切替・ストーリー再生・DNAカード保存",
          detail: "年別/全期間フィルタや家族プロフィール切替、6枚ストーリー再生、高解像度PNGカード書き出しまで無料で完結。",
        },
      ],
    },
    faq: {
      title: "Netflix 視聴履歴分析のよくある質問",
      items: [
        {
          question: "Netflix に公式の年間まとめ（Wrapped）はありますか？",
          answer:
            "いいえ。Netflix には個人向けの年間まとめ機能がありません。Playback Stats なら公式エクスポートを使ってブラウザ内で安全に作成できます。",
        },
        {
          question: "NetflixViewingHistory.csv と ViewingActivity.csv の違いは何ですか？",
          answer:
            "即時ダウンロードの NetflixViewingHistory.csv はタイトルと日付のみです。公式データZIP内の ViewingActivity.csv には正確な再生時間（HH:MM:SS）、開始時刻（UTC）、プロフィール名、デバイス、予告編フラグが含まれます。",
        },
        {
          question: "履歴ファイルや請求情報がサーバーに送信されますか？",
          answer:
            "いいえ。ZIP展開からグラフ集計、カード画像生成まですべてお使いのブラウザ内だけで完結します。",
        },
        {
          question: "家族共有アカウントで自分のプロフィールだけ分析できますか？",
          answer:
            "はい。ViewingActivity.csv を読み込むとプロフィール切替メニューが自動で表示され、自分だけの集計に切り替えられます。",
        },
      ],
    },
  },
}

export function getNetflixContent(locale: Locale): NetflixLandingContent {
  return NETFLIX_CONTENT[locale] ?? NETFLIX_CONTENT.en
}

export function buildNetflixMetadata(locale: Locale): Metadata {
  const { meta } = getNetflixContent(locale)
  const path = localizeNetflixPath(locale)
  return {
    title: meta.title,
    description: meta.description,
    alternates: {
      canonical: `${PLAYBACK_STATS_SITE_URL}${path}`,
      languages: getNetflixLanguageAlternates(),
    },
    openGraph: {
      title: meta.ogTitle,
      description: meta.ogDescription,
      url: `${PLAYBACK_STATS_SITE_URL}${path}`,
      type: "website",
      images: [NETFLIX_OG_IMAGE],
    },
    twitter: {
      card: "summary_large_image",
      title: meta.ogTitle,
      description: meta.ogDescription,
      images: [NETFLIX_OG_IMAGE.url],
    },
  }
}

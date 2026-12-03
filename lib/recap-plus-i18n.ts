import type { Locale } from "./i18n.ts"
import { RECAP_PLUS_PRICE_LABEL } from "./recap-plus-config.ts"

export type PlusFeatureSource = "ai_roast" | "story_video" | "receipt_card" | "csv_export" | "general"

export interface RecapPlusCopy {
  badgeIdle: string
  badgeActive: string
  perks: readonly [string, string, string, string]
  pricingSection: {
    eyebrow: string
    title: string
    subtitle: string
    freeTag: string
    freeTitle: string
    freePrice: string
    freeSub: string
    freeItems: readonly string[]
    plusTag: string
    plusTitle: string
    plusPrice: string
    plusSub: string
    plusItems: readonly string[]
    plusNote: string
  }
  modal: {
    closeLabel: string
    eyebrow: string
    upgradeTitle: string
    upgradeSubtitle: string
    activeTitle: string
    activeSubtitle: string
    restoreTitle: string
    restoreSubtitle: string
    contextLabel: Record<PlusFeatureSource, string>
    oneTimePill: string
    allIncludedNote: string
    emailLabel: string
    emailHint: string
    emailPlaceholder: string
    emailError: string
    checkoutCta: string
    checkoutBusy: string
    verifyPendingCta: string
    verifyingPending: string
    reopenCheckout: string
    popupHint: string
    switchToRestore: string
    switchToUpgrade: string
    sendCodeCta: string
    sendingCode: string
    codeSentNotice: string
    otpLabel: string
    otpHint: string
    verifyCodeCta: string
    verifyingCode: string
    resendCode: string
    unlockedSuccess: string
    restoredSuccess: string
    activeEmailLabel: string
    activeValidUntilLabel: string
    activePerksHeading: string
    fairUseNote: string
    jumpAiRoast: string
    jumpVideo: string
    jumpDna: string
    jumpCsv: string
  }
  roast: {
    eyebrow: string
    titleYoutube: string
    titleSpotify: string
    privacyPill: string
    defaultTitle: string
    plusActiveTag: string
    freeTeaserTag: string
    poweredBy: string
    previewCta: string
    previewLoading: string
    fullCta: string
    fullLoading: string
    freeTeaserPrefix: string
    reroll: string
    receiptStamp: string
    tones: { savage: string; therapist: string; hype: string }
    stampReceiptBtn: string
    exportVideoBtn: string
    exportCsvBtn: string
    writingFullPrefix: string
    prescriptionTitle: string
    upgradePill: string
    upgradeCta: string
    restoreLink: string
    browserSavedNote: string
    unlockedToast: string
  }
  video: {
    eyebrow: string
    title: string
    silentBadge: string
    includeThumbnails: string
    hideWatermark: string
    exportCtaPrefix: string
    unlockCtaPrefix: string
    savedPrefix: string
    errorNote: string
    doneNotePrefix: string
    silentExplain: string
  }
  csv: {
    eyebrow: string
    titlePrefix: string
    titleSuffix: string
    subtitle: string
    fullHistoryTab: string
    summaryTab: string
    previewCount: string
    localNote: string
    downloadHistory: string
    unlockHistory: string
    savedHistory: string
    downloadSummary: string
    unlockSummary: string
    savedSummary: string
    bundleHint: string
  }
  shareCard: {
    unlockToExport: string
    previewEnabledHint: string
    previewBadge: string
    hideWatermark: string
    plusStyleLabel: string
  }
}

const COPY: Record<Locale, RecapPlusCopy> = {
  en: {
    badgeIdle: `Recap Plus · ${RECAP_PLUS_PRICE_LABEL}`,
    badgeActive: "Recap Plus Active",
    perks: [
      "Full 4-chapter AI diagnosis in 3 tones (Savage, Therapist, Awards Hype; fair-use limits apply)",
      "3 animated 9:16 Story Recap video templates (Editorial, Receipt Roll, Neon Kinetic — silent for your Reels/TikTok audio)",
      "Thermal Receipt share card with your AI verdict stamp + watermark-free PNG exports",
      "Dual cleaned CSV exports (Full History + Summary Rankings) across both YouTube & Spotify",
    ],
    pricingSection: {
      eyebrow: "Simple & transparent",
      title: "Core analysis is free forever. Recap Plus is optional.",
      subtitle:
        "Every chart, filter, Story Recap, and base share card works free and privately in your browser—no login required. Upgrade only if you want the full creative & export toolkit.",
      freeTag: "Always free",
      freeTitle: "Core Analyzer",
      freePrice: "$0",
      freeSub: "No account, no subscription, 100% local",
      freeItems: [
        "Unlimited YouTube & Spotify file parsing in your browser",
        "All charts, rankings, streaks, heatmaps, and year filters",
        "Interactive 6-slide Story Recap playback",
        "3 customizable DNA share cards (Poster, Ticket, Cover PNG)",
        "Free 2-line AI Roast teaser preview",
      ],
      plusTag: "Optional 30-Day Pass",
      plusTitle: "Recap Plus",
      plusPrice: RECAP_PLUS_PRICE_LABEL,
      plusSub: "One-time for 30 days · No auto-renewal · YouTube & Spotify",
      plusItems: [
        "Full 4-chapter AI diagnosis in 3 tones (fair-use limits apply)",
        "3 animated 9:16 vertical Story video templates (MP4 / WebM)",
        "Thermal Receipt card with AI verdict + watermark-free PNGs",
        "Full Cleaned History CSV + Summary Rankings CSV exports",
        "Restore your pass on any device via email verification code",
      ],
      plusNote:
        "One pass unlocks all 4 extras across multiple uploads and both YouTube & Spotify for 30 days—never auto-renews.",
    },
    modal: {
      closeLabel: "Close Recap Plus dialog",
      eyebrow: "RECAP PLUS · 30-DAY PASS",
      upgradeTitle: `Unlock all 4 Plus features — ${RECAP_PLUS_PRICE_LABEL}`,
      upgradeSubtitle:
        "One-time payment for 30 days. No subscription or auto-renewal. Works across YouTube, Spotify, and multiple uploads.",
      activeTitle: "Your Recap Plus Pass is active",
      activeSubtitle: "All 4 Plus features are unlocked across YouTube and Spotify in this browser.",
      restoreTitle: "Restore your Recap Plus Pass",
      restoreSubtitle:
        "Enter the email you used at checkout. We will send a 6-digit code so you can unlock right here without losing your dashboard.",
      contextLabel: {
        ai_roast: "Unlocking full 3-tone AI diagnosis also includes Story videos, Receipt/no-watermark PNGs & CSV exports.",
        story_video: "Unlocking 9:16 Story videos also includes full 3-tone AI diagnosis, Receipt/no-watermark PNGs & CSV exports.",
        receipt_card: "Unlocking Receipt & watermark-free PNGs also includes full 3-tone AI diagnosis, Story videos & CSV exports.",
        csv_export: "Unlocking cleaned CSV exports also includes full 3-tone AI diagnosis, Story videos & Receipt/no-watermark PNGs.",
        general: "Core analysis stays free forever. One pass unlocks all 4 creative & export upgrades together.",
      },
      oneTimePill: `${RECAP_PLUS_PRICE_LABEL} one-time · 30-Day Pass · No auto-renewal`,
      allIncludedNote: "Included together in your single pass (YouTube & Spotify):",
      emailLabel: "Email for receipt & cross-device restore",
      emailHint: "Used only to send your receipt and 6-digit restore codes — never marketing, never linked to your history.",
      emailPlaceholder: "you@example.com",
      emailError: "Enter a valid email address like you@example.com.",
      checkoutCta: `Continue to checkout — ${RECAP_PLUS_PRICE_LABEL}`,
      checkoutBusy: "Preparing checkout…",
      verifyPendingCta: "I finished paying — Verify & Unlock",
      verifyingPending: "Checking payment…",
      reopenCheckout: "Re-open checkout tab",
      popupHint: "Checkout opened in a new tab. Once paid, click Verify & Unlock below.",
      switchToRestore: "Already purchased? Restore via email",
      switchToUpgrade: "← Back to pass details",
      sendCodeCta: "Send 6-digit code",
      sendingCode: "Sending code…",
      codeSentNotice: "If an active pass matches this email, we sent a 6-digit code. Check your inbox (and spam folder).",
      otpLabel: "6-digit verification code",
      otpHint: "Enter the 6 digits from your email to unlock right on this page.",
      verifyCodeCta: "Verify & Restore Pass",
      verifyingCode: "Verifying code…",
      resendCode: "Send a new code",
      unlockedSuccess: "Recap Plus unlocked! Everything is now active.",
      restoredSuccess: "Recap Plus restored! Everything is now unlocked.",
      activeEmailLabel: "Pass email",
      activeValidUntilLabel: "Valid until",
      activePerksHeading: "Unlocked features",
      fairUseNote: "Local video, card, and CSV exports are unlimited. Fair-use limits apply to AI diagnoses.",
      jumpAiRoast: "AI Diagnosis",
      jumpVideo: "9:16 Story Video",
      jumpDna: "DNA & Receipt Card",
      jumpCsv: "Cleaned CSV",
    },
    roast: {
      eyebrow: "AI ROAST · RECAP PLUS",
      titleYoutube: "Let AI roast your watching habits",
      titleSpotify: "Let AI roast your listening habits",
      privacyPill: "Opt-in only · sends anonymized top-12 stats, never your file",
      defaultTitle: "Personalized AI Roast & Diagnosis",
      plusActiveTag: "RECAP PLUS ACTIVE",
      freeTeaserTag: "FREE 2-LINE TEASER",
      poweredBy: "Built from your {period} top creators, repeats, and peak hour",
      previewCta: "Roast my history (Free preview)",
      previewLoading: "Roasting your history…",
      fullCta: "Generate full AI diagnosis",
      fullLoading: "Generating diagnosis…",
      freeTeaserPrefix: "Free Teaser",
      reroll: "Re-roll",
      receiptStamp: "RECEIPT STAMP",
      tones: { savage: "Savage Roast", therapist: "Therapist", hype: "Awards Hype" },
      stampReceiptBtn: "Stamp on Receipt card",
      exportVideoBtn: "Export 9:16 Video",
      exportCsvBtn: "Export CSV",
      writingFullPrefix: "Writing your full",
      prescriptionTitle: "2027 Prescription",
      upgradePill: `Recap Plus 30-Day Pass · ${RECAP_PLUS_PRICE_LABEL} one-time (YouTube & Spotify, no auto-renewal)`,
      upgradeCta: `Unlock Recap Plus — ${RECAP_PLUS_PRICE_LABEL}`,
      restoreLink: "Already purchased? Restore via email",
      browserSavedNote: "Instant unlock · your dashboard stays saved in this browser",
      unlockedToast: "Recap Plus unlocked! Generating your full AI diagnosis…",
    },
    video: {
      eyebrow: "9:16 ANIMATED STORY VIDEO · 3 TEMPLATES",
      title: "Export a vertical Story video for Reels, TikTok & Shorts",
      silentBadge: "Silent 9:16 Video (MP4 / WebM)",
      includeThumbnails: "Include video thumbnails",
      hideWatermark: "Hide watermark",
      exportCtaPrefix: "Export 9:16 Video",
      unlockCtaPrefix: `Unlock Plus (${RECAP_PLUS_PRICE_LABEL} · all 4 perks) · Export`,
      savedPrefix: "Saved",
      errorNote: "Could not record video in this browser — try Chrome/Edge or export a static PNG below.",
      doneNotePrefix: "Saved locally (silent 1080×1920) — add your favorite trending audio in Reels, TikTok, or Shorts:",
      silentExplain: "Exported silent (no baked-in BGM) so you can pair it with trending audio on Reels, TikTok, or Shorts without copyright strikes.",
    },
    csv: {
      eyebrow: "CLEAN CSV DATA EXPORT · EXCEL / NOTION / PYTHON",
      titlePrefix: "Export your cleaned",
      titleSuffix: "data as spreadsheets",
      subtitle: "UTF-8 BOM encoded so Excel, Google Sheets, Notion, and Python read titles and timestamps cleanly without garbled text.",
      fullHistoryTab: "Full History",
      summaryTab: "Summary",
      previewCount: "Live preview · first {shown} of {total} rows ({cols} columns)",
      localNote: "100% generated locally in your browser",
      downloadHistory: "Download Full Cleaned History CSV",
      unlockHistory: `Unlock Plus (${RECAP_PLUS_PRICE_LABEL}) · Full Cleaned History CSV`,
      savedHistory: "Saved Full History CSV",
      downloadSummary: "Download Summary Rankings CSV",
      unlockSummary: `Summary CSV (${RECAP_PLUS_PRICE_LABEL} Plus)`,
      savedSummary: "Saved Summary CSV",
      bundleHint: `Included in the single ${RECAP_PLUS_PRICE_LABEL} 30-Day Recap Plus Pass (no auto-renewal — also unlocks AI diagnosis, 9:16 Story videos & watermark-free cards).`,
    },
    shareCard: {
      unlockToExport: `Unlock Plus (${RECAP_PLUS_PRICE_LABEL}) to export`,
      previewEnabledHint: `Live preview only — unlock Recap Plus (${RECAP_PLUS_PRICE_LABEL} one-time) to download Receipt or watermark-free PNGs, plus AI diagnosis, Story videos & CSV.`,
      previewBadge: "RECAP PLUS PREVIEW",
      hideWatermark: "Hide watermark",
      plusStyleLabel: "Plus style",
    },
  },
  de: {
    badgeIdle: `Recap Plus · ${RECAP_PLUS_PRICE_LABEL}`,
    badgeActive: "Recap Plus aktiv",
    perks: [
      "Vollständige 4-Kapitel-KI-Diagnose in 3 Tönen (Savage, Therapeut, Awards-Hype; Fair-Use-Limit)",
      "3 animierte 9:16-Story-Videovorlagen (Editorial, Kassenbon, Neon Kinetic — stumm für eigene Reels/TikTok-Musik)",
      "Thermobon-Share-Card mit KI-Urteil + PNG-Exporte ohne Wasserzeichen",
      "Doppelter bereinigter CSV-Export (Gesamtverlauf + Zusammenfassung) für YouTube & Spotify",
    ],
    pricingSection: {
      eyebrow: "Klar & transparent",
      title: "Die Kernanalyse ist dauerhaft kostenlos. Recap Plus ist optional.",
      subtitle:
        "Alle Diagramme, Filter, Story Recap und Basis-Karten laufen kostenlos und privat im Browser – ohne Login. Upgrade nur, wenn du das volle Kreativ- & Export-Paket möchtest.",
      freeTag: "Dauerhaft kostenlos",
      freeTitle: "Basis-Analyse",
      freePrice: "$0",
      freeSub: "Kein Konto, kein Abo, 100 % lokal",
      freeItems: [
        "Unbegrenzte lokale Analyse von YouTube- & Spotify-Dateien",
        "Alle Diagramme, Rankings, Serien, Heatmaps und Jahresfilter",
        "Interaktiver 6-Folien Story Recap",
        "3 anpassbare DNA-Karten (Poster, Ticket, Cover als PNG)",
        "Kostenlose 2-Zeilen KI-Roast-Vorschau",
      ],
      plusTag: "Optionaler 30-Tage-Pass",
      plusTitle: "Recap Plus",
      plusPrice: RECAP_PLUS_PRICE_LABEL,
      plusSub: "Einmalig für 30 Tage · Keine Verlängerung · YouTube & Spotify",
      plusItems: [
        "Vollständige 4-Kapitel-KI-Diagnose in 3 Tönen (Fair-Use-Limit)",
        "3 animierte 9:16-Story-Videovorlagen (MP4 / WebM)",
        "Thermobon-Karte mit KI-Stempel + PNGs ohne Wasserzeichen",
        "Bereinigter Gesamtverlauf & Zusammenfassung als CSV",
        "Pass jederzeit auf anderen Geräten per E-Mail-Code wiederherstellen",
      ],
      plusNote: "Ein Pass schaltet alle 4 Extras für 30 Tage über mehrere Uploads auf YouTube & Spotify frei — ohne automatische Verlängerung.",
    },
    modal: {
      closeLabel: "Recap-Plus-Fenster schließen",
      eyebrow: "RECAP PLUS · 30-TAGE-PASS",
      upgradeTitle: `Alle 4 Plus-Funktionen freischalten — ${RECAP_PLUS_PRICE_LABEL}`,
      upgradeSubtitle: "Einmalzahlung für 30 Tage. Kein Abo, keine automatische Verlängerung. Für YouTube, Spotify und beliebig viele Uploads.",
      activeTitle: "Dein Recap Plus Pass ist aktiv",
      activeSubtitle: "Alle 4 Plus-Funktionen sind für YouTube und Spotify in diesem Browser freigeschaltet.",
      restoreTitle: "Recap Plus Pass wiederherstellen",
      restoreSubtitle: "Gib die E-Mail-Adresse vom Kauf ein. Wir senden einen 6-stelligen Code zum sofortigen Entsperren direkt hier.",
      contextLabel: {
        ai_roast: "Mit diesem Pass erhältst du neben der KI-Diagnose auch 9:16-Videos, Bon-/wasserzeichenfreie PNGs & CSV.",
        story_video: "Mit diesem Pass erhältst du neben 9:16-Videos auch KI-Diagnose, Bon-/wasserzeichenfreie PNGs & CSV.",
        receipt_card: "Mit diesem Pass erhältst du neben Bon-/wasserzeichenfreien PNGs auch KI-Diagnose, 9:16-Videos & CSV.",
        csv_export: "Mit diesem Pass erhältst du neben CSV-Exporten auch KI-Diagnose, 9:16-Videos & Bon-PNGs.",
        general: "Die Basis-Analyse bleibt kostenlos. Ein Pass schaltet alle 4 Extras gemeinsam frei.",
      },
      oneTimePill: `${RECAP_PLUS_PRICE_LABEL} einmalig · 30-Tage-Pass · Kein Abo`,
      allIncludedNote: "Alles in einem Pass enthalten (YouTube & Spotify):",
      emailLabel: "E-Mail für Beleg & Wiederherstellung",
      emailHint: "Nur für Kaufbeleg und 6-stellige Wiederherstellungscodes – kein Marketing, nicht mit deinem Verlauf verknüpft.",
      emailPlaceholder: "du@beispiel.de",
      emailError: "Bitte gib eine gültige E-Mail-Adresse ein.",
      checkoutCta: `Zur Kasse — ${RECAP_PLUS_PRICE_LABEL}`,
      checkoutBusy: "Kasse wird vorbereitet…",
      verifyPendingCta: "Zahlung abgeschlossen — Prüfen & Freischalten",
      verifyingPending: "Zahlung wird geprüft…",
      reopenCheckout: "Checkout-Tab erneut öffnen",
      popupHint: "Checkout wurde im neuen Tab geöffnet. Nach Zahlung unten auf Prüfen & Freischalten klicken.",
      switchToRestore: "Bereits gekauft? Per E-Mail wiederherstellen",
      switchToUpgrade: "← Zurück zur Übersicht",
      sendCodeCta: "6-stelligen Code senden",
      sendingCode: "Code wird gesendet…",
      codeSentNotice: "Falls ein aktiver Pass zu dieser E-Mail existiert, wurde ein 6-stelliger Code gesendet.",
      otpLabel: "6-stelliger Bestätigungscode",
      otpHint: "Gib die 6 Ziffern aus deiner E-Mail direkt hier ein.",
      verifyCodeCta: "Prüfen & wiederherstellen",
      verifyingCode: "Code wird geprüft…",
      resendCode: "Neuen Code senden",
      unlockedSuccess: "Recap Plus freigeschaltet! Alles ist jetzt aktiv.",
      restoredSuccess: "Recap Plus wiederhergestellt! Alles ist jetzt freigeschaltet.",
      activeEmailLabel: "Pass-E-Mail",
      activeValidUntilLabel: "Gültig bis",
      activePerksHeading: "Freigeschaltete Funktionen",
      fairUseNote: "Lokale Video-, PNG- und CSV-Exporte sind unbegrenzt. Für KI-Diagnosen gilt ein Fair-Use-Limit.",
      jumpAiRoast: "KI-Diagnose",
      jumpVideo: "9:16 Story-Video",
      jumpDna: "DNA- & Bon-Karte",
      jumpCsv: "CSV-Export",
    },
    roast: {
      eyebrow: "KI-ROAST · RECAP PLUS",
      titleYoutube: "Lass die KI deine YouTube-Gewohnheiten roasten",
      titleSpotify: "Lass die KI deine Hörgewohnheiten roasten",
      privacyPill: "Nur per Klick · sendet anonymisierte Top-12-Werte, nie deine Datei",
      defaultTitle: "Personalisierter KI-Roast & Diagnose",
      plusActiveTag: "RECAP PLUS AKTIV",
      freeTeaserTag: "GRATIS 2-ZEILEN-VORSCHAU",
      poweredBy: "Basierend auf Top-Creatorn, Wiederholungen & Spitzenzeit ({period})",
      previewCta: "Verlauf roasten (Gratis-Vorschau)",
      previewLoading: "Roast wird erstellt…",
      fullCta: "Vollständige KI-Diagnose erstellen",
      fullLoading: "Diagnose wird erstellt…",
      freeTeaserPrefix: "Gratis-Vorschau",
      reroll: "Neu würfeln",
      receiptStamp: "BON-STEMPEL",
      tones: { savage: "Savage Roast", therapist: "Therapeut", hype: "Awards-Hype" },
      stampReceiptBtn: "Auf Bon-Karte stempeln",
      exportVideoBtn: "9:16 Video exportieren",
      exportCsvBtn: "CSV exportieren",
      writingFullPrefix: "Erstelle vollständige",
      prescriptionTitle: "2027-Rezept",
      upgradePill: `Recap Plus 30-Tage-Pass · ${RECAP_PLUS_PRICE_LABEL} einmalig (YouTube & Spotify, kein Abo)`,
      upgradeCta: `Recap Plus freischalten — ${RECAP_PLUS_PRICE_LABEL}`,
      restoreLink: "Bereits gekauft? Per E-Mail wiederherstellen",
      browserSavedNote: "Sofort aktiv · dein Dashboard bleibt im Browser erhalten",
      unlockedToast: "Recap Plus aktiviert! Vollständige KI-Diagnose wird erstellt…",
    },
    video: {
      eyebrow: "9:16 ANIMIERTES STORY-VIDEO · 3 VORLAGEN",
      title: "Vertikales Story-Video für Reels, TikTok & Shorts exportieren",
      silentBadge: "Stummes 9:16-Video (MP4 / WebM)",
      includeThumbnails: "Video-Vorschaubilder einbeziehen",
      hideWatermark: "Wasserzeichen ausblenden",
      exportCtaPrefix: "9:16 Video exportieren",
      unlockCtaPrefix: `Plus freischalten (${RECAP_PLUS_PRICE_LABEL} · alle 4 Extras) · Export`,
      savedPrefix: "Gespeichert:",
      errorNote: "Videoaufnahme in diesem Browser fehlgeschlagen – versuche Chrome/Edge oder exportiere unten ein PNG.",
      doneNotePrefix: "Lokal gespeichert (stumm 1080×1920) – füge in Reels, TikTok oder Shorts deinen Sound hinzu:",
      silentExplain: "Absichtlich stumm exportiert, damit du in Reels, TikTok oder Shorts ohne Urheberrechtsprobleme eigene Musik nutzen kannst.",
    },
    csv: {
      eyebrow: "BEREINIGTER CSV-EXPORT · EXCEL / NOTION / PYTHON",
      titlePrefix: "Bereinigte Daten für",
      titleSuffix: "als Tabelle exportieren",
      subtitle: "UTF-8-BOM-kodiert für saubere Darstellung von Titeln und Zeitstempeln in Excel, Google Sheets, Notion und Python.",
      fullHistoryTab: "Gesamtverlauf",
      summaryTab: "Zusammenfassung",
      previewCount: "Live-Vorschau · erste {shown} von {total} Zeilen ({cols} Spalten)",
      localNote: "100 % lokal in deinem Browser erzeugt",
      downloadHistory: "Vollständigen bereinigten Verlauf (CSV)",
      unlockHistory: `Plus freischalten (${RECAP_PLUS_PRICE_LABEL}) · Vollständiger CSV-Verlauf`,
      savedHistory: "Verlaufs-CSV gespeichert",
      downloadSummary: "Zusammenfassungs-CSV laden",
      unlockSummary: `Zusammenfassung CSV (${RECAP_PLUS_PRICE_LABEL} Plus)`,
      savedSummary: "Zusammenfassung gespeichert",
      bundleHint: `Im einmaligen ${RECAP_PLUS_PRICE_LABEL} 30-Tage-Pass enthalten (kein Abo – inkl. KI-Diagnose, 9:16-Videos & Karten ohne Wasserzeichen).`,
    },
    shareCard: {
      unlockToExport: `Plus (${RECAP_PLUS_PRICE_LABEL}) zum Export`,
      previewEnabledHint: `Nur Live-Vorschau – mit Recap Plus (${RECAP_PLUS_PRICE_LABEL} einmalig) lädst du Bon- & wasserzeichenfreie PNGs inkl. KI, Videos & CSV.`,
      previewBadge: "RECAP PLUS VORSCHAU",
      hideWatermark: "Wasserzeichen ausblenden",
      plusStyleLabel: "Plus-Stil",
    },
  },
  fr: {
    badgeIdle: `Recap Plus · ${RECAP_PLUS_PRICE_LABEL}`,
    badgeActive: "Recap Plus actif",
    perks: [
      "Diagnostic IA complet en 4 chapitres et 3 tons (Savage, Psy, Cérémonie ; usage raisonnable)",
      "3 modèles vidéo Story 9:16 animés (Editorial, Ticket de caisse, Neon Kinetic — muets pour votre son Reels/TikTok)",
      "Carte Ticket thermique avec verdict IA + exports PNG sans filigrane",
      "Double export CSV nettoyé (Historique complet + Classements) pour YouTube & Spotify",
    ],
    pricingSection: {
      eyebrow: "Simple et transparent",
      title: "L’analyse principale est gratuite à vie. Recap Plus est optionnel.",
      subtitle:
        "Tous les graphiques, filtres, Story Recap et cartes de base sont gratuits et locaux dans votre navigateur, sans compte. Passez à Plus uniquement si vous voulez le pack créatif & export.",
      freeTag: "Toujours gratuit",
      freeTitle: "Analyse principale",
      freePrice: "$0",
      freeSub: "Sans compte, sans abonnement, 100 % local",
      freeItems: [
        "Analyse locale illimitée de vos fichiers YouTube & Spotify",
        "Tous les graphiques, classements, séries et filtres par année",
        "Lecture interactive du Story Recap en 6 slides",
        "3 cartes ADN personnalisables (Poster, Ticket, Cover PNG)",
        "Aperçu gratuit du Roast IA en 2 lignes",
      ],
      plusTag: "Pass 30 jours optionnel",
      plusTitle: "Recap Plus",
      plusPrice: RECAP_PLUS_PRICE_LABEL,
      plusSub: "Paiement unique pour 30 jours · Sans renouvellement · YouTube & Spotify",
      plusItems: [
        "Diagnostic IA complet en 4 chapitres et 3 tons (usage raisonnable)",
        "3 vidéos Story verticales 9:16 animées (MP4 / WebM)",
        "Carte Ticket thermique avec tampon IA + PNG sans filigrane",
        "Exports CSV nettoyés (Historique complet + Classements)",
        "Restauration sur tout appareil par code e-mail à 6 chiffres",
      ],
      plusNote: "Un seul pass débloque les 4 avantages pendant 30 jours pour tous vos imports YouTube & Spotify — sans renouvellement.",
    },
    modal: {
      closeLabel: "Fermer la fenêtre Recap Plus",
      eyebrow: "RECAP PLUS · PASS 30 JOURS",
      upgradeTitle: `Débloquez les 4 avantages Plus — ${RECAP_PLUS_PRICE_LABEL}`,
      upgradeSubtitle: "Paiement unique pour 30 jours, sans abonnement ni renouvellement automatique. Valable sur YouTube et Spotify.",
      activeTitle: "Votre pass Recap Plus est actif",
      activeSubtitle: "Les 4 fonctions Plus sont débloquées sur YouTube et Spotify dans ce navigateur.",
      restoreTitle: "Restaurer votre pass Recap Plus",
      restoreSubtitle: "Saisissez l’adresse e-mail utilisée lors de l’achat pour recevoir un code à 6 chiffres et débloquer ici même.",
      contextLabel: {
        ai_roast: "Ce pass unique inclut aussi les vidéos Story 9:16, les PNG sans filigrane/Ticket et les exports CSV.",
        story_video: "Ce pass unique inclut aussi le diagnostic IA complet, les PNG sans filigrane/Ticket et les exports CSV.",
        receipt_card: "Ce pass unique inclut aussi le diagnostic IA complet, les vidéos Story 9:16 et les exports CSV.",
        csv_export: "Ce pass unique inclut aussi le diagnostic IA complet, les vidéos Story 9:16 et les cartes sans filigrane.",
        general: "L’analyse principale reste gratuite. Un seul pass débloque les 4 outils créatifs & export.",
      },
      oneTimePill: `${RECAP_PLUS_PRICE_LABEL} une fois · Pass 30 jours · Sans renouvellement`,
      allIncludedNote: "Inclus ensemble dans ce pass unique (YouTube & Spotify) :",
      emailLabel: "E-mail pour le reçu et la restauration",
      emailHint: "Utilisé uniquement pour le reçu et le code de restauration — aucun marketing, jamais lié à votre historique.",
      emailPlaceholder: "vous@exemple.com",
      emailError: "Saisissez une adresse e-mail valide (ex. vous@exemple.com).",
      checkoutCta: `Continuer vers le paiement — ${RECAP_PLUS_PRICE_LABEL}`,
      checkoutBusy: "Préparation du paiement…",
      verifyPendingCta: "J’ai payé — Vérifier et débloquer",
      verifyingPending: "Vérification en cours…",
      reopenCheckout: "Rouvrir l’onglet de paiement",
      popupHint: "Paiement ouvert dans un nouvel onglet. Une fois réglé, cliquez sur Vérifier et débloquer.",
      switchToRestore: "Déjà acheté ? Restaurer par e-mail",
      switchToUpgrade: "← Retour aux détails du pass",
      sendCodeCta: "Envoyer le code à 6 chiffres",
      sendingCode: "Envoi en cours…",
      codeSentNotice: "Si un pass actif correspond à cet e-mail, un code à 6 chiffres vient d’être envoyé.",
      otpLabel: "Code de vérification à 6 chiffres",
      otpHint: "Saisissez les 6 chiffres reçus par e-mail pour activer sans quitter la page.",
      verifyCodeCta: "Vérifier et restaurer",
      verifyingCode: "Vérification…",
      resendCode: "Renvoyer un code",
      unlockedSuccess: "Recap Plus activé ! Tout est maintenant débloqué.",
      restoredSuccess: "Recap Plus restauré ! Tout est débloqué.",
      activeEmailLabel: "E-mail du pass",
      activeValidUntilLabel: "Valable jusqu’au",
      activePerksHeading: "Fonctions débloquées",
      fairUseNote: "Exports vidéo, PNG et CSV locaux illimités. Des limites d’usage raisonnable s’appliquent aux diagnostics IA.",
      jumpAiRoast: "Diagnostic IA",
      jumpVideo: "Vidéo Story 9:16",
      jumpDna: "Carte ADN & Ticket",
      jumpCsv: "CSV nettoyé",
    },
    roast: {
      eyebrow: "ROAST IA · RECAP PLUS",
      titleYoutube: "Laissez l’IA analyser vos habitudes YouTube",
      titleSpotify: "Laissez l’IA analyser vos habitudes d’écoute",
      privacyPill: "Sur clic uniquement · envoie le top 12 anonymisé, jamais votre fichier",
      defaultTitle: "Roast IA & Diagnostic personnalisé",
      plusActiveTag: "RECAP PLUS ACTIF",
      freeTeaserTag: "APERÇU GRATUIT 2 LIGNES",
      poweredBy: "Basé sur vos tops, écoutes répétées et heure de pic ({period})",
      previewCta: "Roaster mon historique (Aperçu gratuit)",
      previewLoading: "Analyse en cours…",
      fullCta: "Générer le diagnostic IA complet",
      fullLoading: "Génération en cours…",
      freeTeaserPrefix: "Aperçu gratuit",
      reroll: "Relancer",
      receiptStamp: "TAMPON TICKET",
      tones: { savage: "Roast piquant", therapist: "Psy", hype: "Cérémonie" },
      stampReceiptBtn: "Tamponner sur le Ticket",
      exportVideoBtn: "Exporter vidéo 9:16",
      exportCsvBtn: "Exporter CSV",
      writingFullPrefix: "Rédaction du diagnostic",
      prescriptionTitle: "Ordonnance 2027",
      upgradePill: `Pass 30 jours Recap Plus · ${RECAP_PLUS_PRICE_LABEL} une fois (YouTube & Spotify, sans abonnement)`,
      upgradeCta: `Débloquer Recap Plus — ${RECAP_PLUS_PRICE_LABEL}`,
      restoreLink: "Déjà acheté ? Restaurer par e-mail",
      browserSavedNote: "Activation immédiate · votre tableau reste enregistré dans ce navigateur",
      unlockedToast: "Recap Plus activé ! Génération de votre diagnostic complet…",
    },
    video: {
      eyebrow: "VIDÉO STORY 9:16 ANIMÉE · 3 MODÈLES",
      title: "Exportez une vidéo Story verticale pour Reels, TikTok & Shorts",
      silentBadge: "Vidéo 9:16 muette (MP4 / WebM)",
      includeThumbnails: "Inclure les miniatures vidéo",
      hideWatermark: "Masquer le filigrane",
      exportCtaPrefix: "Exporter vidéo 9:16",
      unlockCtaPrefix: `Débloquer Plus (${RECAP_PLUS_PRICE_LABEL} · 4 avantages) · Exporter`,
      savedPrefix: "Enregistré :",
      errorNote: "Impossible d’enregistrer la vidéo dans ce navigateur — essayez Chrome/Edge ou un PNG ci-dessous.",
      doneNotePrefix: "Enregistré localement (1080×1920 muet) — ajoutez votre audio tendance sur Reels, TikTok ou Shorts :",
      silentExplain: "Exportée sans musique intégrée afin d’ajouter librement un son tendance sur Reels, TikTok ou Shorts.",
    },
    csv: {
      eyebrow: "EXPORT CSV NETTOYÉ · EXCEL / NOTION / PYTHON",
      titlePrefix: "Exportez vos données nettoyées",
      titleSuffix: "en feuille de calcul",
      subtitle: "Encodage UTF-8 BOM pour une lecture impeccable dans Excel, Google Sheets, Notion et Python.",
      fullHistoryTab: "Historique complet",
      summaryTab: "Résumé",
      previewCount: "Aperçu en direct · {shown} premières lignes sur {total} ({cols} colonnes)",
      localNote: "100 % généré localement dans votre navigateur",
      downloadHistory: "Télécharger l’historique nettoyé (CSV)",
      unlockHistory: `Débloquer Plus (${RECAP_PLUS_PRICE_LABEL}) · CSV historique complet`,
      savedHistory: "CSV historique enregistré",
      downloadSummary: "Télécharger le CSV résumé",
      unlockSummary: `CSV résumé (${RECAP_PLUS_PRICE_LABEL} Plus)`,
      savedSummary: "CSV résumé enregistré",
      bundleHint: `Inclus dans le pass unique 30 jours à ${RECAP_PLUS_PRICE_LABEL} (sans renouvellement — avec diagnostic IA, vidéos 9:16 et cartes sans filigrane).`,
    },
    shareCard: {
      unlockToExport: `Débloquer Plus (${RECAP_PLUS_PRICE_LABEL})`,
      previewEnabledHint: `Aperçu uniquement — débloquez Recap Plus (${RECAP_PLUS_PRICE_LABEL} une fois) pour télécharger Ticket/sans filigrane, IA, vidéos & CSV.`,
      previewBadge: "APERÇU RECAP PLUS",
      hideWatermark: "Masquer le filigrane",
      plusStyleLabel: "Style Plus",
    },
  },
  es: {
    badgeIdle: `Recap Plus · ${RECAP_PLUS_PRICE_LABEL}`,
    badgeActive: "Recap Plus activo",
    perks: [
      "Diagnóstico IA completo de 4 capítulos en 3 tonos (Ácido, Terapeuta, Premios; uso razonable)",
      "3 plantillas de video Story 9:16 animadas (Editorial, Recibo, Neón — sin audio para usar tu música en Reels/TikTok)",
      "Tarjeta Recibo térmico con veredicto IA + PNGs sin marca de agua",
      "Doble exportación CSV limpia (Historial completo + Resumen) para YouTube y Spotify",
    ],
    pricingSection: {
      eyebrow: "Claro y transparente",
      title: "El análisis principal es gratis para siempre. Recap Plus es opcional.",
      subtitle:
        "Todos los gráficos, filtros, Story Recap y tarjetas base funcionan gratis y en privado en tu navegador, sin cuenta. Mejora solo si quieres el paquete creativo y de exportación.",
      freeTag: "Siempre gratis",
      freeTitle: "Analizador Base",
      freePrice: "$0",
      freeSub: "Sin cuenta, sin suscripción, 100 % local",
      freeItems: [
        "Análisis local ilimitado de archivos de YouTube y Spotify",
        "Todos los gráficos, rankings, rachas y filtros por año",
        "Story Recap interactivo de 6 diapositivas",
        "3 tarjetas ADN personalizables (Poster, Ticket, Cover PNG)",
        "Vista previa gratis del Roast IA de 2 líneas",
      ],
      plusTag: "Pase opcional de 30 días",
      plusTitle: "Recap Plus",
      plusPrice: RECAP_PLUS_PRICE_LABEL,
      plusSub: "Pago único por 30 días · Sin renovación automática · YouTube y Spotify",
      plusItems: [
        "Diagnóstico IA completo de 4 capítulos en 3 tonos (uso razonable)",
        "3 plantillas animadas de video Story 9:16 (MP4 / WebM)",
        "Tarjeta Recibo térmico con sello IA + PNGs sin marca de agua",
        "Exportación CSV del historial limpio y resumen de rankings",
        "Restaura tu pase en cualquier dispositivo con código por correo",
      ],
      plusNote: "Un solo pase desbloquea los 4 extras durante 30 días para múltiples archivos en YouTube y Spotify — sin renovación automática.",
    },
    modal: {
      closeLabel: "Cerrar ventana de Recap Plus",
      eyebrow: "RECAP PLUS · PASE DE 30 DÍAS",
      upgradeTitle: `Desbloquea las 4 funciones Plus — ${RECAP_PLUS_PRICE_LABEL}`,
      upgradeSubtitle: "Pago único por 30 días. Sin suscripción ni renovación automática. Válido en YouTube, Spotify y múltiples archivos.",
      activeTitle: "Tu pase Recap Plus está activo",
      activeSubtitle: "Las 4 funciones Plus están activas para YouTube y Spotify en este navegador.",
      restoreTitle: "Restaurar tu pase Recap Plus",
      restoreSubtitle: "Ingresa el correo usado en tu compra. Te enviaremos un código de 6 dígitos para activar aquí mismo.",
      contextLabel: {
        ai_roast: "Este pase también incluye videos Story 9:16, tarjetas Recibo/sin marca de agua y exportación CSV.",
        story_video: "Este pase también incluye diagnóstico IA en 3 tonos, tarjetas Recibo/sin marca de agua y CSV.",
        receipt_card: "Este pase también incluye diagnóstico IA en 3 tonos, videos Story 9:16 y exportación CSV.",
        csv_export: "Este pase también incluye diagnóstico IA en 3 tonos, videos Story 9:16 y tarjetas sin marca de agua.",
        general: "El análisis principal siempre es gratis. Un único pase desbloquea los 4 extras juntos.",
      },
      oneTimePill: `${RECAP_PLUS_PRICE_LABEL} pago único · Pase de 30 días · Sin renovación`,
      allIncludedNote: "Todo incluido en este único pase (YouTube y Spotify):",
      emailLabel: "Correo para recibo y restauración",
      emailHint: "Solo se usa para enviar tu recibo y códigos de 6 dígitos — cero spam y nunca ligado a tu historial.",
      emailPlaceholder: "tu@ejemplo.com",
      emailError: "Ingresa un correo válido como tu@ejemplo.com.",
      checkoutCta: `Ir al pago — ${RECAP_PLUS_PRICE_LABEL}`,
      checkoutBusy: "Preparando pago…",
      verifyPendingCta: "Ya pagué — Verificar y desbloquear",
      verifyingPending: "Verificando pago…",
      reopenCheckout: "Reabrir pestaña de pago",
      popupHint: "El pago se abrió en otra pestaña. Al terminar, pulsa Verificar y desbloquear.",
      switchToRestore: "¿Ya compraste? Restaurar por correo",
      switchToUpgrade: "← Volver a los detalles del pase",
      sendCodeCta: "Enviar código de 6 dígitos",
      sendingCode: "Enviando código…",
      codeSentNotice: "Si existe un pase activo para este correo, te enviamos un código de 6 dígitos.",
      otpLabel: "Código de verificación de 6 dígitos",
      otpHint: "Escribe los 6 dígitos de tu correo para desbloquear sin salir de esta página.",
      verifyCodeCta: "Verificar y restaurar",
      verifyingCode: "Verificando…",
      resendCode: "Enviar nuevo código",
      unlockedSuccess: "¡Recap Plus desbloqueado! Todo está activo.",
      restoredSuccess: "¡Recap Plus restaurado! Todo está desbloqueado.",
      activeEmailLabel: "Correo del pase",
      activeValidUntilLabel: "Válido hasta",
      activePerksHeading: "Funciones desbloqueadas",
      fairUseNote: "Los videos, tarjetas y CSV locales son ilimitados. Se aplican límites de uso razonable para los diagnósticos IA.",
      jumpAiRoast: "Diagnóstico IA",
      jumpVideo: "Video Story 9:16",
      jumpDna: "Tarjeta ADN y Recibo",
      jumpCsv: "CSV limpio",
    },
    roast: {
      eyebrow: "ROAST IA · RECAP PLUS",
      titleYoutube: "Deja que la IA haga un roast de tu historial",
      titleSpotify: "Deja que la IA haga un roast de tu música",
      privacyPill: "Solo al pulsar · envía top 12 anonimizado, nunca tu archivo",
      defaultTitle: "Roast IA y Diagnóstico Personalizado",
      plusActiveTag: "RECAP PLUS ACTIVO",
      freeTeaserTag: "AVANCE GRATIS DE 2 LÍNEAS",
      poweredBy: "Generado con tus favoritos, repeticiones y hora pico ({period})",
      previewCta: "Hacer roast gratis (Avance)",
      previewLoading: "Analizando tus hábitos…",
      fullCta: "Generar diagnóstico IA completo",
      fullLoading: "Generando diagnóstico…",
      freeTeaserPrefix: "Avance gratis",
      reroll: "Reintentar",
      receiptStamp: "SELLO DE RECIBO",
      tones: { savage: "Roast ácido", therapist: "Terapeuta", hype: "Gala de premios" },
      stampReceiptBtn: "Estampar en Recibo",
      exportVideoBtn: "Exportar video 9:16",
      exportCsvBtn: "Exportar CSV",
      writingFullPrefix: "Escribiendo tu diagnóstico",
      prescriptionTitle: "Receta para 2027",
      upgradePill: `Pase de 30 días Recap Plus · ${RECAP_PLUS_PRICE_LABEL} único (YouTube y Spotify, sin suscripción)`,
      upgradeCta: `Desbloquear Recap Plus — ${RECAP_PLUS_PRICE_LABEL}`,
      restoreLink: "¿Ya compraste? Restaurar por correo",
      browserSavedNote: "Desbloqueo instantáneo · tu panel sigue guardado en este navegador",
      unlockedToast: "¡Recap Plus activo! Generando tu diagnóstico IA completo…",
    },
    video: {
      eyebrow: "VIDEO STORY 9:16 ANIMADO · 3 PLANTILLAS",
      title: "Exporta un video Story vertical para Reels, TikTok y Shorts",
      silentBadge: "Video 9:16 sin audio (MP4 / WebM)",
      includeThumbnails: "Incluir miniaturas de video",
      hideWatermark: "Ocultar marca de agua",
      exportCtaPrefix: "Exportar video 9:16",
      unlockCtaPrefix: `Desbloquear Plus (${RECAP_PLUS_PRICE_LABEL} · 4 extras) · Exportar`,
      savedPrefix: "Guardado:",
      errorNote: "No se pudo grabar el video en este navegador — prueba Chrome/Edge o exporta un PNG abajo.",
      doneNotePrefix: "Guardado localmente (1080×1920 sin audio) — añade tu audio en tendencia en Reels, TikTok o Shorts:",
      silentExplain: "Exportado sin audio para que puedas añadir música en tendencia en Reels, TikTok o Shorts sin problemas de copyright.",
    },
    csv: {
      eyebrow: "EXPORTACIÓN CSV LIMPIA · EXCEL / NOTION / PYTHON",
      titlePrefix: "Exporta tus datos limpios de",
      titleSuffix: "como hojas de cálculo",
      subtitle: "Codificación UTF-8 BOM para que Excel, Google Sheets, Notion y Python lean títulos y fechas sin caracteres rotos.",
      fullHistoryTab: "Historial completo",
      summaryTab: "Resumen",
      previewCount: "Vista previa · primeras {shown} de {total} filas ({cols} columnas)",
      localNote: "100 % generado localmente en tu navegador",
      downloadHistory: "Descargar CSV de historial limpio",
      unlockHistory: `Desbloquear Plus (${RECAP_PLUS_PRICE_LABEL}) · CSV historial limpio`,
      savedHistory: "CSV de historial guardado",
      downloadSummary: "Descargar CSV de resumen",
      unlockSummary: `CSV resumen (${RECAP_PLUS_PRICE_LABEL} Plus)`,
      savedSummary: "CSV resumen guardado",
      bundleHint: `Incluido en el único pase de 30 días por ${RECAP_PLUS_PRICE_LABEL} (sin renovación — junto con diagnóstico IA, videos 9:16 y tarjetas sin marca de agua).`,
    },
    shareCard: {
      unlockToExport: `Desbloquear Plus (${RECAP_PLUS_PRICE_LABEL})`,
      previewEnabledHint: `Solo vista previa — desbloquea Recap Plus (${RECAP_PLUS_PRICE_LABEL} único) para descargar Recibo/sin marca de agua, IA, videos y CSV.`,
      previewBadge: "VISTA PREVIA PLUS",
      hideWatermark: "Ocultar marca de agua",
      plusStyleLabel: "Estilo Plus",
    },
  },
  ja: {
    badgeIdle: `Recap Plus · ${RECAP_PLUS_PRICE_LABEL}`,
    badgeActive: "Recap Plus 有効",
    perks: [
      "3つのトーンで楽しめる全4章のAI詳細診断（辛口・セラピスト・表彰式／フェアユース上限あり）",
      "縦型9:16アニメーション動画テンプレート3種（Reels/TikTokで好きなBGMを合わせられる無音書き出し）",
      "AI総評スタンプ入りレシート風シェアカード＋透かしなしPNG書き出し",
      "広告除外済みのクリーンCSV 2種（全履歴＋ランキング集計）YouTube & Spotify 両対応",
    ],
    pricingSection: {
      eyebrow: "シンプル＆透明",
      title: "基本分析はずっと無料。Recap Plus は必要な方だけのオプションです。",
      subtitle:
        "グラフ、絞り込み、6スライドのストーリー再生、基本シェアカードはすべてログイン不要・ブラウザ完結で無料です。動画書き出しやAI詳細診断を使いたい場合だけアップグレードできます。",
      freeTag: "ずっと無料",
      freeTitle: "基本アナライザー",
      freePrice: "$0",
      freeSub: "登録不要・サブスクなし・100%ローカル処理",
      freeItems: [
        "YouTube・Spotify 履歴ファイルの無制限ローカル解析",
        "すべてのグラフ、ランキング、連続記録、ヒートマップ、年別フィルター",
        "インタラクティブな6スライド Story Recap 再生",
        "カスタマイズ可能な基本DNAカード3種（Poster / Ticket / Cover PNG）",
        "AIローストの2行無料プレビュー",
      ],
      plusTag: "30日間パス（任意）",
      plusTitle: "Recap Plus",
      plusPrice: RECAP_PLUS_PRICE_LABEL,
      plusSub: "30日間 買い切り・自動更新なし・YouTube & Spotify 両対応",
      plusItems: [
        "3トーン切替の4章AI詳細診断（フェアユース上限あり）",
        "縦型9:16ストーリー動画テンプレート3種（MP4 / WebM）",
        "AIスタンプ付きレシートカード＋透かしなしPNG",
        "クリーン済み全履歴CSV＋サマリーCSV書き出し",
        "メールの6桁コードで別デバイス・別ブラウザでも復元可能",
      ],
      plusNote: "1回の購入で30日間、複数回のファイル読み込み・YouTube & Spotifyの両方で4つの特典すべてが使えます（自動更新なし）。",
    },
    modal: {
      closeLabel: "Recap Plus ダイアログを閉じる",
      eyebrow: "RECAP PLUS · 30日間パス",
      upgradeTitle: `4つのPlus特典をまとめて解放 — ${RECAP_PLUS_PRICE_LABEL}`,
      upgradeSubtitle: "30日間の買い切りパス。自動更新やサブスクはありません。YouTube・Spotify両対応、何度でも解析できます。",
      activeTitle: "Recap Plus パスが有効です",
      activeSubtitle: "このブラウザでYouTube・Spotifyの4つのPlus特典がすべて利用できます。",
      restoreTitle: "Recap Plus パスを復元する",
      restoreSubtitle: "購入時のメールアドレスを入力すると6桁の確認コードが届き、画面を移動せずそのまま復元できます。",
      contextLabel: {
        ai_roast: "このパスにはAI詳細診断に加え、9:16動画・レシート/透かしなしPNG・CSV書き出しも含まれます。",
        story_video: "このパスには9:16動画に加え、3トーンAI診断・レシート/透かしなしPNG・CSV書き出しも含まれます。",
        receipt_card: "このパスにはレシート/透かしなしPNGに加え、3トーンAI診断・9:16動画・CSV書き出しも含まれます。",
        csv_export: "このパスにはCSV書き出しに加え、3トーンAI診断・9:16動画・レシート/透かしなしPNGも含まれます。",
        general: "基本分析はずっと無料です。1つのパスで4つのクリエイティブ＆書き出し特典がすべて解放されます。",
      },
      oneTimePill: `${RECAP_PLUS_PRICE_LABEL} 買い切り · 30日間有効 · 自動更新なし`,
      allIncludedNote: "1回の購入ですべて含まれます（YouTube & Spotify 両対応）：",
      emailLabel: "領収書・パス復元用メールアドレス",
      emailHint: "領収書と6桁復元コードの送信のみに使用します。宣伝メールは送らず、視聴履歴とも紐づけません。",
      emailPlaceholder: "you@example.com",
      emailError: "有効なメールアドレスを入力してください。",
      checkoutCta: `決済へ進む — ${RECAP_PLUS_PRICE_LABEL}`,
      checkoutBusy: "決済画面を準備中…",
      verifyPendingCta: "支払い完了 — 確認して解放する",
      verifyingPending: "支払い状況を確認中…",
      reopenCheckout: "決済タブをもう一度開く",
      popupHint: "新しいタブで決済画面が開きました。完了後、下の「確認して解放する」を押してください。",
      switchToRestore: "購入済みの方はこちら（メールで復元）",
      switchToUpgrade: "← パス詳細に戻る",
      sendCodeCta: "6桁コードを送信",
      sendingCode: "送信中…",
      codeSentNotice: "有効なパスが見つかった場合、6桁の確認コードを送信しました。受信トレイをご確認ください。",
      otpLabel: "6桁の確認コード",
      otpHint: "メールに届いた6桁の数字を入力すると、この画面のまま解放されます。",
      verifyCodeCta: "確認してパスを復元",
      verifyingCode: "確認中…",
      resendCode: "コードを再送信",
      unlockedSuccess: "Recap Plus を解放しました！すべての特典が利用可能です。",
      restoredSuccess: "Recap Plus を復元しました！すべての特典が利用可能です。",
      activeEmailLabel: "登録メール",
      activeValidUntilLabel: "有効期限",
      activePerksHeading: "利用可能な特典",
      fairUseNote: "動画・PNG・CSVのローカル書き出しは無制限です。AI詳細診断にはフェアユース上限が適用されます。",
      jumpAiRoast: "AI詳細診断",
      jumpVideo: "9:16 ストーリー動画",
      jumpDna: "DNA＆レシートカード",
      jumpCsv: "クリーンCSV",
    },
    roast: {
      eyebrow: "AIロースト · RECAP PLUS",
      titleYoutube: "AIにあなたの視聴習慣を診断してもらう",
      titleSpotify: "AIにあなたのリスニング習慣を診断してもらう",
      privacyPill: "クリック時のみ実行 · 匿名化された上位12件の集計のみ送信（元ファイルは送信しません）",
      defaultTitle: "パーソナライズ AIロースト＆診断",
      plusActiveTag: "RECAP PLUS 有効",
      freeTeaserTag: "無料2行プレビュー",
      poweredBy: "{period} の上位チャンネル・リピート・ピーク時間帯から生成",
      previewCta: "無料でAIプレビューを見る",
      previewLoading: "診断を作成中…",
      fullCta: "AI詳細診断を生成する",
      fullLoading: "詳細診断を生成中…",
      freeTeaserPrefix: "無料プレビュー",
      reroll: "もう一度生成",
      receiptStamp: "レシート総評",
      tones: { savage: "辛口ロースト", therapist: "セラピスト", hype: "表彰式ハイプ" },
      stampReceiptBtn: "レシートカードに押印",
      exportVideoBtn: "9:16 動画を書き出す",
      exportCsvBtn: "CSVを書き出す",
      writingFullPrefix: "詳細診断を作成中：",
      prescriptionTitle: "2027年への処方箋",
      upgradePill: `Recap Plus 30日間パス · ${RECAP_PLUS_PRICE_LABEL} 買い切り（YouTube & Spotify・自動更新なし）`,
      upgradeCta: `Recap Plus を解放 — ${RECAP_PLUS_PRICE_LABEL}`,
      restoreLink: "購入済みの方はメールで復元",
      browserSavedNote: "即時解放 · このブラウザに現在の集計が保持されます",
      unlockedToast: "Recap Plus が有効になりました！AI詳細診断を生成しています…",
    },
    video: {
      eyebrow: "9:16 アニメーション動画 · 3テンプレート",
      title: "Reels・TikTok・Shorts 向けの縦型ストーリー動画を書き出す",
      silentBadge: "無音 9:16 動画 (MP4 / WebM)",
      includeThumbnails: "動画サムネイルを含める",
      hideWatermark: "透かしを非表示",
      exportCtaPrefix: "9:16 動画を書き出す",
      unlockCtaPrefix: `Plus解放 (${RECAP_PLUS_PRICE_LABEL}・全4特典) · 動画書き出し`,
      savedPrefix: "保存完了：",
      errorNote: "このブラウザでは動画録画に対応できませんでした。Chrome/Edgeをお試しか下のPNGをご利用ください。",
      doneNotePrefix: "ローカルに保存しました（無音 1080×1920）— Reels / TikTok / Shorts でお好みのBGMを合わせて投稿できます：",
      silentExplain: "著作権トラブルを避け、Reels・TikTok・Shorts 上でトレンド音源を自由に付けられるよう無音で書き出します。",
    },
    csv: {
      eyebrow: "クリーンCSV書き出し · EXCEL / NOTION / PYTHON",
      titlePrefix: "クリーン済みの",
      titleSuffix: "データを表形式で書き出す",
      subtitle: "UTF-8 BOM付きなので、Excel・Googleスプレッドシート・Notion・Pythonで文字化けせずそのまま開けます。",
      fullHistoryTab: "全履歴",
      summaryTab: "ランキング集計",
      previewCount: "ライブプレビュー · 全 {total} 行中の先頭 {shown} 行（{cols} 列）",
      localNote: "ブラウザ内で100%ローカル生成",
      downloadHistory: "クリーン済み全履歴CSVをダウンロード",
      unlockHistory: `Plus解放 (${RECAP_PLUS_PRICE_LABEL}) · 全履歴CSV`,
      savedHistory: "全履歴CSVを保存しました",
      downloadSummary: "ランキング集計CSVをダウンロード",
      unlockSummary: `集計CSV (${RECAP_PLUS_PRICE_LABEL} Plus)`,
      savedSummary: "集計CSVを保存しました",
      bundleHint: `${RECAP_PLUS_PRICE_LABEL} の30日間パス1回で含まれます（自動更新なし・AI詳細診断・9:16動画・透かしなしカードも同時解放）。`,
    },
    shareCard: {
      unlockToExport: `Plus (${RECAP_PLUS_PRICE_LABEL}) で書き出す`,
      previewEnabledHint: `プレビュー表示中 — Recap Plus (${RECAP_PLUS_PRICE_LABEL} 買い切り) でレシート・透かしなしPNG、AI診断、動画、CSVがすべて解放されます。`,
      previewBadge: "RECAP PLUS プレビュー",
      hideWatermark: "透かしを非表示",
      plusStyleLabel: "Plus限定",
    },
  },
}

export function getRecapPlusCopy(locale: Locale = "en"): RecapPlusCopy {
  return COPY[locale] ?? COPY.en
}

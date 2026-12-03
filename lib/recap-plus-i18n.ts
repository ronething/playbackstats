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
    checkoutEmailNote: string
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
    unlockPunchlineLabel: string
    receiptPreviewTitle: string
    receiptPreviewSub: string
    reroll: string
    receiptStamp: string
    tones: { savage: string; therapist: string; hype: string }
    lockedChaptersTitle: string
    unlockChapterCta: string
    chapterPreviewTitles: readonly [string, string, string, string]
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
    livePreviewBadge: string
    pausePreviewLabel: string
    playPreviewLabel: string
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
    unlockReceiptCta: string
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
        "Every chart, filter, Story Recap, and base share card works free and privately in your browser—no login required. Unlock Plus once at coffee price if you want the full creative & export toolkit.",
      freeTag: "Always free",
      freeTitle: "Core Analyzer",
      freePrice: "$0",
      freeSub: "No account, no subscription, 100% local",
      freeItems: [
        "Unlimited YouTube & Spotify file parsing in your browser",
        "All charts, rankings, streaks, heatmaps, and year filters",
        "Interactive 6-slide Story Recap playback",
        "3 customizable DNA share cards (Poster, Ticket, Cover PNG)",
        "Instant 2-line AI Roast teaser preview",
      ],
      plusTag: "One-Time Unlock",
      plusTitle: "Recap Plus",
      plusPrice: RECAP_PLUS_PRICE_LABEL,
      plusSub: "Buy once · Coffee-price unlock · No subscription · Instant export",
      plusItems: [
        "Full 4-chapter AI diagnosis in 3 tones (fair-use limits apply)",
        "3 animated 9:16 vertical Story video templates (MP4 / WebM)",
        "Thermal Receipt card with AI verdict + watermark-free PNGs",
        "Full Cleaned History CSV + Summary Rankings CSV exports",
        "Works across YouTube & Spotify + email code restore for 30 days",
      ],
      plusNote:
        "Buy once, export immediately — no subscription or auto-renewal. Also stays active for 30 days across multiple uploads and devices.",
    },
    modal: {
      closeLabel: "Close Recap Plus dialog",
      eyebrow: "RECAP PLUS · ONE-TIME UNLOCK",
      upgradeTitle: `Buy once · ${RECAP_PLUS_PRICE_LABEL} Coffee-Price Unlock`,
      upgradeSubtitle:
        "No subscription, no auto-renewal — unlock and export immediately. Includes 30-day multi-upload access across YouTube & Spotify.",
      activeTitle: "Your Recap Plus Unlock is active",
      activeSubtitle: "All 4 Plus features are unlocked across YouTube and Spotify in this browser.",
      restoreTitle: "Restore your Recap Plus Pass",
      restoreSubtitle:
        "Enter the email you used at checkout. We will send a 6-digit code so you can unlock right here without losing your dashboard.",
      contextLabel: {
        ai_roast: "Unlocking full 3-tone AI diagnosis also includes 9:16 Story videos, Receipt/clean PNGs & CSV exports.",
        story_video: "Unlocking 9:16 Story videos also includes full 3-tone AI diagnosis, Receipt/clean PNGs & CSV exports.",
        receipt_card: "Unlocking Receipt & watermark-free PNGs also includes full 3-tone AI diagnosis, 9:16 Story videos & CSV exports.",
        csv_export: "Unlocking cleaned CSV exports also includes full 3-tone AI diagnosis, 9:16 Story videos & Receipt/clean PNGs.",
        general: "Core analysis stays free forever. One coffee-price unlock gives you all 4 creative & export upgrades together.",
      },
      oneTimePill: `Buy once · ${RECAP_PLUS_PRICE_LABEL} · No subscription`,
      allIncludedNote: "All 4 upgrades unlocked immediately together (YouTube & Spotify):",
      emailLabel: "Email for receipt & instant restore",
      emailHint: "Used only to send your receipt and 6-digit restore codes — never marketing, never linked to your history.",
      emailPlaceholder: "you@example.com",
      emailError: "Enter a valid email address like you@example.com.",
      checkoutEmailNote: "Instant unlock after payment · receipt & 30-day restore code go to your checkout email.",
      checkoutCta: `Instant Unlock — ${RECAP_PLUS_PRICE_LABEL}`,
      checkoutBusy: "Preparing checkout…",
      verifyPendingCta: "I finished paying — Verify & Unlock",
      verifyingPending: "Checking payment…",
      reopenCheckout: "Re-open checkout tab",
      popupHint: "Checkout opened in a new tab. Once paid, click Verify & Unlock below.",
      switchToRestore: "Already purchased? Restore via email",
      switchToUpgrade: "← Back to unlock details",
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
      titleYoutube: "What AI thinks of your watching habits",
      titleSpotify: "What AI thinks of your listening habits",
      privacyPill: "100% local file · sends only anonymized top-12 stats for AI text",
      defaultTitle: "Personalized AI Roast & Diagnosis",
      plusActiveTag: "RECAP PLUS ACTIVE",
      freeTeaserTag: "FREE SAVAGE TEASER",
      poweredBy: "Built from your {period} top creators, repeats, and peak hour",
      previewCta: "Generate free AI teaser",
      previewLoading: "Roasting your history…",
      fullCta: "Generate full AI diagnosis",
      fullLoading: "Generating diagnosis…",
      freeTeaserPrefix: "Savage Teaser",
      unlockPunchlineLabel: "Unlock full punchline + 4 chapters →",
      receiptPreviewTitle: "Thermal Receipt Card",
      receiptPreviewSub: "Stamped with your AI verdict · tap to unlock PNG",
      reroll: "Regenerate",
      receiptStamp: "RECEIPT STAMP",
      tones: { savage: "Savage Roast", therapist: "Therapist", hype: "Awards Hype" },
      lockedChaptersTitle: "4-Chapter Deep Diagnosis & 3 Tones",
      unlockChapterCta: "Unlock full 4-chapter roast & 3 tones →",
      chapterPreviewTitles: [
        "Creator Fixation Audit",
        "Late-Night & Peak-Hour Loop",
        "Comfort-Replay Forensics",
        "2027 Behavioral Prescription",
      ],
      stampReceiptBtn: "Stamp on Receipt card",
      exportVideoBtn: "Export 9:16 Video",
      exportCsvBtn: "Export CSV",
      writingFullPrefix: "Writing your full",
      prescriptionTitle: "2027 Prescription",
      upgradePill: `Buy once · ${RECAP_PLUS_PRICE_LABEL} coffee-price unlock · No subscription, instant export`,
      upgradeCta: `Unlock Full Roast + All 4 Perks — ${RECAP_PLUS_PRICE_LABEL}`,
      restoreLink: "Already purchased? Restore via email",
      browserSavedNote: "Instant unlock · your dashboard stays saved in this browser",
      unlockedToast: "Recap Plus unlocked! Generating your full AI diagnosis…",
    },
    video: {
      eyebrow: "9:16 ANIMATED STORY VIDEO · 3 TEMPLATES",
      title: "Export a vertical Story video for Reels, TikTok & Shorts",
      silentBadge: "Silent 9:16 Video (MP4 / WebM)",
      livePreviewBadge: "LIVE 9:16 PREVIEW",
      pausePreviewLabel: "Pause video preview",
      playPreviewLabel: "Play video preview",
      includeThumbnails: "Include video thumbnails",
      hideWatermark: "Hide watermark",
      exportCtaPrefix: "Export 9:16 Video",
      unlockCtaPrefix: "Unlock 9:16 Video →",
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
      unlockHistory: "Unlock Full Cleaned History CSV →",
      savedHistory: "Saved Full History CSV",
      downloadSummary: "Download Summary Rankings CSV",
      unlockSummary: "Unlock Summary Rankings CSV →",
      savedSummary: "Saved Summary CSV",
      bundleHint: `Buy once (${RECAP_PLUS_PRICE_LABEL}, no subscription) — unlocks both CSVs plus full AI diagnosis, 9:16 Story videos & clean share cards.`,
    },
    shareCard: {
      unlockToExport: "Unlock Clean PNG →",
      unlockReceiptCta: "Unlock Receipt PNG →",
      previewEnabledHint: `Live preview — one-time coffee-price unlock (${RECAP_PLUS_PRICE_LABEL}, no subscription) exports Receipt & clean PNGs plus AI Roast, 9:16 videos & CSV.`,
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
        "Alle Diagramme, Filter, Story Recap und Basis-Karten laufen kostenlos und privat im Browser – ohne Login. Einmalig zum Kaffeepreis freischalten, wenn du das volle Kreativ- & Export-Paket möchtest.",
      freeTag: "Dauerhaft kostenlos",
      freeTitle: "Basis-Analyse",
      freePrice: "$0",
      freeSub: "Kein Konto, kein Abo, 100 % lokal",
      freeItems: [
        "Unbegrenzte lokale Analyse von YouTube- & Spotify-Dateien",
        "Alle Diagramme, Rankings, Serien, Heatmaps und Jahresfilter",
        "Interaktiver 6-Folien Story Recap",
        "3 anpassbare DNA-Karten (Poster, Ticket, Cover als PNG)",
        "Sofortige 2-Zeilen KI-Roast-Vorschau",
      ],
      plusTag: "Einmalig freischalten",
      plusTitle: "Recap Plus",
      plusPrice: RECAP_PLUS_PRICE_LABEL,
      plusSub: "Einmal kaufen · Kaffeepreis · Kein Abo · Sofortiger Export",
      plusItems: [
        "Vollständige 4-Kapitel-KI-Diagnose in 3 Tönen (Fair-Use-Limit)",
        "3 animierte 9:16-Story-Videovorlagen (MP4 / WebM)",
        "Thermobon-Karte mit KI-Stempel + PNGs ohne Wasserzeichen",
        "Bereinigter Gesamtverlauf & Zusammenfassung als CSV",
        "Für YouTube & Spotify + 30 Tage Geräte-Wiederherstellung per E-Mail",
      ],
      plusNote: "Einmal zahlen, sofort exportieren — kein Abo, keine Verlängerung. Inklusive 30 Tage Zugriff für weitere Uploads.",
    },
    modal: {
      closeLabel: "Recap-Plus-Fenster schließen",
      eyebrow: "RECAP PLUS · EINMALIGER KAUF",
      upgradeTitle: `Einmal kaufen · ${RECAP_PLUS_PRICE_LABEL} Sofort-Freischaltung`,
      upgradeSubtitle: "Kein Abo, keine automatische Verlängerung — sofort exportieren. Inklusive 30 Tage Zugriff für YouTube & Spotify.",
      activeTitle: "Dein Recap Plus Pass ist aktiv",
      activeSubtitle: "Alle 4 Plus-Funktionen sind für YouTube und Spotify in diesem Browser freigeschaltet.",
      restoreTitle: "Recap Plus Pass wiederherstellen",
      restoreSubtitle: "Gib die E-Mail-Adresse vom Kauf ein. Wir senden einen 6-stelligen Code zum sofortigen Entsperren direkt hier.",
      contextLabel: {
        ai_roast: "Schaltet neben der 3-Ton-KI-Diagnose auch 9:16-Videos, Bon-/wasserzeichenfreie PNGs & CSV frei.",
        story_video: "Schaltet neben 9:16-Videos auch 3-Ton-KI-Diagnose, Bon-/wasserzeichenfreie PNGs & CSV frei.",
        receipt_card: "Schaltet neben Bon-/wasserzeichenfreien PNGs auch 3-Ton-KI-Diagnose, 9:16-Videos & CSV frei.",
        csv_export: "Schaltet neben CSV-Exporten auch 3-Ton-KI-Diagnose, 9:16-Videos & Bon-PNGs frei.",
        general: "Die Basis-Analyse bleibt kostenlos. Einmal freischalten aktiviert alle 4 Extras sofort gemeinsam.",
      },
      oneTimePill: `Einmalig ${RECAP_PLUS_PRICE_LABEL} · Kein Abo`,
      allIncludedNote: "Alle 4 Extras sofort gemeinsam freigeschaltet (YouTube & Spotify):",
      emailLabel: "E-Mail für Beleg & Wiederherstellung",
      emailHint: "Nur für Kaufbeleg und 6-stellige Wiederherstellungscodes – kein Marketing, nicht mit deinem Verlauf verknüpft.",
      emailPlaceholder: "du@beispiel.de",
      emailError: "Bitte gib eine gültige E-Mail-Adresse ein.",
      checkoutEmailNote: "Sofortige Freischaltung nach Zahlung · Beleg & 30-Tage-Code gehen an deine Checkout-E-Mail.",
      checkoutCta: `Sofort freischalten — ${RECAP_PLUS_PRICE_LABEL}`,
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
      titleYoutube: "Was die KI über deine YouTube-Gewohnheiten denkt",
      titleSpotify: "Was die KI über deine Hörgewohnheiten denkt",
      privacyPill: "Datei bleibt 100 % lokal · sendet nur anonymisierte Top-12-Werte",
      defaultTitle: "Personalisierter KI-Roast & Diagnose",
      plusActiveTag: "RECAP PLUS AKTIV",
      freeTeaserTag: "GRATIS SAVAGE-TEASER",
      poweredBy: "Basierend auf Top-Creatorn, Wiederholungen & Spitzenzeit ({period})",
      previewCta: "Gratis KI-Vorschau laden",
      previewLoading: "Roast wird erstellt…",
      fullCta: "Vollständige KI-Diagnose erstellen",
      fullLoading: "Diagnose wird erstellt…",
      freeTeaserPrefix: "Savage-Teaser",
      unlockPunchlineLabel: "Pointe + alle 4 Kapitel freischalten →",
      receiptPreviewTitle: "Thermobon-Karte",
      receiptPreviewSub: "Mit KI-Urteil gestempelt · zum Freischalten tippen",
      reroll: "Neu erstellen",
      receiptStamp: "BON-STEMPEL",
      tones: { savage: "Savage Roast", therapist: "Therapeut", hype: "Awards-Hype" },
      lockedChaptersTitle: "Vollständige 4-Kapitel-Diagnose & 3 Töne",
      unlockChapterCta: "Alle 4 Kapitel & 3 Töne freischalten →",
      chapterPreviewTitles: [
        "Creator-Fixierungs-Analyse",
        "Spätabend- & Spitzenzeit-Schleife",
        "Dauerschleifen-Forensik",
        "Verhaltens-Rezept für 2027",
      ],
      stampReceiptBtn: "Auf Bon-Karte stempeln",
      exportVideoBtn: "9:16 Video exportieren",
      exportCsvBtn: "CSV exportieren",
      writingFullPrefix: "Erstelle vollständige",
      prescriptionTitle: "2027-Rezept",
      upgradePill: `Einmal kaufen · ${RECAP_PLUS_PRICE_LABEL} Kaffeepreis · Kein Abo, sofortiger Export`,
      upgradeCta: `Vollen Roast + alle 4 Extras freischalten — ${RECAP_PLUS_PRICE_LABEL}`,
      restoreLink: "Bereits gekauft? Per E-Mail wiederherstellen",
      browserSavedNote: "Sofort aktiv · dein Dashboard bleibt im Browser erhalten",
      unlockedToast: "Recap Plus aktiviert! Vollständige KI-Diagnose wird erstellt…",
    },
    video: {
      eyebrow: "9:16 ANIMIERTES STORY-VIDEO · 3 VORLAGEN",
      title: "Vertikales Story-Video für Reels, TikTok & Shorts exportieren",
      silentBadge: "Stummes 9:16-Video (MP4 / WebM)",
      livePreviewBadge: "9:16 LIVE-VORSCHAU",
      pausePreviewLabel: "Videovorschau pausieren",
      playPreviewLabel: "Videovorschau abspielen",
      includeThumbnails: "Video-Vorschaubilder einbeziehen",
      hideWatermark: "Wasserzeichen ausblenden",
      exportCtaPrefix: "9:16 Video exportieren",
      unlockCtaPrefix: "9:16 Video freischalten →",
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
      unlockHistory: "Vollständige Verlaufs-CSV freischalten →",
      savedHistory: "Verlaufs-CSV gespeichert",
      downloadSummary: "Zusammenfassungs-CSV laden",
      unlockSummary: "Zusammenfassungs-CSV freischalten →",
      savedSummary: "Zusammenfassung gespeichert",
      bundleHint: `Einmalig ${RECAP_PLUS_PRICE_LABEL} (kein Abo) – schaltet beide CSVs sowie KI-Diagnose, 9:16-Videos & saubere Karten frei.`,
    },
    shareCard: {
      unlockToExport: "PNG ohne Wasserzeichen →",
      unlockReceiptCta: "Thermobon-PNG freischalten →",
      previewEnabledHint: `Live-Vorschau – einmalig ${RECAP_PLUS_PRICE_LABEL} (kein Abo) schaltet Bon- & saubere PNGs sowie KI-Roast, 9:16-Videos & CSV frei.`,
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
        "Tous les graphiques, filtres, Story Recap et cartes de base sont gratuits et locaux dans votre navigateur, sans compte. Débloquez Plus une seule fois au prix d’un café pour le pack créatif & export.",
      freeTag: "Toujours gratuit",
      freeTitle: "Analyse principale",
      freePrice: "$0",
      freeSub: "Sans compte, sans abonnement, 100 % local",
      freeItems: [
        "Analyse locale illimitée de vos fichiers YouTube & Spotify",
        "Tous les graphiques, classements, séries et filtres par année",
        "Lecture interactive du Story Recap en 6 slides",
        "3 cartes ADN personnalisables (Poster, Ticket, Cover PNG)",
        "Aperçu instantané du Roast IA en 2 lignes",
      ],
      plusTag: "Déblocage unique",
      plusTitle: "Recap Plus",
      plusPrice: RECAP_PLUS_PRICE_LABEL,
      plusSub: "Achat unique · Prix d’un café · Sans abonnement · Export immédiat",
      plusItems: [
        "Diagnostic IA complet en 4 chapitres et 3 tons (usage raisonnable)",
        "3 vidéos Story verticales 9:16 animées (MP4 / WebM)",
        "Carte Ticket thermique avec tampon IA + PNG sans filigrane",
        "Exports CSV nettoyés (Historique complet + Classements)",
        "Valable sur YouTube & Spotify + restauration par e-mail pendant 30 jours",
      ],
      plusNote: "Payez une fois, exportez tout de suite — aucun abonnement ni renouvellement automatique.",
    },
    modal: {
      closeLabel: "Fermer la fenêtre Recap Plus",
      eyebrow: "RECAP PLUS · ACHAT UNIQUE",
      upgradeTitle: `Achat unique · Déblocage à ${RECAP_PLUS_PRICE_LABEL}`,
      upgradeSubtitle: "Sans abonnement ni renouvellement automatique — export immédiat. Inclut 30 jours d’accès sur YouTube et Spotify.",
      activeTitle: "Votre accès Recap Plus est actif",
      activeSubtitle: "Les 4 fonctions Plus sont débloquées sur YouTube et Spotify dans ce navigateur.",
      restoreTitle: "Restaurer votre pass Recap Plus",
      restoreSubtitle: "Saisissez l’adresse e-mail utilisée lors de l’achat pour recevoir un code à 6 chiffres et débloquer ici même.",
      contextLabel: {
        ai_roast: "Débloque aussi les vidéos Story 9:16, les PNG Ticket/sans filigrane et les exports CSV.",
        story_video: "Débloque aussi le diagnostic IA 3 tons, les PNG Ticket/sans filigrane et les exports CSV.",
        receipt_card: "Débloque aussi le diagnostic IA 3 tons, les vidéos Story 9:16 et les exports CSV.",
        csv_export: "Débloque aussi le diagnostic IA 3 tons, les vidéos Story 9:16 et les cartes sans filigrane.",
        general: "L’analyse principale reste gratuite. Un seul achat au prix d’un café débloque les 4 outils.",
      },
      oneTimePill: `Achat unique · ${RECAP_PLUS_PRICE_LABEL} · Sans abonnement`,
      allIncludedNote: "Les 4 avantages débloqués immédiatement ensemble (YouTube & Spotify) :",
      emailLabel: "E-mail pour le reçu et la restauration",
      emailHint: "Utilisé uniquement pour le reçu et le code de restauration — aucun marketing, jamais lié à votre historique.",
      emailPlaceholder: "vous@exemple.com",
      emailError: "Saisissez une adresse e-mail valide (ex. vous@exemple.com).",
      checkoutEmailNote: "Activation immédiate après paiement · reçu et code 30 jours envoyés à l’e-mail du paiement.",
      checkoutCta: `Débloquer maintenant — ${RECAP_PLUS_PRICE_LABEL}`,
      checkoutBusy: "Préparation du paiement…",
      verifyPendingCta: "J’ai payé — Vérifier et débloquer",
      verifyingPending: "Vérification en cours…",
      reopenCheckout: "Rouvrir l’onglet de paiement",
      popupHint: "Paiement ouvert dans un nouvel onglet. Une fois réglé, cliquez sur Vérifier et débloquer.",
      switchToRestore: "Déjà acheté ? Restaurer par e-mail",
      switchToUpgrade: "← Retour aux détails",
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
      titleYoutube: "Ce que l’IA pense de vos habitudes YouTube",
      titleSpotify: "Ce que l’IA pense de vos habitudes d’écoute",
      privacyPill: "Fichier 100 % local · seul le top 12 anonymisé est envoyé",
      defaultTitle: "Roast IA & Diagnostic personnalisé",
      plusActiveTag: "RECAP PLUS ACTIF",
      freeTeaserTag: "APERÇU GRATUIT",
      poweredBy: "Basé sur vos tops, écoutes répétées et heure de pic ({period})",
      previewCta: "Générer l’aperçu IA gratuit",
      previewLoading: "Analyse en cours…",
      fullCta: "Générer le diagnostic IA complet",
      fullLoading: "Génération en cours…",
      freeTeaserPrefix: "Teaser piquant",
      unlockPunchlineLabel: "Débloquer la chute + 4 chapitres →",
      receiptPreviewTitle: "Carte Ticket Thermique",
      receiptPreviewSub: "Tamponnée avec votre verdict IA · toucher pour débloquer",
      reroll: "Régénérer",
      receiptStamp: "TAMPON TICKET",
      tones: { savage: "Roast piquant", therapist: "Psy", hype: "Cérémonie" },
      lockedChaptersTitle: "Diagnostic complet en 4 chapitres & 3 tons",
      unlockChapterCta: "Débloquer les 4 chapitres & 3 tons →",
      chapterPreviewTitles: [
        "Audit de fixation créateur",
        "Boucle nocturne & heure de pic",
        "Analyse des replays refuges",
        "Ordonnance comportementale 2027",
      ],
      stampReceiptBtn: "Tamponner sur le Ticket",
      exportVideoBtn: "Exporter vidéo 9:16",
      exportCsvBtn: "Exporter CSV",
      writingFullPrefix: "Rédaction du diagnostic",
      prescriptionTitle: "Ordonnance 2027",
      upgradePill: `Achat unique · ${RECAP_PLUS_PRICE_LABEL} au prix d’un café · Sans abonnement, export immédiat`,
      upgradeCta: `Débloquer le Roast complet + 4 avantages — ${RECAP_PLUS_PRICE_LABEL}`,
      restoreLink: "Déjà acheté ? Restaurer par e-mail",
      browserSavedNote: "Activation immédiate · votre tableau reste enregistré dans ce navigateur",
      unlockedToast: "Recap Plus activé ! Génération de votre diagnostic complet…",
    },
    video: {
      eyebrow: "VIDÉO STORY 9:16 ANIMÉE · 3 MODÈLES",
      title: "Exportez une vidéo Story verticale pour Reels, TikTok & Shorts",
      silentBadge: "Vidéo 9:16 muette (MP4 / WebM)",
      livePreviewBadge: "APERÇU 9:16 EN DIRECT",
      pausePreviewLabel: "Mettre l’aperçu en pause",
      playPreviewLabel: "Lire l’aperçu vidéo",
      includeThumbnails: "Inclure les miniatures vidéo",
      hideWatermark: "Masquer le filigrane",
      exportCtaPrefix: "Exporter vidéo 9:16",
      unlockCtaPrefix: "Débloquer la vidéo 9:16 →",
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
      unlockHistory: "Débloquer le CSV historique complet →",
      savedHistory: "CSV historique enregistré",
      downloadSummary: "Télécharger le CSV résumé",
      unlockSummary: "Débloquer le CSV résumé →",
      savedSummary: "CSV résumé enregistré",
      bundleHint: `Achat unique (${RECAP_PLUS_PRICE_LABEL}, sans abonnement) — débloque les 2 CSV ainsi que l’IA, les vidéos 9:16 et les PNG sans filigrane.`,
    },
    shareCard: {
      unlockToExport: "Débloquer PNG sans filigrane →",
      unlockReceiptCta: "Débloquer le Ticket PNG →",
      previewEnabledHint: `Aperçu en direct — achat unique (${RECAP_PLUS_PRICE_LABEL}, sans abonnement) pour exporter Ticket/sans filigrane, IA, vidéos 9:16 & CSV.`,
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
        "Todos los gráficos, filtros, Story Recap y tarjetas base funcionan gratis y en privado en tu navegador, sin cuenta. Desbloquea Plus con un pago único a precio de café si quieres el kit completo.",
      freeTag: "Siempre gratis",
      freeTitle: "Analizador Base",
      freePrice: "$0",
      freeSub: "Sin cuenta, sin suscripción, 100 % local",
      freeItems: [
        "Análisis local ilimitado de archivos de YouTube y Spotify",
        "Todos los gráficos, rankings, rachas y filtros por año",
        "Story Recap interactivo de 6 diapositivas",
        "3 tarjetas ADN personalizables (Poster, Ticket, Cover PNG)",
        "Avance instantáneo del Roast IA de 2 líneas",
      ],
      plusTag: "Pago único",
      plusTitle: "Recap Plus",
      plusPrice: RECAP_PLUS_PRICE_LABEL,
      plusSub: "Compra una vez · Precio de café · Sin suscripción · Exportación al instante",
      plusItems: [
        "Diagnóstico IA completo de 4 capítulos en 3 tonos (uso razonable)",
        "3 plantillas animadas de video Story 9:16 (MP4 / WebM)",
        "Tarjeta Recibo térmico con sello IA + PNGs sin marca de agua",
        "Exportación CSV del historial limpio y resumen de rankings",
        "Válido en YouTube y Spotify + restauración por correo durante 30 días",
      ],
      plusNote: "Paga una sola vez y exporta al instante — sin suscripción ni renovación automática.",
    },
    modal: {
      closeLabel: "Cerrar ventana de Recap Plus",
      eyebrow: "RECAP PLUS · PAGO ÚNICO",
      upgradeTitle: `Compra única · Desbloqueo por ${RECAP_PLUS_PRICE_LABEL}`,
      upgradeSubtitle: "Sin suscripción ni renovación automática — exporta al instante. Incluye 30 días de acceso en YouTube y Spotify.",
      activeTitle: "Tu acceso Recap Plus está activo",
      activeSubtitle: "Las 4 funciones Plus están activas para YouTube y Spotify en este navegador.",
      restoreTitle: "Restaurar tu pase Recap Plus",
      restoreSubtitle: "Ingresa el correo usado en tu compra. Te enviaremos un código de 6 dígitos para activar aquí mismo.",
      contextLabel: {
        ai_roast: "También incluye videos Story 9:16, tarjetas Recibo/sin marca de agua y exportación CSV.",
        story_video: "También incluye diagnóstico IA en 3 tonos, tarjetas Recibo/sin marca de agua y CSV.",
        receipt_card: "También incluye diagnóstico IA en 3 tonos, videos Story 9:16 y exportación CSV.",
        csv_export: "También incluye diagnóstico IA en 3 tonos, videos Story 9:16 y tarjetas sin marca de agua.",
        general: "El análisis principal siempre es gratis. Un pago único a precio de café desbloquea los 4 extras.",
      },
      oneTimePill: `Pago único · ${RECAP_PLUS_PRICE_LABEL} · Sin suscripción`,
      allIncludedNote: "Los 4 extras desbloqueados al instante juntos (YouTube y Spotify):",
      emailLabel: "Correo para recibo y restauración",
      emailHint: "Solo se usa para enviar tu recibo y códigos de 6 dígitos — cero spam y nunca ligado a tu historial.",
      emailPlaceholder: "tu@ejemplo.com",
      emailError: "Ingresa un correo válido como tu@ejemplo.com.",
      checkoutEmailNote: "Desbloqueo inmediato tras pagar · recibo y código de 30 días enviados al correo del pago.",
      checkoutCta: `Desbloquear al instante — ${RECAP_PLUS_PRICE_LABEL}`,
      checkoutBusy: "Preparando pago…",
      verifyPendingCta: "Ya pagué — Verificar y desbloquear",
      verifyingPending: "Verificando pago…",
      reopenCheckout: "Reabrir pestaña de pago",
      popupHint: "El pago se abrió en otra pestaña. Al terminar, pulsa Verificar y desbloquear.",
      switchToRestore: "¿Ya compraste? Restaurar por correo",
      switchToUpgrade: "← Volver a los detalles",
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
      titleYoutube: "Lo que la IA opina de tus hábitos en YouTube",
      titleSpotify: "Lo que la IA opina de tus hábitos musicales",
      privacyPill: "Archivo 100 % local · solo envía el top 12 anonimizado",
      defaultTitle: "Roast IA y Diagnóstico Personalizado",
      plusActiveTag: "RECAP PLUS ACTIVO",
      freeTeaserTag: "AVANCE ÁCIDO GRATIS",
      poweredBy: "Generado con tus favoritos, repeticiones y hora pico ({period})",
      previewCta: "Generar avance IA gratis",
      previewLoading: "Analizando tus hábitos…",
      fullCta: "Generar diagnóstico IA completo",
      fullLoading: "Generando diagnóstico…",
      freeTeaserPrefix: "Avance ácido",
      unlockPunchlineLabel: "Desbloquear remate + 4 capítulos →",
      receiptPreviewTitle: "Tarjeta Recibo Térmico",
      receiptPreviewSub: "Con tu veredicto IA · toca para desbloquear PNG",
      reroll: "Regenerar",
      receiptStamp: "SELLO DE RECIBO",
      tones: { savage: "Roast ácido", therapist: "Terapeuta", hype: "Gala de premios" },
      lockedChaptersTitle: "Diagnóstico completo de 4 capítulos y 3 tonos",
      unlockChapterCta: "Desbloquear los 4 capítulos y 3 tonos →",
      chapterPreviewTitles: [
        "Auditoría de obsesión creadora",
        "Bucle nocturno y hora pico",
        "Forense de repeticiones",
        "Receta de hábitos para 2027",
      ],
      stampReceiptBtn: "Estampar en Recibo",
      exportVideoBtn: "Exportar video 9:16",
      exportCsvBtn: "Exportar CSV",
      writingFullPrefix: "Escribiendo tu diagnóstico",
      prescriptionTitle: "Receta para 2027",
      upgradePill: `Compra única · ${RECAP_PLUS_PRICE_LABEL} a precio de café · Sin suscripción, exportación inmediata`,
      upgradeCta: `Desbloquear Roast completo + 4 extras — ${RECAP_PLUS_PRICE_LABEL}`,
      restoreLink: "¿Ya compraste? Restaurar por correo",
      browserSavedNote: "Desbloqueo instantáneo · tu panel sigue guardado en este navegador",
      unlockedToast: "¡Recap Plus activo! Generando tu diagnóstico IA completo…",
    },
    video: {
      eyebrow: "VIDEO STORY 9:16 ANIMADO · 3 PLANTILLAS",
      title: "Exporta un video Story vertical para Reels, TikTok y Shorts",
      silentBadge: "Video 9:16 sin audio (MP4 / WebM)",
      livePreviewBadge: "VISTA PREVIA 9:16",
      pausePreviewLabel: "Pausar vista previa",
      playPreviewLabel: "Reproducir vista previa",
      includeThumbnails: "Incluir miniaturas de video",
      hideWatermark: "Ocultar marca de agua",
      exportCtaPrefix: "Exportar video 9:16",
      unlockCtaPrefix: "Desbloquear video 9:16 →",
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
      unlockHistory: "Desbloquear CSV de historial limpio →",
      savedHistory: "CSV de historial guardado",
      downloadSummary: "Descargar CSV de resumen",
      unlockSummary: "Desbloquear CSV de resumen →",
      savedSummary: "CSV resumen guardado",
      bundleHint: `Pago único (${RECAP_PLUS_PRICE_LABEL}, sin suscripción) — incluye ambos CSV además de IA, videos 9:16 y tarjetas limpias.`,
    },
    shareCard: {
      unlockToExport: "Desbloquear PNG limpio →",
      unlockReceiptCta: "Desbloquear Recibo PNG →",
      previewEnabledHint: `Vista previa en vivo — pago único (${RECAP_PLUS_PRICE_LABEL}, sin suscripción) para exportar Recibo/PNG limpio, IA, videos 9:16 y CSV.`,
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
      title: "基本分析はずっと無料。Recap Plus は必要な方だけの買い切りオプションです。",
      subtitle:
        "グラフ、絞り込み、6スライドのストーリー再生、基本シェアカードはすべてログイン不要・ブラウザ完結で無料です。動画書き出しやAI詳細診断を使いたい場合だけ、コーヒー1杯分の買い切りで解放できます。",
      freeTag: "ずっと無料",
      freeTitle: "基本アナライザー",
      freePrice: "$0",
      freeSub: "登録不要・サブスクなし・100%ローカル処理",
      freeItems: [
        "YouTube・Spotify 履歴ファイルの無制限ローカル解析",
        "すべてのグラフ、ランキング、連続記録、ヒートマップ、年別フィルター",
        "インタラクティブな6スライド Story Recap 再生",
        "カスタマイズ可能な基本DNAカード3種（Poster / Ticket / Cover PNG）",
        "AIローストの2行プレビュー",
      ],
      plusTag: "買い切りアンロック",
      plusTitle: "Recap Plus",
      plusPrice: RECAP_PLUS_PRICE_LABEL,
      plusSub: "1回買い切り・コーヒー1杯分・サブスクなし・すぐ書き出し可能",
      plusItems: [
        "3トーン切替の4章AI詳細診断（フェアユース上限あり）",
        "縦型9:16ストーリー動画テンプレート3種（MP4 / WebM）",
        "AIスタンプ付きレシートカード＋透かしなしPNG",
        "クリーン済み全履歴CSV＋サマリーCSV書き出し",
        "YouTube & Spotify 両対応＋30日間メールコードで別端末でも復元",
      ],
      plusNote: "1回の購入ですぐに書き出し可能（自動更新・サブスクなし）。30日間は複数ファイルの再解析にも対応します。",
    },
    modal: {
      closeLabel: "Recap Plus ダイアログを閉じる",
      eyebrow: "RECAP PLUS · 買い切りアンロック",
      upgradeTitle: `1回買い切り · ${RECAP_PLUS_PRICE_LABEL} で即時アンロック`,
      upgradeSubtitle: "サブスク・自動更新なし。購入後すぐに動画・カード・AI診断を書き出せます（YouTube・Spotify両対応、30日間復元可）。",
      activeTitle: "Recap Plus が有効です",
      activeSubtitle: "このブラウザでYouTube・Spotifyの4つのPlus特典がすべて利用できます。",
      restoreTitle: "Recap Plus パスを復元する",
      restoreSubtitle: "購入時のメールアドレスを入力すると6桁の確認コードが届き、画面を移動せずそのまま復元できます。",
      contextLabel: {
        ai_roast: "AI詳細診断に加え、9:16動画・レシート/透かしなしPNG・CSV書き出しもまとめて解放されます。",
        story_video: "9:16動画に加え、3トーンAI診断・レシート/透かしなしPNG・CSV書き出しもまとめて解放されます。",
        receipt_card: "レシート/透かしなしPNGに加え、3トーンAI診断・9:16動画・CSV書き出しもまとめて解放されます。",
        csv_export: "CSV書き出しに加え、3トーンAI診断・9:16動画・レシート/透かしなしPNGもまとめて解放されます。",
        general: "基本分析はずっと無料です。コーヒー1杯分の買い切りで4つの特典がすべて同時に解放されます。",
      },
      oneTimePill: `1回買い切り · ${RECAP_PLUS_PRICE_LABEL} · サブスクなし`,
      allIncludedNote: "1回のアンロックですべて同時に解放されます（YouTube & Spotify）：",
      emailLabel: "領収書・パス復元用メールアドレス",
      emailHint: "領収書と6桁復元コードの送信のみに使用します。宣伝メールは送らず、視聴履歴とも紐づけません。",
      emailPlaceholder: "you@example.com",
      emailError: "有効なメールアドレスを入力してください。",
      checkoutEmailNote: "決済後すぐに解放 · 領収書と30日間復元コードは決済時のメールに届きます。",
      checkoutCta: `今すぐ解放する — ${RECAP_PLUS_PRICE_LABEL}`,
      checkoutBusy: "決済画面を準備中…",
      verifyPendingCta: "支払い完了 — 確認して解放する",
      verifyingPending: "支払い状況を確認中…",
      reopenCheckout: "決済タブをもう一度開く",
      popupHint: "新しいタブで決済画面が開きました。完了後、下の「確認して解放する」を押してください。",
      switchToRestore: "購入済みの方はこちら（メールで復元）",
      switchToUpgrade: "← 特典内容に戻る",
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
      titleYoutube: "AIによるあなたのYouTube視聴習慣ロースト",
      titleSpotify: "AIによるあなたのリスニング習慣ロースト",
      privacyPill: "元ファイルは100%端末内 · 匿名化された上位12件の集計のみ送信",
      defaultTitle: "パーソナライズ AIロースト＆診断",
      plusActiveTag: "RECAP PLUS 有効",
      freeTeaserTag: "無料辛口プレビュー",
      poweredBy: "{period} の上位チャンネル・リピート・ピーク時間帯から生成",
      previewCta: "無料AIプレビューを表示",
      previewLoading: "診断を作成中…",
      fullCta: "AI詳細診断を生成する",
      fullLoading: "詳細診断を生成中…",
      freeTeaserPrefix: "辛口プレビュー",
      unlockPunchlineLabel: "オチの続き＋全4章を解放 →",
      receiptPreviewTitle: "レシート風シェアカード",
      receiptPreviewSub: "AI総評スタンプ入り · タップでPNG解放",
      reroll: "再生成",
      receiptStamp: "レシート総評",
      tones: { savage: "辛口ロースト", therapist: "セラピスト", hype: "表彰式ハイプ" },
      lockedChaptersTitle: "全4章の詳細診断＆3つのトーン",
      unlockChapterCta: "全4章の診断＆3トーンを解放 →",
      chapterPreviewTitles: [
        "推しチャンネル依存度チェック",
        "深夜＆ピーク時間帯ループ分析",
        "鬼リピート動画の深層心理",
        "2027年への行動処方箋",
      ],
      stampReceiptBtn: "レシートカードに押印",
      exportVideoBtn: "9:16 動画を書き出す",
      exportCsvBtn: "CSVを書き出す",
      writingFullPrefix: "詳細診断を作成中：",
      prescriptionTitle: "2027年への処方箋",
      upgradePill: `1回買い切り · ${RECAP_PLUS_PRICE_LABEL}（サブスクなし・購入後すぐ書き出し可能）`,
      upgradeCta: `AI全文＋全4特典を解放 — ${RECAP_PLUS_PRICE_LABEL}`,
      restoreLink: "購入済みの方はメールで復元",
      browserSavedNote: "即時解放 · このブラウザに現在の集計が保持されます",
      unlockedToast: "Recap Plus が有効になりました！AI詳細診断を生成しています…",
    },
    video: {
      eyebrow: "9:16 アニメーション動画 · 3テンプレート",
      title: "Reels・TikTok・Shorts 向けの縦型ストーリー動画を書き出す",
      silentBadge: "無音 9:16 動画 (MP4 / WebM)",
      livePreviewBadge: "9:16 ライブプレビュー",
      pausePreviewLabel: "プレビューを一時停止",
      playPreviewLabel: "プレビューを再生",
      includeThumbnails: "動画サムネイルを含める",
      hideWatermark: "透かしを非表示",
      exportCtaPrefix: "9:16 動画を書き出す",
      unlockCtaPrefix: "9:16 動画を解放 →",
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
      unlockHistory: "クリーン全履歴CSVを解放 →",
      savedHistory: "全履歴CSVを保存しました",
      downloadSummary: "ランキング集計CSVをダウンロード",
      unlockSummary: "ランキング集計CSVを解放 →",
      savedSummary: "集計CSVを保存しました",
      bundleHint: `${RECAP_PLUS_PRICE_LABEL} の1回買い切り（サブスクなし）でCSV2種・AI詳細診断・9:16動画・透かしなしカードがすべて解放されます。`,
    },
    shareCard: {
      unlockToExport: "透かしなしPNGを解放 →",
      unlockReceiptCta: "レシートPNGを解放 →",
      previewEnabledHint: `ライブプレビュー中 — 1回買い切り (${RECAP_PLUS_PRICE_LABEL}・サブスクなし) でレシート・透かしなしPNG、AI診断、9:16動画、CSVがすべて解放されます。`,
      previewBadge: "RECAP PLUS プレビュー",
      hideWatermark: "透かしを非表示",
      plusStyleLabel: "Plus限定",
    },
  },
}

export function getRecapPlusCopy(locale: Locale = "en"): RecapPlusCopy {
  return COPY[locale] ?? COPY.en
}

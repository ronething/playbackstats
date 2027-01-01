import type { Locale } from "./i18n.ts"
import { RECAP_PLUS_PRICE_LABEL } from "./recap-plus-config.ts"

export type PlusFeatureSource =
  | "ai_roast"
  | "story_video"
  | "receipt_card"
  | "circle_studio"
  | "csv_export"
  | "top_rankings"
  | "general"

export interface PlusPreviewRankItem {
  rank: number
  prefix: string
  rest: string
  meta?: string
}

export interface PlusUpgradeRequest {
  previewCardUrl?: string | null
  previewItems?: readonly PlusPreviewRankItem[] | null
  contextHighlight?: string | null
  freeDownloadFallback?: (() => void) | null
}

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
    pricingCta?: string
    plusNote: string
  }
  modal: {
    closeLabel: string
    eyebrow: string
    upgradeTitle: string
    upgradeSubtitle: string
    upgradeSubtitleCompact: string
    sourceTitle: Record<PlusFeatureSource, string>
    sourceCta: Record<PlusFeatureSource, string>
    includedHeading: string
    compactPerks: readonly [string, string, string, string]
    highlightTemplates: {
      rankings: string
      roastVerdict: string
      video: string
      csv: string
      card: string
    }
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
    sampleNoticeTitle: string
    sampleNoticeBody: string
    sampleUploadCta: string
    sampleContinueCheckoutCta: string
    freeDownloadCta: string
    cancelledNotice: string
    paymentMethodsNote: string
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
    includeAlbumCovers: string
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
    unlockStyleCta: string
    previewEnabledHint: string
    previewBadge: string
    hideWatermark: string
    plusStyleLabel: string
    collageYoutubeLabel: string
    collageSpotifyLabel: string
    brightnessLabel: string
    blurLabel: string
    postDownloadSaved: string
    postDownloadPrompt: string
    tryReceiptBtn: string
    tryCollageBtn: string
  }
  rankings: {
    eyebrow: string
    titleYoutube: string
    titleSpotify: string
    subtitle: string
    searchPlaceholderYoutube: string
    searchPlaceholderSpotify: string
    channelsTab: string
    videosTab: string
    artistsTab: string
    tracksTab: string
    lockedMatchBanner: string
    lockedNoMatchBanner: string
    unlockVaultCta: string
    firstWatchedPrefix: string
    lastWatchedPrefix: string
    showMoreLabel: string
  }
}

const COPY: Record<Locale, RecapPlusCopy> = {
  en: {
    badgeIdle: `Recap Plus · ${RECAP_PLUS_PRICE_LABEL}`,
    badgeActive: "Recap Plus Active",
    perks: [
      "Full 4-chapter AI diagnosis in 3 tones (Savage, Therapist, Awards Hype; fair-use limits apply)",
      "9:16 Story Circles, Paper/Vinyl/Acid themes, Top 50 orbit + clean Ticket/Cover/Receipt PNGs",
      "Top 100 full rankings + instant channel, video & artist history search with first-watched dates",
      "3 animated 9:16 Story Recap videos (silent for Reels/TikTok audio) + dual cleaned CSV exports",
    ],
    pricingSection: {
      eyebrow: "Simple & transparent",
      title: "Core analysis is free forever. Recap Plus is optional.",
      subtitle:
        "Every chart, filter, Top 10 ranking, Story Recap, and base Poster card works free and privately in your browser—no login required. Unlock Plus once at coffee price if you want clean exports, deep Top 100 search & the full creative kit.",
      freeTag: "Always free",
      freeTitle: "Core Analyzer",
      freePrice: "$0",
      freeSub: "No account, no subscription, 100% local",
      freeItems: [
        "Unlimited local file parsing in your browser across all 5 analyzers",
        "Core charts, Top 10 rankings, streaks, heatmaps & year filters",
        "Interactive Story Recap playback",
        "Base DNA Poster share card (with playbackstats.com badge)",
        "Instant 2-line AI Roast teaser preview",
      ],
      plusTag: "One-Time Unlock",
      plusTitle: "Recap Plus",
      plusPrice: RECAP_PLUS_PRICE_LABEL,
      plusSub: "Buy once · Coffee-price unlock · No subscription · Instant export",
      plusItems: [
        "9:16 Story Circles + Paper, Vinyl & Acid collector themes + Top 50 orbit (watermark-free)",
        "Clean DNA cards (Ticket, Cover & Thermal Receipt) + Top-Videos Collage & custom photo backdrops",
        "Top 100 full rankings + instant search across any channel, video or artist",
        "Full 4-chapter AI diagnosis in 3 tones (fair-use limits apply)",
        "3 animated 9:16 Story videos + dual cleaned CSV exports (30-day restore)",
      ],
      pricingCta: "Upload history above to preview & unlock →",
      plusNote:
        "Buy once, export immediately — no subscription or auto-renewal. Also stays active for 30 days across multiple uploads and devices.",
    },
    modal: {
      closeLabel: "Close Recap Plus dialog",
      eyebrow: "RECAP PLUS · ONE-TIME UNLOCK",
      upgradeTitle: `Buy once · ${RECAP_PLUS_PRICE_LABEL} Coffee-Price Unlock`,
      upgradeSubtitle:
        "No subscription, no auto-renewal — unlock clean HD exports, Top 100 search & full AI diagnosis immediately across all 5 analyzers.",
      upgradeSubtitleCompact: "One-time unlock · No subscription · Works across all 5 analyzers",
      sourceTitle: {
        ai_roast: "Unlock your full 4-chapter AI Roast",
        story_video: "Export your 9:16 Story Video",
        receipt_card: "Export Clean HD & Plus Share Cards",
        circle_studio: "Unlock 9:16 Story & Collector Circle Themes",
        csv_export: "Export Cleaned CSV Spreadsheets",
        top_rankings: "Unlock Ranks #11–#100 & Full Search",
        general: `Unlock Recap Plus — ${RECAP_PLUS_PRICE_LABEL} once`,
      },
      sourceCta: {
        ai_roast: `Unlock Full Roast + Plus — ${RECAP_PLUS_PRICE_LABEL}`,
        story_video: `Unlock 9:16 Video + Plus — ${RECAP_PLUS_PRICE_LABEL}`,
        receipt_card: `Unlock Clean Cards + Plus — ${RECAP_PLUS_PRICE_LABEL}`,
        circle_studio: `Unlock Circle Plus — ${RECAP_PLUS_PRICE_LABEL}`,
        csv_export: `Unlock CSV Exports + Plus — ${RECAP_PLUS_PRICE_LABEL}`,
        top_rankings: `Unlock Top 100 + Plus — ${RECAP_PLUS_PRICE_LABEL}`,
        general: `Instant Unlock — ${RECAP_PLUS_PRICE_LABEL}`,
      },
      includedHeading: "Also unlocked together (30-day email restore):",
      compactPerks: [
        "Full 4-chapter AI Roast in 3 tones (Savage, Therapist, Hype)",
        "9:16 Story Circles, Paper/Vinyl/Acid themes, Top 50 orbit & clean PNGs",
        "Top 100 full rankings & instant search across your history",
        "3 animated 9:16 Story videos + Ticket/Receipt cards + cleaned CSVs",
      ],
      highlightTemplates: {
        rankings: "Ranks #11–#{max} & full search ready across {total} archived entries.",
        roastVerdict: "“{verdict}” — unlock all 4 chapters & 3 tones.",
        video: "{template} · 1080×1920 silent 9:16 video ready for Reels, TikTok & Shorts.",
        csv: "{rows} rows ({cols} columns) ready in UTF-8 CSV.",
        card: "{style} ready to export as a clean watermark-free HD PNG.",
      },
      activeTitle: "Your Recap Plus Unlock is active",
      activeSubtitle: "All Plus features are unlocked across YouTube, YouTube Music, Spotify, TikTok, and Apple Music in this browser.",
      restoreTitle: "Restore your Recap Plus Pass",
      restoreSubtitle:
        "Enter the email you used at checkout. We will send a 6-digit code so you can unlock right here without losing your dashboard.",
      contextLabel: {
        ai_roast: "Unlocking full 3-tone AI diagnosis also includes 9:16 Story Circles, clean cards, Top 100 search, 9:16 videos & CSV exports.",
        story_video: "Unlocking 9:16 Story videos also includes 9:16 Story Circles, clean cards, Top 100 search, full AI diagnosis & CSV exports.",
        receipt_card: "Unlocking clean watermark-free cards, custom/collage backdrops & all 4 styles also includes Circle Plus themes, Top 100 search, AI Roast & 9:16 videos.",
        circle_studio: "Unlocking 9:16 Story Circles, Paper/Vinyl/Acid themes, Top 50 orbit & watermark-free exports also includes Top 100 search, AI Roast, 9:16 videos & CSVs.",
        csv_export: "Unlocking cleaned CSV exports also includes Top 100 search, 9:16 Story Circles, clean cards, full AI diagnosis & 9:16 videos.",
        top_rankings: "Unlocking Top 100 rankings & instant history search also includes 9:16 Story Circles, clean share cards, full AI diagnosis, 9:16 videos & CSVs.",
        general: "Core analysis stays free forever. One coffee-price unlock activates 9:16 Story Circles, collector themes, Top 100 search, AI Roast & all export upgrades together.",
      },
      oneTimePill: `Buy once · ${RECAP_PLUS_PRICE_LABEL} · No subscription`,
      allIncludedNote: "Everything unlocked immediately across all 5 analyzers:",
      emailLabel: "Email for receipt & instant restore",
      emailHint: "Used only to send your receipt and 6-digit restore codes — never marketing, never linked to your history.",
      emailPlaceholder: "you@example.com",
      emailError: "Enter a valid email address like you@example.com.",
      checkoutEmailNote: "Instant unlock after payment · receipt & 30-day restore code go to your checkout email.",
      checkoutCta: `Instant Unlock — ${RECAP_PLUS_PRICE_LABEL}`,
      checkoutBusy: "Preparing checkout…",
      sampleNoticeTitle: "Viewing demo data",
      sampleNoticeBody: "Upload your own history first to unlock your real stats, or buy the 30-day pass now for this browser.",
      sampleUploadCta: "Upload my history",
      sampleContinueCheckoutCta: `Unlock anyway — ${RECAP_PLUS_PRICE_LABEL}`,
      freeDownloadCta: "Continue with watermarked Poster PNG (Free)",
      cancelledNotice: "Checkout was cancelled — your local dashboard is still right here whenever you are ready.",
      paymentMethodsNote: "Apple Pay · Google Pay · Card · Encrypted one-time checkout",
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
      includeAlbumCovers: "Include album covers",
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
      unlockStyleCta: "Unlock Plus Card →",
      previewEnabledHint: `Live preview — one-time coffee-price unlock (${RECAP_PLUS_PRICE_LABEL}, no subscription) exports clean watermark-free PNGs, custom/collage backdrops, Top 100 search, AI Roast & 9:16 videos.`,
      previewBadge: "RECAP PLUS PREVIEW",
      hideWatermark: "Clean export (remove watermark & header)",
      plusStyleLabel: "Plus style",
      collageYoutubeLabel: "Top Videos Wall",
      collageSpotifyLabel: "Top Artists Wall",
      brightnessLabel: "Backdrop brightness",
      blurLabel: "Backdrop blur",
      postDownloadSaved: "Watermarked Poster PNG saved locally.",
      postDownloadPrompt: "Want it clean without the badge — or try Receipt & Collage?",
      tryReceiptBtn: "Preview Receipt",
      tryCollageBtn: "Preview Collage",
    },
    rankings: {
      eyebrow: "DEEP ARCHIVE · TOP 100 & INSTANT SEARCH",
      titleYoutube: "Search any channel or video & explore Ranks #11–#100",
      titleSpotify: "Search any artist or track & explore Ranks #11–#100",
      subtitle: "Find exact play counts, share of history, and your very first watch date across your archive.",
      searchPlaceholderYoutube: "Search any channel or video in your history…",
      searchPlaceholderSpotify: "Search any artist or track in your history…",
      channelsTab: "Channels #11–100",
      videosTab: "Videos #11–100",
      artistsTab: "Artists #11–100",
      tracksTab: "Tracks #11–100",
      lockedMatchBanner: "Found {count} matching entries in your local history — unlock Recap Plus to reveal exact counts & first-watched dates.",
      lockedNoMatchBanner: "No matches in this filtered period — try switching period to All time or unlock Top 100 rankings.",
      unlockVaultCta: "Unlock Top 100 & Full History Search →",
      firstWatchedPrefix: "First:",
      lastWatchedPrefix: "Latest:",
      showMoreLabel: "Show all up to #100",
    },
  },
  de: {
    badgeIdle: `Recap Plus · ${RECAP_PLUS_PRICE_LABEL}`,
    badgeActive: "Recap Plus aktiv",
    perks: [
      "Vollständige 4-Kapitel-KI-Diagnose in 3 Tönen (Savage, Therapeut, Awards-Hype; Fair-Use-Limit)",
      "9:16 Story-Circles, Paper-/Vinyl-/Acid-Stile, Top-50-Orbit & saubere Ticket-/Cover-/Bon-PNGs",
      "Top-100-Rankings + Sofortsuche nach jedem Kanal, Video & Artist inklusive erstem Wiedergabedatum",
      "3 animierte 9:16-Story-Videos (stumm für eigene Reels/TikTok-Musik) + doppelter CSV-Export",
    ],
    pricingSection: {
      eyebrow: "Klar & transparent",
      title: "Die Kernanalyse ist dauerhaft kostenlos. Recap Plus ist optional.",
      subtitle:
        "Alle Diagramme, Filter, Top-10-Rankings, Story Recap und das Basis-Poster laufen kostenlos und privat im Browser – ohne Login. Einmalig zum Kaffeepreis freischalten für saubere Exporte, Top-100-Suche & alle Vorlagen.",
      freeTag: "Dauerhaft kostenlos",
      freeTitle: "Basis-Analyse",
      freePrice: "$0",
      freeSub: "Kein Konto, kein Abo, 100 % lokal",
      freeItems: [
        "Unbegrenzte lokale Analyse aller 5 Plattform-Exporte im Browser",
        "Diagramme, Top-10-Rankings, Serien, Heatmaps & Jahresfilter",
        "Interaktiver Story Recap",
        "Basis-DNA-Poster (mit playbackstats.com-Badge)",
        "Sofortige 2-Zeilen KI-Roast-Vorschau",
      ],
      plusTag: "Einmalig freischalten",
      plusTitle: "Recap Plus",
      plusPrice: RECAP_PLUS_PRICE_LABEL,
      plusSub: "Einmal kaufen · Kaffeepreis · Kein Abo · Sofortiger Export",
      plusItems: [
        "9:16 Story-Circles + Paper-, Vinyl- & Acid-Stile + Top-50-Orbit ohne Wasserzeichen",
        "Saubere DNA-Karten (Ticket, Cover, Thermobon) + Top-Video-Collage & eigene Foto-Hintergründe",
        "Top-100-Rankings + Sofortsuche nach jedem Kanal, Video oder Artist",
        "Vollständige 4-Kapitel-KI-Diagnose in 3 Tönen (Fair-Use-Limit)",
        "3 animierte 9:16-Story-Videos + bereinigter CSV-Export (30 Tage Wiederherstellung)",
      ],
      pricingCta: "Verlauf oben hochladen & Vorschau testen →",
      plusNote: "Einmal zahlen, sofort exportieren — kein Abo, keine Verlängerung. Inklusive 30 Tage Zugriff für weitere Uploads.",
    },
    modal: {
      closeLabel: "Recap-Plus-Fenster schließen",
      eyebrow: "RECAP PLUS · EINMALIGER KAUF",
      upgradeTitle: `Einmal kaufen · ${RECAP_PLUS_PRICE_LABEL} Sofort-Freischaltung`,
      upgradeSubtitle: "Kein Abo, keine automatische Verlängerung — sofort exportieren. Inklusive 30 Tage Zugriff für alle 5 Analyzer.",
      upgradeSubtitleCompact: "Einmalkauf · Kein Abo · Gilt für alle 5 Analyzer",
      sourceTitle: {
        ai_roast: "Volle 4-Kapitel-KI-Diagnose freischalten",
        story_video: "Dein 9:16 Story-Video exportieren",
        receipt_card: "Saubere HD- & Plus-Karten exportieren",
        circle_studio: "9:16 Story & Collector-Circle-Stile freischalten",
        csv_export: "Bereinigte CSV-Tabellen exportieren",
        top_rankings: "Plätze #11–#100 & Vollsuche freischalten",
        general: `Recap Plus einmalig freischalten — ${RECAP_PLUS_PRICE_LABEL}`,
      },
      sourceCta: {
        ai_roast: `KI-Roast + Plus freischalten — ${RECAP_PLUS_PRICE_LABEL}`,
        story_video: `9:16 Video + Plus freischalten — ${RECAP_PLUS_PRICE_LABEL}`,
        receipt_card: `Saubere Karten + Plus — ${RECAP_PLUS_PRICE_LABEL}`,
        circle_studio: `Circle Plus freischalten — ${RECAP_PLUS_PRICE_LABEL}`,
        csv_export: `CSV-Export + Plus freischalten — ${RECAP_PLUS_PRICE_LABEL}`,
        top_rankings: `Top 100 + Plus freischalten — ${RECAP_PLUS_PRICE_LABEL}`,
        general: `Sofort freischalten — ${RECAP_PLUS_PRICE_LABEL}`,
      },
      includedHeading: "Ebenfalls enthalten (30 Tage E-Mail-Wiederherstellung):",
      compactPerks: [
        "Volle 4-Kapitel-KI-Diagnose in 3 Tönen (Savage, Therapeut, Hype)",
        "9:16 Story-Circles, Paper-/Vinyl-/Acid-Stile, Top-50-Orbit & saubere PNGs",
        "Top-100-Rankings & Sofortsuche durch deinen Verlauf",
        "3 animierte 9:16 Story-Videos + Bon-/Ticket-Karten + bereinigte CSVs",
      ],
      highlightTemplates: {
        rankings: "Plätze #11–#{max} & Vollsuche für {total} Einträge bereit.",
        roastVerdict: "„{verdict}“ — alle 4 Kapitel & 3 Töne freischalten.",
        video: "{template} · Stummes 1080×1920 Story-Video für Reels, TikTok & Shorts.",
        csv: "{rows} Zeilen ({cols} Spalten) bereit als UTF-8-CSV.",
        card: "{style} bereit als sauberes HD-PNG ohne Wasserzeichen.",
      },
      activeTitle: "Dein Recap Plus Pass ist aktiv",
      activeSubtitle: "Alle Plus-Funktionen sind für alle 5 Analyzer in diesem Browser freigeschaltet.",
      restoreTitle: "Recap Plus Pass wiederherstellen",
      restoreSubtitle: "Gib die E-Mail-Adresse vom Kauf ein. Wir senden einen 6-stelligen Code zum sofortigen Entsperren direkt hier.",
      contextLabel: {
        ai_roast: "Schaltet neben der 3-Ton-KI-Diagnose auch 9:16 Story-Circles, saubere Karten, Top-100-Suche, 9:16-Videos & CSV frei.",
        story_video: "Schaltet neben 9:16-Videos auch 9:16 Story-Circles, saubere Karten, Top-100-Suche, KI-Diagnose & CSV frei.",
        receipt_card: "Schaltet saubere PNGs ohne Wasserzeichen, Foto-/Collage-Hintergründe, Circle-Stile, Top-100-Suche, KI-Roast & 9:16-Videos frei.",
        circle_studio: "Schaltet 9:16 Story-Circles, Paper-/Vinyl-/Acid-Stile, Top-50-Orbit & saubere PNGs sowie Top-100-Suche, KI-Roast & Videos frei.",
        csv_export: "Schaltet neben CSV-Exporten auch Top-100-Suche, 9:16 Story-Circles, saubere Karten, KI-Diagnose & 9:16-Videos frei.",
        top_rankings: "Schaltet Top-100-Rankings & Verlaufssuche sowie 9:16 Story-Circles, saubere Karten, KI-Diagnose, 9:16-Videos & CSV frei.",
        general: "Die Basis-Analyse bleibt kostenlos. Einmal freischalten aktiviert 9:16 Story-Circles, Collector-Stile, Top-100-Suche, KI-Roast & alle Exporte.",
      },
      oneTimePill: `Einmalig ${RECAP_PLUS_PRICE_LABEL} · Kein Abo`,
      allIncludedNote: "Alle Extras sofort gemeinsam für alle 5 Analyzer freigeschaltet:",
      emailLabel: "E-Mail für Beleg & Wiederherstellung",
      emailHint: "Nur für Kaufbeleg und 6-stellige Wiederherstellungscodes – kein Marketing, nicht mit deinem Verlauf verknüpft.",
      emailPlaceholder: "du@beispiel.de",
      emailError: "Bitte gib eine gültige E-Mail-Adresse ein.",
      checkoutEmailNote: "Sofortige Freischaltung nach Zahlung · Beleg & 30-Tage-Code gehen an deine Checkout-E-Mail.",
      checkoutCta: `Sofort freischalten — ${RECAP_PLUS_PRICE_LABEL}`,
      checkoutBusy: "Kasse wird vorbereitet…",
      sampleNoticeTitle: "Du siehst gerade Beispieldaten",
      sampleNoticeBody: "Lade zuerst deinen eigenen Verlauf hoch, um deine echten Stats freizuschalten – oder hol dir den 30-Tage-Pass jetzt für diesen Browser.",
      sampleUploadCta: "Meinen Verlauf hochladen",
      sampleContinueCheckoutCta: `Trotzdem freischalten — ${RECAP_PLUS_PRICE_LABEL}`,
      freeDownloadCta: "Poster-PNG mit Wasserzeichen kostenlos laden",
      cancelledNotice: "Zahlung abgebrochen – dein lokales Dashboard bleibt hier jederzeit bereit.",
      paymentMethodsNote: "Apple Pay · Google Pay · Karte · Verschlüsselter Einmalkauf",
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
      includeAlbumCovers: "Albumcover einbeziehen",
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
      unlockStyleCta: "Plus-Karte freischalten →",
      previewEnabledHint: `Live-Vorschau – einmalig ${RECAP_PLUS_PRICE_LABEL} (kein Abo) schaltet saubere PNGs, Collage-/Foto-Hintergründe, Top-100-Suche, KI-Roast & 9:16-Videos frei.`,
      previewBadge: "RECAP PLUS VORSCHAU",
      hideWatermark: "Sauberer Export (ohne Wasserzeichen & Header)",
      plusStyleLabel: "Plus-Stil",
      collageYoutubeLabel: "Top-Video-Wand",
      collageSpotifyLabel: "Top-Artist-Wand",
      brightnessLabel: "Hintergrund-Helligkeit",
      blurLabel: "Hintergrund-Unschärfe",
      postDownloadSaved: "Poster-PNG mit Wasserzeichen lokal gespeichert.",
      postDownloadPrompt: "Ohne Badge exportieren — oder Bon- & Collage-Stil testen?",
      tryReceiptBtn: "Bon-Vorschau",
      tryCollageBtn: "Collage testen",
    },
    rankings: {
      eyebrow: "VOLLARCHIV · TOP 100 & SOFORTSUCHE",
      titleYoutube: "Jeden Kanal oder jedes Video suchen & Plätze #11–#100 entdecken",
      titleSpotify: "Jeden Artist oder Track suchen & Plätze #11–#100 entdecken",
      subtitle: "Exakte Aufrufe, Anteil am Verlauf und dein allererstes Wiedergabedatum im Archiv.",
      searchPlaceholderYoutube: "Kanal oder Video im Verlauf suchen…",
      searchPlaceholderSpotify: "Artist oder Track im Verlauf suchen…",
      channelsTab: "Kanäle #11–100",
      videosTab: "Videos #11–100",
      artistsTab: "Artists #11–100",
      tracksTab: "Tracks #11–100",
      lockedMatchBanner: "{count} Treffer in deinem Verlauf gefunden — schalte Recap Plus frei für genaue Zahlen & erstes Datum.",
      lockedNoMatchBanner: "Keine Treffer im aktuellen Zeitraum — wechsle auf Gesamtverlauf oder schalte Top 100 frei.",
      unlockVaultCta: "Top 100 & Vollsuche freischalten →",
      firstWatchedPrefix: "Zuerst:",
      lastWatchedPrefix: "Zuletzt:",
      showMoreLabel: "Alle bis #100 anzeigen",
    },
  },
  fr: {
    badgeIdle: `Recap Plus · ${RECAP_PLUS_PRICE_LABEL}`,
    badgeActive: "Recap Plus actif",
    perks: [
      "Diagnostic IA complet en 4 chapitres et 3 tons (Savage, Psy, Cérémonie ; usage raisonnable)",
      "Cercles Story 9:16, thèmes Paper/Vinyl/Acid, orbite Top 50 & PNG propres Ticket/Cover/Reçu",
      "Classements Top 100 + recherche instantanée par chaîne, vidéo ou artiste avec 1re date",
      "3 vidéos Story 9:16 animées (muettes pour Reels/TikTok) + double export CSV nettoyé",
    ],
    pricingSection: {
      eyebrow: "Simple et transparent",
      title: "L’analyse principale est gratuite à vie. Recap Plus est optionnel.",
      subtitle:
        "Tous les graphiques, filtres, Top 10, Story Recap et le Poster de base sont gratuits et locaux dans votre navigateur, sans compte. Débloquez Plus une seule fois au prix d’un café pour les exports sans filigrane, le Top 100 et le pack créatif.",
      freeTag: "Toujours gratuit",
      freeTitle: "Analyse principale",
      freePrice: "$0",
      freeSub: "Sans compte, sans abonnement, 100 % local",
      freeItems: [
        "Analyse locale illimitée de vos fichiers sur les 5 plateformes",
        "Graphiques, Top 10, séries, heatmaps et filtres par année",
        "Lecture interactive du Story Recap",
        "Carte ADN Poster de base (avec badge playbackstats.com)",
        "Aperçu instantané du Roast IA en 2 lignes",
      ],
      plusTag: "Déblocage unique",
      plusTitle: "Recap Plus",
      plusPrice: RECAP_PLUS_PRICE_LABEL,
      plusSub: "Achat unique · Prix d’un café · Sans abonnement · Export immédiat",
      plusItems: [
        "Cercles Story 9:16 + thèmes Paper, Vinyl & Acid + orbite Top 50 sans filigrane",
        "Cartes ADN propres (Ticket, Cover, Reçu) + Mur Top Vidéos & photo personnalisée",
        "Classements Top 100 + recherche instantanée de chaînes, vidéos ou artistes",
        "Diagnostic IA complet en 4 chapitres et 3 tons (usage raisonnable)",
        "3 vidéos Story 9:16 animées + exports CSV nettoyés (restauration 30 jours)",
      ],
      pricingCta: "Importer mon historique ci-dessus →",
      plusNote: "Payez une fois, exportez tout de suite — aucun abonnement ni renouvellement automatique.",
    },
    modal: {
      closeLabel: "Fermer la fenêtre Recap Plus",
      eyebrow: "RECAP PLUS · ACHAT UNIQUE",
      upgradeTitle: `Achat unique · Déblocage à ${RECAP_PLUS_PRICE_LABEL}`,
      upgradeSubtitle: "Sans abonnement ni renouvellement automatique — export immédiat. Inclut 30 jours d’accès sur les 5 analyseurs.",
      upgradeSubtitleCompact: "Achat unique · Sans abonnement · Valable sur les 5 analyseurs",
      sourceTitle: {
        ai_roast: "Débloquez votre Roast IA en 4 chapitres",
        story_video: "Exportez votre vidéo Story 9:16",
        receipt_card: "Exportez vos cartes HD sans filigrane",
        circle_studio: "Débloquez les Cercles Story 9:16 & thèmes collector",
        csv_export: "Exportez vos feuilles CSV nettoyées",
        top_rankings: "Débloquez le Top #11–#100 & la recherche",
        general: `Débloquer Recap Plus — ${RECAP_PLUS_PRICE_LABEL}`,
      },
      sourceCta: {
        ai_roast: `Débloquer le Roast + Plus — ${RECAP_PLUS_PRICE_LABEL}`,
        story_video: `Débloquer la vidéo 9:16 + Plus — ${RECAP_PLUS_PRICE_LABEL}`,
        receipt_card: `Débloquer les cartes HD + Plus — ${RECAP_PLUS_PRICE_LABEL}`,
        circle_studio: `Débloquer Circle Plus — ${RECAP_PLUS_PRICE_LABEL}`,
        csv_export: `Débloquer les CSV + Plus — ${RECAP_PLUS_PRICE_LABEL}`,
        top_rankings: `Débloquer le Top 100 + Plus — ${RECAP_PLUS_PRICE_LABEL}`,
        general: `Débloquer maintenant — ${RECAP_PLUS_PRICE_LABEL}`,
      },
      includedHeading: "Aussi inclus dans cet achat unique (restauration 30 jours) :",
      compactPerks: [
        "Diagnostic IA complet en 4 chapitres et 3 tons",
        "Cercles Story 9:16, thèmes Paper/Vinyl/Acid, orbite Top 50 & PNG propres",
        "Classements Top 100 & recherche instantanée dans l’historique",
        "3 vidéos Story 9:16 animées + cartes Ticket/Reçu + exports CSV nettoyés",
      ],
      highlightTemplates: {
        rankings: "Rangs #11–#{max} et recherche prêts sur {total} entrées archivées.",
        roastVerdict: "« {verdict} » — débloquez les 4 chapitres et 3 tons.",
        video: "{template} · Vidéo 9:16 1080×1920 prête pour Reels, TikTok et Shorts.",
        csv: "{rows} lignes ({cols} colonnes) prêtes en CSV UTF-8.",
        card: "{style} prêt à exporter en PNG HD sans filigrane.",
      },
      activeTitle: "Votre accès Recap Plus est actif",
      activeSubtitle: "Toutes les fonctions Plus sont débloquées sur les 5 analyseurs dans ce navigateur.",
      restoreTitle: "Restaurer votre pass Recap Plus",
      restoreSubtitle: "Saisissez l’adresse e-mail utilisée lors de l’achat pour recevoir un code à 6 chiffres et débloquer ici même.",
      contextLabel: {
        ai_roast: "Débloque aussi les Cercles Story 9:16, les cartes sans filigrane, la recherche Top 100, les vidéos Story 9:16 et les CSV.",
        story_video: "Débloque aussi les Cercles Story 9:16, les cartes sans filigrane, la recherche Top 100, le diagnostic IA 3 tons et les CSV.",
        receipt_card: "Débloque les PNG sans filigrane, fonds photo/collage, thèmes Circle Plus, recherche Top 100, Roast IA & vidéos 9:16.",
        circle_studio: "Débloque les Cercles Story 9:16, les thèmes Paper/Vinyl/Acid, l’orbite Top 50 sans filigrane + Top 100, Roast IA, vidéos 9:16 & CSV.",
        csv_export: "Débloque aussi la recherche Top 100, les Cercles Story 9:16, les cartes sans filigrane, le diagnostic IA 3 tons et les vidéos 9:16.",
        top_rankings: "Débloque le Top 100 & la recherche complète ainsi que les Cercles Story 9:16, les cartes propres, le diagnostic IA, les vidéos 9:16 et CSV.",
        general: "L’analyse principale reste gratuite. Un seul achat débloque les Cercles Story 9:16, les thèmes collector, le Top 100, le Roast IA et tous les exports.",
      },
      oneTimePill: `Achat unique · ${RECAP_PLUS_PRICE_LABEL} · Sans abonnement`,
      allIncludedNote: "Tous les avantages débloqués immédiatement sur les 5 analyseurs :",
      emailLabel: "E-mail pour le reçu et la restauration",
      emailHint: "Utilisé uniquement pour le reçu et le code de restauration — aucun marketing, jamais lié à votre historique.",
      emailPlaceholder: "vous@exemple.com",
      emailError: "Saisissez une adresse e-mail valide (ex. vous@exemple.com).",
      checkoutEmailNote: "Activation immédiate après paiement · reçu et code 30 jours envoyés à l’e-mail du paiement.",
      checkoutCta: `Débloquer maintenant — ${RECAP_PLUS_PRICE_LABEL}`,
      checkoutBusy: "Préparation du paiement…",
      sampleNoticeTitle: "Vous consultez des données de démonstration",
      sampleNoticeBody: "Importez d’abord votre propre historique pour débloquer vos vraies stats, ou achetez le pass 30 jours dès maintenant pour ce navigateur.",
      sampleUploadCta: "Importer mon historique",
      sampleContinueCheckoutCta: `Débloquer quand même — ${RECAP_PLUS_PRICE_LABEL}`,
      freeDownloadCta: "Télécharger le Poster avec filigrane (Gratuit)",
      cancelledNotice: "Paiement annulé — votre tableau local reste disponible ici quand vous le souhaitez.",
      paymentMethodsNote: "Apple Pay · Google Pay · Carte · Paiement unique chiffré",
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
      includeAlbumCovers: "Inclure les pochettes d’album",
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
      unlockStyleCta: "Débloquer la carte Plus →",
      previewEnabledHint: `Aperçu en direct — achat unique (${RECAP_PLUS_PRICE_LABEL}, sans abonnement) pour exporter PNG propres, fonds collage/photo, Top 100, IA & vidéos 9:16.`,
      previewBadge: "APERÇU RECAP PLUS",
      hideWatermark: "Export propre (sans filigrane ni en-tête)",
      plusStyleLabel: "Style Plus",
      collageYoutubeLabel: "Mur Top Vidéos",
      collageSpotifyLabel: "Mur Top Artistes",
      brightnessLabel: "Luminosité du fond",
      blurLabel: "Flou du fond",
      postDownloadSaved: "Poster PNG avec filigrane enregistré.",
      postDownloadPrompt: "Envie d’une version sans badge ou des styles Ticket & Collage ?",
      tryReceiptBtn: "Voir le Ticket",
      tryCollageBtn: "Voir le Collage",
    },
    rankings: {
      eyebrow: "ARCHIVE COMPLÈTE · TOP 100 & RECHERCHE",
      titleYoutube: "Recherchez n’importe quelle chaîne ou vidéo & explorez #11–#100",
      titleSpotify: "Recherchez n’importe quel artiste ou titre & explorez #11–#100",
      subtitle: "Retrouvez le nombre exact de lectures, la part d’écoute et votre toute première date de lecture.",
      searchPlaceholderYoutube: "Rechercher une chaîne ou une vidéo…",
      searchPlaceholderSpotify: "Rechercher un artiste ou un titre…",
      channelsTab: "Chaînes #11–100",
      videosTab: "Vidéos #11–100",
      artistsTab: "Artistes #11–100",
      tracksTab: "Titres #11–100",
      lockedMatchBanner: "{count} résultats trouvés dans votre historique — débloquez Recap Plus pour voir les chiffres exacts.",
      lockedNoMatchBanner: "Aucun résultat sur cette période — passez sur Tout l’historique ou débloquez le Top 100.",
      unlockVaultCta: "Débloquer le Top 100 & la recherche →",
      firstWatchedPrefix: "1re lecture :",
      lastWatchedPrefix: "Dernière :",
      showMoreLabel: "Afficher jusqu’au #100",
    },
  },
  es: {
    badgeIdle: `Recap Plus · ${RECAP_PLUS_PRICE_LABEL}`,
    badgeActive: "Recap Plus activo",
    perks: [
      "Diagnóstico IA completo de 4 capítulos en 3 tonos (Ácido, Terapeuta, Premios; uso razonable)",
      "Círculos Story 9:16, temas Paper/Vinyl/Acid, órbita Top 50 y PNGs limpios Ticket/Cover/Recibo",
      "Rankings Top 100 + búsqueda instantánea de cualquier canal, video o artista con primera fecha",
      "3 videos Story 9:16 animados (sin audio para Reels/TikTok) + doble exportación CSV limpia",
    ],
    pricingSection: {
      eyebrow: "Claro y transparente",
      title: "El análisis principal es gratis para siempre. Recap Plus es opcional.",
      subtitle:
        "Todos los gráficos, filtros, Top 10, Story Recap y el Poster base funcionan gratis y en privado en tu navegador, sin cuenta. Desbloquea Plus con un pago único para exportaciones sin marca de agua, Top 100 y el kit creativo.",
      freeTag: "Siempre gratis",
      freeTitle: "Analizador Base",
      freePrice: "$0",
      freeSub: "Sin cuenta, sin suscripción, 100 % local",
      freeItems: [
        "Análisis local ilimitado de tus archivos en los 5 analizadores",
        "Gráficos, rankings Top 10, rachas, mapas de calor y filtros por año",
        "Story Recap interactivo",
        "Tarjeta ADN Poster base (con insignia playbackstats.com)",
        "Avance instantáneo del Roast IA de 2 líneas",
      ],
      plusTag: "Pago único",
      plusTitle: "Recap Plus",
      plusPrice: RECAP_PLUS_PRICE_LABEL,
      plusSub: "Compra una vez · Precio de café · Sin suscripción · Exportación al instante",
      plusItems: [
        "Círculos Story 9:16 + temas Paper, Vinyl y Acid + órbita Top 50 sin marca de agua",
        "Tarjetas ADN limpias (Ticket, Cover, Recibo) + Muro Top Videos y foto propia",
        "Rankings Top 100 + búsqueda instantánea de canales, videos o artistas",
        "Diagnóstico IA completo de 4 capítulos en 3 tonos (uso razonable)",
        "3 videos Story 9:16 animados + exportación CSV limpia (restauración 30 días)",
      ],
      pricingCta: "Sube tu historial arriba para probar →",
      plusNote: "Paga una sola vez y exporta al instante — sin suscripción ni renovación automática.",
    },
    modal: {
      closeLabel: "Cerrar ventana de Recap Plus",
      eyebrow: "RECAP PLUS · PAGO ÚNICO",
      upgradeTitle: `Compra única · Desbloqueo por ${RECAP_PLUS_PRICE_LABEL}`,
      upgradeSubtitle: "Sin suscripción ni renovación automática — exporta al instante. Incluye 30 días de acceso en los 5 analizadores.",
      upgradeSubtitleCompact: "Pago único · Sin suscripción · Válido para los 5 analizadores",
      sourceTitle: {
        ai_roast: "Desbloquea tu Roast IA de 4 capítulos",
        story_video: "Exporta tu video Story 9:16",
        receipt_card: "Exporta tarjetas HD sin marca de agua",
        circle_studio: "Desbloquea Círculos Story 9:16 y temas de colección",
        csv_export: "Exporta tus hojas CSV limpias",
        top_rankings: "Desbloquea los puestos #11–#100 y búsqueda",
        general: `Desbloquear Recap Plus — ${RECAP_PLUS_PRICE_LABEL}`,
      },
      sourceCta: {
        ai_roast: `Desbloquear Roast + Plus — ${RECAP_PLUS_PRICE_LABEL}`,
        story_video: `Desbloquear video 9:16 + Plus — ${RECAP_PLUS_PRICE_LABEL}`,
        receipt_card: `Desbloquear tarjetas HD + Plus — ${RECAP_PLUS_PRICE_LABEL}`,
        circle_studio: `Desbloquear Circle Plus — ${RECAP_PLUS_PRICE_LABEL}`,
        csv_export: `Desbloquear CSV + Plus — ${RECAP_PLUS_PRICE_LABEL}`,
        top_rankings: `Desbloquear Top 100 + Plus — ${RECAP_PLUS_PRICE_LABEL}`,
        general: `Desbloquear al instante — ${RECAP_PLUS_PRICE_LABEL}`,
      },
      includedHeading: "También incluido en tu pago único (restauración 30 días):",
      compactPerks: [
        "Diagnóstico IA completo de 4 capítulos en 3 tonos",
        "Círculos Story 9:16, temas Paper/Vinyl/Acid, órbita Top 50 y PNGs limpios",
        "Rankings Top 100 y búsqueda instantánea en tu historial",
        "3 videos Story 9:16 animados + tarjetas Ticket/Recibo + hojas CSV limpias",
      ],
      highlightTemplates: {
        rankings: "Puestos #11–#{max} y búsqueda listos en {total} registros de tu archivo.",
        roastVerdict: "«{verdict}» — desbloquea los 4 capítulos y 3 tonos.",
        video: "{template} · Video 9:16 1080×1920 listo para Reels, TikTok y Shorts.",
        csv: "{rows} filas ({cols} columnas) listas en CSV UTF-8.",
        card: "{style} listo para exportar en PNG HD sin marca de agua.",
      },
      activeTitle: "Tu acceso Recap Plus está activo",
      activeSubtitle: "Todas las funciones Plus están activas para los 5 analizadores en este navegador.",
      restoreTitle: "Restaurar tu pase Recap Plus",
      restoreSubtitle: "Ingresa el correo usado en tu compra. Te enviaremos un código de 6 dígitos para activar aquí mismo.",
      contextLabel: {
        ai_roast: "También incluye Círculos Story 9:16, tarjetas limpias sin marca de agua, búsqueda Top 100, videos Story 9:16 y CSV.",
        story_video: "También incluye Círculos Story 9:16, tarjetas limpias, búsqueda Top 100, diagnóstico IA en 3 tonos y CSV.",
        receipt_card: "Desbloquea PNGs sin marca de agua, fondos foto/collage, temas Circle Plus, búsqueda Top 100, Roast IA y videos 9:16.",
        circle_studio: "Desbloquea Círculos Story 9:16, temas Paper/Vinyl/Acid, órbita Top 50 sin marca de agua + Top 100, Roast IA, videos 9:16 y CSV.",
        csv_export: "También incluye búsqueda Top 100, Círculos Story 9:16, tarjetas sin marca de agua, diagnóstico IA en 3 tonos y videos 9:16.",
        top_rankings: "Desbloquea el Top 100 y búsqueda instantánea además de Círculos Story 9:16, tarjetas limpias, diagnóstico IA, videos 9:16 y CSV.",
        general: "El análisis principal siempre es gratis. Un pago único activa Círculos Story 9:16, temas de colección, Top 100, Roast IA y todas las exportaciones.",
      },
      oneTimePill: `Pago único · ${RECAP_PLUS_PRICE_LABEL} · Sin suscripción`,
      allIncludedNote: "Todos los extras desbloqueados al instante para los 5 analizadores:",
      emailLabel: "Correo para recibo y restauración",
      emailHint: "Solo se usa para enviar tu recibo y códigos de 6 dígitos — cero spam y nunca ligado a tu historial.",
      emailPlaceholder: "tu@ejemplo.com",
      emailError: "Ingresa un correo válido como tu@ejemplo.com.",
      checkoutEmailNote: "Desbloqueo inmediato tras pagar · recibo y código de 30 días enviados al correo del pago.",
      checkoutCta: `Desbloquear al instante — ${RECAP_PLUS_PRICE_LABEL}`,
      checkoutBusy: "Preparando pago…",
      sampleNoticeTitle: "Estás viendo datos de demostración",
      sampleNoticeBody: "Sube primero tu propio historial para desbloquear tus estadísticas reales, o compra el pase de 30 días ahora para este navegador.",
      sampleUploadCta: "Subir mi historial",
      sampleContinueCheckoutCta: `Desbloquear de todos modos — ${RECAP_PLUS_PRICE_LABEL}`,
      freeDownloadCta: "Descargar Poster con marca de agua (Gratis)",
      cancelledNotice: "Pago cancelado — tu panel local sigue aquí listo cuando quieras.",
      paymentMethodsNote: "Apple Pay · Google Pay · Tarjeta · Pago único cifrado",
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
      includeAlbumCovers: "Incluir portadas de álbum",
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
      unlockStyleCta: "Desbloquear tarjeta Plus →",
      previewEnabledHint: `Vista previa en vivo — pago único (${RECAP_PLUS_PRICE_LABEL}, sin suscripción) para exportar PNG limpio, fondos collage/foto, Top 100, IA y videos 9:16.`,
      previewBadge: "VISTA PREVIA PLUS",
      hideWatermark: "Exportación limpia (sin marca de agua ni encabezado)",
      plusStyleLabel: "Estilo Plus",
      collageYoutubeLabel: "Muro Top Videos",
      collageSpotifyLabel: "Muro Top Artistas",
      brightnessLabel: "Brillo del fondo",
      blurLabel: "Desenfoque del fondo",
      postDownloadSaved: "Poster PNG con marca de agua guardado.",
      postDownloadPrompt: "¿Lo prefieres sin insignia o probar el Recibo y Muro Collage?",
      tryReceiptBtn: "Ver Recibo",
      tryCollageBtn: "Ver Collage",
    },
    rankings: {
      eyebrow: "ARCHIVO COMPLETO · TOP 100 Y BÚSQUEDA",
      titleYoutube: "Busca cualquier canal o video y explora los puestos #11–#100",
      titleSpotify: "Busca cualquier artista o canción y explora los puestos #11–#100",
      subtitle: "Consulta reproducciones exactas, porcentaje del historial y la primera fecha en que lo viste.",
      searchPlaceholderYoutube: "Buscar cualquier canal o video en tu historial…",
      searchPlaceholderSpotify: "Buscar cualquier artista o canción en tu historial…",
      channelsTab: "Canales #11–100",
      videosTab: "Videos #11–100",
      artistsTab: "Artistas #11–100",
      tracksTab: "Canciones #11–100",
      lockedMatchBanner: "Se encontraron {count} coincidencias en tu historial — desbloquea Recap Plus para ver cifras y fechas exactas.",
      lockedNoMatchBanner: "Sin coincidencias en este periodo — cambia a Todo el historial o desbloquea el Top 100.",
      unlockVaultCta: "Desbloquear Top 100 y búsqueda →",
      firstWatchedPrefix: "1.ª vez:",
      lastWatchedPrefix: "Última:",
      showMoreLabel: "Ver todos hasta el #100",
    },
  },
  ja: {
    badgeIdle: `Recap Plus · ${RECAP_PLUS_PRICE_LABEL}`,
    badgeActive: "Recap Plus 有効",
    perks: [
      "3つのトーンで楽しめる全4章のAI詳細診断（辛口・セラピスト・表彰式／フェアユース上限あり）",
      "縦型9:16ストーリーサークル・Paper/Vinyl/Acidテーマ・Top 50＆透かしなしクリーンPNG",
      "Top 100 全ランキング＋任意のチャンネル・動画・アーティスト履歴検索（初回視聴日つき）",
      "縦型9:16アニメーション動画3種（BGM後付け用の無音書き出し）＋クリーンCSV 2種",
    ],
    pricingSection: {
      eyebrow: "シンプル＆透明",
      title: "基本分析はずっと無料。Recap Plus は必要な方だけの買い切りオプションです。",
      subtitle:
        "グラフ、絞り込み、Top 10ランキング、ストーリー再生、基本Posterカードはすべてログイン不要・ブラウザ完結で無料です。透かしなし書き出し・Top 100検索・AI詳細診断を使いたい場合だけ、コーヒー1杯分の買い切りで解放できます。",
      freeTag: "ずっと無料",
      freeTitle: "基本アナライザー",
      freePrice: "$0",
      freeSub: "登録不要・サブスクなし・100%ローカル処理",
      freeItems: [
        "全5プラットフォーム履歴ファイルの無制限ローカル解析",
        "グラフ、Top 10ランキング、連続記録、ヒートマップ、年別フィルター",
        "インタラクティブな Story Recap 再生",
        "基本DNA Posterカード（playbackstats.com バッジ入り）",
        "AIローストの2行プレビュー",
      ],
      plusTag: "買い切りアンロック",
      plusTitle: "Recap Plus",
      plusPrice: RECAP_PLUS_PRICE_LABEL,
      plusSub: "1回買い切り・コーヒー1杯分・サブスクなし・すぐ書き出し可能",
      plusItems: [
        "縦型9:16ストーリーサークル＋Paper / Vinyl / Acidテーマ＋Top 50（透かしなし書き出し）",
        "透かしなしDNAカード（Ticket / Cover / レシート）＋人気動画サムネ壁＆写真背景",
        "Top 100 全ランキング＋チャンネル・動画・アーティストの即時検索",
        "3トーン切替の4章AI詳細診断（フェアユース上限あり）",
        "縦型9:16ストーリー動画3種＋クリーンCSV書き出し（30日間メール復元）",
      ],
      pricingCta: "上から履歴ファイルを読み込んで試す →",
      plusNote: "1回の購入ですぐに書き出し可能（自動更新・サブスクなし）。30日間は複数ファイルの再解析にも対応します。",
    },
    modal: {
      closeLabel: "Recap Plus ダイアログを閉じる",
      eyebrow: "RECAP PLUS · 買い切りアンロック",
      upgradeTitle: `1回買い切り · ${RECAP_PLUS_PRICE_LABEL} で即時アンロック`,
      upgradeSubtitle: "サブスク・自動更新なし。購入後すぐに動画・カード・AI診断を書き出せます（全5アナライザー対応、30日間復元可）。",
      upgradeSubtitleCompact: "1回買い切り · サブスクなし · 全5アナライザー対応",
      sourceTitle: {
        ai_roast: "全4章のAI詳細ローストを解放",
        story_video: "縦型9:16ストーリー動画を書き出す",
        receipt_card: "透かしなしHD＆Plusカードを書き出す",
        circle_studio: "縦型9:16ストーリー＆限定サークルテーマを解放",
        csv_export: "クリーン済みCSVデータを書き出す",
        top_rankings: "11位〜100位＆全履歴検索を解放",
        general: `Recap Plus を解放 — ${RECAP_PLUS_PRICE_LABEL} 買い切り`,
      },
      sourceCta: {
        ai_roast: `AI全文＋Plusを解放 — ${RECAP_PLUS_PRICE_LABEL}`,
        story_video: `9:16動画＋Plusを解放 — ${RECAP_PLUS_PRICE_LABEL}`,
        receipt_card: `透かしなしカード＋Plus — ${RECAP_PLUS_PRICE_LABEL}`,
        circle_studio: `Circle Plus を解放 — ${RECAP_PLUS_PRICE_LABEL}`,
        csv_export: `CSV書き出し＋Plusを解放 — ${RECAP_PLUS_PRICE_LABEL}`,
        top_rankings: `Top 100＋Plusを解放 — ${RECAP_PLUS_PRICE_LABEL}`,
        general: `今すぐ解放する — ${RECAP_PLUS_PRICE_LABEL}`,
      },
      includedHeading: "1回の購入ですべて同梱（30日間メール復元対応）：",
      compactPerks: [
        "3トーン切替の全4章AI詳細診断（辛口・セラピスト・表彰式）",
        "縦型9:16ストーリーサークル・Paper/Vinyl/Acidテーマ・Top 50＆透かしなしPNG",
        "Top 100 全ランキング＆任意のチャンネル・動画即時検索",
        "縦型9:16ストーリー動画3種＋レシート/Ticketカード＋クリーンCSV 2種",
      ],
      highlightTemplates: {
        rankings: "全 {total} 件のアーカイブから #11〜#{max} 位＆履歴検索を解放できます。",
        roastVerdict: "「{verdict}」— 全4章の詳細診断＆3トーンを解放。",
        video: "{template} · Reels / TikTok / Shorts向け 1080×1920 無音動画。",
        csv: "{rows} 行（{cols} 列）のUTF-8 CSVをすぐに書き出せます。",
        card: "{style} を透かしなし高画質PNGで書き出せます。",
      },
      activeTitle: "Recap Plus が有効です",
      activeSubtitle: "このブラウザで全5アナライザーのPlus特典がすべて利用できます。",
      restoreTitle: "Recap Plus パスを復元する",
      restoreSubtitle: "購入時のメールアドレスを入力すると6桁の確認コードが届き、画面を移動せずそのまま復元できます。",
      contextLabel: {
        ai_roast: "AI詳細診断に加え、縦型9:16ストーリーサークル・透かしなしPNG・Top 100検索・9:16動画・CSVもまとめて解放されます。",
        story_video: "9:16動画に加え、縦型9:16ストーリーサークル・透かしなしPNG・Top 100検索・3トーンAI診断・CSVもまとめて解放されます。",
        receipt_card: "透かしなしPNG・動画サムネ壁/写真背景・Circle限定テーマに加え、Top 100検索・AI診断・9:16動画もまとめて解放されます。",
        circle_studio: "縦型9:16ストーリーサークル・Paper/Vinyl/Acidテーマ・Top 50・透かしなし書き出しに加え、Top 100検索・AI診断・9:16動画・CSVも解放されます。",
        csv_export: "CSV書き出しに加え、Top 100検索・縦型9:16ストーリーサークル・透かしなしPNG・3トーンAI診断・9:16動画も解放されます。",
        top_rankings: "Top 100ランキング＆履歴検索に加え、縦型9:16ストーリーサークル・透かしなしPNG・AI診断・9:16動画・CSVも解放されます。",
        general: "基本分析はずっと無料です。1回の買い切りで9:16ストーリーサークル・限定テーマ・Top 100検索・AI診断・動画特典がすべて解放されます。",
      },
      oneTimePill: `1回買い切り · ${RECAP_PLUS_PRICE_LABEL} · サブスクなし`,
      allIncludedNote: "1回のアンロックで全5アナライザーの特典がすべて同時に解放されます：",
      emailLabel: "領収書・パス復元用メールアドレス",
      emailHint: "領収書と6桁復元コードの送信のみに使用します。宣伝メールは送らず、視聴履歴とも紐づけません。",
      emailPlaceholder: "you@example.com",
      emailError: "有効なメールアドレスを入力してください。",
      checkoutEmailNote: "決済後すぐに解放 · 領収書と30日間復元コードは決済時のメールに届きます。",
      checkoutCta: `今すぐ解放する — ${RECAP_PLUS_PRICE_LABEL}`,
      checkoutBusy: "決済画面を準備中…",
      sampleNoticeTitle: "サンプルデータを表示中です",
      sampleNoticeBody: "ご自身の履歴をアップロードしてから解放するのがおすすめです。このブラウザ向けに30日間パスを先に購入することもできます。",
      sampleUploadCta: "自分の履歴をアップロード",
      sampleContinueCheckoutCta: `このまま購入して解放 — ${RECAP_PLUS_PRICE_LABEL}`,
      freeDownloadCta: "透かし入りPoster PNGのまま保存（無料）",
      cancelledNotice: "決済はキャンセルされました。集計データはこのブラウザにそのまま残っています。",
      paymentMethodsNote: "Apple Pay · Google Pay · カード決済対応 · 1回買い切り",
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
      includeAlbumCovers: "アルバムカバーを含める",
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
      unlockStyleCta: "Plusカードを解放 →",
      previewEnabledHint: `ライブプレビュー中 — 1回買い切り (${RECAP_PLUS_PRICE_LABEL}・サブスクなし) で透かしなしPNG・動画サムネ壁/写真背景・Top 100検索・AI診断・9:16動画がすべて解放されます。`,
      previewBadge: "RECAP PLUS プレビュー",
      hideWatermark: "クリーン書き出し（透かし＆ヘッダー非表示）",
      plusStyleLabel: "Plus限定",
      collageYoutubeLabel: "人気動画サムネ壁",
      collageSpotifyLabel: "人気アーティスト壁",
      brightnessLabel: "背景の明るさ",
      blurLabel: "背景のぼかし",
      postDownloadSaved: "透かし入りPoster PNGを保存しました。",
      postDownloadPrompt: "透かしなし版や、レシート風・動画サムネ壁カードも試してみますか？",
      tryReceiptBtn: "レシートを見る",
      tryCollageBtn: "サムネ壁を見る",
    },
    rankings: {
      eyebrow: "ディープアーカイブ · TOP 100 ＆ 履歴検索",
      titleYoutube: "任意のチャンネル・動画を検索＆11位〜100位を表示",
      titleSpotify: "任意のアーティスト・楽曲を検索＆11位〜100位を表示",
      subtitle: "再生回数・割合・最初に視聴した日付をあなたの履歴から瞬時に検索できます。",
      searchPlaceholderYoutube: "履歴内のチャンネル名・動画タイトルを検索…",
      searchPlaceholderSpotify: "履歴内のアーティスト名・曲名を検索…",
      channelsTab: "チャンネル #11–100",
      videosTab: "動画 #11–100",
      artistsTab: "アーティスト #11–100",
      tracksTab: "楽曲 #11–100",
      lockedMatchBanner: "履歴内に {count} 件一致しました — Recap Plus を解放すると正確な回数と初回視聴日を確認できます。",
      lockedNoMatchBanner: "現在の期間では一致がありません —「全期間」に切り替えるかTop 100を解放してください。",
      unlockVaultCta: "Top 100＆履歴検索を解放 →",
      firstWatchedPrefix: "初回:",
      lastWatchedPrefix: "最新:",
      showMoreLabel: "100位まですべて表示",
    },
  },
}

export function getRecapPlusCopy(locale: Locale = "en"): RecapPlusCopy {
  return COPY[locale] ?? COPY.en
}

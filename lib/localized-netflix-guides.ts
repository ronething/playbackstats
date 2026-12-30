import type { Metadata } from "next"

import { locales, type Locale } from "./i18n.ts"
import { PLAYBACK_STATS_SITE_URL } from "./json-ld.ts"

const NETFLIX_GUIDE_OG_IMAGE = {
  url: "/og-youtube.jpg",
  width: 1200,
  height: 630,
  alt: "Playback Stats Netflix Viewing History Export Guide",
}

export const NETFLIX_GUIDE_SLUG = "netflix-viewing-activity-csv"
export const localizedNetflixGuideLocales = ["de", "fr", "es", "ja"] as const
export type LocalizedNetflixGuideLocale = (typeof localizedNetflixGuideLocales)[number]

export function isLocalizedNetflixGuideLocale(value: string): value is LocalizedNetflixGuideLocale {
  return localizedNetflixGuideLocales.includes(value as LocalizedNetflixGuideLocale)
}

export function localizeNetflixGuidePath(locale: Locale): string {
  return locale === "en"
    ? `/guides/${NETFLIX_GUIDE_SLUG}`
    : `/${locale}/guides/${NETFLIX_GUIDE_SLUG}`
}

export function getNetflixGuideLanguageAlternates(): Record<string, string> {
  const entries = locales.map((locale) => [
    locale,
    `${PLAYBACK_STATS_SITE_URL}${localizeNetflixGuidePath(locale)}`,
  ])
  return {
    ...Object.fromEntries(entries),
    "x-default": `${PLAYBACK_STATS_SITE_URL}/guides/${NETFLIX_GUIDE_SLUG}`,
  }
}

export interface NetflixGuideContent {
  title: string
  description: string
  eyebrow: string
  h1: string
  lead: string
  quickSummaryTitle: string
  quickSummaryBullets: string[]
  comparisonTitle: string
  comparisonCaption: string
  comparisonHeaders: [string, string, string]
  comparisonRows: Array<[string, string, string]>
  quickTrackTitle: string
  quickTrackSteps: Array<{ title: string; body: string }>
  deepTrackTitle: string
  deepTrackSteps: Array<{ title: string; body: string }>
  privacyTitle: string
  privacyBody: string
  privacyIgnoredList: string[]
  inlineUploadTitle: string
  inlineUploadSubtitle: string
  faqTitle: string
  faq: Array<{ question: string; answer: string }>
  backToAnalyzerLabel: string
}

const NETFLIX_GUIDE_CONTENT: Record<Locale, NetflixGuideContent> = {
  en: {
    title: "NetflixViewingHistory.csv vs ViewingActivity.csv — How to Export & Get Netflix Wrapped | Playback Stats",
    description:
      "Step-by-step guide to downloading both your instant 1-click NetflixViewingHistory.csv and your full Netflix GDPR ZIP (ViewingActivity.csv) to see exact watch hours, stripped trailers, abandoned shows, and cost per hour locally.",
    eyebrow: "Netflix Export Guide · Quick CSV vs GDPR ZIP",
    h1: "How to Download Netflix Viewing History (Quick CSV vs Full GDPR ViewingActivity.csv)",
    lead:
      "Netflix offers two completely different viewing history downloads. The 1-click CSV arrives in seconds but only contains Title and Date; the official personal data ZIP takes 1–3 days and unlocks exact HH:MM:SS watch durations, timestamps, devices, trailer tags, and household profiles.",
    quickSummaryTitle: "Which export should you choose?",
    quickSummaryBullets: [
      "Want instant results in 10 seconds? Download NetflixViewingHistory.csv from your profile Viewing Activity page — ideal for Top Binged Shows, Series vs Movies split, binge days, and streaks (with zero invented watch hours).",
      "Want exact watch hours, 24-hour viewing clock, trailer stripping, Abandoned Show (DNF) radar, multi-profile switcher, and subscription cost per hour? Request your official GDPR archive at netflix.com/account/getmyinfo.",
      "Playback Stats parses both exports 100% locally in your browser — no Netflix login, no browser extension, and zero file uploads.",
    ],
    comparisonTitle: "Quick CSV vs Full GDPR ZIP: Side-by-Side",
    comparisonCaption: "Comparison of columns and insights between NetflixViewingHistory.csv and ViewingActivity.csv",
    comparisonHeaders: ["Capability", "Track A: NetflixViewingHistory.csv", "Track B: GDPR ViewingActivity.csv"],
    comparisonRows: [
      ["Wait time", "Instant (0 seconds)", "Email link in 1–3 days"],
      ["Columns included", "Title, Date (2 columns)", "Profile Name, Start Time (UTC), Duration (HH:MM:SS), Title, Supplemental Video Type, Device Type, Bookmark, Country"],
      ["Exact watch hours", "Not included (never fabricated)", "Exact to the second"],
      ["Strip autoplay hooks & trailers", "Not tagged in quick CSV", "Yes — excludes HOOK, TRAILER, TEASER, RECAP"],
      ["Abandoned / DNF show radar", "No duration available", "Yes — flags <15m film bails & 1–2 ep drops"],
      ["24-hour local viewing clock", "Weekday rhythm only", "Full 7×24 local viewing clock (UTC converted)"],
      ["Household profile switcher", "Single active profile", "All household profiles detected cleanly"],
      ["Subscription cost per hour", "Not available", "Yes — optional BillingHistory.csv amounts only"],
    ],
    quickTrackTitle: "Track A: Download 1-Click NetflixViewingHistory.csv (0 Wait)",
    quickTrackSteps: [
      {
        title: "Open Netflix Account in a desktop or mobile browser",
        body: "Sign in at netflix.com/YourAccount (the mobile app hides the CSV export link, so use a web browser).",
      },
      {
        title: "Select your profile and open Viewing activity",
        body: "Go to Profiles → choose your profile → click Viewing activity to open your chronological history table.",
      },
      {
        title: "Scroll to the bottom and click Download all",
        body: "Netflix immediately downloads NetflixViewingHistory.csv. Drop it directly into Playback Stats below — no login or formatting edits needed.",
      },
    ],
    deepTrackTitle: "Track B: Request Official Netflix GDPR Archive (ViewingActivity.csv)",
    deepTrackSteps: [
      {
        title: "Open netflix.com/account/getmyinfo",
        body: "Sign in to your Netflix account and click Submit a Request on the Download your personal information page.",
      },
      {
        title: "Confirm the verification email",
        body: "Netflix sends a quick confirmation link to the account owner email. Click it so Netflix starts packaging netflix-report.zip.",
      },
      {
        title: "Download netflix-report.zip when ready (1–3 days)",
        body: "Once Netflix emails your download link, save netflix-report.zip. You do NOT need to unzip it — drop the ZIP directly below.",
      },
      {
        title: "Strict allowlist local parsing",
        body: "Playback Stats reads only CONTENT_INTERACTION/ViewingActivity.csv, optional PAYMENT_AND_BILLING/BillingHistory.csv invoice amounts, and CONTENT_INTERACTION/MyList.csv.",
      },
    ],
    privacyTitle: "What Playback Stats reads — and deliberately ignores",
    privacyBody:
      "A full Netflix GDPR archive contains sensitive account and network records. Our local Web Worker applies a strict allowlist inside your browser so sensitive folders are never even decompressed.",
    privacyIgnoredList: [
      "Ignored: IP_ADDRESSES/ and network access logs",
      "Ignored: CONTENT_INTERACTION/Clickstream.csv",
      "Ignored: ACCOUNT/ profile emails, phone numbers, and addresses",
      "Ignored: PAYMENT_METHODS/ card details and billing addresses",
      "Ignored: MESSAGES/ and customer service transcripts",
    ],
    inlineUploadTitle: "Already have your Netflix CSV or ZIP? Analyze it locally now",
    inlineUploadSubtitle: "Drop NetflixViewingHistory.csv, ViewingActivity.csv, or netflix-report.zip — 100% private inside this tab.",
    faqTitle: "Netflix Export Troubleshooting FAQ",
    faq: [
      {
        question: "Why does NetflixViewingHistory.csv show dates in DD/MM/YY instead of MM/DD/YY?",
        answer:
          "Netflix formats dates according to your account language and locale (e.g. DD.MM.YY in German, DD/MM/YY in UK/French/Spanish, YYYY/MM/DD in Japanese). Playback Stats scans the full Date column to detect the exact date order automatically.",
      },
      {
        question: "Why are my ViewingActivity.csv hours lower than my raw row count?",
        answer:
          "Netflix logs every hover preview and autoplay trailer inside ViewingActivity.csv with a Supplemental Video Type tag (such as HOOK or TRAILER). Playback Stats strips those automatically so only real shows and films count toward your watch hours.",
      },
      {
        question: "Can I drop an unzipped folder instead of netflix-report.zip?",
        answer:
          "Yes. You can drop netflix-report.zip directly, select standalone ViewingActivity.csv or NetflixViewingHistory.csv, or choose the entire unzipped folder.",
      },
    ],
    backToAnalyzerLabel: "Open Netflix Wrapped Analyzer",
  },
  de: {
    title: "NetflixViewingHistory.csv vs. ViewingActivity.csv — Export-Anleitung für Netflix Wrapped | Playback Stats",
    description:
      "Schritt-für-Schritt-Anleitung für den sofortigen 1-Klick-Export (NetflixViewingHistory.csv) und das vollständige DSGVO-Archiv (ViewingActivity.csv) mit echten Sehstunden, Trailer-Filter und Abbruch-Radar.",
    eyebrow: "Netflix Export-Guide · Sofort-CSV vs. DSGVO-ZIP",
    h1: "Netflix Wiedergabeverlauf herunterladen (Sofort-CSV vs. DSGVO ViewingActivity.csv)",
    lead:
      "Netflix bietet zwei sehr unterschiedliche Exporte: Das Sofort-CSV enthält nur Titel und Datum, während das offizielle DSGVO-ZIP echte HH:MM:SS-Dauern, Uhrzeiten, Geräte, Trailer-Tags und alle Haushaltsprofile liefert.",
    quickSummaryTitle: "Welcher Export passt zu dir?",
    quickSummaryBullets: [
      "Sofort in 10 Sekunden: NetflixViewingHistory.csv herunterladen — perfekt für Top-Serien, Serien-vs.-Film-Anteil und Streaks ohne erfundene Stunden.",
      "Volle Tiefe: Über netflix.com/account/getmyinfo das DSGVO-ZIP anfordern — schaltet exakte Stunden, 24h-Uhr, Trailer-Filter, Abbruch-Radar und Abo-Kosten pro Stunde frei.",
      "Beide Exporte werden zu 100 % lokal im Browser analysiert — ohne Netflix-Login und ohne Upload.",
    ],
    comparisonTitle: "Sofort-CSV vs. DSGVO-ZIP im Vergleich",
    comparisonCaption: "Vergleich zwischen NetflixViewingHistory.csv und ViewingActivity.csv",
    comparisonHeaders: ["Funktion", "Track A: NetflixViewingHistory.csv", "Track B: DSGVO ViewingActivity.csv"],
    comparisonRows: [
      ["Wartezeit", "Sofort (0 Sekunden)", "E-Mail-Link in 1–3 Tagen"],
      ["Spalten", "Titel, Datum (2 Spalten)", "Profil, Startzeit (UTC), Dauer (HH:MM:SS), Titel, Trailer-Typ, Gerät, Land"],
      ["Exakte Sehstunden", "Nicht enthalten (nie erfunden)", "Auf die Sekunde genau"],
      ["Autoplay-Trailer filtern", "Nicht markiert", "Ja — entfernt HOOK, TRAILER, TEASER, RECAP"],
      ["Abbruch-Radar (DNF)", "Keine Dauer vorhanden", "Ja — erkennt <15m-Filmabbrüche & 1–2-Folgen-Drops"],
      ["Lokale 24h-Uhr", "Nur Wochentage", "Komplette 7×24-Uhr (UTC konvertiert)"],
      ["Profil-Umschalter", "Nur aktives Profil", "Alle Haushaltsprofile einzeln filterbar"],
      ["Kosten pro Stunde", "Nicht verfügbar", "Ja — optional über BillingHistory.csv-Beträge"],
    ],
    quickTrackTitle: "Track A: Sofort-CSV NetflixViewingHistory.csv laden",
    quickTrackSteps: [
      { title: "Netflix Konto im Browser öffnen", body: "Melde dich auf netflix.com/YourAccount an (in der App fehlt der Export-Link)." },
      { title: "Profil wählen → Titelverlauf öffnen", body: "Gehe zu Profile → dein Profil → Titelverlauf." },
      { title: "Ganz unten auf Alle herunterladen klicken", body: "Netflix speichert NetflixViewingHistory.csv sofort. Einfach unten ablegen." },
    ],
    deepTrackTitle: "Track B: Vollständiges DSGVO-Archiv (ViewingActivity.csv) anfordern",
    deepTrackSteps: [
      { title: "netflix.com/account/getmyinfo öffnen", body: "Anfrage zum Herunterladen persönlicher Daten absenden." },
      { title: "Bestätigungs-E-Mail anklicken", body: "Per E-Mail bestätigen, damit Netflix netflix-report.zip erstellt." },
      { title: "ZIP direkt hier ablegen (ohne Entpacken)", body: "Nach 1–3 Tagen ZIP herunterladen und direkt in Playback Stats ziehen." },
    ],
    privacyTitle: "Was lokal gelesen — und strikt ignoriert wird",
    privacyBody: "Unser Web Worker nutzt eine strikte Allowlist und entpackt sensible Ordner erst gar nicht.",
    privacyIgnoredList: [
      "Ignoriert: IP_ADDRESSES/ und Netzwerk-Logs",
      "Ignoriert: Clickstream.csv",
      "Ignoriert: ACCOUNT/ E-Mail, Telefon & Adresse",
      "Ignoriert: PAYMENT_METHODS/ Kartendaten",
    ],
    inlineUploadTitle: "CSV oder ZIP schon parat? Jetzt lokal auswerten",
    inlineUploadSubtitle: "NetflixViewingHistory.csv, ViewingActivity.csv oder netflix-report.zip direkt hier ablegen.",
    faqTitle: "FAQ zum Netflix-Export",
    faq: [
      {
        question: "Funktioniert das deutsche Datumsformat DD.MM.YY?",
        answer: "Ja. Playback Stats erkennt DD.MM.YY, DD/MM/YY, MM/DD/YY und YYYY-MM-DD automatisch über die gesamte Spalte.",
      },
      {
        question: "Warum werden weniger Stunden angezeigt als Zeilen in der Datei?",
        answer: "Autoplay-Vorschauen (HOOK/TRAILER) werden automatisch abgezogen, damit nur echtes Schauen zählt.",
      },
    ],
    backToAnalyzerLabel: "Netflix Wrapped Analyzer öffnen",
  },
  fr: {
    title: "NetflixViewingHistory.csv vs ViewingActivity.csv — Guide d’export Netflix Wrapped | Playback Stats",
    description:
      "Guide complet pour télécharger votre CSV rapide NetflixViewingHistory.csv ou votre archive RGPD complète (ViewingActivity.csv) et obtenir heures exactes, radar d’abandons et coût/heure localement.",
    eyebrow: "Guide d’export Netflix · CSV rapide vs ZIP RGPD",
    h1: "Comment télécharger votre historique Netflix (CSV rapide vs ZIP RGPD ViewingActivity.csv)",
    lead:
      "Netflix propose deux exports distincts : le CSV 1 clic ne contient que Titre et Date, tandis que le ZIP RGPD débloque la durée exacte HH:MM:SS, les horaires UTC, les appareils, les bandes-annonces et tous les profils du foyer.",
    quickSummaryTitle: "Quel export choisir ?",
    quickSummaryBullets: [
      "Résultat en 10 secondes : téléchargez NetflixViewingHistory.csv pour vos séries phares et marathons (sans heures inventées).",
      "Analyse complète : demandez votre archive sur netflix.com/account/getmyinfo pour les heures exactes, le filtre anti-bandes-annonces, le radar DNF et le coût horaire.",
      "100 % local dans votre navigateur : aucune connexion Netflix ni envoi serveur.",
    ],
    comparisonTitle: "CSV rapide vs ZIP RGPD : comparatif",
    comparisonCaption: "Comparaison entre NetflixViewingHistory.csv et ViewingActivity.csv",
    comparisonHeaders: ["Fonctionnalité", "Mode A : NetflixViewingHistory.csv", "Mode B : RGPD ViewingActivity.csv"],
    comparisonRows: [
      ["Délai", "Instantané (0 s)", "Lien e-mail en 1–3 jours"],
      ["Colonnes", "Titre, Date (2 colonnes)", "Profil, Heure UTC, Durée (HH:MM:SS), Titre, Type bande-annonce, Appareil, Pays"],
      ["Heures exactes", "Absent (jamais inventé)", "Exact à la seconde"],
      ["Filtrage bandes-annonces", "Non balisé", "Oui — retire HOOK, TRAILER, TEASER, RECAP"],
      ["Radar d’abandons (DNF)", "Indisponible", "Oui — films <15 min & séries 1–2 ép."],
      ["Horloge locale 24h", "Jours de semaine seuls", "Matrice 7×24 locale complète"],
      ["Multi-profils", "Profil actif seul", "Tous les profils séparés"],
      ["Coût par heure", "Indisponible", "Oui — montants BillingHistory.csv seuls"],
    ],
    quickTrackTitle: "Mode A : Télécharger NetflixViewingHistory.csv en 1 clic",
    quickTrackSteps: [
      { title: "Ouvrir votre compte Netflix sur navigateur", body: "Connectez-vous sur netflix.com/YourAccount." },
      { title: "Profil → Activité de visionnage", body: "Ouvrez votre profil puis cliquez sur Activité de visionnage." },
      { title: "Cliquer sur Tout télécharger", body: "Glissez le CSV téléchargé directement ci-dessous." },
    ],
    deepTrackTitle: "Mode B : Demander l’archive RGPD complète (ViewingActivity.csv)",
    deepTrackSteps: [
      { title: "Ouvrir netflix.com/account/getmyinfo", body: "Soumettez votre demande de copie de données personnelles." },
      { title: "Confirmer l’e-mail", body: "Validez le lien reçu par e-mail pour lancer la préparation du ZIP." },
      { title: "Déposer netflix-report.zip sans décompresser", body: "Glissez l’archive ZIP directement dans Playback Stats." },
    ],
    privacyTitle: "Liste blanche locale stricte",
    privacyBody: "Les dossiers sensibles du ZIP Netflix ne sont jamais décompressés ni envoyés.",
    privacyIgnoredList: [
      "Ignoré : IP_ADDRESSES/ et journaux réseau",
      "Ignoré : Clickstream.csv",
      "Ignoré : ACCOUNT/ e-mail, téléphone et adresse",
      "Ignoré : PAYMENT_METHODS/ cartes bancaires",
    ],
    inlineUploadTitle: "Vous avez déjà votre CSV ou ZIP ? Analysez-le maintenant",
    inlineUploadSubtitle: "Déposez NetflixViewingHistory.csv, ViewingActivity.csv ou netflix-report.zip ici.",
    faqTitle: "FAQ Export Netflix",
    faq: [
      {
        question: "Le format de date français JJ/MM/AA est-il reconnu ?",
        answer: "Oui, notre analyseur détecte automatiquement JJ/MM/AA, MM/JJ/AA, JJ.MM.AA et AAAA-MM-JJ.",
      },
      {
        question: "Pourquoi les bandes-annonces sont-elles retirées ?",
        answer: "Les aperçus automatiques (HOOK/TRAILER) faussent le nombre de lectures : nous les isolons dans une carte dédiée.",
      },
    ],
    backToAnalyzerLabel: "Ouvrir l’analyseur Netflix Wrapped",
  },
  es: {
    title: "NetflixViewingHistory.csv vs ViewingActivity.csv — Guía de exportación Netflix Wrapped | Playback Stats",
    description:
      "Guía paso a paso para descargar tanto tu NetflixViewingHistory.csv al instante como tu archivo RGPD completo (ViewingActivity.csv) y analizar horas reales, tráilers y abandonos en tu navegador.",
    eyebrow: "Guía de exportación Netflix · CSV rápido vs ZIP RGPD",
    h1: "Cómo descargar tu historial de Netflix (CSV rápido vs ZIP RGPD ViewingActivity.csv)",
    lead:
      "Netflix ofrece dos descargas muy distintas: el CSV en 1 clic solo trae Título y Fecha, mientras que el ZIP de privacidad incluye duración exacta HH:MM:SS, hora UTC, dispositivos, etiquetas de tráiler y todos los perfiles.",
    quickSummaryTitle: "¿Qué exportación te conviene?",
    quickSummaryBullets: [
      "Resultados en 10 segundos: descarga NetflixViewingHistory.csv para ver series más maratoneadas y rachas (sin inventar horas).",
      "Telemetría completa: solicita tu archivo en netflix.com/account/getmyinfo para horas exactas, filtro de tráilers, radar DNF y coste por hora.",
      "100 % local en tu navegador, sin inicio de sesión ni subidas.",
    ],
    comparisonTitle: "CSV rápido vs ZIP RGPD",
    comparisonCaption: "Comparativa entre NetflixViewingHistory.csv y ViewingActivity.csv",
    comparisonHeaders: ["Capacidad", "Modo A: NetflixViewingHistory.csv", "Modo B: RGPD ViewingActivity.csv"],
    comparisonRows: [
      ["Espera", "Instantáneo (0 s)", "Enlace por correo en 1–3 días"],
      ["Columnas", "Título, Fecha (2 columnas)", "Perfil, Hora UTC, Duración (HH:MM:SS), Título, Tipo de avance, Dispositivo, País"],
      ["Horas exactas", "No incluidas (nunca inventadas)", "Exactas al segundo"],
      ["Filtrar tráilers automáticos", "Sin etiquetar", "Sí — excluye HOOK, TRAILER, TEASER, RECAP"],
      ["Radar de abandonos (DNF)", "No disponible", "Sí — películas <15m y series de 1–2 ep."],
      ["Reloj local 24h", "Solo días de la semana", "Reloj completo 7×24 convertido a hora local"],
      ["Selector de perfiles", "Perfil activo únicamente", "Todos los perfiles del hogar"],
      ["Coste por hora", "No disponible", "Sí — solo importes de BillingHistory.csv"],
    ],
    quickTrackTitle: "Modo A: Descargar NetflixViewingHistory.csv al instante",
    quickTrackSteps: [
      { title: "Abre tu cuenta de Netflix en el navegador", body: "Inicia sesión en netflix.com/YourAccount." },
      { title: "Perfiles → Actividad de visionado", body: "Elige tu perfil y entra en Actividad de visionado." },
      { title: "Haz clic en Descargar todo", body: "Arrastra el archivo CSV directamente abajo." },
    ],
    deepTrackTitle: "Modo B: Solicitar el archivo RGPD completo (ViewingActivity.csv)",
    deepTrackSteps: [
      { title: "Entra en netflix.com/account/getmyinfo", body: "Envía la solicitud de descarga de tu información personal." },
      { title: "Confirma el correo", body: "Haz clic en el enlace de confirmación de Netflix." },
      { title: "Arrastra netflix-report.zip sin descomprimir", body: "Cuando llegue el enlace (1–3 días), suelta el ZIP aquí." },
    ],
    privacyTitle: "Lista blanca local estricta",
    privacyBody: "Ignoramos por completo las carpetas sensibles del archivo RGPD.",
    privacyIgnoredList: [
      "Ignorado: IP_ADDRESSES/ y registros de red",
      "Ignorado: Clickstream.csv",
      "Ignorado: ACCOUNT/ correos, teléfonos y direcciones",
      "Ignorado: PAYMENT_METHODS/ tarjetas bancarias",
    ],
    inlineUploadTitle: "¿Ya tienes tu CSV o ZIP? Analízalo localmente ahora",
    inlineUploadSubtitle: "Suelta NetflixViewingHistory.csv, ViewingActivity.csv o netflix-report.zip aquí.",
    faqTitle: "Preguntas frecuentes de exportación",
    faq: [
      {
        question: "¿Reconoce fechas en formato DD/MM/AA?",
        answer: "Sí. Detectamos automáticamente DD/MM/AA, MM/DD/AA, DD.MM.AA y AAAA-MM-DD.",
      },
      {
        question: "¿Por qué excluye los avances automáticos?",
        answer: "Los HOOK y TRAILER inflan el historial: los separamos para mostrar solo tu tiempo real de visionado.",
      },
    ],
    backToAnalyzerLabel: "Abrir analizador de Netflix Wrapped",
  },
  ja: {
    title: "NetflixViewingHistory.csv と ViewingActivity.csv の違い・取得手順ガイド | Playback Stats",
    description:
      "即時ダウンロードの NetflixViewingHistory.csv と、正確な再生時間・予告編除外・途中離脱レーダーが使える公式データZIP（ViewingActivity.csv）の取得方法と違いを解説。",
    eyebrow: "Netflix エクスポートガイド · 簡易CSV vs 公式ZIP",
    h1: "Netflix 視聴履歴のダウンロード手順（簡易CSV vs 完全版 ViewingActivity.csv）",
    lead:
      "Netflix の履歴エクスポートには2種類あります。プロフィールから即落とせる簡易CSVは「タイトルと日付」のみですが、公式データ申請ZIP（1〜3日）には秒単位の再生時間・UTC開始時刻・デバイス・予告編タグ・家族プロフィールがすべて記録されています。",
    quickSummaryTitle: "どちらを選ぶべき？",
    quickSummaryBullets: [
      "今すぐ10秒で見たい → 視聴履歴ページの「すべてダウンロード」で NetflixViewingHistory.csv を取得（作品数・シリーズ集計・連続視聴を即解析）。",
      "正確な視聴時間・24時間時計・予告編除外・1話切り（DNF）レーダー・1時間コスパを見たい → netflix.com/account/getmyinfo で公式データZIPを申請。",
      "どちらも100%ブラウザ内だけでローカル解析。Netflixログインやファイル送信は一切ありません。",
    ],
    comparisonTitle: "簡易CSV vs 公式データZIP 比較表",
    comparisonCaption: "NetflixViewingHistory.csv と ViewingActivity.csv の収録データ比較",
    comparisonHeaders: ["項目", "モードA：NetflixViewingHistory.csv", "モードB：公式ZIP ViewingActivity.csv"],
    comparisonRows: [
      ["待ち時間", "即時（0秒）", "メール通知まで 1〜3日"],
      ["含まれる列", "タイトル、日付（2列）", "プロフィール、開始時刻(UTC)、再生時間(HH:MM:SS)、タイトル、予告編種別、デバイス、国"],
      ["正確な視聴時間", "非収録（捏造しません）", "秒単位で正確に集計"],
      ["自動再生・予告編除外", "識別タグなし", "対応（HOOK / TRAILER / TEASER 等を除外）"],
      ["途中離脱（DNF）レーダー", "時間データなし", "対応（15分未満映画＆1〜2話切りを検出）"],
      ["ローカル24時間視聴時計", "曜日リズムのみ", "日本時間変換済みの 7×24 時計"],
      ["家族プロフィール切替", "単一プロフィール", "全プロフィールを自動分離"],
      ["1時間あたりコスパ", "非対応", "対応（BillingHistory.csv の金額のみ読取）"],
    ],
    quickTrackTitle: "モードA：簡易 CSV（NetflixViewingHistory.csv）を今すぐ取得",
    quickTrackSteps: [
      { title: "ブラウザで Netflix アカウントを開く", body: "アプリではCSV出力できないため、ブラウザで netflix.com/YourAccount にログインします。" },
      { title: "プロフィール → 視聴履歴を開く", body: "自分のプロフィールを選択し「視聴履歴」を開きます。" },
      { title: "最下部の「すべてダウンロード」をクリック", body: "即座に NetflixViewingHistory.csv が保存されます。下のエリアにそのままドロップしてください。" },
    ],
    deepTrackTitle: "モードB：公式個人データZIP（ViewingActivity.csv）を申請",
    deepTrackSteps: [
      { title: "netflix.com/account/getmyinfo を開く", body: "個人情報のダウンロードページからリクエストを送信します。" },
      { title: "確認メールのリンクをクリック", body: "届いた確認メールを承認するとアーカイブ作成が開始されます。" },
      { title: "ZIP を解凍せずそのままドロップ", body: "1〜3日後に届いた netflix-report.zip を解凍せずそのままドロップしてください。" },
    ],
    privacyTitle: "ローカル許可リストで保護されるプライバシー",
    privacyBody: "ZIP 内の個人情報・決済・IPログは解凍すら行わず完全に無視します。",
    privacyIgnoredList: [
      "無視：IP_ADDRESSES/ および接続ログ",
      "無視：Clickstream.csv",
      "無視：ACCOUNT/ メール・電話番号・住所",
      "無視：PAYMENT_METHODS/ カード情報",
    ],
    inlineUploadTitle: "すでにファイルをお持ちですか？今すぐローカル解析",
    inlineUploadSubtitle: "NetflixViewingHistory.csv・ViewingActivity.csv・netflix-report.zip をここにドロップ。",
    faqTitle: "Netflix エクスポート FAQ",
    faq: [
      {
        question: "日本語の YYYY/MM/DD 日付形式にも対応していますか？",
        answer: "はい。YYYY/MM/DD、MM/DD/YY、DD/MM/YY、DD.MM.YY を全行から自動判別して正確に読み取ります。",
      },
      {
        question: "なぜ行数より視聴時間が少なく表示されるのですか？",
        answer: "自動再生プレビュー（HOOK や TRAILER）を自動除外し、本編視聴分のみを正確に集計しているためです。",
      },
    ],
    backToAnalyzerLabel: "Netflix アナライザーを開く",
  },
}

export function getNetflixGuideContent(locale: Locale): NetflixGuideContent {
  return NETFLIX_GUIDE_CONTENT[locale] ?? NETFLIX_GUIDE_CONTENT.en
}

export function buildNetflixGuideMetadata(locale: Locale): Metadata {
  const guide = getNetflixGuideContent(locale)
  const path = localizeNetflixGuidePath(locale)
  return {
    title: guide.title,
    description: guide.description,
    alternates: {
      canonical: `${PLAYBACK_STATS_SITE_URL}${path}`,
      languages: getNetflixGuideLanguageAlternates(),
    },
    openGraph: {
      title: guide.title,
      description: guide.description,
      url: `${PLAYBACK_STATS_SITE_URL}${path}`,
      type: "article",
      images: [NETFLIX_GUIDE_OG_IMAGE],
    },
    twitter: {
      card: "summary_large_image",
      title: guide.title,
      description: guide.description,
      images: [NETFLIX_GUIDE_OG_IMAGE.url],
    },
  }
}

"use client"

import type React from "react"
import { useId, useRef, useState } from "react"
import { useRouter } from "next/navigation"
import {
  ArrowRight,
  ArrowUp,
  BarChart3,
  Clock3,
  Flame,
  Play,
  ReceiptText,
  Repeat2,
  Sparkles,
} from "lucide-react"

import CopyDesktopLinkButton from "@/components/copy-desktop-link-button"
import { trackEvent } from "@/lib/analytics"
import { localizeHome, type Locale } from "@/lib/i18n"
import { createSampleYoutubeSession, getSampleRoastPreview } from "@/lib/sample-datasets"
import { setYoutubeDatasetSession } from "@/lib/youtube-dataset-store"

type PreviewTab = "channels" | "replays" | "roast"
type PreviewPeriod = "2026" | "all"

interface YoutubeInteractivePreviewProps {
  locale?: Locale
}

interface SampleChannelRow {
  name: string
  count: number
  sharePct: number
  activeMonths: number
}

interface SampleVideoRow {
  title: string
  channel: string
  count: number
  activeMonths: number
}

interface PeriodSampleSnapshot {
  totalEvents: string
  channelsCount: number
  activeDays: number
  longestStreak: number
  peakHour: string
  lateNightPct: number
  busiestDayViews: number
  topChannels: ReadonlyArray<SampleChannelRow>
  topVideos: ReadonlyArray<SampleVideoRow>
}

// Derived directly from createSampleYoutubeSession() so clicking "Open full interactive sample"
// opens the exact matching interactive dashboard.
const SAMPLE_SNAPSHOTS: Record<PreviewPeriod, PeriodSampleSnapshot> = {
  "2026": {
    totalEvents: "836",
    channelsCount: 16,
    activeDays: 275,
    longestStreak: 87,
    peakHour: "23:00",
    lateNightPct: 55,
    busiestDayViews: 28,
    topChannels: [
      { name: "Veritasium", count: 153, sharePct: 18.3, activeMonths: 11 },
      { name: "Fireship", count: 130, sharePct: 15.6, activeMonths: 11 },
      { name: "Kurzgesagt – In a Nutshell", count: 116, sharePct: 13.9, activeMonths: 11 },
      { name: "Marques Brownlee", count: 71, sharePct: 8.5, activeMonths: 10 },
      { name: "3Blue1Brown", count: 65, sharePct: 7.8, activeMonths: 11 },
    ],
    topVideos: [
      {
        title: "Why No One Has Measured The Speed Of Light",
        channel: "Veritasium",
        count: 100,
        activeMonths: 11,
      },
      {
        title: "TIMELAPSE OF THE FUTURE: A Journey to the End of Time",
        channel: "Kurzgesagt – In a Nutshell",
        count: 83,
        activeMonths: 11,
      },
      {
        title: "100+ Web Development Things You Should Know",
        channel: "Fireship",
        count: 72,
        activeMonths: 11,
      },
    ],
  },
  all: {
    totalEvents: "1,112",
    channelsCount: 16,
    activeDays: 415,
    longestStreak: 87,
    peakHour: "23:00",
    lateNightPct: 55,
    busiestDayViews: 28,
    topChannels: [
      { name: "Veritasium", count: 202, sharePct: 18.2, activeMonths: 21 },
      { name: "Fireship", count: 172, sharePct: 15.5, activeMonths: 20 },
      { name: "Kurzgesagt – In a Nutshell", count: 147, sharePct: 13.2, activeMonths: 21 },
      { name: "Marques Brownlee", count: 100, sharePct: 9.0, activeMonths: 19 },
      { name: "3Blue1Brown", count: 85, sharePct: 7.6, activeMonths: 21 },
    ],
    topVideos: [
      {
        title: "Why No One Has Measured The Speed Of Light",
        channel: "Veritasium",
        count: 130,
        activeMonths: 21,
      },
      {
        title: "TIMELAPSE OF THE FUTURE: A Journey to the End of Time",
        channel: "Kurzgesagt – In a Nutshell",
        count: 102,
        activeMonths: 19,
      },
      {
        title: "100+ Web Development Things You Should Know",
        channel: "Fireship",
        count: 92,
        activeMonths: 20,
      },
    ],
  },
}

// 24-hour relative bar heights (00:00 -> 23:00) mirroring the night-owl sample profile
const SAMPLE_HOURLY_HEIGHTS = [
  64, 42, 16, 8, 6, 6, 8, 12, 16, 22, 24, 20,
  26, 24, 28, 30, 32, 36, 48, 54, 60, 66, 78, 100,
] as const

interface PreviewCopy {
  badge: string
  heading: string
  subheading: string
  periodAriaLabel: string
  period2026: string
  periodAll: string
  tablistAriaLabel: string
  tabs: Record<PreviewTab, string>
  kpiEvents: string
  kpiChannels: string
  kpiActiveDays: string
  kpiStreak: string
  streakUnit: string
  eventsUnit: string
  monthsUnit: string
  channelNote: string
  replaysHeading: string
  clockHeading: string
  peakHourLabel: string
  lateNightLabel: string
  busiestDayLabel: string
  viewsUnit: string
  roastBadgeLabel: string
  receiptHeader: string
  receiptPeriodLabel: string
  receiptPeakLabel: string
  receiptStreakLabel: string
  receiptFooter: string
  openSampleCta: string
  copyDesktopLabel: string
  copiedDesktopLabel: string
  jumpUploadLabel: string
}

const PREVIEW_COPY: Record<Locale, PreviewCopy> = {
  en: {
    badge: "Interactive sample preview",
    heading: "Try a live YouTube Recap dashboard—no Takeout file needed yet",
    subheading:
      "Switch between 2026 and All-time on a sample dataset to inspect ranked channels, repeat videos, viewing clock, AI Roast, and receipt cards before exporting your own file.",
    periodAriaLabel: "Preview time period",
    period2026: "2026",
    periodAll: "All-time",
    tablistAriaLabel: "Sample dashboard views",
    tabs: {
      channels: "Top Channels",
      replays: "Repeat Videos & Clock",
      roast: "AI Roast & Receipt",
    },
    kpiEvents: "Watch events",
    kpiChannels: "Channels",
    kpiActiveDays: "Active days",
    kpiStreak: "Best streak",
    streakUnit: "days",
    eventsUnit: "views",
    monthsUnit: "mo",
    channelNote:
      "Sample dataset preview. When you upload your own Takeout archive, it stays 100% local in your browser with year filters, streaks, share cards, and Top 100 search.",
    replaysHeading: "Most rewatched videos",
    clockHeading: "24-hour viewing clock",
    peakHourLabel: "Peak hour",
    lateNightLabel: "Late-night (22:00–02:59)",
    busiestDayLabel: "Busiest single day",
    viewsUnit: "views",
    roastBadgeLabel: "Sample AI Roast",
    receiptHeader: "PLAYBACK STATS // SAMPLE",
    receiptPeriodLabel: "PERIOD",
    receiptPeakLabel: "PEAK HOUR",
    receiptStreakLabel: "BEST STREAK",
    receiptFooter: "SHAREABLE 9:16 STORY & RECEIPT CARD",
    openSampleCta: "Open full interactive sample dashboard",
    copyDesktopLabel: "Copy link for desktop",
    copiedDesktopLabel: "Link copied",
    jumpUploadLabel: "Upload my Takeout file",
  },
  de: {
    badge: "Interaktive Beispielvorschau",
    heading: "YouTube-Rückblick live testen – noch ohne eigene Takeout-Datei",
    subheading:
      "Wechsle direkt im Beispieldatensatz zwischen 2026 und Gesamtzeit und entdecke Top-Kanäle, Dauerbrenner, 24-Stunden-Uhr, KI-Roast und Quittungskarte.",
    periodAriaLabel: "Vorschau-Zeitraum",
    period2026: "2026",
    periodAll: "Gesamt",
    tablistAriaLabel: "Beispiel-Dashboard-Ansichten",
    tabs: {
      channels: "Top-Kanäle",
      replays: "Dauerbrenner & Uhrzeit",
      roast: "KI-Roast & Quittung",
    },
    kpiEvents: "Aufrufe",
    kpiChannels: "Kanäle",
    kpiActiveDays: "Aktive Tage",
    kpiStreak: "Längste Serie",
    streakUnit: "Tage",
    eventsUnit: "Aufrufe",
    monthsUnit: "Mon.",
    channelNote:
      "Beispiel-Datensatz. Deine eigene Datei bleibt zu 100 % lokal im Browser – mit Jahresfiltern, Serien, Share-Karten und Top-100-Suche.",
    replaysHeading: "Meistwiederholte Videos",
    clockHeading: "24-Stunden-Uhr",
    peakHourLabel: "Spitzenstunde",
    lateNightLabel: "Nachtanteil (22–03 Uhr)",
    busiestDayLabel: "Aktivster Tag",
    viewsUnit: "Aufrufe",
    roastBadgeLabel: "Beispiel-KI-Roast",
    receiptHeader: "PLAYBACK STATS // BEISPIEL",
    receiptPeriodLabel: "ZEITRAUM",
    receiptPeakLabel: "SPITZENSTUNDE",
    receiptStreakLabel: "BESTE SERIE",
    receiptFooter: "TEILBARE 9:16-STORY & QUITTUNGSKARTE",
    openSampleCta: "Vollständiges Beispiel-Dashboard öffnen",
    copyDesktopLabel: "Link für Desktop kopieren",
    copiedDesktopLabel: "Link kopiert",
    jumpUploadLabel: "Eigene Takeout-Datei laden",
  },
  fr: {
    badge: "Aperçu interactif",
    heading: "Testez le tableau de bord YouTube en direct – sans fichier pour l’instant",
    subheading:
      "Basculez entre 2026 et tout l’historique sur un jeu de données d’exemple pour explorer les top chaînes, vidéos rejouées, horloge 24 h, Roast IA et reçu.",
    periodAriaLabel: "Période d’aperçu",
    period2026: "2026",
    periodAll: "Tout",
    tablistAriaLabel: "Vues d’exemple du tableau de bord",
    tabs: {
      channels: "Top chaînes",
      replays: "Vidéos rejouées & Horloge",
      roast: "Roast IA & Reçu",
    },
    kpiEvents: "Vues",
    kpiChannels: "Chaînes",
    kpiActiveDays: "Jours actifs",
    kpiStreak: "Meilleure série",
    streakUnit: "j",
    eventsUnit: "vues",
    monthsUnit: "mois",
    channelNote:
      "Données d’exemple. Votre export reste 100 % local dans votre navigateur, avec filtres annuels, cartes de partage et recherche Top 100.",
    replaysHeading: "Vidéos les plus revues",
    clockHeading: "Horloge sur 24 heures",
    peakHourLabel: "Heure de pic",
    lateNightLabel: "Nocturne (22h–03h)",
    busiestDayLabel: "Jour record",
    viewsUnit: "vues",
    roastBadgeLabel: "Exemple Roast IA",
    receiptHeader: "PLAYBACK STATS // EXEMPLE",
    receiptPeriodLabel: "PÉRIODE",
    receiptPeakLabel: "HEURE DE PIC",
    receiptStreakLabel: "SÉRIE RECORD",
    receiptFooter: "CARTE STORY 9:16 & REÇU PARTAGEABLE",
    openSampleCta: "Ouvrir le tableau de bord d’exemple",
    copyDesktopLabel: "Copier le lien pour ordinateur",
    copiedDesktopLabel: "Lien copié",
    jumpUploadLabel: "Importer mon fichier Takeout",
  },
  es: {
    badge: "Vista previa interactiva",
    heading: "Prueba un resumen interactivo de YouTube sin subir tu archivo todavía",
    subheading:
      "Cambia entre 2026 e histórico en un conjunto de datos de ejemplo para ver top canales, videos repetidos, reloj de 24 h, Roast IA y tarjeta de recibo.",
    periodAriaLabel: "Periodo de vista previa",
    period2026: "2026",
    periodAll: "Histórico",
    tablistAriaLabel: "Vistas del panel de ejemplo",
    tabs: {
      channels: "Top canales",
      replays: "Videos repetidos y horario",
      roast: "Roast IA y recibo",
    },
    kpiEvents: "Reproducciones",
    kpiChannels: "Canales",
    kpiActiveDays: "Días activos",
    kpiStreak: "Mejor racha",
    streakUnit: "días",
    eventsUnit: "vistas",
    monthsUnit: "meses",
    channelNote:
      "Datos de ejemplo. Tu propio archivo se procesa 100 % en tu navegador con filtros por año, rachas, tarjetas y búsqueda Top 100.",
    replaysHeading: "Videos más repetidos",
    clockHeading: "Reloj de 24 horas",
    peakHourLabel: "Hora pico",
    lateNightLabel: "Madrugada (22:00–02:59)",
    busiestDayLabel: "Día más activo",
    viewsUnit: "vistas",
    roastBadgeLabel: "Ejemplo de Roast IA",
    receiptHeader: "PLAYBACK STATS // EJEMPLO",
    receiptPeriodLabel: "PERIODO",
    receiptPeakLabel: "HORA PICO",
    receiptStreakLabel: "MEJOR RACHA",
    receiptFooter: "HISTORIA 9:16 Y RECIBO COMPARTIBLE",
    openSampleCta: "Abrir panel interactivo de ejemplo",
    copyDesktopLabel: "Copiar enlace para PC",
    copiedDesktopLabel: "Enlace copiado",
    jumpUploadLabel: "Subir mi archivo Takeout",
  },
  ja: {
    badge: "インタラクティブ・サンプルプレビュー",
    heading: "ファイルなしでもOK：YouTube分析ダッシュボードを今すぐ体験",
    subheading:
      "サンプルデータで2026年・全期間を切り替えながら、よく見たチャンネル、リピート動画、24時間リズム、AI毒舌診断、レシートカードを体験できます。",
    periodAriaLabel: "プレビュー期間の切り替え",
    period2026: "2026年",
    periodAll: "全期間",
    tablistAriaLabel: "サンプルダッシュボードの表示タブ",
    tabs: {
      channels: "よく見たチャンネル",
      replays: "リピート動画＆時間帯",
      roast: "AI毒舌診断＆レシート",
    },
    kpiEvents: "視聴イベント",
    kpiChannels: "チャンネル数",
    kpiActiveDays: "視聴日数",
    kpiStreak: "最長連続記録",
    streakUnit: "日",
    eventsUnit: "回",
    monthsUnit: "ヶ月",
    channelNote:
      "これはサンプル表示です。ご自身の履歴ファイルはブラウザ内だけで処理され、年別切替・共有カード・Top 100検索が使えます。",
    replaysHeading: "リピート再生が多い動画",
    clockHeading: "24時間 視聴リズム",
    peakHourLabel: "ピーク時間帯",
    lateNightLabel: "深夜帯 (22:00–02:59)",
    busiestDayLabel: "最多視聴日",
    viewsUnit: "回",
    roastBadgeLabel: "サンプル AI毒舌診断",
    receiptHeader: "PLAYBACK STATS // SAMPLE",
    receiptPeriodLabel: "対象期間",
    receiptPeakLabel: "ピーク時間",
    receiptStreakLabel: "最長連続",
    receiptFooter: "9:16ストーリー＆レシート画像を作成可能",
    openSampleCta: "フル版のサンプルダッシュボードを開く",
    copyDesktopLabel: "PC用にリンクをコピー",
    copiedDesktopLabel: "コピーしました",
    jumpUploadLabel: "自分のTakeoutを読み込む",
  },
}

const TAB_ORDER: readonly PreviewTab[] = ["channels", "replays", "roast"]

export default function YoutubeInteractivePreview({
  locale = "en",
}: YoutubeInteractivePreviewProps) {
  const router = useRouter()
  const baseId = useId()
  const [activeTab, setActiveTab] = useState<PreviewTab>("channels")
  const [period, setPeriod] = useState<PreviewPeriod>("2026")
  const tabRefs = useRef<Record<PreviewTab, HTMLButtonElement | null>>({
    channels: null,
    replays: null,
    roast: null,
  })

  const copy = PREVIEW_COPY[locale] ?? PREVIEW_COPY.en
  const snapshot = SAMPLE_SNAPSHOTS[period]
  const sampleRoast = getSampleRoastPreview("youtube", locale)
  const maxChannelCount = snapshot.topChannels[0]?.count ?? 1

  const selectTab = (nextTab: PreviewTab) => {
    if (nextTab === activeTab) return
    setActiveTab(nextTab)
    trackEvent("landing_preview_tab_switch", {
      locale,
      tab: nextTab,
      period,
    })
    tabRefs.current[nextTab]?.scrollIntoView({ block: "nearest", inline: "nearest" })
  }

  const selectPeriod = (nextPeriod: PreviewPeriod) => {
    if (nextPeriod === period) return
    setPeriod(nextPeriod)
    trackEvent("landing_preview_period_toggle", {
      locale,
      period: nextPeriod,
      tab: activeTab,
    })
  }

  const handleTabKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>, current: PreviewTab) => {
    const idx = TAB_ORDER.indexOf(current)
    let nextIdx: number | null = null
    if (event.key === "ArrowRight") nextIdx = (idx + 1) % TAB_ORDER.length
    else if (event.key === "ArrowLeft") nextIdx = (idx - 1 + TAB_ORDER.length) % TAB_ORDER.length
    else if (event.key === "Home") nextIdx = 0
    else if (event.key === "End") nextIdx = TAB_ORDER.length - 1
    if (nextIdx === null) return

    event.preventDefault()
    const targetTab = TAB_ORDER[nextIdx]
    const btn = tabRefs.current[targetTab]
    btn?.focus()
    btn?.scrollIntoView({ block: "nearest", inline: "nearest" })
  }

  const handleOpenFullSample = () => {
    trackEvent("sample_recap_open", {
      platform: "youtube",
      locale,
      surface: "landing_preview",
      tab: activeTab,
      period,
    })
    const sampleSession = { ...createSampleYoutubeSession(), locale }
    setYoutubeDatasetSession(sampleSession)
    const params = new URLSearchParams({
      sample: "1",
      period: period === "all" ? "all" : "2026",
    })
    if (locale !== "en") params.set("lang", locale)
    router.push(`/dashboard?${params.toString()}`)
  }

  const desktopUrl =
    locale === "en"
      ? "https://playbackstats.com/?period=2026#upload"
      : `https://playbackstats.com${localizeHome(locale)}#upload`

  return (
    <section
      id="live-preview"
      aria-labelledby={`${baseId}-heading`}
      className="scroll-mt-20 border-b border-white/[0.07] py-14 sm:py-20"
    >
      <div className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
        <div
          className="overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-b from-zinc-900/90 via-zinc-950 to-zinc-950 shadow-2xl shadow-black/40"
          style={{ contain: "layout style paint" }}
        >
          <div className="border-b border-white/[0.08] px-5 py-5 sm:px-7 sm:py-6">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
              <div className="max-w-2xl">
                <div className="inline-flex items-center gap-2 rounded-full border border-red-400/25 bg-red-500/10 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-red-200">
                  <Sparkles className="h-3 w-3" aria-hidden="true" />
                  <span>{copy.badge}</span>
                </div>
                <h2
                  id={`${baseId}-heading`}
                  className="mt-3 text-xl font-bold tracking-tight text-white sm:text-2xl lg:text-3xl"
                >
                  {copy.heading}
                </h2>
                <p className="mt-1.5 text-sm leading-6 text-zinc-400">{copy.subheading}</p>
              </div>

              <div
                role="group"
                aria-label={copy.periodAriaLabel}
                className="inline-flex shrink-0 self-start rounded-xl border border-white/10 bg-black/40 p-1 sm:self-end"
              >
                {(["2026", "all"] as const).map((option) => {
                  const isSelected = period === option
                  return (
                    <button
                      key={option}
                      type="button"
                      aria-pressed={isSelected}
                      onClick={() => selectPeriod(option)}
                      className={`min-h-8 rounded-lg px-3 py-1 text-xs font-medium transition-colors ${
                        isSelected
                          ? "bg-red-500 text-white shadow-sm"
                          : "text-zinc-400 hover:text-white"
                      }`}
                    >
                      {option === "2026" ? copy.period2026 : copy.periodAll}
                    </button>
                  )
                })}
              </div>
            </div>

            <div
              role="tablist"
              aria-label={copy.tablistAriaLabel}
              className="mt-5 flex flex-nowrap gap-1 overflow-x-auto border-b border-white/[0.08]"
            >
              {TAB_ORDER.map((tabId) => {
                const selected = activeTab === tabId
                const Icon =
                  tabId === "channels" ? BarChart3 : tabId === "replays" ? Repeat2 : Flame
                return (
                  <button
                    key={tabId}
                    ref={(node) => {
                      tabRefs.current[tabId] = node
                    }}
                    id={`${baseId}-tab-${tabId}`}
                    type="button"
                    role="tab"
                    aria-selected={selected}
                    tabIndex={selected ? 0 : -1}
                    onClick={() => selectTab(tabId)}
                    onKeyDown={(event) => handleTabKeyDown(event, tabId)}
                    className="relative inline-flex shrink-0 items-center gap-2 whitespace-nowrap px-3.5 py-2.5 text-xs font-medium text-zinc-400 transition-colors hover:text-zinc-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-400/70 aria-selected:text-white after:pointer-events-none after:absolute after:inset-x-0 after:bottom-0 after:border-b-2 after:border-transparent aria-selected:after:border-red-400 sm:text-sm"
                  >
                    <Icon className="h-3.5 w-3.5 shrink-0 text-red-300" aria-hidden="true" />
                    <span>{copy.tabs[tabId]}</span>
                  </button>
                )
              })}
            </div>
          </div>

          <div className="px-5 py-5 sm:px-7 sm:py-6">
            {/* Panel 1: Top Channels */}
            <div
              role="tabpanel"
              aria-labelledby={`${baseId}-tab-channels`}
              tabIndex={activeTab === "channels" ? 0 : undefined}
              hidden={activeTab !== "channels"}
            >
              <div className="min-h-[304px] sm:min-h-[384px]">
                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                  <div className="rounded-2xl border border-white/[0.07] bg-white/[0.03] px-3.5 py-2">
                    <p className="text-[11px] text-zinc-500">{copy.kpiEvents}</p>
                    <p className="mt-0.5 font-mono text-lg font-bold tabular-nums text-white">
                      {snapshot.totalEvents}
                    </p>
                  </div>
                  <div className="rounded-2xl border border-white/[0.07] bg-white/[0.03] px-3.5 py-2">
                    <p className="text-[11px] text-zinc-500">{copy.kpiChannels}</p>
                    <p className="mt-0.5 font-mono text-lg font-bold tabular-nums text-white">
                      {snapshot.channelsCount}
                    </p>
                  </div>
                  <div className="rounded-2xl border border-white/[0.07] bg-white/[0.03] px-3.5 py-2">
                    <p className="text-[11px] text-zinc-500">{copy.kpiActiveDays}</p>
                    <p className="mt-0.5 font-mono text-lg font-bold tabular-nums text-white">
                      {snapshot.activeDays}
                    </p>
                  </div>
                  <div className="rounded-2xl border border-white/[0.07] bg-white/[0.03] px-3.5 py-2">
                    <p className="text-[11px] text-zinc-500">{copy.kpiStreak}</p>
                    <p className="mt-0.5 font-mono text-lg font-bold tabular-nums text-red-300">
                      {snapshot.longestStreak} {copy.streakUnit}
                    </p>
                  </div>
                </div>

                <ol className="mt-3.5 space-y-2">
                  {snapshot.topChannels.map((channel, index) => {
                    const barWidth = Math.max(14, Math.round((channel.count / maxChannelCount) * 100))
                    return (
                      <li
                        key={channel.name}
                        className="rounded-xl border border-white/[0.06] bg-white/[0.025] px-3.5 py-2"
                      >
                        <div className="flex items-center justify-between gap-3 text-xs sm:text-sm">
                          <div className="flex min-w-0 items-center gap-2.5">
                            <span
                              className={`inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-md font-mono text-[11px] font-bold ${
                                index === 0
                                  ? "bg-red-500/25 text-red-200"
                                  : "bg-white/[0.06] text-zinc-400"
                              }`}
                            >
                              {index + 1}
                            </span>
                            <span className="truncate font-medium text-white">{channel.name}</span>
                          </div>
                          <div className="flex shrink-0 items-center gap-2.5 font-mono text-xs tabular-nums">
                            <span className="text-zinc-200">
                              {channel.count} {copy.eventsUnit}
                            </span>
                            <span className="hidden text-zinc-500 sm:inline">
                              {channel.sharePct.toFixed(1)}% · {channel.activeMonths} {copy.monthsUnit}
                            </span>
                          </div>
                        </div>
                        <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-white/[0.06]">
                          <div
                            className="h-full rounded-full bg-gradient-to-r from-red-500 to-rose-400 transition-[width] duration-300"
                            style={{ width: `${barWidth}%` }}
                          />
                        </div>
                      </li>
                    )
                  })}
                </ol>

                <p className="mt-2.5 text-xs leading-5 text-zinc-500">{copy.channelNote}</p>
              </div>
            </div>

            {/* Panel 2: Repeat Videos & 24h Clock */}
            <div
              role="tabpanel"
              aria-labelledby={`${baseId}-tab-replays`}
              tabIndex={activeTab === "replays" ? 0 : undefined}
              hidden={activeTab !== "replays"}
            >
              <div className="grid min-h-[304px] gap-4 sm:min-h-[384px] lg:grid-cols-[1.15fr_0.85fr]">
                <div className="rounded-2xl border border-white/[0.07] bg-white/[0.025] p-4">
                  <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-red-200">
                    <Repeat2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{copy.replaysHeading}</span>
                  </div>
                  <ol className="mt-3.5 space-y-2.5">
                    {snapshot.topVideos.map((video, index) => (
                      <li
                        key={video.title}
                        className="flex items-start justify-between gap-3 rounded-xl border border-white/[0.06] bg-black/30 px-3.5 py-2.5"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-xs font-medium text-white sm:text-sm">
                            <span className="mr-1.5 font-mono text-zinc-500">#{index + 1}</span>
                            {video.title}
                          </p>
                          <p className="mt-0.5 text-xs text-zinc-400">
                            {video.channel} · {video.activeMonths} {copy.monthsUnit}
                          </p>
                        </div>
                        <span className="shrink-0 rounded-lg border border-red-400/25 bg-red-500/10 px-2 py-1 font-mono text-xs font-semibold tabular-nums text-red-200">
                          {video.count}×
                        </span>
                      </li>
                    ))}
                  </ol>
                </div>

                <div className="flex flex-col justify-between rounded-2xl border border-white/[0.07] bg-white/[0.025] p-4">
                  <div>
                    <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-red-200">
                      <Clock3 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{copy.clockHeading}</span>
                    </div>

                    <div
                      className="mt-4 flex h-24 items-end gap-1 rounded-xl border border-white/[0.06] bg-black/30 px-2.5 pb-2 pt-3"
                      aria-hidden="true"
                    >
                      {SAMPLE_HOURLY_HEIGHTS.map((height, hour) => {
                        const isLateNight = hour >= 22 || hour <= 1
                        return (
                          <span
                            key={hour}
                            className={`flex-1 rounded-t-sm ${
                              hour === 23
                                ? "bg-red-400"
                                : isLateNight
                                  ? "bg-red-500/60"
                                  : "bg-white/20"
                            }`}
                            style={{ height: `${height}%` }}
                          />
                        )
                      })}
                    </div>
                    <div className="mt-1.5 flex justify-between font-mono text-[10px] text-zinc-500">
                      <span>00:00</span>
                      <span>06:00</span>
                      <span>12:00</span>
                      <span>18:00</span>
                      <span>23:00</span>
                    </div>
                  </div>

                  <dl className="mt-4 grid grid-cols-3 gap-2 border-t border-white/[0.07] pt-3">
                    <div>
                      <dt className="text-[11px] text-zinc-500">{copy.peakHourLabel}</dt>
                      <dd className="mt-0.5 font-mono text-sm font-bold text-white">
                        {snapshot.peakHour}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[11px] text-zinc-500">{copy.lateNightLabel}</dt>
                      <dd className="mt-0.5 font-mono text-sm font-bold text-red-300">
                        {snapshot.lateNightPct}%
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[11px] text-zinc-500">{copy.busiestDayLabel}</dt>
                      <dd className="mt-0.5 font-mono text-sm font-bold text-white">
                        {snapshot.busiestDayViews} {copy.viewsUnit}
                      </dd>
                    </div>
                  </dl>
                </div>
              </div>
            </div>

            {/* Panel 3: AI Roast & Receipt Card */}
            <div
              role="tabpanel"
              aria-labelledby={`${baseId}-tab-roast`}
              tabIndex={activeTab === "roast" ? 0 : undefined}
              hidden={activeTab !== "roast"}
            >
              <div className="grid min-h-[304px] gap-4 sm:min-h-[384px] lg:grid-cols-[1.15fr_0.85fr]">
                <div className="flex flex-col justify-between rounded-2xl border border-amber-400/20 bg-gradient-to-br from-amber-500/[0.08] via-white/[0.02] to-transparent p-4 sm:p-5">
                  <div>
                    <div className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/30 bg-amber-400/10 px-2.5 py-0.5 text-[11px] font-semibold text-amber-200">
                      <Flame className="h-3 w-3" aria-hidden="true" />
                      <span>{copy.roastBadgeLabel}</span>
                    </div>
                    <p className="mt-3 text-lg font-bold tracking-tight text-white">
                      “{sampleRoast.badge}”
                    </p>
                    <div className="mt-3 space-y-2 text-sm leading-6 text-zinc-300">
                      {sampleRoast.teaserLines.map((line) => (
                        <p key={line}>{line}</p>
                      ))}
                    </div>
                  </div>
                  <p className="mt-4 border-t border-white/10 pt-3 text-xs font-medium text-amber-200/90">
                    {sampleRoast.verdict}
                  </p>
                </div>

                <div className="flex flex-col justify-between rounded-2xl border border-white/15 bg-zinc-900/90 p-4 font-mono text-xs text-zinc-200 shadow-inner">
                  <div>
                    <div className="flex items-center justify-between border-b border-dashed border-white/20 pb-2.5">
                      <span className="inline-flex items-center gap-1.5 font-semibold text-white">
                        <ReceiptText className="h-3.5 w-3.5 text-red-300" aria-hidden="true" />
                        {copy.receiptHeader}
                      </span>
                      <span className="text-[10px] text-zinc-400">
                        {period === "2026" ? copy.period2026 : copy.periodAll}
                      </span>
                    </div>
                    <div className="mt-3 space-y-1.5">
                      {snapshot.topChannels.slice(0, 3).map((channel, index) => (
                        <div key={channel.name} className="flex items-center justify-between gap-2">
                          <span className="truncate text-zinc-300">
                            0{index + 1} {channel.name}
                          </span>
                          <span className="shrink-0 tabular-nums text-white">{channel.count}</span>
                        </div>
                      ))}
                    </div>
                    <div className="mt-3 space-y-1 border-t border-dashed border-white/20 pt-2.5 text-[11px] text-zinc-400">
                      <div className="flex justify-between">
                        <span>{copy.receiptPeriodLabel}</span>
                        <span className="text-zinc-200">
                          {period === "2026" ? copy.period2026 : copy.periodAll}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span>{copy.receiptPeakLabel}</span>
                        <span className="text-zinc-200">{snapshot.peakHour}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>{copy.receiptStreakLabel}</span>
                        <span className="text-red-300">
                          {snapshot.longestStreak} {copy.streakUnit}
                        </span>
                      </div>
                    </div>
                  </div>
                  <p className="mt-3 border-t border-dashed border-white/20 pt-2.5 text-center text-[10px] tracking-[0.12em] text-zinc-400">
                    {copy.receiptFooter}
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="flex flex-col gap-3 border-t border-white/[0.08] bg-white/[0.02] px-5 py-4 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:px-7">
            <button
              type="button"
              onClick={handleOpenFullSample}
              className="inline-flex min-h-10 items-center justify-center gap-2 rounded-xl bg-red-500 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-red-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-300"
            >
              <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
              <span>{copy.openSampleCta}</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>

            <div className="flex flex-wrap items-center gap-2.5">
              <CopyDesktopLinkButton
                url={desktopUrl}
                label={copy.copyDesktopLabel}
                copiedLabel={copy.copiedDesktopLabel}
                surface="youtube_landing_preview"
                showNativeShare
              />
              <a
                href="#upload"
                onClick={() =>
                  trackEvent("landing_preview_upload_jump", {
                    locale,
                    tab: activeTab,
                    period,
                  })
                }
                className="inline-flex min-h-8 items-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.03] px-2.5 py-1 text-xs font-medium text-zinc-300 transition-colors hover:border-white/20 hover:bg-white/[0.08] hover:text-white"
              >
                <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{copy.jumpUploadLabel}</span>
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

"use client"

import { useMemo, useState, useSyncExternalStore } from "react"
import {
  FacebookIcon,
  FacebookShareButton,
  RedditIcon,
  TwitterShareButton,
  WhatsappIcon,
  WhatsappShareButton,
  XIcon,
} from "react-share"
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts"
import {
  CalendarDays,
  CheckCircle2,
  Clock3,
  Database,
  Disc3,
  Headphones,
  Info,
  ListMusic,
  Lock,
  Mic2,
  Play,
  Radio,
  RotateCcw,
  Shuffle,
  SkipForward,
  Sparkles,
  Unlock,
  WifiOff,
} from "lucide-react"

import CopyDesktopLinkButton from "@/components/copy-desktop-link-button"
import AiRoastCard from "@/components/dashboard/ai-roast-card"
import DataExportCard from "@/components/dashboard/data-export-card"
import DeepRankingsVault from "@/components/dashboard/deep-rankings-vault"
import StoryVideoExportControls from "@/components/dashboard/story-video-export-controls"
import NewYearPromoCard from "@/components/new-year-promo-card"
import RecapPlusModal, { type RecapPlusModalView } from "@/components/recap-plus-modal"
import SpotifyDnaCard from "@/components/spotify/spotify-dna-card"
import SpotifyInsightsExplorer from "@/components/spotify/spotify-insights-explorer"
import SpotifyTrackRankingRow from "@/components/spotify/spotify-track-ranking-row"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { trackEvent } from "@/lib/analytics"
import {
  downloadSpotifyCsv,
  downloadSpotifyHistoryCsv,
  getSpotifyHistoryPreview,
  getSpotifySummaryPreview,
} from "@/lib/csv-export"
import type { Locale } from "@/lib/i18n"
import {
  getPlusStatusSnapshot,
  savePendingDataset,
  subscribePlusStatus,
} from "@/lib/recap-plus-client"
import { getRecapPlusCopy, type PlusFeatureSource, type PlusUpgradeRequest } from "@/lib/recap-plus-i18n"
import type { RoastSummaryInput } from "@/lib/roast-schema"
import type { ShareCardTemplate } from "@/lib/share-card-canvas"
import { localizeSpotifyPath } from "@/lib/spotify-i18n"
import { buildSpotifyShareCardModel } from "@/lib/spotify-share-card"
import {
  analyzeSpotifyStreams,
  getSpotifyAvailableYears,
  type SpotifyAnalysis,
  type SpotifyAnalysisRange,
  type SpotifyDataset,
} from "@/lib/spotify-analysis"

interface SpotifyDashboardProps {
  dataset: SpotifyDataset
  initialRange?: SpotifyAnalysisRange
  locale?: Locale
  onReset: () => void
}

const SAMPLE_BANNER_COPY: Record<
  Locale,
  {
    regionLabel: string
    title: string
    body: string
    copyDesktop: string
    copiedDesktop: string
    uploadCta: string
  }
> = {
  en: {
    regionLabel: "Sample Spotify recap preview notice",
    title: "Interactive sample Spotify recap",
    body: " — explore every chart, AI Roast preview, and DNA card. Ready for your own export?",
    copyDesktop: "Copy link for desktop",
    copiedDesktop: "Link copied",
    uploadCta: "Upload my files",
  },
  de: {
    regionLabel: "Hinweis zur Spotify-Beispielvorschau",
    title: "Interaktiver Spotify-Beispielrückblick",
    body: " — teste alle Diagramme, KI-Roast-Vorschau und DNA-Karte. Bereit für deinen eigenen Export?",
    copyDesktop: "Link für Desktop kopieren",
    copiedDesktop: "Link kopiert",
    uploadCta: "Eigene Dateien laden",
  },
  fr: {
    regionLabel: "Bannière d’aperçu exemple Spotify",
    title: "Récapitulatif Spotify interactif (exemple)",
    body: " — explorez chaque graphique, l’aperçu Roast IA et la carte ADN. Prêt pour votre export ?",
    copyDesktop: "Copier le lien pour ordinateur",
    copiedDesktop: "Lien copié",
    uploadCta: "Importer mes fichiers",
  },
  es: {
    regionLabel: "Aviso de vista previa de ejemplo de Spotify",
    title: "Resumen interactivo de Spotify (ejemplo)",
    body: " — explora cada gráfico, vista previa de Roast IA y tarjeta ADN. ¿Listo para subir tu archivo?",
    copyDesktop: "Copiar enlace para PC",
    copiedDesktop: "Enlace copiado",
    uploadCta: "Subir mis archivos",
  },
  ja: {
    regionLabel: "Spotify サンプル表示のご案内",
    title: "Spotify インタラクティブ見本",
    body: " — すべてのグラフ・AI毒舌プレビュー・DNAカードを体験できます。ご自身のデータもすぐ分析できます。",
    copyDesktop: "PC用にリンクをコピー",
    copiedDesktop: "コピーしました",
    uploadCta: "自分のファイルを読み込む",
  },
}

const insightToneClasses: Record<SpotifyAnalysis["insights"][number]["tone"], string> = {
  green: "border-emerald-400/20 bg-emerald-400/[0.07] text-emerald-200",
  violet: "border-violet-400/20 bg-violet-400/[0.07] text-violet-200",
  amber: "border-amber-400/20 bg-amber-400/[0.07] text-amber-200",
  sky: "border-sky-400/20 bg-sky-400/[0.07] text-sky-200",
}

function formatNumber(value: number, maximumFractionDigits = 1): string {
  return value.toLocaleString(undefined, { maximumFractionDigits })
}

function formatHours(hours: number): string {
  if (hours < 1) return `${Math.round(hours * 60)} min`
  return `${formatNumber(hours)} hr`
}

function formatPercentage(value: number | undefined): string {
  if (value === undefined) return "—"
  if (value > 0 && value < 0.1) return "<0.1%"
  return `${formatNumber(value)}%`
}

function formatDate(timestamp: number): string {
  return new Date(timestamp).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  })
}

function formatMonth(month: string): string {
  return new Date(`${month}-01T00:00:00`).toLocaleDateString(undefined, {
    month: "short",
    year: "2-digit",
  })
}

function MonthlyTooltip({ active, payload, label }: any) {
  if (!active || !payload?.length) return null
  const item = payload[0]?.payload
  return (
    <div className="rounded-xl border border-white/10 bg-zinc-950/95 px-4 py-3 text-sm shadow-2xl backdrop-blur">
      <p className="mb-2 font-medium text-white">{formatMonth(label)}</p>
      <p className="text-[#4ade80]">{formatNumber(item.hours, 2)} listening hours</p>
      <p className="mt-1 text-zinc-400">{item.plays.toLocaleString()} qualified plays</p>
    </div>
  )
}

function RhythmTooltip({ active, payload, label, unit, formatLabel = (value: unknown) => String(value) }: any) {
  if (!active || !payload?.length) return null
  return (
    <div className="rounded-xl border border-white/10 bg-zinc-950/95 px-4 py-3 text-sm shadow-2xl backdrop-blur">
      <p className="font-medium text-white">{formatLabel(label)}</p>
      <p className="mt-1 text-[#4ade80]">
        {formatNumber(Number(payload[0]?.value || 0))} {unit}
      </p>
    </div>
  )
}

function ChartCard({
  title,
  description,
  children,
  className = "",
}: {
  title: string
  description: string
  children: React.ReactNode
  className?: string
}) {
  return (
    <Card className={`border-white/10 bg-white/[0.035] text-white shadow-xl shadow-black/10 ${className}`}>
      <CardHeader className="pb-3">
        <CardTitle className="text-lg">{title}</CardTitle>
        <p className="text-sm leading-6 text-zinc-400">{description}</p>
      </CardHeader>
      <CardContent>{children}</CardContent>
    </Card>
  )
}

function RankingRow({
  rank,
  title,
  subtitle,
  value,
  percentage,
}: {
  rank: number
  title: string
  subtitle: string
  value: string
  percentage: number
}) {
  return (
    <div className="group relative overflow-hidden rounded-2xl border border-white/[0.07] bg-white/[0.025] p-4 transition-colors hover:bg-white/[0.05]">
      <div
        className="absolute inset-y-0 left-0 bg-[#1DB954]/[0.08] transition-all group-hover:bg-[#1DB954]/[0.12]"
        style={{ width: `${Math.max(2, percentage)}%` }}
      />
      <div className="relative flex items-center gap-3">
        <span className="w-7 shrink-0 font-mono text-sm font-semibold text-[#4ade80]">{String(rank).padStart(2, "0")}</span>
        <div className="min-w-0 flex-1">
          <p className="truncate font-medium text-white" title={title}>{title}</p>
          <p className="mt-1 truncate text-xs text-zinc-500" title={subtitle}>{subtitle}</p>
        </div>
        <span className="shrink-0 text-sm font-semibold text-zinc-200">{value}</span>
      </div>
    </div>
  )
}

export default function SpotifyDashboard({
  dataset,
  initialRange = "all",
  locale = "en",
  onReset,
}: SpotifyDashboardProps) {
  const spotifyPath = localizeSpotifyPath(locale)
  const shareUrl = `https://playbackstats.com${spotifyPath}`
  const sampleBannerCopy = SAMPLE_BANNER_COPY[locale] ?? SAMPLE_BANNER_COPY.en
  const [range, setRange] = useState<SpotifyAnalysisRange>(initialRange)
  const [activeTrackId, setActiveTrackId] = useState<string | null>(null)
  const isPlus = useSyncExternalStore(subscribePlusStatus, getPlusStatusSnapshot, () => false)
  const [roastVerdict, setRoastVerdict] = useState<string | undefined>(undefined)
  const [requestedTemplate, setRequestedTemplate] = useState<ShareCardTemplate | null>(null)
  const [plusModal, setPlusModal] = useState<{
    open: boolean
    view: RecapPlusModalView
    source: PlusFeatureSource
    previewCardUrl?: string | null
    previewItems?: PlusUpgradeRequest["previewItems"]
    contextHighlight?: string | null
    freeDownloadFallback?: (() => void) | null
  }>({ open: false, view: "upgrade", source: "general" })

  const openPlusModal = (
    source: PlusFeatureSource,
    view?: RecapPlusModalView,
    request?: PlusUpgradeRequest,
  ) => {
    setPlusModal({
      open: true,
      view: view ?? (isPlus ? "status" : "upgrade"),
      source,
      previewCardUrl: request?.previewCardUrl ?? null,
      previewItems: request?.previewItems ?? null,
      contextHighlight: request?.contextHighlight ?? null,
      freeDownloadFallback: request?.freeDownloadFallback ?? null,
    })
  }

  const handleJumpFromPlusModal = (section: "ai_roast" | "video" | "dna" | "csv") => {
    const idMap = {
      ai_roast: "ai-roast-studio",
      video: "spotify-plus-exports",
      dna: "spotify-dna-studio",
      csv: "csv-export-card",
    } as const
    document.getElementById(idMap[section])?.scrollIntoView({ behavior: "smooth" })
  }
  const availableYears = useMemo(() => getSpotifyAvailableYears(dataset), [dataset])
  const analysis = useMemo(() => analyzeSpotifyStreams(dataset, range), [dataset, range])
  const activeRangeStreams = useMemo(
    () =>
      dataset.streams.filter(
        (stream) => stream.timestamp >= analysis.range.startAt && stream.timestamp <= analysis.range.endAt,
      ),
    [analysis.range.endAt, analysis.range.startAt, dataset.streams],
  )
  const spotifyShareCardModel = useMemo(() => buildSpotifyShareCardModel({ analysis }), [analysis])
  const spotifySummaryCsvPreview = useMemo(() => getSpotifySummaryPreview(analysis, 5), [analysis])
  const spotifyHistoryCsvPreview = useMemo(
    () => getSpotifyHistoryPreview(activeRangeStreams, 5),
    [activeRangeStreams],
  )

  const roastSummary = useMemo<RoastSummaryInput>(() => {
    const peakHourEntry = analysis.hourly.reduce(
      (best, cur) => (cur.minutes > best.minutes ? cur : best),
      analysis.hourly[0] ?? { hour: 21, minutes: 0 },
    )
    const favWeekday = analysis.weekdays.reduce(
      (best, cur) => (cur.minutes > best.minutes ? cur : best),
      analysis.weekdays[0] ?? { day: "Saturday", minutes: 0 },
    )
    const h = peakHourEntry.hour
    const suffix = h >= 12 ? "PM" : "AM"
    const peakHourLabel = `${h % 12 || 12}:00 ${suffix}`
    return {
      platform: "spotify",
      locale,
      periodLabel: (
        range === "all" ? "All time" : range === "last12Months" ? "Latest 12 months" : range.replace("year:", "")
      ).slice(0, 48),
      totalEvents: analysis.summary.totalPlays,
      totalHours: Number(analysis.summary.totalHours.toFixed(1)),
      uniqueCreators: analysis.summary.uniqueArtists,
      dailyAverage: Number(analysis.summary.averageMinutesPerActiveDay.toFixed(1)),
      peakHourLabel: peakHourLabel.slice(0, 24),
      favoriteDay: favWeekday.day.slice(0, 24),
      longestStreak: analysis.summary.longestStreak,
      busiestDay: {
        date: analysis.peakDay.date.slice(0, 32),
        metric: `${analysis.peakDay.hours.toFixed(1)} hours`.slice(0, 48),
      },
      topCreators: analysis.topArtists
        .slice(0, 12)
        .map((artist) => ({
          name: artist.name.trim().slice(0, 80),
          metric: `${artist.hours.toFixed(1)} hr (${artist.plays} plays)`.slice(0, 32),
        }))
        .filter((artist) => artist.name.length > 0),
      topRepeats: analysis.topTracks
        .slice(0, 8)
        .map((track) => ({
          title: track.name.trim().slice(0, 110),
          creator: track.artist.trim().slice(0, 80) || undefined,
          plays: track.plays,
        }))
        .filter((track) => track.title.length > 0 && track.plays > 0),
    }
  }, [analysis, locale, range])
  const { summary, source, behavior } = analysis
  const maxArtistHours = analysis.topArtists[0]?.hours || 1
  const maxTrackPlays = Math.max(1, ...analysis.topTracks.map((track) => track.plays))
  const monthTickInterval = Math.max(0, Math.ceil(analysis.monthly.length / 8) - 1)
  const sourceLabel = source.format === "extended"
    ? "Extended history"
    : source.format === "mixed"
      ? "Extended + newer standard history"
      : "Standard history"

  const statCards = [
    {
      label: "Listening time",
      value: formatNumber(summary.totalHours),
      suffix: "hours",
      detail: `${formatNumber(summary.totalHours / 24)} days with music`,
      icon: Headphones,
    },
    {
      label: "Qualified plays",
      value: summary.totalPlays.toLocaleString(),
      suffix: "30s+",
      detail: `${summary.totalEvents.toLocaleString()} listening events`,
      icon: Play,
    },
    {
      label: "Different tracks",
      value: summary.uniqueTracks.toLocaleString(),
      suffix: "tracks",
      detail: `${summary.activeDays.toLocaleString()} active days`,
      icon: Disc3,
    },
    {
      label: "Artist universe",
      value: summary.uniqueArtists.toLocaleString(),
      suffix: "artists",
      detail: `${summary.longestStreak} day longest streak`,
      icon: Mic2,
    },
  ]

  const behaviorCards = [
    { label: "Skip rate", value: behavior.skipRate, icon: SkipForward },
    { label: "Shuffle on", value: behavior.shuffleRate, icon: Shuffle },
    { label: "Offline", value: behavior.offlineRate, icon: WifiOff },
    { label: "Ended naturally", value: behavior.trackDoneRate, icon: CheckCircle2 },
  ]

  const handleRangeChange = (nextRange: SpotifyAnalysisRange) => {
    setActiveTrackId(null)
    setRange(nextRange)
  }

  return (
    <div id="spotify-dashboard" className="scroll-mt-28 space-y-8 pb-20">
      {dataset.isSample && (
        <div
          key="spotify-sample-banner"
          role="region"
          aria-label={sampleBannerCopy.regionLabel}
          className="flex flex-col gap-3 rounded-2xl border border-[#1DB954]/30 bg-[#1DB954]/[0.08] px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="flex items-start gap-2.5 text-sm text-emerald-100">
            <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-[#4ade80]" aria-hidden="true" />
            <div>
              <span className="font-semibold text-white">{sampleBannerCopy.title}</span>
              <span className="text-zinc-300">{sampleBannerCopy.body}</span>
            </div>
          </div>
          <div className="flex shrink-0 flex-wrap items-center gap-2">
            <CopyDesktopLinkButton
              url={shareUrl}
              surface="spotify_sample_banner"
              label={sampleBannerCopy.copyDesktop}
              copiedLabel={sampleBannerCopy.copiedDesktop}
              showNativeShare
            />
            <Button
              type="button"
              size="sm"
              onClick={onReset}
              className="h-8 bg-[#1DB954] text-xs font-semibold text-zinc-950 hover:bg-[#1ed760]"
            >
              {sampleBannerCopy.uploadCta}
            </Button>
          </div>
        </div>
      )}

      <section className="flex flex-col justify-between gap-5 border-b border-white/10 pb-8 lg:flex-row lg:items-end">
        <div>
          <div translate="no" className="notranslate mb-3 flex flex-wrap items-center gap-2">
            <span key="source-label" className="inline-flex items-center gap-2 rounded-full border border-[#1DB954]/25 bg-[#1DB954]/10 px-3 py-1 text-xs font-medium text-[#4ade80]">
              <Database className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{sourceLabel}</span>
            </span>
            <span key="file-count" className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-xs text-zinc-400">
              {`${source.recognizedFiles} ${source.recognizedFiles === 1 ? "file" : "files"} analyzed`}
            </span>
          </div>
          <h2 className="text-3xl font-bold tracking-tight text-white sm:text-4xl">Your listening, in full view</h2>
          <p translate="no" className="notranslate mt-3 max-w-2xl text-sm leading-6 text-zinc-400">
            <span>{`${formatDate(summary.firstPlayedAt)} – ${formatDate(summary.lastPlayedAt)}`}</span>
            <span> · Times are displayed in this browser&apos;s local timezone.</span>
          </p>
        </div>
        <div translate="no" className="notranslate flex w-full flex-col gap-3 sm:flex-row lg:w-auto">
          <label className="flex min-w-[190px] flex-col gap-1.5 text-xs text-zinc-500">
            Analysis period
            <select
              value={range}
              onChange={(event) => handleRangeChange(event.target.value as SpotifyAnalysisRange)}
              className="h-10 rounded-md border border-white/15 bg-zinc-900 px-3 text-sm text-white outline-none transition-colors focus:border-[#1DB954]/60"
            >
              <option value="all">All time</option>
              <option value="last12Months">Latest 12 months</option>
              {availableYears.map((year) => (
                <option key={year} value={`year:${year}`}>{year}</option>
              ))}
            </select>
          </label>
          <Button
            type="button"
            variant="outline"
            className="mt-auto w-full border-white/15 bg-white/[0.04] text-white hover:bg-white/10 hover:text-white sm:w-auto"
            onClick={onReset}
          >
            <RotateCcw className="mr-2 h-4 w-4" aria-hidden="true" />
            <span>Analyze different files</span>
          </Button>
          <button
            type="button"
            onClick={() => {
              if (!isPlus) {
                trackEvent("recap_plus_gate_click", {
                  platform: "spotify",
                  feature: "header_badge",
                  locale,
                  is_sample: Boolean(dataset.isSample),
                })
              }
              openPlusModal("general")
            }}
            className={`mt-auto inline-flex h-10 w-full items-center justify-center gap-2 rounded-md border px-3.5 text-xs font-semibold transition-all sm:w-auto ${
              isPlus
                ? "border-emerald-400/30 bg-emerald-500/15 text-emerald-200 hover:bg-emerald-500/20"
                : "border-amber-400/30 bg-amber-400/10 text-amber-200 hover:border-amber-300/45 hover:bg-amber-400/20"
            }`}
          >
            {isPlus ? (
              <span key="plus-icon" className="inline-flex items-center" aria-hidden="true">
                <Unlock className="h-3.5 w-3.5" />
              </span>
            ) : (
              <span key="lock-icon" className="inline-flex items-center" aria-hidden="true">
                <Lock className="h-3.5 w-3.5" />
              </span>
            )}
            <span key="plus-label">
              {isPlus ? getRecapPlusCopy(locale).badgeActive : getRecapPlusCopy(locale).badgeIdle}
            </span>
          </button>
        </div>
      </section>

      <section aria-label="Listening summary" translate="no" className="notranslate grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
        {statCards.map((stat) => {
          const Icon = stat.icon
          return (
            <Card key={stat.label} className="overflow-hidden border-white/10 bg-white/[0.04] text-white">
              <CardContent className="p-4 sm:p-5">
                <div className="flex items-start justify-between gap-3">
                  <p className="text-xs font-medium uppercase tracking-[0.14em] text-zinc-500">{stat.label}</p>
                  <Icon className="hidden h-4 w-4 shrink-0 text-[#4ade80] sm:block" aria-hidden="true" />
                </div>
                <div className="mt-4 flex flex-wrap items-baseline gap-x-2 gap-y-1">
                  <strong className="text-2xl font-bold tracking-tight text-white sm:text-3xl">{stat.value}</strong>
                  <span className="text-xs text-[#4ade80]">{stat.suffix}</span>
                </div>
                <p className="mt-2 text-xs leading-5 text-zinc-500">{stat.detail}</p>
              </CardContent>
            </Card>
          )
        })}
      </section>

      <section aria-labelledby="listening-story-title">
        <div className="mb-4 flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-[#4ade80]" aria-hidden="true" />
          <h2 id="listening-story-title" className="text-sm font-semibold uppercase tracking-[0.16em] text-zinc-300">
            Your listening story
          </h2>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {analysis.insights.map((insight) => (
            <article key={insight.eyebrow} className={`rounded-2xl border p-5 ${insightToneClasses[insight.tone]}`}>
              <p className="text-[11px] font-semibold uppercase tracking-[0.16em] opacity-70">{insight.eyebrow}</p>
              <h3 className="mt-4 text-lg font-semibold leading-snug text-white">{insight.title}</h3>
              <p className="mt-2 text-sm leading-6 text-zinc-300">{insight.body}</p>
            </article>
          ))}
        </div>
      </section>

      <AiRoastCard
        summary={roastSummary}
        datasetKey={`spotify:${dataset.source.retainedRecords}:${dataset.streams[0]?.timestamp ?? 0}:${dataset.streams.at(-1)?.timestamp ?? 0}:${dataset.isSample ? "sample" : "real"}`}
        locale={locale}
        isPlus={isPlus}
        isSample={Boolean(dataset.isSample)}
        receiptModel={spotifyShareCardModel}
        onOpenPlusModal={(view, req) => openPlusModal("ai_roast", view, req)}
        onVerdictReady={setRoastVerdict}
        onApplyToReceipt={(verdict) => {
          setRoastVerdict(verdict)
          setRequestedTemplate("receipt")
          document.getElementById("spotify-dna-studio")?.scrollIntoView({ behavior: "smooth" })
        }}
        onJumpToVideo={() =>
          document.getElementById("spotify-plus-exports")?.scrollIntoView({ behavior: "smooth" })
        }
        onDownloadCsv={() => downloadSpotifyHistoryCsv(activeRangeStreams, analysis.range.label)}
      />

      <section className="space-y-4">
        <div translate="no" className="notranslate grid gap-4 lg:grid-cols-2">
          <ChartCard
            title="Artists that stayed"
            description="Ranked by total listening time, not raw event count."
          >
            <div className="space-y-2">
              {analysis.topArtists.slice(0, 10).map((artist, index) => (
                <RankingRow
                  key={artist.name}
                  rank={index + 1}
                  title={artist.name}
                  subtitle={`${artist.plays.toLocaleString()} qualified plays · ${artist.uniqueTracks.toLocaleString()} tracks`}
                  value={formatHours(artist.hours)}
                  percentage={(artist.hours / maxArtistHours) * 100}
                />
              ))}
            </div>
          </ChartCard>

          <ChartCard
            title="Tracks on repeat"
            description="Ranked by qualified plays of 30 seconds or longer. Play buttons load Spotify only after you click."
          >
            <div className="space-y-2">
              {analysis.topTracks.slice(0, 10).map((track, index) => (
                <SpotifyTrackRankingRow
                  key={`${track.artist}-${track.name}`}
                  rank={index + 1}
                  track={track}
                  maxPlays={maxTrackPlays}
                  activeTrackId={activeTrackId}
                  onActiveTrackChange={setActiveTrackId}
                />
              ))}
            </div>
          </ChartCard>
        </div>

        <DeepRankingsVault
          platform="spotify"
          locale={locale}
          isPlus={isPlus}
          isSample={Boolean(dataset.isSample)}
          onRequestPlusUpgrade={(req) => openPlusModal("top_rankings", "upgrade", req)}
          spotifyData={{
            topArtists: analysis.topArtists,
            topTracks: analysis.topTracks,
            activeStreams: activeRangeStreams,
          }}
        />
      </section>

      <div id="spotify-dna-studio" className="dashboard-section-deferred scroll-mt-24">
        <SpotifyDnaCard
          analysis={analysis}
          locale={locale}
          isPlus={isPlus}
          isSample={Boolean(dataset.isSample)}
          roastVerdict={roastVerdict}
          requestedTemplate={requestedTemplate}
          onRequestPlusUpgrade={(req) => openPlusModal("receipt_card", "upgrade", req)}
        />
      </div>

      <section translate="no" className="notranslate dashboard-section-deferred grid gap-4 lg:grid-cols-3">
        <ChartCard
          className="lg:col-span-2"
          title="Listening over time"
          description="Total listening hours by month, including short listening events."
        >
          <div className="h-[310px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={analysis.monthly} margin={{ top: 12, right: 8, left: -22, bottom: 0 }}>
                <defs>
                  <linearGradient id="spotifyMonthlyArea" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#1DB954" stopOpacity={0.45} />
                    <stop offset="100%" stopColor="#1DB954" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke="rgba(255,255,255,0.07)" strokeDasharray="3 3" vertical={false} />
                <XAxis
                  dataKey="month"
                  axisLine={false}
                  tickLine={false}
                  interval={monthTickInterval}
                  tickFormatter={formatMonth}
                  tick={{ fill: "#71717a", fontSize: 11 }}
                />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: "#71717a", fontSize: 11 }}
                  tickFormatter={(value) => `${formatNumber(Number(value), 0)}h`}
                />
                <Tooltip content={<MonthlyTooltip />} />
                <Area
                  type="monotone"
                  dataKey="hours"
                  stroke="#1DB954"
                  strokeWidth={2.5}
                  fill="url(#spotifyMonthlyArea)"
                  activeDot={{ r: 5, fill: "#4ade80", stroke: "#09090b", strokeWidth: 2 }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>

        <ChartCard
          title="The years in music"
          description="A year-by-year view of time, qualified plays, and artist breadth."
        >
          <div className="max-h-[310px] space-y-2 overflow-auto pr-1">
            {[...analysis.yearly].reverse().map((year) => (
              <div key={year.year} className="rounded-xl border border-white/[0.07] bg-black/10 p-3">
                <div className="flex items-center justify-between gap-3">
                  <strong className="text-lg text-white">{year.year}</strong>
                  <span className="text-sm font-semibold text-[#4ade80]">{formatHours(year.hours)}</span>
                </div>
                <p className="mt-1 text-xs text-zinc-500">
                  {year.plays.toLocaleString()} plays · {year.uniqueArtists.toLocaleString()} artists
                </p>
              </div>
            ))}
          </div>
        </ChartCard>
      </section>

      <section translate="no" className="notranslate dashboard-section-deferred grid gap-4 lg:grid-cols-2">
        <ChartCard
          title="Your listening clock"
          description="Total minutes by hour of day, converted to your current browser timezone."
        >
          <div className="h-[280px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={analysis.hourly} margin={{ top: 12, right: 8, left: -25, bottom: 0 }}>
                <CartesianGrid stroke="rgba(255,255,255,0.07)" strokeDasharray="3 3" vertical={false} />
                <XAxis
                  dataKey="hour"
                  axisLine={false}
                  tickLine={false}
                  interval={2}
                  tickFormatter={(hour) => `${String(hour).padStart(2, "0")}:00`}
                  tick={{ fill: "#71717a", fontSize: 10 }}
                />
                <YAxis axisLine={false} tickLine={false} tick={{ fill: "#71717a", fontSize: 11 }} />
                <Tooltip
                  content={(
                    <RhythmTooltip
                      unit="minutes"
                      formatLabel={(hour: number) => `${String(hour).padStart(2, "0")}:00`}
                    />
                  )}
                  cursor={{ fill: "rgba(255,255,255,0.04)" }}
                />
                <Bar dataKey="minutes" radius={[5, 5, 0, 0]}>
                  {analysis.hourly.map((entry) => (
                    <Cell
                      key={entry.hour}
                      fill={entry.hour >= 18 || entry.hour < 5 ? "#8b5cf6" : "#1DB954"}
                      fillOpacity={0.85}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>

        <ChartCard
          title="Your week in music"
          description="Total listening minutes by weekday across the imported history."
        >
          <div className="h-[280px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={analysis.weekdays} margin={{ top: 12, right: 8, left: -25, bottom: 0 }}>
                <CartesianGrid stroke="rgba(255,255,255,0.07)" strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="shortDay" axisLine={false} tickLine={false} tick={{ fill: "#a1a1aa", fontSize: 11 }} />
                <YAxis axisLine={false} tickLine={false} tick={{ fill: "#71717a", fontSize: 11 }} />
                <Tooltip
                  content={<RhythmTooltip unit="minutes" />}
                  cursor={{ fill: "rgba(255,255,255,0.04)" }}
                />
                <Bar dataKey="minutes" fill="#1DB954" radius={[7, 7, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>
      </section>

      <div className="dashboard-section-deferred">
        <SpotifyInsightsExplorer analysis={analysis} />
      </div>

      <section translate="no" className="notranslate dashboard-section-deferred grid gap-4 lg:grid-cols-3">
        <ChartCard
          className="lg:col-span-2"
          title="How you press play"
          description={behavior.hasExtendedData
            ? "Behavior fields from Extended Streaming History. These describe playback events, not your personality."
            : "These fields are not included in standard Spotify account history."
          }
        >
          {behavior.hasExtendedData ? (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {behaviorCards.map((item) => {
                const Icon = item.icon
                return (
                  <div key={item.label} className="rounded-2xl border border-white/[0.07] bg-black/10 p-4">
                    <Icon className="h-4 w-4 text-[#4ade80]" aria-hidden="true" />
                    <p className="mt-4 text-2xl font-bold text-white">
                      {formatPercentage(item.value)}
                    </p>
                    <p className="mt-1 text-xs text-zinc-500">{item.label}</p>
                  </div>
                )
              })}
            </div>
          ) : (
            <div className="flex items-start gap-3 rounded-2xl border border-amber-300/15 bg-amber-300/[0.06] p-4 text-sm leading-6 text-amber-100">
              <Info className="mt-1 h-4 w-4 shrink-0" aria-hidden="true" />
              Upload Extended Streaming History to unlock skip, shuffle, offline, platform, album, and playback-reason insights.
            </div>
          )}
        </ChartCard>

        <ChartCard
          title="Listening surfaces"
          description="Top platforms by listening time in your extended export."
        >
          {analysis.platforms.length > 0 ? (
            <div className="space-y-4">
              {analysis.platforms.map((platform, index) => (
                <div key={platform.name}>
                  <div className="flex items-center justify-between gap-3 text-sm">
                    <span className="flex min-w-0 items-center gap-2 text-zinc-300">
                      {index === 0 ? <Radio className="h-3.5 w-3.5 shrink-0 text-[#4ade80]" /> : null}
                      <span className="truncate" title={platform.name}>{platform.name}</span>
                    </span>
                    <span className="shrink-0 text-zinc-500">{platform.share}%</span>
                  </div>
                  <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/10">
                    <div className="h-full rounded-full bg-[#1DB954]" style={{ width: `${platform.share}%` }} />
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="flex h-36 flex-col items-center justify-center text-center text-sm text-zinc-500">
              <ListMusic className="mb-3 h-5 w-5" aria-hidden="true" />
              Platform data is unavailable in this export.
            </div>
          )}
        </ChartCard>
      </section>

      <section id="spotify-plus-exports" aria-label="Spotify Story Video and CSV Exports" className="dashboard-section-deferred scroll-mt-24 space-y-6">
        <StoryVideoExportControls
          platform="spotify"
          locale={locale}
          isPlus={isPlus}
          isSample={Boolean(dataset.isSample)}
          onRequestPlusUpgrade={(req) => openPlusModal("story_video", "upgrade", req)}
          spotifyInput={{
            analysis,
            roastVerdict,
          }}
        />
        <DataExportCard
          platform="spotify"
          locale={locale}
          periodLabel={analysis.range.label}
          isPlus={isPlus}
          isSample={Boolean(dataset.isSample)}
          summaryPreview={spotifySummaryCsvPreview}
          historyPreview={spotifyHistoryCsvPreview}
          onDownloadSummary={() => downloadSpotifyCsv(analysis)}
          onDownloadHistory={() => downloadSpotifyHistoryCsv(activeRangeStreams, analysis.range.label)}
          onRequestPlusUpgrade={(req) => openPlusModal("csv_export", "upgrade", req)}
        />
      </section>

      <div className="dashboard-section-deferred">
        <NewYearPromoCard surface="spotify" />
      </div>

      <div className="flex flex-col items-center justify-between gap-4 rounded-2xl border border-white/[0.08] bg-white/[0.02] px-5 py-4 sm:flex-row">
        <div className="text-center sm:text-left">
          <h3 className="text-sm font-semibold text-white">Share Playback Stats</h3>
          <p className="mt-0.5 text-xs leading-5 text-zinc-400">
            Shares the public website link only. Attach your Spotify DNA card if you want.
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-2.5">
          <FacebookShareButton
            url={shareUrl}
            onClick={() => trackEvent("social_link_share", { platform: "spotify", network: "facebook", locale })}
            className="transition-transform hover:scale-110"
          >
            <FacebookIcon size={36} round />
          </FacebookShareButton>
          <TwitterShareButton
            url={shareUrl}
            title="I analyzed my Spotify listening history privately with Playback Stats!"
            onClick={() => trackEvent("social_link_share", { platform: "spotify", network: "twitter", locale })}
            className="transition-transform hover:scale-110"
          >
            <XIcon size={36} round />
          </TwitterShareButton>
          <WhatsappShareButton
            url={shareUrl}
            title="I analyzed my Spotify listening history privately with Playback Stats!"
            onClick={() => trackEvent("social_link_share", { platform: "spotify", network: "whatsapp", locale })}
            className="transition-transform hover:scale-110"
          >
            <WhatsappIcon size={36} round />
          </WhatsappShareButton>
          <button
            type="button"
            onClick={() => {
              trackEvent("social_link_share", { platform: "spotify", network: "reddit", locale })
              window.open(
                `https://www.reddit.com/submit?url=${encodeURIComponent(shareUrl)}&title=${encodeURIComponent("I analyzed my Spotify listening history privately with Playback Stats!")}`,
                "_blank",
                "noopener,noreferrer,width=600,height=600",
              )
            }}
            className="cursor-pointer transition-transform hover:scale-110"
            aria-label="Share on Reddit"
          >
            <RedditIcon size={36} round />
          </button>
        </div>
      </div>

      <RecapPlusModal
        open={plusModal.open}
        onClose={() =>
          setPlusModal((prev) => ({
            ...prev,
            open: false,
            freeDownloadFallback: null,
          }))
        }
        platform="spotify"
        returnPath={dataset.isSample ? `${spotifyPath}?sample=1` : spotifyPath}
        locale={locale}
        isPlus={isPlus}
        isSample={Boolean(dataset.isSample)}
        initialView={plusModal.view}
        sourceFeature={plusModal.source}
        previewCardUrl={plusModal.previewCardUrl}
        previewItems={plusModal.previewItems}
        contextHighlight={plusModal.contextHighlight}
        onContinueFreeDownload={plusModal.freeDownloadFallback}
        onUploadOwnHistory={dataset.isSample ? onReset : null}
        onBeforeCheckout={async () => {
          await savePendingDataset("spotify", dataset)
        }}
        onJumpSection={handleJumpFromPlusModal}
      />

      <section translate="no" className="notranslate grid gap-3 rounded-2xl border border-white/10 bg-white/[0.025] p-5 text-sm text-zinc-400 sm:grid-cols-3">
        <div className="flex items-start gap-3">
          <CalendarDays className="mt-0.5 h-4 w-4 shrink-0 text-[#4ade80]" aria-hidden="true" />
          <p>
            Your biggest day was <strong className="font-medium text-zinc-200">{analysis.peakDay.date}</strong> with {formatHours(analysis.peakDay.hours)}.
          </p>
        </div>
        <div className="flex items-start gap-3">
          <Clock3 className="mt-0.5 h-4 w-4 shrink-0 text-[#4ade80]" aria-hidden="true" />
          <p>
            You average <strong className="font-medium text-zinc-200">{formatNumber(summary.averageMinutesPerActiveDay)} minutes</strong> per active listening day.
          </p>
        </div>
        <div className="flex items-start gap-3">
          <Database className="mt-0.5 h-4 w-4 shrink-0 text-[#4ade80]" aria-hidden="true" />
          <p>
            {source.duplicateRecordsOmitted + source.overlapRecordsOmitted > 0
              ? `${(source.duplicateRecordsOmitted + source.overlapRecordsOmitted).toLocaleString()} duplicate or overlapping records were omitted.`
              : "No duplicate or overlapping records needed to be removed."}
          </p>
        </div>
      </section>
    </div>
  )
}

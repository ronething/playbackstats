"use client"

import { useEffect, useMemo, useState, useSyncExternalStore } from "react"
import {
  ArrowUpRight,
  Database,
  ExternalLink,
  Image as ImageIcon,
  Lock,
  Play,
  RotateCcw,
  Search,
  Sparkles,
  Unlock,
  X,
} from "lucide-react"

import CopyDesktopLinkButton from "@/components/copy-desktop-link-button"
import AiRoastCard from "@/components/dashboard/ai-roast-card"
import DataExportCard from "@/components/dashboard/data-export-card"
import DeepRankingsVault from "@/components/dashboard/deep-rankings-vault"
import OrbitCircleStudio from "@/components/orbit-circle-studio"
import SocialShareBar from "@/components/dashboard/social-share-bar"
import StoryVideoExportControls from "@/components/dashboard/story-video-export-controls"
import VideoPromoCard from "@/components/video-promo-card"
import {
  MobileDashboardTabBar,
  MobileFilterDrawerBar,
  MobileOverviewBridge,
  MobileTabSection,
  type MobileDashboardTab,
  type MobileRoastPreviewState,
} from "@/components/mobile/mobile-dashboard-shell"
import RecapPlusModal, { type RecapPlusModalView } from "@/components/recap-plus-modal"
import SpotifyArtwork from "@/components/spotify/spotify-artwork"
import SpotifyDnaCard from "@/components/spotify/spotify-dna-card"
import SpotifyFilterBar from "@/components/spotify/spotify-filter-bar"
import SpotifyInsightsExplorer from "@/components/spotify/spotify-insights-explorer"
import SpotifyMonthlyChronicle from "@/components/spotify/spotify-monthly-chronicle"
import SpotifySignatureMoments from "@/components/spotify/spotify-signature-moments"
import SpotifyStoryRecapDialog from "@/components/spotify/spotify-story-recap-dialog"
import SpotifyTrackRankingRow from "@/components/spotify/spotify-track-ranking-row"
import { Button } from "@/components/ui/button"
import { trackEvent } from "@/lib/analytics"
import {
  downloadSpotifyCsv,
  downloadSpotifyHistoryCsv,
  getSpotifyHistoryPreview,
  getSpotifySummaryPreview,
} from "@/lib/csv-export"
import { getLandingContent, type Locale } from "@/lib/i18n"
import {
  getPlusStatusSnapshot,
  savePendingDataset,
  subscribePlusStatus,
} from "@/lib/recap-plus-client"
import { getRecapPlusCopy, type PlusFeatureSource, type PlusUpgradeRequest } from "@/lib/recap-plus-i18n"
import type { RoastSummaryInput } from "@/lib/roast-schema"
import { scrollToTargetAndFocus } from "@/lib/scroll-to-target"
import type { ShareCardTemplate } from "@/lib/share-card-canvas"
import { localizeSpotifyPath } from "@/lib/spotify-i18n"
import { buildSpotifySearchUrl, buildSpotifyTrackLinks } from "@/lib/spotify-links"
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

function formatNumber(value: number, maximumFractionDigits = 1): string {
  return value.toLocaleString("en-US", { maximumFractionDigits })
}

function formatHours(hours: number): string {
  if (hours < 1) return `${Math.round(hours * 60)} min`
  return `${formatNumber(hours)} hr`
}

function formatMonthYearRange(startTs: number, endTs: number): string {
  const formatter = new Intl.DateTimeFormat("en-US", { month: "short", year: "numeric" })
  const start = formatter.format(new Date(startTs))
  const end = formatter.format(new Date(endTs))
  return start === end ? start : `${start} – ${end}`
}

function formatPercentDelta(value: number | undefined): string | null {
  if (value === undefined || !Number.isFinite(value)) return null
  const prefix = value > 0 ? "+" : ""
  return `${prefix}${value.toLocaleString("en-US", { maximumFractionDigits: 1 })}%`
}

function buildEditorialHeadline(analysis: SpotifyAnalysis): string {
  const hours = `${formatNumber(analysis.summary.totalHours)} hours`
  const peakHourEntry = analysis.hourly.reduce(
    (best, cur) => (cur.minutes > best.minutes ? cur : best),
    analysis.hourly[0] ?? { hour: 21, minutes: 0, plays: 0 },
  )
  const topArtist = analysis.topArtists[0]
  if (topArtist && topArtist.share >= 24) {
    return `${hours}, built around ${topArtist.name}.`
  }
  if (peakHourEntry.hour >= 22 || peakHourEntry.hour < 5) {
    return `${hours}, mostly after dark.`
  }
  if (analysis.listeningPattern.weekendShare >= 38) {
    return `${hours}, turned up for the weekend.`
  }
  return `${hours} across ${analysis.summary.uniqueArtists.toLocaleString("en-US")} artists.`
}

function buildEditorialSubline(analysis: SpotifyAnalysis): string {
  const topArtist = analysis.topArtists[0]?.name
  const peakHourEntry = analysis.hourly.reduce(
    (best, cur) => (cur.minutes > best.minutes ? cur : best),
    analysis.hourly[0] ?? { hour: 21, minutes: 0, plays: 0 },
  )
  const peakHour = `${String(peakHourEntry.hour).padStart(2, "0")}:00`
  if (topArtist) {
    return `Across ${analysis.summary.uniqueArtists.toLocaleString("en-US")} artists and ${analysis.summary.activeDays.toLocaleString("en-US")} active days, ${topArtist} anchored your rotation — peaking around ${peakHour}.`
  }
  return `Calculated locally from ${analysis.summary.totalEvents.toLocaleString("en-US")} listening events across ${analysis.summary.activeDays.toLocaleString("en-US")} active days.`
}

function syncPeriodUrlParam(range: SpotifyAnalysisRange): void {
  if (typeof window === "undefined") return
  const url = new URL(window.location.href)
  if (range === "all") {
    url.searchParams.delete("period")
  } else if (range === "last12Months") {
    url.searchParams.set("period", "last12Months")
  } else {
    url.searchParams.set("period", range.replace("year:", ""))
  }
  const next = `${url.pathname}${url.search}${url.hash}`
  const current = `${window.location.pathname}${window.location.search}${window.location.hash}`
  if (next !== current) {
    window.history.replaceState(window.history.state, "", next)
  }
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
  const [featuredCover, setFeaturedCover] = useState<{ uri: string; url: string | null } | null>(null)
  const [storyOpen, setStoryOpen] = useState(false)
  const [mobileTab, setMobileTab] = useState<MobileDashboardTab>("overview")
  const [mobileRoastPrefetch, setMobileRoastPrefetch] = useState(false)
  const [roastPreviewState, setRoastPreviewState] = useState<MobileRoastPreviewState>({
    preview: null,
    loading: false,
  })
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
    const tabMap: Record<typeof section, MobileDashboardTab> = {
      ai_roast: "roast",
      video: "studio",
      dna: "studio",
      csv: "studio",
    }
    const idMap = {
      ai_roast: "ai-roast-studio",
      video: "spotify-plus-exports",
      dna: "spotify-dna-studio",
      csv: "csv-export-card",
    } as const
    setMobileTab(tabMap[section])
    requestAnimationFrame(() => {
      document.getElementById(idMap[section])?.scrollIntoView({ behavior: "smooth" })
    })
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
  const spotifyReturnPath = useMemo(() => {
    const params = new URLSearchParams()
    if (dataset.isSample) params.set("sample", "1")
    if (range === "last12Months") {
      params.set("period", "last12Months")
    } else if (range !== "all") {
      params.set("period", range.replace("year:", ""))
    }
    const query = params.toString()
    return query ? `${spotifyPath}?${query}` : spotifyPath
  }, [dataset.isSample, range, spotifyPath])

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
        highlight: analysis.peakDay.topArtist?.trim().slice(0, 80) || undefined,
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

  const spotifyOrbitCandidates = useMemo(
    () =>
      analysis.topArtists.slice(0, 50).map((artist) => ({
        key: artist.name,
        name: artist.name,
        metricLabel: `${artist.hours.toFixed(1)} hr`,
        trackUri: artist.representativeTrackUri,
      })),
    [analysis.topArtists],
  )

  const spotifyOrbitBenchmarks = useMemo(
    () => ({
      totalHours: analysis.summary.totalHours,
      skipRate: analysis.behavior.skipRate,
      longestStreak: analysis.summary.longestStreak,
    }),
    [analysis.summary.totalHours, analysis.behavior.skipRate, analysis.summary.longestStreak],
  )

  const { summary, source, comparison } = analysis
  const dateRangeLabel = formatMonthYearRange(summary.firstPlayedAt, summary.lastPlayedAt)
  const sourceLabel =
    source.format === "extended"
      ? "EXTENDED ARCHIVE"
      : source.format === "mixed"
        ? "EXTENDED + STANDARD"
        : "STANDARD ARCHIVE"
  const issueLabel =
    range === "all"
      ? "COMPLETE ARCHIVE · SPOTIFY"
      : range === "last12Months"
        ? "LATEST 12 MONTHS · SPOTIFY"
        : `ISSUE ${range.replace("year:", "")} · SPOTIFY WRAPPED`

  const topArtist = analysis.topArtists[0]
  const runnerUpArtists = analysis.topArtists.slice(1, 10)
  const top3ArtistShare = analysis.topArtists
    .slice(0, 3)
    .reduce((sum, artist) => sum + artist.share, 0)
    .toFixed(1)

  const featuredTrack = analysis.topTracks[0]
  const runnerUpTracks = analysis.topTracks.slice(1, 10)
  const maxTrackPlays = Math.max(1, ...analysis.topTracks.map((track) => track.plays))
  const featuredTrackLinks = featuredTrack ? buildSpotifyTrackLinks(featuredTrack.trackUri) : null
  const featuredTrackExternalUrl =
    featuredTrackLinks?.spotifyUrl ??
    (featuredTrack ? buildSpotifySearchUrl(featuredTrack.name, featuredTrack.artist) : null)
  const isFeaturedTrackPlaying = Boolean(featuredTrackLinks && activeTrackId === featuredTrackLinks.trackId)
  const featuredCoverUrl =
    featuredTrack?.trackUri && featuredCover?.uri === featuredTrack.trackUri ? featuredCover.url : null

  // Keyboard shortcut: press R to launch Story Recap
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (storyOpen || plusModal.open) return
      const target = event.target as HTMLElement | null
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable)
      ) {
        return
      }
      if (!event.metaKey && !event.ctrlKey && !event.altKey && (event.key === "r" || event.key === "R")) {
        event.preventDefault()
        setStoryOpen(true)
      }
    }
    window.addEventListener("keydown", handleKeyDown)
    return () => window.removeEventListener("keydown", handleKeyDown)
  }, [plusModal.open, storyOpen])

  const dashboardCopy = getLandingContent(locale).dashboard
  const playStoryLabel =
    analysis.range.label === "All time"
      ? dashboardCopy.playStoryAllTime
      : dashboardCopy.playStoryPeriod.replace("{period}", analysis.range.label)

  const handleRangeChange = (nextRange: SpotifyAnalysisRange) => {
    setActiveTrackId(null)
    setRange(nextRange)
    syncPeriodUrlParam(nextRange)
  }

  const metrics = [
    {
      label: "Listening time",
      value: `${formatNumber(summary.totalHours)} hr`,
      subtext: `${formatNumber(summary.totalHours / 24)} full days`,
      delta: formatPercentDelta(comparison?.totalHoursChange),
      deltaRaw: comparison?.totalHoursChange,
    },
    {
      label: "Qualified plays",
      value: summary.totalPlays.toLocaleString("en-US"),
      subtext: `30s+ · ${summary.totalEvents.toLocaleString("en-US")} events`,
      delta: formatPercentDelta(comparison?.totalPlaysChange),
      deltaRaw: comparison?.totalPlaysChange,
    },
    {
      label: "Unique tracks",
      value: summary.uniqueTracks.toLocaleString("en-US"),
      subtext: `${summary.activeDays.toLocaleString("en-US")} active days`,
      delta: formatPercentDelta(comparison?.uniqueTracksChange),
      deltaRaw: comparison?.uniqueTracksChange,
    },
    {
      label: "Artist universe",
      value: summary.uniqueArtists.toLocaleString("en-US"),
      subtext: `${summary.longestStreak}d best streak`,
      delta: formatPercentDelta(comparison?.uniqueArtistsChange),
      deltaRaw: comparison?.uniqueArtistsChange,
    },
  ]

  return (
    <div className="relative pb-20">
      {/* Subtle emerald ambient glow + film grain matching YouTube dashboard */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden" aria-hidden="true">
        <div className="absolute left-1/2 top-[-22rem] h-[40rem] w-[62rem] -translate-x-1/2 rounded-full bg-[#1DB954]/[0.06] blur-[150px]" />
        <div className="ps-grain absolute inset-0" />
      </div>

      <div className="relative mx-auto max-w-6xl">
        {dataset.isSample && (
          <div
            key="spotify-sample-banner"
            role="region"
            aria-label={sampleBannerCopy.regionLabel}
            className="mb-6 flex flex-col gap-3 rounded-2xl border border-[#1DB954]/30 bg-[#1DB954]/[0.08] px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between"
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

        {/* Editorial Cover Hero */}
        <section className={mobileTab === "overview" ? "pb-8" : "pb-4 lg:pb-8"}>
          <div className={`${mobileTab === "overview" ? "flex" : "hidden lg:flex"} flex-col gap-7 lg:flex-row lg:items-end lg:justify-between`}>
            <div className="max-w-2xl">
              <div translate="no" className="notranslate flex flex-wrap items-center gap-2.5 text-xs">
                <span key="issue-label" className="font-mono font-semibold uppercase tracking-[0.2em] text-[#4ade80]">
                  {issueLabel}
                </span>
                <span className="text-zinc-700" aria-hidden="true">/</span>
                <span key="date-range" className="font-mono tabular-nums text-zinc-400">
                  {dateRangeLabel}
                </span>
                <span className="text-zinc-700" aria-hidden="true">/</span>
                <span key="source-meta" className="font-mono text-zinc-500">
                  {`${sourceLabel} · ${source.recognizedFiles} ${source.recognizedFiles === 1 ? "FILE" : "FILES"}`}
                </span>
              </div>

              <h1 className="mt-4 text-balance text-3xl font-semibold leading-[1.08] tracking-[-0.04em] text-white sm:text-5xl">
                <span>{buildEditorialHeadline(analysis)}</span>
              </h1>

              <p className="mt-4 max-w-xl text-sm leading-7 text-zinc-400 sm:text-base">
                <span>{buildEditorialSubline(analysis)}</span>
              </p>
            </div>

            <div translate="no" className="notranslate flex shrink-0 flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => setStoryOpen(true)}
                className="inline-flex h-11 items-center gap-2.5 rounded-xl bg-[#1DB954] px-5 text-sm font-semibold text-zinc-950 transition-all hover:bg-[#1ed760] active:scale-[0.98]"
              >
                <Play className="h-4 w-4 fill-current" aria-hidden="true" />
                <span>{playStoryLabel}</span>
                <kbd className="hidden rounded border border-zinc-950/25 bg-black/15 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-zinc-950/90 sm:inline">
                  R
                </kbd>
              </button>

              <a
                href="#artist-circle"
                onClick={(event) => {
                  trackEvent("hero_circle_jump", {
                    platform: "spotify",
                    locale,
                    is_sample: Boolean(dataset.isSample),
                  })
                  if (window.innerWidth < 1024) {
                    event.preventDefault()
                    setMobileTab("overview")
                    requestAnimationFrame(() => {
                      document.getElementById("artist-circle")?.scrollIntoView({ behavior: "smooth" })
                    })
                  }
                }}
                className="inline-flex h-11 items-center gap-2 rounded-xl border border-white/15 bg-white/[0.04] px-4 text-sm font-medium text-zinc-100 transition-all hover:border-white/25 hover:bg-white/[0.08] active:scale-[0.98]"
              >
                <ImageIcon className="h-4 w-4 text-zinc-300" aria-hidden="true" />
                <span>Artist Circle</span>
              </a>

              <a
                href="#deep-rankings-vault"
                onClick={(event) => {
                  event.preventDefault()
                  trackEvent("hero_rankings_jump", {
                    platform: "spotify",
                    locale,
                    is_sample: Boolean(dataset.isSample),
                  })
                  if (window.innerWidth < 1024) {
                    setMobileTab("charts")
                    requestAnimationFrame(() => {
                      void scrollToTargetAndFocus("deep-rankings-vault", 'input[type="search"]')
                    })
                    return
                  }
                  void scrollToTargetAndFocus("deep-rankings-vault", 'input[type="search"]')
                }}
                className="inline-flex h-11 items-center gap-2 rounded-xl border border-amber-300/30 bg-amber-400/10 px-4 text-sm font-medium text-amber-100 transition-all hover:border-amber-300/50 hover:bg-amber-400/20 active:scale-[0.98]"
              >
                <Search className="h-4 w-4 text-amber-300" aria-hidden="true" />
                <span>Top 100 &amp; Search</span>
              </a>

              <Button
                type="button"
                variant="outline"
                className="h-11 rounded-xl border-white/15 bg-white/[0.04] px-3.5 text-sm font-medium text-zinc-200 hover:border-white/25 hover:bg-white/[0.08] hover:text-white"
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
                className={`inline-flex h-11 items-center gap-2 rounded-xl border px-3.5 text-xs font-semibold transition-all active:scale-[0.98] ${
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
          </div>

          {/* Interactive Period Filter Bar */}
          <div className={mobileTab === "overview" ? "mt-5 lg:mt-8" : "mt-0 lg:mt-8"}>
            <MobileFilterDrawerBar
              platform="spotify"
              periodLabel={analysis.range.label}
              summaryText={dateRangeLabel}
              locale={locale}
            >
              <SpotifyFilterBar
                availableYears={availableYears}
                range={range}
                dateRangeLabel={dateRangeLabel}
                onChange={handleRangeChange}
              />
            </MobileFilterDrawerBar>
          </div>
        </section>

        {/* Chapter 00: Architectural Hairline Metrics Strip */}
        <MobileTabSection tab="overview" activeTab={mobileTab}>
        <section
          aria-label="Listening summary"
          translate="no"
          className="notranslate border-b border-white/[0.08] pb-10"
        >
          <div className="grid grid-cols-2 gap-x-6 gap-y-8 divide-white/[0.08] lg:grid-cols-4 lg:gap-x-0 lg:divide-x">
            {metrics.map((metric, index) => (
              <div
                key={metric.label}
                className={`${index > 0 ? "lg:pl-8" : ""} ${index < metrics.length - 1 ? "lg:pr-6" : ""}`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-zinc-500">
                    {metric.label}
                  </span>
                  {metric.delta && comparison && (
                    <span
                      title={`Compared with ${comparison.label}`}
                      className={`font-mono text-[11px] tabular-nums ${
                        (metric.deltaRaw ?? 0) > 0
                          ? "text-[#4ade80]"
                          : (metric.deltaRaw ?? 0) < 0
                            ? "text-amber-300"
                            : "text-zinc-500"
                      }`}
                    >
                      {metric.delta}
                    </span>
                  )}
                </div>
                <div className="mt-2.5 font-mono text-3xl font-semibold tracking-[-0.04em] tabular-nums text-white sm:text-4xl">
                  <span>{metric.value}</span>
                </div>
                <div className="mt-1.5 text-xs text-zinc-500">
                  <span>{metric.subtext}</span>
                  {metric.delta && comparison ? (
                    <span key="metric-vs">{` · vs ${comparison.label}`}</span>
                  ) : null}
                </div>
              </div>
            ))}
          </div>
        </section>
        {analysis.topArtists.length > 0 && (
          <section
            aria-label="Spotify Artist Circle"
            className="border-b border-white/[0.08] py-10 sm:py-12"
          >
            <OrbitCircleStudio
              id="artist-circle"
              platform="spotify"
              periodLabel={analysis.range.label}
              heroMetric={`${analysis.summary.totalHours.toLocaleString("en-US", { maximumFractionDigits: 1 })} hr`}
              heroLabel="listening time"
              archetypeTitle={spotifyShareCardModel.archetypeTitle}
              roastLine={roastVerdict}
              candidates={spotifyOrbitCandidates}
              benchmarkMetrics={spotifyOrbitBenchmarks}
              locale={locale}
              isPlus={isPlus}
              isSample={Boolean(dataset.isSample)}
              onRequestPlusUpgrade={(req) => openPlusModal("circle_studio", "upgrade", req)}
            />
          </section>
        )}
        </MobileTabSection>

        {/* Chapter 01: Top Artists Spotlight + Top Tracks on Repeat + Deep Vault */}
        <MobileTabSection tab="charts" activeTab={mobileTab}>
        <section aria-labelledby="spotify-artists-replays-title" className="border-b border-white/[0.08] py-12 sm:py-14">
          <div className="mb-8 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <span className="font-mono text-xs text-zinc-500">01 / ARTISTS &amp; REPLAYS</span>
              <h2
                id="spotify-artists-replays-title"
                className="mt-2 text-2xl font-semibold tracking-[-0.03em] text-white sm:text-3xl"
              >
                {topArtist ? (
                  <span key="has-top-artist">
                    <span>Your soundtrack orbited </span>
                    <span className="text-[#4ade80]">{topArtist.name}</span>
                  </span>
                ) : (
                  <span key="no-top-artist">Your top artists and tracks</span>
                )}
              </h2>
            </div>
            <p className="text-sm text-zinc-400">
              Artists ranked by exact listening hours · Tracks by qualified 30s+ plays.
            </p>
          </div>

          <div translate="no" className="notranslate grid gap-10 lg:grid-cols-[1.06fr_0.94fr] lg:gap-12">
            {/* LEFT: No. 01 Artist Spotlight + Monochrome Ledger */}
            <div className="min-w-0">
              {topArtist ? (
                <>
                  <div className="group relative overflow-hidden rounded-2xl border border-white/[0.1] bg-[#111114] p-6">
                    <div className="pointer-events-none absolute inset-y-0 left-0 w-1 bg-[#1DB954]" />
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex min-w-0 items-start gap-4">
                        <SpotifyArtwork
                          trackUri={topArtist.representativeTrackUri}
                          alt={`${topArtist.name} representative album cover`}
                          priority
                          className="h-16 w-16 rounded-xl border border-white/[0.12] shadow-lg shadow-black/40"
                          iconClassName="h-6 w-6"
                        />
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2 font-mono text-xs text-[#4ade80]">
                            <span>NO. 01 ARTIST</span>
                            <span className="text-zinc-600">·</span>
                            <span className="tabular-nums">{`${topArtist.share}% OF LISTENING TIME`}</span>
                          </div>
                          <h3
                            className="mt-1.5 truncate text-2xl font-semibold tracking-[-0.03em] text-white sm:text-3xl"
                            title={topArtist.name}
                          >
                            {topArtist.name}
                          </h3>
                          <p className="mt-1 text-sm text-zinc-400">
                            {`${topArtist.plays.toLocaleString("en-US")} qualified plays · ${topArtist.uniqueTracks.toLocaleString("en-US")} unique tracks`}
                          </p>
                        </div>
                      </div>
                      <div className="shrink-0 text-right">
                        <div className="font-mono text-3xl font-semibold tracking-tight tabular-nums text-white sm:text-4xl">
                          {formatNumber(topArtist.hours)}
                        </div>
                        <div className="mt-0.5 font-mono text-xs text-zinc-500">hours</div>
                      </div>
                    </div>

                    <div className="mt-5">
                      <div className="flex items-center justify-between gap-3 font-mono text-[11px] text-zinc-500">
                        <span>Share of listening hours</span>
                        <span className="tabular-nums">{`Top 3 combined: ${top3ArtistShare}%`}</span>
                      </div>
                      <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-white/[0.06]">
                        <div
                          className="h-full rounded-full bg-[#1DB954] transition-all duration-500"
                          style={{ width: `${Math.min(100, Math.max(4, topArtist.share))}%` }}
                        />
                      </div>
                      {topArtist.albumTrackUris && topArtist.albumTrackUris.length > 1 && (
                        <div className="mt-4 flex items-center justify-between gap-3 border-t border-white/[0.06] pt-3.5">
                          <span className="font-mono text-[10.5px] uppercase tracking-[0.14em] text-zinc-500">
                            Top albums in rotation
                          </span>
                          <div className="flex items-center gap-1.5">
                            {topArtist.albumTrackUris.slice(0, 4).map((uri) => (
                              <SpotifyArtwork
                                key={uri}
                                trackUri={uri}
                                alt={`${topArtist.name} album artwork`}
                                className="h-7 w-7 rounded-md border border-white/[0.12]"
                                iconClassName="h-3.5 w-3.5"
                              />
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>

                  {runnerUpArtists.length > 0 && (
                    <div className="mt-4">
                      <div className="mb-2 flex items-center justify-between px-3 font-mono text-[11px] uppercase tracking-[0.14em] text-zinc-500">
                        <span>Runner-up artists</span>
                        <span>Hours / Share</span>
                      </div>
                      <div className="divide-y divide-white/[0.06] border-y border-white/[0.08]">
                        {runnerUpArtists.map((artist, index) => {
                          const rank = String(index + 2).padStart(2, "0")
                          const relativeWidth = Math.max(6, (artist.hours / Math.max(0.1, topArtist.hours)) * 100)
                          return (
                            <div
                              key={artist.name}
                              className="group relative flex items-center gap-3 overflow-hidden px-2.5 py-2.5 transition-colors hover:bg-white/[0.03]"
                            >
                              <div
                                className="pointer-events-none absolute inset-y-0 left-0 bg-[#1DB954]/[0.07] transition-all group-hover:bg-[#1DB954]/[0.12]"
                                style={{ width: `${relativeWidth}%` }}
                              />
                              <span className="relative w-5 shrink-0 font-mono text-xs tabular-nums text-zinc-500">
                                {rank}
                              </span>
                              <SpotifyArtwork
                                trackUri={artist.representativeTrackUri}
                                alt={`${artist.name} album cover`}
                                className="relative h-9 w-9 rounded-lg border border-white/[0.1]"
                                iconClassName="h-3.5 w-3.5"
                              />
                              <div className="relative min-w-0 flex-1">
                                <p className="truncate text-sm font-medium text-zinc-100" title={artist.name}>
                                  {artist.name}
                                </p>
                                <p className="mt-0.5 truncate text-[11px] text-zinc-500">
                                  {`${artist.plays.toLocaleString("en-US")} plays · ${artist.uniqueTracks.toLocaleString("en-US")} tracks`}
                                </p>
                              </div>
                              <div className="relative flex shrink-0 items-baseline gap-2.5 font-mono tabular-nums">
                                <span className="text-sm font-semibold text-white">
                                  {formatHours(artist.hours)}
                                </span>
                                <span className="w-11 text-right text-xs text-zinc-500">
                                  {`${artist.share}%`}
                                </span>
                              </div>
                            </div>
                          )
                        })}
                      </div>
                    </div>
                  )}
                </>
              ) : (
                <div className="rounded-2xl border border-white/[0.08] bg-white/[0.02] p-8 text-center text-sm text-zinc-400">
                  Artist metadata was not included in this export.
                </div>
              )}
            </div>

            {/* RIGHT: No. 01 Track on Repeat Spotlight + Runner-Up Tracks */}
            <div className="min-w-0">
              {featuredTrack ? (
                <>
                  <article className="group relative overflow-hidden rounded-2xl border border-white/[0.1] bg-[#111114]">
                    {featuredCoverUrl && (
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 overflow-hidden"
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={featuredCoverUrl}
                          alt=""
                          referrerPolicy="no-referrer"
                          className="h-full w-full scale-125 object-cover opacity-25 blur-2xl"
                        />
                        <div className="absolute inset-0 bg-gradient-to-br from-[#111114]/70 via-[#111114]/82 to-[#111114]/95" />
                      </div>
                    )}
                    <div className="pointer-events-none absolute inset-y-0 left-0 z-10 w-1 bg-emerald-400/80" />

                    <div className="relative z-10 p-5 sm:p-6">
                      <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[11px]">
                        <span className="rounded-md border border-[#1DB954]/35 bg-zinc-950/75 px-2 py-0.5 font-semibold text-[#4ade80] backdrop-blur-sm">
                          TRACK ON REPEAT · #01
                        </span>
                        <span className="rounded-md border border-white/15 bg-zinc-950/75 px-2 py-0.5 font-semibold tabular-nums text-zinc-100 backdrop-blur-sm">
                          {`${featuredTrack.plays.toLocaleString("en-US")}× PLAYED`}
                        </span>
                      </div>

                      <div className="mt-4 flex items-center gap-4 sm:gap-5">
                        <div className="relative h-24 w-24 shrink-0 sm:h-28 sm:w-28">
                          <SpotifyArtwork
                            trackUri={featuredTrack.trackUri}
                            alt={`${featuredTrack.album || featuredTrack.name} album cover`}
                            priority
                            onCoverUrlResolved={(url) => {
                              const uri = featuredTrack.trackUri
                              if (uri) {
                                setFeaturedCover((prev) =>
                                  prev?.uri === uri && prev?.url === url ? prev : { uri, url },
                                )
                              }
                            }}
                            className="h-full w-full rounded-xl border border-white/15 shadow-2xl shadow-black/60"
                            iconClassName="h-8 w-8"
                          />
                          {featuredTrackLinks && (
                            <button
                              type="button"
                              aria-expanded={isFeaturedTrackPlaying}
                              aria-label={
                                isFeaturedTrackPlaying
                                  ? `Close Spotify preview for ${featuredTrack.name}`
                                  : `Preview ${featuredTrack.name} in Spotify player`
                              }
                              onClick={() =>
                                setActiveTrackId(isFeaturedTrackPlaying ? null : featuredTrackLinks.trackId)
                              }
                              className={`absolute bottom-1.5 right-1.5 inline-flex h-8 w-8 items-center justify-center rounded-full shadow-lg shadow-black/60 transition-transform hover:scale-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white ${
                                isFeaturedTrackPlaying
                                  ? "bg-zinc-950/90 text-white ring-1 ring-white/20"
                                  : "bg-[#1DB954] text-zinc-950 hover:bg-[#1ed760]"
                              }`}
                            >
                              {isFeaturedTrackPlaying ? (
                                <span key="featured-close-icon" className="inline-flex items-center" aria-hidden="true">
                                  <X className="h-3.5 w-3.5" />
                                </span>
                              ) : (
                                <span key="featured-play-icon" className="inline-flex items-center" aria-hidden="true">
                                  <Play className="ml-0.5 h-3.5 w-3.5 fill-current" />
                                </span>
                              )}
                            </button>
                          )}
                        </div>

                        <div className="min-w-0 flex-1">
                          {featuredTrackExternalUrl ? (
                            <a
                              href={featuredTrackExternalUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-start gap-1.5 text-xl font-semibold leading-snug tracking-[-0.02em] text-white transition-colors hover:text-[#4ade80] sm:text-2xl"
                            >
                              <span className="line-clamp-2">{featuredTrack.name}</span>
                              <ArrowUpRight className="mt-1 h-4 w-4 shrink-0 text-zinc-400" aria-hidden="true" />
                            </a>
                          ) : (
                            <h3
                              className="line-clamp-2 text-xl font-semibold leading-snug tracking-[-0.02em] text-white sm:text-2xl"
                              title={featuredTrack.name}
                            >
                              {featuredTrack.name}
                            </h3>
                          )}
                          <p className="mt-1.5 truncate text-sm font-medium text-zinc-200">
                            {featuredTrack.artist}
                          </p>
                          <p className="mt-0.5 truncate text-xs text-zinc-400">
                            {`${featuredTrack.album ? `${featuredTrack.album} · ` : ""}${formatHours(featuredTrack.hours)} listened`}
                          </p>
                        </div>
                      </div>

                      {isFeaturedTrackPlaying && featuredTrackLinks && (
                        <div key="featured-spotify-embed" className="mt-4 border-t border-white/[0.08] pt-3.5">
                          <iframe
                            src={`${featuredTrackLinks.embedUrl}&theme=0`}
                            title={`Spotify player for ${featuredTrack.name} by ${featuredTrack.artist}`}
                            width="100%"
                            height="80"
                            loading="lazy"
                            allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
                            referrerPolicy="strict-origin-when-cross-origin"
                            className="rounded-xl border-0"
                          />
                          <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2 text-[11px] text-zinc-500">
                            <span>Player supplied by Spotify. Loads only after you click preview.</span>
                            <a
                              href={featuredTrackLinks.spotifyUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center text-zinc-400 underline-offset-4 hover:text-white hover:underline"
                            >
                              Open in Spotify
                              <ExternalLink className="ml-1 h-3 w-3" aria-hidden="true" />
                            </a>
                          </div>
                        </div>
                      )}
                    </div>
                  </article>

                  {runnerUpTracks.length > 0 && (
                    <div className="mt-4">
                      <div className="mb-2 flex items-center justify-between px-3 font-mono text-[11px] uppercase tracking-[0.14em] text-zinc-500">
                        <span>Also on repeat</span>
                        <span>Plays</span>
                      </div>
                      <div className="divide-y divide-white/[0.06] border-y border-white/[0.08]">
                        {runnerUpTracks.map((track, index) => (
                          <SpotifyTrackRankingRow
                            key={`${track.artist}-${track.name}`}
                            rank={index + 2}
                            track={track}
                            maxPlays={maxTrackPlays}
                            activeTrackId={activeTrackId}
                            onActiveTrackChange={setActiveTrackId}
                          />
                        ))}
                      </div>
                    </div>
                  )}
                </>
              ) : (
                <div className="rounded-2xl border border-white/[0.08] bg-white/[0.02] p-8 text-center text-sm text-zinc-400">
                  No track ranking data available.
                </div>
              )}
            </div>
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
        </MobileTabSection>

        {/* AI Roast Studio */}
        <MobileTabSection tab="roast" activeTab={mobileTab}>
        <AiRoastCard
          summary={roastSummary}
          datasetKey={`spotify:${dataset.source.retainedRecords}:${dataset.streams[0]?.timestamp ?? 0}:${dataset.streams.at(-1)?.timestamp ?? 0}:${dataset.isSample ? "sample" : "real"}`}
          locale={locale}
          isPlus={isPlus}
          isSample={Boolean(dataset.isSample)}
          autoTriggerSignal={mobileTab === "roast" || mobileRoastPrefetch}
          receiptModel={spotifyShareCardModel}
          onOpenPlusModal={(view, req) => openPlusModal("ai_roast", view, req)}
          onVerdictReady={setRoastVerdict}
          onPreviewChange={setRoastPreviewState}
          onApplyToReceipt={(verdict) => {
            setRoastVerdict(verdict)
            setRequestedTemplate("receipt")
            setMobileTab("studio")
            requestAnimationFrame(() => {
              document.getElementById("spotify-dna-studio")?.scrollIntoView({ behavior: "smooth" })
            })
          }}
          onJumpToVideo={() => {
            setMobileTab("studio")
            requestAnimationFrame(() => {
              document.getElementById("spotify-plus-exports")?.scrollIntoView({ behavior: "smooth" })
            })
          }}
          onDownloadCsv={() => downloadSpotifyHistoryCsv(activeRangeStreams, analysis.range.label)}
        />
        </MobileTabSection>

        {/* Chapter 02 & 03: Monthly Chronicle + 7x24 Listening Clock */}
        <MobileTabSection tab="overview" activeTab={mobileTab}>
        <div className="dashboard-section-deferred">
          <SpotifyMonthlyChronicle
            monthlyChapters={analysis.monthlyChapters}
            daily={analysis.daily}
            yearly={analysis.yearly}
            onSelectYear={handleRangeChange}
          />
        </div>

        <div className="dashboard-section-deferred">
          <SpotifyInsightsExplorer analysis={analysis} />
        </div>

        <MobileOverviewBridge
          platform="spotify"
          locale={locale}
          isPlus={isPlus}
          isSample={Boolean(dataset.isSample)}
          preview={roastPreviewState.preview}
          loading={roastPreviewState.loading}
          onRoastVisible={() => setMobileRoastPrefetch(true)}
          onOpenRankings={() => {
            setMobileTab("charts")
            requestAnimationFrame(() => {
              void scrollToTargetAndFocus("deep-rankings-vault", 'input[type="search"]')
            })
          }}
          onOpenRoast={() => setMobileTab("roast")}
          onOpenStudio={() => setMobileTab("studio")}
        />
        </MobileTabSection>

        {/* Chapter 04: Signature Moments Bento */}
        <MobileTabSection tab="roast" activeTab={mobileTab}>
        <div className="dashboard-section-deferred">
          <SpotifySignatureMoments analysis={analysis} />
        </div>
        </MobileTabSection>

        {/* Studio Tab: DNA Share Card Studio (first on mobile) + Video & Clean CSV Export */}
        <MobileTabSection tab="studio" activeTab={mobileTab}>
        <div className="flex flex-col-reverse lg:flex-col">
        <section
          id="spotify-plus-exports"
          aria-label="Spotify Story Video and CSV Exports"
          className="dashboard-section-deferred space-y-6 border-b border-white/[0.08] py-12 sm:py-14"
        >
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

        <section
          id="spotify-dna-studio"
          aria-labelledby="spotify-export-share-title"
          className="dashboard-section-deferred space-y-6 pt-12 sm:pt-14"
        >
          <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <span className="font-mono text-xs text-zinc-500">05 / EXPORT &amp; SHARE</span>
              <h2
                id="spotify-export-share-title"
                className="mt-2 text-2xl font-semibold tracking-[-0.03em] text-white sm:text-3xl"
              >
                Take your listening DNA with you
              </h2>
            </div>
            <p className="text-sm text-zinc-400">
              Rendered 100% locally in your browser — never uploaded.
            </p>
          </div>

          <SpotifyDnaCard
            analysis={analysis}
            locale={locale}
            isPlus={isPlus}
            isSample={Boolean(dataset.isSample)}
            roastVerdict={roastVerdict}
            requestedTemplate={requestedTemplate}
            onRequestPlusUpgrade={(req) => openPlusModal("receipt_card", "upgrade", req)}
          />

          <VideoPromoCard surface="spotify" />

          <SocialShareBar
            platform="spotify"
            baseUrl={shareUrl}
            locale={locale}
            archetypeTitle={spotifyShareCardModel.archetypeTitle}
            isSample={Boolean(dataset.isSample)}
          />

          <div
            translate="no"
            className="notranslate flex items-center gap-2.5 rounded-xl border border-white/[0.06] bg-white/[0.015] px-4 py-3 text-xs text-zinc-500"
          >
            <Database className="h-3.5 w-3.5 shrink-0 text-[#4ade80]" aria-hidden="true" />
            <p>
              {source.duplicateRecordsOmitted + source.overlapRecordsOmitted > 0
                ? `${(source.duplicateRecordsOmitted + source.overlapRecordsOmitted).toLocaleString("en-US")} duplicate or overlapping records were omitted locally during merge.`
                : "All imported records were deduplicated locally in this tab’s memory; no duplicates needed removal."}
            </p>
          </div>
        </section>
        </div>
        </MobileTabSection>

        <MobileDashboardTabBar
          platform="spotify"
          activeTab={mobileTab}
          onTabChange={setMobileTab}
          locale={locale}
          isSample={Boolean(dataset.isSample)}
        />

        <SpotifyStoryRecapDialog
          open={storyOpen}
          onClose={() => setStoryOpen(false)}
          onJumpToDnaCard={() => {
            setMobileTab("studio")
            requestAnimationFrame(() => {
              document.getElementById("spotify-dna-studio")?.scrollIntoView({ behavior: "smooth" })
            })
          }}
          analysis={analysis}
          dateRangeLabel={dateRangeLabel}
          locale={locale}
          isPlus={isPlus}
          isSample={Boolean(dataset.isSample)}
          roastVerdict={roastVerdict}
          onRequestPlusUpgrade={(src, req) => openPlusModal(src ?? "story_video", "upgrade", req)}
        />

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
          returnPath={spotifyReturnPath}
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
      </div>
    </div>
  )
}

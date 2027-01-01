"use client"

import { useEffect, useMemo, useRef, useState, useSyncExternalStore, useTransition } from "react"
import { useRouter } from "next/navigation"
import { Filter, Image as ImageIcon, Info, Lock, Play, RotateCcw, Search, Sparkles, Trash2, Unlock } from "lucide-react"

import CopyDesktopLinkButton from "@/components/copy-desktop-link-button"
import AiRoastCard from "@/components/dashboard/ai-roast-card"
import CreatorsAndReplays from "@/components/dashboard/creators-and-replays"
import DashboardEmptyState, { type DashboardEmptySampleSurface } from "@/components/dashboard/dashboard-empty-state"
import DataExportCard from "@/components/dashboard/data-export-card"
import MonthlyChronicle from "@/components/dashboard/monthly-chronicle"
import SignatureMoments from "@/components/dashboard/signature-moments"
import SocialShare from "@/components/dashboard/social-share"
import OrbitCircleStudio from "@/components/orbit-circle-studio"
import StatsOverview from "@/components/dashboard/stats-overview"
import StoryRecapDialog from "@/components/dashboard/story-recap-dialog"
import StoryVideoExportControls from "@/components/dashboard/story-video-export-controls"
import ViewingClock from "@/components/dashboard/viewing-clock"
import YoutubeFilterBar from "@/components/dashboard/youtube-filter-bar"
import {
  MobileDashboardTabBar,
  MobileFilterDrawerBar,
  MobileOverviewBridge,
  MobileTabSection,
  type MobileDashboardTab,
  type MobileRoastPreviewState,
} from "@/components/mobile/mobile-dashboard-shell"
import PlaybackFooter from "@/components/playback-footer"
import PlaybackHeader from "@/components/playback-header"
import RecapPlusModal, { type RecapPlusModalView } from "@/components/recap-plus-modal"
import { Button } from "@/components/ui/button"
import { trackEvent } from "@/lib/analytics"
import {
  downloadYoutubeCsv,
  downloadYoutubeHistoryCsv,
  getYoutubeHistoryPreview,
  getYoutubeSummaryPreview,
} from "@/lib/csv-export"
import { getLandingContent, isLocale, localizeHome, type Locale } from "@/lib/i18n"
import {
  cleanCheckoutCallbackUrl,
  clearLocalSessionMeta,
  clearPendingDataset,
  getPlusStatusSnapshot,
  loadPendingDataset,
  saveLocalSessionMeta,
  savePendingDataset,
  subscribePlusStatus,
} from "@/lib/recap-plus-client"
import { getRecapPlusCopy, type PlusFeatureSource, type PlusUpgradeRequest } from "@/lib/recap-plus-i18n"
import type { RoastSummaryInput } from "@/lib/roast-schema"
import { createSampleYoutubeSession } from "@/lib/sample-datasets"
import { scrollToTargetAndFocus } from "@/lib/scroll-to-target"
import type { ShareCardTemplate } from "@/lib/share-card-canvas"
import { buildYoutubeShareCardModel } from "@/lib/youtube-share-card"
import {
  DEFAULT_YOUTUBE_FILTERS,
  analyzeYoutubeDataset,
  formatYoutubeRangeLabel,
  parseYoutubePeriodParam,
  type YoutubeAdvancedStats,
  type YoutubeChannelCount,
  type YoutubeDashboardData,
  type YoutubeFilterOptions,
  type YoutubeStats,
} from "@/lib/youtube-analysis"
import {
  clearYoutubeDashboard,
  loadYoutubeDashboard,
  saveYoutubeDashboard,
} from "@/lib/youtube-dashboard-storage"
import {
  clearYoutubeDatasetSession,
  getYoutubeDatasetSession,
  resolvePendingYoutubeSource,
  setYoutubeDatasetSession,
  type InMemoryYoutubeSession,
  type PersistedYoutubeSession,
} from "@/lib/youtube-dataset-store"

function formatMonthYearRange(oldestDate: string, newestDate: string, intlLocale: string): string {
  const formatter = new Intl.DateTimeFormat(intlLocale, { month: "short", year: "numeric" })
  const start = formatter.format(new Date(oldestDate))
  const end = formatter.format(new Date(newestDate))
  return start === end ? start : `${start} – ${end}`
}

function buildEditorialHeadline(
  stats: YoutubeStats,
  advancedStats: YoutubeAdvancedStats | null,
  intlLocale: string,
): string {
  const total = stats.totalVideos.toLocaleString(intlLocale)
  if (!advancedStats) return `${total} videos in your local archive.`
  if (advancedStats.nightOwlScore >= 38) return `${total} videos, mostly late at night.`
  if (advancedStats.earlyBirdScore >= 28) return `${total} videos, starting with the sunrise.`
  if (advancedStats.weekendRatio >= 1.35) return `${total} videos, saved for the weekend.`
  if (advancedStats.topChannelPercentage >= 28) return `${total} videos, built around one favorite.`
  return `${total} videos across ${stats.uniqueChannels.toLocaleString(intlLocale)} channels.`
}

function buildEditorialSubline(
  stats: YoutubeStats,
  advancedStats: YoutubeAdvancedStats | null,
  channelCounts: YoutubeChannelCount[],
  intlLocale: string,
): string {
  const activeDays = advancedStats?.activeDays ?? stats.daysDifference
  const topCreator = channelCounts[0]?.name
  const peakHour = advancedStats ? `${String(advancedStats.peakHour).padStart(2, "0")}:00` : null

  if (topCreator && peakHour) {
    return `Across ${stats.uniqueChannels.toLocaleString(intlLocale)} channels and ${activeDays.toLocaleString(intlLocale)} active days, you kept returning to ${topCreator} — peaking around ${peakHour}.`
  }
  if (topCreator) {
    return `Across ${stats.uniqueChannels.toLocaleString(intlLocale)} channels and ${activeDays.toLocaleString(intlLocale)} active days, ${topCreator} led your watch history.`
  }
  return `Calculated locally from ${stats.totalVideos.toLocaleString(intlLocale)} watch events across ${activeDays.toLocaleString(intlLocale)} active days.`
}

function resolveDashboardLocale(
  queryLang: string | null,
  fallbackLocale?: Locale,
): Locale {
  if (isLocale(queryLang)) return queryLang
  if (fallbackLocale && isLocale(fallbackLocale)) return fallbackLocale
  return "en"
}

const SAMPLE_DESKTOP_COPY: Record<Locale, { label: string; copied: string }> = {
  en: { label: "Copy link for desktop", copied: "Link copied" },
  de: { label: "Link für Desktop kopieren", copied: "Link kopiert" },
  fr: { label: "Copier le lien pour ordinateur", copied: "Lien copié" },
  es: { label: "Copiar enlace para PC", copied: "Enlace copiado" },
  ja: { label: "PC用にリンクをコピー", copied: "コピーしました" },
}

function syncYoutubePeriodUrlParam(range: YoutubeFilterOptions["range"]): void {
  if (typeof window === "undefined") return
  const url = new URL(window.location.href)
  if (!range || range === "all") {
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

export default function DashboardPage() {
  const router = useRouter()
  const [, startTransition] = useTransition()
  const trackedInitialViewRef = useRef(false)
  const [locale, setLocale] = useState<Locale>("en")
  const [session, setSession] = useState<InMemoryYoutubeSession | null>(null)
  const [snapshotData, setSnapshotData] = useState<YoutubeDashboardData | null>(null)
  const [defaultExcludeAds, setDefaultExcludeAds] = useState(true)
  const [filters, setFilters] = useState<Required<YoutubeFilterOptions>>(DEFAULT_YOUTUBE_FILTERS)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [storyOpen, setStoryOpen] = useState(false)
  const [mobileTab, setMobileTab] = useState<MobileDashboardTab>("overview")
  const [mobileRoastPrefetch, setMobileRoastPrefetch] = useState(false)
  const [roastPreviewState, setRoastPreviewState] = useState<MobileRoastPreviewState>({
    preview: null,
    loading: false,
  })
  const isPlus = useSyncExternalStore(subscribePlusStatus, getPlusStatusSnapshot, () => false)
  const [roastVerdict, setRoastVerdict] = useState<string | undefined>(undefined)
  const [requestedCardTemplate, setRequestedCardTemplate] = useState<ShareCardTemplate | null>(null)
  const [plusModal, setPlusModal] = useState<{
    open: boolean
    view: RecapPlusModalView
    source: PlusFeatureSource
    previewCardUrl?: string | null
    previewItems?: PlusUpgradeRequest["previewItems"]
    contextHighlight?: string | null
    freeDownloadFallback?: (() => void) | null
  }>({ open: false, view: "upgrade", source: "general" })

  const activateMemorySession = (
    memorySession: InMemoryYoutubeSession,
    requestedPeriod: string | null,
    resolvedLocale: Locale,
  ) => {
    const initialRange = parseYoutubePeriodParam(
      requestedPeriod,
      memorySession.dataset.summary.availableYears,
    )
    const hasNonAdRecords =
      memorySession.dataset.summary.totalRecords > memorySession.dataset.summary.adAndNonVideoCount
    const initialExcludeAds = hasNonAdRecords
    setLocale(resolvedLocale)
    setSession({ ...memorySession, locale: resolvedLocale })
    setSnapshotData(null)
    setError(null)
    setDefaultExcludeAds(initialExcludeAds)
    setFilters({
      ...DEFAULT_YOUTUBE_FILTERS,
      range: initialRange,
      excludeAdsAndNonVideo: initialExcludeAds,
    })
    setIsLoading(false)
  }

  useEffect(() => {
    let cancelled = false

    const loadDashboard = async () => {
      const searchParams = new URLSearchParams(window.location.search)
      const queryLang = searchParams.get("lang")
      const requestedPeriod = searchParams.get("period")
      const wantsSample = searchParams.get("sample") === "1"
      cleanCheckoutCallbackUrl()

      try {
        const memorySession = getYoutubeDatasetSession()
        if (memorySession && Boolean(memorySession.isSample) === wantsSample) {
          const resolvedLocale = resolveDashboardLocale(queryLang, memorySession.locale)
          if (!memorySession.isSample) {
            const resumable: PersistedYoutubeSession = {
              ...memorySession,
              locale: resolvedLocale,
              restoreSource: "session_resume",
            }
            void savePendingDataset("youtube", resumable)
            saveLocalSessionMeta("youtube", {
              recordCount: memorySession.dataset.summary.totalRecords,
              locale: resolvedLocale,
            })
          }
          if (cancelled) return
          activateMemorySession(memorySession, requestedPeriod, resolvedLocale)
          if (!trackedInitialViewRef.current) {
            trackedInitialViewRef.current = true
            trackEvent("dashboard_view", {
              source: memorySession.isSample ? "sample_recap" : "fresh_upload",
              locale: resolvedLocale,
            })
          }
          return
        }

        // Restore dataset persisted locally in IndexedDB (fresh upload, checkout return, or session resume)
        if (!wantsSample) {
          const persistedSession = await loadPendingDataset<PersistedYoutubeSession>("youtube")
          if (cancelled) return
          if (persistedSession?.dataset) {
            const { restoreSource, ...sessionPayload } = persistedSession
            const resolvedLocale = resolveDashboardLocale(queryLang, sessionPayload.locale)
            if (!sessionPayload.isSample) {
              const resumable: PersistedYoutubeSession = {
                ...sessionPayload,
                locale: resolvedLocale,
                restoreSource: "session_resume",
              }
              void savePendingDataset("youtube", resumable)
              saveLocalSessionMeta("youtube", {
                recordCount: sessionPayload.dataset.summary.totalRecords,
                locale: resolvedLocale,
              })
            }
            setYoutubeDatasetSession(sessionPayload)
            if (cancelled) return
            activateMemorySession(sessionPayload, requestedPeriod, resolvedLocale)
            if (!trackedInitialViewRef.current) {
              trackedInitialViewRef.current = true
              trackEvent("dashboard_view", {
                source: resolvePendingYoutubeSource({ restoreSource }),
                locale: resolvedLocale,
              })
            }
            return
          }
        }

        if (wantsSample) {
          const resolvedLocale = resolveDashboardLocale(queryLang)
          const sampleSession = { ...createSampleYoutubeSession(), locale: resolvedLocale }
          setYoutubeDatasetSession(sampleSession)
          if (cancelled) return
          activateMemorySession(sampleSession, requestedPeriod ?? "2026", resolvedLocale)
          if (!trackedInitialViewRef.current) {
            trackedInitialViewRef.current = true
            trackEvent("dashboard_view", { source: "sample_recap", locale: resolvedLocale })
          }
          return
        }

        const storedDashboard = loadYoutubeDashboard()
        const resolvedLocale = resolveDashboardLocale(queryLang, storedDashboard?.metadata.locale)
        if (cancelled) return
        setLocale(resolvedLocale)

        if (!storedDashboard) {
          setError(null)
          setIsLoading(false)
          if (!trackedInitialViewRef.current) {
            trackedInitialViewRef.current = true
            trackEvent("dashboard_view", { source: "empty_state", locale: resolvedLocale })
          }
          return
        }
        setSnapshotData(storedDashboard.data)
        setIsLoading(false)
        if (!trackedInitialViewRef.current) {
          trackedInitialViewRef.current = true
          trackEvent("dashboard_view", { source: "reload_snapshot", locale: resolvedLocale })
        }
      } catch (err) {
        console.error("Error loading data:", err)
        if (cancelled) return
        const resolvedLocale = resolveDashboardLocale(queryLang)
        setLocale(resolvedLocale)
        setError("Failed to load the processed data. Please try uploading your file again.")
        setIsLoading(false)
      }
    }

    void loadDashboard()

    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    document.documentElement.lang = locale
  }, [locale])

  const filteredAnalysis = useMemo(() => {
    if (!session) return null
    return analyzeYoutubeDataset(session.dataset, filters)
  }, [session, filters])

  const activeData = session ? filteredAnalysis?.data ?? null : snapshotData
  const excludedCount = session ? filteredAnalysis?.excludedCount ?? 0 : 0
  const periodLabel = session ? formatYoutubeRangeLabel(filters.range) : "All time"
  const dashboardCopy = getLandingContent(locale).dashboard
  const homeHref = localizeHome(locale)

  // Keep the compact sessionStorage snapshot synced with the active view so F5 reload preserves it.
  useEffect(() => {
    if (!session || !filteredAnalysis?.data) return
    try {
      saveYoutubeDashboard(filteredAnalysis.data, { inputFormat: session.inputFormat, locale })
    } catch {
      // Ignore storage quota errors during interactive filtering; memory state stays authoritative.
    }
  }, [session, filteredAnalysis, locale])

  // Keyboard shortcut: press R to launch Story Recap when stats are present
  useEffect(() => {
    if (!activeData?.stats) return
    const handleKeyDown = (event: KeyboardEvent) => {
      if (storyOpen || plusModal.open) return
      const target = event.target as HTMLElement | null
      if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.tagName === "SELECT" || target.isContentEditable)) {
        return
      }
      if (!event.metaKey && !event.ctrlKey && !event.altKey && (event.key === "r" || event.key === "R")) {
        event.preventDefault()
        setStoryOpen(true)
      }
    }
    window.addEventListener("keydown", handleKeyDown)
    return () => window.removeEventListener("keydown", handleKeyDown)
  }, [activeData?.stats, plusModal.open, storyOpen])

  const handleBackToHome = () => {
    router.push(`${homeHref}#upload`)
  }

  const handleClearLocalSession = async () => {
    trackEvent("local_session_clear", { platform: "youtube", surface: "dashboard", locale })
    clearYoutubeDatasetSession()
    clearYoutubeDashboard()
    clearLocalSessionMeta("youtube")
    await clearPendingDataset("youtube")
    router.push(`${homeHref}#upload`)
  }

  const handleDirectUploadComplete = (nextSession: InMemoryYoutubeSession) => {
    const requestedPeriod = new URLSearchParams(window.location.search).get("period")
    const effectivePeriod = nextSession.isSample ? (requestedPeriod ?? "2026") : requestedPeriod
    activateMemorySession(nextSession, effectivePeriod, locale)
    if (nextSession.isSample) {
      const params = new URLSearchParams({ sample: "1", period: effectivePeriod ?? "2026" })
      if (locale !== "en") params.set("lang", locale)
      window.history.replaceState(null, "", `/dashboard?${params.toString()}`)
    } else {
      const resumable: PersistedYoutubeSession = {
        ...nextSession,
        locale,
        restoreSource: "session_resume",
      }
      void savePendingDataset("youtube", resumable)
      saveLocalSessionMeta("youtube", {
        recordCount: nextSession.dataset.summary.totalRecords,
        locale,
      })
    }
    trackEvent("dashboard_view", {
      source: nextSession.isSample ? "sample_recap" : "fresh_upload",
      locale,
    })
  }

  const handleOpenEmptySample = (sampleSurface: DashboardEmptySampleSurface) => {
    trackEvent("sample_recap_open", {
      platform: "youtube",
      locale,
      surface: sampleSurface,
    })
    const sampleSession = { ...createSampleYoutubeSession(), locale }
    setYoutubeDatasetSession(sampleSession)
    handleDirectUploadComplete(sampleSession)
  }

  const handleFilterChange = (nextFilters: Required<YoutubeFilterOptions>) => {
    syncYoutubePeriodUrlParam(nextFilters.range)
    startTransition(() => {
      setFilters(nextFilters)
    })
  }

  const handleResetFilters = () => {
    syncYoutubePeriodUrlParam("all")
    startTransition(() => {
      setFilters({
        ...DEFAULT_YOUTUBE_FILTERS,
        excludeAdsAndNonVideo: defaultExcludeAds,
      })
    })
  }

  const handleJumpToDnaCard = () => {
    setMobileTab("studio")
    requestAnimationFrame(() => {
      document.getElementById("dna-studio")?.scrollIntoView({ behavior: "smooth" })
    })
  }

  const handleJumpToVideo = () => {
    setMobileTab("studio")
    requestAnimationFrame(() => {
      document.getElementById("plus-export-studio")?.scrollIntoView({ behavior: "smooth" })
    })
  }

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
      video: "plus-export-studio",
      dna: "dna-studio",
      csv: "csv-export-card",
    } as const
    setMobileTab(tabMap[section])
    requestAnimationFrame(() => {
      document.getElementById(idMap[section])?.scrollIntoView({ behavior: "smooth" })
    })
  }

  const handleBeforeCheckout = async () => {
    if (session) {
      const pending: PersistedYoutubeSession = { ...session, restoreSource: "checkout_restore" }
      await savePendingDataset("youtube", pending)
    }
  }

  const roastSummary = useMemo<RoastSummaryInput | null>(() => {
    if (!activeData?.stats) return null
    const adv = activeData.advancedStats
    const peakHour = adv?.peakHour ?? 21
    const suffix = peakHour >= 12 ? "PM" : "AM"
    const peakHourLabel = `${peakHour % 12 || 12}:00 ${suffix}`
    return {
      platform: "youtube",
      locale,
      periodLabel: periodLabel.slice(0, 48),
      totalEvents: activeData.stats.totalVideos,
      uniqueCreators: activeData.stats.uniqueChannels,
      dailyAverage: Number(
        (activeData.stats.totalVideos / Math.max(1, activeData.stats.daysDifference)).toFixed(1),
      ),
      nightOwlScore: adv?.nightOwlScore,
      peakHourLabel: peakHourLabel.slice(0, 24),
      favoriteDay: (adv?.favoriteDay ?? "Weekend").slice(0, 24),
      longestStreak: adv?.longestStreak ?? 0,
      busiestDay: adv?.maxDailyViews
        ? {
            date: adv.maxDailyDate.slice(0, 32),
            metric: `${adv.maxDailyViews} videos`.slice(0, 48),
            highlight: adv.maxDailyTopChannel?.trim().slice(0, 80) || undefined,
          }
        : undefined,
      topCreators: activeData.channelCounts
        .slice(0, 12)
        .map((ch) => ({
          name: ch.name.trim().slice(0, 80),
          metric: `${ch.count} plays`.slice(0, 32),
        }))
        .filter((ch) => ch.name.length > 0),
      topRepeats: activeData.topVideos
        .slice(0, 8)
        .map((v) => ({
          title: v.title.trim().slice(0, 110),
          creator: v.channel?.trim().slice(0, 80) || undefined,
          plays: v.count,
        }))
        .filter((v) => v.title.length > 0 && v.plays > 0),
    }
  }, [activeData, locale, periodLabel])

  const youtubeShareCardModel = useMemo(
    () =>
      activeData?.stats
        ? buildYoutubeShareCardModel({
            advancedStats: activeData.advancedStats ?? null,
            channelCounts: activeData.channelCounts ?? [],
            hourlyViews: activeData.hourlyViews ?? [],
            topVideos: activeData.topVideos ?? [],
            stats: activeData.stats,
            periodLabel: session ? formatYoutubeRangeLabel(filters.range) : undefined,
          })
        : null,
    [activeData, filters.range, session],
  )

  const youtubeOrbitCandidates = useMemo(
    () =>
      (activeData?.channelCounts ?? [])
        .filter((channel) => channel.name.trim() && channel.count > 0)
        .slice(0, 50)
        .map((channel) => ({
          key: channel.channelId || channel.name,
          name: channel.name.trim(),
          metricLabel: `${channel.count.toLocaleString("en-US")} views`,
          channelId: channel.channelId,
          externalUrl: channel.channelUrl,
        })),
    [activeData?.channelCounts],
  )

  const youtubeOrbitBenchmarks = useMemo(
    () => ({
      nightOwlPct: activeData?.advancedStats?.nightOwlScore,
      dailyAverage: activeData?.advancedStats?.dailyAverage,
      longestStreak: activeData?.advancedStats?.longestStreak,
    }),
    [
      activeData?.advancedStats?.nightOwlScore,
      activeData?.advancedStats?.dailyAverage,
      activeData?.advancedStats?.longestStreak,
    ],
  )

  const retainedRecords = useMemo(
    () => filteredAnalysis?.retainedRecords ?? [],
    [filteredAnalysis],
  )
  const youtubeSummaryCsvPreview = useMemo(
    () => (activeData ? getYoutubeSummaryPreview(activeData, 5) : null),
    [activeData],
  )
  const youtubeHistoryCsvPreview = useMemo(
    () => (retainedRecords.length > 0 ? getYoutubeHistoryPreview(retainedRecords, 5) : null),
    [retainedRecords],
  )
  const youtubeReturnPath = useMemo(() => {
    const params = new URLSearchParams()
    if (session?.isSample) params.set("sample", "1")
    if (locale !== "en") params.set("lang", locale)
    if (session && filters.range !== "all") {
      params.set(
        "period",
        filters.range.startsWith("year:") ? filters.range.slice(5) : filters.range,
      )
    }
    const query = params.toString()
    return query ? `/dashboard?${query}` : "/dashboard"
  }, [filters.range, locale, session])
  const sampleDesktopCopy = SAMPLE_DESKTOP_COPY[locale] ?? SAMPLE_DESKTOP_COPY.en
  const sampleDesktopUrl =
    locale === "en"
      ? "https://playbackstats.com/?period=2026#upload"
      : `https://playbackstats.com${homeHref}?period=2026#upload`

  if (isLoading) {
    return (
      <div className="dark flex min-h-screen flex-col bg-zinc-950 text-white">
        <PlaybackHeader activePlatform="youtube" locale={locale} />
        <main
          key="dashboard-loading"
          id="main-content"
          className="relative min-h-[100dvh] flex-1 overflow-x-clip px-4 pb-20 pt-10 sm:px-6 sm:pt-12 lg:px-8"
        >
          <div className="mx-auto max-w-6xl space-y-8" aria-live="polite">
            <div className="flex flex-col gap-6 pb-2 lg:flex-row lg:items-end lg:justify-between">
              <div className="max-w-2xl space-y-4">
                <div className="h-4 w-56 animate-pulse rounded bg-white/10" />
                <div className="h-11 w-full max-w-xl animate-pulse rounded-xl bg-white/10 sm:h-12" />
                <div className="h-5 w-full max-w-lg animate-pulse rounded bg-white/[0.06]" />
              </div>
              <div className="flex gap-3">
                <div className="h-11 w-44 animate-pulse rounded-xl bg-red-500/20" />
                <div className="h-11 w-36 animate-pulse rounded-xl bg-white/[0.06]" />
              </div>
            </div>

            <div className="h-14 w-full animate-pulse rounded-2xl bg-white/[0.04]" />

            <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
              <div className="h-28 animate-pulse rounded-2xl bg-white/[0.04]" />
              <div className="h-28 animate-pulse rounded-2xl bg-white/[0.04]" />
              <div className="h-28 animate-pulse rounded-2xl bg-white/[0.04]" />
              <div className="h-28 animate-pulse rounded-2xl bg-white/[0.04]" />
            </div>

            <div className="h-80 animate-pulse rounded-3xl bg-white/[0.03]" />

            <p className="sr-only">
              {dashboardCopy.preparingTitle}. {dashboardCopy.preparingSubtitle}.
            </p>
          </div>
        </main>
        <PlaybackFooter locale={locale} />
      </div>
    )
  }

  if (error || (!session && !snapshotData)) {
    return (
      <div className="dark flex min-h-screen flex-col bg-zinc-950 text-white">
        <PlaybackHeader activePlatform="youtube" locale={locale} />
        <main
          key="dashboard-empty"
          id="main-content"
          className="relative min-h-[100dvh] flex-1 overflow-x-clip px-4 py-8 sm:px-6 sm:py-12 lg:px-8"
        >
          <DashboardEmptyState
            locale={locale}
            homeHref={homeHref}
            backToHomeLabel={dashboardCopy.backToHome}
            loadError={error}
            onBackToHome={handleBackToHome}
            onUploadComplete={handleDirectUploadComplete}
            onOpenSample={handleOpenEmptySample}
          />
        </main>
        <PlaybackFooter locale={locale} />
      </div>
    )
  }

  const stats = activeData?.stats ?? null
  const dailyViews = activeData?.dailyViews ?? []
  const hourlyViews = activeData?.hourlyViews ?? []
  const topVideos = activeData?.topVideos ?? []
  const channelCounts = activeData?.channelCounts ?? []
  const advancedStats = activeData?.advancedStats ?? null
  const monthlyChapters = activeData?.monthlyChapters
  const weekdayHours = activeData?.weekdayHours
  const comparison = activeData?.comparison
  const dateRangeLabel = stats
    ? formatMonthYearRange(stats.oldestDate, stats.newestDate, dashboardCopy.intlLocale)
    : undefined

  const issueLabel =
    periodLabel === "All time"
      ? "COMPLETE ARCHIVE · YOUTUBE"
      : periodLabel === "Latest 12 months"
        ? "LATEST 12 MONTHS · YOUTUBE"
        : `ISSUE ${periodLabel} · YOUTUBE RECAP`

  const playButtonLabel =
    periodLabel === "All time"
      ? dashboardCopy.playStoryAllTime
      : dashboardCopy.playStoryPeriod.replace("{period}", periodLabel)

  return (
    <div className="dark flex min-h-screen flex-col bg-zinc-950 text-white">
      <PlaybackHeader activePlatform="youtube" locale={locale} />

      <main
        key="dashboard-ready"
        id="main-content"
        className="relative min-h-[100dvh] flex-1 overflow-x-clip px-4 pb-20 pt-10 sm:px-6 sm:pt-12 lg:px-8"
      >
        {/* Restrained ambient cinema light + film grain */}
        <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
          <div className="absolute left-1/2 top-[-22rem] h-[40rem] w-[62rem] -translate-x-1/2 rounded-full bg-red-600/[0.06] blur-[150px]" />
          <div className="ps-grain absolute inset-0" />
        </div>

        <div className="relative mx-auto max-w-6xl">
          {session?.isSample && (
            <div
              role="region"
              aria-label="Sample recap preview notice"
              className="mb-6 flex flex-col gap-3 rounded-2xl border border-red-400/25 bg-red-500/[0.08] px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="flex items-start gap-2.5 text-sm text-red-100">
                <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-red-300" aria-hidden="true" />
                <div>
                  <span className="font-semibold text-white">Interactive sample recap</span>
                  <span className="text-zinc-300"> — explore every chart, Story mode, and AI Roast preview. Ready for your own stats?</span>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <CopyDesktopLinkButton
                  url={sampleDesktopUrl}
                  surface="youtube_sample_banner"
                  label={sampleDesktopCopy.label}
                  copiedLabel={sampleDesktopCopy.copied}
                  showNativeShare
                />
                <Button
                  type="button"
                  size="sm"
                  onClick={handleBackToHome}
                  className="h-8 bg-red-500 text-xs font-semibold text-white hover:bg-red-400"
                >
                  Upload my history
                </Button>
              </div>
            </div>
          )}

          {/* Editorial Cover Hero (always visible on Overview on mobile; full header on desktop) */}
          <section className={mobileTab === "overview" ? "pb-6 lg:pb-8" : "pb-4 lg:pb-8"}>
            <div className={mobileTab === "overview" ? "flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between lg:gap-7" : "hidden lg:flex lg:flex-row lg:items-end lg:justify-between lg:gap-7"}>
              <div className="max-w-2xl">
                <div translate="no" className="notranslate flex flex-wrap items-center gap-2.5 text-xs">
                  <span key="issue-label" className="font-mono font-semibold uppercase tracking-[0.2em] text-red-400">
                    {issueLabel}
                  </span>
                  {dateRangeLabel && (
                    <span key="date-range" className="inline-flex items-center gap-2.5">
                      <span className="text-zinc-700" aria-hidden="true">/</span>
                      <span className="font-mono tabular-nums text-zinc-400">{dateRangeLabel}</span>
                    </span>
                  )}
                  {excludedCount > 0 && (
                    <span key="excluded-count" className="inline-flex items-center gap-2.5">
                      <span className="text-zinc-700" aria-hidden="true">/</span>
                      <span className="font-mono tabular-nums text-zinc-500">
                        {dashboardCopy.filteredLabel.replace(
                          "{count}",
                          excludedCount.toLocaleString(dashboardCopy.intlLocale),
                        )}
                      </span>
                    </span>
                  )}
                </div>

                <h1 className="mt-4 text-balance text-3xl font-semibold leading-[1.08] tracking-[-0.04em] text-white sm:text-5xl">
                  <span>
                    {stats ? buildEditorialHeadline(stats, advancedStats, dashboardCopy.intlLocale) : "Your YouTube archive"}
                  </span>
                </h1>

                <p className="mt-4 max-w-xl text-sm leading-7 text-zinc-400 sm:text-base">
                  <span>
                    {stats
                      ? buildEditorialSubline(stats, advancedStats, channelCounts, dashboardCopy.intlLocale)
                      : "Adjust your active filters to explore your local watch history."}
                  </span>
                </p>
              </div>

              {stats && (
                <div translate="no" className="notranslate flex flex-wrap items-center gap-3 shrink-0">
                  <button
                    type="button"
                    onClick={() => setStoryOpen(true)}
                    className="inline-flex h-11 items-center gap-2.5 rounded-xl bg-red-500 px-5 text-sm font-semibold text-white transition-all hover:bg-red-400 active:scale-[0.98]"
                  >
                    <Play className="h-4 w-4 fill-current" aria-hidden="true" />
                    <span>{playButtonLabel}</span>
                    <kbd className="hidden rounded border border-white/25 bg-black/20 px-1.5 py-0.5 font-mono text-[11px] font-medium text-white/90 sm:inline">
                      R
                    </kbd>
                  </button>

                  <a
                    href="#creator-circle"
                    onClick={(event) => {
                      trackEvent("hero_circle_jump", {
                        platform: "youtube",
                        is_sample: Boolean(session?.isSample),
                      })
                      if (window.innerWidth < 1024) {
                        event.preventDefault()
                        setMobileTab("overview")
                        requestAnimationFrame(() => {
                          document.getElementById("creator-circle")?.scrollIntoView({ behavior: "smooth" })
                        })
                      }
                    }}
                    className="inline-flex h-11 items-center gap-2 rounded-xl border border-white/15 bg-white/[0.04] px-4 text-sm font-medium text-zinc-100 transition-all hover:border-white/25 hover:bg-white/[0.08] active:scale-[0.98]"
                  >
                    <ImageIcon className="h-4 w-4 text-zinc-300" aria-hidden="true" />
                    <span>Creator Circle</span>
                  </a>

                  <a
                    href="#deep-rankings-vault"
                    onClick={(event) => {
                      event.preventDefault()
                      trackEvent("hero_rankings_jump", {
                        platform: "youtube",
                        locale,
                        is_sample: Boolean(session?.isSample),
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

                  <button
                    type="button"
                    onClick={() => {
                      if (!isPlus) {
                        trackEvent("recap_plus_gate_click", {
                          platform: "youtube",
                          feature: "header_badge",
                          is_sample: Boolean(session?.isSample),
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

                  {session && !session.isSample && (
                    <button
                      type="button"
                      onClick={() => void handleClearLocalSession()}
                      aria-label="Clear local history data"
                      title="Clear local history data"
                      className="inline-flex h-11 items-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.03] px-3 text-xs font-medium text-zinc-400 transition-colors hover:border-white/20 hover:bg-white/[0.08] hover:text-zinc-200"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span className="hidden xl:inline">Clear local data</span>
                    </button>
                  )}
                </div>
              )}
            </div>

            {/* Interactive Filter Bar (Vaul bottom sheet on mobile, full inline bar on desktop) */}
            <div className="mt-5 lg:mt-8">
              {session && filteredAnalysis ? (
                <div key="youtube-filter-bar">
                  <MobileFilterDrawerBar
                    platform="youtube"
                    periodLabel={periodLabel}
                    activeFilterCount={
                      (filters.excludeYoutubeMusic ? 1 : 0) +
                      (filters.excludeAdsAndNonVideo ? 1 : 0) +
                      (filters.excludeShortsUrl ? 1 : 0)
                    }
                    summaryText={dateRangeLabel}
                    locale={locale}
                  >
                    <YoutubeFilterBar
                      summary={session.dataset.summary}
                      filters={filters}
                      counts={filteredAnalysis.counts}
                      dateRangeLabel={dateRangeLabel}
                      defaultExcludeAds={defaultExcludeAds}
                      onChange={handleFilterChange}
                      onReset={handleResetFilters}
                    />
                  </MobileFilterDrawerBar>
                </div>
              ) : (
                <section
                  key="snapshot-notice"
                  aria-label="Session snapshot notice"
                  className="flex flex-col gap-3 rounded-2xl border border-amber-300/20 bg-amber-300/[0.06] p-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex items-start gap-3">
                    <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-200" aria-hidden="true" />
                    <div>
                      <p className="text-sm font-medium text-amber-100">{dashboardCopy.snapshotTitle}</p>
                      <p className="mt-0.5 text-xs leading-5 text-zinc-400">
                        {dashboardCopy.snapshotDescription}
                      </p>
                    </div>
                  </div>
                  <Button
                    type="button"
                    onClick={handleBackToHome}
                    className="shrink-0 bg-red-500 text-white hover:bg-red-400"
                  >
                    <RotateCcw className="mr-2 h-4 w-4" aria-hidden="true" />
                    <span>{dashboardCopy.chooseFileAgain}</span>
                  </Button>
                </section>
              )}
            </div>
          </section>

          {!stats ? (
            <section key="dashboard-no-match" className="rounded-3xl border border-white/10 bg-[#111114] p-10 text-center">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-red-500/20 bg-red-500/10 text-red-300">
                <Filter className="h-6 w-6" aria-hidden="true" />
              </div>
              <h2 className="mt-5 text-xl font-semibold text-white">{dashboardCopy.noMatchTitle}</h2>
              <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-zinc-400">
                {dashboardCopy.noMatchDescription}
              </p>
              <Button
                type="button"
                onClick={handleResetFilters}
                className="mt-6 bg-red-500 text-white hover:bg-red-400"
              >
                <RotateCcw className="mr-2 h-4 w-4" aria-hidden="true" />
                <span>{dashboardCopy.resetFilters}</span>
              </Button>
            </section>
          ) : (
            <div key="dashboard-stats-content">
              {/* Chapter 00: Architectural Hairline Metrics Strip + Creator Orbit Circle (above the fold) */}
              <MobileTabSection tab="overview" activeTab={mobileTab}>
                <StatsOverview
                  stats={stats}
                  activeDays={advancedStats?.activeDays}
                  comparison={comparison}
                />
                {channelCounts.length > 0 && (
                  <section
                    aria-label="YouTube Creator Circle"
                    className="border-b border-white/[0.08] py-10 sm:py-12"
                  >
                    <OrbitCircleStudio
                      id="creator-circle"
                      platform="youtube"
                      periodLabel={session ? formatYoutubeRangeLabel(filters.range) : "All time"}
                      heroMetric={stats.totalVideos.toLocaleString("en-US")}
                      heroLabel="watch events"
                      archetypeTitle={youtubeShareCardModel?.archetypeTitle ?? "YouTube Viewer"}
                      roastLine={roastVerdict}
                      candidates={youtubeOrbitCandidates}
                      benchmarkMetrics={youtubeOrbitBenchmarks}
                      locale={locale}
                      isPlus={isPlus}
                      isSample={Boolean(session?.isSample)}
                      onRequestPlusUpgrade={(req) => openPlusModal("circle_studio", "upgrade", req)}
                    />
                  </section>
                )}
              </MobileTabSection>

              {/* Chapter 01: Creators Spotlight + On-Repeat Video Stub + Top 100 & Search Vault */}
              <MobileTabSection tab="charts" activeTab={mobileTab}>
                <CreatorsAndReplays
                  channelCounts={channelCounts}
                  topVideos={topVideos}
                  totalVideos={stats.totalVideos}
                  locale={locale}
                  isPlus={isPlus}
                  isSample={Boolean(session?.isSample)}
                  retainedRecords={retainedRecords}
                  onRequestPlusUpgrade={(req) => openPlusModal("top_rankings", "upgrade", req)}
                />
              </MobileTabSection>

              {/* AI Roast + Recap Plus ($3.99 One-Time Unlock) */}
              {roastSummary && (
                <MobileTabSection tab="roast" activeTab={mobileTab}>
                  <AiRoastCard
                    summary={roastSummary}
                    datasetKey={
                      session
                        ? `youtube:${session.dataset.summary.totalRecords}:${session.dataset.summary.oldestTimestamp}:${session.dataset.summary.newestTimestamp}:${session.isSample ? "sample" : "real"}`
                        : activeData
                          ? `youtube:snapshot:${activeData.stats.totalVideos}:${activeData.stats.uniqueChannels}`
                          : "youtube"
                    }
                    locale={locale}
                    isPlus={isPlus}
                    isSample={Boolean(session?.isSample)}
                    autoTriggerSignal={mobileTab === "roast" || mobileRoastPrefetch}
                    receiptModel={youtubeShareCardModel}
                    onOpenPlusModal={(view, req) => openPlusModal("ai_roast", view, req)}
                    onVerdictReady={setRoastVerdict}
                    onPreviewChange={setRoastPreviewState}
                    onApplyToReceipt={(verdict) => {
                      setRoastVerdict(verdict)
                      setRequestedCardTemplate("receipt")
                      handleJumpToDnaCard()
                    }}
                    onJumpToVideo={handleJumpToVideo}
                    onDownloadCsv={
                      retainedRecords.length > 0
                        ? () => downloadYoutubeHistoryCsv(retainedRecords, periodLabel)
                        : activeData
                          ? () => downloadYoutubeCsv(activeData, periodLabel)
                          : undefined
                    }
                  />
                </MobileTabSection>
              )}

              {/* Chapter 02: Interactive Monthly Chronicle + 52-Week Activity Heatmap */}
              <MobileTabSection tab="overview" activeTab={mobileTab}>
                <div className="dashboard-section-deferred">
                  <MonthlyChronicle
                    dailyViews={dailyViews}
                    monthlyChapters={monthlyChapters}
                  />
                </div>

                {/* Chapter 03: 7x24 Viewing Clock + Daypart Breakdown */}
                <div className="dashboard-section-deferred">
                  <ViewingClock
                    hourlyViews={hourlyViews}
                    weekdayHours={weekdayHours}
                    advancedStats={advancedStats}
                  />
                </div>

                {roastSummary && (
                  <MobileOverviewBridge
                    platform="youtube"
                    locale={locale}
                    isPlus={isPlus}
                    isSample={Boolean(session?.isSample)}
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
                )}
              </MobileTabSection>

              {/* Chapter 04: Signature Moments Bento (Bookends with Thumbnails, Streak, Busiest Day, Habits) */}
              {advancedStats && (
                <MobileTabSection tab="roast" activeTab={mobileTab}>
                  <div className="dashboard-section-deferred">
                    <SignatureMoments
                      stats={stats}
                      advancedStats={advancedStats}
                      channelCounts={channelCounts}
                    />
                  </div>
                </MobileTabSection>
              )}

              {/* Chapter 05 + Plus Exports (Studio tab on mobile; preserves desktop vertical order with lg:flex-col) */}
              <MobileTabSection tab="studio" activeTab={mobileTab}>
                <div className="flex flex-col-reverse lg:flex-col">
                  {/* Plus Video & Clean CSV Export Studio */}
                  {activeData && youtubeSummaryCsvPreview && (
                    <section
                      id="plus-export-studio"
                      aria-label="Story Video and CSV Data Export"
                      className="dashboard-section-deferred space-y-6 border-b border-white/[0.08] py-12 sm:py-14"
                    >
                      <StoryVideoExportControls
                        platform="youtube"
                        locale={locale}
                        isPlus={isPlus}
                        isSample={Boolean(session?.isSample)}
                        onRequestPlusUpgrade={(req) => openPlusModal("story_video", "upgrade", req)}
                        youtubeInput={{
                          periodLabel,
                          dateRangeLabel,
                          stats,
                          advancedStats,
                          channelCounts,
                          topVideos,
                          hourlyViews,
                          roastVerdict,
                        }}
                      />
                      <DataExportCard
                        platform="youtube"
                        locale={locale}
                        periodLabel={periodLabel}
                        isPlus={isPlus}
                        isSample={Boolean(session?.isSample)}
                        summaryPreview={youtubeSummaryCsvPreview}
                        historyPreview={youtubeHistoryCsvPreview}
                        onDownloadSummary={() => downloadYoutubeCsv(activeData, periodLabel)}
                        onDownloadHistory={
                          retainedRecords.length > 0
                            ? () => downloadYoutubeHistoryCsv(retainedRecords, periodLabel)
                            : undefined
                        }
                        onRequestPlusUpgrade={(req) => openPlusModal("csv_export", "upgrade", req)}
                      />
                    </section>
                  )}

                  {/* Chapter 05: Flush DNA Share Card Studio + Social Share */}
                  <div className="dashboard-section-deferred">
                    <SocialShare
                      stats={stats}
                      advancedStats={advancedStats}
                      channelCounts={channelCounts}
                      hourlyViews={hourlyViews}
                      topVideos={topVideos}
                      periodLabel={session ? formatYoutubeRangeLabel(filters.range) : undefined}
                      locale={locale}
                      isPlus={isPlus}
                      isSample={Boolean(session?.isSample)}
                      roastVerdict={roastVerdict}
                      requestedTemplate={requestedCardTemplate}
                      onRequestPlusUpgrade={(req) => openPlusModal("receipt_card", "upgrade", req)}
                    />
                  </div>
                </div>
              </MobileTabSection>

              <MobileDashboardTabBar
                platform="youtube"
                activeTab={mobileTab}
                onTabChange={setMobileTab}
                locale={locale}
                isSample={Boolean(session?.isSample)}
              />

              {/* Interactive 7-Slide Story Recap Modal */}
              <StoryRecapDialog
                open={storyOpen}
                onClose={() => setStoryOpen(false)}
                onJumpToDnaCard={handleJumpToDnaCard}
                locale={locale}
                isPlus={isPlus}
                isSample={Boolean(session?.isSample)}
                roastVerdict={roastVerdict}
                onRequestPlusUpgrade={(src, req) => openPlusModal(src ?? "story_video", "upgrade", req)}
                periodLabel={periodLabel}
                dateRangeLabel={dateRangeLabel}
                stats={stats}
                advancedStats={advancedStats}
                channelCounts={channelCounts}
                topVideos={topVideos}
                hourlyViews={hourlyViews}
                monthlyChapters={monthlyChapters}
              />

              {/* Unified Recap Plus Upgrade, Status & Email OTP Restore Modal */}
              <RecapPlusModal
                open={plusModal.open}
                onClose={() =>
                  setPlusModal((prev) => ({
                    ...prev,
                    open: false,
                    freeDownloadFallback: null,
                  }))
                }
                platform="youtube"
                returnPath={youtubeReturnPath}
                locale={locale}
                isPlus={isPlus}
                isSample={Boolean(session?.isSample)}
                initialView={plusModal.view}
                sourceFeature={plusModal.source}
                previewCardUrl={plusModal.previewCardUrl}
                previewItems={plusModal.previewItems}
                contextHighlight={plusModal.contextHighlight}
                onContinueFreeDownload={plusModal.freeDownloadFallback}
                onUploadOwnHistory={session?.isSample ? handleBackToHome : null}
                onBeforeCheckout={handleBeforeCheckout}
                onJumpSection={handleJumpFromPlusModal}
              />
            </div>
          )}
        </div>
      </main>

      <PlaybackFooter locale={locale} />
    </div>
  )
}

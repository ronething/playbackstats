"use client"

import { useEffect, useMemo, useState, useSyncExternalStore } from "react"
import {
  ArrowUpRight,
  Eye,
  EyeOff,
  Image as ImageIcon,
  Lock,
  Play,
  RotateCcw,
  Sparkles,
  Unlock,
} from "lucide-react"

import CopyDesktopLinkButton from "@/components/copy-desktop-link-button"
import AiRoastCard from "@/components/dashboard/ai-roast-card"
import DataExportCard from "@/components/dashboard/data-export-card"
import SocialShareBar from "@/components/dashboard/social-share-bar"
import {
  MobileDashboardTabBar,
  MobileFilterDrawerBar,
  MobileOverviewBridge,
  MobileTabSection,
  type MobileDashboardTab,
  type MobileRoastPreviewState,
} from "@/components/mobile/mobile-dashboard-shell"
import PolarRhythmClock from "@/components/mobile/polar-rhythm-clock"
import RecapPlusModal, { type RecapPlusModalView } from "@/components/recap-plus-modal"
import ShareCardStudio from "@/components/share-card-studio"
import TikTokActivityChronicle from "@/components/tiktok/tiktok-activity-chronicle"
import TikTokStoryDialog from "@/components/tiktok/tiktok-story-dialog"
import { Button } from "@/components/ui/button"
import { trackEvent } from "@/lib/analytics"
import {
  downloadTikTokCsv,
  downloadTikTokHistoryCsv,
  getTikTokHistoryPreview,
  getTikTokSummaryPreview,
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
import {
  analyzeTikTokDataset,
  formatTikTokHourLabel,
  formatTikTokRangeLabel,
  getTikTokAvailableYears,
  getTikTokWeekdayName,
  type TikTokAnalysisRange,
  type TikTokDashboardData,
  type TikTokSessionCutoffSeconds,
} from "@/lib/tiktok-analysis"
import type { InMemoryTikTokSession } from "@/lib/tiktok-dataset-store"
import { getTikTokContent, localizeTikTokPath } from "@/lib/tiktok-i18n"
import type { TikTokSampleVariant } from "@/lib/tiktok-sample-datasets"
import {
  TIKTOK_SHARE_CARD_FILENAME,
  buildTikTokShareCardModel,
} from "@/lib/tiktok-share-card"
import { cn } from "@/lib/utils"

interface TikTokDashboardProps {
  session: InMemoryTikTokSession
  initialRange?: TikTokAnalysisRange
  locale?: Locale
  onReset: () => void
  onSwitchSample?: (variant: TikTokSampleVariant) => void
}

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"] as const
const CUTOFF_OPTIONS: readonly TikTokSessionCutoffSeconds[] = [180, 300, 600]

function formatHourRange(hour: number): string {
  const start = `${String(hour).padStart(2, "0")}:00`
  const end = `${String((hour + 1) % 24).padStart(2, "0")}:00`
  return `${start}–${end}`
}

function formatSpanDuration(spanHours: number): string {
  if (spanHours >= 48) return `${(spanHours / 24).toFixed(1)}d`
  if (spanHours >= 1) return `${spanHours.toFixed(1)}h`
  return `${Math.max(1, Math.round(spanHours * 60))}m`
}

function formatMonthYearRange(oldestDate: string, newestDate: string, intlLocale: string): string {
  const formatter = new Intl.DateTimeFormat(intlLocale, { month: "short", year: "numeric" })
  const start = formatter.format(new Date(oldestDate))
  const end = formatter.format(new Date(newestDate))
  return start === end ? start : `${start} – ${end}`
}

function buildEditorialHeadline(data: TikTokDashboardData, intlLocale: string): string {
  const watched = data.totalWatches.toLocaleString(intlLocale)
  const med = `${data.medianSwipeSec.toFixed(1)}s`
  const peak = formatTikTokHourLabel(data.peakHour)
  return `${watched} videos watched. ${med} median swipe. Peak at ${peak}.`
}

function buildEditorialSubline(data: TikTokDashboardData, intlLocale: string): string {
  const active = data.activeDays.toLocaleString(intlLocale)
  const unique = data.uniqueVideos.toLocaleString(intlLocale)
  const modeClause =
    data.engagementMode === "social"
      ? `${data.totalComments.toLocaleString(intlLocale)} comments logged`
      : `zero comments logged (Ghost Mode)`
  return `Across ${active} active days and ${unique} unique clips, you swiped past ${Math.round(data.quickSkipPct)}% in ≤5s with ${modeClause}.`
}

function syncPeriodParam(range: TikTokAnalysisRange): void {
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

export default function TikTokDashboard({
  session,
  initialRange = "all",
  locale = "en",
  onReset,
  onSwitchSample,
}: TikTokDashboardProps) {
  const copy = getTikTokContent(locale).dashboard
  const plusCopy = getRecapPlusCopy(locale)
  const intlLocale =
    locale === "de" ? "de-DE" : locale === "fr" ? "fr-FR" : locale === "es" ? "es-ES" : locale === "ja" ? "ja-JP" : "en-US"

  const availableYears = useMemo(() => getTikTokAvailableYears(session.dataset), [session.dataset])
  const [range, setRange] = useState<TikTokAnalysisRange>(initialRange)
  const [prevInitialRange, setPrevInitialRange] = useState<TikTokAnalysisRange>(initialRange)
  if (initialRange !== prevInitialRange) {
    setPrevInitialRange(initialRange)
    setRange(initialRange)
  }

  const [cutoffSeconds, setCutoffSeconds] = useState<TikTokSessionCutoffSeconds>(300)
  const [quizChoice, setQuizChoice] = useState<string | null>(null)
  const [hoveredClockSlot, setHoveredClockSlot] = useState<string | null>(null)
  const [mobileClockMode, setMobileClockMode] = useState<"dial" | "matrix">("dial")
  const [mobileTab, setMobileTab] = useState<MobileDashboardTab>("overview")
  const [mobileRoastPrefetch, setMobileRoastPrefetch] = useState(false)
  const [roastPreviewState, setRoastPreviewState] = useState<MobileRoastPreviewState>({
    preview: null,
    loading: false,
  })
  const [blurSearches, setBlurSearches] = useState(false)
  const [blurComments, setBlurComments] = useState(true)
  const [hideCardTotals, setHideCardTotals] = useState(false)
  const [storyOpen, setStoryOpen] = useState(false)
  const [roastVerdict, setRoastVerdict] = useState<string | undefined>(undefined)
  const [requestedCardTemplate, setRequestedCardTemplate] = useState<ShareCardTemplate | null>(null)

  const isPlus = useSyncExternalStore(subscribePlusStatus, getPlusStatusSnapshot, () => false)
  const [plusModal, setPlusModal] = useState<{
    open: boolean
    view: RecapPlusModalView
    source: PlusFeatureSource
    previewCardUrl?: string | null
    previewItems?: PlusUpgradeRequest["previewItems"]
    contextHighlight?: string | null
    freeDownloadFallback?: (() => void) | null
  }>({ open: false, view: "upgrade", source: "general" })

  // Keyboard shortcut 'R' to open Story Recap (matches YouTube dashboard)
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return
      const target = event.target as HTMLElement | null
      if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.isContentEditable)) {
        return
      }
      if (event.key.toLowerCase() === "r" && !storyOpen && !plusModal.open) {
        event.preventDefault()
        setStoryOpen(true)
      }
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [storyOpen, plusModal.open])

  const analysis = useMemo(
    () =>
      analyzeTikTokDataset(session.dataset, {
        range,
        cutoffSeconds,
      }),
    [session.dataset, range, cutoffSeconds],
  )

  const data = analysis.data
  const periodLabel = formatTikTokRangeLabel(range)

  const handleRangeChange = (nextRange: TikTokAnalysisRange) => {
    setRange(nextRange)
    setQuizChoice(null)
    syncPeriodParam(nextRange)
    trackEvent("tiktok_period_change", { period: nextRange, locale })
  }

  const handleCutoffChange = (nextCutoff: TikTokSessionCutoffSeconds) => {
    setCutoffSeconds(nextCutoff)
    trackEvent("tiktok_cutoff_change", { cutoff_sec: nextCutoff, locale })
  }

  const shareCardModel = useMemo(() => {
    if (!data) return null
    return buildTikTokShareCardModel({
      data,
      periodLabel,
      hideTotals: hideCardTotals,
    })
  }, [data, periodLabel, hideCardTotals])

  const roastSummary = useMemo<RoastSummaryInput | null>(() => {
    if (!data) return null
    return {
      platform: "tiktok",
      locale,
      periodLabel,
      totalEvents: data.totalWatches,
      totalHours: data.estimatedWatchHours,
      uniqueCreators: data.uniqueVideos,
      dailyAverage: data.avgPerActiveDay,
      nightOwlScore: Math.round(data.nightOwlPct),
      peakHourLabel: formatTikTokHourLabel(data.peakHour),
      favoriteDay: getTikTokWeekdayName(data.favoriteWeekdayIndex),
      longestStreak: data.longestStreakDays,
      busiestDay: data.busiestDay
        ? {
            date: data.busiestDay.date,
            metric: `${data.busiestDay.count} TikToks`,
            highlight: data.archetype.title,
          }
        : undefined,
      topCreators:
        data.searchThemes.length > 0
          ? data.searchThemes.slice(0, 6).map((t) => ({
              name: t.label,
              metric: `${Math.round(t.pct)}% of searches`,
            }))
          : [
              { name: `Median swipe: ${data.medianSwipeSec}s`, metric: `${Math.round(data.quickSkipPct)}% <=5s` },
              {
                name: data.archetype.title,
                metric: data.engagementMode === "social" ? `${data.totalComments} comments` : "Ghost Mode",
              },
            ],
      topRepeats: [
        {
          title: `Median swipe pace (${data.medianSwipeSec}s)`,
          creator: `${Math.round(data.quickSkipPct)}% skipped in <=5s`,
          plays: Math.max(1, data.sessionCount),
        },
        ...(data.longestSession
          ? [
              {
                title: `Longest binge (${data.longestSession.localDate})`,
                creator: `~${Math.round(data.longestSession.estimatedMinutes)} min`,
                plays: Math.max(1, data.longestSession.videos),
              },
            ]
          : []),
      ],
    }
  }, [data, locale, periodLabel])

  const summaryPreview = useMemo(() => (data ? getTikTokSummaryPreview(data, 5) : null), [data])
  const historyPreview = useMemo(
    () => getTikTokHistoryPreview(session.dataset.watchHistory, 5),
    [session.dataset.watchHistory],
  )

  // Daypart split & 7x24 matrix metrics (exact match to YouTube ViewingClock)
  const clockAnalytics = useMemo(() => {
    if (!data) return null
    let maxMatrix = 1
    let peakCell = { day: 0, hour: data.peakHour, count: 0 }
    for (let d = 0; d < 7; d += 1) {
      for (let h = 0; h < 24; h += 1) {
        const c = data.weekdayHourMatrix[d]?.[h] ?? 0
        if (c > maxMatrix) maxMatrix = c
        if (c > peakCell.count) peakCell = { day: d, hour: h, count: c }
      }
    }

    const safeTotal = Math.max(1, data.totalWatches)
    const night = data.hourlyCounts.reduce((s, c, h) => (h >= 22 || h < 5 ? s + c : s), 0)
    const evening = data.hourlyCounts.reduce((s, c, h) => (h >= 18 && h < 22 ? s + c : s), 0)
    const afternoon = data.hourlyCounts.reduce((s, c, h) => (h >= 12 && h < 18 ? s + c : s), 0)
    const morning = data.hourlyCounts.reduce((s, c, h) => (h >= 5 && h < 12 ? s + c : s), 0)
    const rawParts = [
      { label: "Late Night", range: "22:00–05:00", count: night, pct: Math.round((night / safeTotal) * 100) },
      { label: "Evening", range: "18:00–22:00", count: evening, pct: Math.round((evening / safeTotal) * 100) },
      { label: "Afternoon", range: "12:00–18:00", count: afternoon, pct: Math.round((afternoon / safeTotal) * 100) },
      { label: "Morning", range: "05:00–12:00", count: morning, pct: Math.round((morning / safeTotal) * 100) },
    ]
    const topPart = Math.max(...rawParts.map((p) => p.count))
    const dayparts = rawParts.map((p) => ({ ...p, isPeak: p.count === topPart && topPart > 0 }))

    const weekdayTotal = data.weekdayCounts.slice(0, 5).reduce((a, b) => a + b, 0)
    const weekendTotal = data.weekdayCounts.slice(5, 7).reduce((a, b) => a + b, 0)
    const weekdayPerDay = weekdayTotal / 5
    const weekendPerDay = weekendTotal / 2
    const weekendRatio = weekdayPerDay > 0 ? weekendPerDay / weekdayPerDay : 0
    const favDayPct = Math.round(((data.weekdayCounts[data.favoriteWeekdayIndex] ?? 0) / safeTotal) * 100)

    return { maxMatrix, peakCell, dayparts, weekendRatio, favDayPct }
  }, [data])

  const openPlusModal = (
    view: RecapPlusModalView = "upgrade",
    source: PlusFeatureSource = "general",
    request?: PlusUpgradeRequest,
  ) => {
    setPlusModal({
      open: true,
      view,
      source,
      previewCardUrl: request?.previewCardUrl ?? null,
      previewItems: request?.previewItems ?? null,
      contextHighlight: request?.contextHighlight ?? null,
      freeDownloadFallback: request?.freeDownloadFallback ?? null,
    })
  }

  const jumpToSection = (id: string) => {
    if (id === "tiktok-dna-studio" || id === "tiktok-csv-export") {
      setMobileTab("studio")
    } else if (id === "tiktok-roast") {
      setMobileTab("roast")
    }
    requestAnimationFrame(() => {
      const el = document.getElementById(id)
      if (el) el.scrollIntoView({ behavior: "smooth", block: "start" })
    })
  }

  if (!data || !shareCardModel || !roastSummary || !summaryPreview || !clockAnalytics) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center">
        <p className="text-lg font-semibold text-white">No TikTok watches found for this period.</p>
        <div className="mt-4 flex justify-center gap-3">
          <Button type="button" onClick={() => handleRangeChange("all")} className="bg-[#FE2C55] text-white hover:bg-[#EA284E]">
            Show all time
          </Button>
          <Button type="button" variant="outline" onClick={onReset} className="border-white/15 bg-white/[0.04] text-white">
            {copy.resetLabel}
          </Button>
        </div>
      </div>
    )
  }

  const activeSampleVariant = session.sampleVariant ?? session.dataset.sampleVariant ?? "heavy"
  const droppedCategoriesCount = session.dataset.droppedPii.length
  const publicShareUrl = `https://playbackstats.com${localizeTikTokPath(locale)}`
  const dateRangeLabel = formatMonthYearRange(data.oldestWatchIso, data.newestWatchIso, intlLocale)
  const issueLabel =
    periodLabel === "All time"
      ? "COMPLETE ARCHIVE · TIKTOK"
      : periodLabel === "Latest 12 months"
        ? "LATEST 12 MONTHS · TIKTOK"
        : `ISSUE ${periodLabel} · TIKTOK WRAPPED`

  const topSwipeBucket = data.swipeBuckets.reduce(
    (best, cur) => (cur.count > best.count ? cur : best),
    data.swipeBuckets[0],
  )
  const maxSfCount = Math.max(1, ...data.snowflakeBuckets.map((b) => b.count))
  const daypartBarTone = (isPeak: boolean, index: number) => {
    if (isPeak) return "bg-[#FE2C55]"
    if (index === 0) return "bg-white/40"
    if (index === 1) return "bg-white/30"
    if (index === 2) return "bg-white/20"
    return "bg-white/10"
  }

  return (
    <div className="relative min-h-[100dvh] overflow-x-clip px-4 pb-20 pt-10 sm:px-6 sm:pt-12 lg:px-8">
      {/* Restrained TikTok ambient wash + subtle film grain */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
        <div className="absolute left-1/2 top-[-22rem] h-[40rem] w-[62rem] -translate-x-1/2 rounded-full bg-[#FE2C55]/[0.06] blur-[150px]" />
        <div className="absolute right-[-16rem] top-[-12rem] h-[28rem] w-[32rem] rounded-full bg-[#25F4EE]/[0.03] blur-[140px]" />
        <div className="ps-grain absolute inset-0" />
      </div>

      <div className="relative mx-auto max-w-6xl">
        {/* Sample Preview Banner */}
        {session.isSample && (
          <div
            role="region"
            aria-label="Sample TikTok recap preview notice"
            className="mb-7 flex flex-col gap-3 rounded-2xl border border-[#FE2C55]/25 bg-[#161823]/80 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="flex items-start gap-2.5 text-sm text-zinc-200">
              <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-[#FE2C55]" aria-hidden="true" />
              <div>
                <span className="font-semibold text-white">Interactive sample recap</span>
                <span className="text-zinc-300">
                  {" — "}
                  {activeSampleVariant === "lurker" ? copy.sampleBannerLurker : copy.sampleBannerHeavy}
                </span>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {onSwitchSample && (
                <div className="inline-flex rounded-lg border border-white/12 bg-zinc-950/75 p-0.5">
                  <button
                    type="button"
                    aria-pressed={activeSampleVariant === "heavy"}
                    onClick={() => {
                      setQuizChoice(null)
                      onSwitchSample("heavy")
                    }}
                    className={cn(
                      "rounded-md px-2.5 py-1 text-xs font-medium transition-colors",
                      activeSampleVariant === "heavy"
                        ? "bg-white text-zinc-950"
                        : "text-zinc-400 hover:text-white",
                    )}
                  >
                    {copy.switchHeavy}
                  </button>
                  <button
                    type="button"
                    aria-pressed={activeSampleVariant === "lurker"}
                    onClick={() => {
                      setQuizChoice(null)
                      onSwitchSample("lurker")
                    }}
                    className={cn(
                      "rounded-md px-2.5 py-1 text-xs font-medium transition-colors",
                      activeSampleVariant === "lurker"
                        ? "bg-white text-zinc-950"
                        : "text-zinc-400 hover:text-white",
                    )}
                  >
                    {copy.switchLurker}
                  </button>
                </div>
              )}
              <CopyDesktopLinkButton
                url={`${publicShareUrl}#tiktok-upload`}
                surface="tiktok_sample_banner"
                label="Copy link for desktop"
                copiedLabel="Link copied"
                showNativeShare
              />
              <Button
                type="button"
                size="sm"
                onClick={onReset}
                className="h-8 bg-[#FE2C55] text-xs font-semibold text-white hover:bg-[#EA284E]"
              >
                {copy.uploadOwn}
              </Button>
            </div>
          </div>
        )}

        {/* Editorial Cover Hero (Exact YouTube Dashboard architecture) */}
        <section className={mobileTab === "overview" ? "pb-8" : "pb-4 lg:pb-8"}>
          <div className={cn("flex-col gap-7 lg:flex-row lg:items-end lg:justify-between", mobileTab === "overview" ? "flex" : "hidden lg:flex")}>
            <div className="max-w-2xl">
              <div className="flex flex-wrap items-center gap-2.5 text-xs">
                <span className="font-mono font-semibold uppercase tracking-[0.2em] text-[#FE2C55]">
                  {issueLabel}
                </span>
                <span className="text-zinc-700" aria-hidden="true">/</span>
                <span className="font-mono tabular-nums text-zinc-400">{dateRangeLabel}</span>
                {session.dataset.mergedExportCount > 1 && (
                  <>
                    <span className="text-zinc-700" aria-hidden="true">/</span>
                    <span className="font-mono tabular-nums text-zinc-400">
                      {session.dataset.mergedExportCount} ZIPs merged
                    </span>
                  </>
                )}
                {droppedCategoriesCount > 0 && (
                  <>
                    <span className="text-zinc-700" aria-hidden="true">/</span>
                    <span className="font-mono tabular-nums text-zinc-500">
                      {droppedCategoriesCount} PII categories dropped locally
                    </span>
                  </>
                )}
              </div>

              <h1 className="mt-4 text-balance text-3xl font-semibold leading-[1.08] tracking-[-0.04em] text-white sm:text-5xl">
                {buildEditorialHeadline(data, intlLocale)}
              </h1>

              <p className="mt-4 max-w-xl text-sm leading-7 text-zinc-400 sm:text-base">
                {buildEditorialSubline(data, intlLocale)}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={() => setStoryOpen(true)}
                className="inline-flex h-11 items-center gap-2.5 rounded-xl bg-[#FE2C55] px-5 text-sm font-semibold text-white transition-all hover:bg-[#EA284E] hover:shadow-[-2px_0_0_rgba(37,244,238,0.45)] active:scale-[0.98]"
              >
                <Play className="h-4 w-4 fill-current" aria-hidden="true" />
                <span>{copy.playStory}</span>
                <kbd className="hidden rounded border border-white/25 bg-black/20 px-1.5 py-0.5 font-mono text-[11px] font-medium text-white/90 sm:inline">
                  R
                </kbd>
              </button>

              <a
                href="#tiktok-dna-studio"
                onClick={(event) => {
                  if (window.innerWidth < 1024) {
                    event.preventDefault()
                    jumpToSection("tiktok-dna-studio")
                  }
                }}
                className="inline-flex h-11 items-center gap-2 rounded-xl border border-white/15 bg-white/[0.04] px-4 text-sm font-medium text-zinc-100 transition-all hover:border-white/25 hover:bg-white/[0.08] active:scale-[0.98]"
              >
                <ImageIcon className="h-4 w-4 text-zinc-300" aria-hidden="true" />
                <span>DNA Share Card</span>
              </a>

              <button
                type="button"
                onClick={() => openPlusModal(isPlus ? "status" : "upgrade", "general")}
                className={cn(
                  "inline-flex h-11 items-center gap-2 rounded-xl border px-3.5 text-xs font-semibold transition-all active:scale-[0.98]",
                  isPlus
                    ? "border-emerald-400/30 bg-emerald-500/15 text-emerald-200 hover:bg-emerald-500/20"
                    : "border-amber-400/30 bg-amber-400/10 text-amber-200 hover:border-amber-300/45 hover:bg-amber-400/20",
                )}
              >
                {isPlus ? (
                  <Unlock className="h-3.5 w-3.5" aria-hidden="true" />
                ) : (
                  <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                <span>{isPlus ? plusCopy.badgeActive : plusCopy.badgeIdle}</span>
              </button>
            </div>
          </div>

          {/* Single cohesive Filter & Session Cutoff Bar (Vaul sheet on mobile, full inline bar on desktop) */}
          <div className={mobileTab === "overview" ? "mt-5 lg:mt-8" : "mt-0 lg:mt-8"}>
          <MobileFilterDrawerBar
            platform="tiktok"
            periodLabel={periodLabel}
            summaryText={`${cutoffSeconds / 60}m gap`}
            locale={locale}
          >
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/[0.08] bg-white/[0.025] px-4 py-3">
            <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Time period filter">
              {(["all", "last12Months", ...availableYears.map((y) => `year:${y}` as const)] as TikTokAnalysisRange[]).map(
                (candidate) => {
                  const active = range === candidate
                  const label =
                    candidate === "all"
                      ? copy.allTime
                      : candidate === "last12Months"
                        ? copy.last12Months
                        : candidate.replace("year:", "")
                  return (
                    <button
                      key={candidate}
                      type="button"
                      aria-pressed={active}
                      onClick={() => handleRangeChange(candidate)}
                      className={cn(
                        "rounded-lg px-3 py-1.5 text-xs font-medium transition-colors",
                        active
                          ? "bg-white text-zinc-950"
                          : "text-zinc-400 hover:bg-white/[0.06] hover:text-white",
                      )}
                    >
                      {label}
                    </button>
                  )
                },
              )}
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-2 text-xs text-zinc-500">
                <span className="font-mono text-[11px] uppercase tracking-[0.12em]">Session gap</span>
                <div
                  className="inline-flex rounded-lg border border-white/[0.08] bg-zinc-950/70 p-0.5"
                  role="group"
                  aria-label={copy.cutoffLabel}
                >
                  {CUTOFF_OPTIONS.map((sec) => (
                    <button
                      key={sec}
                      type="button"
                      aria-pressed={cutoffSeconds === sec}
                      onClick={() => handleCutoffChange(sec)}
                      className={cn(
                        "rounded-md px-2 py-1 font-mono text-[11px] font-medium transition-colors",
                        cutoffSeconds === sec
                          ? "bg-[#FE2C55] text-white"
                          : "text-zinc-400 hover:text-white",
                      )}
                    >
                      {sec / 60}m
                    </button>
                  ))}
                </div>
              </div>

              <button
                type="button"
                onClick={onReset}
                className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.03] px-2.5 text-xs font-medium text-zinc-400 transition-colors hover:bg-white/[0.08] hover:text-white"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{copy.resetLabel}</span>
              </button>
            </div>
          </div>
          </MobileFilterDrawerBar>
          </div>
        </section>

        {/* Borderless Typographic 4-Column KPI Strip (Overview tab) */}
        <MobileTabSection tab="overview" activeTab={mobileTab}>
        <section
          aria-label="Key TikTok metrics"
          className="border-b border-white/[0.08] pb-10 pt-2"
        >
          <div className="grid grid-cols-2 gap-x-6 gap-y-8 divide-white/[0.08] lg:grid-cols-4 lg:gap-x-0 lg:divide-x">
            <div className="lg:pr-6">
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-zinc-500">
                  {copy.kpiWatched}
                </span>
                <span className="font-mono text-[10px] uppercase tracking-[0.1em] text-zinc-500">
                  {copy.verifiedBadge}
                </span>
              </div>
              <div className="mt-2.5 font-mono text-3xl font-semibold tracking-[-0.04em] tabular-nums text-white sm:text-4xl">
                {data.totalWatches.toLocaleString(intlLocale)}
              </div>
              <div className="mt-1.5 text-xs text-zinc-500">
                {data.avgPerActiveDay} / active day · {data.uniqueVideos.toLocaleString(intlLocale)} unique
              </div>
            </div>

            <div className="lg:px-8">
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-zinc-500">
                  {copy.kpiEstTime}
                </span>
                <span className="font-mono text-[10px] uppercase tracking-[0.1em] text-[#FF6B8A]">
                  {copy.estBadgePrefix} · {cutoffSeconds / 60}m
                </span>
              </div>
              <div className="mt-2.5 font-mono text-3xl font-semibold tracking-[-0.04em] tabular-nums text-white sm:text-4xl">
                {data.estimatedWatchHours.toFixed(1)} hr
              </div>
              <div className="mt-1.5 text-xs text-zinc-500">
                {data.estimatedWatchMinutes.toLocaleString(intlLocale)} min across {data.sessionCount} sessions
              </div>
            </div>

            <div className="lg:px-8">
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-zinc-500">
                  {copy.kpiSwipePace}
                </span>
                <span className="font-mono text-[10px] uppercase tracking-[0.1em] text-zinc-500">
                  {copy.verifiedBadge}
                </span>
              </div>
              <div className="mt-2.5 font-mono text-3xl font-semibold tracking-[-0.04em] tabular-nums text-[#FE2C55] sm:text-4xl">
                {data.medianSwipeSec.toFixed(1)}s
              </div>
              <div className="mt-1.5 text-xs text-zinc-500">
                {Math.round(data.quickSkipPct)}% swiped in ≤5s · mean {data.meanSwipeSec.toFixed(1)}s
              </div>
            </div>

            <div className="lg:pl-8">
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-zinc-500">
                  {copy.kpiPeakHour}
                </span>
                <span className="font-mono text-[10px] uppercase tracking-[0.1em] text-zinc-500">
                  {copy.localTimeBadge}
                </span>
              </div>
              <div className="mt-2.5 font-mono text-3xl font-semibold tracking-[-0.04em] tabular-nums text-white sm:text-4xl">
                {formatTikTokHourLabel(data.peakHour)}
              </div>
              <div className="mt-1.5 text-xs text-zinc-500">
                {data.nightOwlPct}% late-night · {data.pastMidnightDays} past-0AM days
              </div>
            </div>
          </div>
        </section>

        <div className="lg:hidden pt-6">
          <MobileOverviewBridge
            platform="tiktok"
            locale={locale}
            isPlus={isPlus}
            isSample={session.isSample}
            preview={roastPreviewState.preview}
            loading={roastPreviewState.loading}
            onRoastVisible={() => setMobileRoastPrefetch(true)}
            onOpenRoast={() => setMobileTab("roast")}
            onOpenStudio={() => setMobileTab("studio")}
          />
        </div>

        {/* CHAPTER 01: SWIPE PACE & BINGE SESSIONS (Charts tab) */}
        </MobileTabSection>
        <MobileTabSection tab="charts" activeTab={mobileTab}>
        <section aria-labelledby="tiktok-ch1-title" className="border-b border-white/[0.08] py-12 sm:py-14">
          <div className="mb-8 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <span className="font-mono text-xs text-zinc-500">01 / SWIPE PACE &amp; SESSIONS</span>
              <h2
                id="tiktok-ch1-title"
                className="mt-2 text-2xl font-semibold tracking-[-0.03em] text-white sm:text-3xl"
              >
                You decide on a clip in{" "}
                <span className="font-mono tabular-nums text-[#FE2C55]">{data.medianSwipeSec.toFixed(1)} seconds</span>
              </h2>
            </div>
            <p className="text-sm text-zinc-400">
              Verified from consecutive watch timestamps inside active sessions (1–180s).
            </p>
          </div>

          <div className="grid gap-10 lg:grid-cols-[1.12fr_0.88fr] lg:gap-12">
            {/* LEFT: Swipe Pace Spotlight + Monochrome Ledger + Subtle Inline Quiz */}
            <div className="min-w-0 space-y-6">
              <div className="relative overflow-hidden rounded-2xl border border-white/[0.1] bg-[#161823]/75 p-6">
                <div className="pointer-events-none absolute inset-y-0 left-0 w-[3px] bg-[#FE2C55]" />
                <div className="pointer-events-none absolute inset-y-0 left-[3px] w-[1px] bg-[#25F4EE]/55" />
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <div className="flex flex-wrap items-center gap-2 font-mono text-xs text-[#FF6B8A]">
                      <span>{data.archetype.badge.toUpperCase()}</span>
                      <span className="text-zinc-600">·</span>
                      <span className="tabular-nums">{Math.round(data.quickSkipPct)}% SKIPPED IN ≤5S</span>
                    </div>
                    <h3 className="mt-2 text-2xl font-semibold tracking-[-0.03em] text-white">
                      {data.archetype.title}
                    </h3>
                    <p className="mt-1.5 text-sm text-zinc-400">{data.archetype.tagline}</p>
                  </div>
                </div>

                {/* Subtle inline interactive guess */}
                <div className="mt-5 border-t border-white/[0.08] pt-4">
                  <p className="text-xs font-medium text-zinc-400">{data.quiz.question}</p>
                  <div className="mt-2.5 flex flex-wrap gap-1.5">
                    {data.quiz.options.map((opt) => {
                      const picked = quizChoice === opt.id
                      const revealed = quizChoice !== null
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setQuizChoice(opt.id)}
                          className={cn(
                            "rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors",
                            !revealed && "border-white/10 bg-white/[0.03] text-zinc-300 hover:border-white/25 hover:text-white",
                            revealed && opt.isCorrect && "border-[#25F4EE]/45 bg-[#25F4EE]/[0.12] text-[#C8FDFA]",
                            revealed && picked && !opt.isCorrect && "border-white/20 bg-white/[0.06] text-zinc-300",
                            revealed && !picked && !opt.isCorrect && "border-white/[0.06] bg-transparent text-zinc-600",
                          )}
                        >
                          {opt.label}
                        </button>
                      )
                    })}
                  </div>
                  {quizChoice !== null && (
                    <p className="mt-3 text-xs leading-5 text-zinc-300">
                      <span className="font-semibold text-[#25F4EE]">{data.quiz.revealHeadline}</span>{" "}
                      {data.quiz.revealDetail}
                    </p>
                  )}
                </div>
              </div>

              {/* Monochrome Swipe Distribution Ledger */}
              <div className="space-y-3.5">
                {data.swipeBuckets.map((bucket) => {
                  const isTop = bucket.id === topSwipeBucket?.id && bucket.count > 0
                  return (
                    <div key={bucket.id} className="space-y-1.5">
                      <div className="flex items-center justify-between text-sm">
                        <span className={isTop ? "font-medium text-white" : "text-zinc-300"}>{bucket.label}</span>
                        <span className="font-mono text-xs tabular-nums text-zinc-400">
                          {bucket.count.toLocaleString(intlLocale)}{" "}
                          <span className="text-zinc-600">({bucket.pct.toFixed(1)}%)</span>
                        </span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-white/[0.05]">
                        <div
                          className={`h-full rounded-full transition-all duration-300 ${
                            isTop ? "bg-[#FE2C55]" : "bg-white/25"
                          }`}
                          style={{ width: `${Math.max(2, Math.min(100, bucket.pct * 1.4))}%` }}
                        />
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>

            {/* RIGHT: Longest Binge Marathon Spotlight + Monochrome Session Ledger */}
            <div className="min-w-0">
              {data.longestSession && (
                <div className="rounded-2xl border border-white/[0.1] bg-[#161823]/75 p-6">
                  <div className="flex items-center justify-between gap-2 font-mono text-xs text-zinc-500">
                    <span className="uppercase tracking-[0.14em]">Longest binge marathon</span>
                    <span className="text-[#FF6B8A]">{cutoffSeconds / 60}m gap</span>
                  </div>
                  <div className="mt-3 flex items-baseline gap-3">
                    <span className="font-mono text-4xl font-semibold tracking-[-0.04em] tabular-nums text-white">
                      {data.longestSession.videos}
                    </span>
                    <span className="text-sm text-zinc-400">videos in one sitting</span>
                  </div>
                  <p className="mt-2 font-mono text-xs text-zinc-400">
                    {data.longestSession.localDate} · {data.longestSession.localStartLabel}–{data.longestSession.localEndLabel} · Est. ~{data.longestSession.estimatedMinutes} min
                  </p>
                </div>
              )}

              <div className="mt-5 divide-y divide-white/[0.07] border-t border-white/[0.07]">
                {data.topBingeSessions.slice(1).map((s, idx) => (
                  <div key={`${s.startTimestamp}-${idx}`} className="flex items-center justify-between gap-4 py-3.5">
                    <div className="flex min-w-0 items-baseline gap-3">
                      <span className="font-mono text-xs text-zinc-600">0{idx + 2}</span>
                      <div className="min-w-0">
                        <p className="truncate font-mono text-xs font-medium text-zinc-200">
                          {s.localDate} · {s.localStartLabel}–{s.localEndLabel}
                        </p>
                        <p className="mt-0.5 text-xs text-zinc-500">Est. ~{s.estimatedMinutes} min</p>
                      </div>
                    </div>
                    <span className="shrink-0 font-mono text-sm font-medium tabular-nums text-white">
                      {s.videos} <span className="text-xs font-normal text-zinc-500">vids</span>
                    </span>
                  </div>
                ))}
              </div>
              <p className="mt-3 text-xs text-zinc-500">
                {data.sessionCount} sessions total · avg {data.avgVideosPerSession} videos/session. Switch 3m / 5m / 10m above to inspect estimate sensitivity.
              </p>
            </div>
          </div>
        </section>

        {/* CHAPTER 02 & 03: VIEWING CLOCK + ACTIVITY CHRONICLE (Overview tab) */}
        </MobileTabSection>
        <MobileTabSection tab="overview" activeTab={mobileTab}>
        <section aria-labelledby="tiktok-ch2-title" className="border-b border-white/[0.08] py-12 sm:py-14">
          <div className="mb-8 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <span className="font-mono text-xs text-zinc-500">02 / VIEWING CLOCK</span>
              <h2
                id="tiktok-ch2-title"
                className="mt-2 text-2xl font-semibold tracking-[-0.03em] text-white sm:text-3xl"
              >
                Your feed peaks at{" "}
                <span className="font-mono tabular-nums text-[#FE2C55]">{formatTikTokHourLabel(data.peakHour)}</span>
              </h2>
            </div>
            <p
              aria-live="polite"
              className={cn(
                "font-mono text-xs tabular-nums",
                hoveredClockSlot ? "text-[#FF859D]" : "text-zinc-400",
              )}
            >
              {hoveredClockSlot ?? (
                <>
                  <span className="sm:hidden">Browser local timezone · Tap any hour wedge</span>
                  <span className="hidden sm:inline">Browser local timezone · Hover any cell for exact count</span>
                </>
              )}
            </p>
          </div>

          <div className="grid gap-8 lg:grid-cols-[1.45fr_0.55fr] lg:items-start">
            {/* Left: Mobile 24h Polar Dial + Desktop 7x24 Weekday x Hour Matrix */}
            <div className="min-w-0 rounded-2xl border border-white/[0.08] bg-white/[0.02] p-5 sm:p-6">
              <div className="mb-4 flex items-center justify-between gap-2 sm:hidden">
                <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-zinc-400">
                  24h Rhythm
                </span>
                <div className="inline-flex rounded-lg border border-white/10 bg-black/40 p-0.5 text-[11px] font-semibold">
                  <button
                    type="button"
                    onClick={() => setMobileClockMode("dial")}
                    className={cn(
                      "rounded-md px-2.5 py-1 transition-colors",
                      mobileClockMode === "dial" ? "bg-[#FE2C55] text-white" : "text-zinc-400",
                    )}
                  >
                    24h Dial
                  </button>
                  <button
                    type="button"
                    onClick={() => setMobileClockMode("matrix")}
                    className={cn(
                      "rounded-md px-2.5 py-1 transition-colors",
                      mobileClockMode === "matrix" ? "bg-[#FE2C55] text-white" : "text-zinc-400",
                    )}
                  >
                    7×24 Grid
                  </button>
                </div>
              </div>

              {mobileClockMode === "dial" && (
                <div className="sm:hidden">
                  <PolarRhythmClock
                    slots={data.hourlyCounts.map((count, hour) => ({
                      hour,
                      value: count,
                      formattedValue: `${count.toLocaleString(intlLocale)} clips`,
                    }))}
                    peakHour={data.peakHour}
                    accentHex="#FE2C55"
                    peakSummary={
                      clockAnalytics.peakCell.count > 0
                        ? `Peak: ${WEEKDAYS[clockAnalytics.peakCell.day]} ${formatHourRange(clockAnalytics.peakCell.hour)}`
                        : undefined
                    }
                  />
                </div>
              )}

              <div className={cn("overflow-x-auto pb-1", mobileClockMode === "dial" && "hidden sm:block")}>
                <div className="min-w-[600px]">
                  <div
                    className="grid items-center gap-[4px]"
                    style={{ gridTemplateColumns: "42px repeat(24, minmax(16px, 1fr))" }}
                  >
                    <span />
                    {Array.from({ length: 24 }, (_, hour) => (
                      <span
                        key={hour}
                        className={cn(
                          "text-center font-mono text-[10px] tabular-nums",
                          hour === data.peakHour ? "font-semibold text-[#FE2C55]" : "text-zinc-600",
                        )}
                      >
                        {hour % 3 === 0 || hour === data.peakHour ? String(hour).padStart(2, "0") : ""}
                      </span>
                    ))}

                    {WEEKDAYS.map((dayLabel, dayIndex) => {
                      const isWeekend = dayIndex >= 5
                      const row = data.weekdayHourMatrix[dayIndex] ?? []
                      return (
                        <div key={dayLabel} className="contents">
                          <span
                            className={cn(
                              "pr-2 font-mono text-[11px]",
                              isWeekend ? "text-zinc-300" : "text-zinc-500",
                            )}
                          >
                            {dayLabel}
                          </span>
                          {Array.from({ length: 24 }, (_, hour) => {
                            const count = row[hour] ?? 0
                            const intensity = count / clockAnalytics.maxMatrix
                            const bg =
                              count === 0
                                ? "rgba(255, 255, 255, 0.035)"
                                : `rgba(254, 44, 85, ${(0.16 + intensity * 0.82).toFixed(2)})`
                            const label = `${dayLabel} · ${formatHourRange(hour)} · ${count.toLocaleString(intlLocale)} ${count === 1 ? "watch" : "watches"}`
                            return (
                              <button
                                key={`${dayIndex}-${hour}`}
                                type="button"
                                aria-label={label}
                                onMouseEnter={() => setHoveredClockSlot(label)}
                                onFocus={() => setHoveredClockSlot(label)}
                                onMouseLeave={() => setHoveredClockSlot(null)}
                                className="h-6 w-full rounded-[4px] border border-white/[0.04] transition-colors hover:border-white/55 focus-visible:border-white/80"
                                style={{ backgroundColor: bg }}
                              />
                            )
                          })}
                        </div>
                      )
                    })}
                  </div>
                </div>
              </div>

              {clockAnalytics.peakCell.count > 0 && (
                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.06] pt-3 font-mono text-xs text-zinc-500">
                  <span>
                    Peak window: {WEEKDAYS[clockAnalytics.peakCell.day]}, {formatHourRange(clockAnalytics.peakCell.hour)} (
                    {clockAnalytics.peakCell.count.toLocaleString(intlLocale)} watches)
                  </span>
                  <span>24-hour local rhythm</span>
                </div>
              )}
            </div>

            {/* Right: Daypart Proportional Split + Weekday vs. Weekend */}
            <div className="space-y-6 rounded-2xl border border-white/[0.08] bg-white/[0.02] p-5 sm:p-6">
              <div>
                <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-zinc-500">
                  Daypart split
                </p>
                <div className="mt-3 flex h-2.5 w-full gap-[2px] overflow-hidden rounded-full bg-white/[0.06]">
                  {clockAnalytics.dayparts.map((part, index) => (
                    <div
                      key={part.label}
                      className={`h-full first:rounded-l-full last:rounded-r-full ${daypartBarTone(part.isPeak, index)}`}
                      style={{ width: `${Math.max(part.count > 0 ? 2 : 0, part.pct)}%` }}
                    />
                  ))}
                </div>
                <div className="mt-4 space-y-2.5 text-sm">
                  {clockAnalytics.dayparts.map((part, index) => (
                    <div key={part.label} className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <span className={`h-2 w-2 rounded-full ${daypartBarTone(part.isPeak, index)}`} />
                        <span className={part.isPeak ? "font-medium text-white" : "text-zinc-300"}>
                          {part.label}
                        </span>
                        <span className="font-mono text-[11px] text-zinc-500">{part.range}</span>
                      </div>
                      <span
                        className={cn(
                          "font-mono text-xs tabular-nums",
                          part.isPeak ? "font-semibold text-[#FE2C55]" : "text-zinc-400",
                        )}
                      >
                        {part.pct}%
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="border-t border-white/[0.08] pt-5">
                <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-zinc-500">
                  Weekday vs. Weekend
                </p>
                <div className="mt-2 flex items-baseline gap-2">
                  <span className="font-mono text-2xl font-semibold tabular-nums text-white">
                    {clockAnalytics.weekendRatio > 0 ? `${clockAnalytics.weekendRatio.toFixed(2)}×` : "—"}
                  </span>
                  <span className="text-xs text-zinc-400">
                    {clockAnalytics.weekendRatio >= 1.05
                      ? "busier on weekends"
                      : clockAnalytics.weekendRatio > 0 && clockAnalytics.weekendRatio <= 0.95
                        ? "busier on weekdays"
                        : "steady all week"}
                  </span>
                </div>
                <p className="mt-1.5 text-xs leading-5 text-zinc-500">
                  {getTikTokWeekdayName(data.favoriteWeekdayIndex)} is your heaviest day ({clockAnalytics.favDayPct}%).
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* CHAPTER 03: ACTIVITY CHRONICLE & STREAK (Adaptive split for <=6mo exports, full stacked chronicle for multi-export archives) */}
        <TikTokActivityChronicle
          dailyPoints={data.dailyPoints}
          totalWatches={data.totalWatches}
          activeDays={data.activeDays}
          spanDays={data.spanDays}
          avgPerActiveDay={data.avgPerActiveDay}
          longestStreakDays={data.longestStreakDays}
          longestStreakStart={data.longestStreakStart}
          longestStreakEnd={data.longestStreakEnd}
          busiestDay={data.busiestDay}
          intlLocale={intlLocale}
        />

        {/* CHAPTER 04 + AI ROAST (Roast tab) */}
        </MobileTabSection>
        <MobileTabSection tab="roast" activeTab={mobileTab}>
        <section aria-labelledby="tiktok-ch4-title" className="border-b border-white/[0.08] py-12 sm:py-14">
          <div className="mb-8">
            <span className="font-mono text-xs text-zinc-500">04 / VIDEO AGE, ENGAGEMENT &amp; SEARCH DNA</span>
            <h2
              id="tiktok-ch4-title"
              className="mt-2 text-2xl font-semibold tracking-[-0.03em] text-white sm:text-3xl"
            >
              Signals hidden inside your JSON export
            </h2>
          </div>

          <div className="grid gap-4 lg:grid-cols-12">
            {/* Tile 1 (7 cols): 64-Bit Snowflake Video Age Bookends */}
            <article className="flex flex-col justify-between rounded-2xl border border-white/[0.08] bg-[#161823]/75 p-6 lg:col-span-7">
              <div>
                <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-zinc-500">
                  64-bit Snowflake video age · BigInt local decode
                </p>

                <div className="mt-5 grid gap-4 sm:grid-cols-2">
                  <div className="rounded-xl border border-white/[0.07] bg-zinc-950/70 p-4">
                    <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-zinc-500">
                      Oldest archive clip watched
                    </span>
                    <p className="mt-2 font-mono text-xl font-semibold tabular-nums text-white">
                      {data.oldestWatchedVideo ? data.oldestWatchedVideo.pubDate : "—"}
                    </p>
                    <p className="mt-1 text-xs text-zinc-400">
                      {data.oldestWatchedVideo
                        ? `${data.oldestWatchedVideo.ageDays.toLocaleString(intlLocale)} days old when watched`
                        : "Decoded from 19-digit video IDs"}
                    </p>
                  </div>

                  <div className="rounded-xl border border-white/[0.07] bg-zinc-950/70 p-4">
                    <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-zinc-500">
                      Freshest external catch
                    </span>
                    <p className="mt-2 font-mono text-xl font-semibold tabular-nums text-[#25F4EE]">
                      {data.freshestExternalVideo ? `${data.freshestExternalVideo.ageMins} min` : "—"}
                    </p>
                    <p className="mt-1 text-xs text-zinc-400">
                      {data.selfWatchCount > 0
                        ? `after upload (${data.selfWatchCount} self-post views excluded)`
                        : "after creator uploaded"}
                    </p>
                  </div>
                </div>

                <div className="mt-5 space-y-2.5">
                  {data.snowflakeBuckets.map((b) => {
                    const isPeak = b.count === maxSfCount && b.count > 0
                    return (
                      <div key={b.id} className="grid grid-cols-[150px_1fr_76px] items-center gap-3 text-xs">
                        <span className="truncate text-zinc-300">{b.label}</span>
                        <div className="h-1.5 overflow-hidden rounded-full bg-white/[0.06]">
                          <div
                            className={`h-full rounded-full ${isPeak ? "bg-[#FE2C55]" : "bg-white/25"}`}
                            style={{ width: `${Math.max(2, Math.round(b.pct))}%` }}
                          />
                        </div>
                        <span className="text-right font-mono tabular-nums text-zinc-400">
                          {Math.round(b.pct)}%
                        </span>
                      </div>
                    )
                  })}
                </div>
              </div>
            </article>

            {/* Tile 2 (5 cols): Adaptive Engagement (Comment Emoji DNA OR Ghost Mode) */}
            <article className="flex flex-col justify-between rounded-2xl border border-white/[0.08] bg-[#161823]/75 p-6 lg:col-span-5">
              {data.engagementMode === "social" ? (
                <>
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-[11px] uppercase tracking-[0.16em] text-zinc-500">
                        ADAPTIVE · SOCIAL MODE
                      </span>
                      <button
                        type="button"
                        aria-pressed={blurComments}
                        onClick={() => setBlurComments((prev) => !prev)}
                        className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/[0.03] px-2 py-1 text-[11px] text-zinc-400 hover:text-white"
                      >
                        {blurComments ? <Eye className="h-3 w-3" /> : <EyeOff className="h-3 w-3" />}
                        <span>{blurComments ? "Reveal" : "Blur"}</span>
                      </button>
                    </div>
                    <h3 className="mt-3 text-xl font-semibold tracking-[-0.02em] text-white">
                      {data.totalComments.toLocaleString(intlLocale)} comments · {data.topEmojis[0]?.emoji ?? "💬"} led
                    </h3>
                    <p className="mt-1 text-xs text-zinc-400">
                      {data.likesInWindow.toLocaleString(intlLocale)} likes ({data.likeRatePct}% rate)
                      {data.medianTimeToLikeSec !== null ? ` · ${data.medianTimeToLikeSec}s median time-to-like` : ""}
                    </p>

                    {data.topEmojis.length > 0 && (
                      <div className="mt-4 flex flex-wrap gap-1.5">
                        {data.topEmojis.slice(0, 8).map((item) => (
                          <span
                            key={item.emoji}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-white/[0.08] bg-zinc-950/80 px-2.5 py-1 text-sm"
                          >
                            <span>{item.emoji}</span>
                            <span className="font-mono text-[11px] tabular-nums text-zinc-400">×{item.count}</span>
                          </span>
                        ))}
                      </div>
                    )}

                    {data.sampleComments.length > 0 && (
                      <div className="mt-4 space-y-1.5">
                        {data.sampleComments.slice(0, 3).map((snippet, idx) => (
                          <p
                            key={idx}
                            className={cn(
                              "truncate rounded-lg border border-white/[0.06] bg-zinc-950/60 px-3 py-2 text-xs text-zinc-300",
                              blurComments && "select-none blur-[5px]",
                            )}
                          >
                            “{snippet}”
                          </p>
                        ))}
                      </div>
                    )}
                  </div>
                  <p className="mt-4 border-t border-white/[0.07] pt-3 font-mono text-[11px] text-zinc-500">
                    Shares: {data.totalShares.toLocaleString(intlLocale)} · Following: {data.followingCount}
                  </p>
                </>
              ) : (
                <>
                  <div>
                    <span className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#25F4EE]/90">
                      ADAPTIVE · GHOST MODE
                    </span>
                    <h3 className="mt-3 text-xl font-semibold tracking-[-0.02em] text-white">
                      {copy.adaptiveSilentTitle}
                    </h3>
                    <p className="mt-1.5 text-xs leading-6 text-zinc-400">
                      Zero comments and {data.totalShares} shares in this export — the dashboard switches cleanly from
                      social charts to your stealth &amp; creator footprint.
                    </p>

                    <dl className="mt-5 grid grid-cols-2 gap-y-4 border-t border-white/[0.08] pt-4">
                      <div>
                        <dt className="font-mono text-[10px] uppercase tracking-[0.14em] text-zinc-500">In-window likes</dt>
                        <dd className="mt-1 font-mono text-2xl font-semibold tabular-nums text-white">{data.likesInWindow}</dd>
                      </div>
                      <div>
                        <dt className="font-mono text-[10px] uppercase tracking-[0.14em] text-zinc-500">Throwback likes</dt>
                        <dd className="mt-1 font-mono text-2xl font-semibold tabular-nums text-[#FE2C55]">{data.throwbackRewatchCount}</dd>
                      </div>
                      <div>
                        <dt className="font-mono text-[10px] uppercase tracking-[0.14em] text-zinc-500">Your posts</dt>
                        <dd className="mt-1 font-mono text-2xl font-semibold tabular-nums text-white">{data.postCount}</dd>
                      </div>
                      <div>
                        <dt className="font-mono text-[10px] uppercase tracking-[0.14em] text-zinc-500">Following / Live</dt>
                        <dd className="mt-1 font-mono text-2xl font-semibold tabular-nums text-white">
                          {data.followingCount} / {data.liveWatchCount}
                        </dd>
                      </div>
                    </dl>

                    {data.hashtags.length > 0 && (
                      <div className="mt-4 flex flex-wrap gap-1.5">
                        {data.hashtags.slice(0, 8).map((tag) => (
                          <span
                            key={tag}
                            className="rounded-md border border-white/[0.08] bg-zinc-950/70 px-2 py-0.5 font-mono text-[11px] text-zinc-300"
                          >
                            {tag}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                  <p className="mt-4 border-t border-white/[0.07] pt-3 text-[11px] text-zinc-500">
                    Pre-window likes ({data.totalLikesInDataset} total) are guarded so Time-to-Like never goes negative.
                  </p>
                </>
              )}
            </article>

            {/* Tile 3 (6 cols): Search Rabbit Holes */}
            <article className="flex flex-col justify-between rounded-2xl border border-white/[0.08] bg-white/[0.02] p-6 lg:col-span-6">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[11px] uppercase tracking-[0.16em] text-zinc-500">
                    Search rabbit holes · {data.totalSearches.toLocaleString(intlLocale)} queries
                  </span>
                  {data.topSearches.length > 0 && (
                    <button
                      type="button"
                      aria-pressed={blurSearches}
                      onClick={() => setBlurSearches((prev) => !prev)}
                      className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/[0.03] px-2 py-1 text-[11px] text-zinc-400 hover:text-white"
                    >
                      {blurSearches ? <Eye className="h-3 w-3" /> : <EyeOff className="h-3 w-3" />}
                      <span>{blurSearches ? copy.searchBlurOff : copy.searchBlurOn}</span>
                    </button>
                  )}
                </div>

                {data.searchThemes.length > 0 ? (
                  <div className="mt-4 space-y-2.5">
                    {data.searchThemes.slice(0, 4).map((theme, idx) => (
                      <div key={theme.id} className="grid grid-cols-[1fr_90px_48px] items-center gap-3 text-xs">
                        <span className={idx === 0 ? "font-medium text-white" : "text-zinc-300"}>{theme.label}</span>
                        <div className="h-1.5 overflow-hidden rounded-full bg-white/[0.06]">
                          <div
                            className={`h-full rounded-full ${idx === 0 ? "bg-[#FE2C55]" : "bg-white/25"}`}
                            style={{ width: `${Math.max(4, Math.round(theme.pct))}%` }}
                          />
                        </div>
                        <span className="text-right font-mono tabular-nums text-zinc-400">
                          {Math.round(theme.pct)}%
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="mt-4 text-xs text-zinc-500">No searches recorded in this window.</p>
                )}

                {data.topSearches.length > 0 && (
                  <div className="mt-4 flex flex-wrap gap-1.5">
                    {data.topSearches.slice(0, 12).map((s) => (
                      <span
                        key={s.term}
                        className={cn(
                          "rounded-md border border-white/[0.08] bg-zinc-950/75 px-2.5 py-1 text-xs text-zinc-300 transition-all",
                          blurSearches && "select-none blur-[5px]",
                        )}
                      >
                        {s.term}
                        {s.count > 1 ? ` ×${s.count}` : ""}
                      </span>
                    ))}
                  </div>
                )}
              </div>
              <p className="mt-4 border-t border-white/[0.06] pt-3 text-[11px] text-zinc-500">
                Raw search queries stay strictly in your browser and are never sent to AI Roast.
              </p>
            </article>

            {/* Tile 4 (6 cols): Most Rewatched Loops Ledger */}
            <article className="flex flex-col justify-between rounded-2xl border border-white/[0.08] bg-white/[0.02] p-6 lg:col-span-6">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[11px] uppercase tracking-[0.16em] text-zinc-500">
                    Rewatch loops · {data.rewatchUniqueCount} videos watched 2×+
                  </span>
                  {data.selfWatchCount > 0 && (
                    <span className="font-mono text-[11px] text-zinc-500">
                      {data.selfWatchCount} self-post views tagged
                    </span>
                  )}
                </div>

                {data.topRewatches.length > 0 ? (
                  <div className="mt-4 divide-y divide-white/[0.07]">
                    {data.topRewatches.slice(0, 6).map((rw, idx) => (
                      <div key={rw.videoId} className="flex items-center justify-between gap-3 py-2.5">
                        <div className="flex min-w-0 items-baseline gap-3">
                          <span className="font-mono text-xs text-zinc-600">0{idx + 1}</span>
                          <div className="min-w-0">
                            <p className="truncate font-mono text-xs text-zinc-200">
                              {rw.videoId}
                              {rw.isSelfPost ? <span className="ml-2 text-[#25F4EE]">(your post)</span> : null}
                            </p>
                            <p className="text-[11px] text-zinc-500">
                              {rw.pubDate ? `pub ${rw.pubDate} · ` : ""}span {formatSpanDuration(rw.spanHours)}
                            </p>
                          </div>
                        </div>
                        <div className="flex shrink-0 items-center gap-3">
                          <span className="font-mono text-xs font-semibold tabular-nums text-white">{rw.count}×</span>
                          <button
                            type="button"
                            onClick={() => window.open(rw.shareUrl, "_blank", "noopener,noreferrer")}
                            aria-label={`Open TikTok video ${rw.videoId} in new tab`}
                            className="inline-flex items-center gap-0.5 text-xs text-zinc-400 transition-colors hover:text-[#FF6B8A]"
                          >
                            <span>Open</span>
                            <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="mt-4 text-xs text-zinc-500">No repeated video IDs found in this period.</p>
                )}
              </div>
            </article>
          </div>
        </section>

        {/* CHAPTER 05: AI ROAST, SHARE CARD STUDIO & CSV EXPORT */}
        <section id="tiktok-roast" className="border-b border-white/[0.08] py-12 sm:py-14">
          <div className="mb-8">
            <span className="font-mono text-xs text-zinc-500">05 / AI ROAST &amp; DNA STUDIO</span>
            <h2 className="mt-2 text-2xl font-semibold tracking-[-0.03em] text-white sm:text-3xl">
              Roast your feed &amp; export a share card
            </h2>
          </div>

          <AiRoastCard
            summary={roastSummary}
            datasetKey={`tiktok:${periodLabel}:${data.totalWatches}:${data.medianSwipeSec}`}
            locale={locale}
            isPlus={isPlus}
            isSample={session.isSample}
            autoTriggerSignal={!session.isSample || mobileTab === "roast" || mobileRoastPrefetch}
            receiptModel={shareCardModel}
            onOpenPlusModal={(view, req) => openPlusModal(view ?? "upgrade", "ai_roast", req)}
            onVerdictReady={(v) => setRoastVerdict(v)}
            onPreviewChange={setRoastPreviewState}
            onApplyToReceipt={(v) => {
              setRoastVerdict(v)
              setRequestedCardTemplate("receipt")
              jumpToSection("tiktok-dna-studio")
            }}
            onDownloadCsv={() => jumpToSection("tiktok-csv-export")}
          />
        </section>
        </MobileTabSection>

        {/* SHARE CARD STUDIO & CSV EXPORT (Studio tab) */}
        <MobileTabSection tab="studio" activeTab={mobileTab}>
        <section className="border-b border-white/[0.08] py-10 sm:py-14">
          <div id="tiktok-dna-studio" className="space-y-3">
            <div className="flex justify-end">
              <button
                type="button"
                aria-pressed={hideCardTotals}
                onClick={() => setHideCardTotals((prev) => !prev)}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors",
                  hideCardTotals
                    ? "border-[#FE2C55]/45 bg-[#FE2C55]/[0.14] text-[#FFD0DA]"
                    : "border-white/10 bg-white/[0.03] text-zinc-400 hover:text-white",
                )}
              >
                {hideCardTotals ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                <span>{hideCardTotals ? copy.hideTotalsOn : copy.hideTotalsOff}</span>
              </button>
            </div>

            <ShareCardStudio
              model={shareCardModel}
              heading={copy.shareStudioTitle}
              description={copy.shareStudioSub}
              defaultFilename={TIKTOK_SHARE_CARD_FILENAME}
              locale={locale}
              isPlus={isPlus}
              isSample={session.isSample}
              roastVerdict={roastVerdict}
              requestedTemplate={requestedCardTemplate}
              onRequestPlusUpgrade={(req) => openPlusModal("upgrade", "receipt_card", req)}
            />
          </div>

          <div className="mt-8">
            <SocialShareBar
              platform="tiktok"
              baseUrl={publicShareUrl}
              locale={locale}
              archetypeTitle={data.archetype.title}
              isSample={session.isSample}
            />
          </div>
        </section>

        {/* CSV Export */}
        <section id="tiktok-csv-export" className="pt-12">
          <DataExportCard
            platform="tiktok"
            locale={locale}
            periodLabel={periodLabel}
            isPlus={isPlus}
            isSample={session.isSample}
            summaryPreview={summaryPreview}
            historyPreview={historyPreview}
            onDownloadSummary={() => downloadTikTokCsv(data, periodLabel)}
            onDownloadHistory={() => downloadTikTokHistoryCsv(session.dataset.watchHistory, periodLabel)}
            onRequestPlusUpgrade={(req) => openPlusModal("upgrade", "csv_export", req)}
          />
        </section>
        </MobileTabSection>

        <MobileDashboardTabBar
          platform="tiktok"
          activeTab={mobileTab}
          onTabChange={setMobileTab}
          locale={locale}
          isSample={session.isSample}
          chartsLabel="Pace"
        />

        <TikTokStoryDialog
          open={storyOpen}
          onClose={() => setStoryOpen(false)}
          onJumpToDnaCard={() => jumpToSection("tiktok-dna-studio")}
          onJumpToRoast={() => jumpToSection("tiktok-roast")}
          onRequestPlusUpgrade={(req) => openPlusModal("upgrade", "receipt_card", req)}
          data={data}
          periodLabel={periodLabel}
          locale={locale}
          hideTotals={hideCardTotals}
          roastVerdict={roastVerdict}
          isPlus={isPlus}
          isSample={session.isSample}
        />

        <RecapPlusModal
          open={plusModal.open}
          onClose={() => setPlusModal((prev) => ({ ...prev, open: false }))}
          platform="tiktok"
          returnPath={localizeTikTokPath(locale)}
          locale={locale}
          isPlus={isPlus}
          isSample={session.isSample}
          initialView={plusModal.view}
          sourceFeature={plusModal.source}
          previewCardUrl={plusModal.previewCardUrl}
          previewItems={plusModal.previewItems}
          contextHighlight={plusModal.contextHighlight}
          onContinueFreeDownload={plusModal.freeDownloadFallback}
          onUploadOwnHistory={session.isSample ? onReset : null}
          onBeforeCheckout={async () => {
            if (!session.isSample) {
              await savePendingDataset("tiktok", session)
            }
          }}
          onJumpSection={(sec) => {
            if (sec === "ai_roast") jumpToSection("tiktok-roast")
            else if (sec === "dna") jumpToSection("tiktok-dna-studio")
            else if (sec === "csv") jumpToSection("tiktok-csv-export")
            else if (sec === "video") setStoryOpen(true)
          }}
        />
      </div>
    </div>
  )
}

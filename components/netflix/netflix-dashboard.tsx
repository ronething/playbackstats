"use client"

import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react"
import {
  ArrowUpRight,
  Bookmark,
  Calendar,
  Eye,
  EyeOff,
  Film,
  Flame,
  Lock,
  Play,
  ReceiptText,
  Repeat2,
  RotateCcw,
  Scissors,
  Search,
  ShieldCheck,
  Sparkles,
  Tv,
  Unlock,
  UploadCloud,
  Users,
} from "lucide-react"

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
import NetflixPosterTile from "@/components/netflix/netflix-poster-tile"
import NetflixStoryDialog from "@/components/netflix/netflix-story-dialog"
import RecapPlusModal, { type RecapPlusModalView } from "@/components/recap-plus-modal"
import ShareCardStudio from "@/components/share-card-studio"
import { Button } from "@/components/ui/button"
import { trackEvent } from "@/lib/analytics"
import {
  downloadNetflixCsv,
  downloadNetflixHistoryCsv,
  getNetflixHistoryPreview,
  getNetflixSummaryPreview,
} from "@/lib/csv-export"
import type { Locale } from "@/lib/i18n"
import { PLAYBACK_STATS_SITE_URL } from "@/lib/json-ld"
import {
  analyzeNetflixDataset,
  formatNetflixCurrency,
  formatNetflixHourLabel,
  formatNetflixRangeLabel,
  getNetflixAvailableYears,
  getNetflixWeekdayName,
  type NetflixAnalysisRange,
  type NetflixDataset,
} from "@/lib/netflix-analysis"
import type { InMemoryNetflixSession } from "@/lib/netflix-dataset-store"
import { analyzeNetflixGenres } from "@/lib/netflix-genres"
import { localizeNetflixPath } from "@/lib/netflix-i18n"
import {
  NETFLIX_SHARE_CARD_FILENAME,
  buildNetflixShareCardModel,
} from "@/lib/netflix-share-card"
import { processNetflixFilesLocally } from "@/lib/netflix-worker-client"
import {
  getPlusStatusSnapshot,
  savePendingDataset,
  subscribePlusStatus,
} from "@/lib/recap-plus-client"
import type { PlusFeatureSource, PlusUpgradeRequest } from "@/lib/recap-plus-i18n"
import type { RoastSummaryInput } from "@/lib/roast-schema"
import type { ShareCardTemplate } from "@/lib/share-card-canvas"
import { cn } from "@/lib/utils"

interface NetflixDashboardProps {
  session: InMemoryNetflixSession
  initialRange?: NetflixAnalysisRange
  locale?: Locale
  onReset: () => void
  onSwitchSampleMode?: (mode: "deep_gdpr" | "quick_csv") => void
  onUpgradeDataset?: (dataset: NetflixDataset) => void
}

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"] as const
const PLAN_PRESETS = [
  { label: "Ads $7.99", amount: 7.99 },
  { label: "Standard $17.99", amount: 17.99 },
  { label: "Premium $24.99", amount: 24.99 },
] as const

function syncPeriodParam(range: NetflixAnalysisRange): void {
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

function heatCellClass(intensity: number): string {
  if (intensity <= 0) return "bg-white/[0.035]"
  if (intensity < 0.2) return "bg-[#E50914]/20"
  if (intensity < 0.45) return "bg-[#E50914]/45"
  if (intensity < 0.72) return "bg-[#E50914]/75"
  return "bg-[#FF3B45] shadow-[0_0_8px_rgba(229,9,20,0.55)]"
}

export default function NetflixDashboard({
  session,
  initialRange = "all",
  locale = "en",
  onReset,
  onSwitchSampleMode,
  onUpgradeDataset,
}: NetflixDashboardProps) {
  const upgradeInputRef = useRef<HTMLInputElement | null>(null)
  const [range, setRange] = useState<NetflixAnalysisRange>(initialRange)
  const [prevInitialRange, setPrevInitialRange] = useState<NetflixAnalysisRange>(initialRange)
  if (initialRange !== prevInitialRange) {
    setPrevInitialRange(initialRange)
    setRange(initialRange)
  }

  // Default to the primary (most active) profile when a multi-profile GDPR archive is loaded
  const defaultProfile = useMemo(() => {
    if (session.dataset.profiles.length <= 1) return null
    return session.dataset.profiles[0] ?? null
  }, [session.dataset.profiles])

  const [selectedProfile, setSelectedProfile] = useState<string | null>(defaultProfile)
  const [prevDataset, setPrevDataset] = useState(session.dataset)
  if (session.dataset !== prevDataset) {
    setPrevDataset(session.dataset)
    setSelectedProfile(session.dataset.profiles.length > 1 ? session.dataset.profiles[0] ?? null : null)
  }

  const [includeSupplemental, setIncludeSupplemental] = useState(false)
  const [estimatedPlan, setEstimatedPlan] = useState<number | null>(17.99)
  const [showCostOnCard, setShowCostOnCard] = useState(true)
  const [showFilter, setShowFilter] = useState<"all" | "series" | "movies">("all")
  const [showQuery, setShowQuery] = useState("")
  const [hoveredSlot, setHoveredSlot] = useState<{ day: number; hour: number; hours: number } | null>(null)
  const [mobileClockMode, setMobileClockMode] = useState<"dial" | "matrix">("dial")
  const [mobileTab, setMobileTab] = useState<MobileDashboardTab>("overview")
  const [mobileRoastPrefetch, setMobileRoastPrefetch] = useState(false)
  const [roastPreviewState, setRoastPreviewState] = useState<MobileRoastPreviewState>({
    preview: null,
    loading: false,
  })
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

  const availableYears = useMemo(
    () => getNetflixAvailableYears(session.dataset, selectedProfile),
    [session.dataset, selectedProfile],
  )

  const analysis = useMemo(
    () =>
      analyzeNetflixDataset(session.dataset, range, {
        profile: selectedProfile,
        includeSupplemental,
        estimatedMonthlyPlan: session.dataset.source.hasBillingRoi ? null : estimatedPlan,
      }),
    [session.dataset, range, selectedProfile, includeSupplemental, estimatedPlan],
  )

  const periodLabel = formatNetflixRangeLabel(range)
  const isDeep = analysis.hasExactDuration

  const handleRangeChange = (next: NetflixAnalysisRange) => {
    setRange(next)
    syncPeriodParam(next)
    trackEvent("netflix_period_change", { period: next, mode: analysis.mode, locale })
  }

  const openPlusModal = (
    view: RecapPlusModalView = "upgrade",
    source: PlusFeatureSource = "general",
    request?: PlusUpgradeRequest,
  ) => {
    if (!session.isSample && view === "upgrade") {
      void savePendingDataset("netflix", {
        dataset: session.dataset,
        range,
        isSample: false,
      })
    }
    setPlusModal({
      open: true,
      view,
      source,
      previewCardUrl: request?.previewCardUrl ?? null,
      previewItems: request?.previewItems,
      contextHighlight: request?.contextHighlight ?? null,
      freeDownloadFallback: request?.freeDownloadFallback ?? null,
    })
  }

  const genreSummary = useMemo(() => analyzeNetflixGenres(analysis), [analysis])

  const shareCardModel = useMemo(
    () => buildNetflixShareCardModel({ analysis, showCostPerHour: showCostOnCard, genres: genreSummary }),
    [analysis, showCostOnCard, genreSummary],
  )

  const roastSummary = useMemo<RoastSummaryInput>(() => {
    return {
      platform: "netflix",
      locale,
      periodLabel,
      totalEvents: analysis.totalPlays,
      totalHours: isDeep ? analysis.totalHours : undefined,
      uniqueCreators: analysis.uniqueShows,
      dailyAverage: isDeep ? analysis.dailyAverageHours : analysis.dailyAveragePlays,
      nightOwlScore: analysis.hasTimeOfDay ? analysis.nightOwlPct : undefined,
      peakHourLabel: analysis.hasTimeOfDay
        ? formatNetflixHourLabel(analysis.peakHour)
        : getNetflixWeekdayName(analysis.peakWeekdayIndex),
      favoriteDay: getNetflixWeekdayName(analysis.peakWeekdayIndex),
      longestStreak: analysis.longestStreak.days,
      busiestDay: analysis.busiestDay
        ? {
            date: analysis.busiestDay.date,
            metric: isDeep
              ? `${analysis.busiestDay.hours.toFixed(1)} hrs (${analysis.busiestDay.plays} plays)`
              : `${analysis.busiestDay.plays} plays`,
            highlight: analysis.busiestDay.topShow,
          }
        : undefined,
      topCreators: analysis.topShows.slice(0, 10).map((s) => ({
        name: s.title.slice(0, 78),
        metric: isDeep ? `${s.hours.toFixed(1)} hr` : `${s.plays} plays`,
      })),
      topRepeats: analysis.topRepeats.slice(0, 6).map((r) => ({
        title: r.title.slice(0, 108),
        creator: r.showTitle.slice(0, 78),
        plays: r.plays,
      })),
      topGenres:
        genreSummary.genres.length > 0
          ? genreSummary.genres.slice(0, 5).map((g) => `${g.label} (${g.sharePct}%)`)
          : undefined,
    }
  }, [analysis, genreSummary, isDeep, locale, periodLabel])

  const filteredShows = useMemo(() => {
    const base =
      showFilter === "series"
        ? analysis.topSeries
        : showFilter === "movies"
          ? analysis.topMovies
          : analysis.topShows
    const q = showQuery.trim().toLowerCase()
    if (!q) return base
    return base.filter((item) => item.title.toLowerCase().includes(q))
  }, [analysis.topMovies, analysis.topSeries, analysis.topShows, showFilter, showQuery])

  const visibleShows = isPlus ? filteredShows.slice(0, 100) : filteredShows.slice(0, 10)
  const lockedShowsCount = isPlus ? 0 : Math.max(0, filteredShows.length - 10)
  const maxShowMetric = useMemo(() => {
    const first = filteredShows[0]
    if (!first) return 1
    return Math.max(0.1, isDeep ? first.hours : first.plays)
  }, [filteredShows, isDeep])

  const rangedEventsForCsv = useMemo(() => {
    return session.dataset.events.filter((ev) => {
      if (!includeSupplemental && ev.isSupplemental) return false
      if (selectedProfile && ev.profileName !== selectedProfile) return false
      if (range === "all") return true
      if (range === "last12Months") return ev.localDate >= analysis.earliestDate
      return ev.localYear === Number(range.replace("year:", ""))
    })
  }, [session.dataset.events, includeSupplemental, selectedProfile, range, analysis.earliestDate])

  const csvSummaryPreview = useMemo(() => getNetflixSummaryPreview(analysis, 5), [analysis])
  const csvHistoryPreview = useMemo(
    () => getNetflixHistoryPreview(rangedEventsForCsv, 5),
    [rangedEventsForCsv],
  )

  const maxHeatmapVal = useMemo(() => {
    let best = 0
    for (const row of analysis.weekdayHours) {
      for (const cell of row) {
        if (cell > best) best = cell
      }
    }
    return best || 1
  }, [analysis.weekdayHours])

  const polarSlots = useMemo(
    () =>
      analysis.hourlyValues.map((value, hour) => ({
        hour,
        value,
        formattedValue: `${value.toFixed(1)} hr`,
      })),
    [analysis.hourlyValues],
  )

  const maxMonthlyMetric = useMemo(
    () => Math.max(0.1, ...analysis.monthly.map((m) => (isDeep ? m.hours : m.plays))),
    [analysis.monthly, isDeep],
  )

  const maxWeekdayVal = useMemo(() => Math.max(0.1, ...analysis.weekdayValues), [analysis.weekdayValues])

  const jumpToStudio = () => {
    setMobileTab("studio")
    setTimeout(() => {
      document.getElementById("netflix-dna-studio")?.scrollIntoView({ behavior: "smooth" })
    }, 60)
  }

  const handleQuickUpgradeFile = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files
    if (!files || files.length === 0 || !onUpgradeDataset) return
    const entries = Array.from(files).map((file) => ({ file, path: file.name }))
    event.target.value = ""
    try {
      const upgraded = await processNetflixFilesLocally({ entries })
      onUpgradeDataset(upgraded)
    } catch {
      onReset()
    }
  }

  const publicShareBaseUrl = `${PLAYBACK_STATS_SITE_URL}${localizeNetflixPath(locale)}`
  const activeFilterCount =
    (range !== "all" ? 1 : 0) + (selectedProfile ? 1 : 0) + (includeSupplemental ? 1 : 0)

  const filterBarNode = (
    <div className="flex flex-col gap-3 py-3 lg:flex-row lg:flex-wrap lg:items-center lg:justify-between">
      {/* Period pills */}
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="mr-1 inline-flex items-center gap-1 font-mono text-[11px] uppercase tracking-[0.14em] text-zinc-500">
          <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
          Period
        </span>
        {(["all", "last12Months"] as const).map((preset) => (
          <button
            key={preset}
            type="button"
            onClick={() => handleRangeChange(preset)}
            className={cn(
              "rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors",
              range === preset
                ? "border-[#E50914]/50 bg-[#E50914]/20 text-white"
                : "border-white/10 bg-white/[0.03] text-zinc-400 hover:bg-white/[0.08] hover:text-white",
            )}
          >
            {preset === "all" ? "All time" : "Last 12m"}
          </button>
        ))}
        {availableYears.slice(0, 6).map((year) => {
          const val: NetflixAnalysisRange = `year:${year}`
          return (
            <button
              key={year}
              type="button"
              onClick={() => handleRangeChange(val)}
              className={cn(
                "rounded-lg border px-2.5 py-1 font-mono text-xs font-medium transition-colors",
                range === val
                  ? "border-[#E50914]/50 bg-[#E50914]/20 text-white"
                  : "border-white/10 bg-white/[0.03] text-zinc-400 hover:bg-white/[0.08] hover:text-white",
              )}
            >
              {year}
            </button>
          )
        })}
      </div>

      {/* Multi-profile switcher & trailer toggle (Deep Mode) */}
      <div className="flex flex-wrap items-center gap-2">
        {analysis.profiles.length > 1 && (
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="inline-flex items-center gap-1 font-mono text-[11px] uppercase tracking-[0.14em] text-zinc-500">
              <Users className="h-3.5 w-3.5" aria-hidden="true" />
              Profile
            </span>
            <button
              type="button"
              onClick={() => setSelectedProfile(null)}
              className={cn(
                "rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors",
                selectedProfile === null
                  ? "border-[#E50914]/50 bg-[#E50914]/20 text-white"
                  : "border-white/10 bg-white/[0.03] text-zinc-400 hover:text-white",
              )}
            >
              All ({analysis.profiles.length})
            </button>
            {analysis.profiles.map((prof) => (
              <button
                key={prof.name}
                type="button"
                onClick={() => setSelectedProfile(prof.name)}
                className={cn(
                  "rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors",
                  selectedProfile === prof.name
                    ? "border-[#E50914]/50 bg-[#E50914]/20 text-white"
                    : "border-white/10 bg-white/[0.03] text-zinc-400 hover:text-white",
                )}
              >
                {prof.name}
              </button>
            ))}
          </div>
        )}

        {isDeep && analysis.trailerTax.count > 0 && (
          <button
            type="button"
            onClick={() => setIncludeSupplemental((prev) => !prev)}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors",
              !includeSupplemental
                ? "border-amber-400/35 bg-amber-500/12 text-amber-200"
                : "border-white/12 bg-white/[0.04] text-zinc-300",
            )}
          >
            <Scissors className="h-3.5 w-3.5" aria-hidden="true" />
            <span>
              {includeSupplemental
                ? `Including ${analysis.trailerTax.count} trailers`
                : `${analysis.trailerTax.count} trailers stripped`}
            </span>
          </button>
        )}
      </div>
    </div>
  )

  return (
    <div translate="no" className="notranslate mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 sm:py-10 lg:px-8">
      <input
        ref={upgradeInputRef}
        type="file"
        accept=".zip,.csv,text/csv,application/zip"
        className="sr-only"
        onChange={(e) => void handleQuickUpgradeFile(e)}
        aria-label="Upgrade with GDPR ViewingActivity ZIP"
      />

      {/* Sample or Dual-Track Top Notice */}
      {session.isSample && (
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E50914]/30 bg-[#E50914]/[0.09] px-4 py-3 text-xs text-[#FECACA]">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 shrink-0 text-[#FCA5A5]" aria-hidden="true" />
            <span>
              Viewing interactive sample in{" "}
              <strong className="text-white">
                {isDeep ? "Track B · Full GDPR Deep Mode" : "Track A · 1-Click Quick CSV Mode"}
              </strong>
              .
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {onSwitchSampleMode && (
              <button
                type="button"
                onClick={() => onSwitchSampleMode(isDeep ? "quick_csv" : "deep_gdpr")}
                className="rounded-lg border border-white/20 bg-black/30 px-2.5 py-1 font-semibold text-white transition-colors hover:bg-black/50"
              >
                {isDeep ? "Compare Quick CSV Mode" : "Switch to Full GDPR Sample"}
              </button>
            )}
            <button
              type="button"
              onClick={onReset}
              className="rounded-lg bg-[#E50914] px-3 py-1 font-semibold text-white hover:bg-[#cc0812]"
            >
              Upload my Netflix file
            </button>
          </div>
        </div>
      )}

      {/* Editorial Masthead */}
      <header className="border-b border-white/[0.08] pb-6 sm:pb-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#E50914]/35 bg-[#E50914]/15 px-3 py-1 font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[#FCA5A5]">
              <Film className="h-3.5 w-3.5" aria-hidden="true" />
              {isDeep ? "NETFLIX · GDPR DEEP TELEMETRY" : "NETFLIX · QUICK 2-COL CSV"}
            </span>
            {analysis.activeProfile && (
              <span className="rounded-full border border-white/12 bg-white/[0.04] px-2.5 py-1 font-mono text-[11px] text-zinc-300">
                Profile: {analysis.activeProfile}
              </span>
            )}
            <span className="rounded-full border border-emerald-400/25 bg-emerald-500/10 px-2.5 py-1 font-mono text-[11px] text-emerald-200">
              <ShieldCheck className="mr-1 inline h-3 w-3" aria-hidden="true" />
              100% local
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              onClick={() => setStoryOpen(true)}
              className="h-9 rounded-xl bg-[#E50914] px-3.5 text-xs font-semibold text-white hover:bg-[#cc0812]"
            >
              <Play className="mr-1.5 h-3.5 w-3.5 fill-current" aria-hidden="true" />
              Story Recap
              <kbd className="ml-1.5 hidden rounded bg-black/30 px-1.5 py-0.5 font-mono text-[10px] sm:inline">
                R
              </kbd>
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => openPlusModal(isPlus ? "restore" : "upgrade", "general")}
              className="h-9 rounded-xl border-amber-400/30 bg-amber-500/10 px-3 text-xs font-semibold text-amber-200 hover:bg-amber-500/20"
            >
              {isPlus ? (
                <>
                  <Unlock className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
                  Recap Plus Active
                </>
              ) : (
                <>
                  <Sparkles className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
                  Unlock Plus
                </>
              )}
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={onReset}
              className="h-9 rounded-xl border-white/12 bg-white/[0.03] px-3 text-xs font-medium text-zinc-300 hover:bg-white/[0.09] hover:text-white"
            >
              <RotateCcw className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
              New file
            </Button>
          </div>
        </div>

        <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="font-mono text-xs text-zinc-500">
              {analysis.earliestDate && analysis.latestDate
                ? `${analysis.earliestDate} → ${analysis.latestDate}`
                : periodLabel}{" "}
              · {analysis.archetype.title}
            </p>
            <h1 className="mt-2 text-4xl font-extrabold tracking-[-0.035em] text-white sm:text-5xl">
              {isDeep
                ? `${analysis.totalHours.toLocaleString("en-US")} hours`
                : `${analysis.totalPlays.toLocaleString("en-US")} titles watched`}
            </h1>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-zinc-400">
              {isDeep
                ? `${analysis.totalPlays.toLocaleString("en-US")} verified plays (${analysis.totalDaysEquiv} non-stop days) across ${analysis.uniqueShows.toLocaleString("en-US")} shows & films — ${analysis.archetype.tagline}`
                : `${analysis.uniqueShows.toLocaleString("en-US")} unique shows & films across ${analysis.activeDays.toLocaleString("en-US")} active days. Honest 2-column CSV mode — zero fabricated watch hours.`}
            </p>
          </div>
        </div>
      </header>

      {/* Filter Bar (Responsive Drawer on Mobile, Inline on Desktop) */}
      <MobileFilterDrawerBar
        platform="netflix"
        periodLabel={periodLabel}
        activeFilterCount={activeFilterCount}
        summaryText={analysis.activeProfile ?? (isDeep ? "All Profiles" : "Quick CSV")}
        locale={locale}
        title="Netflix Edition & Profile"
        description="Switch year, isolate a household profile, or toggle autoplay trailers."
      >
        {filterBarNode}
      </MobileFilterDrawerBar>

      {/* Quick CSV Upgrade Callout */}
      {!isDeep && (
        <div className="mt-5 flex flex-col justify-between gap-4 rounded-3xl border border-[#E50914]/30 bg-gradient-to-r from-[#E50914]/[0.12] via-zinc-950 to-zinc-950 p-5 sm:flex-row sm:items-center">
          <div>
            <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-[#FCA5A5]">
              HONEST QUICK CSV MODE · NO INVENTED HOURS
            </p>
            <p className="mt-1.5 text-sm font-semibold text-white">
              Want exact watch hours, 24h viewing clock, Abandoned (DNF) Radar &amp; Cost/Hour?
            </p>
            <p className="mt-1 text-xs leading-5 text-zinc-400">
              Your 2-column <code>NetflixViewingHistory.csv</code> only records Title + Date. Drop your official GDPR{" "}
              <code>netflix-report.zip</code> (<code>ViewingActivity.csv</code>) whenever it arrives to unlock full telemetry.
            </p>
          </div>
          <div className="flex shrink-0 flex-wrap gap-2">
            {!session.isSample && onUpgradeDataset && (
              <Button
                type="button"
                onClick={() => upgradeInputRef.current?.click()}
                className="h-10 rounded-xl bg-[#E50914] px-4 text-xs font-semibold text-white hover:bg-[#cc0812]"
              >
                <UploadCloud className="mr-1.5 h-4 w-4" aria-hidden="true" />
                Drop GDPR ZIP
              </Button>
            )}
            <a
              href="https://www.netflix.com/account/getmyinfo"
              target="_blank"
              rel="noopener noreferrer"
              onClick={() =>
                trackEvent("netflix_outbound_click", {
                  target: "getmyinfo",
                  surface: "dashboard_quick_upgrade",
                  locale,
                })
              }
              className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.04] px-3.5 text-xs font-medium text-zinc-200 hover:bg-white/[0.1] hover:text-white"
            >
              <span>Request GDPR ZIP</span>
              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
          </div>
        </div>
      )}

      {/* TAB 1: OVERVIEW */}
      <MobileTabSection tab="overview" activeTab={mobileTab}>
        {/* 4 Core KPIs */}
        <section className="mt-6 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4" aria-label="Key Netflix metrics">
          <div className="rounded-2xl border border-white/[0.08] bg-white/[0.025] p-4 sm:p-5">
            <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-zinc-500">
              {isDeep ? "Verified Plays" : "Unique Shows & Films"}
            </p>
            <p className="mt-2 font-mono text-2xl font-bold text-white sm:text-3xl">
              {(isDeep ? analysis.totalPlays : analysis.uniqueShows).toLocaleString("en-US")}
            </p>
            <p className="mt-1 text-xs text-zinc-400">
              {analysis.seriesCount} series · {analysis.moviesCount} movies
            </p>
          </div>

          <div className="rounded-2xl border border-white/[0.08] bg-white/[0.025] p-4 sm:p-5">
            <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-zinc-500">
              Series vs Movies
            </p>
            <p className="mt-2 font-mono text-2xl font-bold text-[#FCA5A5] sm:text-3xl">
              {analysis.seriesSharePct}%
            </p>
            <p className="mt-1 text-xs text-zinc-400">
              TV series · {100 - analysis.seriesSharePct}% movies
            </p>
          </div>

          <div className="rounded-2xl border border-white/[0.08] bg-white/[0.025] p-4 sm:p-5">
            <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-zinc-500">
              Longest Streak
            </p>
            <p className="mt-2 font-mono text-2xl font-bold text-white sm:text-3xl">
              {analysis.longestStreak.days}d
            </p>
            <p className="mt-1 text-xs text-zinc-400">
              {analysis.bingeStats.sessionCount} binge days (3+ eps)
            </p>
          </div>

          <div className="rounded-2xl border border-white/[0.08] bg-white/[0.025] p-4 sm:p-5">
            <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-zinc-500">
              {isDeep && analysis.subscriptionRoi ? "Cost / Watch Hour" : "Top Watching Day"}
            </p>
            <p className="mt-2 font-mono text-2xl font-bold text-emerald-300 sm:text-3xl">
              {isDeep && analysis.subscriptionRoi
                ? formatNetflixCurrency(analysis.subscriptionRoi.costPerHour, analysis.subscriptionRoi.currency)
                : getNetflixWeekdayName(analysis.peakWeekdayIndex).slice(0, 3)}
            </p>
            <p className="mt-1 text-xs text-zinc-400">
              {isDeep && analysis.subscriptionRoi
                ? analysis.subscriptionRoi.mode === "exact_billing"
                  ? `From ${analysis.subscriptionRoi.monthsBilled} billed months`
                  : "Optional plan estimate"
                : `${analysis.weekendPct}% on weekends`}
            </p>
          </div>
        </section>

        {/* Top Shows & Films Leaderboard */}
        <section className="mt-10 border-t border-white/[0.08] pt-8" aria-labelledby="nf-top-shows-heading">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.18em] text-[#F87171]">
                RANKINGS VAULT
              </p>
              <h2 id="nf-top-shows-heading" className="mt-1.5 text-2xl font-bold tracking-tight text-white">
                {isDeep ? "Top Shows & Films by Exact Hours" : "Top Binged Shows & Films"}
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex rounded-xl border border-white/10 bg-white/[0.03] p-1">
                {(
                  [
                    { id: "all", label: `All (${analysis.uniqueShows})` },
                    { id: "series", label: `Series (${analysis.seriesCount})` },
                    { id: "movies", label: `Movies (${analysis.moviesCount})` },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setShowFilter(tab.id)}
                    className={cn(
                      "rounded-lg px-2.5 py-1 text-xs font-medium transition-colors",
                      showFilter === tab.id ? "bg-[#E50914] text-white" : "text-zinc-400 hover:text-white",
                    )}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              <div className="relative">
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-500"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={showQuery}
                  onChange={(e) => setShowQuery(e.target.value)}
                  placeholder="Search shows or movies…"
                  aria-label="Search shows or movies"
                  className="h-9 w-48 rounded-xl border border-white/12 bg-white/[0.03] pl-8 pr-3 text-xs text-white placeholder:text-zinc-500 focus:border-[#E50914]/60 focus:outline-none sm:w-56"
                />
              </div>
            </div>
          </div>

          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            {visibleShows.map((show, idx) => {
              const val = isDeep ? show.hours : show.plays
              const pct = Math.max(6, Math.round((val / maxShowMetric) * 100))
              const showGenreMetas = genreSummary.titleGenreMetasByKey[show.title.toLowerCase()]
              return (
                <article
                  key={show.title}
                  className="rounded-2xl border border-white/[0.07] bg-white/[0.025] p-4 transition-colors hover:border-white/15"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 items-start gap-3">
                      <span className="mt-0.5 w-5 shrink-0 font-mono text-xs font-bold text-zinc-500">
                        {String(idx + 1).padStart(2, "0")}
                      </span>
                      <NetflixPosterTile
                        title={show.title}
                        isSeries={show.isSeries}
                        genres={showGenreMetas}
                        size="md"
                      />
                      <div className="min-w-0">
                        <h3 className="truncate text-sm font-semibold text-white">{show.title}</h3>
                        <p className="mt-0.5 text-xs text-zinc-400">
                          {show.isSeries
                            ? `${show.plays} ep · ${show.activeDays}d · max ${show.maxEpisodesInOneDay}/day`
                            : `Movie · ${show.plays}× watched`}
                          {isPlus && ` · ${show.firstDate.slice(0, 7)}–${show.lastDate.slice(0, 7)}`}
                        </p>
                        {showGenreMetas && showGenreMetas.length > 0 && (
                          <div className="mt-1.5 flex flex-wrap gap-1">
                            {showGenreMetas.slice(0, 2).map((genre) => (
                              <span
                                key={genre.id}
                                className="inline-flex items-center gap-1 rounded-md border border-white/[0.08] bg-white/[0.03] px-1.5 py-0.5 text-[10px] font-medium text-zinc-300"
                              >
                                <span
                                  className="h-1.5 w-1.5 rounded-full"
                                  style={{ backgroundColor: genre.color }}
                                  aria-hidden="true"
                                />
                                {genre.label}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                    <div className="shrink-0 text-right">
                      <p className="font-mono text-sm font-bold text-[#FCA5A5]">
                        {isDeep ? `${show.hours.toFixed(1)} hr` : `${show.plays}`}
                      </p>
                      <p className="font-mono text-[11px] text-zinc-500">{show.sharePct}%</p>
                    </div>
                  </div>
                  <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-white/[0.06]">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-[#E50914] to-[#F87171]"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </article>
              )
            })}
          </div>

          {lockedShowsCount > 0 && (
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-400/25 bg-amber-500/[0.07] px-4 py-3 text-xs">
              <div className="flex items-center gap-2 text-amber-100">
                <Lock className="h-4 w-4 shrink-0 text-amber-300" aria-hidden="true" />
                <span>
                  <strong>{lockedShowsCount} more titles</strong> in your history (Top 100 vault + first/last dates).
                </span>
              </div>
              <Button
                type="button"
                size="sm"
                onClick={() => openPlusModal("upgrade", "top_rankings")}
                className="h-8 rounded-lg bg-amber-300 px-3 text-xs font-semibold text-zinc-950 hover:bg-amber-200"
              >
                Unlock Top 100
              </Button>
            </div>
          )}
        </section>

        {/* Local Offline Genre DNA Breakdown (Track A + Track B) */}
        {genreSummary.genres.length > 0 && (
          <section className="mt-10 border-t border-white/[0.08] pt-8" aria-labelledby="nf-genres-heading">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.18em] text-[#F87171]">
                  LOCAL GENRE DNA
                </p>
                <h2 id="nf-genres-heading" className="mt-1.5 text-2xl font-bold tracking-tight text-white">
                  Your Top Netflix Genres
                </h2>
                <p className="mt-1.5 text-xs text-zinc-400">
                  Matched{" "}
                  <span className="font-mono font-semibold text-zinc-200">
                    {genreSummary.matchedTitlesCount}/{genreSummary.totalTitlesCount}
                  </span>{" "}
                  titles ({genreSummary.matchedWeightPct}% of{" "}
                  {isDeep ? "watch time" : "plays"}) offline via our{" "}
                  {genreSummary.catalogSize.toLocaleString("en-US")}-title static index — zero titles leave your
                  browser.
                </p>
              </div>
              {genreSummary.topGenre && (
                <div className="inline-flex shrink-0 items-center gap-2 self-start rounded-full border border-[#E50914]/35 bg-[#E50914]/15 px-3.5 py-1.5 text-xs font-semibold text-[#FCA5A5] sm:self-auto">
                  <Sparkles className="h-3.5 w-3.5 text-[#F87171]" aria-hidden="true" />
                  <span>
                    #1 {genreSummary.topGenre.label} · {genreSummary.topGenre.sharePct}%
                  </span>
                </div>
              )}
            </div>

            <div className="mt-5 grid gap-3 sm:grid-cols-2">
              {genreSummary.genres.slice(0, 8).map((genre) => {
                const topShare = Math.max(genreSummary.genres[0]?.sharePct ?? 1, 1)
                const widthPct = Math.max(8, Math.round((genre.sharePct / topShare) * 100))
                return (
                  <article
                    key={genre.id}
                    className="rounded-2xl border border-white/[0.07] bg-white/[0.025] p-4"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex min-w-0 items-center gap-2">
                        <span
                          className="h-2.5 w-2.5 shrink-0 rounded-full"
                          style={{ backgroundColor: genre.color }}
                          aria-hidden="true"
                        />
                        <h3 className="truncate text-sm font-semibold text-white">{genre.label}</h3>
                      </div>
                      <div className="shrink-0 text-right font-mono">
                        <span className="text-sm font-bold text-white">{genre.sharePct}%</span>
                        <span className="ml-2 text-[11px] text-zinc-400">
                          {isDeep ? `${genre.hours.toFixed(1)} hr` : `${genre.titlesCount} ${genre.titlesCount === 1 ? "title" : "titles"}`}
                        </span>
                      </div>
                    </div>
                    <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-white/[0.06]">
                      <div
                        className="h-full rounded-full"
                        style={{ width: `${widthPct}%`, backgroundColor: genre.color }}
                      />
                    </div>
                    <p className="mt-2 truncate text-[11.5px] text-zinc-400">
                      {isDeep && `${genre.titlesCount} ${genre.titlesCount === 1 ? "title" : "titles"} · `}
                      {genre.topTitles.join(" · ")}
                    </p>
                  </article>
                )
              })}
            </div>
          </section>
        )}

        {/* Binge Anatomy & Comfort Rewatches */}
        <section className="mt-10 grid gap-5 border-t border-white/[0.08] pt-8 lg:grid-cols-2">
          <div className="rounded-3xl border border-white/[0.08] bg-white/[0.025] p-5 sm:p-6">
            <div className="flex items-center gap-2 font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-[#FCA5A5]">
              <Flame className="h-4 w-4" aria-hidden="true" />
              Binge Anatomy &amp; Heaviest Sittings
            </div>
            <p className="mt-2 text-xs leading-5 text-zinc-400">
              {analysis.busiestDay
                ? `Busiest single day: ${analysis.busiestDay.date} — ${analysis.busiestDay.plays} plays${isDeep ? ` (${analysis.busiestDay.hours.toFixed(1)} hr)` : ""}, led by ${analysis.busiestDay.topShow}.`
                : "Days where you stacked 3+ episodes of the same series."}
            </p>
            <div className="mt-4 space-y-2.5">
              {analysis.bingeStats.topSessions.length > 0 ? (
                analysis.bingeStats.topSessions.slice(0, 6).map((b) => (
                  <div
                    key={`${b.date}-${b.showTitle}`}
                    className="flex items-center justify-between gap-3 rounded-xl border border-white/[0.06] bg-zinc-950/60 px-3 py-2 text-xs"
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <NetflixPosterTile
                        title={b.showTitle}
                        isSeries
                        genres={genreSummary.titleGenreMetasByKey[b.showTitle.toLowerCase()]}
                        size="sm"
                      />
                      <div className="min-w-0">
                        <p className="truncate font-semibold text-white">{b.showTitle}</p>
                        <p className="font-mono text-[11px] text-zinc-500">{b.date}</p>
                      </div>
                    </div>
                    <span className="shrink-0 font-mono font-bold text-[#FCA5A5]">
                      {b.episodes} eps{isDeep && b.hours > 0 ? ` · ${b.hours.toFixed(1)}h` : ""}
                    </span>
                  </div>
                ))
              ) : (
                <p className="rounded-xl border border-white/[0.06] bg-zinc-950/50 p-4 text-xs text-zinc-400">
                  No 3+ episode single-day binges detected in this range — steady, paced viewer!
                </p>
              )}
            </div>
          </div>

          <div className="rounded-3xl border border-white/[0.08] bg-white/[0.025] p-5 sm:p-6">
            <div className="flex items-center gap-2 font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-zinc-300">
              <Repeat2 className="h-4 w-4 text-[#F87171]" aria-hidden="true" />
              Comfort Rewatch Loops
            </div>
            <p className="mt-2 text-xs leading-5 text-zinc-400">
              Exact episodes and films you returned to multiple times.
            </p>
            <div className="mt-4 space-y-2.5">
              {analysis.topRepeats.length > 0 ? (
                analysis.topRepeats.slice(0, 6).map((rep) => (
                  <div
                    key={rep.title}
                    className="flex items-center justify-between gap-3 rounded-xl border border-white/[0.06] bg-zinc-950/60 px-3 py-2 text-xs"
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <NetflixPosterTile
                        title={rep.showTitle}
                        isSeries={rep.isSeries}
                        genres={genreSummary.titleGenreMetasByKey[rep.showTitle.toLowerCase()]}
                        size="sm"
                      />
                      <div className="min-w-0">
                        <p className="truncate font-semibold text-white">{rep.title}</p>
                        <p className="font-mono text-[11px] text-zinc-500">
                          {rep.firstDate.slice(0, 7)} → {rep.lastDate.slice(0, 7)}
                        </p>
                      </div>
                    </div>
                    <span className="shrink-0 font-mono font-bold text-white">
                      {rep.plays}×{isDeep && rep.hours > 0 ? ` · ${rep.hours.toFixed(1)}h` : ""}
                    </span>
                  </div>
                ))
              ) : (
                <p className="rounded-xl border border-white/[0.06] bg-zinc-950/50 p-4 text-xs text-zinc-400">
                  Pure forward momentum — almost zero repeated titles in this period.
                </p>
              )}
            </div>
          </div>
        </section>

        {/* Signature Deep GDPR Telemetry: DNF Radar, Trailer Tax, Cost/Hour & My List Graveyard */}
        {isDeep && (
          <section className="mt-10 space-y-5 border-t border-white/[0.08] pt-8" aria-label="Deep GDPR Telemetry">
            <div>
              <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.18em] text-[#F87171]">
                EXCLUSIVE GDPR TELEMETRY
              </p>
              <h2 className="mt-1.5 text-2xl font-bold tracking-tight text-white">
                Abandoned Radar, Autoplay Tax &amp; Cost Per Hour
              </h2>
            </div>

            <div className="grid gap-5 lg:grid-cols-2">
              {/* Abandoned / DNF Radar */}
              <article className="rounded-3xl border border-[#E50914]/25 bg-white/[0.025] p-5 sm:p-6">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="flex items-center gap-2 text-base font-bold text-white">
                    <Flame className="h-4 w-4 text-[#F87171]" aria-hidden="true" />
                    Abandoned / DNF Show Radar
                  </h3>
                  <span className="rounded-full border border-[#E50914]/35 bg-[#E50914]/15 px-2.5 py-0.5 font-mono text-xs font-semibold text-[#FCA5A5]">
                    {analysis.dnfRadar.totalCount} dropped
                  </span>
                </div>
                <p className="mt-2 text-xs leading-5 text-zinc-400">
                  Films quit under 15 min &amp; series dropped after 1–2 episodes ({analysis.dnfRadar.totalMinutesSampled} min total spent sampling before bailing).
                </p>
                <div className="mt-4 space-y-2">
                  {analysis.dnfRadar.items.length > 0 ? (
                    analysis.dnfRadar.items.slice(0, 7).map((item) => (
                      <div
                        key={item.title}
                        className="flex items-center justify-between gap-3 rounded-xl border border-white/[0.06] bg-zinc-950/60 px-3 py-2 text-xs"
                      >
                        <div className="min-w-0">
                          <p className="truncate font-medium text-zinc-100">{item.title}</p>
                          <p className="font-mono text-[11px] text-zinc-500">
                            {item.isSeries ? `${item.episodesTried} ep sampled` : "Movie bail"} · {item.lastTriedDate}
                          </p>
                        </div>
                        <span className="shrink-0 font-mono font-semibold text-[#FCA5A5]">
                          {item.minutesWatched}m
                        </span>
                      </div>
                    ))
                  ) : (
                    <p className="rounded-xl border border-white/[0.06] bg-zinc-950/50 p-4 text-xs text-zinc-400">
                      Zero early abandonments found — you finish what you start.
                    </p>
                  )}
                </div>
              </article>

              {/* Subscription Cost-Per-Hour ROI */}
              <article className="rounded-3xl border border-emerald-400/20 bg-white/[0.025] p-5 sm:p-6">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="flex items-center gap-2 text-base font-bold text-white">
                    <ReceiptText className="h-4 w-4 text-emerald-300" aria-hidden="true" />
                    Subscription Cost / Hour
                  </h3>
                  <button
                    type="button"
                    onClick={() => setShowCostOnCard((prev) => !prev)}
                    className="inline-flex items-center gap-1 rounded-lg border border-white/12 bg-white/[0.04] px-2.5 py-1 text-[11px] font-medium text-zinc-300 hover:text-white"
                  >
                    {showCostOnCard ? (
                      <>
                        <Eye className="h-3 w-3" aria-hidden="true" /> Shown on Card
                      </>
                    ) : (
                      <>
                        <EyeOff className="h-3 w-3" aria-hidden="true" /> Hidden on Card
                      </>
                    )}
                  </button>
                </div>

                {analysis.subscriptionRoi ? (
                  <>
                    <div className="mt-4 grid grid-cols-2 gap-3">
                      <div className="rounded-2xl border border-white/[0.07] bg-zinc-950/60 p-3.5">
                        <p className="text-[11px] text-zinc-500">
                          {analysis.subscriptionRoi.mode === "exact_billing" ? "Exact Cost / Hour" : "Estimated Cost / Hour"}
                        </p>
                        <p className="mt-1 font-mono text-2xl font-bold text-emerald-300">
                          {formatNetflixCurrency(analysis.subscriptionRoi.costPerHour, analysis.subscriptionRoi.currency)}
                        </p>
                      </div>
                      <div className="rounded-2xl border border-white/[0.07] bg-zinc-950/60 p-3.5">
                        <p className="text-[11px] text-zinc-500">
                          Total ({analysis.subscriptionRoi.monthsBilled} mo)
                        </p>
                        <p className="mt-1 font-mono text-2xl font-bold text-white">
                          {formatNetflixCurrency(analysis.subscriptionRoi.totalSpent, analysis.subscriptionRoi.currency)}
                        </p>
                      </div>
                    </div>

                    {analysis.subscriptionRoi.bestValueMonth && analysis.subscriptionRoi.priciestMonth && (
                      <div className="mt-3 grid grid-cols-2 gap-3 text-xs">
                        <div className="rounded-xl border border-emerald-400/15 bg-emerald-500/[0.06] p-3">
                          <p className="text-[11px] text-emerald-200/80">Best value month</p>
                          <p className="mt-1 font-mono font-semibold text-white">
                            {analysis.subscriptionRoi.bestValueMonth.month} ·{" "}
                            {formatNetflixCurrency(
                              analysis.subscriptionRoi.bestValueMonth.costPerHour,
                              analysis.subscriptionRoi.currency,
                            )}
                            /h
                          </p>
                        </div>
                        <div className="rounded-xl border border-white/[0.07] bg-zinc-950/50 p-3">
                          <p className="text-[11px] text-zinc-400">Least used month</p>
                          <p className="mt-1 font-mono font-semibold text-white">
                            {analysis.subscriptionRoi.priciestMonth.month} ·{" "}
                            {formatNetflixCurrency(
                              analysis.subscriptionRoi.priciestMonth.costPerHour,
                              analysis.subscriptionRoi.currency,
                            )}
                            /h
                          </p>
                        </div>
                      </div>
                    )}
                  </>
                ) : null}

                {!session.dataset.source.hasBillingRoi && (
                  <div className="mt-4">
                    <p className="text-xs text-zinc-400">
                      No <code>BillingHistory.csv</code> included — optional local plan estimate:
                    </p>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {PLAN_PRESETS.map((preset) => (
                        <button
                          key={preset.label}
                          type="button"
                          onClick={() => setEstimatedPlan(preset.amount)}
                          className={cn(
                            "rounded-lg border px-2.5 py-1 font-mono text-[11px] font-medium",
                            estimatedPlan === preset.amount
                              ? "border-emerald-400/45 bg-emerald-500/15 text-emerald-200"
                              : "border-white/10 bg-white/[0.03] text-zinc-400 hover:text-white",
                          )}
                        >
                          {preset.label}
                        </button>
                      ))}
                      <button
                        type="button"
                        onClick={() => setEstimatedPlan(null)}
                        className={cn(
                          "rounded-lg border px-2.5 py-1 text-[11px] font-medium",
                          estimatedPlan === null
                            ? "border-white/30 bg-white/10 text-white"
                            : "border-white/10 bg-white/[0.03] text-zinc-400 hover:text-white",
                        )}
                      >
                        Hide
                      </button>
                    </div>
                  </div>
                )}

                <p className="mt-3 text-[11.5px] leading-5 text-zinc-500">
                  {session.dataset.source.hasBillingRoi
                    ? "Computed locally from PAYMENT_AND_BILLING/BillingHistory.csv invoice totals only (card digits & addresses ignored)."
                    : "Drop your full netflix-report.zip with PAYMENT_AND_BILLING/BillingHistory.csv for exact invoiced totals."}
                </p>
              </article>
            </div>

            {/* Autoplay Trailer Tax + My List Graveyard */}
            <div className="grid gap-5 lg:grid-cols-2">
              <article className="rounded-3xl border border-amber-400/20 bg-white/[0.025] p-5 sm:p-6">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="flex items-center gap-2 text-base font-bold text-white">
                    <Scissors className="h-4 w-4 text-amber-300" aria-hidden="true" />
                    Autoplay &amp; Trailer Tax
                  </h3>
                  <span className="font-mono text-xs font-semibold text-amber-200">
                    {analysis.trailerTax.count} rows · {analysis.trailerTax.minutes} min
                  </span>
                </div>
                <p className="mt-2 text-xs leading-5 text-zinc-400">
                  {analysis.trailerTax.shareOfRawRowsPct}% of raw <code>ViewingActivity.csv</code> entries were autoplay hooks, trailers, teasers, or recaps — excluded by default so your watch hours stay pure.
                </p>
                <div className="mt-4 flex flex-wrap gap-2">
                  {analysis.trailerTax.topTypes.map((item) => (
                    <span
                      key={item.type}
                      className="rounded-full border border-white/10 bg-zinc-950/70 px-3 py-1 font-mono text-xs text-zinc-300"
                    >
                      {item.label}: {item.count} ({item.minutes}m)
                    </span>
                  ))}
                </div>
              </article>

              {analysis.myListGraveyard.totalSaved > 0 && (
                <article className="rounded-3xl border border-white/[0.08] bg-white/[0.025] p-5 sm:p-6">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="flex items-center gap-2 text-base font-bold text-white">
                      <Bookmark className="h-4 w-4 text-[#FCA5A5]" aria-hidden="true" />
                      My List Graveyard
                    </h3>
                    <span className="font-mono text-xs font-semibold text-zinc-300">
                      {analysis.myListGraveyard.unwatchedCount} / {analysis.myListGraveyard.totalSaved} unwatched
                    </span>
                  </div>
                  <p className="mt-2 text-xs leading-5 text-zinc-400">
                    Titles saved to <code>MyList.csv</code> that never appeared in your viewing history:
                  </p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {analysis.myListGraveyard.oldestUnwatched.slice(0, 8).map((item) => (
                      <span
                        key={`${item.title}-${item.addedDate}`}
                        className="rounded-xl border border-white/10 bg-zinc-950/70 px-2.5 py-1 text-xs text-zinc-200"
                      >
                        {item.title}
                        {item.addedDate && (
                          <span className="ml-1.5 font-mono text-[10px] text-zinc-500">
                            {item.addedDate.slice(0, 7)}
                          </span>
                        )}
                      </span>
                    ))}
                  </div>
                </article>
              )}
            </div>
          </section>
        )}

        {/* Mobile bridge from Overview -> Roast & Studio */}
        <MobileOverviewBridge
          platform="netflix"
          locale={locale}
          isPlus={isPlus}
          isSample={session.isSample}
          preview={roastPreviewState.preview}
          loading={roastPreviewState.loading}
          onRoastVisible={() => setMobileRoastPrefetch(true)}
          onOpenRoast={() => setMobileTab("roast")}
          onOpenStudio={() => setMobileTab("studio")}
        />
      </MobileTabSection>

      {/* TAB 2: CHARTS (CLOCK, CHRONICLE, DEVICES) */}
      <MobileTabSection tab="charts" activeTab={mobileTab}>
        {/* Viewing Clock (7x24 in Deep Mode, Honest Weekday Rhythm in Quick Mode) */}
        <section className="mt-10 border-t border-white/[0.08] pt-8" aria-labelledby="nf-clock-heading">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.18em] text-[#F87171]">
                {analysis.hasTimeOfDay ? "TRUE LOCAL 7×24 VIEWING CLOCK" : "WEEKDAY CADENCE"}
              </p>
              <h2 id="nf-clock-heading" className="mt-1.5 text-2xl font-bold tracking-tight text-white">
                {analysis.hasTimeOfDay
                  ? `Peak hour: ${formatNetflixHourLabel(analysis.peakHour)} · ${analysis.nightOwlPct}% late-night`
                  : `Peak weekday: ${getNetflixWeekdayName(analysis.peakWeekdayIndex)} · ${analysis.weekendPct}% weekend`}
              </h2>
            </div>

            {analysis.hasTimeOfDay && (
              <div className="inline-flex rounded-xl border border-white/10 bg-white/[0.03] p-1 lg:hidden">
                <button
                  type="button"
                  onClick={() => setMobileClockMode("dial")}
                  className={cn(
                    "rounded-lg px-2.5 py-1 text-xs font-medium",
                    mobileClockMode === "dial" ? "bg-[#E50914] text-white" : "text-zinc-400",
                  )}
                >
                  Dial
                </button>
                <button
                  type="button"
                  onClick={() => setMobileClockMode("matrix")}
                  className={cn(
                    "rounded-lg px-2.5 py-1 text-xs font-medium",
                    mobileClockMode === "matrix" ? "bg-[#E50914] text-white" : "text-zinc-400",
                  )}
                >
                  7×24 Grid
                </button>
              </div>
            )}
          </div>

          {analysis.hasTimeOfDay ? (
            <div className="mt-5 rounded-3xl border border-white/[0.08] bg-white/[0.025] p-5 sm:p-6">
              {mobileClockMode === "dial" && (
                <div className="mb-4 flex justify-center lg:hidden">
                  <PolarRhythmClock
                    slots={polarSlots}
                    peakHour={analysis.peakHour}
                    accentHex="#E50914"
                    peakSummary={`Peak ${formatNetflixHourLabel(analysis.peakHour)} · ${getNetflixWeekdayName(analysis.peakWeekdayIndex)}`}
                  />
                </div>
              )}

              <div className={cn(mobileClockMode === "dial" ? "hidden lg:block" : "block")}>
                <div className="mb-3 flex min-h-[24px] items-center justify-between text-xs text-zinc-400">
                  {hoveredSlot ? (
                    <span key="clock-hovered" className="font-mono text-white">
                      {getNetflixWeekdayName(hoveredSlot.day)} · {formatNetflixHourLabel(hoveredSlot.hour)} —{" "}
                      <strong className="text-[#FCA5A5]">{hoveredSlot.hours.toFixed(1)} hr</strong>
                    </span>
                  ) : (
                    <span key="clock-idle">
                      Hover or focus any cell to inspect exact local hours (UTC timestamps converted automatically).
                    </span>
                  )}
                </div>

                <div className="overflow-x-auto">
                  <div className="min-w-[620px] space-y-1.5">
                    <div className="grid grid-cols-[44px_repeat(24,minmax(0,1fr))] gap-1 text-center font-mono text-[10px] text-zinc-500">
                      <span />
                      {Array.from({ length: 24 }, (_, h) => (
                        <span key={h}>{h % 3 === 0 ? String(h).padStart(2, "0") : ""}</span>
                      ))}
                    </div>
                    {WEEKDAYS.map((dayLabel, dayIdx) => (
                      <div key={dayLabel} className="grid grid-cols-[44px_repeat(24,minmax(0,1fr))] items-center gap-1">
                        <span className="font-mono text-[11px] text-zinc-400">{dayLabel}</span>
                        {analysis.weekdayHours[dayIdx].map((hours, hourIdx) => (
                          <button
                            key={hourIdx}
                            type="button"
                            onMouseEnter={() => setHoveredSlot({ day: dayIdx, hour: hourIdx, hours })}
                            onFocus={() => setHoveredSlot({ day: dayIdx, hour: hourIdx, hours })}
                            onMouseLeave={() => setHoveredSlot(null)}
                            aria-label={`${getNetflixWeekdayName(dayIdx)} ${formatNetflixHourLabel(hourIdx)}: ${hours.toFixed(1)} hours`}
                            className={cn(
                              "h-6 w-full rounded-md transition-transform hover:scale-110 focus-visible:ring-2 focus-visible:ring-[#FCA5A5]",
                              heatCellClass(hours / maxHeatmapVal),
                            )}
                          />
                        ))}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="mt-5 rounded-3xl border border-white/[0.08] bg-white/[0.025] p-5 sm:p-6">
              <div className="grid grid-cols-7 gap-2">
                {WEEKDAYS.map((dayLabel, idx) => {
                  const val = analysis.weekdayValues[idx] ?? 0
                  const heightPct = Math.max(8, Math.round((val / maxWeekdayVal) * 100))
                  return (
                    <div key={dayLabel} className="flex flex-col items-center gap-2">
                      <span className="font-mono text-xs text-zinc-300">{val}</span>
                      <div className="flex h-28 w-full items-end rounded-xl bg-white/[0.04] p-1">
                        <div
                          className="w-full rounded-lg bg-gradient-to-t from-[#E50914] to-[#F87171]"
                          style={{ height: `${heightPct}%` }}
                        />
                      </div>
                      <span className="font-mono text-[11px] text-zinc-400">{dayLabel}</span>
                    </div>
                  )
                })}
              </div>
            </div>
          )}
        </section>

        {/* Monthly Chronicle + Devices */}
        <section className="mt-10 grid gap-5 border-t border-white/[0.08] pt-8 lg:grid-cols-[1.3fr_0.7fr]">
          <div className="rounded-3xl border border-white/[0.08] bg-white/[0.025] p-5 sm:p-6">
            <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-[#F87171]">
              ACTIVITY CHRONICLE
            </p>
            <h3 className="mt-1 text-lg font-bold text-white">
              Monthly {isDeep ? "Watch Hours" : "Title Plays"}
            </h3>
            <div className="mt-5 flex h-44 items-end gap-1.5 overflow-x-auto pb-2">
              {analysis.monthly.slice(-24).map((m) => {
                const metric = isDeep ? m.hours : m.plays
                const pct = Math.max(6, Math.round((metric / maxMonthlyMetric) * 100))
                return (
                  <div key={m.month} className="flex min-w-[26px] flex-1 flex-col items-center gap-1.5">
                    <span className="font-mono text-[10px] text-zinc-400">
                      {isDeep ? `${Math.round(m.hours)}h` : m.plays}
                    </span>
                    <div className="flex h-28 w-full items-end">
                      <div
                        className="w-full rounded-t-md bg-gradient-to-t from-[#991B1B] via-[#E50914] to-[#F87171]"
                        style={{ height: `${pct}%` }}
                        title={`${m.month}: ${isDeep ? `${m.hours} hr (${m.plays} plays)` : `${m.plays} plays`}`}
                      />
                    </div>
                    <span className="font-mono text-[10px] text-zinc-500">{m.month.slice(2)}</span>
                  </div>
                )
              })}
            </div>
          </div>

          <div className="rounded-3xl border border-white/[0.08] bg-white/[0.025] p-5 sm:p-6">
            <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-[#F87171]">
              {analysis.hasDevices ? "HARDWARE & SCREENS" : "YEARLY TOTALS"}
            </p>
            <h3 className="mt-1 flex items-center gap-2 text-lg font-bold text-white">
              <Tv className="h-4 w-4 text-[#FCA5A5]" aria-hidden="true" />
              {analysis.hasDevices ? "Where You Watch" : "Year-by-Year Pace"}
            </h3>

            {analysis.hasDevices && analysis.devices.length > 0 ? (
              <div className="mt-4 space-y-3">
                {analysis.devices.slice(0, 6).map((dev) => (
                  <div key={dev.category} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-zinc-200">{dev.label}</span>
                      <span className="font-mono text-zinc-400">
                        {dev.hours.toFixed(1)} hr ({dev.sharePct}%)
                      </span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/[0.07]">
                      <div
                        className="h-full rounded-full bg-[#E50914]"
                        style={{ width: `${Math.max(4, dev.sharePct)}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="mt-4 space-y-2.5">
                {analysis.yearly.slice(-6).reverse().map((yr) => (
                  <div
                    key={yr.year}
                    className="flex items-center justify-between rounded-xl border border-white/[0.06] bg-zinc-950/60 px-3 py-2 text-xs"
                  >
                    <span className="font-mono font-bold text-white">{yr.year}</span>
                    <span className="font-mono text-zinc-300">
                      {yr.plays} plays · {yr.uniqueShows} titles
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      </MobileTabSection>

      {/* TAB 3: AI ROAST */}
      <MobileTabSection tab="roast" activeTab={mobileTab}>
        <section className="mt-10 border-t border-white/[0.08] pt-8">
          <AiRoastCard
            summary={roastSummary}
            datasetKey={`netflix:${analysis.mode}:${analysis.activeProfile ?? "all"}:${range}:${analysis.totalPlays}`}
            locale={locale}
            isPlus={isPlus}
            isSample={session.isSample}
            autoTriggerSignal={mobileRoastPrefetch}
            receiptModel={shareCardModel}
            onOpenPlusModal={(view, req) => openPlusModal(view ?? "upgrade", "ai_roast", req)}
            onVerdictReady={(verdict) => setRoastVerdict(verdict)}
            onPreviewChange={setRoastPreviewState}
            onApplyToReceipt={(verdict) => {
              setRoastVerdict(verdict)
              setRequestedCardTemplate("receipt")
              jumpToStudio()
            }}
            onJumpToVideo={() => setStoryOpen(true)}
            onDownloadCsv={() => downloadNetflixCsv(analysis, periodLabel)}
          />
        </section>
      </MobileTabSection>

      {/* TAB 4: DNA SHARE STUDIO + CSV EXPORT + SOCIAL SHARE */}
      <MobileTabSection tab="studio" activeTab={mobileTab}>
        <section id="netflix-dna-studio" className="mt-10 space-y-8 border-t border-white/[0.08] pt-8">
          <ShareCardStudio
            model={shareCardModel}
            heading="Netflix DNA Card Studio"
            headingId="netflix-dna-studio-title"
            description={
              isDeep
                ? "Export a high-res Netflix DNA poster, ticket, editorial cover, or thermal receipt — 100% rendered locally."
                : "Export your verified Netflix DNA poster or receipt directly from your browser."
            }
            defaultFilename={NETFLIX_SHARE_CARD_FILENAME}
            locale={locale}
            isPlus={isPlus}
            isSample={session.isSample}
            roastVerdict={roastVerdict}
            requestedTemplate={requestedCardTemplate}
            onRequestPlusUpgrade={(req) => openPlusModal("upgrade", "receipt_card", req)}
          />

          <DataExportCard
            platform="netflix"
            locale={locale}
            periodLabel={periodLabel}
            isPlus={isPlus}
            isSample={session.isSample}
            summaryPreview={csvSummaryPreview}
            historyPreview={csvHistoryPreview}
            onDownloadSummary={() => downloadNetflixCsv(analysis, periodLabel)}
            onDownloadHistory={() => downloadNetflixHistoryCsv(rangedEventsForCsv, periodLabel)}
            onRequestPlusUpgrade={(req) => openPlusModal("upgrade", "csv_export", req)}
          />

          <SocialShareBar
            platform="netflix"
            baseUrl={publicShareBaseUrl}
            locale={locale}
            archetypeTitle={analysis.archetype.title}
            isSample={session.isSample}
          />
        </section>
      </MobileTabSection>

      {/* Mobile 4-Tab Bottom App Shell */}
      <MobileDashboardTabBar
        platform="netflix"
        activeTab={mobileTab}
        onTabChange={setMobileTab}
        locale={locale}
        isSample={session.isSample}
      />

      {/* Interactive 6-Slide Story Dialog */}
      <NetflixStoryDialog
        open={storyOpen}
        onClose={() => setStoryOpen(false)}
        onJumpToDnaCard={jumpToStudio}
        analysis={analysis}
        genres={genreSummary}
        locale={locale}
        isPlus={isPlus}
        isSample={session.isSample}
        roastVerdict={roastVerdict}
        onRequestPlusUpgrade={(req) => openPlusModal("upgrade", "story_video", req)}
      />

      {/* Recap Plus Modal */}
      <RecapPlusModal
        open={plusModal.open}
        onClose={() => setPlusModal((prev) => ({ ...prev, open: false }))}
        platform="netflix"
        locale={locale}
        isPlus={isPlus}
        isSample={session.isSample}
        returnPath={localizeNetflixPath(locale)}
        initialView={plusModal.view}
        sourceFeature={plusModal.source}
        previewCardUrl={plusModal.previewCardUrl}
        previewItems={plusModal.previewItems}
        contextHighlight={plusModal.contextHighlight}
        onContinueFreeDownload={plusModal.freeDownloadFallback}
        onUploadOwnHistory={session.isSample ? onReset : null}
      />
    </div>
  )
}

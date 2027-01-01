"use client"

import { useEffect, useMemo, useState, useSyncExternalStore } from "react"
import {
  ArrowUpRight,
  AudioLines,
  Calendar,
  Disc3,
  Eye,
  EyeOff,
  Headphones,
  Heart,
  Lock,
  Mic,
  Play,
  ReceiptText,
  RotateCcw,
  Search,
  ShieldCheck,
  SkipForward,
  Sparkles,
  Unlock,
} from "lucide-react"

import AppleMusicArtwork from "@/components/apple-music/apple-music-artwork"
import {
  AppleMusicAlbumPlayButton,
  AppleMusicCoverPlayButton,
  AppleMusicPreviewDock,
  useAppleMusicPreviewPlayer,
  type AppleMusicPreviewTrack,
} from "@/components/apple-music/apple-music-preview-player"
import AppleMusicStoryDialog from "@/components/apple-music/apple-music-story-dialog"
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
import OrbitCircleStudio from "@/components/orbit-circle-studio"
import ShareCardStudio from "@/components/share-card-studio"
import { Button } from "@/components/ui/button"
import { trackEvent } from "@/lib/analytics"
import {
  analyzeAppleMusicDataset,
  formatAppleMusicHourLabel,
  formatAppleMusicRangeLabel,
  formatCurrencyAmount,
  getAppleMusicAvailableYears,
  getAppleMusicWeekdayName,
  type AppleMusicAnalysisRange,
} from "@/lib/apple-music-analysis"
import {
  buildAppleMusicTrackUrl,
  resolveAppleMusicCatalogBatch,
  seedAppleMusicArtworkCache,
  type AppleMusicCatalogItem,
} from "@/lib/apple-music-artwork"
import type { InMemoryAppleMusicSession } from "@/lib/apple-music-dataset-store"
import { localizeAppleMusicPath } from "@/lib/apple-music-i18n"
import {
  APPLE_MUSIC_SHARE_CARD_FILENAME,
  buildAppleMusicShareCardModel,
} from "@/lib/apple-music-share-card"
import {
  downloadAppleMusicCsv,
  downloadAppleMusicHistoryCsv,
  getAppleMusicHistoryPreview,
  getAppleMusicSummaryPreview,
} from "@/lib/csv-export"
import type { Locale } from "@/lib/i18n"
import { PLAYBACK_STATS_SITE_URL } from "@/lib/json-ld"
import {
  getPlusStatusSnapshot,
  savePendingDataset,
  subscribePlusStatus,
} from "@/lib/recap-plus-client"
import type { PlusFeatureSource, PlusUpgradeRequest } from "@/lib/recap-plus-i18n"
import type { RoastSummaryInput } from "@/lib/roast-schema"
import type { ShareCardTemplate } from "@/lib/share-card-canvas"
import { cn } from "@/lib/utils"

interface AppleMusicDashboardProps {
  session: InMemoryAppleMusicSession
  initialRange?: AppleMusicAnalysisRange
  locale?: Locale
  onReset: () => void
}

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"] as const

function syncPeriodParam(range: AppleMusicAnalysisRange): void {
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
  if (intensity < 0.2) return "bg-[#FA233B]/20"
  if (intensity < 0.45) return "bg-[#FA233B]/45"
  if (intensity < 0.72) return "bg-[#FA233B]/75"
  return "bg-[#FB5C74] shadow-[0_0_8px_rgba(250,35,59,0.5)]"
}

export default function AppleMusicDashboard({
  session,
  initialRange = "all",
  locale = "en",
  onReset,
}: AppleMusicDashboardProps) {
  const intlLocale =
    locale === "de" ? "de-DE" : locale === "fr" ? "fr-FR" : locale === "es" ? "es-ES" : locale === "ja" ? "ja-JP" : "en-US"

  const availableYears = useMemo(() => getAppleMusicAvailableYears(session.dataset), [session.dataset])
  const [range, setRange] = useState<AppleMusicAnalysisRange>(initialRange)
  const [prevInitialRange, setPrevInitialRange] = useState<AppleMusicAnalysisRange>(initialRange)
  if (initialRange !== prevInitialRange) {
    setPrevInitialRange(initialRange)
    setRange(initialRange)
  }

  const [trackSort, setTrackSort] = useState<"hours" | "plays">("hours")
  const [showAllAlbums, setShowAllAlbums] = useState(false)
  const [artistQuery, setArtistQuery] = useState("")
  const [showCostOnCard, setShowCostOnCard] = useState(true)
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

  const [artworkMap, setArtworkMap] = useState<Record<string, string>>(() => {
    if (session.dataset.sampleArtworkMap) {
      seedAppleMusicArtworkCache(session.dataset.sampleArtworkMap)
      return { ...session.dataset.sampleArtworkMap }
    }
    return {}
  })
  const [catalogMap, setCatalogMap] = useState<Record<string, AppleMusicCatalogItem>>({})
  const previewPlayer = useAppleMusicPreviewPlayer()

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

  // Keyboard shortcut 'R' to open Story Recap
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
    () => analyzeAppleMusicDataset(session.dataset, range),
    [session.dataset, range],
  )
  const periodLabel = formatAppleMusicRangeLabel(range)

  const appleOrbitCandidates = useMemo(
    () =>
      analysis.topArtists.slice(0, 50).map((artist) => ({
        key: artist.name,
        name: artist.name,
        metricLabel: `${artist.hours.toFixed(1)} hr`,
        avatarUrl: artist.sampleTrackId ? artworkMap[artist.sampleTrackId] : undefined,
      })),
    [analysis.topArtists, artworkMap],
  )

  const appleOrbitBenchmarks = useMemo(
    () => ({
      totalHours: analysis.totalHours,
      completionPct: analysis.endReasons.naturalEnd.pct,
      longestStreak: analysis.longestStreak.days,
    }),
    [analysis.totalHours, analysis.endReasons.naturalEnd.pct, analysis.longestStreak.days],
  )

  // Batch-resolve visible Apple Music album artwork URLs via iTunes Lookup API (40 IDs/request)
  useEffect(() => {
    if (session.dataset.sampleArtworkMap) {
      seedAppleMusicArtworkCache(session.dataset.sampleArtworkMap)
    }

    const ids: Array<string | undefined> = []
    for (const artist of analysis.topArtists.slice(0, 20)) ids.push(artist.sampleTrackId)
    for (const track of analysis.topTracks.slice(0, 20)) ids.push(track.trackId)
    for (const album of analysis.topAlbums.slice(0, 24)) ids.push(album.trackId)
    for (const skipped of analysis.mostSkipped.slice(0, 8)) ids.push(skipped.trackId)
    for (const lyric of analysis.lyrics.topSongs.slice(0, 8)) ids.push(lyric.trackId)
    for (const gem of analysis.forgottenGems.slice(0, 8)) ids.push(gem.trackId)
    for (const payout of analysis.subscriptionRoi?.artistPayouts.slice(0, 8) ?? []) ids.push(payout.sampleTrackId)

    let cancelled = false
    void resolveAppleMusicCatalogBatch(ids, session.dataset.source.storefront).then((resolved) => {
      if (cancelled || Object.keys(resolved).length === 0) return
      setCatalogMap((prev) => ({ ...prev, ...resolved }))
      const nextArt: Record<string, string> = {}
      for (const [id, item] of Object.entries(resolved)) {
        if (item.artworkUrl) nextArt[id] = item.artworkUrl
      }
      if (Object.keys(nextArt).length > 0) {
        setArtworkMap((prev) => ({ ...prev, ...nextArt }))
      }
    })
    return () => {
      cancelled = true
    }
  }, [analysis, session.dataset.sampleArtworkMap, session.dataset.source.storefront])

  const handleRangeChange = (nextRange: AppleMusicAnalysisRange) => {
    setRange(nextRange)
    syncPeriodParam(nextRange)
    trackEvent("apple_music_period_change", { period: nextRange, locale })
  }

  const openPlusModal = (
    view: RecapPlusModalView,
    source: PlusFeatureSource,
    req?: PlusUpgradeRequest,
  ) => {
    setPlusModal({
      open: true,
      view,
      source,
      previewCardUrl: req?.previewCardUrl ?? null,
      previewItems: req?.previewItems,
      contextHighlight: req?.contextHighlight ?? null,
      freeDownloadFallback: req?.freeDownloadFallback ?? null,
    })
  }

  const jumpToSection = (id: string) => {
    if (id === "apple-music-dna-studio" || id === "apple-music-csv-export") {
      setMobileTab("studio")
    } else if (id === "apple-music-roast") {
      setMobileTab("roast")
    }
    requestAnimationFrame(() => {
      const el = document.getElementById(id)
      if (el) el.scrollIntoView({ behavior: "smooth", block: "start" })
    })
  }

  const sortedTracks = useMemo(() => {
    const list = [...analysis.topTracks]
    if (trackSort === "plays") {
      list.sort((a, b) => b.plays - a.plays || b.hours - a.hours)
    } else {
      list.sort((a, b) => b.hours - a.hours || b.plays - a.plays)
    }
    return list.slice(0, 12)
  }, [analysis.topTracks, trackSort])

  const filteredArtists = useMemo(() => {
    const q = artistQuery.trim().toLowerCase()
    const source = isPlus ? analysis.topArtists : analysis.topArtists.slice(0, 10)
    if (!q) return source
    return source.filter((a) => a.name.toLowerCase().includes(q))
  }, [analysis.topArtists, artistQuery, isPlus])

  const shareCardModel = useMemo(
    () =>
      buildAppleMusicShareCardModel({
        analysis,
        artworkUrlsByTrackId: artworkMap,
        showCostPerHour: showCostOnCard,
      }),
    [analysis, artworkMap, showCostOnCard],
  )

  const roastSummary = useMemo<RoastSummaryInput>(() => {
    return {
      platform: "apple-music",
      locale,
      periodLabel,
      totalEvents: analysis.qualifiedPlays,
      totalHours: analysis.totalHours,
      uniqueCreators: analysis.uniqueArtists,
      dailyAverage: analysis.avgDailyMinutes,
      nightOwlScore: Math.round(analysis.nightOwlPct),
      peakHourLabel: formatAppleMusicHourLabel(analysis.peakHour),
      favoriteDay: getAppleMusicWeekdayName(analysis.peakWeekdayIndex),
      longestStreak: analysis.longestStreak.days,
      busiestDay: analysis.biggestDay.date
        ? {
            date: analysis.biggestDay.date,
            metric: `${analysis.biggestDay.hours.toFixed(1)} hr`,
            highlight: `${analysis.biggestDay.plays} plays`,
          }
        : undefined,
      topCreators: analysis.topArtists.slice(0, 6).map((a) => ({
        name: a.name,
        metric: `${a.hours.toFixed(1)} hr (${a.sharePct}%)`,
      })),
      topRepeats: analysis.topTracks.slice(0, 4).map((t) => ({
        title: t.songName,
        creator: t.artistName,
        plays: Math.max(1, t.plays),
      })),
    }
  }, [analysis, locale, periodLabel])

  const summaryPreview = useMemo(() => getAppleMusicSummaryPreview(analysis, 5), [analysis])
  const historyPreview = useMemo(() => getAppleMusicHistoryPreview(session.dataset.plays, 5), [session.dataset.plays])

  const heroArtUrl = useMemo(() => {
    const candidates = [
      analysis.topAlbums[0]?.trackId,
      analysis.topArtists[0]?.sampleTrackId,
      analysis.topTracks[0]?.trackId,
    ]
    for (const tid of candidates) {
      if (tid && artworkMap[tid]) return artworkMap[tid]
    }
    return null
  }, [analysis.topAlbums, analysis.topArtists, analysis.topTracks, artworkMap])

  const maxHeatmapVal = useMemo(() => {
    let m = 0.01
    for (const row of analysis.heatmap) {
      for (const v of row) if (v > m) m = v
    }
    return m
  }, [analysis.heatmap])

  const maxHourlyVal = useMemo(() => Math.max(0.01, ...analysis.hourlyHours), [analysis.hourlyHours])
  const maxYearHours = useMemo(
    () => Math.max(0.1, ...analysis.yearlyChronicle.map((y) => y.hours)),
    [analysis.yearlyChronicle],
  )
  const maxArtistHours = analysis.topArtists[0]?.hours || 1
  const joinRatePct =
    session.dataset.source.joinCatalogCount > 0
      ? Math.min(100, (session.dataset.source.joinMatchedCount / session.dataset.source.joinCatalogCount) * 100)
      : 100
  const visibleAlbums = showAllAlbums ? analysis.topAlbums.slice(0, 24) : analysis.topAlbums.slice(0, 8)
  const roi = analysis.subscriptionRoi
  const publicShareUrl = `${PLAYBACK_STATS_SITE_URL}${localizeAppleMusicPath(locale)}`

  const buildPreviewTrack = (
    key: string,
    songName: string,
    artistName: string,
    trackId?: string,
  ): { previewTrack: AppleMusicPreviewTrack | null; appleMusicUrl: string | null } => {
    const meta = trackId ? catalogMap[trackId] : undefined
    const appleMusicUrl = buildAppleMusicTrackUrl({
      trackId,
      storefront: session.dataset.source.storefront,
      songName,
      artistName,
      catalogUrl: meta?.appleMusicUrl,
    })
    if (!meta?.previewUrl) {
      return { previewTrack: null, appleMusicUrl }
    }
    return {
      previewTrack: {
        key,
        trackId,
        songName,
        artistName,
        artworkUrl: (trackId ? artworkMap[trackId] : undefined) ?? meta.artworkUrl,
        previewUrl: meta.previewUrl,
        appleMusicUrl,
      },
      appleMusicUrl,
    }
  }

  const handleResetAll = () => {
    previewPlayer.stop()
    onReset()
  }

  const endReasonBars = [
    {
      label: "Natural End of Track",
      code: "NATURAL_END_OF_TRACK",
      count: analysis.endReasons.naturalEnd.count,
      pct: analysis.endReasons.naturalEnd.pct,
      color: "bg-[#FA233B]",
    },
    {
      label: "Manual Track Switch",
      code: "MANUALLY_SELECTED_DIFF_ITEM",
      count: analysis.endReasons.manualSwitch.count,
      pct: analysis.endReasons.manualSwitch.pct,
      color: "bg-[#FB5C74]",
    },
    {
      label: "Skipped Forwards",
      code: "TRACK_SKIPPED_FORWARDS",
      count: analysis.endReasons.skippedForward.count,
      pct: analysis.endReasons.skippedForward.pct,
      color: "bg-amber-400",
    },
    {
      label: "Manually Paused",
      code: "PLAYBACK_MANUALLY_PAUSED",
      count: analysis.endReasons.paused.count,
      pct: analysis.endReasons.paused.pct,
      color: "bg-zinc-400",
    },
    {
      label: "Scrub / Suspended / Other",
      code: "OTHER_TELEMETRY",
      count:
        analysis.endReasons.scrub.count +
        analysis.endReasons.suspended.count +
        analysis.endReasons.other.count,
      pct: Math.round(
        (analysis.endReasons.scrub.pct +
          analysis.endReasons.suspended.pct +
          analysis.endReasons.other.pct) *
          10,
      ) / 10,
      color: "bg-zinc-600",
    },
  ]

  return (
    <div translate="no" className="relative min-h-screen overflow-hidden bg-zinc-950 pb-24 text-white">
      {/* Apple Music Ambient Album-Art Bleed */}
      <div className="pointer-events-none absolute inset-x-0 top-0 h-[520px] overflow-hidden">
        {heroArtUrl ? (
          <div
            aria-hidden="true"
            className="absolute -inset-24 bg-cover bg-center opacity-25 blur-[95px] saturate-150 transition-all duration-700"
            style={{ backgroundImage: `url("${heroArtUrl}")` }}
          />
        ) : (
          <div className="absolute left-1/2 top-[-12rem] h-[30rem] w-[42rem] -translate-x-1/2 rounded-full bg-[#FA233B]/15 blur-[130px]" />
        )}
        <div className="absolute inset-0 bg-gradient-to-b from-zinc-950/35 via-zinc-950/80 to-zinc-950" />
      </div>

      <div className="relative mx-auto max-w-6xl px-4 pt-8 sm:px-6 lg:px-8">
        {/* Sample / Source Transparency Strip */}
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/[0.09] bg-zinc-950/75 px-4 py-3 text-xs backdrop-blur-md">
          <div className="flex flex-wrap items-center gap-2 text-zinc-300">
            {session.isSample ? (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#FA233B]/40 bg-[#FA233B]/15 px-2.5 py-0.5 font-semibold text-[#FECDD3]">
                <Sparkles className="h-3 w-3" aria-hidden="true" />
                Live Sample Dashboard (2021–2026)
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/30 bg-emerald-500/10 px-2.5 py-0.5 font-semibold text-emerald-200">
                <ShieldCheck className="h-3 w-3" aria-hidden="true" />
                100% Local Archive
              </span>
            )}

            {session.dataset.source.format === "daily_tracks_csv" ? (
              <span className="rounded-full border border-amber-400/30 bg-amber-500/10 px-2.5 py-0.5 text-amber-200">
                Daily Tracks Lightweight Mode · UTC calibrated
              </span>
            ) : (
              <span className="hidden font-mono text-[11px] text-zinc-400 sm:inline">
                7-tier catalog join: <strong className="text-zinc-200">{joinRatePct.toFixed(2)}%</strong> ·{" "}
                {session.dataset.source.storefront || "Global"}
              </span>
            )}

            {session.dataset.source.ignoredGameCenterPart2 ? (
              <span className="rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-0.5 text-zinc-400">
                Skipped Part 2 (Game Center)
              </span>
            ) : null}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              size="sm"
              onClick={() => setStoryOpen(true)}
              className="h-8 rounded-lg bg-[#FA233B] px-3 text-xs font-semibold text-white hover:bg-[#e11d37]"
            >
              <Play className="mr-1.5 h-3 w-3 fill-current" aria-hidden="true" />
              <span>Story Recap</span>
              <kbd className="ml-1.5 hidden rounded border border-white/25 bg-black/20 px-1 py-0.5 font-mono text-[10px] sm:inline">
                R
              </kbd>
            </Button>
            {isPlus ? (
              <span className="inline-flex h-8 items-center gap-1 rounded-lg border border-amber-400/35 bg-amber-400/15 px-2.5 text-xs font-semibold text-amber-200">
                <Unlock className="h-3 w-3" aria-hidden="true" />
                Recap Plus Active
              </span>
            ) : (
              <button
                type="button"
                onClick={() => openPlusModal("upgrade", "general")}
                className="inline-flex h-8 items-center gap-1 rounded-lg border border-amber-400/30 bg-amber-500/10 px-2.5 text-xs font-medium text-amber-200 hover:bg-amber-500/20"
              >
                <Sparkles className="h-3 w-3" aria-hidden="true" />
                Recap Plus
              </button>
            )}
            <button
              type="button"
              onClick={handleResetAll}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.04] px-2.5 text-xs font-medium text-zinc-300 transition-colors hover:bg-white/[0.1] hover:text-white"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{session.isSample ? "Upload Your ZIP" : "New Archive"}</span>
            </button>
          </div>
        </div>

        {/* Hero Title & Period Controls */}
        <section className={cn("border-b border-white/[0.08]", mobileTab === "overview" ? "pb-8" : "pb-4 lg:pb-8")}>
          <div className={cn("flex-col gap-6 md:flex-row md:items-end md:justify-between", mobileTab === "overview" ? "flex" : "hidden lg:flex")}>
            <div className="flex items-start gap-4 sm:gap-5">
              <AppleMusicArtwork
                src={heroArtUrl}
                alt={analysis.topAlbums[0]?.albumName || analysis.topArtists[0]?.name || "Apple Music"}
                size="lg"
                resolution={600}
                className="hidden h-20 w-20 rounded-2xl sm:flex sm:h-24 sm:w-24"
              />
              <div>
                <div className="flex flex-wrap items-center gap-2 font-mono text-xs uppercase tracking-[0.15em] text-[#FB5C74]">
                  <span>APPLE MUSIC REPLAY+</span>
                  <span className="text-zinc-600">·</span>
                  <span>
                    {analysis.earliestDate && analysis.latestDate
                      ? `${analysis.earliestDate} → ${analysis.latestDate}`
                      : periodLabel}
                  </span>
                </div>
                <h1 className="mt-2 text-3xl font-bold tracking-[-0.035em] text-white sm:text-4xl lg:text-[42px] lg:leading-[1.08]">
                  {analysis.totalHours.toLocaleString(intlLocale, {
                    minimumFractionDigits: 1,
                    maximumFractionDigits: 1,
                  })}{" "}
                  hours across {analysis.uniqueArtists.toLocaleString(intlLocale)} artists.
                </h1>
                <p className="mt-2 max-w-2xl text-sm leading-6 text-zinc-400">
                  <strong className="font-semibold text-zinc-200">{analysis.archetype.title}</strong> —{" "}
                  {analysis.archetype.tagline}
                </p>
              </div>
            </div>
          </div>

          {/* Period Filter Bar (Vaul sheet on mobile, full pills on desktop) */}
          <div className={cn(mobileTab === "overview" ? "mt-5 lg:mt-6" : "mt-0 lg:mt-6")}>
            <MobileFilterDrawerBar
              platform="apple-music"
              periodLabel={periodLabel}
              summaryText={`${analysis.totalHours.toFixed(1)} hr`}
              locale={locale}
            >
              <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter listening period">
                <button
                  type="button"
                  onClick={() => handleRangeChange("all")}
                  className={cn(
                    "rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors",
                    range === "all"
                      ? "bg-[#FA233B] text-white shadow-sm shadow-[#FA233B]/30"
                      : "border border-white/10 bg-white/[0.03] text-zinc-400 hover:bg-white/[0.08] hover:text-white",
                  )}
                >
                  All time
                </button>
                <button
                  type="button"
                  onClick={() => handleRangeChange("last12Months")}
                  className={cn(
                    "rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors",
                    range === "last12Months"
                      ? "bg-[#FA233B] text-white shadow-sm shadow-[#FA233B]/30"
                      : "border border-white/10 bg-white/[0.03] text-zinc-400 hover:bg-white/[0.08] hover:text-white",
                  )}
                >
                  Last 12m
                </button>
                {availableYears.map((yr) => {
                  const yrRange: AppleMusicAnalysisRange = `year:${yr}`
                  const active = range === yrRange
                  return (
                    <button
                      key={yr}
                      type="button"
                      onClick={() => handleRangeChange(yrRange)}
                      className={cn(
                        "rounded-lg px-2.5 py-1.5 font-mono text-xs font-medium transition-colors",
                        active
                          ? "bg-[#FA233B] text-white shadow-sm shadow-[#FA233B]/30"
                          : "border border-white/10 bg-white/[0.03] text-zinc-400 hover:bg-white/[0.08] hover:text-white",
                      )}
                    >
                      {yr}
                    </button>
                  )
                })}
              </div>
            </MobileFilterDrawerBar>
          </div>
        </section>

        {/* Borderless 4-Column Typographic KPI Strip + Yearly Chronicle (Overview tab) */}
        <MobileTabSection tab="overview" activeTab={mobileTab}>
        <section aria-label="Key Apple Music metrics" className="border-b border-white/[0.08] py-8">
          <div className="grid grid-cols-2 gap-x-6 gap-y-8 divide-white/[0.08] lg:grid-cols-4 lg:gap-x-0 lg:divide-x">
            <div className="lg:pr-6">
              <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-zinc-500">
                Exact Listening Time
              </span>
              <div className="mt-2 font-mono text-3xl font-semibold tracking-[-0.04em] tabular-nums text-white sm:text-4xl">
                {analysis.totalHours.toLocaleString(intlLocale, { minimumFractionDigits: 1, maximumFractionDigits: 1 })} hr
              </div>
              <div className="mt-1.5 text-xs text-zinc-400">
                {analysis.totalDaysEquiv} non-stop days · {analysis.avgDailyMinutes}m / active day
              </div>
            </div>

            <div className="lg:px-7">
              <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-zinc-500">
                Qualified Plays (≥30s)
              </span>
              <div className="mt-2 font-mono text-3xl font-semibold tracking-[-0.04em] tabular-nums text-white sm:text-4xl">
                {analysis.qualifiedPlays.toLocaleString(intlLocale)}
              </div>
              <div className="mt-1.5 text-xs text-zinc-400">
                {analysis.uniqueTracks.toLocaleString(intlLocale)} tracks · {analysis.uniqueAlbums.toLocaleString(intlLocale)} albums
              </div>
            </div>

            <div className="lg:px-7">
              <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-zinc-500">
                Natural Completion
              </span>
              <div className="mt-2 font-mono text-3xl font-semibold tracking-[-0.04em] tabular-nums text-[#FB5C74] sm:text-4xl">
                {analysis.endReasons.naturalEnd.pct}%
              </div>
              <div className="mt-1.5 text-xs text-zinc-400">
                {analysis.endReasons.skippedForward.pct}% skipped forward · {analysis.repeatRatePct}% repeat rate
              </div>
            </div>

            <div className="lg:pl-7">
              <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-zinc-500">
                Longest Streak &amp; Peak
              </span>
              <div className="mt-2 font-mono text-3xl font-semibold tracking-[-0.04em] tabular-nums text-white sm:text-4xl">
                {analysis.longestStreak.days}d
              </div>
              <div className="mt-1.5 text-xs text-zinc-400">
                Peak {getAppleMusicWeekdayName(analysis.peakWeekdayIndex).slice(0, 3)}{" "}
                {formatAppleMusicHourLabel(analysis.peakHour)} · {analysis.nightOwlPct}% late night
              </div>
            </div>
          </div>
        </section>

        {appleOrbitCandidates.length > 0 && (
          <section
            aria-label="Apple Music Artist Circle"
            className="border-b border-white/[0.08] py-10 sm:py-12"
          >
            <OrbitCircleStudio
              id="apple-music-circle"
              platform="apple-music"
              periodLabel={periodLabel}
              heroMetric={`${analysis.totalHours.toLocaleString("en-US", { maximumFractionDigits: 1 })} hr`}
              heroLabel="listening time"
              archetypeTitle={analysis.archetype.title}
              roastLine={roastVerdict}
              candidates={appleOrbitCandidates}
              benchmarkMetrics={appleOrbitBenchmarks}
              locale={locale}
              isPlus={isPlus}
              isSample={Boolean(session.isSample)}
              onRequestPlusUpgrade={(req) => openPlusModal("upgrade", "circle_studio", req)}
            />
          </section>
        )}

        {/* CHAPTER 01: YEARLY HARDWARE-STACKED CHRONICLE */}
        {analysis.yearlyChronicle.length > 0 && (
          <section aria-labelledby="am-ch1-title" className="border-b border-white/[0.08] py-12">
            <div className="mb-7 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <span className="font-mono text-xs text-zinc-500">01 / LIFETIME CHRONICLE &amp; HARDWARE SHIFT</span>
                <h2 id="am-ch1-title" className="mt-2 text-2xl font-semibold tracking-[-0.03em] text-white sm:text-3xl">
                  Your listening eras by year &amp; device
                </h2>
              </div>
              <div className="flex flex-wrap items-center gap-3 text-xs text-zinc-400">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-sm bg-[#FA233B]" /> iPhone
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-sm bg-amber-400" /> HomePod
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-sm bg-sky-400" /> Mac
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-sm bg-zinc-500" /> Other
                </span>
              </div>
            </div>

            <div className="rounded-3xl border border-white/[0.09] bg-white/[0.025] p-5 sm:p-7">
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-5 lg:grid-cols-6">
                {analysis.yearlyChronicle.map((row) => {
                  const pctHeight = Math.max(8, Math.round((row.hours / maxYearHours) * 100))
                  const totalDev = Math.max(0.01, row.iphoneHours + row.homepodHours + row.macHours + row.otherHours)
                  const isSelected = range === `year:${row.year}`
                  return (
                    <button
                      key={row.year}
                      type="button"
                      onClick={() => handleRangeChange(isSelected ? "all" : `year:${row.year}`)}
                      className={cn(
                        "group flex flex-col justify-between rounded-2xl border p-3.5 text-left transition-all",
                        isSelected
                          ? "border-[#FA233B]/60 bg-[#FA233B]/15"
                          : "border-white/[0.07] bg-zinc-950/60 hover:border-white/20 hover:bg-white/[0.05]",
                      )}
                    >
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="font-mono text-sm font-bold text-white">{row.year}</span>
                        <span className="font-mono text-xs font-semibold tabular-nums text-[#FDA4AF]">
                          {row.hours.toFixed(0)}h
                        </span>
                      </div>

                      <div className="my-3 flex h-24 items-end">
                        <div
                          className="flex w-full flex-col-reverse overflow-hidden rounded-lg bg-white/[0.05]"
                          style={{ height: `${pctHeight}%` }}
                        >
                          {row.iphoneHours > 0 && (
                            <div
                              className="w-full bg-[#FA233B]"
                              style={{ height: `${(row.iphoneHours / totalDev) * 100}%` }}
                            />
                          )}
                          {row.homepodHours > 0 && (
                            <div
                              className="w-full bg-amber-400"
                              style={{ height: `${(row.homepodHours / totalDev) * 100}%` }}
                            />
                          )}
                          {row.macHours > 0 && (
                            <div
                              className="w-full bg-sky-400"
                              style={{ height: `${(row.macHours / totalDev) * 100}%` }}
                            />
                          )}
                          {row.otherHours > 0 && (
                            <div
                              className="w-full bg-zinc-500"
                              style={{ height: `${(row.otherHours / totalDev) * 100}%` }}
                            />
                          )}
                        </div>
                      </div>

                      <div className="space-y-0.5">
                        <p className="truncate text-[11px] font-medium text-zinc-200" title={row.topArtist}>
                          #1 {row.topArtist}
                        </p>
                        <p className="font-mono text-[10px] text-zinc-500">
                          {row.activeDays}d · {row.completionPct}% fin
                        </p>
                      </div>
                    </button>
                  )
                })}
              </div>

              {analysis.biggestDay.date ? (
                <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.07] pt-4 text-xs text-zinc-400">
                  <span className="inline-flex items-center gap-1.5">
                    <Calendar className="h-3.5 w-3.5 text-[#FB5C74]" aria-hidden="true" />
                    Biggest single day:{" "}
                    <strong className="font-mono text-zinc-100">{analysis.biggestDay.date}</strong> (
                    {analysis.biggestDay.hours.toFixed(1)} hr · {analysis.biggestDay.plays} plays)
                  </span>
                  <span className="text-[11px] text-zinc-500">Click any year card to filter the entire dashboard</span>
                </div>
              ) : null}
            </div>
          </section>
        )}
        </MobileTabSection>

        {/* CHAPTER 02 & 03: TOP ARTISTS, TRACKS & ALBUM GALLERY (Charts tab) */}
        <MobileTabSection tab="charts" activeTab={mobileTab}>
        <section aria-labelledby="am-ch2-title" className="border-b border-white/[0.08] py-12">
          <div className="mb-8 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <span className="font-mono text-xs text-zinc-500">02 / TOP ARTISTS &amp; TOP TRACKS</span>
              <h2 id="am-ch2-title" className="mt-2 text-2xl font-semibold tracking-[-0.03em] text-white sm:text-3xl">
                Who ruled your library
              </h2>
            </div>
            <p className="text-sm text-zinc-400">
              Click any track cover for an instant 30s Apple Music preview (or open directly in Apple Music).
            </p>
          </div>

          <div className="grid gap-8 lg:grid-cols-2">
            {/* Top Artists */}
            <div className="min-w-0 rounded-3xl border border-white/[0.09] bg-white/[0.025] p-5 sm:p-6">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <h3 className="text-lg font-semibold text-white">
                  Top Artists{" "}
                  <span className="font-mono text-xs font-normal text-zinc-500">
                    ({isPlus ? `Top ${analysis.topArtists.length}` : "Top 10"})
                  </span>
                </h3>
                {isPlus ? (
                  <label className="relative flex items-center">
                    <Search className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-zinc-500" />
                    <input
                      type="search"
                      value={artistQuery}
                      onChange={(e) => setArtistQuery(e.target.value)}
                      placeholder="Search Top 100…"
                      className="h-8 w-44 rounded-lg border border-white/10 bg-zinc-950/80 pl-8 pr-2.5 text-xs text-white placeholder:text-zinc-500 focus:border-[#FA233B]/60 focus:outline-none"
                    />
                  </label>
                ) : null}
              </div>

              <div className="max-h-[620px] space-y-2.5 overflow-y-auto pr-1">
                {filteredArtists.map((artist, idx) => (
                  <div
                    key={artist.name}
                    className="flex items-center gap-3 rounded-2xl border border-white/[0.05] bg-zinc-950/55 px-3 py-2.5 transition-colors hover:border-white/[0.14]"
                  >
                    <span
                      className={cn(
                        "w-6 text-right font-mono text-xs font-bold tabular-nums",
                        idx === 0 ? "text-[#FB5C74]" : "text-zinc-500",
                      )}
                    >
                      {String(idx + 1).padStart(2, "0")}
                    </span>
                    <AppleMusicArtwork
                      src={artist.sampleTrackId ? artworkMap[artist.sampleTrackId] : undefined}
                      alt={artist.name}
                      size="sm"
                      resolution={300}
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-baseline justify-between gap-2">
                        <p className="truncate text-sm font-semibold text-white">{artist.name}</p>
                        <span className="shrink-0 font-mono text-xs font-bold tabular-nums text-zinc-100">
                          {artist.hours.toFixed(1)} hr
                        </span>
                      </div>
                      <div className="mt-1.5 flex items-center gap-2">
                        <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/[0.07]">
                          <div
                            className={cn(
                              "h-full rounded-full",
                              idx === 0
                                ? "bg-gradient-to-r from-[#FA233B] to-[#FB5C74]"
                                : "bg-white/35",
                            )}
                            style={{ width: `${Math.max(4, Math.round((artist.hours / maxArtistHours) * 100))}%` }}
                          />
                        </div>
                        <span className="shrink-0 font-mono text-[10px] text-zinc-500">
                          {artist.plays.toLocaleString(intlLocale)} plays · {artist.sharePct}%
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {!isPlus && analysis.topArtists.length > 10 ? (
                <button
                  type="button"
                  onClick={() =>
                    openPlusModal("upgrade", "top_rankings", {
                      contextHighlight: `${analysis.topArtists.length} ranked artists ready to search`,
                    })
                  }
                  className="mt-4 flex w-full items-center justify-between rounded-2xl border border-amber-400/25 bg-amber-500/[0.08] px-4 py-3 text-left text-xs text-amber-100 transition-colors hover:bg-amber-500/15"
                >
                  <span className="flex items-center gap-2 font-medium">
                    <Lock className="h-3.5 w-3.5 text-amber-300" aria-hidden="true" />
                    Unlock Top 11–{analysis.topArtists.length} Artist Vault + Instant Search
                  </span>
                  <span className="font-mono font-semibold text-amber-300">Recap Plus →</span>
                </button>
              ) : null}
            </div>

            {/* Top Tracks */}
            <div className="min-w-0 rounded-3xl border border-white/[0.09] bg-white/[0.025] p-5 sm:p-6">
              <div className="mb-4 flex items-center justify-between gap-3">
                <h3 className="text-lg font-semibold text-white">Top Tracks</h3>
                <div className="inline-flex rounded-lg border border-white/10 bg-zinc-950/75 p-0.5 text-[11px]">
                  <button
                    type="button"
                    onClick={() => setTrackSort("hours")}
                    className={cn(
                      "rounded-md px-2.5 py-1 font-semibold transition-colors",
                      trackSort === "hours" ? "bg-[#FA233B] text-white" : "text-zinc-400 hover:text-white",
                    )}
                  >
                    By Hours
                  </button>
                  <button
                    type="button"
                    onClick={() => setTrackSort("plays")}
                    className={cn(
                      "rounded-md px-2.5 py-1 font-semibold transition-colors",
                      trackSort === "plays" ? "bg-[#FA233B] text-white" : "text-zinc-400 hover:text-white",
                    )}
                  >
                    By Plays
                  </button>
                </div>
              </div>

              <div className="space-y-2.5">
                {sortedTracks.map((track, idx) => {
                  const rowKey = `top:${track.trackId ?? `${track.artistName}|${track.songName}`}`
                  const { previewTrack, appleMusicUrl } = buildPreviewTrack(
                    rowKey,
                    track.songName,
                    track.artistName,
                    track.trackId,
                  )
                  const isActive = previewPlayer.activeTrack?.key === rowKey
                  return (
                    <div
                      key={`${track.artistName}-${track.songName}-${idx}`}
                      className={cn(
                        "group relative flex items-center gap-3 overflow-hidden rounded-2xl border bg-zinc-950/55 px-3 py-2.5 transition-colors",
                        isActive
                          ? "border-[#FA233B]/55 bg-[#FA233B]/[0.08]"
                          : "border-white/[0.05] hover:border-white/[0.14]",
                      )}
                    >
                      {isActive ? (
                        <div
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-x-0 bottom-0 h-[2px] bg-[#FA233B]/20"
                        >
                          <div
                            className="h-full bg-[#FA233B] transition-all duration-150"
                            style={{ width: `${previewPlayer.progressPct}%` }}
                          />
                        </div>
                      ) : null}
                      <span
                        className={cn(
                          "w-6 text-right font-mono text-xs font-bold tabular-nums",
                          idx === 0 || isActive ? "text-[#FB5C74]" : "text-zinc-500",
                        )}
                      >
                        {String(idx + 1).padStart(2, "0")}
                      </span>
                      <AppleMusicCoverPlayButton
                        src={track.trackId ? artworkMap[track.trackId] : undefined}
                        alt={`${track.songName} — ${track.artistName}`}
                        size="md"
                        previewTrack={previewTrack}
                        isActive={isActive}
                        isPlaying={previewPlayer.isPlaying}
                        isLoading={previewPlayer.isLoading}
                        onToggle={previewPlayer.toggleTrack}
                      />
                      <div className="min-w-0 flex-1">
                        {appleMusicUrl ? (
                          <a
                            href={appleMusicUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex max-w-full items-center gap-1 text-sm font-semibold text-white transition-colors hover:text-[#FDA4AF]"
                            title={`Open ${track.songName} in Apple Music`}
                          >
                            <span className="truncate">{track.songName}</span>
                            <ArrowUpRight
                              className="h-3.5 w-3.5 shrink-0 text-zinc-500 opacity-0 transition-opacity group-hover:opacity-100"
                              aria-hidden="true"
                            />
                          </a>
                        ) : (
                          <p className="truncate text-sm font-semibold text-white">{track.songName}</p>
                        )}
                        <p className="truncate text-xs text-zinc-400">
                          {track.artistName}
                          {track.albumName ? ` · ${track.albumName}` : ""}
                        </p>
                      </div>
                      <div className="shrink-0 text-right">
                        <p className="font-mono text-xs font-bold tabular-nums text-white">
                          {trackSort === "hours" ? `${track.hours.toFixed(1)} hr` : `${track.plays} plays`}
                        </p>
                        <p className="font-mono text-[10px] text-zinc-500">
                          {trackSort === "hours" ? `${track.plays} plays` : `${track.hours.toFixed(1)} hr`} ·{" "}
                          {track.completionPct}%
                        </p>
                      </div>
                    </div>
                  )
                })}
              </div>
              <p className="mt-3 text-[11px] text-zinc-500">
                30s previews provided courtesy of iTunes / Apple Music · Click any title to open in Apple Music.
              </p>
            </div>
          </div>
        </section>

        {/* CHAPTER 03: TOP ALBUMS 600px GALLERY SHELF */}
        {analysis.topAlbums.length > 0 && (
          <section aria-labelledby="am-ch3-title" className="border-b border-white/[0.08] py-12">
            <div className="mb-8 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <span className="font-mono text-xs text-zinc-500">03 / TOP ALBUMS GALLERY</span>
                <h2 id="am-ch3-title" className="mt-2 text-2xl font-semibold tracking-[-0.03em] text-white sm:text-3xl">
                  Your most-spun records
                </h2>
              </div>
              {analysis.topAlbums.length > 8 ? (
                <button
                  type="button"
                  onClick={() => setShowAllAlbums((prev) => !prev)}
                  className="inline-flex w-fit items-center gap-1.5 rounded-xl border border-white/12 bg-white/[0.04] px-3.5 py-1.5 text-xs font-medium text-zinc-200 hover:bg-white/[0.1]"
                >
                  <Disc3 className="h-3.5 w-3.5 text-[#FB5C74]" aria-hidden="true" />
                  <span>{showAllAlbums ? "Show Top 8" : `Show Top ${Math.min(24, analysis.topAlbums.length)} Albums`}</span>
                </button>
              ) : null}
            </div>

            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
              {visibleAlbums.map((album, idx) => {
                const rowKey = `album:${album.trackId ?? `${album.artistName}|${album.albumName}`}`
                const catalogTrackName = album.trackId ? catalogMap[album.trackId]?.trackName : undefined
                const { previewTrack, appleMusicUrl } = buildPreviewTrack(
                  rowKey,
                  catalogTrackName || album.albumName,
                  album.artistName,
                  album.trackId,
                )
                const isActive = previewPlayer.activeTrack?.key === rowKey
                return (
                  <article
                    key={`${album.artistName}-${album.albumName}-${idx}`}
                    className={cn(
                      "group relative overflow-hidden rounded-2xl border p-3 transition-all",
                      isActive
                        ? "border-[#FA233B]/60 bg-[#FA233B]/[0.08]"
                        : "border-white/[0.08] bg-white/[0.025] hover:border-[#FA233B]/35 hover:bg-white/[0.05]",
                    )}
                  >
                    {isActive ? (
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-x-0 bottom-0 h-[2px] bg-[#FA233B]/20"
                      >
                        <div
                          className="h-full bg-[#FA233B] transition-all duration-150"
                          style={{ width: `${previewPlayer.progressPct}%` }}
                        />
                      </div>
                    ) : null}
                    <AppleMusicArtwork
                      src={album.trackId ? artworkMap[album.trackId] : undefined}
                      alt={`${album.albumName} by ${album.artistName}`}
                      size="square"
                      resolution={600}
                      className="transition-transform duration-300 group-hover:scale-[1.02]"
                    >
                      <span className="absolute left-2.5 top-2.5 rounded-lg border border-white/20 bg-black/65 px-2 py-0.5 font-mono text-[11px] font-bold text-white backdrop-blur-md">
                        #{idx + 1}
                      </span>
                      <AppleMusicAlbumPlayButton
                        previewTrack={previewTrack}
                        isActive={isActive}
                        isPlaying={previewPlayer.isPlaying}
                        isLoading={previewPlayer.isLoading}
                        onToggle={previewPlayer.toggleTrack}
                      />
                    </AppleMusicArtwork>
                    {appleMusicUrl ? (
                      <a
                        href={appleMusicUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-3 block truncate text-sm font-semibold text-white transition-colors hover:text-[#FDA4AF]"
                        title={`Open ${album.albumName} in Apple Music`}
                      >
                        {album.albumName}
                      </a>
                    ) : (
                      <h3 className="mt-3 truncate text-sm font-semibold text-white" title={album.albumName}>
                        {album.albumName}
                      </h3>
                    )}
                    <p className="truncate text-xs text-zinc-400" title={album.artistName}>
                      {album.artistName}
                    </p>
                    <p className="mt-1.5 font-mono text-[11px] text-[#FDA4AF]">
                      {album.hours.toFixed(1)} hr · {album.plays} plays
                    </p>
                  </article>
                )
              })}
            </div>
          </section>
        )}

        {/* CHAPTER 04: APPLE-EXCLUSIVE TELEMETRY (Overview tab on mobile) */}
        </MobileTabSection>
        <MobileTabSection tab="overview" activeTab={mobileTab}>
        <section aria-labelledby="am-ch4-title" className="border-b border-white/[0.08] py-12">
          <div className="mb-8">
            <span className="font-mono text-xs text-zinc-500">04 / APPLE-EXCLUSIVE TELEMETRY</span>
            <h2 id="am-ch4-title" className="mt-2 text-2xl font-semibold tracking-[-0.03em] text-white sm:text-3xl">
              Skips, 7×24 clock, HomePod &amp; lyrics obsessions
            </h2>
          </div>

          <div className="grid gap-6 lg:grid-cols-12">
            {/* End Reason Breakdown */}
            <article className="min-w-0 rounded-3xl border border-white/[0.09] bg-white/[0.025] p-6 lg:col-span-6">
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-zinc-500">
                  End Reason Telemetry
                </span>
                <span className="font-mono text-xs text-zinc-400">
                  {analysis.totalEvents.toLocaleString(intlLocale)} events
                </span>
              </div>
              <div className="mt-5 space-y-4">
                {endReasonBars.map((bar) => (
                  <div key={bar.code} className="space-y-1.5">
                    <div className="flex items-baseline justify-between text-xs">
                      <span className="font-medium text-zinc-200">{bar.label}</span>
                      <span className="font-mono tabular-nums text-zinc-400">
                        {bar.count.toLocaleString(intlLocale)} ({bar.pct}%)
                      </span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-white/[0.06]">
                      <div
                        className={cn("h-full rounded-full", bar.color)}
                        style={{ width: `${Math.max(2, Math.min(100, bar.pct))}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </article>

            {/* Most Skipped Tracks */}
            <article className="rounded-3xl border border-white/[0.09] bg-white/[0.025] p-6 lg:col-span-6">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.14em] text-zinc-500">
                  <SkipForward className="h-3.5 w-3.5 text-amber-400" aria-hidden="true" />
                  Most Skipped Tracks
                </span>
                <span className="font-mono text-[11px] text-zinc-500">Forward skip rate</span>
              </div>
              {analysis.mostSkipped.length > 0 ? (
                <div className="mt-4 space-y-2.5">
                  {analysis.mostSkipped.slice(0, 6).map((tr, idx) => {
                    const rowKey = `skip:${tr.trackId ?? `${tr.artistName}|${tr.songName}`}`
                    const { previewTrack, appleMusicUrl } = buildPreviewTrack(
                      rowKey,
                      tr.songName,
                      tr.artistName,
                      tr.trackId,
                    )
                    const isActive = previewPlayer.activeTrack?.key === rowKey
                    return (
                      <div
                        key={`${tr.artistName}-${tr.songName}-${idx}`}
                        className={cn(
                          "flex items-center gap-3 rounded-xl border bg-zinc-950/60 px-3 py-2 transition-colors",
                          isActive ? "border-[#FA233B]/55 bg-[#FA233B]/[0.08]" : "border-white/[0.06]",
                        )}
                      >
                        <AppleMusicCoverPlayButton
                          src={tr.trackId ? artworkMap[tr.trackId] : undefined}
                          alt={tr.songName}
                          size="xs"
                          previewTrack={previewTrack}
                          isActive={isActive}
                          isPlaying={previewPlayer.isPlaying}
                          isLoading={previewPlayer.isLoading}
                          onToggle={previewPlayer.toggleTrack}
                        />
                        <div className="min-w-0 flex-1">
                          {appleMusicUrl ? (
                            <a
                              href={appleMusicUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="block truncate text-xs font-semibold text-white hover:text-[#FDA4AF]"
                            >
                              {tr.songName}
                            </a>
                          ) : (
                            <p className="truncate text-xs font-semibold text-white">{tr.songName}</p>
                          )}
                          <p className="truncate text-[11px] text-zinc-400">{tr.artistName}</p>
                        </div>
                        <div className="shrink-0 text-right font-mono">
                          <p className="text-xs font-bold text-amber-300">{tr.skips} skips</p>
                          <p className="text-[10px] text-zinc-500">{tr.skipRatePct}% skip rate</p>
                        </div>
                      </div>
                    )
                  })}
                </div>
              ) : (
                <p className="mt-6 text-xs text-zinc-500">No forward-skip telemetry recorded in this window.</p>
              )}
            </article>

            {/* 7x24 Local Heatmap & 24h Clock */}
            <article className="min-w-0 rounded-3xl border border-white/[0.09] bg-white/[0.025] p-5 sm:p-6 lg:col-span-12">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-zinc-500">
                    7×24 Local Time Heatmap
                  </span>
                  <h3 className="mt-1 text-lg font-semibold text-white">
                    Peak slot: {getAppleMusicWeekdayName(analysis.peakWeekdayIndex)}{" "}
                    {formatAppleMusicHourLabel(analysis.peakHour)} ({analysis.peakSlotHours} hr)
                  </h3>
                </div>
                <div className="min-h-[28px] font-mono text-xs text-zinc-300">
                  {hoveredSlot ? (
                    <span key="clock-hovered" className="rounded-lg border border-[#FA233B]/40 bg-[#FA233B]/15 px-3 py-1 text-[#FECDD3]">
                      {WEEKDAYS[hoveredSlot.day]} {formatAppleMusicHourLabel(hoveredSlot.hour)}: {hoveredSlot.hours.toFixed(1)} hr
                    </span>
                  ) : (
                    <span key="clock-idle" className="text-zinc-500">
                      <span className="sm:hidden">Tap any hour wedge to inspect exact hours</span>
                      <span className="hidden sm:inline">Hover or focus any cell to inspect exact local hours</span>
                    </span>
                  )}
                </div>
              </div>

              <div className="mt-4 flex items-center justify-between gap-2 sm:hidden">
                <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-zinc-400">
                  24h Rhythm
                </span>
                <div className="inline-flex rounded-lg border border-white/10 bg-black/40 p-0.5 text-[11px] font-semibold">
                  <button
                    type="button"
                    onClick={() => setMobileClockMode("dial")}
                    className={cn(
                      "rounded-md px-2.5 py-1 transition-colors",
                      mobileClockMode === "dial" ? "bg-[#FA233B] text-white" : "text-zinc-400",
                    )}
                  >
                    24h Dial
                  </button>
                  <button
                    type="button"
                    onClick={() => setMobileClockMode("matrix")}
                    className={cn(
                      "rounded-md px-2.5 py-1 transition-colors",
                      mobileClockMode === "matrix" ? "bg-[#FA233B] text-white" : "text-zinc-400",
                    )}
                  >
                    7×24 Grid
                  </button>
                </div>
              </div>

              {mobileClockMode === "dial" && (
                <div className="mt-4 sm:hidden">
                  <PolarRhythmClock
                    slots={analysis.hourlyHours.map((hrs, h) => ({
                      hour: h,
                      value: hrs,
                      formattedValue: `${hrs.toFixed(1)} hr`,
                    }))}
                    peakHour={analysis.peakHour}
                    accentHex="#FA233B"
                    peakSummary={`Peak: ${getAppleMusicWeekdayName(analysis.peakWeekdayIndex).slice(0, 3)} ${formatAppleMusicHourLabel(analysis.peakHour)}`}
                  />
                </div>
              )}

              <div className={cn("mt-5 overflow-x-auto", mobileClockMode === "dial" && "hidden sm:block")}>
                <div className="min-w-[600px] space-y-1.5">
                  <div className="grid grid-cols-[44px_repeat(24,minmax(0,1fr))] gap-1 text-center font-mono text-[10px] text-zinc-500">
                    <span />
                    {Array.from({ length: 24 }, (_, h) => (
                      <span key={h}>{h % 3 === 0 ? `${String(h).padStart(2, "0")}` : ""}</span>
                    ))}
                  </div>
                  {WEEKDAYS.map((day, dIdx) => (
                    <div key={day} className="grid grid-cols-[44px_repeat(24,minmax(0,1fr))] items-center gap-1">
                      <span className="font-mono text-[11px] text-zinc-400">{day}</span>
                      {Array.from({ length: 24 }, (_, hIdx) => {
                        const hrs = analysis.heatmap[dIdx]?.[hIdx] ?? 0
                        const intensity = hrs / maxHeatmapVal
                        return (
                          <button
                            key={hIdx}
                            type="button"
                            aria-label={`${day} ${formatAppleMusicHourLabel(hIdx)}: ${hrs.toFixed(1)} hours`}
                            onMouseEnter={() => setHoveredSlot({ day: dIdx, hour: hIdx, hours: hrs })}
                            onFocus={() => setHoveredSlot({ day: dIdx, hour: hIdx, hours: hrs })}
                            onMouseLeave={() => setHoveredSlot(null)}
                            className={cn(
                              "h-5 rounded-[4px] transition-transform hover:scale-110 focus:outline-none focus:ring-1 focus:ring-[#FB5C74]",
                              heatCellClass(intensity),
                            )}
                          />
                        )
                      })}
                    </div>
                  ))}
                </div>
              </div>

              {/* 24-Hour Listening Clock Bar Strip */}
              <div className="mt-6 border-t border-white/[0.07] pt-5">
                <p className="mb-3 font-mono text-[11px] uppercase tracking-[0.14em] text-zinc-500">
                  24-Hour Listening Clock
                </p>
                <div className="grid h-16 grid-cols-24 items-end gap-1" style={{ gridTemplateColumns: "repeat(24, minmax(0, 1fr))" }}>
                  {analysis.hourlyHours.map((hrs, h) => {
                    const pct = Math.max(6, Math.round((hrs / maxHourlyVal) * 100))
                    const isPeak = h === analysis.peakHour
                    return (
                      <div
                        key={h}
                        title={`${formatAppleMusicHourLabel(h)}: ${hrs.toFixed(1)} hr`}
                        className={cn(
                          "rounded-t-sm transition-all",
                          isPeak ? "bg-[#FA233B]" : "bg-white/20 hover:bg-[#FB5C74]/70",
                        )}
                        style={{ height: `${pct}%` }}
                      />
                    )
                  })}
                </div>
              </div>
            </article>

            {/* Hardware, Siri & Dolby Atmos */}
            <article className="rounded-3xl border border-white/[0.09] bg-white/[0.025] p-6 lg:col-span-6">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.14em] text-zinc-500">
                  <Headphones className="h-3.5 w-3.5 text-[#FB5C74]" aria-hidden="true" />
                  Hardware &amp; Playback Habits
                </span>
                <span className="inline-flex items-center gap-1 rounded-full border border-[#FA233B]/30 bg-[#FA233B]/15 px-2.5 py-0.5 font-mono text-[10px] font-semibold text-[#FECDD3]">
                  <Mic className="h-3 w-3" aria-hidden="true" />
                  Siri {analysis.habits.siriPct}%
                </span>
              </div>

              <div className="mt-4 space-y-3">
                {analysis.devices.slice(0, 5).map((dev, idx) => (
                  <div key={dev.device} className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span className="font-medium text-zinc-200">{dev.label}</span>
                      <span className="font-mono text-zinc-400">
                        {dev.hours.toFixed(1)} hr ({dev.sharePct}%)
                      </span>
                    </div>
                    <div className="h-1.5 overflow-hidden rounded-full bg-white/[0.06]">
                      <div
                        className={cn("h-full rounded-full", idx === 0 ? "bg-[#FA233B]" : "bg-white/35")}
                        style={{ width: `${Math.max(3, Math.min(100, dev.sharePct))}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>

              <div className="mt-5 grid grid-cols-3 gap-2 border-t border-white/[0.07] pt-4 text-center font-mono">
                <div className="rounded-xl bg-zinc-950/70 p-2.5">
                  <p className="text-sm font-bold text-white">{analysis.habits.spatialEvents.toLocaleString(intlLocale)}</p>
                  <p className="mt-0.5 text-[10px] text-zinc-500">Dolby Atmos</p>
                </div>
                <div className="rounded-xl bg-zinc-950/70 p-2.5">
                  <p className="text-sm font-bold text-white">{analysis.habits.shufflePct}%</p>
                  <p className="mt-0.5 text-[10px] text-zinc-500">Shuffle On</p>
                </div>
                <div className="rounded-xl bg-zinc-950/70 p-2.5">
                  <p className="text-sm font-bold text-white">{analysis.habits.offlinePct}%</p>
                  <p className="mt-0.5 text-[10px] text-zinc-500">Offline Play</p>
                </div>
              </div>
            </article>

            {/* Lyrics Obsession (LYRIC_DISPLAY) */}
            <article className="rounded-3xl border border-white/[0.09] bg-white/[0.025] p-6 lg:col-span-6">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.14em] text-zinc-500">
                  <AudioLines className="h-3.5 w-3.5 text-[#FB5C74]" aria-hidden="true" />
                  Lyrics Obsession (LYRIC_DISPLAY)
                </span>
                <span className="font-mono text-xs text-[#FDA4AF]">
                  {analysis.lyrics.totalEvents.toLocaleString(intlLocale)} opens · {analysis.lyrics.totalHours} hr
                </span>
              </div>

              {analysis.lyrics.topSongs.length > 0 ? (
                <div className="mt-4 space-y-2.5">
                  {analysis.lyrics.topSongs.slice(0, 5).map((item, idx) => {
                    const rowKey = `lyric:${item.trackId ?? `${item.artistName}|${item.songName}`}`
                    const { previewTrack, appleMusicUrl } = buildPreviewTrack(
                      rowKey,
                      item.songName,
                      item.artistName,
                      item.trackId,
                    )
                    const isActive = previewPlayer.activeTrack?.key === rowKey
                    return (
                      <div
                        key={`${item.artistName}-${item.songName}-${idx}`}
                        className={cn(
                          "flex items-center gap-3 rounded-xl border bg-zinc-950/60 px-3 py-2 transition-colors",
                          isActive ? "border-[#FA233B]/55 bg-[#FA233B]/[0.08]" : "border-white/[0.06]",
                        )}
                      >
                        <AppleMusicCoverPlayButton
                          src={item.trackId ? artworkMap[item.trackId] : undefined}
                          alt={item.songName}
                          size="xs"
                          previewTrack={previewTrack}
                          isActive={isActive}
                          isPlaying={previewPlayer.isPlaying}
                          isLoading={previewPlayer.isLoading}
                          onToggle={previewPlayer.toggleTrack}
                        />
                        <div className="min-w-0 flex-1">
                          {appleMusicUrl ? (
                            <a
                              href={appleMusicUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="block truncate text-xs font-semibold text-white hover:text-[#FDA4AF]"
                            >
                              {item.songName}
                            </a>
                          ) : (
                            <p className="truncate text-xs font-semibold text-white">{item.songName}</p>
                          )}
                          <p className="truncate text-[11px] text-zinc-400">
                            {item.artistName}
                            {item.peakDateCount > 2 ? ` · peak ${item.peakDateCount}× on ${item.peakDate}` : ""}
                          </p>
                        </div>
                        <span className="shrink-0 font-mono text-xs font-bold text-[#FB5C74]">{item.count}×</span>
                      </div>
                    )
                  })}
                </div>
              ) : (
                <p className="mt-5 text-xs leading-6 text-zinc-500">
                  No LYRIC_DISPLAY events in this window (or uploaded via Daily Tracks CSV without Play Activity.csv).
                </p>
              )}
            </article>

            {/* Forgotten Gems & 12m Genres */}
            {(analysis.forgottenGems.length > 0 || analysis.genres.length > 0) && (
              <>
                <article className="rounded-3xl border border-white/[0.09] bg-white/[0.025] p-6 lg:col-span-7">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-zinc-500">
                      Forgotten Gems · Loved Early, Untouched Recently
                    </span>
                    <span className="font-mono text-[11px] text-zinc-500">Rediscover</span>
                  </div>
                  {analysis.forgottenGems.length > 0 ? (
                    <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
                      {analysis.forgottenGems.slice(0, 6).map((gem, idx) => {
                        const rowKey = `gem:${gem.trackId ?? `${gem.artistName}|${gem.songName}`}`
                        const { previewTrack, appleMusicUrl } = buildPreviewTrack(
                          rowKey,
                          gem.songName,
                          gem.artistName,
                          gem.trackId,
                        )
                        const isActive = previewPlayer.activeTrack?.key === rowKey
                        return (
                          <div
                            key={`${gem.artistName}-${gem.songName}-${idx}`}
                            className={cn(
                              "flex items-center gap-3 rounded-xl border bg-zinc-950/60 p-2.5 transition-colors",
                              isActive ? "border-[#FA233B]/55 bg-[#FA233B]/[0.08]" : "border-white/[0.06]",
                            )}
                          >
                            <AppleMusicCoverPlayButton
                              src={gem.trackId ? artworkMap[gem.trackId] : undefined}
                              alt={gem.songName}
                              size="xs"
                              previewTrack={previewTrack}
                              isActive={isActive}
                              isPlaying={previewPlayer.isPlaying}
                              isLoading={previewPlayer.isLoading}
                              onToggle={previewPlayer.toggleTrack}
                            />
                            <div className="min-w-0 flex-1">
                              {appleMusicUrl ? (
                                <a
                                  href={appleMusicUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="block truncate text-xs font-semibold text-white hover:text-[#FDA4AF]"
                                >
                                  {gem.songName}
                                </a>
                              ) : (
                                <p className="truncate text-xs font-semibold text-white">{gem.songName}</p>
                              )}
                              <p className="truncate text-[11px] text-zinc-400">{gem.artistName}</p>
                              <p className="font-mono text-[10px] text-zinc-500">
                                {gem.earlyPlays} plays · last {gem.lastPlayedDate}
                              </p>
                            </div>
                          </div>
                        )
                      })}
                    </div>
                  ) : (
                    <p className="mt-5 text-xs text-zinc-500">Needs multi-year listening history to detect forgotten gems.</p>
                  )}
                </article>

                <article className="rounded-3xl border border-white/[0.09] bg-white/[0.025] p-6 lg:col-span-5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-zinc-500">
                      Recent Genres &amp; Favorites
                    </span>
                    {analysis.favorites.length > 0 ? (
                      <span className="inline-flex items-center gap-1 font-mono text-[11px] text-[#FDA4AF]">
                        <Heart className="h-3 w-3 fill-current" aria-hidden="true" />
                        {analysis.favorites.length} liked
                      </span>
                    ) : null}
                  </div>
                  {analysis.genres.length > 0 ? (
                    <div className="mt-4 space-y-2.5">
                      {analysis.genres.slice(0, 6).map((g, idx) => {
                        const topG = analysis.genres[0]?.hours || 1
                        return (
                          <div key={g.genre} className="space-y-1">
                            <div className="flex justify-between text-xs">
                              <span className="font-medium text-zinc-200">{g.genre}</span>
                              <span className="font-mono text-zinc-400">{g.hours.toFixed(1)} hr</span>
                            </div>
                            <div className="h-1.5 overflow-hidden rounded-full bg-white/[0.06]">
                              <div
                                className={cn("h-full rounded-full", idx === 0 ? "bg-[#FA233B]" : "bg-white/30")}
                                style={{ width: `${Math.max(5, Math.round((g.hours / topG) * 100))}%` }}
                              />
                            </div>
                          </div>
                        )
                      })}
                    </div>
                  ) : (
                    <p className="mt-5 text-xs text-zinc-500">
                      Genre tags appear when Container Details.csv is included inside your full Apple Privacy ZIP.
                    </p>
                  )}
                </article>
              </>
            )}
          </div>
        </section>

        <MobileOverviewBridge
          platform="apple-music"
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

        {/* CHAPTER 05 + AI ROAST (Roast tab on mobile) */}
        <MobileTabSection tab="roast" activeTab={mobileTab}>
        {roi ? (
          <section aria-labelledby="am-ch5-title" className="border-b border-white/[0.08] py-12">
            <div className="mb-8 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <span className="inline-flex items-center gap-1.5 font-mono text-xs text-[#FB5C74]">
                  <ReceiptText className="h-3.5 w-3.5" aria-hidden="true" />
                  05 / SUBSCRIPTION ROI &amp; DIRECT-TO-ARTIST PAYOUTS
                </span>
                <h2 id="am-ch5-title" className="mt-2 text-2xl font-semibold tracking-[-0.03em] text-white sm:text-3xl">
                  You paid{" "}
                  <span className="font-mono text-[#FB5C74]">
                    {formatCurrencyAmount(roi.avgCostPerHour, roi.currency)} / hour
                  </span>{" "}
                  for Apple Music
                </h2>
              </div>
              <span className="inline-flex w-fit items-center gap-1.5 rounded-full border border-emerald-400/25 bg-emerald-500/10 px-3 py-1 text-[11px] font-medium text-emerald-200">
                <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                AppleMusic plans only · billing &amp; iCloud ignored
              </span>
            </div>

            <div className="grid gap-6 lg:grid-cols-12">
              <div className="min-w-0 space-y-4 rounded-3xl border border-[#FA233B]/25 bg-gradient-to-br from-[#FA233B]/[0.1] via-zinc-950/90 to-zinc-950 p-6 lg:col-span-5">
                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-2xl border border-white/[0.08] bg-zinc-950/75 p-4">
                    <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-zinc-500">Total Paid</p>
                    <p className="mt-1 font-mono text-2xl font-bold text-white">
                      {formatCurrencyAmount(roi.totalSpend, roi.currency, 0)}
                    </p>
                    <p className="mt-0.5 text-[11px] text-zinc-400">{roi.paidMonths} billed months</p>
                  </div>
                  <div className="rounded-2xl border border-white/[0.08] bg-zinc-950/75 p-4">
                    <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-zinc-500">Cost / Play</p>
                    <p className="mt-1 font-mono text-2xl font-bold text-[#FDA4AF]">
                      {formatCurrencyAmount(roi.avgCostPerPlay, roi.currency, 3)}
                    </p>
                    <p className="mt-0.5 text-[11px] text-zinc-400">since {roi.firstDate}</p>
                  </div>
                </div>

                {roi.bestYear && roi.worstYear ? (
                  <div className="grid grid-cols-2 gap-3 text-xs">
                    <div className="rounded-2xl border border-emerald-400/25 bg-emerald-500/[0.08] p-3.5">
                      <p className="font-mono text-[10px] uppercase text-emerald-300">Best Value Year</p>
                      <p className="mt-1 font-mono text-lg font-bold text-white">
                        {roi.bestYear.year} · {formatCurrencyAmount(roi.bestYear.costPerHour, roi.currency)}/h
                      </p>
                      <p className="text-[11px] text-emerald-200/80">{roi.bestYear.hours.toFixed(0)} hr listened</p>
                    </div>
                    <div className="rounded-2xl border border-amber-400/25 bg-amber-500/[0.08] p-3.5">
                      <p className="font-mono text-[10px] uppercase text-amber-300">Priciest Year</p>
                      <p className="mt-1 font-mono text-lg font-bold text-white">
                        {roi.worstYear.year} · {formatCurrencyAmount(roi.worstYear.costPerHour, roi.currency)}/h
                      </p>
                      <p className="text-[11px] text-amber-200/80">{roi.worstYear.hours.toFixed(0)} hr listened</p>
                    </div>
                  </div>
                ) : null}

                {roi.priceMilestones.length > 0 ? (
                  <div className="border-t border-white/[0.08] pt-4">
                    <p className="mb-2.5 font-mono text-[10px] uppercase tracking-[0.14em] text-zinc-400">
                      Plan &amp; Price Milestones
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {roi.priceMilestones.map((m, idx) => (
                        <span
                          key={`${m.date}-${idx}`}
                          className="rounded-lg border border-white/10 bg-zinc-950/80 px-2.5 py-1 font-mono text-[11px] text-zinc-200"
                        >
                          {m.date.slice(0, 7)} · {m.label} ({formatCurrencyAmount(m.price, roi.currency)})
                        </span>
                      ))}
                    </div>
                  </div>
                ) : null}
              </div>

              {/* Direct-to-Artist Payout Split */}
              <div className="rounded-3xl border border-white/[0.09] bg-white/[0.025] p-6 lg:col-span-7">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <div>
                    <h3 className="text-base font-semibold text-white">If your subscription paid artists directly</h3>
                    <p className="mt-0.5 text-xs text-zinc-400">
                      User-centric payout simulation: {formatCurrencyAmount(roi.totalSpend, roi.currency, 0)} distributed by exact listening hours.
                    </p>
                  </div>
                </div>

                <div className="mt-4 space-y-2.5">
                  {roi.artistPayouts.slice(0, 6).map((item, idx) => (
                    <div
                      key={item.name}
                      className="flex items-center gap-3 rounded-2xl border border-white/[0.06] bg-zinc-950/60 px-3.5 py-2.5"
                    >
                      <span className="w-5 font-mono text-xs text-zinc-500">0{idx + 1}</span>
                      <AppleMusicArtwork
                        src={item.sampleTrackId ? artworkMap[item.sampleTrackId] : undefined}
                        alt={item.name}
                        size="xs"
                        resolution={300}
                      />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-white">{item.name}</p>
                        <p className="font-mono text-[11px] text-zinc-500">{item.sharePct}% of listening hours</p>
                      </div>
                      <span className="shrink-0 font-mono text-sm font-bold text-[#FB5C74]">
                        {formatCurrencyAmount(item.payout, roi.currency)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </section>
        ) : null}

        {/* CHAPTER 06: AI ROAST, SHARE CARD STUDIO & CSV EXPORT */}
        <section id="apple-music-roast" className="border-b border-white/[0.08] py-12">
          <div className="mb-8">
            <span className="font-mono text-xs text-zinc-500">
              {roi ? "06" : "05"} / AI ROAST, DNA CARD &amp; STORY VIDEO
            </span>
            <h2 className="mt-2 text-2xl font-semibold tracking-[-0.03em] text-white sm:text-3xl">
              Roast your taste &amp; export an album-collage DNA card
            </h2>
          </div>

          <AiRoastCard
            summary={roastSummary}
            datasetKey={`apple-music:${periodLabel}:${analysis.totalHours}:${analysis.qualifiedPlays}`}
            locale={locale}
            isPlus={isPlus}
            isSample={session.isSample}
            autoTriggerSignal={mobileTab === "roast" || mobileRoastPrefetch}
            receiptModel={shareCardModel}
            onOpenPlusModal={(view, req) => openPlusModal(view ?? "upgrade", "ai_roast", req)}
            onVerdictReady={(v) => setRoastVerdict(v)}
            onPreviewChange={setRoastPreviewState}
            onApplyToReceipt={(v) => {
              setRoastVerdict(v)
              setRequestedCardTemplate("receipt")
              jumpToSection("apple-music-dna-studio")
            }}
            onDownloadCsv={() => jumpToSection("apple-music-csv-export")}
          />
        </section>
        </MobileTabSection>

        {/* SHARE CARD STUDIO & CSV EXPORT (Studio tab on mobile) */}
        <MobileTabSection tab="studio" activeTab={mobileTab}>
        <section className="border-b border-white/[0.08] py-10 sm:py-12">
          <div id="apple-music-dna-studio" className="space-y-3">
            {roi ? (
              <div className="flex justify-end">
                <button
                  type="button"
                  aria-pressed={showCostOnCard}
                  onClick={() => setShowCostOnCard((prev) => !prev)}
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors",
                    showCostOnCard
                      ? "border-[#FA233B]/45 bg-[#FA233B]/[0.14] text-[#FECDD3]"
                      : "border-white/10 bg-white/[0.03] text-zinc-400 hover:text-white",
                  )}
                >
                  {showCostOnCard ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
                  <span>{showCostOnCard ? "Showing Cost/Hour on card" : "Cost/Hour hidden on card"}</span>
                </button>
              </div>
            ) : null}

            <ShareCardStudio
              model={shareCardModel}
              heading="Apple Music DNA Share Card Studio"
              description="Export a free DNA Poster card or unlock watermark-free Ticket, Album Cover, and Thermal Receipt templates with your real 4-album artwork collage."
              defaultFilename={APPLE_MUSIC_SHARE_CARD_FILENAME}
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
              platform="apple-music"
              baseUrl={publicShareUrl}
              locale={locale}
              archetypeTitle={analysis.archetype.title}
              isSample={session.isSample}
            />
          </div>
        </section>

        {/* CSV Export */}
        <section id="apple-music-csv-export" className="pt-12">
          <DataExportCard
            platform="apple-music"
            locale={locale}
            periodLabel={periodLabel}
            isPlus={isPlus}
            isSample={session.isSample}
            summaryPreview={summaryPreview}
            historyPreview={historyPreview}
            onDownloadSummary={() => downloadAppleMusicCsv(analysis, periodLabel)}
            onDownloadHistory={() => downloadAppleMusicHistoryCsv(session.dataset.plays, periodLabel)}
            onRequestPlusUpgrade={(req) => openPlusModal("upgrade", "csv_export", req)}
          />
        </section>
        </MobileTabSection>

        <MobileDashboardTabBar
          platform="apple-music"
          activeTab={mobileTab}
          onTabChange={setMobileTab}
          locale={locale}
          isSample={session.isSample}
        />

        <AppleMusicStoryDialog
          open={storyOpen}
          onClose={() => setStoryOpen(false)}
          onJumpToDnaCard={() => jumpToSection("apple-music-dna-studio")}
          analysis={analysis}
          artworkMap={artworkMap}
          locale={locale}
          isPlus={isPlus}
          isSample={session.isSample}
          roastVerdict={roastVerdict}
          onRequestPlusUpgrade={(req) => openPlusModal("upgrade", "story_video", req)}
        />

        <AppleMusicPreviewDock
          activeTrack={previewPlayer.activeTrack}
          isPlaying={previewPlayer.isPlaying}
          isLoading={previewPlayer.isLoading}
          currentTime={previewPlayer.currentTime}
          duration={previewPlayer.duration}
          progressPct={previewPlayer.progressPct}
          error={previewPlayer.error}
          onToggle={previewPlayer.toggleTrack}
          onSeek={previewPlayer.seek}
          onClose={previewPlayer.stop}
          hideOnMobile={mobileTab === "studio"}
        />

        <RecapPlusModal
          open={plusModal.open}
          onClose={() => setPlusModal((prev) => ({ ...prev, open: false }))}
          platform="apple-music"
          returnPath={localizeAppleMusicPath(locale)}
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
              await savePendingDataset("apple-music", session)
            }
          }}
          onJumpSection={(sec) => {
            if (sec === "ai_roast") jumpToSection("apple-music-roast")
            else if (sec === "dna") jumpToSection("apple-music-dna-studio")
            else if (sec === "csv") jumpToSection("apple-music-csv-export")
            else if (sec === "video") setStoryOpen(true)
          }}
        />
      </div>
    </div>
  )
}

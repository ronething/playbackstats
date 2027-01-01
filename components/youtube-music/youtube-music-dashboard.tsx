"use client"

import { useMemo, useState, useSyncExternalStore } from "react"
import Link from "next/link"
import { ArrowUpRight, Image as ImageIcon, Lock, Play, RotateCcw, Search, Sparkles, Unlock } from "lucide-react"

import CopyDesktopLinkButton from "@/components/copy-desktop-link-button"
import AiRoastCard from "@/components/dashboard/ai-roast-card"
import CreatorsAndReplays from "@/components/dashboard/creators-and-replays"
import DataExportCard from "@/components/dashboard/data-export-card"
import MonthlyChronicle from "@/components/dashboard/monthly-chronicle"
import SignatureMoments from "@/components/dashboard/signature-moments"
import SocialShareBar from "@/components/dashboard/social-share-bar"
import StatsOverview from "@/components/dashboard/stats-overview"
import StoryRecapDialog from "@/components/dashboard/story-recap-dialog"
import StoryVideoExportControls from "@/components/dashboard/story-video-export-controls"
import ViewingClock from "@/components/dashboard/viewing-clock"
import {
  MobileDashboardTabBar,
  MobileFilterDrawerBar,
  MobileOverviewBridge,
  MobileTabSection,
  type MobileDashboardTab,
  type MobileRoastPreviewState,
} from "@/components/mobile/mobile-dashboard-shell"
import RecapPlusModal, { type RecapPlusModalView } from "@/components/recap-plus-modal"
import OrbitCircleStudio from "@/components/orbit-circle-studio"
import ShareCardStudio from "@/components/share-card-studio"
import { Button } from "@/components/ui/button"
import { trackEvent } from "@/lib/analytics"
import {
  downloadYoutubeCsv,
  downloadYoutubeHistoryCsv,
  getYoutubeHistoryPreview,
  getYoutubeSummaryPreview,
} from "@/lib/csv-export"
import { localizeHome, type Locale } from "@/lib/i18n"
import {
  getPlusStatusSnapshot,
  savePendingDataset,
  subscribePlusStatus,
} from "@/lib/recap-plus-client"
import { getRecapPlusCopy, type PlusFeatureSource, type PlusUpgradeRequest } from "@/lib/recap-plus-i18n"
import type { RoastSummaryInput } from "@/lib/roast-schema"
import { scrollToTargetAndFocus } from "@/lib/scroll-to-target"
import type { ShareCardTemplate } from "@/lib/share-card-canvas"
import {
  analyzeYoutubeDataset,
  formatYoutubeRangeLabel,
  getYoutubeMusicAvailableYears,
  type YoutubeAdvancedStats,
  type YoutubeAnalysisRange,
  type YoutubeChannelCount,
  type YoutubeStats,
} from "@/lib/youtube-analysis"
import type { InMemoryYoutubeSession, PersistedYoutubeSession } from "@/lib/youtube-dataset-store"
import { getYoutubeMusicContent, localizeYoutubeMusicPath } from "@/lib/youtube-music-i18n"
import {
  YOUTUBE_MUSIC_SHARE_CARD_FILENAME,
  buildYoutubeMusicShareCardModel,
} from "@/lib/youtube-music-share-card"

interface YoutubeMusicDashboardProps {
  session: InMemoryYoutubeSession
  initialRange?: YoutubeAnalysisRange
  locale?: Locale
  onReset: () => void
}

function formatMonthYearRange(oldestDate: string, newestDate: string, intlLocale: string): string {
  const formatter = new Intl.DateTimeFormat(intlLocale, { month: "short", year: "numeric" })
  const start = formatter.format(new Date(oldestDate))
  const end = formatter.format(new Date(newestDate))
  return start === end ? start : `${start} – ${end}`
}

function buildMusicHeadline(
  stats: YoutubeStats,
  advancedStats: YoutubeAdvancedStats | null,
  channelCounts: YoutubeChannelCount[],
  intlLocale: string,
): string {
  const total = stats.totalVideos.toLocaleString(intlLocale)
  const topArtist = channelCounts[0]
  if (topArtist && advancedStats && advancedStats.topChannelPercentage >= 22) {
    return `${total} music plays, built around ${topArtist.name}.`
  }
  if (advancedStats && advancedStats.nightOwlScore >= 38) {
    return `${total} music plays, mostly after dark.`
  }
  if (advancedStats && advancedStats.weekendRatio >= 1.35) {
    return `${total} music plays, turned up for the weekend.`
  }
  return `${total} music plays across ${stats.uniqueChannels.toLocaleString(intlLocale)} artists.`
}

function syncPeriodParam(range: YoutubeAnalysisRange): void {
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

export default function YoutubeMusicDashboard({
  session,
  initialRange = "all",
  locale = "en",
  onReset,
}: YoutubeMusicDashboardProps) {
  const copy = getYoutubeMusicContent(locale).dashboard
  const plusCopy = getRecapPlusCopy(locale)
  const intlLocale =
    locale === "de" ? "de-DE" : locale === "fr" ? "fr-FR" : locale === "es" ? "es-ES" : locale === "ja" ? "ja-JP" : "en-US"

  const availableYears = useMemo(() => getYoutubeMusicAvailableYears(session.dataset), [session.dataset])
  const [range, setRange] = useState<YoutubeAnalysisRange>(initialRange)
  const [prevInitialRange, setPrevInitialRange] = useState<YoutubeAnalysisRange>(initialRange)
  if (initialRange !== prevInitialRange) {
    setPrevInitialRange(initialRange)
    setRange(initialRange)
  }
  const [storyOpen, setStoryOpen] = useState(false)
  const [mobileTab, setMobileTab] = useState<MobileDashboardTab>("overview")
  const [mobileRoastPrefetch, setMobileRoastPrefetch] = useState(false)
  const [roastPreviewState, setRoastPreviewState] = useState<MobileRoastPreviewState>({
    preview: null,
    loading: false,
  })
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

  const filtered = useMemo(
    () =>
      analyzeYoutubeDataset(session.dataset, {
        range,
        onlyYoutubeMusic: true,
        normalizeMusicArtists: true,
        excludeAdsAndNonVideo: true,
      }),
    [session.dataset, range],
  )

  const data = filtered.data
  const periodLabel = formatYoutubeRangeLabel(range)

  const handleRangeChange = (nextRange: YoutubeAnalysisRange) => {
    setRange(nextRange)
    syncPeriodParam(nextRange)
    trackEvent("youtube_music_period_change", { period: nextRange, locale })
  }

  const shareCardModel = useMemo(() => {
    if (!data) return null
    return buildYoutubeMusicShareCardModel({
      stats: data.stats,
      advancedStats: data.advancedStats,
      channelCounts: data.channelCounts,
      hourlyViews: data.hourlyViews,
      topVideos: data.topVideos,
      periodLabel: periodLabel === "All time" ? undefined : periodLabel,
    })
  }, [data, periodLabel])

  const roastSummary = useMemo<RoastSummaryInput | null>(() => {
    if (!data) return null
    const peakHour = data.advancedStats?.peakHour ?? 22
    return {
      platform: "youtube-music",
      locale,
      periodLabel,
      totalEvents: data.stats.totalVideos,
      uniqueCreators: data.stats.uniqueChannels,
      dailyAverage: Number(
        (data.stats.totalVideos / Math.max(1, data.stats.daysDifference)).toFixed(1),
      ),
      nightOwlScore: data.advancedStats?.nightOwlScore,
      peakHourLabel: `${String(peakHour).padStart(2, "0")}:00`,
      favoriteDay: data.advancedStats?.favoriteDay ?? "Friday",
      longestStreak: data.advancedStats?.longestStreak ?? 1,
      busiestDay: data.advancedStats?.maxDailyDate
        ? {
            date: data.advancedStats.maxDailyDate,
            metric: `${data.advancedStats.maxDailyViews} plays`,
            highlight: data.advancedStats.maxDailyTopChannel,
          }
        : undefined,
      topCreators: data.channelCounts.slice(0, 10).map((artist) => ({
        name: artist.name.slice(0, 80),
        metric: `${artist.count} plays`,
      })),
      topRepeats: data.topVideos.slice(0, 6).map((track) => ({
        title: track.title.slice(0, 110),
        creator: track.channel?.slice(0, 80),
        plays: track.count,
      })),
    }
  }, [data, locale, periodLabel])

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

  const handleBeforeCheckout = async () => {
    const persisted: PersistedYoutubeSession = {
      dataset: session.dataset,
      inputFormat: session.inputFormat,
      locale,
      isSample: session.isSample,
    }
    await savePendingDataset("youtube-music", persisted)
  }

  const summaryPreview = useMemo(() => (data ? getYoutubeSummaryPreview(data) : null), [data])
  const historyPreview = useMemo(
    () => getYoutubeHistoryPreview(filtered.retainedRecords),
    [filtered.retainedRecords],
  )
  const ytmOrbitCandidates = useMemo(
    () =>
      (data?.channelCounts ?? [])
        .filter((artist) => artist.name.trim() && artist.count > 0)
        .slice(0, 50)
        .map((artist) => ({
          key: artist.channelId || artist.name,
          name: artist.name.trim(),
          metricLabel: `${artist.count.toLocaleString("en-US")} plays`,
          channelId: artist.channelId,
          externalUrl: artist.channelUrl,
        })),
    [data?.channelCounts],
  )
  const ytmOrbitBenchmarks = useMemo(
    () => ({
      nightOwlPct: data?.advancedStats?.nightOwlScore,
      dailyAverage: data?.advancedStats?.dailyAverage,
      longestStreak: data?.advancedStats?.longestStreak,
    }),
    [
      data?.advancedStats?.nightOwlScore,
      data?.advancedStats?.dailyAverage,
      data?.advancedStats?.longestStreak,
    ],
  )

  if (!data || !shareCardModel || !roastSummary) {
    return (
      <div className="rounded-3xl border border-white/10 bg-white/[0.03] p-8 text-center">
        <p className="text-base font-semibold text-white">No YouTube Music plays in this period.</p>
        <div className="mt-4 flex justify-center gap-3">
          <Button type="button" onClick={() => handleRangeChange("all")} className="bg-white text-zinc-950">
            Show {copy.periodAll}
          </Button>
          <Button type="button" variant="outline" onClick={onReset} className="border-white/15 text-zinc-200">
            {copy.uploadAnother}
          </Button>
        </div>
      </div>
    )
  }

  const dateRangeLabel = formatMonthYearRange(data.stats.oldestDate, data.stats.newestDate, intlLocale)
  const headline = buildMusicHeadline(data.stats, data.advancedStats, data.channelCounts, intlLocale)
  const youtubeMusicPath = localizeYoutubeMusicPath(locale)
  const canonicalUrl = `https://playbackstats.com${youtubeMusicPath}`
  const returnParams = new URLSearchParams()
  if (session.isSample) returnParams.set("sample", "1")
  if (range === "last12Months") {
    returnParams.set("period", "last12Months")
  } else if (range !== "all") {
    returnParams.set("period", range.replace("year:", ""))
  }
  const returnQuery = returnParams.toString()
  const youtubeMusicReturnPath = returnQuery ? `${youtubeMusicPath}?${returnQuery}` : youtubeMusicPath

  return (
    <div className="space-y-10 pb-20">
      {session.isSample && (
        <div
          role="region"
          aria-label={copy.sampleTitle}
          className="flex flex-col gap-3 rounded-2xl border border-rose-400/25 bg-rose-500/[0.08] px-4 py-3.5 text-sm text-zinc-200 sm:flex-row sm:items-center sm:justify-between"
        >
          <p className="min-w-0 leading-6">
            <strong className="font-semibold text-white">{copy.sampleTitle}</strong>
            <span className="text-zinc-300">{copy.sampleBody}</span>
          </p>
          <div className="flex shrink-0 flex-wrap items-center gap-2">
            <CopyDesktopLinkButton
              url={canonicalUrl}
              label={copy.copyDesktop}
              copiedLabel={copy.copiedDesktop}
              surface="youtube_music_sample_banner"
            />
            <Button
              type="button"
              size="sm"
              onClick={onReset}
              className="h-9 rounded-xl bg-rose-500 px-3.5 text-xs font-semibold text-white hover:bg-rose-400"
            >
              {copy.uploadCta}
            </Button>
          </div>
        </div>
      )}

      {/* Editorial Header + Period Pills */}
      <div className={`border-b border-white/[0.08] ${mobileTab === "overview" ? "space-y-6 pb-8" : "space-y-0 pb-4 lg:space-y-6 lg:pb-8"}`}>
        <div className={`${mobileTab === "overview" ? "flex" : "hidden lg:flex"} flex-wrap items-center justify-between gap-3`}>
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-rose-400/30 bg-rose-500/15 px-3 py-1 font-mono text-[11px] font-medium text-rose-200">
              YOUTUBE MUSIC · {periodLabel.toUpperCase()}
            </span>
            <span className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 font-mono text-[11px] text-zinc-400">
              {dateRangeLabel}
            </span>
            <span className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-[11px] text-zinc-400">
              {copy.topicCleanedNote}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => openPlusModal(isPlus ? "status" : "upgrade", "general")}
              className={`inline-flex h-8 items-center gap-1.5 rounded-full border px-3 text-xs font-medium transition-colors ${
                isPlus
                  ? "border-amber-300/35 bg-amber-400/15 text-amber-200"
                  : "border-white/10 bg-white/[0.04] text-zinc-300 hover:bg-white/[0.08] hover:text-white"
              }`}
            >
              {isPlus ? <Unlock className="h-3 w-3" /> : <Lock className="h-3 w-3 text-amber-300" />}
              <span>{isPlus ? plusCopy.badgeActive : plusCopy.badgeIdle}</span>
            </button>

            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={onReset}
              className="h-8 rounded-full border-white/10 bg-white/[0.04] px-3 text-xs text-zinc-300 hover:bg-white/[0.08] hover:text-white"
            >
              <RotateCcw className="mr-1.5 h-3 w-3" aria-hidden="true" />
              {copy.uploadAnother}
            </Button>
          </div>
        </div>

        <div className={`${mobileTab === "overview" ? "flex" : "hidden lg:flex"} flex-col gap-5 lg:flex-row lg:items-end lg:justify-between`}>
          <div className="max-w-3xl">
            <h1 className="text-balance text-3xl font-bold tracking-[-0.04em] text-white sm:text-4xl lg:text-5xl">
              {headline}
            </h1>
            <p className="mt-3 text-sm leading-6 text-zinc-400 sm:text-base">
              Calculated locally from verified YouTube Music play events in Google Takeout — with trailing
              &ldquo;- Topic&rdquo; artist channels merged cleanly.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Button
              type="button"
              onClick={() => setStoryOpen(true)}
              className="h-10 rounded-xl bg-white px-4 text-sm font-semibold text-zinc-950 hover:bg-zinc-200"
            >
              <Play className="mr-1.5 h-3.5 w-3.5 fill-current" aria-hidden="true" />
              {copy.playStory}
            </Button>
            <a
              href="#deep-rankings-vault"
              onClick={(event) => {
                event.preventDefault()
                trackEvent("hero_rankings_jump", {
                  platform: "youtube-music",
                  locale,
                  is_sample: Boolean(session.isSample),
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
              className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-amber-300/30 bg-amber-400/10 px-4 text-sm font-medium text-amber-100 transition-colors hover:border-amber-300/50 hover:bg-amber-400/20"
            >
              <Search className="h-4 w-4 text-amber-300" aria-hidden="true" />
              <span>Top 100 &amp; Search</span>
            </a>
            <a
              href="#youtube-music-dna"
              onClick={(event) => {
                if (window.innerWidth < 1024) {
                  event.preventDefault()
                  setMobileTab("studio")
                  requestAnimationFrame(() => {
                    document.getElementById("youtube-music-dna")?.scrollIntoView({ behavior: "smooth" })
                  })
                }
              }}
              className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-white/12 bg-white/[0.04] px-4 text-sm font-medium text-zinc-200 transition-colors hover:bg-white/[0.09] hover:text-white"
            >
              <ImageIcon className="h-4 w-4 text-rose-300" aria-hidden="true" />
              <span>DNA Card</span>
            </a>
            {!session.isSample && session.dataset.summary.totalRecords > session.dataset.summary.youtubeMusicCount && (
              <Link
                href={localizeHome(locale)}
                className="inline-flex h-10 items-center gap-1 rounded-xl border border-white/10 px-3.5 text-xs font-medium text-zinc-400 hover:bg-white/[0.06] hover:text-white"
              >
                <span>{copy.switchToYoutube}</span>
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            )}
          </div>
        </div>

        {/* Period Filter Pills */}
        <MobileFilterDrawerBar
          platform="youtube-music"
          periodLabel={periodLabel}
          summaryText={dateRangeLabel}
          locale={locale}
        >
        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Time period filter">
          <button
            type="button"
            onClick={() => handleRangeChange("all")}
            className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
              range === "all"
                ? "bg-white text-zinc-950"
                : "border border-white/10 bg-white/[0.03] text-zinc-400 hover:bg-white/[0.08] hover:text-white"
            }`}
          >
            {copy.periodAll}
          </button>
          <button
            type="button"
            onClick={() => handleRangeChange("last12Months")}
            className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
              range === "last12Months"
                ? "bg-white text-zinc-950"
                : "border border-white/10 bg-white/[0.03] text-zinc-400 hover:bg-white/[0.08] hover:text-white"
            }`}
          >
            {copy.periodLast12}
          </button>
          {availableYears.slice(0, 8).map((year) => {
            const yearRange: YoutubeAnalysisRange = `year:${year}`
            return (
              <button
                key={year}
                type="button"
                onClick={() => handleRangeChange(yearRange)}
                className={`rounded-full px-3.5 py-1.5 font-mono text-xs font-semibold transition-colors ${
                  range === yearRange
                    ? "bg-rose-500 text-white"
                    : "border border-white/10 bg-white/[0.03] text-zinc-400 hover:bg-white/[0.08] hover:text-white"
                }`}
              >
                {year}
              </button>
            )
          })}
        </div>
        </MobileFilterDrawerBar>
      </div>

      <MobileTabSection tab="overview" activeTab={mobileTab}>
        <StatsOverview
          stats={data.stats}
          activeDays={data.advancedStats?.activeDays}
          comparison={data.comparison}
          variant="youtube-music"
        />
        {ytmOrbitCandidates.length > 0 && (
          <section
            aria-label="YouTube Music Artist Circle"
            className="border-b border-white/[0.08] py-10 sm:py-12"
          >
            <OrbitCircleStudio
              id="ytm-circle"
              platform="youtube-music"
              periodLabel={periodLabel}
              heroMetric={data.stats.totalVideos.toLocaleString("en-US")}
              heroLabel="music plays"
              archetypeTitle={shareCardModel.archetypeTitle}
              roastLine={roastVerdict}
              candidates={ytmOrbitCandidates}
              benchmarkMetrics={ytmOrbitBenchmarks}
              locale={locale}
              isPlus={isPlus}
              isSample={Boolean(session.isSample)}
              onRequestPlusUpgrade={(request) => openPlusModal("upgrade", "circle_studio", request)}
            />
          </section>
        )}
      </MobileTabSection>

      <MobileTabSection tab="charts" activeTab={mobileTab}>
        <CreatorsAndReplays
          channelCounts={data.channelCounts}
          topVideos={data.topVideos}
          totalVideos={data.stats.totalVideos}
          locale={locale}
          isPlus={isPlus}
          isSample={Boolean(session.isSample)}
          retainedRecords={filtered.retainedRecords}
          onRequestPlusUpgrade={(request) => openPlusModal("upgrade", "top_rankings", request)}
          variant="youtube-music"
        />
      </MobileTabSection>

      <MobileTabSection tab="overview" activeTab={mobileTab}>
        {data.monthlyChapters && data.monthlyChapters.length > 0 && (
          <MonthlyChronicle
            dailyViews={data.dailyViews}
            monthlyChapters={data.monthlyChapters}
          />
        )}

        <ViewingClock
          hourlyViews={data.hourlyViews}
          weekdayHours={data.weekdayHours}
          advancedStats={data.advancedStats}
        />

        <MobileOverviewBridge
          platform="youtube-music"
          locale={locale}
          isPlus={isPlus}
          isSample={Boolean(session.isSample)}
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

      <MobileTabSection tab="roast" activeTab={mobileTab}>
        {data.advancedStats && (
          <SignatureMoments
            stats={data.stats}
            advancedStats={data.advancedStats}
            channelCounts={data.channelCounts}
          />
        )}

        <section id="youtube-music-roast" className="scroll-mt-24">
          <AiRoastCard
            summary={roastSummary}
            datasetKey={`ytm:${periodLabel}:${data.stats.totalVideos}:${data.channelCounts[0]?.name ?? ""}`}
            locale={locale}
            isPlus={isPlus}
            isSample={Boolean(session.isSample)}
            autoTriggerSignal={mobileTab === "roast" || mobileRoastPrefetch}
            receiptModel={shareCardModel}
            onOpenPlusModal={(view, request) => openPlusModal(view ?? "upgrade", "ai_roast", request)}
            onVerdictReady={(verdict) => setRoastVerdict(verdict)}
            onPreviewChange={setRoastPreviewState}
            onApplyToReceipt={(verdict) => {
              setRoastVerdict(verdict)
              setRequestedCardTemplate("receipt")
              setMobileTab("studio")
              requestAnimationFrame(() => {
                document.getElementById("youtube-music-dna")?.scrollIntoView({ behavior: "smooth" })
              })
            }}
            onJumpToVideo={() => {
              setMobileTab("studio")
              requestAnimationFrame(() => {
                document.getElementById("youtube-music-video")?.scrollIntoView({ behavior: "smooth" })
              })
            }}
            onDownloadCsv={() => {
              setMobileTab("studio")
              requestAnimationFrame(() => {
                document.getElementById("youtube-music-csv")?.scrollIntoView({ behavior: "smooth" })
              })
            }}
          />
        </section>
      </MobileTabSection>

      <MobileTabSection tab="studio" activeTab={mobileTab}>
      <section id="youtube-music-dna" className="scroll-mt-24 space-y-6">
        <ShareCardStudio
          model={shareCardModel}
          heading={copy.dnaHeading}
          headingId="youtube-music-dna-title"
          description={copy.dnaDescription}
          defaultFilename={YOUTUBE_MUSIC_SHARE_CARD_FILENAME}
          locale={locale}
          isPlus={isPlus}
          isSample={Boolean(session.isSample)}
          roastVerdict={roastVerdict}
          requestedTemplate={requestedCardTemplate}
          onRequestPlusUpgrade={(request) => openPlusModal("upgrade", "receipt_card", request)}
        />
        <SocialShareBar
          platform="youtube-music"
          archetypeTitle={shareCardModel.archetypeTitle}
          baseUrl={canonicalUrl}
          locale={locale}
          isSample={Boolean(session.isSample)}
        />
      </section>

      <section id="youtube-music-video" className="scroll-mt-24 rounded-3xl border border-white/[0.08] bg-white/[0.025] p-6 sm:p-8">
        <div className="mb-5 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-rose-300">
          <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
          <span>9:16 Story Recap Video</span>
        </div>
        <StoryVideoExportControls
          platform="youtube"
          youtubeInput={{
            periodLabel,
            dateRangeLabel,
            stats: data.stats,
            advancedStats: data.advancedStats,
            channelCounts: data.channelCounts,
            topVideos: data.topVideos,
            hourlyViews: data.hourlyViews,
            roastVerdict,
          }}
          locale={locale}
          isPlus={isPlus}
          isSample={Boolean(session.isSample)}
          onRequestPlusUpgrade={(request) => openPlusModal("upgrade", "story_video", request)}
        />
      </section>

      {summaryPreview && (
        <section id="youtube-music-csv" className="mt-8 scroll-mt-24">
          <DataExportCard
            platform="youtube-music"
            locale={locale}
            periodLabel={periodLabel}
            isPlus={isPlus}
            isSample={Boolean(session.isSample)}
            summaryPreview={summaryPreview}
            historyPreview={historyPreview}
            onDownloadSummary={() => downloadYoutubeCsv(data, `youtube-music-${periodLabel}`)}
            onDownloadHistory={() =>
              downloadYoutubeHistoryCsv(filtered.retainedRecords, `youtube-music-${periodLabel}`)
            }
            onRequestPlusUpgrade={(request) => openPlusModal("upgrade", "csv_export", request)}
          />
        </section>
      )}
      </MobileTabSection>

      <MobileDashboardTabBar
        platform="youtube-music"
        activeTab={mobileTab}
        onTabChange={setMobileTab}
        locale={locale}
        isSample={Boolean(session.isSample)}
      />

      <StoryRecapDialog
        open={storyOpen}
        onClose={() => setStoryOpen(false)}
        onJumpToDnaCard={() => {
          setMobileTab("studio")
          requestAnimationFrame(() => {
            document.getElementById("youtube-music-dna")?.scrollIntoView({ behavior: "smooth" })
          })
        }}
        locale={locale}
        isPlus={isPlus}
        isSample={Boolean(session.isSample)}
        roastVerdict={roastVerdict}
        onRequestPlusUpgrade={(source, request) => openPlusModal("upgrade", source ?? "general", request)}
        periodLabel={periodLabel}
        dateRangeLabel={dateRangeLabel}
        stats={data.stats}
        advancedStats={data.advancedStats}
        channelCounts={data.channelCounts}
        topVideos={data.topVideos}
        hourlyViews={data.hourlyViews}
        monthlyChapters={data.monthlyChapters}
        variant="youtube-music"
      />

      <RecapPlusModal
        open={plusModal.open}
        onClose={() => setPlusModal((prev) => ({ ...prev, open: false }))}
        platform="youtube-music"
        returnPath={youtubeMusicReturnPath}
        locale={locale}
        isPlus={isPlus}
        isSample={Boolean(session.isSample)}
        initialView={plusModal.view}
        sourceFeature={plusModal.source}
        previewCardUrl={plusModal.previewCardUrl}
        previewItems={plusModal.previewItems}
        contextHighlight={plusModal.contextHighlight}
        onContinueFreeDownload={plusModal.freeDownloadFallback}
        onUploadOwnHistory={session.isSample ? onReset : null}
        onBeforeCheckout={handleBeforeCheckout}
        onJumpSection={(section) => {
          const map = {
            ai_roast: "youtube-music-roast",
            video: "youtube-music-video",
            dna: "youtube-music-dna",
            csv: "youtube-music-csv",
          } as const
          document.getElementById(map[section])?.scrollIntoView({ behavior: "smooth" })
        }}
      />
    </div>
  )
}

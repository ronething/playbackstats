"use client"

import { useEffect, useMemo, useState } from "react"
import { useRouter } from "next/navigation"
import { ArrowLeft, Calendar, Clock, Film, Filter, Info, RotateCcw, Users } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import DailyViewsChart from "@/components/dashboard/daily-views-chart"
import TopVideosChart from "@/components/dashboard/top-videos-chart"
import ViewingTimeChart from "@/components/dashboard/viewing-time-chart"
import ChannelDistributionChart from "@/components/dashboard/channel-distribution-chart"
import StatsOverview from "@/components/dashboard/stats-overview"
import SocialShare from "@/components/dashboard/social-share"
import PersonalityInsights from "@/components/dashboard/personality-insights"
import FunFacts from "@/components/dashboard/fun-facts"
import Achievements from "@/components/dashboard/achievements"
import YoutubeFilterBar from "@/components/dashboard/youtube-filter-bar"
import PlaybackFooter from "@/components/playback-footer"
import PlaybackHeader from "@/components/playback-header"
import {
  DEFAULT_YOUTUBE_FILTERS,
  analyzeYoutubeDataset,
  formatYoutubeRangeLabel,
  parseYoutubePeriodParam,
  type YoutubeDashboardData,
  type YoutubeFilterOptions,
} from "@/lib/youtube-analysis"
import { loadYoutubeDashboard, saveYoutubeDashboard } from "@/lib/youtube-dashboard-storage"
import { getYoutubeDatasetSession, type InMemoryYoutubeSession } from "@/lib/youtube-dataset-store"

function formatMonthYearRange(oldestDate: string, newestDate: string): string {
  const formatter = new Intl.DateTimeFormat("en-US", { month: "short", year: "numeric" })
  const start = formatter.format(new Date(oldestDate))
  const end = formatter.format(new Date(newestDate))
  return start === end ? start : `${start} – ${end}`
}

export default function DashboardPage() {
  const router = useRouter()
  const [session, setSession] = useState<InMemoryYoutubeSession | null>(null)
  const [snapshotData, setSnapshotData] = useState<YoutubeDashboardData | null>(null)
  const [defaultExcludeAds, setDefaultExcludeAds] = useState(true)
  const [filters, setFilters] = useState<Required<YoutubeFilterOptions>>(DEFAULT_YOUTUBE_FILTERS)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const frameId = window.requestAnimationFrame(() => {
      try {
        const memorySession = getYoutubeDatasetSession()
        if (memorySession) {
          const requestedPeriod = new URLSearchParams(window.location.search).get("period")
          const initialRange = parseYoutubePeriodParam(
            requestedPeriod,
            memorySession.dataset.summary.availableYears,
          )
          const hasNonAdRecords =
            memorySession.dataset.summary.totalRecords > memorySession.dataset.summary.adAndNonVideoCount
          const initialExcludeAds = hasNonAdRecords
          setSession(memorySession)
          setDefaultExcludeAds(initialExcludeAds)
          setFilters({
            ...DEFAULT_YOUTUBE_FILTERS,
            range: initialRange,
            excludeAdsAndNonVideo: initialExcludeAds,
          })
          setIsLoading(false)
          return
        }

        const storedDashboard = loadYoutubeDashboard()
        if (!storedDashboard) {
          setError("No data found. Please upload your YouTube history file.")
          setIsLoading(false)
          return
        }
        setSnapshotData(storedDashboard.data)
        setIsLoading(false)
      } catch (err) {
        console.error("Error loading data:", err)
        setError("Failed to load the processed data. Please try uploading your file again.")
        setIsLoading(false)
      }
    })

    return () => window.cancelAnimationFrame(frameId)
  }, [])

  const filteredAnalysis = useMemo(() => {
    if (!session) return null
    return analyzeYoutubeDataset(session.dataset, filters)
  }, [session, filters])

  const activeData = session ? filteredAnalysis?.data ?? null : snapshotData
  const excludedCount = session ? filteredAnalysis?.excludedCount ?? 0 : 0
  const periodLabel = session ? formatYoutubeRangeLabel(filters.range) : undefined

  // Keep the compact sessionStorage snapshot synced with the active view so F5 reload preserves it.
  useEffect(() => {
    if (!session || !filteredAnalysis?.data) return
    try {
      saveYoutubeDashboard(filteredAnalysis.data, { inputFormat: session.inputFormat })
    } catch {
      // Ignore storage quota errors during interactive filtering; memory state stays authoritative.
    }
  }, [session, filteredAnalysis])

  const handleBackToHome = () => {
    router.push("/#upload")
  }

  const handleResetFilters = () => {
    setFilters({
      ...DEFAULT_YOUTUBE_FILTERS,
      excludeAdsAndNonVideo: defaultExcludeAds,
    })
  }

  if (isLoading) {
    return (
      <div className="dark flex min-h-screen flex-col bg-zinc-950 text-white">
        <PlaybackHeader activePlatform="youtube" />
        <main id="main-content" className="flex flex-1 items-center justify-center px-4 py-16">
          <div className="w-full max-w-md space-y-6 animate-fade-in" aria-live="polite">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 animate-pulse rounded-xl bg-red-500/15" />
              <div className="flex-1 space-y-2">
                <div className="h-3 w-40 animate-pulse rounded-full bg-white/10" />
                <div className="h-2 w-56 animate-pulse rounded-full bg-white/[0.06]" />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="h-28 animate-pulse rounded-2xl bg-white/[0.05]" />
              <div className="h-28 animate-pulse rounded-2xl bg-white/[0.05]" />
            </div>
            <div className="h-48 animate-pulse rounded-3xl bg-white/[0.04]" />
            <div className="text-center">
              <p className="text-sm font-medium text-white">Preparing your viewing insights</p>
              <p className="mt-1 text-xs text-zinc-500">Loading the compact dashboard data from this session</p>
            </div>
          </div>
        </main>
        <PlaybackFooter />
      </div>
    )
  }

  if (error || (!session && !snapshotData)) {
    return (
      <div className="dark flex min-h-screen flex-col bg-zinc-950 text-white">
        <PlaybackHeader activePlatform="youtube" />
        <main id="main-content" className="flex flex-1 items-center justify-center px-4 py-16">
          <div className="mx-auto max-w-md rounded-3xl border border-white/10 bg-white/[0.035] p-8 text-center animate-scale-in">
            <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-2xl bg-red-500/10 text-red-300">
              <Film className="h-7 w-7" aria-hidden="true" />
            </div>
            <h1 className="mb-3 text-2xl font-bold">No dashboard data found</h1>
            <p className="mb-6 text-sm leading-6 text-zinc-400">{error}</p>
            <Button
              onClick={handleBackToHome}
              className="bg-red-500 text-white hover:bg-red-400"
            >
              <ArrowLeft className="mr-2 h-4 w-4" aria-hidden="true" /> Choose a history file
            </Button>
          </div>
        </main>
        <PlaybackFooter />
      </div>
    )
  }

  const stats = activeData?.stats ?? null
  const dailyViews = activeData?.dailyViews ?? []
  const hourlyViews = activeData?.hourlyViews ?? []
  const topVideos = activeData?.topVideos ?? []
  const channelCounts = activeData?.channelCounts ?? []
  const advancedStats = activeData?.advancedStats ?? null
  const dateRangeLabel = stats ? formatMonthYearRange(stats.oldestDate, stats.newestDate) : undefined

  return (
    <div className="dark flex min-h-screen flex-col bg-zinc-950 text-white">
      <PlaybackHeader activePlatform="youtube" />

      <main id="main-content" className="relative flex-1 overflow-hidden px-4 py-10 sm:px-6 lg:px-8">
        <div className="pointer-events-none absolute left-1/2 top-[-20rem] h-[40rem] w-[60rem] -translate-x-1/2 rounded-full bg-red-500/[0.07] blur-[140px]" />
        <div className="relative mx-auto max-w-7xl space-y-8">
          <section className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-red-300">YouTube history</p>
              <h1 className="mt-3 text-3xl font-bold tracking-[-0.03em] text-white sm:text-4xl">Your viewing dashboard</h1>
              <p className="mt-3 max-w-xl text-sm leading-6 text-zinc-400">Patterns, favorites, and viewing rhythms built from your local export.</p>
            </div>
            <div className="flex flex-wrap items-center gap-2 self-start rounded-xl border border-white/[0.08] bg-white/[0.04] px-4 py-2.5 text-sm sm:self-auto">
              <Film className="h-4 w-4 text-red-300" aria-hidden="true" />
              <span className="font-mono font-medium tabular-nums text-white">
                {(stats?.totalVideos ?? 0).toLocaleString()}
              </span>
              <span className="text-zinc-500">videos analyzed</span>
              {excludedCount > 0 && (
                <span className="rounded-full bg-amber-400/15 px-2 py-0.5 font-mono text-xs tabular-nums text-amber-200">
                  {excludedCount.toLocaleString()} excluded
                </span>
              )}
            </div>
          </section>

          {/* Interactive Filter Bar (in-memory session) OR Snapshot Reload Notice */}
          {session && filteredAnalysis ? (
            <YoutubeFilterBar
              summary={session.dataset.summary}
              filters={filters}
              counts={filteredAnalysis.counts}
              dateRangeLabel={dateRangeLabel}
              defaultExcludeAds={defaultExcludeAds}
              onChange={setFilters}
              onReset={handleResetFilters}
            />
          ) : (
            <section
              aria-label="Session snapshot notice"
              className="flex flex-col gap-3 rounded-2xl border border-amber-300/20 bg-amber-300/[0.07] p-4 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="flex items-start gap-3">
                <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-200" aria-hidden="true" />
                <div>
                  <p className="text-sm font-medium text-amber-100">Showing your saved session summary</p>
                  <p className="mt-0.5 text-xs leading-5 text-zinc-400">
                    Your full watch history stays in browser memory only and clears on page reload. Select your file
                    again to filter by year or exclude YouTube Music.
                  </p>
                </div>
              </div>
              <Button
                type="button"
                onClick={handleBackToHome}
                className="shrink-0 bg-red-500 text-white hover:bg-red-400"
              >
                <RotateCcw className="mr-2 h-4 w-4" aria-hidden="true" />
                Choose file again
              </Button>
            </section>
          )}

          {!stats ? (
            <section className="rounded-3xl border border-white/10 bg-white/[0.035] p-10 text-center">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-red-500/15 text-red-300">
                <Filter className="h-6 w-6" aria-hidden="true" />
              </div>
              <h2 className="mt-5 text-xl font-semibold text-white">No videos match the current filters</h2>
              <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-zinc-400">
                All records in this period were excluded by your active toggles. Turn off a filter or reset to inspect
                your watch history again.
              </p>
              <Button
                type="button"
                onClick={handleResetFilters}
                className="mt-6 bg-red-500 text-white hover:bg-red-400"
              >
                <RotateCcw className="mr-2 h-4 w-4" aria-hidden="true" />
                Reset filters
              </Button>
            </section>
          ) : (
            <>
              {/* Stats Overview */}
              <section className="animate-fade-in stagger-1">
                <StatsOverview stats={stats} />
              </section>

              {/* Charts — Channels prioritized first */}
              <section className="animate-fade-in stagger-2">
                <Tabs defaultValue="channels" className="space-y-6">
                  <TabsList className="grid h-auto w-full grid-cols-4 rounded-xl border border-white/[0.06] bg-white/[0.04] p-1">
                    <TabsTrigger
                      value="channels"
                      className="flex items-center gap-2 rounded-lg py-3 transition-all data-[state=active]:bg-white/[0.08] data-[state=active]:text-white"
                    >
                      <Users className="h-4 w-4" aria-hidden="true" />
                      <span className="hidden sm:inline">Top Channels</span>
                      <span className="sm:hidden">Channels</span>
                    </TabsTrigger>
                    <TabsTrigger
                      value="top-videos"
                      className="flex items-center gap-2 rounded-lg py-3 transition-all data-[state=active]:bg-white/[0.08] data-[state=active]:text-white"
                    >
                      <Film className="h-4 w-4" aria-hidden="true" />
                      <span className="hidden sm:inline">Top Videos</span>
                      <span className="sm:hidden">Videos</span>
                    </TabsTrigger>
                    <TabsTrigger
                      value="daily-views"
                      className="flex items-center gap-2 rounded-lg py-3 transition-all data-[state=active]:bg-white/[0.08] data-[state=active]:text-white"
                    >
                      <Calendar className="h-4 w-4" aria-hidden="true" />
                      <span className="hidden sm:inline">Daily Views</span>
                      <span className="sm:hidden">Daily</span>
                    </TabsTrigger>
                    <TabsTrigger
                      value="viewing-time"
                      className="flex items-center gap-2 rounded-lg py-3 transition-all data-[state=active]:bg-white/[0.08] data-[state=active]:text-white"
                    >
                      <Clock className="h-4 w-4" aria-hidden="true" />
                      <span className="hidden sm:inline">Viewing Time</span>
                      <span className="sm:hidden">Time</span>
                    </TabsTrigger>
                  </TabsList>

                  <TabsContent value="channels" className="mt-6 animate-fade-in">
                    <Card className="border-white/[0.08] bg-white/[0.035] shadow-2xl shadow-black/20 backdrop-blur">
                      <CardHeader className="pb-2">
                        <div className="flex items-start justify-between">
                          <div>
                            <CardTitle className="flex items-center gap-2 text-xl">
                              <span className="h-6 w-1.5 rounded-full bg-red-400" />
                              Top Channels &amp; Distribution
                            </CardTitle>
                            <CardDescription className="mt-1">
                              The creators that appear most frequently in your watch history
                            </CardDescription>
                          </div>
                        </div>
                      </CardHeader>
                      <CardContent className="pt-4">
                        <ChannelDistributionChart channelCounts={channelCounts} />
                      </CardContent>
                    </Card>
                  </TabsContent>

                  <TabsContent value="top-videos" className="mt-6 animate-fade-in">
                    <Card className="border-white/[0.08] bg-white/[0.035] shadow-2xl shadow-black/20 backdrop-blur">
                      <CardHeader className="pb-2">
                        <div className="flex items-start justify-between">
                          <div>
                            <CardTitle className="flex items-center gap-2 text-xl">
                              <span className="h-6 w-1.5 rounded-full bg-red-400" />
                              Most Watched Videos
                            </CardTitle>
                            <CardDescription className="mt-1">
                              Your top 10 most frequently watched videos
                            </CardDescription>
                          </div>
                        </div>
                      </CardHeader>
                      <CardContent className="pt-4">
                        <TopVideosChart topVideos={topVideos} />
                      </CardContent>
                    </Card>
                  </TabsContent>

                  <TabsContent value="daily-views" className="mt-6 animate-fade-in">
                    <Card className="border-white/[0.08] bg-white/[0.035] shadow-2xl shadow-black/20 backdrop-blur">
                      <CardHeader className="pb-2">
                        <div className="flex items-start justify-between">
                          <div>
                            <CardTitle className="flex items-center gap-2 text-xl">
                              <span className="h-6 w-1.5 rounded-full bg-red-400" />
                              Daily Viewing Activity
                            </CardTitle>
                            <CardDescription className="mt-1">
                              Track how your viewing habits change over time
                            </CardDescription>
                          </div>
                        </div>
                      </CardHeader>
                      <CardContent className="pt-4">
                        <DailyViewsChart dailyViews={dailyViews} />
                      </CardContent>
                    </Card>
                  </TabsContent>

                  <TabsContent value="viewing-time" className="mt-6 animate-fade-in">
                    <Card className="border-white/[0.08] bg-white/[0.035] shadow-2xl shadow-black/20 backdrop-blur">
                      <CardHeader className="pb-2">
                        <div className="flex items-start justify-between">
                          <div>
                            <CardTitle className="flex items-center gap-2 text-xl">
                              <span className="h-6 w-1.5 rounded-full bg-red-400" />
                              Viewing Time Distribution
                            </CardTitle>
                            <CardDescription className="mt-1">
                              Discover when you watch YouTube throughout the day
                            </CardDescription>
                          </div>
                        </div>
                      </CardHeader>
                      <CardContent className="pt-4">
                        <ViewingTimeChart hourlyViews={hourlyViews} />
                      </CardContent>
                    </Card>
                  </TabsContent>
                </Tabs>
              </section>

              {/* Personality Insights */}
              {advancedStats && (
                <section className="animate-fade-in stagger-3">
                  <PersonalityInsights advancedStats={advancedStats} />
                </section>
              )}

              {/* Fun Facts */}
              {advancedStats && (
                <section className="animate-fade-in stagger-4">
                  <FunFacts
                    advancedStats={advancedStats}
                    topChannelName={channelCounts[0]?.name}
                  />
                </section>
              )}

              {/* Achievements */}
              {advancedStats && (
                <section className="animate-fade-in stagger-5">
                  <Achievements
                    stats={stats}
                    advancedStats={advancedStats}
                  />
                </section>
              )}

              {/* Social Share */}
              <section className="animate-fade-in stagger-6">
                <Card className="border-white/[0.08] bg-white/[0.035] shadow-2xl shadow-black/20 backdrop-blur">
                  <CardContent className="pt-6">
                    <SocialShare
                      stats={stats}
                      advancedStats={advancedStats}
                      channelCounts={channelCounts}
                      hourlyViews={hourlyViews}
                      topVideos={topVideos}
                      periodLabel={periodLabel}
                    />
                  </CardContent>
                </Card>
              </section>
            </>
          )}
        </div>
      </main>

      <PlaybackFooter />
    </div>
  )
}

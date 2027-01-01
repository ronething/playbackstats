"use client"

import type React from "react"
import { Suspense, startTransition, useCallback, useEffect, useRef, useState } from "react"
import dynamic from "next/dynamic"
import { useSearchParams } from "next/navigation"
import { ArrowDown, Clock3, Disc3, Play, ShieldCheck, Sparkles } from "lucide-react"

import LocalSessionResumeBanner from "@/components/local-session-resume-banner"
import PlaybackHeader from "@/components/playback-header"
import YoutubeMusicUpload from "@/components/youtube-music/youtube-music-upload"
import { bucketRecordCount, trackEvent } from "@/lib/analytics"
import type { Locale } from "@/lib/i18n"
import {
  cleanCheckoutCallbackUrl,
  clearLocalSessionMeta,
  clearPendingDataset,
  getLocalSessionMeta,
  loadPendingDataset,
  saveLocalSessionMeta,
  savePendingDataset,
  type LocalSessionMeta,
} from "@/lib/recap-plus-client"
import { createSampleYoutubeMusicSession } from "@/lib/sample-datasets"
import {
  getYoutubeMusicAvailableYears,
  parseYoutubePeriodParam,
  type YoutubeAnalysisRange,
} from "@/lib/youtube-analysis"
import type { InMemoryYoutubeSession, PersistedYoutubeSession } from "@/lib/youtube-dataset-store"
import { getYoutubeMusicContent } from "@/lib/youtube-music-i18n"

function YoutubeMusicDashboardSkeleton() {
  return (
    <div className="space-y-8 pb-20" aria-busy="true">
      <div className="space-y-3 border-b border-white/10 pb-8">
        <div className="flex gap-2">
          <div className="h-6 w-36 animate-pulse rounded-full bg-rose-500/20" />
          <div className="h-6 w-28 animate-pulse rounded-full bg-white/[0.06]" />
        </div>
        <div className="h-10 w-full max-w-lg animate-pulse rounded-xl bg-white/10" />
        <div className="h-5 w-full max-w-md animate-pulse rounded bg-white/[0.06]" />
      </div>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="h-28 animate-pulse rounded-2xl bg-white/[0.04]" />
        <div className="h-28 animate-pulse rounded-2xl bg-white/[0.04]" />
        <div className="h-28 animate-pulse rounded-2xl bg-white/[0.04]" />
        <div className="h-28 animate-pulse rounded-2xl bg-white/[0.04]" />
      </div>
    </div>
  )
}

const YoutubeMusicDashboard = dynamic(
  () => import("@/components/youtube-music/youtube-music-dashboard"),
  {
    ssr: false,
    loading: () => <YoutubeMusicDashboardSkeleton />,
  },
)

const promiseIcons = [Disc3, Sparkles, Clock3] as const

function syncYoutubeMusicUrlView(
  mode: "dashboard" | "upload",
  options: {
    isSample?: boolean
    range?: YoutubeAnalysisRange
    replace?: boolean
    preserveHash?: boolean
  } = {},
): void {
  if (typeof window === "undefined") return
  const url = new URL(window.location.href)
  if (mode === "dashboard") {
    url.searchParams.set("view", "dashboard")
    if (options.isSample) {
      url.searchParams.set("sample", "1")
    } else {
      url.searchParams.delete("sample")
    }
    if (options.range !== undefined) {
      if (options.range === "all") {
        url.searchParams.delete("period")
      } else if (options.range === "last12Months") {
        url.searchParams.set("period", "last12Months")
      } else {
        url.searchParams.set("period", options.range.replace("year:", ""))
      }
    }
  } else {
    url.searchParams.delete("view")
    url.searchParams.delete("sample")
    url.searchParams.delete("period")
  }
  if (!options.preserveHash) {
    url.hash = ""
  }
  const current = `${window.location.pathname}${window.location.search}${window.location.hash}`
  const next = `${url.pathname}${url.search}${url.hash}`
  if (current === next) return
  if (options.replace) {
    window.history.replaceState({ youtubeMusicView: mode }, "", next)
  } else {
    window.history.pushState({ youtubeMusicView: mode }, "", next)
  }
}

function UrlSyncObserver({ onUrlSync }: { onUrlSync: (serialized: string) => void }) {
  const searchParams = useSearchParams()
  const serialized = searchParams.toString()
  const prevRef = useRef<string | null>(null)

  useEffect(() => {
    if (prevRef.current === null) {
      prevRef.current = serialized
      return
    }
    if (prevRef.current === serialized) return
    prevRef.current = serialized
    onUrlSync(serialized)
  }, [serialized, onUrlSync])

  return null
}

interface YoutubeMusicAnalyzerProps {
  locale?: Locale
  landingSections?: React.ReactNode
}

export default function YoutubeMusicAnalyzer({
  locale = "en",
  landingSections,
}: YoutubeMusicAnalyzerProps) {
  const hero = getYoutubeMusicContent(locale).hero
  const [session, setSession] = useState<InMemoryYoutubeSession | null>(null)
  const [initialRange, setInitialRange] = useState<YoutubeAnalysisRange>("all")
  const [isOpeningSample, setIsOpeningSample] = useState(false)
  const [resumableMeta, setResumableMeta] = useState<LocalSessionMeta | null>(null)
  const [isResumingLocal, setIsResumingLocal] = useState(false)
  const lastSessionRef = useRef<InMemoryYoutubeSession | null>(null)
  const prevHasSessionRef = useRef(false)

  useEffect(() => {
    const hadSession = prevHasSessionRef.current
    const hasSession = Boolean(session)
    prevHasSessionRef.current = hasSession
    if (hasSession && !hadSession) {
      window.scrollTo({ top: 0, behavior: "smooth" })
    }
  }, [session])

  const syncStateFromSearchParams = useCallback((params: URLSearchParams) => {
    const view = params.get("view")
    const wantsSample = params.get("sample") === "1"

    if (view !== "dashboard") {
      if (wantsSample) {
        const sampleSession = createSampleYoutubeMusicSession()
        const sampleRange = parseYoutubePeriodParam(
          params.get("period"),
          getYoutubeMusicAvailableYears(sampleSession.dataset),
        )
        lastSessionRef.current = sampleSession
        setInitialRange(sampleRange)
        setSession((prev) => (prev?.isSample ? prev : sampleSession))
        syncYoutubeMusicUrlView("dashboard", { isSample: true, range: sampleRange, replace: true })
        return
      }
      setSession(null)
      setInitialRange("all")
      return
    }

    if (wantsSample) {
      const sampleSession = lastSessionRef.current?.isSample
        ? lastSessionRef.current
        : createSampleYoutubeMusicSession()
      const sampleRange = parseYoutubePeriodParam(
        params.get("period"),
        getYoutubeMusicAvailableYears(sampleSession.dataset),
      )
      lastSessionRef.current = sampleSession
      setInitialRange(sampleRange)
      setSession((prev) => (prev?.isSample ? prev : sampleSession))
      return
    }

    const cached = lastSessionRef.current
    if (cached && !cached.isSample) {
      const cachedRange = parseYoutubePeriodParam(
        params.get("period"),
        getYoutubeMusicAvailableYears(cached.dataset),
      )
      setInitialRange(cachedRange)
      setSession((prev) => prev ?? cached)
      return
    }

    setSession(null)
    setInitialRange("all")
    syncYoutubeMusicUrlView("upload", { replace: true })
  }, [])

  const handleUrlSync = useCallback(
    (serialized: string) => {
      syncStateFromSearchParams(new URLSearchParams(serialized))
    },
    [syncStateFromSearchParams],
  )

  useEffect(() => {
    let cancelled = false
    const checkoutCallback = cleanCheckoutCallbackUrl()

    void (async () => {
      const params = new URLSearchParams(window.location.search)
      const wantsDashboard = params.get("view") === "dashboard"
      const shouldAutoRestore = Boolean(checkoutCallback) || wantsDashboard

      if (shouldAutoRestore) {
        const persisted = await loadPendingDataset<PersistedYoutubeSession>("youtube-music")
        if (!cancelled && persisted?.dataset?.records?.length) {
          const restored: InMemoryYoutubeSession = {
            dataset: persisted.dataset,
            inputFormat: persisted.inputFormat,
            locale: persisted.locale ?? locale,
            isSample: persisted.isSample,
          }
          if (!restored.isSample) {
            saveLocalSessionMeta("youtube-music", {
              recordCount: restored.dataset.summary.youtubeMusicCount || restored.dataset.summary.totalRecords,
              locale,
            })
          }
          const restoredRange = parseYoutubePeriodParam(
            params.get("period"),
            getYoutubeMusicAvailableYears(restored.dataset),
          )
          lastSessionRef.current = restored
          setInitialRange(restoredRange)
          setSession(restored)
          syncYoutubeMusicUrlView("dashboard", {
            isSample: Boolean(restored.isSample),
            range: restoredRange,
            replace: true,
          })
          return
        }
      } else {
        const meta = getLocalSessionMeta("youtube-music")
        if (!cancelled && meta) {
          setResumableMeta(meta)
        }
      }

      if (!cancelled && params.get("sample") === "1") {
        const sampleSession = createSampleYoutubeMusicSession()
        const sampleRange = parseYoutubePeriodParam(
          params.get("period"),
          getYoutubeMusicAvailableYears(sampleSession.dataset),
        )
        lastSessionRef.current = sampleSession
        setInitialRange(sampleRange)
        setSession(sampleSession)
        syncYoutubeMusicUrlView("dashboard", { isSample: true, range: sampleRange, replace: true })
      } else if (!cancelled && wantsDashboard) {
        syncYoutubeMusicUrlView("upload", { replace: true, preserveHash: true })
      }
    })()

    return () => {
      cancelled = true
    }
  }, [locale])

  useEffect(() => {
    const onPopState = () => {
      syncStateFromSearchParams(new URLSearchParams(window.location.search))
    }
    window.addEventListener("popstate", onPopState)
    return () => window.removeEventListener("popstate", onPopState)
  }, [syncStateFromSearchParams])

  const handleComplete = useCallback(
    (nextSession: InMemoryYoutubeSession, nextRange: YoutubeAnalysisRange = "all") => {
      lastSessionRef.current = nextSession
      if (!nextSession.isSample) {
        const resumable: PersistedYoutubeSession = {
          ...nextSession,
          locale,
          restoreSource: "session_resume",
        }
        const recordCount =
          nextSession.dataset.summary.youtubeMusicCount || nextSession.dataset.summary.totalRecords
        void savePendingDataset("youtube-music", resumable)
        saveLocalSessionMeta("youtube-music", { recordCount, locale })
        setResumableMeta({
          platform: "youtube-music",
          recordCount,
          savedAt: Date.now(),
          locale,
        })
      }
      syncYoutubeMusicUrlView("dashboard", {
        isSample: Boolean(nextSession.isSample),
        range: nextRange,
      })
      trackEvent("youtube_music_dashboard_view", {
        input_format: nextSession.inputFormat,
        record_count_bucket: bucketRecordCount(nextSession.dataset.summary.youtubeMusicCount),
        is_sample: Boolean(nextSession.isSample),
        locale,
      })
      setInitialRange(nextRange)
      startTransition(() => {
        setSession(nextSession)
      })
    },
    [locale],
  )

  const handleResumeLocalSession = useCallback(async () => {
    if (isResumingLocal) return
    setIsResumingLocal(true)
    try {
      const cached =
        lastSessionRef.current && !lastSessionRef.current.isSample
          ? lastSessionRef.current
          : await loadPendingDataset<PersistedYoutubeSession>("youtube-music")
      if (cached?.dataset?.records?.length) {
        trackEvent("local_session_resume", { platform: "youtube-music", locale, surface: "landing" })
        handleComplete(
          {
            dataset: cached.dataset,
            inputFormat: cached.inputFormat,
            locale: cached.locale ?? locale,
            isSample: cached.isSample,
          },
          "all",
        )
      } else {
        clearLocalSessionMeta("youtube-music")
        setResumableMeta(null)
      }
    } finally {
      setIsResumingLocal(false)
    }
  }, [handleComplete, isResumingLocal, locale])

  const handleClearLocalSession = useCallback(() => {
    trackEvent("local_session_clear", { platform: "youtube-music", locale, surface: "landing" })
    lastSessionRef.current = null
    clearLocalSessionMeta("youtube-music")
    void clearPendingDataset("youtube-music")
    setResumableMeta(null)
  }, [locale])

  const handleOpenSample = useCallback(
    async (surface = "landing") => {
      if (isOpeningSample) return
      setIsOpeningSample(true)
      trackEvent("sample_recap_open", {
        platform: "youtube-music",
        locale,
        surface,
      })
      await new Promise<void>((resolve) => {
        setTimeout(resolve, 0)
      })
      const sampleSession = createSampleYoutubeMusicSession()
      handleComplete(sampleSession, "all")
      setIsOpeningSample(false)
    },
    [handleComplete, isOpeningSample, locale],
  )

  const handleReset = () => {
    syncYoutubeMusicUrlView("upload")
    setSession(null)
    setInitialRange("all")
    window.scrollTo({ top: 0, behavior: "smooth" })
  }

  const isDashboard = Boolean(session)

  return (
    <>
      <Suspense fallback={null}>
        <UrlSyncObserver onUrlSync={handleUrlSync} />
      </Suspense>
      <PlaybackHeader
        activePlatform="youtube-music"
        guideHref={isDashboard ? undefined : "#how-to-export"}
        locale={locale}
        showLanguageSwitcher={!isDashboard}
      />

      <main id="main-content">
        {session ? (
          <section
            key="youtube-music-dashboard-shell"
            id="youtube-music-dashboard"
            aria-label={hero.loadingDashboard}
            className="mx-auto min-h-[100dvh] w-full max-w-7xl px-4 pt-10 sm:px-6 lg:px-8"
          >
            <YoutubeMusicDashboard
              session={session}
              initialRange={initialRange}
              locale={locale}
              onReset={handleReset}
            />
          </section>
        ) : (
          <>
            <section id="youtube-music-upload" className="relative overflow-hidden border-b border-white/[0.07]">
              <div className="pointer-events-none absolute inset-0">
                <div className="hidden sm:block absolute left-[-14rem] top-[-12rem] h-[32rem] w-[32rem] rounded-full bg-rose-500/12 blur-[110px]" />
                <div className="hidden sm:block absolute right-[-12rem] top-[6rem] h-[30rem] w-[30rem] rounded-full bg-red-500/[0.07] blur-[110px]" />
                <div className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.025)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.025)_1px,transparent_1px)] bg-[size:48px_48px] [mask-image:linear-gradient(to_bottom,black,transparent_80%)]" />
              </div>

              <div className="relative mx-auto grid w-full max-w-7xl items-center gap-5 px-4 py-5 sm:gap-7 sm:px-6 sm:py-14 lg:min-h-[700px] lg:grid-cols-[1.02fr_0.98fr] lg:gap-x-12 lg:gap-y-8 lg:px-8 lg:py-20">
                <div className="max-w-2xl lg:col-start-1 lg:row-start-1 lg:self-end">
                  <div className="inline-flex items-center gap-2 rounded-full border border-rose-500/30 bg-rose-500/10 px-3 py-1 text-xs font-medium text-rose-200 sm:py-1.5">
                    <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                    {hero.badge}
                  </div>

                  <h1
                    className={`mt-3.5 text-balance font-bold text-white sm:mt-7 ${
                      locale === "ja"
                        ? "text-[1.85rem] leading-[1.22] tracking-[-0.02em] sm:text-5xl sm:leading-[1.18] lg:text-[3.35rem]"
                        : "text-[1.95rem] leading-[1.1] tracking-[-0.04em] sm:text-5xl sm:leading-[1.06] lg:text-6xl"
                    }`}
                  >
                    {hero.titlePrefix ? `${hero.titlePrefix} ` : ""}
                    <span className="bg-gradient-to-r from-rose-300 via-red-400 to-rose-500 bg-clip-text text-transparent">
                      {hero.titleHighlight}
                    </span>
                    {hero.titleSuffix ?? ""}
                  </h1>
                  <p className="mt-2.5 max-w-xl text-sm leading-6 text-zinc-400 sm:mt-6 sm:text-lg sm:leading-8">
                    {hero.description}
                  </p>

                  <div className="mt-6 hidden flex-wrap items-center gap-x-5 gap-y-3 sm:flex">
                    <button
                      type="button"
                      disabled={isOpeningSample}
                      onClick={() => void handleOpenSample("hero_primary")}
                      className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-rose-500/35 bg-rose-500/15 px-4 py-2 text-sm font-semibold text-rose-100 transition-colors hover:border-rose-400/60 hover:bg-rose-500/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-400 disabled:opacity-70"
                    >
                      <Play className="h-3.5 w-3.5 fill-current text-rose-300" aria-hidden="true" />
                      <span>{isOpeningSample ? hero.openingSample : hero.exploreSample}</span>
                    </button>
                    <a
                      href="#how-to-export"
                      className="inline-flex min-h-9 items-center gap-1.5 text-sm font-medium text-rose-200 underline-offset-4 transition-colors hover:text-rose-100 hover:underline"
                    >
                      <span>{hero.previewFirst}</span>
                      <ArrowDown className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    </a>
                  </div>
                </div>

                <div className="relative lg:col-start-2 lg:row-start-1 lg:row-span-2 lg:pl-4">
                  <div className="hidden sm:block absolute -inset-6 rounded-[2rem] bg-rose-500/[0.1] blur-2xl" />
                  <div className="relative rounded-[2rem] border border-white/10 bg-zinc-950/92 p-3 shadow-2xl shadow-black/40 sm:bg-zinc-950/75 sm:p-5 sm:backdrop-blur-xl">
                    {resumableMeta && (
                      <LocalSessionResumeBanner
                        platform="youtube-music"
                        locale={locale}
                        recordCount={resumableMeta.recordCount}
                        isResuming={isResumingLocal}
                        onResume={() => void handleResumeLocalSession()}
                        onClear={handleClearLocalSession}
                      />
                    )}
                    <YoutubeMusicUpload
                      locale={locale}
                      onComplete={(nextSession) => handleComplete(nextSession, "all")}
                      onOpenSample={() => void handleOpenSample("upload_card")}
                      isOpeningSample={isOpeningSample}
                    />
                  </div>
                </div>

                <div className="min-w-0 max-w-2xl lg:col-start-1 lg:row-start-2 lg:self-start">
                  <div className="no-scrollbar -mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-1 sm:mx-0 sm:grid sm:grid-cols-3 sm:overflow-visible sm:px-0 sm:pb-0">
                    {hero.promises.map((item, index) => {
                      const Icon = promiseIcons[index]
                      return (
                        <div
                          key={item.label}
                          className="w-[74vw] max-w-[260px] shrink-0 snap-start rounded-2xl border border-white/[0.08] bg-white/[0.035] p-3.5 backdrop-blur sm:w-auto sm:max-w-none sm:p-4"
                        >
                          <Icon className="h-4 w-4 text-rose-300" aria-hidden="true" />
                          <p className="mt-3 text-sm font-semibold text-white sm:mt-4">{item.label}</p>
                          <p className="mt-1 text-xs leading-5 text-zinc-500">{item.detail}</p>
                        </div>
                      )
                    })}
                  </div>

                  <div className="mt-5 flex items-start gap-3 text-xs leading-5 text-zinc-500 sm:mt-8 sm:text-sm sm:leading-6">
                    <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-rose-300 sm:mt-1" aria-hidden="true" />
                    <p>{hero.trustLine}</p>
                  </div>
                </div>
              </div>
            </section>

            {landingSections}
          </>
        )}
      </main>
    </>
  )
}

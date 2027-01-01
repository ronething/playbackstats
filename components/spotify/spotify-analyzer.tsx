"use client"

import type React from "react"
import { Suspense, startTransition, useCallback, useEffect, useRef, useState } from "react"
import dynamic from "next/dynamic"
import { useSearchParams } from "next/navigation"
import { ArrowDown, BarChart3, Clock3, Music2, Play, ShieldCheck, Sparkles } from "lucide-react"

import LocalSessionResumeBanner from "@/components/local-session-resume-banner"
import PlaybackHeader from "@/components/playback-header"
import SpotifyInteractivePreview from "@/components/spotify/spotify-interactive-preview"
import SpotifyUpload from "@/components/spotify/spotify-upload"
import { bucketRecordCount, trackEvent, type AnalyticsProperties } from "@/lib/analytics"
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
import { createSampleSpotifyDataset } from "@/lib/sample-datasets"
import {
  getSpotifyAvailableYears,
  type SpotifyAnalysisRange,
  type SpotifyDataset,
} from "@/lib/spotify-analysis"
import { consumeSpotifyDatasetSession } from "@/lib/spotify-dataset-store"
import { getSpotifyContent } from "@/lib/spotify-i18n"

function SpotifyDashboardSkeleton() {
  return (
    <div className="space-y-8 pb-20" aria-busy="true">
      <div className="flex flex-col gap-5 border-b border-white/10 pb-8 lg:flex-row lg:items-end lg:justify-between">
        <div className="max-w-2xl space-y-3">
          <div className="flex gap-2">
            <div className="h-6 w-32 animate-pulse rounded-full bg-[#1DB954]/20" />
            <div className="h-6 w-28 animate-pulse rounded-full bg-white/[0.06]" />
          </div>
          <div className="h-10 w-full max-w-md animate-pulse rounded-xl bg-white/10" />
          <div className="h-5 w-full max-w-sm animate-pulse rounded bg-white/[0.06]" />
        </div>
        <div className="flex flex-wrap gap-3">
          <div className="h-10 w-44 animate-pulse rounded-lg bg-white/[0.06]" />
          <div className="h-10 w-40 animate-pulse rounded-lg bg-white/[0.06]" />
          <div className="h-10 w-32 animate-pulse rounded-lg bg-amber-400/15" />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
        <div className="h-32 animate-pulse rounded-2xl bg-white/[0.04]" />
        <div className="h-32 animate-pulse rounded-2xl bg-white/[0.04]" />
        <div className="h-32 animate-pulse rounded-2xl bg-white/[0.04]" />
        <div className="h-32 animate-pulse rounded-2xl bg-white/[0.04]" />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="h-80 animate-pulse rounded-3xl bg-white/[0.03]" />
        <div className="h-80 animate-pulse rounded-3xl bg-white/[0.03]" />
      </div>
    </div>
  )
}

const SpotifyDashboard = dynamic(
  () => import("@/components/spotify/spotify-dashboard"),
  {
    ssr: false,
    loading: () => <SpotifyDashboardSkeleton />,
  },
)

const promiseIcons = [BarChart3, Music2, Clock3] as const

function syncSpotifyUrlView(
  mode: "dashboard" | "upload",
  options: {
    isSample?: boolean
    range?: SpotifyAnalysisRange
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
    window.history.replaceState({ spotifyView: mode }, "", next)
  } else {
    window.history.pushState({ spotifyView: mode }, "", next)
  }
}

function SpotifyUrlViewObserver({
  onUrlSync,
}: {
  onUrlSync: (serializedSearch: string) => void
}) {
  const searchParams = useSearchParams()
  const serialized = searchParams.toString()
  const prevSerializedRef = useRef<string | null>(null)

  useEffect(() => {
    if (prevSerializedRef.current === null) {
      prevSerializedRef.current = serialized
      return
    }
    if (prevSerializedRef.current === serialized) return
    prevSerializedRef.current = serialized
    onUrlSync(serialized)
  }, [serialized, onUrlSync])

  return null
}

interface SchedulerWithYield {
  yield?: () => Promise<void>
}

async function yieldToMain(): Promise<void> {
  if (typeof window !== "undefined") {
    const schedulerApi = (window as Window & { scheduler?: SchedulerWithYield }).scheduler
    if (schedulerApi && typeof schedulerApi.yield === "function") {
      await schedulerApi.yield()
      return
    }
  }
  await new Promise<void>((resolve) => {
    setTimeout(resolve, 0)
  })
}

function parseSpotifyPeriodParam(
  param: string | null,
  availableYears: number[],
): SpotifyAnalysisRange {
  if (!param || param === "all") return "all"
  if (param === "last12Months") return "last12Months"
  if (/^\d{4}$/.test(param)) {
    const year = Number(param)
    if (availableYears.includes(year)) return `year:${year}`
  }
  return "all"
}

interface SpotifyAnalyzerProps {
  locale?: Locale
  landingSections?: React.ReactNode
}

export default function SpotifyAnalyzer({ locale = "en", landingSections }: SpotifyAnalyzerProps) {
  const hero = getSpotifyContent(locale).hero
  const [dataset, setDataset] = useState<SpotifyDataset | null>(null)
  const [initialRange, setInitialRange] = useState<SpotifyAnalysisRange>("all")
  const [isOpeningSample, setIsOpeningSample] = useState(false)
  const [resumableMeta, setResumableMeta] = useState<LocalSessionMeta | null>(null)
  const [isResumingLocal, setIsResumingLocal] = useState(false)
  const lastDatasetRef = useRef<SpotifyDataset | null>(null)
  const prevHasDatasetRef = useRef(false)

  useEffect(() => {
    const hadDataset = prevHasDatasetRef.current
    const hasDataset = Boolean(dataset)
    prevHasDatasetRef.current = hasDataset
    if (hasDataset && !hadDataset) {
      window.scrollTo({ top: 0, behavior: "smooth" })
    }
  }, [dataset])

  const syncStateFromSearchParams = useCallback((params: URLSearchParams) => {
    const view = params.get("view")
    const wantsSample = params.get("sample") === "1"

    if (view !== "dashboard") {
      if (wantsSample) {
        const sampleDataset = createSampleSpotifyDataset()
        const sampleRange = parseSpotifyPeriodParam(
          params.get("period"),
          getSpotifyAvailableYears(sampleDataset),
        )
        lastDatasetRef.current = sampleDataset
        setInitialRange(sampleRange)
        setDataset((prev) => (prev?.isSample ? prev : sampleDataset))
        syncSpotifyUrlView("dashboard", { isSample: true, range: sampleRange, replace: true })
        return
      }
      setDataset(null)
      setInitialRange("all")
      return
    }

    if (wantsSample) {
      const sampleDataset = lastDatasetRef.current?.isSample
        ? lastDatasetRef.current
        : createSampleSpotifyDataset()
      const sampleRange = parseSpotifyPeriodParam(
        params.get("period"),
        getSpotifyAvailableYears(sampleDataset),
      )
      lastDatasetRef.current = sampleDataset
      setInitialRange(sampleRange)
      setDataset((prev) => (prev?.isSample ? prev : sampleDataset))
      return
    }

    const cached = lastDatasetRef.current
    if (cached && !cached.isSample) {
      const cachedRange = parseSpotifyPeriodParam(
        params.get("period"),
        getSpotifyAvailableYears(cached),
      )
      setInitialRange(cachedRange)
      setDataset((prev) => prev ?? cached)
      return
    }

    setDataset(null)
    setInitialRange("all")
    syncSpotifyUrlView("upload", { replace: true })
  }, [])

  const handleUrlSync = useCallback(
    (serializedSearch: string) => {
      syncStateFromSearchParams(new URLSearchParams(serializedSearch))
    },
    [syncStateFromSearchParams],
  )

  useEffect(() => {
    let cancelled = false
    const checkoutCallback = cleanCheckoutCallbackUrl()
    const inMemory = consumeSpotifyDatasetSession()
    if (inMemory?.dataset?.streams?.length) {
      const nextRange = inMemory.range ?? "all"
      lastDatasetRef.current = inMemory.dataset
      if (!inMemory.dataset.isSample) {
        void savePendingDataset("spotify", inMemory.dataset)
        saveLocalSessionMeta("spotify", {
          recordCount: inMemory.dataset.streams.length,
          locale,
        })
      }
      setInitialRange(nextRange)
      setDataset(inMemory.dataset)
      syncSpotifyUrlView("dashboard", {
        isSample: Boolean(inMemory.dataset.isSample),
        range: nextRange,
        replace: true,
      })
      return
    }
    if (lastDatasetRef.current?.streams?.length) {
      return
    }
    void (async () => {
      const params = new URLSearchParams(window.location.search)
      const wantsDashboard = params.get("view") === "dashboard"
      const shouldAutoRestore = Boolean(checkoutCallback) || wantsDashboard

      if (shouldAutoRestore) {
        const persisted = await loadPendingDataset<SpotifyDataset>("spotify")
        if (!cancelled && persisted?.streams?.length) {
          if (!persisted.isSample) {
            saveLocalSessionMeta("spotify", {
              recordCount: persisted.streams.length,
              locale,
            })
          }
          const persistedRange = parseSpotifyPeriodParam(
            params.get("period"),
            getSpotifyAvailableYears(persisted),
          )
          lastDatasetRef.current = persisted
          setInitialRange(persistedRange)
          setDataset(persisted)
          syncSpotifyUrlView("dashboard", {
            isSample: Boolean(persisted.isSample),
            range: persistedRange,
            replace: true,
          })
          return
        }
      } else {
        const meta = getLocalSessionMeta("spotify")
        if (!cancelled && meta) {
          setResumableMeta(meta)
        }
      }

      if (!cancelled && params.get("sample") === "1") {
        const sampleDataset = createSampleSpotifyDataset()
        const sampleRange = parseSpotifyPeriodParam(
          params.get("period"),
          getSpotifyAvailableYears(sampleDataset),
        )
        lastDatasetRef.current = sampleDataset
        setInitialRange(sampleRange)
        setDataset(sampleDataset)
        syncSpotifyUrlView("dashboard", { isSample: true, range: sampleRange, replace: true })
      } else if (!cancelled && wantsDashboard) {
        syncSpotifyUrlView("upload", { replace: true, preserveHash: true })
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

  const handleComplete = useCallback((nextDataset: SpotifyDataset, nextRange: SpotifyAnalysisRange = "all") => {
    lastDatasetRef.current = nextDataset
    if (!nextDataset.isSample) {
      void savePendingDataset("spotify", nextDataset)
      saveLocalSessionMeta("spotify", {
        recordCount: nextDataset.streams.length,
        locale,
      })
      setResumableMeta({
        platform: "spotify",
        recordCount: nextDataset.streams.length,
        savedAt: Date.now(),
        locale,
      })
    }
    syncSpotifyUrlView("dashboard", {
      isSample: Boolean(nextDataset.isSample),
      range: nextRange,
    })
    trackEvent("spotify_dashboard_view", {
      source_format: nextDataset.source.format,
      record_count_bucket: bucketRecordCount(nextDataset.streams.length),
      is_sample: Boolean(nextDataset.isSample),
      locale,
    })
    setInitialRange(nextRange)
    startTransition(() => {
      setDataset(nextDataset)
    })
  }, [locale])

  const handleResumeLocalSession = useCallback(async () => {
    if (isResumingLocal) return
    setIsResumingLocal(true)
    try {
      const cached =
        lastDatasetRef.current && !lastDatasetRef.current.isSample
          ? lastDatasetRef.current
          : await loadPendingDataset<SpotifyDataset>("spotify")
      if (cached?.streams?.length) {
        trackEvent("local_session_resume", { platform: "spotify", locale, surface: "landing" })
        handleComplete(cached, "all")
      } else {
        clearLocalSessionMeta("spotify")
        setResumableMeta(null)
      }
    } finally {
      setIsResumingLocal(false)
    }
  }, [handleComplete, isResumingLocal, locale])

  const handleClearLocalSession = useCallback(() => {
    trackEvent("local_session_clear", { platform: "spotify", locale, surface: "landing" })
    lastDatasetRef.current = null
    clearLocalSessionMeta("spotify")
    void clearPendingDataset("spotify")
    setResumableMeta(null)
  }, [locale])

  const handleOpenSample = useCallback(
    async (
      nextRange: SpotifyAnalysisRange = "all",
      surface = "landing",
      extraMeta?: AnalyticsProperties,
    ) => {
      if (isOpeningSample) return
      setIsOpeningSample(true)
      trackEvent("sample_recap_open", {
        platform: "spotify",
        locale,
        surface,
        ...extraMeta,
      })
      // Yield before constructing the sample dataset & mounting charts so click feedback paints cleanly (INP).
      await yieldToMain()
      const sampleDataset = createSampleSpotifyDataset()
      handleComplete(sampleDataset, nextRange)
      setIsOpeningSample(false)
    },
    [handleComplete, isOpeningSample, locale],
  )

  const handleReset = () => {
    syncSpotifyUrlView("upload")
    setDataset(null)
    setInitialRange("all")
    window.scrollTo({ top: 0, behavior: "smooth" })
  }

  const isDashboard = Boolean(dataset)

  return (
    <>
      <Suspense fallback={null}>
        <SpotifyUrlViewObserver onUrlSync={handleUrlSync} />
      </Suspense>
      <PlaybackHeader
        activePlatform="spotify"
        guideHref={isDashboard ? undefined : "#how-to-export"}
        locale={locale}
        showLanguageSwitcher={!isDashboard}
      />

      <main id="main-content">
        {dataset ? (
          <section
            key="spotify-dashboard-shell"
            id="spotify-dashboard"
            aria-label={hero.loadingDashboard}
            className="mx-auto min-h-[100dvh] w-full max-w-7xl px-4 pt-10 sm:px-6 lg:px-8"
          >
            <SpotifyDashboard dataset={dataset} initialRange={initialRange} locale={locale} onReset={handleReset} />
          </section>
        ) : (
          <>
            <section id="spotify-upload" className="relative overflow-hidden border-b border-white/[0.07]">
        <div className="pointer-events-none absolute inset-0">
          <div className="hidden sm:block absolute left-[-14rem] top-[-12rem] h-[32rem] w-[32rem] rounded-full bg-[#1DB954]/10 blur-[100px]" />
          <div className="hidden sm:block absolute right-[-12rem] top-[6rem] h-[30rem] w-[30rem] rounded-full bg-emerald-300/[0.06] blur-[110px]" />
          <div className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.025)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.025)_1px,transparent_1px)] bg-[size:48px_48px] [mask-image:linear-gradient(to_bottom,black,transparent_80%)]" />
        </div>

        <div className="relative mx-auto grid w-full max-w-7xl items-center gap-5 px-4 py-5 sm:gap-7 sm:px-6 sm:py-14 lg:min-h-[720px] lg:grid-cols-[1.02fr_0.98fr] lg:gap-x-12 lg:gap-y-8 lg:px-8 lg:py-20">
          <div className="max-w-2xl lg:col-start-1 lg:row-start-1 lg:self-end">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#1DB954]/25 bg-[#1DB954]/10 px-3 py-1 text-xs font-medium text-[#4ade80] sm:py-1.5">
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
              <span className="bg-gradient-to-r from-[#1ed760] via-emerald-300 to-[#1DB954] bg-clip-text text-transparent">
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
                onClick={() => void handleOpenSample("all", "hero_primary")}
                className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-[#1DB954]/35 bg-[#1DB954]/12 px-4 py-2 text-sm font-semibold text-emerald-100 transition-colors hover:border-[#1DB954]/60 hover:bg-[#1DB954]/22 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4ade80] disabled:opacity-70"
              >
                <Play className="h-3.5 w-3.5 fill-current text-[#4ade80]" aria-hidden="true" />
                <span>{isOpeningSample ? hero.openingSample : hero.exploreSample}</span>
              </button>
              <a
                href="#live-preview"
                data-rybbit-event="spotify_hero_preview_jump"
                data-rybbit-prop-locale={locale}
                className="inline-flex min-h-9 items-center gap-1.5 text-sm font-medium text-emerald-200 underline-offset-4 transition-colors hover:text-emerald-100 hover:underline"
              >
                <span>{hero.previewFirst}</span>
                <ArrowDown className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              </a>
            </div>
          </div>

          <div className="relative lg:col-start-2 lg:row-start-1 lg:row-span-2 lg:pl-4">
            <div className="hidden sm:block absolute -inset-6 rounded-[2rem] bg-[#1DB954]/[0.1] blur-2xl" />
            <div className="relative rounded-[2rem] border border-white/10 bg-zinc-950/92 p-3 shadow-2xl shadow-black/40 sm:bg-zinc-950/70 sm:p-5 sm:backdrop-blur-xl">
              {resumableMeta && (
                <LocalSessionResumeBanner
                  platform="spotify"
                  locale={locale}
                  recordCount={resumableMeta.recordCount}
                  isResuming={isResumingLocal}
                  onResume={() => void handleResumeLocalSession()}
                  onClear={handleClearLocalSession}
                />
              )}
              <SpotifyUpload
                locale={locale}
                onComplete={(nextDataset) => handleComplete(nextDataset, "all")}
                onOpenSample={() => void handleOpenSample("all", "landing")}
                isOpeningSample={isOpeningSample}
              />
            </div>
          </div>

          <div className="min-w-0 max-w-2xl lg:col-start-1 lg:row-start-2 lg:self-start">
            <div className="no-scrollbar -mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-1 sm:mx-0 sm:grid sm:grid-cols-3 sm:overflow-visible sm:px-0 sm:pb-0">
              {hero.promises.map((item, index) => {
                const Icon = promiseIcons[index]
                return (
                  <div key={item.label} className="w-[74vw] max-w-[260px] shrink-0 snap-start rounded-2xl border border-white/[0.08] bg-white/[0.035] p-3.5 backdrop-blur sm:w-auto sm:max-w-none sm:p-4">
                    <Icon className="h-4 w-4 text-[#4ade80]" aria-hidden="true" />
                    <p className="mt-3 text-sm font-semibold text-white sm:mt-4">{item.label}</p>
                    <p className="mt-1 text-xs leading-5 text-zinc-500">{item.detail}</p>
                  </div>
                )
              })}
            </div>

            <div className="mt-5 flex items-start gap-3 text-xs leading-5 text-zinc-500 sm:mt-8 sm:text-sm sm:leading-6">
              <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-[#4ade80] sm:mt-1" aria-hidden="true" />
              <p>{hero.trustLine}</p>
            </div>
          </div>
        </div>
      </section>

            <SpotifyInteractivePreview
              locale={locale}
              onOpenSample={(nextRange, surface, meta) => void handleOpenSample(nextRange, surface, meta)}
              isOpeningSample={isOpeningSample}
            />

            {landingSections}
          </>
        )}
      </main>
    </>
  )
}

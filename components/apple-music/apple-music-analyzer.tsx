"use client"

import type React from "react"
import { Suspense, startTransition, useCallback, useEffect, useRef, useState } from "react"
import dynamic from "next/dynamic"
import { useSearchParams } from "next/navigation"
import { ArrowDown, Disc3, Headphones, History, ReceiptText, ShieldCheck } from "lucide-react"

import AppleMusicInteractivePreview from "@/components/apple-music/apple-music-interactive-preview"
import AppleMusicUpload from "@/components/apple-music/apple-music-upload"
import PlaybackHeader from "@/components/playback-header"
import { bucketRecordCount, trackEvent } from "@/lib/analytics"
import {
  getAppleMusicAvailableYears,
  type AppleMusicAnalysisRange,
  type AppleMusicDataset,
} from "@/lib/apple-music-analysis"
import {
  consumeAppleMusicDatasetSession,
  type InMemoryAppleMusicSession,
} from "@/lib/apple-music-dataset-store"
import { getAppleMusicContent } from "@/lib/apple-music-i18n"
import { createSampleAppleMusicDataset } from "@/lib/apple-music-sample-datasets"
import type { Locale } from "@/lib/i18n"
import {
  cleanCheckoutCallbackUrl,
  clearPendingDataset,
  loadPendingDataset,
} from "@/lib/recap-plus-client"

function AppleMusicDashboardSkeleton() {
  return (
    <div className="mx-auto max-w-6xl space-y-10 px-4 py-12 sm:px-6 lg:px-8" aria-busy="true">
      <div className="space-y-3 border-b border-white/[0.08] pb-8">
        <div className="h-4 w-48 animate-pulse rounded bg-white/[0.08]" />
        <div className="h-11 w-full max-w-xl animate-pulse rounded-lg bg-white/10" />
        <div className="h-5 w-full max-w-md animate-pulse rounded bg-white/[0.06]" />
      </div>
      <div className="grid grid-cols-2 gap-6 border-b border-white/[0.08] pb-10 lg:grid-cols-4">
        <div className="h-20 animate-pulse rounded bg-white/[0.04]" />
        <div className="h-20 animate-pulse rounded bg-white/[0.04]" />
        <div className="h-20 animate-pulse rounded bg-white/[0.04]" />
        <div className="h-20 animate-pulse rounded bg-white/[0.04]" />
      </div>
    </div>
  )
}

const AppleMusicDashboard = dynamic(() => import("@/components/apple-music/apple-music-dashboard"), {
  ssr: false,
  loading: () => <AppleMusicDashboardSkeleton />,
})

const promiseIcons = [Disc3, Headphones, ReceiptText] as const

function parsePeriodParam(
  raw: string | null,
  availableYears: number[],
): AppleMusicAnalysisRange {
  if (!raw || raw === "all") return "all"
  if (raw === "last12Months") return "last12Months"
  const normalized = raw.replace(/^year:/, "")
  if (/^\d{4}$/.test(normalized)) {
    const yr = Number(normalized)
    if (availableYears.includes(yr)) return `year:${yr}`
  }
  return "all"
}

function syncAppleMusicUrlView(
  mode: "dashboard" | "upload",
  options: {
    isSample?: boolean
    range?: AppleMusicAnalysisRange
    replace?: boolean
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
      if (options.range === "all") url.searchParams.delete("period")
      else if (options.range === "last12Months") url.searchParams.set("period", "last12Months")
      else url.searchParams.set("period", options.range.replace("year:", ""))
    }
  } else {
    url.searchParams.delete("view")
    url.searchParams.delete("sample")
    url.searchParams.delete("period")
  }
  url.hash = ""
  const current = `${window.location.pathname}${window.location.search}${window.location.hash}`
  const next = `${url.pathname}${url.search}${url.hash}`
  if (current === next) return
  if (options.replace) {
    window.history.replaceState({ appleMusicView: mode }, "", next)
  } else {
    window.history.pushState({ appleMusicView: mode }, "", next)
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

interface AppleMusicAnalyzerProps {
  locale?: Locale
  landingSections?: React.ReactNode
}

export default function AppleMusicAnalyzer({
  locale = "en",
  landingSections,
}: AppleMusicAnalyzerProps) {
  const hero = getAppleMusicContent(locale).hero
  const [session, setSession] = useState<InMemoryAppleMusicSession | null>(null)
  const [initialRange, setInitialRange] = useState<AppleMusicAnalysisRange>("all")
  const [isOpeningSample, setIsOpeningSample] = useState(false)
  const prevHasSessionRef = useRef(false)
  const lastTrackedSessionKeyRef = useRef<string | null>(null)

  useEffect(() => {
    const hadSession = prevHasSessionRef.current
    const hasSession = Boolean(session)
    prevHasSessionRef.current = hasSession
    if (hasSession && !hadSession) {
      window.scrollTo({ top: 0, behavior: "smooth" })
    }
    if (!session) {
      lastTrackedSessionKeyRef.current = null
      return
    }
    const sessionKey = `${session.isSample ? "sample" : "real"}:${session.dataset.source.format}:${session.dataset.plays.length}`
    if (lastTrackedSessionKeyRef.current !== sessionKey) {
      lastTrackedSessionKeyRef.current = sessionKey
      trackEvent("apple_music_dashboard_view", {
        source: session.isSample ? "sample_recap" : "real_upload",
        source_format: session.dataset.source.format,
        record_count_bucket: bucketRecordCount(session.dataset.plays.length),
        is_sample: Boolean(session.isSample),
        locale,
      })
    }
  }, [locale, session])

  const openSample = useCallback(
    (range: AppleMusicAnalysisRange = "all", source = "hero", replace = false) => {
      setIsOpeningSample(true)
      const dataset = createSampleAppleMusicDataset()
      const nextSession: InMemoryAppleMusicSession = {
        dataset,
        range,
        isSample: true,
      }
      trackEvent("sample_recap_open", { platform: "apple-music", source, locale })
      startTransition(() => {
        setInitialRange(range)
        setSession(nextSession)
        setIsOpeningSample(false)
      })
      syncAppleMusicUrlView("dashboard", {
        isSample: true,
        range,
        replace,
      })
    },
    [locale],
  )

  const handleDatasetReady = useCallback((dataset: AppleMusicDataset) => {
    const nextSession: InMemoryAppleMusicSession = {
      dataset,
      range: "all",
      isSample: false,
    }
    startTransition(() => {
      setInitialRange("all")
      setSession(nextSession)
    })
    syncAppleMusicUrlView("dashboard", { isSample: false, range: "all" })
  }, [])

  const handleReset = useCallback(() => {
    setSession(null)
    syncAppleMusicUrlView("upload")
  }, [])

  const syncStateFromSearchParams = useCallback(
    (params: URLSearchParams, options?: { trackUrlSample?: boolean }) => {
      const sampleParam = params.get("sample")
      const view = params.get("view")
      if (sampleParam === "1" || sampleParam === "true") {
        const dataset = createSampleAppleMusicDataset()
        const range = parsePeriodParam(params.get("period"), getAppleMusicAvailableYears(dataset))
        if (options?.trackUrlSample) {
          trackEvent("sample_recap_open", { platform: "apple-music", source: "url_param", locale })
        }
        setInitialRange(range)
        setSession({ dataset, range, isSample: true })
        syncAppleMusicUrlView("dashboard", { isSample: true, range, replace: true })
        return
      }
      if (view !== "dashboard") {
        setSession(null)
      }
    },
    [locale],
  )

  useEffect(() => {
    const handoff = consumeAppleMusicDatasetSession()
    if (handoff) {
      startTransition(() => {
        setInitialRange(handoff.range ?? "all")
        setSession(handoff)
      })
      syncAppleMusicUrlView("dashboard", {
        isSample: handoff.isSample,
        range: handoff.range ?? "all",
        replace: true,
      })
      return
    }

    const params = new URLSearchParams(window.location.search)
    const callback = cleanCheckoutCallbackUrl()
    if (callback) {
      void loadPendingDataset<InMemoryAppleMusicSession>("apple-music").then((pending) => {
        if (pending) {
          void clearPendingDataset("apple-music")
          setInitialRange(pending.range ?? "all")
          setSession(pending)
          syncAppleMusicUrlView("dashboard", {
            isSample: false,
            range: pending.range ?? "all",
            replace: true,
          })
        }
      })
      return
    }

    if (params.has("sample")) {
      startTransition(() => {
        syncStateFromSearchParams(params, { trackUrlSample: true })
      })
    }
  }, [syncStateFromSearchParams])

  const handleUrlSync = useCallback(
    (serialized: string) => {
      syncStateFromSearchParams(new URLSearchParams(serialized))
    },
    [syncStateFromSearchParams],
  )

  const isDashboard = Boolean(session)

  return (
    <>
      <Suspense fallback={null}>
        <UrlSyncObserver onUrlSync={handleUrlSync} />
      </Suspense>
      <PlaybackHeader
        activePlatform="apple-music"
        guideHref={isDashboard ? undefined : "#how-to-export"}
        locale={locale}
        showLanguageSwitcher={!isDashboard}
      />

      <main id="main-content" className="min-h-[75vh]">
        {session ? (
          <AppleMusicDashboard
            session={session}
            initialRange={initialRange}
            locale={locale}
            onReset={handleReset}
          />
        ) : (
          <>
            {/* Apple Music Crimson Split-Screen Hero */}
            <section id="upload" className="relative overflow-hidden border-b border-white/[0.07]">
              <div className="pointer-events-none absolute inset-0">
                <div className="hidden sm:block absolute left-[-14rem] top-[-12rem] h-[34rem] w-[34rem] rounded-full bg-[#FA233B]/[0.12] blur-[120px]" />
                <div className="hidden sm:block absolute right-[-12rem] top-[12rem] h-[26rem] w-[26rem] rounded-full bg-[#FB5C74]/[0.07] blur-[120px]" />
                <div className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.025)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.025)_1px,transparent_1px)] bg-[size:48px_48px] [mask-image:linear-gradient(to_bottom,black,transparent_82%)]" />
              </div>

              <div className="relative mx-auto grid w-full max-w-7xl items-center gap-5 px-4 py-5 sm:gap-7 sm:px-6 sm:py-14 lg:min-h-[680px] lg:grid-cols-[1.02fr_0.98fr] lg:gap-x-12 lg:gap-y-8 lg:px-8 lg:py-20">
                <div className="max-w-2xl lg:col-start-1 lg:row-start-1 lg:self-end">
                  <div className="inline-flex items-center gap-2 rounded-full border border-[#FA233B]/35 bg-[#FA233B]/[0.12] px-3 py-1 text-xs font-medium text-[#FECDD3] sm:py-1.5">
                    <ShieldCheck className="h-3.5 w-3.5 text-[#FB5C74]" aria-hidden="true" />
                    <span>{hero.badge}</span>
                  </div>

                  <h1
                    className={`mt-3.5 text-balance text-[1.95rem] font-bold text-white sm:mt-7 sm:text-5xl lg:text-6xl ${
                      locale === "ja"
                        ? "leading-[1.2] tracking-[-0.02em] sm:leading-[1.18] lg:leading-[1.15]"
                        : "leading-[1.1] tracking-[-0.04em] sm:leading-[1.06]"
                    }`}
                  >
                    {hero.titlePrefix}{" "}
                    <span className="bg-gradient-to-r from-[#FA233B] to-[#FB5C74] bg-clip-text text-transparent">
                      {hero.titleHighlight}
                    </span>
                    {hero.titleSuffix}
                  </h1>

                  <p className="mt-2.5 max-w-xl text-sm leading-6 text-zinc-400 sm:mt-6 sm:text-lg sm:leading-8">
                    {hero.description}
                  </p>
                </div>

                <div className="relative lg:col-start-2 lg:row-start-1 lg:row-span-2 lg:pl-4">
                  <div className="hidden sm:block absolute -inset-6 rounded-[2rem] bg-[#FA233B]/[0.08] blur-2xl" />
                  <div className="relative rounded-[1.75rem] border border-white/10 bg-[#140e11]/95 p-3.5 shadow-2xl shadow-black/45 sm:rounded-[2rem] sm:bg-[#140e11]/90 sm:p-5 sm:backdrop-blur-xl">
                    <AppleMusicUpload
                      locale={locale}
                      surface="apple_music_hero"
                      onComplete={handleDatasetReady}
                      onOpenSample={() => openSample("all", "upload_box")}
                      isOpeningSample={isOpeningSample}
                    />
                  </div>
                </div>

                <div className="min-w-0 max-w-2xl lg:col-start-1 lg:row-start-2 lg:self-start">
                  <div className="no-scrollbar -mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-1 sm:mx-0 sm:grid sm:grid-cols-3 sm:overflow-visible sm:px-0 sm:pb-0">
                    {hero.promises.map((item, idx) => {
                      const Icon = promiseIcons[idx]
                      return (
                        <div
                          key={item.label}
                          className="w-[74vw] max-w-[260px] shrink-0 snap-start rounded-2xl border border-white/[0.08] bg-white/[0.03] p-3.5 backdrop-blur sm:w-auto sm:max-w-none sm:p-4"
                        >
                          <Icon className="h-4 w-4 text-[#FB5C74]" aria-hidden="true" />
                          <p className="mt-3 text-sm font-semibold text-white sm:mt-4">{item.label}</p>
                          <p className="mt-1 text-xs leading-5 text-zinc-400">{item.detail}</p>
                        </div>
                      )
                    })}
                  </div>

                  <div className="mt-5 flex items-start gap-3 text-xs leading-5 text-zinc-500 sm:mt-7 sm:text-sm sm:leading-6">
                    <History className="mt-0.5 h-4 w-4 shrink-0 text-[#FB5C74] sm:mt-1" aria-hidden="true" />
                    <p>{hero.trustLine}</p>
                  </div>

                  <a
                    href="#live-preview"
                    className="mt-4 inline-flex min-h-9 items-center gap-1.5 text-sm font-medium text-[#FDA4AF] underline-offset-4 transition-colors hover:text-white hover:underline"
                  >
                    <span>{hero.previewFirst}</span>
                    <ArrowDown className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  </a>
                </div>
              </div>
            </section>

            {/* Interactive Sample Preview with Real Album Art */}
            <AppleMusicInteractivePreview
              locale={locale}
              onOpenSample={(range, surface) => openSample(range, surface)}
              isOpeningSample={isOpeningSample}
            />

            {landingSections}
          </>
        )}
      </main>
    </>
  )
}

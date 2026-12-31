"use client"

import type React from "react"
import { Suspense, startTransition, useCallback, useEffect, useRef, useState } from "react"
import dynamic from "next/dynamic"
import { useSearchParams } from "next/navigation"
import { ArrowDown, Film, Flame, History, ReceiptText, ShieldCheck } from "lucide-react"

import NetflixInteractivePreview from "@/components/netflix/netflix-interactive-preview"
import NetflixUpload from "@/components/netflix/netflix-upload"
import PlaybackHeader from "@/components/playback-header"
import { bucketRecordCount, trackEvent } from "@/lib/analytics"
import type { Locale } from "@/lib/i18n"
import {
  getNetflixAvailableYears,
  type NetflixAnalysisRange,
  type NetflixDataset,
} from "@/lib/netflix-analysis"
import {
  consumeNetflixDatasetSession,
  type InMemoryNetflixSession,
} from "@/lib/netflix-dataset-store"
import { getNetflixContent } from "@/lib/netflix-i18n"
import {
  createQuickSampleNetflixDataset,
  createSampleNetflixDataset,
} from "@/lib/netflix-sample-datasets"
import {
  cleanCheckoutCallbackUrl,
  clearPendingDataset,
  loadPendingDataset,
} from "@/lib/recap-plus-client"

function NetflixDashboardSkeleton() {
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

const NetflixDashboard = dynamic(() => import("@/components/netflix/netflix-dashboard"), {
  ssr: false,
  loading: () => <NetflixDashboardSkeleton />,
})

const promiseIcons = [Film, Flame, ReceiptText] as const

function parsePeriodParam(
  raw: string | null,
  availableYears: number[],
): NetflixAnalysisRange {
  if (!raw || raw === "all") return "all"
  if (raw === "last12Months") return "last12Months"
  const normalized = raw.replace(/^year:/, "")
  if (/^\d{4}$/.test(normalized)) {
    const yr = Number(normalized)
    if (availableYears.includes(yr)) return `year:${yr}`
  }
  return "all"
}

function syncNetflixUrlView(
  mode: "dashboard" | "upload",
  options: {
    isSample?: boolean
    sampleMode?: "deep_gdpr" | "quick_csv"
    range?: NetflixAnalysisRange
    replace?: boolean
  } = {},
): void {
  if (typeof window === "undefined") return
  const url = new URL(window.location.href)
  if (mode === "dashboard") {
    url.searchParams.set("view", "dashboard")
    if (options.isSample) {
      url.searchParams.set("sample", options.sampleMode === "quick_csv" ? "quick" : "1")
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
    window.history.replaceState({ netflixView: mode }, "", next)
  } else {
    window.history.pushState({ netflixView: mode }, "", next)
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

interface NetflixAnalyzerProps {
  locale?: Locale
  landingSections?: React.ReactNode
}

export default function NetflixAnalyzer({
  locale = "en",
  landingSections,
}: NetflixAnalyzerProps) {
  const hero = getNetflixContent(locale).hero
  const [session, setSession] = useState<InMemoryNetflixSession | null>(null)
  const [initialRange, setInitialRange] = useState<NetflixAnalysisRange>("all")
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
    const sessionKey = `${session.isSample ? "sample" : "real"}:${session.dataset.source.mode}:${session.dataset.events.length}`
    if (lastTrackedSessionKeyRef.current !== sessionKey) {
      lastTrackedSessionKeyRef.current = sessionKey
      trackEvent("netflix_dashboard_view", {
        source: session.isSample ? "sample_recap" : "real_upload",
        mode: session.dataset.source.mode,
        record_count_bucket: bucketRecordCount(session.dataset.events.length),
        is_sample: Boolean(session.isSample),
        locale,
      })
    }
  }, [locale, session])

  const openSample = useCallback(
    (
      range: NetflixAnalysisRange = "all",
      source = "hero",
      sampleMode: "deep_gdpr" | "quick_csv" = "deep_gdpr",
      replace = false,
    ) => {
      setIsOpeningSample(true)
      const dataset =
        sampleMode === "quick_csv" ? createQuickSampleNetflixDataset() : createSampleNetflixDataset()
      const nextSession: InMemoryNetflixSession = {
        dataset,
        range,
        isSample: true,
      }
      trackEvent("sample_recap_open", { platform: "netflix", source, sample_mode: sampleMode, locale })
      startTransition(() => {
        setInitialRange(range)
        setSession(nextSession)
        setIsOpeningSample(false)
      })
      syncNetflixUrlView("dashboard", {
        isSample: true,
        sampleMode,
        range,
        replace,
      })
    },
    [locale],
  )

  const handleDatasetReady = useCallback((dataset: NetflixDataset) => {
    const nextSession: InMemoryNetflixSession = {
      dataset,
      range: "all",
      isSample: false,
    }
    startTransition(() => {
      setInitialRange("all")
      setSession(nextSession)
    })
    syncNetflixUrlView("dashboard", { isSample: false, range: "all" })
  }, [])

  const handleReset = useCallback(() => {
    setSession(null)
    syncNetflixUrlView("upload")
  }, [])

  const syncStateFromSearchParams = useCallback(
    (params: URLSearchParams, options?: { trackUrlSample?: boolean }) => {
      const sampleParam = params.get("sample")
      const view = params.get("view")
      if (sampleParam === "1" || sampleParam === "true" || sampleParam === "quick") {
        const sampleMode = sampleParam === "quick" ? "quick_csv" : "deep_gdpr"
        const dataset =
          sampleParam === "quick" ? createQuickSampleNetflixDataset() : createSampleNetflixDataset()
        const range = parsePeriodParam(params.get("period"), getNetflixAvailableYears(dataset))
        if (options?.trackUrlSample) {
          trackEvent("sample_recap_open", {
            platform: "netflix",
            source: "url_param",
            sample_mode: sampleMode,
            locale,
          })
        }
        setInitialRange(range)
        setSession({ dataset, range, isSample: true })
        syncNetflixUrlView("dashboard", { isSample: true, sampleMode, range, replace: true })
        return
      }
      if (view !== "dashboard") {
        setSession(null)
      }
    },
    [locale],
  )

  useEffect(() => {
    const handoff = consumeNetflixDatasetSession()
    if (handoff) {
      startTransition(() => {
        setInitialRange(handoff.range ?? "all")
        setSession(handoff)
      })
      syncNetflixUrlView("dashboard", {
        isSample: handoff.isSample,
        range: handoff.range ?? "all",
        replace: true,
      })
      return
    }

    const params = new URLSearchParams(window.location.search)
    const callback = cleanCheckoutCallbackUrl()
    if (callback) {
      void loadPendingDataset<InMemoryNetflixSession>("netflix").then((pending) => {
        if (pending) {
          void clearPendingDataset("netflix")
          setInitialRange(pending.range ?? "all")
          setSession(pending)
          syncNetflixUrlView("dashboard", {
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

  return (
    <>
      <Suspense fallback={null}>
        <UrlSyncObserver onUrlSync={handleUrlSync} />
      </Suspense>
      <PlaybackHeader
        activePlatform="netflix"
        guideHref="#how-to-export"
        locale={locale}
        showLanguageSwitcher
      />

      {session ? (
        <main id="main-content" className="min-h-[80vh]">
          <NetflixDashboard
            session={session}
            initialRange={initialRange}
            locale={locale}
            onReset={handleReset}
            onSwitchSampleMode={(mode) => openSample("all", "dashboard_switch", mode, true)}
            onUpgradeDataset={handleDatasetReady}
          />
        </main>
      ) : (
        <main id="main-content">
          <section id="upload" className="relative overflow-hidden border-b border-white/[0.07]">
            <div className="pointer-events-none absolute inset-0">
              <div className="absolute left-[-14rem] top-[-16rem] h-[34rem] w-[34rem] rounded-full bg-[#E50914]/[0.12] blur-[110px]" />
              <div className="absolute right-[-12rem] top-[4rem] h-[28rem] w-[28rem] rounded-full bg-amber-500/[0.06] blur-[110px]" />
              <div className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.025)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.025)_1px,transparent_1px)] bg-[size:48px_48px] [mask-image:linear-gradient(to_bottom,black,transparent_88%)]" />
            </div>

            <div className="relative mx-auto grid w-full max-w-7xl gap-8 px-4 py-10 sm:px-6 sm:py-16 lg:grid-cols-[1.06fr_0.94fr] lg:items-center lg:gap-12 lg:px-8 lg:py-20">
              <div className="min-w-0">
                <div className="inline-flex items-center gap-2 rounded-full border border-[#E50914]/35 bg-[#E50914]/[0.12] px-3 py-1.5 text-xs font-medium text-[#FCA5A5]">
                  <Film className="h-3.5 w-3.5 text-[#F87171]" aria-hidden="true" />
                  <span>{hero.eyebrow}</span>
                </div>

                <h1
                  className={`mt-5 font-bold text-white sm:mt-7 ${
                    locale === "ja"
                      ? "text-3xl leading-[1.24] tracking-[-0.02em] sm:text-5xl sm:leading-[1.18]"
                      : "text-balance text-4xl tracking-[-0.04em] sm:text-5xl lg:text-[3.4rem] lg:leading-[1.06]"
                  }`}
                >
                  {hero.titleLead}{" "}
                  <span className="bg-gradient-to-r from-[#FF3B45] via-[#FCA5A5] to-amber-200 bg-clip-text text-transparent">
                    {hero.titleAccent}
                  </span>{" "}
                  {hero.titleTail}
                </h1>

                <p className="mt-5 max-w-xl text-sm leading-7 text-zinc-400 sm:text-base sm:leading-7">
                  {hero.description}
                </p>

                <div className="mt-6 flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    disabled={isOpeningSample}
                    onClick={() => openSample("all", "hero", "deep_gdpr")}
                    className="inline-flex h-11 items-center gap-2 rounded-xl border border-white/15 bg-white/[0.06] px-4 text-sm font-semibold text-white transition-colors hover:bg-white/[0.12] disabled:opacity-60"
                  >
                    <History className="h-4 w-4 text-[#FCA5A5]" aria-hidden="true" />
                    <span>{isOpeningSample ? hero.openingSampleLabel : hero.previewSampleCta}</span>
                  </button>
                  <a
                    href="#how-to-export"
                    className="inline-flex h-11 items-center gap-1.5 rounded-xl px-3 text-sm font-medium text-zinc-400 transition-colors hover:text-white"
                  >
                    <span>{hero.howToExportCta}</span>
                    <ArrowDown className="h-4 w-4" aria-hidden="true" />
                  </a>
                </div>

                <div className="mt-6 flex flex-wrap gap-2">
                  {hero.trustBadges.map((badge) => (
                    <span
                      key={badge}
                      className="inline-flex items-center gap-1.5 rounded-full border border-white/[0.08] bg-white/[0.03] px-3 py-1 text-xs text-zinc-300"
                    >
                      <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
                      {badge}
                    </span>
                  ))}
                </div>

                <div className="mt-8 hidden gap-4 border-t border-white/[0.08] pt-6 sm:grid sm:grid-cols-3">
                  {hero.promises.map((item, idx) => {
                    const Icon = promiseIcons[idx]
                    return (
                      <div key={item.title} className="space-y-1.5">
                        <div className="flex items-center gap-1.5 text-xs font-semibold text-white">
                          <Icon className="h-3.5 w-3.5 text-[#F87171]" aria-hidden="true" />
                          <span>{item.title}</span>
                        </div>
                        <p className="text-xs leading-5 text-zinc-400">{item.detail}</p>
                      </div>
                    )
                  })}
                </div>
              </div>

              <div className="min-w-0">
                <NetflixUpload
                  locale={locale}
                  surface="landing"
                  onComplete={handleDatasetReady}
                  onOpenSample={() => openSample("all", "upload_card", "deep_gdpr")}
                  isOpeningSample={isOpeningSample}
                />
              </div>
            </div>
          </section>

          <NetflixInteractivePreview
            locale={locale}
            onOpenSample={(range, surface, mode) => openSample(range, surface, mode ?? "deep_gdpr")}
            isOpeningSample={isOpeningSample}
          />

          {landingSections}
        </main>
      )}
    </>
  )
}

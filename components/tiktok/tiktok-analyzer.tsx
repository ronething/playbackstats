"use client"

import type React from "react"
import { Suspense, startTransition, useCallback, useEffect, useRef, useState } from "react"
import dynamic from "next/dynamic"
import { useSearchParams } from "next/navigation"
import { ArrowDown, Clock3, Ghost, History, ShieldCheck } from "lucide-react"

import PlaybackHeader from "@/components/playback-header"
import TikTokInteractivePreview from "@/components/tiktok/tiktok-interactive-preview"
import TikTokUpload from "@/components/tiktok/tiktok-upload"
import { bucketRecordCount, trackEvent } from "@/lib/analytics"
import type { Locale } from "@/lib/i18n"
import {
  cleanCheckoutCallbackUrl,
  clearPendingDataset,
  loadPendingDataset,
} from "@/lib/recap-plus-client"
import {
  getTikTokAvailableYears,
  parseTikTokPeriodParam,
  type TikTokAnalysisRange,
  type TikTokDataset,
} from "@/lib/tiktok-analysis"
import {
  consumeTikTokDatasetSession,
  type InMemoryTikTokSession,
} from "@/lib/tiktok-dataset-store"
import { getTikTokContent } from "@/lib/tiktok-i18n"
import {
  createSampleTikTokDataset,
  type TikTokSampleVariant,
} from "@/lib/tiktok-sample-datasets"

function TikTokDashboardSkeleton() {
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

const TikTokDashboard = dynamic(() => import("@/components/tiktok/tiktok-dashboard"), {
  ssr: false,
  loading: () => <TikTokDashboardSkeleton />,
})

const promiseIcons = [Clock3, Ghost, ShieldCheck] as const

const HERO_PREVIEW_ANCHOR_COPY: Record<Locale, string> = {
  en: "No file handy? Explore the interactive sample dashboard below",
  de: "Keine Datei parat? Interaktive Beispielvorschau unten ansehen",
  fr: "Pas encore de fichier ? Explorer l’aperçu interactif ci-dessous",
  es: "¿Sin archivo a mano? Explora el panel interactivo de ejemplo abajo",
  ja: "ファイルがなくてもOK：下のインタラクティブ見本を見る",
}

function syncTikTokUrlView(
  mode: "dashboard" | "upload",
  options: {
    isSample?: boolean
    sampleVariant?: TikTokSampleVariant
    range?: TikTokAnalysisRange
    replace?: boolean
  } = {},
): void {
  if (typeof window === "undefined") return
  const url = new URL(window.location.href)
  if (mode === "dashboard") {
    url.searchParams.set("view", "dashboard")
    if (options.isSample) {
      url.searchParams.set("sample", options.sampleVariant === "lurker" ? "lurker" : "heavy")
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
    window.history.replaceState({ tiktokView: mode }, "", next)
  } else {
    window.history.pushState({ tiktokView: mode }, "", next)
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

interface TikTokAnalyzerProps {
  locale?: Locale
  landingSections?: React.ReactNode
}

export default function TikTokAnalyzer({ locale = "en", landingSections }: TikTokAnalyzerProps) {
  const hero = getTikTokContent(locale).hero
  const [session, setSession] = useState<InMemoryTikTokSession | null>(null)
  const [initialRange, setInitialRange] = useState<TikTokAnalysisRange>("all")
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
    const sessionKey = `${session.isSample ? `sample:${session.sampleVariant ?? "heavy"}` : "real"}:${session.dataset.schemaVariant}:${session.dataset.watchHistory.length}`
    if (lastTrackedSessionKeyRef.current !== sessionKey) {
      lastTrackedSessionKeyRef.current = sessionKey
      trackEvent("tiktok_dashboard_view", {
        source: session.isSample ? "sample_recap" : "real_upload",
        schema: session.dataset.schemaVariant,
        record_count_bucket: bucketRecordCount(session.dataset.watchHistory.length),
        is_sample: Boolean(session.isSample),
        locale,
      })
    }
  }, [locale, session])

  const openSample = useCallback(
    (variant: TikTokSampleVariant, source: string, replace = false) => {
      const dataset = createSampleTikTokDataset(variant)
      const nextSession: InMemoryTikTokSession = {
        dataset,
        range: "all",
        isSample: true,
        sampleVariant: variant,
      }
      trackEvent("sample_recap_open", { platform: "tiktok", variant, source, locale })
      startTransition(() => {
        setInitialRange("all")
        setSession(nextSession)
      })
      syncTikTokUrlView("dashboard", {
        isSample: true,
        sampleVariant: variant,
        range: "all",
        replace,
      })
    },
    [locale],
  )

  const handleDatasetReady = useCallback((dataset: TikTokDataset) => {
    const nextSession: InMemoryTikTokSession = {
      dataset,
      range: "all",
      isSample: false,
    }
    startTransition(() => {
      setInitialRange("all")
      setSession(nextSession)
    })
    syncTikTokUrlView("dashboard", { isSample: false, range: "all" })
  }, [])

  const handleReset = useCallback(() => {
    setSession(null)
    syncTikTokUrlView("upload")
  }, [])

  const syncStateFromSearchParams = useCallback(
    (params: URLSearchParams, options?: { trackUrlSample?: boolean }) => {
      const sampleParam = params.get("sample")
      const view = params.get("view")
      if (sampleParam === "1" || sampleParam === "heavy" || sampleParam === "lurker") {
        const variant: TikTokSampleVariant = sampleParam === "lurker" ? "lurker" : "heavy"
        const dataset = createSampleTikTokDataset(variant)
        const range = parseTikTokPeriodParam(params.get("period"), getTikTokAvailableYears(dataset))
        if (options?.trackUrlSample) {
          trackEvent("sample_recap_open", { platform: "tiktok", variant, source: "url_param", locale })
        }
        setInitialRange(range)
        setSession({ dataset, range, isSample: true, sampleVariant: variant })
        syncTikTokUrlView("dashboard", { isSample: true, sampleVariant: variant, range, replace: true })
        return
      }
      if (view !== "dashboard") {
        setSession(null)
      }
    },
    [locale],
  )

  useEffect(() => {
    const handoff = consumeTikTokDatasetSession()
    if (handoff) {
      startTransition(() => {
        setInitialRange(handoff.range ?? "all")
        setSession(handoff)
      })
      syncTikTokUrlView("dashboard", {
        isSample: handoff.isSample,
        sampleVariant: handoff.sampleVariant,
        range: handoff.range ?? "all",
        replace: true,
      })
      return
    }

    const params = new URLSearchParams(window.location.search)
    const callback = cleanCheckoutCallbackUrl()
    if (callback) {
      void loadPendingDataset<InMemoryTikTokSession>("tiktok").then((pending) => {
        if (pending) {
          void clearPendingDataset("tiktok")
          setInitialRange(pending.range ?? "all")
          setSession(pending)
          syncTikTokUrlView("dashboard", { isSample: false, range: pending.range ?? "all", replace: true })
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
        activePlatform="tiktok"
        guideHref={session ? undefined : "#how-to-export"}
        locale={locale}
        showLanguageSwitcher={!session}
      />

      <main id="main-content" className="min-h-[75vh]">
        {session ? (
          <TikTokDashboard
            session={session}
            initialRange={initialRange}
            locale={locale}
            onReset={handleReset}
            onSwitchSample={(variant) => openSample(variant, "dashboard_banner", true)}
          />
        ) : (
          <>
            {/* Exact YouTube LandingPage Hero architecture — single restrained pink accent */}
            <section id="upload" className="relative overflow-hidden border-b border-white/[0.07]">
              <div className="pointer-events-none absolute inset-0">
                <div className="hidden sm:block absolute left-[-14rem] top-[-12rem] h-[32rem] w-[32rem] rounded-full bg-[#FE2C55]/[0.09] blur-[110px]" />
                <div className="hidden sm:block absolute right-[-14rem] top-[10rem] h-[26rem] w-[26rem] rounded-full bg-[#25F4EE]/[0.045] blur-[120px]" />
                <div className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.025)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.025)_1px,transparent_1px)] bg-[size:48px_48px] [mask-image:linear-gradient(to_bottom,black,transparent_82%)]" />
              </div>

              <div className="relative mx-auto grid w-full max-w-7xl items-center gap-5 px-4 py-5 sm:gap-7 sm:px-6 sm:py-14 lg:min-h-[700px] lg:grid-cols-[1.02fr_0.98fr] lg:gap-x-12 lg:gap-y-8 lg:px-8 lg:py-20">
                <div className="max-w-2xl lg:col-start-1 lg:row-start-1 lg:self-end">
                  <div className="inline-flex items-center gap-2 rounded-full border border-[#FE2C55]/30 bg-[#FE2C55]/[0.1] px-3 py-1 text-xs font-medium text-[#FFD0DA] sm:py-1.5">
                    <ShieldCheck className="h-3.5 w-3.5 text-[#25F4EE]" aria-hidden="true" />
                    <span>{hero.badge}</span>
                  </div>

                  <h1
                    className={`mt-3.5 text-balance text-[1.95rem] font-bold text-white sm:mt-7 sm:text-5xl lg:text-6xl ${
                      locale === "ja"
                        ? "leading-[1.2] tracking-[-0.02em] sm:leading-[1.18] lg:leading-[1.15]"
                        : "leading-[1.1] tracking-[-0.04em] sm:leading-[1.06]"
                    }`}
                  >
                    {hero.titleLead}{" "}
                    <span className="text-[#FE2C55] [text-shadow:-1.5px_0_0_rgba(37,244,238,0.32)]">
                      {hero.titleHighlight}
                    </span>
                    {hero.titleTail}
                  </h1>

                  <p className="mt-2.5 max-w-xl text-sm leading-6 text-zinc-400 sm:mt-6 sm:text-lg sm:leading-8">
                    {hero.description}
                  </p>
                </div>

                <div className="relative lg:col-start-2 lg:row-start-1 lg:row-span-2 lg:pl-4">
                  <div className="hidden sm:block absolute -inset-6 rounded-[2rem] bg-[#FE2C55]/[0.07] blur-2xl" />
                  <div className="relative rounded-[1.75rem] border border-white/10 bg-[#12141D]/95 p-3.5 shadow-2xl shadow-black/40 sm:rounded-[2rem] sm:bg-[#12141D]/85 sm:p-5 sm:backdrop-blur-xl">
                    <TikTokUpload
                      locale={locale}
                      surface="tiktok_hero"
                      exportGuideHref="#how-to-export"
                      onDatasetReady={handleDatasetReady}
                      onOpenSample={(variant) => openSample(variant, "upload_box")}
                    />
                  </div>
                </div>

                <div className="min-w-0 max-w-2xl lg:col-start-1 lg:row-start-2 lg:self-start">
                  <div className="no-scrollbar -mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-1 sm:mx-0 sm:grid sm:grid-cols-3 sm:overflow-visible sm:px-0 sm:pb-0">
                    {hero.promises.map((item, idx) => {
                      const Icon = promiseIcons[idx]
                      return (
                        <div
                          key={item.title}
                          className="w-[74vw] max-w-[260px] shrink-0 snap-start rounded-2xl border border-white/[0.08] bg-[#161823]/55 p-3.5 backdrop-blur sm:w-auto sm:max-w-none sm:p-4"
                        >
                          <Icon className={`h-4 w-4 ${idx === 2 ? "text-[#25F4EE]" : "text-[#FE2C55]"}`} aria-hidden="true" />
                          <p className="mt-3 text-sm font-semibold text-white sm:mt-4">{item.title}</p>
                          <p className="mt-1 text-xs leading-5 text-zinc-400">{item.detail}</p>
                        </div>
                      )
                    })}
                  </div>

                  <div className="mt-5 flex items-start gap-3 text-xs leading-5 text-zinc-500 sm:mt-7 sm:text-sm sm:leading-6">
                    <History className="mt-0.5 h-4 w-4 shrink-0 text-[#FE2C55] sm:mt-1" aria-hidden="true" />
                    <p>{hero.trustPills.join(" · ")}</p>
                  </div>

                  <a
                    href="#live-preview"
                    className="mt-4 inline-flex min-h-9 items-center gap-1.5 text-sm font-medium text-[#FF859D] underline-offset-4 transition-colors hover:text-[#FFB3C2] hover:underline"
                  >
                    <span>{HERO_PREVIEW_ANCHOR_COPY[locale] ?? HERO_PREVIEW_ANCHOR_COPY.en}</span>
                    <ArrowDown className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  </a>
                </div>
              </div>
            </section>

            {/* Interactive Sample Preview right below Hero (exact YouTube pattern!) */}
            <TikTokInteractivePreview
              locale={locale}
              onOpenSample={(variant) => openSample(variant, "interactive_preview")}
            />

            {landingSections}
          </>
        )}
      </main>
    </>
  )
}

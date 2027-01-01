"use client"

import type React from "react"
import { useEffect, useRef, useState } from "react"
import {
  ArrowRight,
  BarChart3,
  Calendar,
  Compass,
  Flame,
  Image as ImageIcon,
  Search,
  SlidersHorizontal,
  Sparkles,
} from "lucide-react"

import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer"
import { trackEvent } from "@/lib/analytics"
import type { Locale } from "@/lib/i18n"
import type { RoastPreviewResult } from "@/lib/roast-schema"
import { cn } from "@/lib/utils"

export type MobileDashboardTab = "overview" | "charts" | "roast" | "studio"
export type MobileDashboardPlatform = "youtube" | "spotify" | "youtube-music" | "tiktok" | "apple-music" | "netflix"

export interface MobileRoastPreviewState {
  preview: RoastPreviewResult | null
  loading: boolean
}

const ACTIVE_TAB_CLASS: Record<MobileDashboardPlatform, string> = {
  youtube: "bg-red-500/20 text-white border-red-400/35",
  "youtube-music": "bg-rose-500/20 text-white border-rose-400/35",
  spotify: "bg-[#1DB954]/20 text-white border-[#1DB954]/35",
  tiktok: "bg-[#FE2C55]/20 text-white border-[#FE2C55]/40",
  "apple-music": "bg-[#FA233B]/20 text-white border-[#FA233B]/40",
  netflix: "bg-[#E50914]/20 text-white border-[#E50914]/45",
}

const ACTIVE_PILL_CLASS: Record<MobileDashboardPlatform, string> = {
  youtube: "border-red-400/35 bg-red-500/15 text-red-100",
  "youtube-music": "border-rose-400/35 bg-rose-500/15 text-rose-100",
  spotify: "border-[#1DB954]/35 bg-[#1DB954]/15 text-emerald-100",
  tiktok: "border-[#FE2C55]/40 bg-[#FE2C55]/15 text-[#FFD0DA]",
  "apple-music": "border-[#FA233B]/40 bg-[#FA233B]/15 text-[#FECDD3]",
  netflix: "border-[#E50914]/45 bg-[#E50914]/15 text-[#FCA5A5]",
}

const BRIDGE_ACCENT: Record<
  MobileDashboardPlatform,
  {
    card: string
    iconWrap: string
    eyebrow: string
    primaryBtn: string
    dot: string
  }
> = {
  youtube: {
    card: "border-red-500/25 from-red-500/[0.12] via-[#131116] to-[#111114]",
    iconWrap: "border-red-400/30 bg-red-500/15 text-red-300",
    eyebrow: "text-red-300",
    primaryBtn: "bg-red-500 text-white hover:bg-red-400 shadow-lg shadow-red-500/20",
    dot: "bg-red-400",
  },
  "youtube-music": {
    card: "border-rose-500/25 from-rose-500/[0.12] via-[#131116] to-[#111114]",
    iconWrap: "border-rose-400/30 bg-rose-500/15 text-rose-300",
    eyebrow: "text-rose-300",
    primaryBtn: "bg-rose-500 text-white hover:bg-rose-400 shadow-lg shadow-rose-500/20",
    dot: "bg-rose-400",
  },
  spotify: {
    card: "border-[#1DB954]/30 from-[#1DB954]/[0.12] via-[#101613] to-[#111114]",
    iconWrap: "border-[#1DB954]/35 bg-[#1DB954]/15 text-[#4ade80]",
    eyebrow: "text-[#4ade80]",
    primaryBtn: "bg-[#1DB954] text-zinc-950 hover:bg-[#22c55e] shadow-lg shadow-[#1DB954]/20",
    dot: "bg-[#4ade80]",
  },
  tiktok: {
    card: "border-[#FE2C55]/30 from-[#FE2C55]/[0.12] via-[#161015] to-[#111114]",
    iconWrap: "border-[#FE2C55]/35 bg-[#FE2C55]/15 text-[#FF859D]",
    eyebrow: "text-[#FF859D]",
    primaryBtn: "bg-[#FE2C55] text-white hover:bg-[#ff4267] shadow-lg shadow-[#FE2C55]/20",
    dot: "bg-[#FE2C55]",
  },
  "apple-music": {
    card: "border-[#FA233B]/30 from-[#FA233B]/[0.12] via-[#161014] to-[#111114]",
    iconWrap: "border-[#FA233B]/35 bg-[#FA233B]/15 text-[#FDA4AF]",
    eyebrow: "text-[#FDA4AF]",
    primaryBtn: "bg-[#FA233B] text-white hover:bg-[#fb3b51] shadow-lg shadow-[#FA233B]/20",
    dot: "bg-[#FA233B]",
  },
  netflix: {
    card: "border-[#E50914]/35 from-[#E50914]/[0.14] via-[#160E10] to-[#111114]",
    iconWrap: "border-[#E50914]/40 bg-[#E50914]/15 text-[#FCA5A5]",
    eyebrow: "text-[#FCA5A5]",
    primaryBtn: "bg-[#E50914] text-white hover:bg-[#cc0812] shadow-lg shadow-[#E50914]/25",
    dot: "bg-[#E50914]",
  },
}

interface BridgeCopy {
  eyebrow: string
  freeTag: string
  plusTag: string
  sampleTag: string
  loadingLine: string
  fallbackTitle: string
  fallbackBody: string
  roastCta: string
  rankingsCta: string
  studioCta: string
}

const BRIDGE_COPY: Record<Locale, BridgeCopy> = {
  en: {
    eyebrow: "NEXT UP · AI ROAST & TOP 100",
    freeTag: "FREE TEASER",
    plusTag: "RECAP+",
    sampleTag: "SAMPLE",
    loadingLine: "Writing your free savage teaser from this recap…",
    fallbackTitle: "Your AI Roast & Top 100 archive are ready",
    fallbackBody: "Open the Roast tab for your personalized takedown, or explore Top 100 rankings and instant history search.",
    roastCta: "Read AI Roast",
    rankingsCta: "Top 100 & Search",
    studioCta: "DNA Studio",
  },
  de: {
    eyebrow: "ALS NÄCHSTES · AI ROAST & TOP 100",
    freeTag: "GRATIS-TEASER",
    plusTag: "RECAP+",
    sampleTag: "BEISPIEL",
    loadingLine: "Dein kostenloser AI-Roast-Teaser wird erstellt…",
    fallbackTitle: "Dein AI Roast & Top-100-Archiv sind bereit",
    fallbackBody: "Öffne den Roast-Tab für deinen persönlichen Roast oder stöbere in den Top-100-Rankings mit Suche.",
    roastCta: "AI Roast öffnen",
    rankingsCta: "Top 100 & Suche",
    studioCta: "DNA-Studio",
  },
  fr: {
    eyebrow: "ENSUITE · AI ROAST & TOP 100",
    freeTag: "APERÇU GRATUIT",
    plusTag: "RECAP+",
    sampleTag: "EXEMPLE",
    loadingLine: "Rédaction de ton aperçu AI Roast gratuit…",
    fallbackTitle: "Ton AI Roast et ton Top 100 sont prêts",
    fallbackBody: "Ouvre l’onglet Roast pour ton verdict personnalisé, ou explore le Top 100 et la recherche instantanée.",
    roastCta: "Voir l’AI Roast",
    rankingsCta: "Top 100 & Recherche",
    studioCta: "Studio ADN",
  },
  es: {
    eyebrow: "SIGUIENTE · AI ROAST Y TOP 100",
    freeTag: "AVANCE GRATIS",
    plusTag: "RECAP+",
    sampleTag: "EJEMPLO",
    loadingLine: "Escribiendo tu avance gratuito de AI Roast…",
    fallbackTitle: "Tu AI Roast y archivo Top 100 ya están listos",
    fallbackBody: "Abre la pestaña Roast para ver tu veredicto o explora el Top 100 con búsqueda instantánea.",
    roastCta: "Leer AI Roast",
    rankingsCta: "Top 100 y Búsqueda",
    studioCta: "Studio DNA",
  },
  ja: {
    eyebrow: "つぎに見る · AIロースト & TOP 100",
    freeTag: "無料プレビュー",
    plusTag: "RECAP+",
    sampleTag: "サンプル",
    loadingLine: "この履歴から無料AIローストを作成中…",
    fallbackTitle: "AIローストとTop 100アーカイブを用意済み",
    fallbackBody: "Roastタブで辛口診断を読むか、Top 100ランキングと全履歴検索をチェックできます。",
    roastCta: "AIローストを見る",
    rankingsCta: "Top 100 & 検索",
    studioCta: "DNAスタジオ",
  },
}

interface MobileTabSectionProps {
  tab: MobileDashboardTab
  activeTab: MobileDashboardTab
  children: React.ReactNode
}

export function MobileTabSection({ tab, activeTab, children }: MobileTabSectionProps) {
  return (
    <div className={cn(activeTab !== tab && "hidden lg:block")}>
      {children}
    </div>
  )
}

interface MobileOverviewBridgeProps {
  platform: MobileDashboardPlatform
  locale?: Locale
  isPlus: boolean
  isSample?: boolean
  preview: RoastPreviewResult | null
  loading?: boolean
  onRoastVisible?: () => void
  onOpenRankings?: () => void
  onOpenRoast: () => void
  onOpenStudio: () => void
}

export function MobileOverviewBridge({
  platform,
  locale = "en",
  isPlus,
  isSample = false,
  preview,
  loading = false,
  onRoastVisible,
  onOpenRankings,
  onOpenRoast,
  onOpenStudio,
}: MobileOverviewBridgeProps) {
  const cardRef = useRef<HTMLElement | null>(null)
  const onVisibleRef = useRef(onRoastVisible)
  const triggeredRef = useRef(false)
  const accent = BRIDGE_ACCENT[platform]
  const copy = BRIDGE_COPY[locale] ?? BRIDGE_COPY.en

  useEffect(() => {
    onVisibleRef.current = onRoastVisible
  }, [onRoastVisible])

  useEffect(() => {
    if (isPlus || isSample || preview || triggeredRef.current) return
    const node = cardRef.current
    if (!node || typeof IntersectionObserver === "undefined") return

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting) && !triggeredRef.current) {
          triggeredRef.current = true
          observer.disconnect()
          onVisibleRef.current?.()
        }
      },
      { rootMargin: "360px 0px" },
    )

    observer.observe(node)
    return () => observer.disconnect()
  }, [isPlus, isSample, preview])

  const jumpTo = (target: "roast" | "rankings" | "studio") => {
    trackEvent("mobile_overview_bridge_click", {
      platform,
      target,
      has_preview: Boolean(preview),
      is_sample: Boolean(isSample),
      locale,
    })
    if (target === "roast") {
      onOpenRoast()
    } else if (target === "rankings" && onOpenRankings) {
      onOpenRankings()
      return
    } else {
      onOpenStudio()
    }
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "smooth" })
    }
  }

  const tagLabel = isPlus ? copy.plusTag : isSample ? copy.sampleTag : copy.freeTag

  return (
    <section
      ref={cardRef}
      aria-label="Continue to AI Roast or Share Studio"
      translate="no"
      className="notranslate py-8 lg:hidden"
    >
      <div
        className={cn(
          "overflow-hidden rounded-3xl border bg-gradient-to-br p-4 shadow-xl shadow-black/40",
          accent.card,
        )}
      >
        <div className="flex items-start justify-between gap-2.5">
          <div className="flex min-w-0 items-center gap-2.5">
            <span
              className={cn(
                "flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border",
                accent.iconWrap,
              )}
            >
              <Flame className="h-4 w-4" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <p className={cn("font-mono text-[10px] font-semibold uppercase tracking-[0.14em]", accent.eyebrow)}>
                {copy.eyebrow}
              </p>
              <p className="mt-0.5 truncate text-sm font-semibold text-white">
                {preview?.badge || copy.fallbackTitle}
              </p>
            </div>
          </div>
          <span className="shrink-0 rounded-full border border-white/15 bg-black/35 px-2 py-0.5 font-mono text-[10px] font-semibold text-zinc-200">
            {tagLabel}
          </span>
        </div>

        <div className="mt-3 rounded-2xl border border-white/[0.08] bg-black/30 px-3.5 py-3">
          {preview?.teaserLines?.[0] ? (
            <div key="bridge-preview">
              <p className="line-clamp-3 text-sm leading-relaxed text-zinc-100">
                {`“${preview.teaserLines[0]}”`}
              </p>
              {preview.verdict ? (
                <p key="bridge-verdict" className="mt-2 inline-flex max-w-full items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.05] px-2.5 py-0.5 font-mono text-[11px] text-zinc-300">
                  <Sparkles className="h-3 w-3 shrink-0 text-amber-300" aria-hidden="true" />
                  <span className="truncate">{preview.verdict}</span>
                </p>
              ) : null}
            </div>
          ) : loading ? (
            <div key="bridge-loading" className="space-y-2" aria-live="polite">
              <div className="h-3.5 w-11/12 animate-pulse rounded bg-white/10" />
              <div className="h-3.5 w-3/4 animate-pulse rounded bg-white/[0.07]" />
              <p className="pt-0.5 text-[11px] text-zinc-400">{copy.loadingLine}</p>
            </div>
          ) : (
            <p key="bridge-fallback" className="text-xs leading-5 text-zinc-300">{copy.fallbackBody}</p>
          )}
        </div>

        <div className="mt-3.5 grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => jumpTo("roast")}
            className={cn(
              "inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-2xl px-3.5 text-xs font-semibold transition-transform active:scale-[0.98]",
              accent.primaryBtn,
            )}
          >
            <Flame className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span className="truncate">{copy.roastCta}</span>
            <ArrowRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          </button>

          {onOpenRankings ? (
            <button
              type="button"
              onClick={() => jumpTo("rankings")}
              className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-2xl border border-amber-300/35 bg-amber-400/12 px-3.5 text-xs font-semibold text-amber-100 transition-colors hover:bg-amber-400/20 active:scale-[0.98]"
            >
              <Search className="h-3.5 w-3.5 shrink-0 text-amber-300" aria-hidden="true" />
              <span className="truncate">{copy.rankingsCta}</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => jumpTo("studio")}
              className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-2xl border border-white/15 bg-white/[0.05] px-3.5 text-xs font-semibold text-zinc-100 transition-colors hover:bg-white/[0.1] active:scale-[0.98]"
            >
              <ImageIcon className="h-3.5 w-3.5 shrink-0 text-zinc-300" aria-hidden="true" />
              <span className="truncate">{copy.studioCta}</span>
            </button>
          )}
        </div>
        {onOpenRankings && (
          <button
            type="button"
            onClick={() => jumpTo("studio")}
            className="mt-2 inline-flex min-h-[38px] w-full items-center justify-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.03] px-3 text-xs font-medium text-zinc-300 transition-colors hover:bg-white/[0.08] hover:text-white active:scale-[0.99]"
          >
            <ImageIcon className="h-3.5 w-3.5 shrink-0 text-zinc-400" aria-hidden="true" />
            <span>{copy.studioCta}</span>
          </button>
        )}
      </div>
    </section>
  )
}

interface MobileDashboardTabBarProps {
  platform: MobileDashboardPlatform
  activeTab: MobileDashboardTab
  onTabChange: (tab: MobileDashboardTab) => void
  locale?: Locale
  isSample?: boolean
  highlightRoast?: boolean
  chartsLabel?: string
  roastLabel?: string
  studioLabel?: string
}

export function MobileDashboardTabBar({
  platform,
  activeTab,
  onTabChange,
  locale = "en",
  isSample = false,
  highlightRoast = true,
  chartsLabel = "Top 100",
  roastLabel = "Roast",
  studioLabel = "Studio",
}: MobileDashboardTabBarProps) {
  const [visitedRoast, setVisitedRoast] = useState(activeTab === "roast")
  if (activeTab === "roast" && !visitedRoast) {
    setVisitedRoast(true)
  }
  const showRoastDot = highlightRoast && !visitedRoast && activeTab !== "roast"
  const dotClass = BRIDGE_ACCENT[platform].dot

  const tabs: Array<{ id: MobileDashboardTab; label: string; icon: typeof Compass }> = [
    { id: "overview", label: "Overview", icon: Compass },
    { id: "charts", label: chartsLabel, icon: BarChart3 },
    { id: "roast", label: roastLabel, icon: Flame },
    { id: "studio", label: studioLabel, icon: ImageIcon },
  ]

  return (
    <>
      <div className="h-24 lg:hidden" aria-hidden="true" />
      <nav
        aria-label="Dashboard sections"
        translate="no"
        className="notranslate fixed inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-40 mx-auto max-w-md lg:hidden"
      >
        <div className="grid grid-cols-4 gap-1 rounded-[22px] border border-white/12 bg-zinc-950/90 p-1.5 shadow-2xl shadow-black/75 backdrop-blur-2xl">
          {tabs.map((tab) => {
            const Icon = tab.icon
            const isActive = activeTab === tab.id
            const showDot = tab.id === "roast" && showRoastDot
            return (
              <button
                key={tab.id}
                type="button"
                aria-current={isActive ? "page" : undefined}
                onClick={() => {
                  if (tab.id === "roast") setVisitedRoast(true)
                  if (tab.id !== activeTab) {
                    trackEvent("mobile_dashboard_tab_switch", {
                      platform,
                      from_tab: activeTab,
                      to_tab: tab.id,
                      locale,
                      is_sample: Boolean(isSample),
                    })
                  }
                  onTabChange(tab.id)
                  if (typeof window !== "undefined") {
                    window.scrollTo({ top: 0, behavior: "smooth" })
                  }
                }}
                className={cn(
                  "flex min-h-[48px] flex-col items-center justify-center gap-1 rounded-2xl border border-transparent px-2 text-[11px] font-semibold transition-all active:scale-[0.96]",
                  isActive
                    ? ACTIVE_TAB_CLASS[platform]
                    : "text-zinc-400 hover:bg-white/[0.05] hover:text-zinc-200",
                )}
              >
                <span className="relative inline-flex">
                  <Icon className="h-4 w-4" aria-hidden="true" />
                  {showDot ? (
                    <span
                      aria-hidden="true"
                      className={cn(
                        "absolute -right-1.5 -top-0.5 h-2 w-2 rounded-full ring-2 ring-zinc-950",
                        dotClass,
                      )}
                    />
                  ) : null}
                </span>
                <span className="truncate">{tab.label}</span>
              </button>
            )
          })}
        </div>
      </nav>
    </>
  )
}

interface MobileFilterDrawerBarProps {
  platform: MobileDashboardPlatform
  periodLabel: string
  activeFilterCount?: number
  summaryText?: string
  locale?: Locale
  title?: string
  description?: string
  children: React.ReactNode
}

export function MobileFilterDrawerBar({
  platform,
  periodLabel,
  activeFilterCount = 0,
  summaryText,
  locale = "en",
  title = "Edition & Filters",
  description = "Adjust the time range and local filters for this recap.",
  children,
}: MobileFilterDrawerBarProps) {
  const [open, setOpen] = useState(false)

  const openDrawer = (trigger: "period_pill" | "filters_button") => {
    trackEvent("mobile_filter_drawer_open", {
      platform,
      trigger,
      active_filter_count: activeFilterCount,
      locale,
    })
    setOpen(true)
  }

  return (
    <>
      {/* Mobile compact trigger strip (< lg) */}
      <div
        translate="no"
        className="notranslate flex items-center justify-between gap-2 border-y border-white/[0.08] py-2.5 lg:hidden"
      >
        <div className="flex min-w-0 items-center gap-2">
          <button
            type="button"
            onClick={() => openDrawer("period_pill")}
            aria-haspopup="dialog"
            aria-expanded={open}
            className={cn(
              "inline-flex h-10 items-center gap-1.5 rounded-full border px-3.5 text-xs font-semibold transition-transform active:scale-[0.97]",
              ACTIVE_PILL_CLASS[platform],
            )}
          >
            <Calendar className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span className="truncate">{periodLabel}</span>
            <span className="opacity-70" aria-hidden="true">▾</span>
          </button>

          {summaryText ? (
            <span className="truncate font-mono text-[11px] text-zinc-400">{summaryText}</span>
          ) : null}
        </div>

        <button
          type="button"
          onClick={() => openDrawer("filters_button")}
          aria-label="Open filters"
          className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full border border-white/12 bg-white/[0.05] px-3.5 text-xs font-semibold text-zinc-200 transition-colors active:scale-[0.97]"
        >
          <SlidersHorizontal className="h-3.5 w-3.5 text-zinc-400" aria-hidden="true" />
          <span>Filters</span>
          {activeFilterCount > 0 ? (
            <span className="inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-white px-1 font-mono text-[10px] font-bold text-zinc-950">
              {activeFilterCount}
            </span>
          ) : null}
        </button>
      </div>

      {/* Desktop full inline filter bar (lg+) */}
      <div className="hidden lg:block">{children}</div>

      {/* Mobile Vaul Bottom Sheet hosting the exact same filter controls */}
      <Drawer open={open} onOpenChange={setOpen}>
        <DrawerContent className="border-white/12 bg-[#111114] text-white pb-[calc(1.25rem+env(safe-area-inset-bottom))]">
          <DrawerHeader className="pb-2 pt-3 text-left">
            <DrawerTitle className="text-base font-semibold text-white">{title}</DrawerTitle>
            <DrawerDescription className="text-xs text-zinc-400">{description}</DrawerDescription>
          </DrawerHeader>
          <div className="max-h-[70dvh] overflow-y-auto px-4 pb-3">{children}</div>
          <div className="border-t border-white/[0.08] px-4 pt-3">
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="inline-flex h-11 w-full items-center justify-center rounded-xl bg-white text-sm font-semibold text-zinc-950 transition-colors hover:bg-zinc-200 active:scale-[0.98]"
            >
              Done
            </button>
          </div>
        </DrawerContent>
      </Drawer>
    </>
  )
}

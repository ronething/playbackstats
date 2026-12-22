"use client"

import type React from "react"
import { useState } from "react"
import {
  BarChart3,
  Calendar,
  Compass,
  Flame,
  Image as ImageIcon,
  SlidersHorizontal,
} from "lucide-react"

import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer"
import { cn } from "@/lib/utils"

export type MobileDashboardTab = "overview" | "charts" | "roast" | "studio"
export type MobileDashboardPlatform = "youtube" | "spotify" | "youtube-music" | "tiktok" | "apple-music"

const ACTIVE_TAB_CLASS: Record<MobileDashboardPlatform, string> = {
  youtube: "bg-red-500/20 text-white border-red-400/35",
  "youtube-music": "bg-rose-500/20 text-white border-rose-400/35",
  spotify: "bg-[#1DB954]/20 text-white border-[#1DB954]/35",
  tiktok: "bg-[#FE2C55]/20 text-white border-[#FE2C55]/40",
  "apple-music": "bg-[#FA233B]/20 text-white border-[#FA233B]/40",
}

const ACTIVE_PILL_CLASS: Record<MobileDashboardPlatform, string> = {
  youtube: "border-red-400/35 bg-red-500/15 text-red-100",
  "youtube-music": "border-rose-400/35 bg-rose-500/15 text-rose-100",
  spotify: "border-[#1DB954]/35 bg-[#1DB954]/15 text-emerald-100",
  tiktok: "border-[#FE2C55]/40 bg-[#FE2C55]/15 text-[#FFD0DA]",
  "apple-music": "border-[#FA233B]/40 bg-[#FA233B]/15 text-[#FECDD3]",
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

interface MobileDashboardTabBarProps {
  platform: MobileDashboardPlatform
  activeTab: MobileDashboardTab
  onTabChange: (tab: MobileDashboardTab) => void
  chartsLabel?: string
  roastLabel?: string
  studioLabel?: string
}

export function MobileDashboardTabBar({
  platform,
  activeTab,
  onTabChange,
  chartsLabel = "Charts",
  roastLabel = "Roast",
  studioLabel = "Studio",
}: MobileDashboardTabBarProps) {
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
            return (
              <button
                key={tab.id}
                type="button"
                aria-current={isActive ? "page" : undefined}
                onClick={() => {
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
                <Icon className="h-4 w-4" aria-hidden="true" />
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
  title?: string
  description?: string
  children: React.ReactNode
}

export function MobileFilterDrawerBar({
  platform,
  periodLabel,
  activeFilterCount = 0,
  summaryText,
  title = "Edition & Filters",
  description = "Adjust the time range and local filters for this recap.",
  children,
}: MobileFilterDrawerBarProps) {
  const [open, setOpen] = useState(false)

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
            onClick={() => setOpen(true)}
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
          onClick={() => setOpen(true)}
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

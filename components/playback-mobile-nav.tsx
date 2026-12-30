"use client"

import { useState } from "react"
import Link from "next/link"
import {
  BookOpen,
  Check,
  ChevronDown,
  Clapperboard,
  Disc3,
  Film,
  Globe2,
  Headphones,
  LayoutGrid,
  Music2,
  Youtube,
} from "lucide-react"

import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer"
import { trackEvent } from "@/lib/analytics"
import { cn } from "@/lib/utils"

export type MobileNavPlatformId = "youtube" | "spotify" | "youtube-music" | "tiktok" | "apple-music" | "netflix"

export interface MobileNavPlatformItem {
  id: MobileNavPlatformId
  href: string
  label: string
  subtitle: string
  dotClass: string
  activeCardClass: string
}

export interface MobileNavLocaleItem {
  code: string
  name: string
  href: string
  isActive: boolean
}

interface PlaybackMobileNavProps {
  activePlatform?: MobileNavPlatformId
  neutralPlatformLabel?: string
  drawerDescription?: string
  platforms: readonly MobileNavPlatformItem[]
  featuredGuide: {
    href: string
    label: string
    isCurrent: boolean
  }
  locale: string
  localeLabel: string
  localeItems: readonly MobileNavLocaleItem[]
  showLanguageSwitcher: boolean
}

const PLATFORM_ICON: Record<MobileNavPlatformId, typeof Youtube> = {
  youtube: Youtube,
  "youtube-music": Disc3,
  spotify: Music2,
  tiktok: Clapperboard,
  "apple-music": Headphones,
  netflix: Film,
}

export default function PlaybackMobileNav({
  activePlatform,
  neutralPlatformLabel = "Analyzers",
  drawerDescription = "100% browser-local analyzers — switch platform anytime.",
  platforms,
  featuredGuide,
  locale,
  localeLabel,
  localeItems,
  showLanguageSwitcher,
}: PlaybackMobileNavProps) {
  const [open, setOpen] = useState(false)
  const current = activePlatform ? platforms.find((item) => item.id === activePlatform) ?? null : null
  const CurrentIcon = current ? PLATFORM_ICON[current.id] : LayoutGrid
  const currentLabel = current?.label ?? neutralPlatformLabel
  const currentDotClass = current?.dotClass ?? "bg-zinc-400"

  const openDrawer = (trigger: "platform_pill" | "locale_pill") => {
    trackEvent("mobile_nav_drawer_open", {
      active_platform: activePlatform ?? "none",
      trigger,
      locale,
    })
    setOpen(true)
  }

  return (
    <div className="flex flex-1 items-center justify-between gap-2 lg:hidden">
      <button
        type="button"
        onClick={() => openDrawer("platform_pill")}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label={`Switch platform (${currentLabel})`}
        className="inline-flex h-10 max-w-[196px] items-center gap-2 rounded-full border border-white/12 bg-white/[0.06] pl-2.5 pr-3 text-xs font-semibold text-white transition-transform active:scale-[0.97]"
      >
        <span className={cn("h-2 w-2 shrink-0 rounded-full", currentDotClass)} aria-hidden="true" />
        <CurrentIcon className="h-3.5 w-3.5 shrink-0 text-zinc-200" aria-hidden="true" />
        <span className="truncate">{currentLabel}</span>
        <ChevronDown className="h-3.5 w-3.5 shrink-0 text-zinc-400" aria-hidden="true" />
      </button>

      <div className="flex items-center gap-1.5">
        {showLanguageSwitcher ? (
          <button
            type="button"
            onClick={() => openDrawer("locale_pill")}
            aria-label={`${localeLabel}: ${locale.toUpperCase()}`}
            className="inline-flex h-10 min-w-[44px] items-center justify-center gap-1.5 rounded-full border border-white/12 bg-white/[0.05] px-3 text-xs font-semibold uppercase text-zinc-200 transition-colors hover:bg-white/[0.1] active:scale-[0.97]"
          >
            <Globe2 className="h-3.5 w-3.5 text-zinc-400" aria-hidden="true" />
            <span>{locale}</span>
          </button>
        ) : (
          <Link
            href={featuredGuide.href}
            aria-current={featuredGuide.isCurrent ? "page" : undefined}
            aria-label={featuredGuide.label}
            onClick={() =>
              trackEvent("mobile_nav_guide_click", {
                active_platform: activePlatform ?? "none",
                surface: "header_icon",
                locale,
              })
            }
            className={cn(
              "inline-flex h-10 min-w-[44px] items-center justify-center gap-1.5 rounded-full border border-white/12 bg-white/[0.05] px-3 text-xs font-medium text-zinc-200 transition-colors active:scale-[0.97]",
              featuredGuide.isCurrent && "border-white/30 bg-white/[0.14] text-white",
            )}
          >
            <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="sr-only">{featuredGuide.label}</span>
          </Link>
        )}
      </div>

      <Drawer open={open} onOpenChange={setOpen}>
        <DrawerContent className="border-white/12 bg-[#111114] text-white pb-[calc(1.25rem+env(safe-area-inset-bottom))]">
          <DrawerHeader className="pb-2 pt-3 text-left">
            <DrawerTitle className="text-base font-semibold tracking-[-0.02em] text-white">
              Playback Stats
            </DrawerTitle>
            <DrawerDescription className="text-xs text-zinc-400">
              {drawerDescription}
            </DrawerDescription>
          </DrawerHeader>

          <div className="max-h-[70dvh] space-y-4 overflow-y-auto px-4 pb-2">
            <div className="space-y-1.5" role="list" aria-label="Platforms">
              {platforms.map((platform) => {
                const Icon = PLATFORM_ICON[platform.id]
                const isActive = activePlatform === platform.id
                return (
                  <Link
                    key={platform.id}
                    href={platform.href}
                    onClick={() => {
                      if (platform.id !== activePlatform) {
                        trackEvent("mobile_nav_platform_click", {
                          from_platform: activePlatform ?? "none",
                          to_platform: platform.id,
                          locale,
                        })
                      }
                      setOpen(false)
                    }}
                    aria-current={isActive ? "page" : undefined}
                    className={cn(
                      "flex min-h-[52px] items-center justify-between gap-3 rounded-2xl border border-white/[0.07] bg-white/[0.03] px-3.5 py-2.5 transition-colors active:scale-[0.99]",
                      isActive && platform.activeCardClass,
                    )}
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-black/40">
                        <Icon className="h-4 w-4 text-zinc-100" aria-hidden="true" />
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-white">{platform.label}</p>
                        <p className="truncate text-xs text-zinc-400">{platform.subtitle}</p>
                      </div>
                    </div>
                    {isActive && (
                      <Check className="h-4 w-4 shrink-0 text-white" aria-hidden="true" />
                    )}
                  </Link>
                )
              })}
            </div>

            <Link
              href={featuredGuide.href}
              onClick={() => {
                trackEvent("mobile_nav_guide_click", {
                  active_platform: activePlatform ?? "none",
                  surface: "drawer",
                  locale,
                })
                setOpen(false)
              }}
              className="flex min-h-[48px] items-center justify-between gap-3 rounded-2xl border border-white/[0.08] bg-white/[0.025] px-3.5 py-2.5 text-sm font-medium text-zinc-200 transition-colors hover:bg-white/[0.06]"
            >
              <span className="inline-flex min-w-0 items-center gap-2.5">
                <BookOpen className="h-4 w-4 shrink-0 text-zinc-400" aria-hidden="true" />
                <span className="truncate">{featuredGuide.label}</span>
              </span>
              <span className="font-mono text-xs text-zinc-500">→</span>
            </Link>

            {showLanguageSwitcher && (
              <div className="border-t border-white/[0.08] pt-3.5">
                <p className="mb-2 flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.14em] text-zinc-500">
                  <Globe2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{localeLabel}</span>
                </p>
                <div className="grid grid-cols-5 gap-1.5">
                  {localeItems.map((item) => (
                    <Link
                      key={item.code}
                      href={item.href}
                      hrefLang={item.code}
                      lang={item.code}
                      title={item.name}
                      onClick={() => {
                        if (item.code !== locale) {
                          trackEvent("mobile_nav_locale_click", {
                            active_platform: activePlatform ?? "none",
                            from_locale: locale,
                            to_locale: item.code,
                          })
                        }
                        setOpen(false)
                      }}
                      aria-current={item.isActive ? "page" : undefined}
                      className={cn(
                        "flex min-h-[44px] items-center justify-center rounded-xl border border-white/10 bg-white/[0.03] text-xs font-semibold uppercase text-zinc-300 transition-colors active:scale-[0.97]",
                        item.isActive && "border-white bg-white text-zinc-950",
                      )}
                    >
                      {item.code}
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </div>
        </DrawerContent>
      </Drawer>
    </div>
  )
}

"use client"

import Link from "next/link"
import { useState } from "react"
import { useRouter } from "next/navigation"
import { ArrowRight, ExternalLink, Play } from "lucide-react"

import TakeoutWaitPanel from "@/components/takeout-wait-panel"
import { Button } from "@/components/ui/button"
import { trackEvent } from "@/lib/analytics"
import { localizeHome, type Locale } from "@/lib/i18n"
import { createSampleYoutubeSession } from "@/lib/sample-datasets"
import { setYoutubeDatasetSession } from "@/lib/youtube-dataset-store"
import type { GuidePreviewSlug } from "@/components/guides/guide-interactive-preview"

const DEFAULT_STEPS_LABEL: Record<Locale, string> = {
  en: "See 4-step export guide",
  de: "4-Schritte-Anleitung ansehen",
  fr: "Voir le guide en 4 étapes",
  es: "Ver guía en 4 pasos",
  ja: "4 ステップのエクスポート手順",
}

const DIRECT_SAMPLE_LABEL: Record<Locale, string> = {
  en: "Try 2026 sample",
  de: "2026-Beispiel-Dashboard testen",
  fr: "Tester l’exemple 2026",
  es: "Probar panel de ejemplo 2026",
  ja: "2026年サンプルを見る",
}

interface GuideTakeoutActionProps {
  guide: GuidePreviewSlug
  locale?: Locale
  openTakeoutLabel: string
  primaryLinkHref?: string
  primaryLinkLabel?: string
  secondaryHref?: string
  secondaryLabel?: string
  showDirectSampleCta?: boolean
}

export default function GuideTakeoutAction({
  guide,
  locale = "en",
  openTakeoutLabel,
  primaryLinkHref,
  primaryLinkLabel,
  secondaryHref = "#steps-title",
  secondaryLabel,
  showDirectSampleCta = false,
}: GuideTakeoutActionProps) {
  const router = useRouter()
  const [showWaitPanel, setShowWaitPanel] = useState(false)
  const resolvedSecondaryLabel = secondaryLabel ?? DEFAULT_STEPS_LABEL[locale] ?? DEFAULT_STEPS_LABEL.en
  const directSampleLabel = DIRECT_SAMPLE_LABEL[locale] ?? DIRECT_SAMPLE_LABEL.en

  const desktopUrl =
    locale === "en"
      ? "https://playbackstats.com/?period=2026#upload"
      : `https://playbackstats.com${localizeHome(locale)}#upload`

  const handleOpenSample = (surface: "guide_hero" | "guide_takeout_wait") => {
    trackEvent("sample_recap_open", {
      platform: "youtube",
      locale,
      surface,
      guide,
    })
    const sampleSession = { ...createSampleYoutubeSession(), locale }
    setYoutubeDatasetSession(sampleSession)
    const params = new URLSearchParams({ sample: "1", period: "2026" })
    if (locale !== "en") params.set("lang", locale)
    router.push(`/dashboard?${params.toString()}`)
  }

  const hasPrimaryLink = Boolean(primaryLinkHref && primaryLinkLabel)

  return (
    <div>
      <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
        {hasPrimaryLink && primaryLinkHref && primaryLinkLabel ? (
          <>
            <Button asChild className="h-11 bg-red-500 font-semibold text-white hover:bg-red-400">
              <Link
                href={primaryLinkHref}
                onClick={() => {
                  trackEvent("guide_primary_cta_click", {
                    guide,
                    locale,
                    target: "home_upload",
                  })
                }}
              >
                {primaryLinkLabel}
                <ArrowRight className="ml-2 h-4 w-4" aria-hidden="true" />
              </Link>
            </Button>
            <Button
              asChild
              variant="outline"
              className="h-11 border-white/15 bg-white/[0.05] text-white hover:bg-white/[0.1] hover:text-white"
            >
              <a
                href="https://takeout.google.com/"
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => {
                  trackEvent("takeout_outbound_click", {
                    surface: "guide_hero",
                    guide,
                    locale,
                  })
                  setShowWaitPanel(true)
                }}
              >
                {openTakeoutLabel}
                <ExternalLink className="ml-2 h-4 w-4" aria-hidden="true" />
              </a>
            </Button>
          </>
        ) : (
          <>
            <Button asChild className="h-11 bg-red-500 font-semibold text-white hover:bg-red-400">
              <a
                href="https://takeout.google.com/"
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => {
                  trackEvent("takeout_outbound_click", {
                    surface: "guide_hero",
                    guide,
                    locale,
                  })
                  setShowWaitPanel(true)
                }}
              >
                {openTakeoutLabel}
                <ExternalLink className="ml-2 h-4 w-4" aria-hidden="true" />
              </a>
            </Button>
            {showDirectSampleCta && (
              <Button
                type="button"
                variant="ghost"
                onClick={() => handleOpenSample("guide_hero")}
                className="h-11 border border-red-400/35 bg-red-500/15 px-4 font-semibold text-red-50 hover:bg-red-500/25 hover:text-white"
              >
                <Play className="mr-2 h-3.5 w-3.5 fill-current" aria-hidden="true" />
                {directSampleLabel}
              </Button>
            )}
            <Button
              asChild
              variant="outline"
              className="h-11 border-white/15 bg-white/[0.04] text-white hover:bg-white/[0.09] hover:text-white"
            >
              <a
                href={secondaryHref}
                onClick={() => {
                  trackEvent("guide_steps_jump_click", {
                    guide,
                    locale,
                    target: secondaryHref,
                  })
                }}
              >
                {resolvedSecondaryLabel}
                <ArrowRight className="ml-2 h-4 w-4" aria-hidden="true" />
              </a>
            </Button>
          </>
        )}

        {hasPrimaryLink && showDirectSampleCta && (
          <Button
            type="button"
            variant="ghost"
            onClick={() => handleOpenSample("guide_hero")}
            className="h-11 border border-red-400/25 bg-red-500/10 px-4 font-medium text-red-100 hover:bg-red-500/20 hover:text-white"
          >
            <Play className="mr-2 h-3.5 w-3.5 fill-current" aria-hidden="true" />
            {directSampleLabel}
          </Button>
        )}
      </div>

      <TakeoutWaitPanel
        open={showWaitPanel}
        onDismiss={() => setShowWaitPanel(false)}
        onTrySample={() => handleOpenSample("guide_takeout_wait")}
        desktopUrl={desktopUrl}
        surface={`takeout_wait_guide_${guide}`}
        locale={locale}
      />
    </div>
  )
}

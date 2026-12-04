"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { ArrowRight, ExternalLink } from "lucide-react"

import TakeoutWaitPanel from "@/components/takeout-wait-panel"
import { Button } from "@/components/ui/button"
import { trackEvent } from "@/lib/analytics"
import { localizeHome, type Locale } from "@/lib/i18n"
import { createSampleYoutubeSession } from "@/lib/sample-datasets"
import { setYoutubeDatasetSession } from "@/lib/youtube-dataset-store"
import type { GuidePreviewSlug } from "@/components/guides/guide-interactive-preview"

const DEFAULT_PREVIEW_LABEL: Record<Locale, string> = {
  en: "Preview sample dashboard",
  de: "Beispiel-Dashboard ansehen",
  fr: "Voir l’aperçu interactif",
  es: "Ver panel de ejemplo",
  ja: "サンプル画面をプレビュー",
}

interface GuideTakeoutActionProps {
  guide: GuidePreviewSlug
  locale?: Locale
  openTakeoutLabel: string
  secondaryHref?: string
  secondaryLabel?: string
}

export default function GuideTakeoutAction({
  guide,
  locale = "en",
  openTakeoutLabel,
  secondaryHref = "#live-preview",
  secondaryLabel,
}: GuideTakeoutActionProps) {
  const router = useRouter()
  const [showWaitPanel, setShowWaitPanel] = useState(false)
  const resolvedSecondaryLabel = secondaryLabel ?? DEFAULT_PREVIEW_LABEL[locale] ?? DEFAULT_PREVIEW_LABEL.en

  const desktopUrl =
    locale === "en"
      ? "https://playbackstats.com/?period=2026#upload"
      : `https://playbackstats.com${localizeHome(locale)}#upload`

  const handleOpenSample = () => {
    trackEvent("sample_recap_open", {
      platform: "youtube",
      locale,
      surface: "guide_takeout_wait",
      guide,
    })
    const sampleSession = { ...createSampleYoutubeSession(), locale }
    setYoutubeDatasetSession(sampleSession)
    const params = new URLSearchParams({ sample: "1", period: "2026" })
    if (locale !== "en") params.set("lang", locale)
    router.push(`/dashboard?${params.toString()}`)
  }

  return (
    <div>
      <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
        <Button asChild className="bg-red-500 font-semibold text-white hover:bg-red-400">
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
        <Button
          asChild
          variant="outline"
          className="border-white/15 bg-white/[0.04] text-white hover:bg-white/[0.09] hover:text-white"
        >
          <a href={secondaryHref}>
            {resolvedSecondaryLabel}
            <ArrowRight className="ml-2 h-4 w-4" aria-hidden="true" />
          </a>
        </Button>
      </div>

      <TakeoutWaitPanel
        open={showWaitPanel}
        onDismiss={() => setShowWaitPanel(false)}
        onTrySample={handleOpenSample}
        desktopUrl={desktopUrl}
        surface={`takeout_wait_guide_${guide}`}
      />
    </div>
  )
}

"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { ArrowUp, ArrowUpRight } from "lucide-react"

import TakeoutWaitPanel from "@/components/takeout-wait-panel"
import { Button } from "@/components/ui/button"
import { trackEvent } from "@/lib/analytics"
import { localizeHome, type Locale } from "@/lib/i18n"
import { createSampleYoutubeSession } from "@/lib/sample-datasets"
import { setYoutubeDatasetSession } from "@/lib/youtube-dataset-store"

const PREVIEW_JUMP_LABEL: Record<Locale, string> = {
  en: "Explore live preview",
  de: "Live-Vorschau ansehen",
  fr: "Voir l’aperçu interactif",
  es: "Ver vista previa en vivo",
  ja: "ライブプレビューを見る",
}

interface LandingTakeoutActionProps {
  locale?: Locale
  openTakeoutLabel: string
}

export default function LandingTakeoutAction({
  locale = "en",
  openTakeoutLabel,
}: LandingTakeoutActionProps) {
  const router = useRouter()
  const [showWaitPanel, setShowWaitPanel] = useState(false)

  const desktopUrl =
    locale === "en"
      ? "https://playbackstats.com/?period=2026#upload"
      : `https://playbackstats.com${localizeHome(locale)}#upload`

  const handleOpenSample = () => {
    trackEvent("sample_recap_open", {
      platform: "youtube",
      locale,
      surface: "landing_export_wait",
    })
    const sampleSession = { ...createSampleYoutubeSession(), locale }
    setYoutubeDatasetSession(sampleSession)
    const params = new URLSearchParams({ sample: "1", period: "2026" })
    if (locale !== "en") params.set("lang", locale)
    router.push(`/dashboard?${params.toString()}`)
  }

  return (
    <div className="mt-7">
      <div className="flex flex-wrap items-center gap-3">
        <Button asChild className="bg-red-500 font-semibold text-white hover:bg-red-400">
          <a
            href="https://takeout.google.com/"
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => {
              trackEvent("takeout_outbound_click", {
                surface: "landing_export",
                locale,
              })
              setShowWaitPanel(true)
            }}
          >
            {openTakeoutLabel}
            <ArrowUpRight className="ml-2 h-4 w-4" aria-hidden="true" />
          </a>
        </Button>

        <Button
          asChild
          variant="outline"
          className="border-white/15 bg-white/[0.04] text-white hover:bg-white/[0.09] hover:text-white"
        >
          <a href="#live-preview">
            {PREVIEW_JUMP_LABEL[locale] ?? PREVIEW_JUMP_LABEL.en}
            <ArrowUp className="ml-2 h-4 w-4" aria-hidden="true" />
          </a>
        </Button>
      </div>

      <TakeoutWaitPanel
        open={showWaitPanel}
        onDismiss={() => setShowWaitPanel(false)}
        onTrySample={handleOpenSample}
        desktopUrl={desktopUrl}
        surface="takeout_wait_landing_export"
        locale={locale}
      />
    </div>
  )
}

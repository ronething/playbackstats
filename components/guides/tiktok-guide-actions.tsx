"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { ExternalLink, Ghost, Play } from "lucide-react"

import TikTokUpload from "@/components/tiktok/tiktok-upload"
import { trackEvent } from "@/lib/analytics"
import type { Locale } from "@/lib/i18n"
import type { TikTokDataset } from "@/lib/tiktok-analysis"
import { setTikTokDatasetSession } from "@/lib/tiktok-dataset-store"
import { localizeTikTokPath } from "@/lib/tiktok-i18n"
import { createSampleTikTokDataset, type TikTokSampleVariant } from "@/lib/tiktok-sample-datasets"

const TIKTOK_DOWNLOAD_DATA_URL = "https://www.tiktok.com/setting/download-your-data"

interface TikTokGuideActionsProps {
  locale?: Locale
  openTikTokLabel: string
  seeStepsLabel: string
  tryHeavyLabel: string
  tryLurkerLabel: string
}

export function TikTokGuideActions({
  locale = "en",
  openTikTokLabel,
  seeStepsLabel,
  tryHeavyLabel,
  tryLurkerLabel,
}: TikTokGuideActionsProps) {
  const tiktokPath = localizeTikTokPath(locale)

  return (
    <div className="mt-6 flex flex-wrap items-center gap-2.5">
      <a
        href={TIKTOK_DOWNLOAD_DATA_URL}
        target="_blank"
        rel="noopener noreferrer"
        onClick={() => trackEvent("tiktok_download_outbound_click", { surface: "guide_hero", locale })}
        className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-[#FE2C55] px-4 text-xs font-semibold text-white transition-colors hover:bg-[#EA284E] sm:text-sm"
      >
        <span>{openTikTokLabel}</span>
        <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
      </a>
      <a
        href="#steps-title"
        className="inline-flex h-10 items-center rounded-xl border border-white/12 bg-white/[0.04] px-3.5 text-xs font-medium text-zinc-200 transition-colors hover:bg-white/[0.1] hover:text-white"
      >
        {seeStepsLabel}
      </a>
      <Link
        href={`${tiktokPath}?view=dashboard&sample=heavy`}
        className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-white/12 bg-white/[0.03] px-3.5 text-xs font-medium text-zinc-200 transition-colors hover:bg-white/[0.1] hover:text-white"
      >
        <Play className="h-3.5 w-3.5 text-[#FE2C55]" aria-hidden="true" />
        <span>{tryHeavyLabel}</span>
      </Link>
      <Link
        href={`${tiktokPath}?view=dashboard&sample=lurker`}
        className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-white/12 bg-white/[0.03] px-3.5 text-xs font-medium text-zinc-300 transition-colors hover:bg-white/[0.1] hover:text-white"
      >
        <Ghost className="h-3.5 w-3.5 text-zinc-400" aria-hidden="true" />
        <span>{tryLurkerLabel}</span>
      </Link>
    </div>
  )
}

export function TikTokGuideInlineUpload({ locale = "en" }: { locale?: Locale }) {
  const router = useRouter()
  const tiktokPath = localizeTikTokPath(locale)

  const handleDatasetReady = (dataset: TikTokDataset) => {
    setTikTokDatasetSession({ dataset, range: "all", isSample: false })
    router.push(`${tiktokPath}?view=dashboard`)
  }

  const handleOpenSample = (variant: TikTokSampleVariant) => {
    const dataset = createSampleTikTokDataset(variant)
    setTikTokDatasetSession({ dataset, range: "all", isSample: true, sampleVariant: variant })
    router.push(`${tiktokPath}?view=dashboard&sample=${variant}`)
  }

  return (
    <TikTokUpload
      locale={locale}
      compact
      surface="tiktok_guide_inline"
      onDatasetReady={handleDatasetReady}
      onOpenSample={handleOpenSample}
    />
  )
}

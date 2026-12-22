"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { ExternalLink, Play } from "lucide-react"

import AppleMusicUpload from "@/components/apple-music/apple-music-upload"
import { trackEvent } from "@/lib/analytics"
import type { AppleMusicDataset } from "@/lib/apple-music-analysis"
import { setAppleMusicDatasetSession } from "@/lib/apple-music-dataset-store"
import { localizeAppleMusicPath } from "@/lib/apple-music-i18n"
import { createSampleAppleMusicDataset } from "@/lib/apple-music-sample-datasets"
import type { Locale } from "@/lib/i18n"

const APPLE_PRIVACY_URL = "https://privacy.apple.com/"

interface AppleMusicGuideActionsProps {
  locale?: Locale
  openPrivacyLabel: string
  seeStepsLabel: string
  trySampleLabel: string
}

export function AppleMusicGuideActions({
  locale = "en",
  openPrivacyLabel,
  seeStepsLabel,
  trySampleLabel,
}: AppleMusicGuideActionsProps) {
  const appleMusicPath = localizeAppleMusicPath(locale)

  return (
    <div className="mt-6 flex flex-wrap items-center gap-2.5">
      <a
        href={APPLE_PRIVACY_URL}
        target="_blank"
        rel="noopener noreferrer"
        onClick={() => trackEvent("apple_privacy_outbound_click", { surface: "guide_hero", locale })}
        className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-[#FA233B] px-4 text-xs font-semibold text-white transition-colors hover:bg-[#e11d37] sm:text-sm"
      >
        <span>{openPrivacyLabel}</span>
        <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
      </a>
      <a
        href="#steps-title"
        className="inline-flex h-10 items-center rounded-xl border border-white/12 bg-white/[0.04] px-3.5 text-xs font-medium text-zinc-200 transition-colors hover:bg-white/[0.1] hover:text-white"
      >
        {seeStepsLabel}
      </a>
      <Link
        href={`${appleMusicPath}?view=dashboard&sample=1`}
        className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-white/12 bg-white/[0.03] px-3.5 text-xs font-medium text-zinc-200 transition-colors hover:bg-white/[0.1] hover:text-white"
      >
        <Play className="h-3.5 w-3.5 text-[#FB5C74]" aria-hidden="true" />
        <span>{trySampleLabel}</span>
      </Link>
    </div>
  )
}

export function AppleMusicGuideInlineUpload({ locale = "en" }: { locale?: Locale }) {
  const router = useRouter()
  const appleMusicPath = localizeAppleMusicPath(locale)

  const handleComplete = (dataset: AppleMusicDataset) => {
    setAppleMusicDatasetSession({ dataset, range: "all", isSample: false })
    router.push(`${appleMusicPath}?view=dashboard`)
  }

  const handleOpenSample = () => {
    const dataset = createSampleAppleMusicDataset()
    setAppleMusicDatasetSession({ dataset, range: "all", isSample: true })
    router.push(`${appleMusicPath}?view=dashboard&sample=1`)
  }

  return (
    <AppleMusicUpload
      locale={locale}
      compact
      surface="apple_music_guide_inline"
      onComplete={handleComplete}
      onOpenSample={handleOpenSample}
    />
  )
}

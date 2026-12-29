"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { ExternalLink, Play } from "lucide-react"

import NetflixUpload from "@/components/netflix/netflix-upload"
import { trackEvent } from "@/lib/analytics"
import type { Locale } from "@/lib/i18n"
import type { NetflixDataset } from "@/lib/netflix-analysis"
import { setNetflixDatasetSession } from "@/lib/netflix-dataset-store"
import { localizeNetflixPath } from "@/lib/netflix-i18n"
import { createSampleNetflixDataset } from "@/lib/netflix-sample-datasets"

const NETFLIX_QUICK_URL = "https://www.netflix.com/viewingactivity"
const NETFLIX_PRIVACY_URL = "https://www.netflix.com/account/getmyinfo"

interface NetflixGuideActionsProps {
  locale?: Locale
}

export function NetflixGuideActions({ locale = "en" }: NetflixGuideActionsProps) {
  const netflixPath = localizeNetflixPath(locale)

  return (
    <div className="mt-6 flex flex-wrap items-center gap-2.5">
      <a
        href={NETFLIX_QUICK_URL}
        target="_blank"
        rel="noopener noreferrer"
        onClick={() => trackEvent("netflix_outbound_click", { target: "viewingactivity", locale })}
        className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-[#E50914] px-4 text-xs font-semibold text-white transition-colors hover:bg-[#cc0812] sm:text-sm"
      >
        <span>Open Netflix Viewing Activity (Instant CSV)</span>
        <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
      </a>
      <a
        href={NETFLIX_PRIVACY_URL}
        target="_blank"
        rel="noopener noreferrer"
        onClick={() => trackEvent("netflix_outbound_click", { target: "getmyinfo", locale })}
        className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-[#E50914]/35 bg-[#E50914]/10 px-3.5 text-xs font-semibold text-[#FCA5A5] transition-colors hover:bg-[#E50914]/20 hover:text-white"
      >
        <span>Request Full GDPR ZIP</span>
        <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
      </a>
      <Link
        href={`${netflixPath}?view=dashboard&sample=1`}
        className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-white/12 bg-white/[0.03] px-3.5 text-xs font-medium text-zinc-200 transition-colors hover:bg-white/[0.1] hover:text-white"
      >
        <Play className="h-3.5 w-3.5 text-[#F87171]" aria-hidden="true" />
        <span>Try Live Sample</span>
      </Link>
    </div>
  )
}

export function NetflixGuideInlineUpload({ locale = "en" }: { locale?: Locale }) {
  const router = useRouter()
  const netflixPath = localizeNetflixPath(locale)

  const handleComplete = (dataset: NetflixDataset) => {
    setNetflixDatasetSession({ dataset, range: "all", isSample: false })
    router.push(`${netflixPath}?view=dashboard`)
  }

  const handleOpenSample = () => {
    const dataset = createSampleNetflixDataset()
    setNetflixDatasetSession({ dataset, range: "all", isSample: true })
    router.push(`${netflixPath}?view=dashboard&sample=1`)
  }

  return (
    <NetflixUpload
      locale={locale}
      compact
      surface="netflix_guide_inline"
      onComplete={handleComplete}
      onOpenSample={handleOpenSample}
    />
  )
}

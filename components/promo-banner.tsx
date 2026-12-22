import Link from "next/link"
import { ArrowUpRight, Sparkles } from "lucide-react"

import { getLandingContent, type Locale } from "@/lib/i18n"

const NEW_YEAR_VIDEO_URL =
  "https://newyear2027ai.video/?utm_source=playbackstats&utm_medium=promo_banner&utm_campaign=recap_2026&utm_content=top_bar"

interface PromoBannerProps {
  locale?: Locale
}

export default function PromoBanner({ locale = "en" }: PromoBannerProps) {
  const content = getLandingContent(locale).promo

  return (
    <div className="hidden w-full border-b border-amber-400/20 bg-gradient-to-r from-zinc-950 via-amber-950/35 to-zinc-950 text-white md:block">
      <Link
        href={NEW_YEAR_VIDEO_URL}
        target="_blank"
        rel="noopener noreferrer"
        data-rybbit-event="promo_banner_click"
        data-rybbit-prop-destination="newyear2027ai"
        data-rybbit-prop-locale={locale}
        className="group mx-auto flex min-h-11 max-w-7xl flex-wrap items-center justify-center gap-x-2 gap-y-1 px-4 py-2 text-center text-sm transition-colors hover:bg-amber-400/[0.06] sm:min-h-10 sm:gap-x-3 sm:text-left"
        aria-label={content.ariaLabel}
      >
        <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-300/25 bg-amber-400/10 px-2.5 py-0.5 text-xs font-semibold text-amber-200">
          <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
          {content.label}
        </span>
        <span className="text-zinc-200 sm:hidden">
          {content.mobileDescription}
        </span>
        <span className="hidden text-zinc-200 sm:inline">
          {content.desktopDescription}
        </span>
        <span className="inline-flex items-center gap-1 font-semibold text-amber-200 underline-offset-4 group-hover:text-amber-100 group-hover:underline">
          {content.action}
          <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
        </span>
      </Link>
    </div>
  )
}

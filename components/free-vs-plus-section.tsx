import { Check, ShieldCheck, Sparkles } from "lucide-react"

import type { Locale } from "@/lib/i18n"
import { getRecapPlusCopy } from "@/lib/recap-plus-i18n"

type FreeVsPlusPlatform = "youtube" | "spotify" | "youtube-music" | "tiktok" | "apple-music" | "netflix"

interface FreeVsPlusSectionProps {
  locale?: Locale
  platform: FreeVsPlusPlatform
}

const EYEBROW_ACCENT_CLASS: Record<FreeVsPlusPlatform, string> = {
  youtube: "text-red-300",
  "youtube-music": "text-rose-300",
  spotify: "text-[#4ade80]",
  tiktok: "text-[#FF859D]",
  "apple-music": "text-[#FB5C74]",
  netflix: "text-[#F87171]",
}

const UPLOAD_ANCHOR_BY_PLATFORM: Record<FreeVsPlusPlatform, string> = {
  youtube: "#upload",
  "youtube-music": "#youtube-music-upload",
  spotify: "#spotify-upload",
  tiktok: "#upload",
  "apple-music": "#upload",
  netflix: "#upload",
}

export default function FreeVsPlusSection({ locale = "en", platform }: FreeVsPlusSectionProps) {
  const copy = getRecapPlusCopy(locale).pricingSection
  const eyebrowAccentClass = EYEBROW_ACCENT_CLASS[platform]
  const uploadHref = UPLOAD_ANCHOR_BY_PLATFORM[platform]

  return (
    <section
      id="pricing"
      aria-labelledby="free-vs-plus-title"
      className="border-b border-white/[0.07] py-12 sm:py-24"
    >
      <div className="mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl">
          <p className={`text-xs font-semibold uppercase tracking-[0.2em] ${eyebrowAccentClass}`}>
            {copy.eyebrow}
          </p>
          <h2 id="free-vs-plus-title" className="mt-3 text-2xl font-bold tracking-tight text-white sm:mt-4 sm:text-4xl">
            {copy.title}
          </h2>
          <p className="mt-3 text-sm leading-6 text-zinc-400 sm:mt-4 sm:text-base sm:leading-7">{copy.subtitle}</p>
        </div>

        <div className="mt-7 grid gap-4 sm:mt-10 sm:gap-5 lg:grid-cols-2">
          {/* Free Tier */}
          <article className="flex flex-col justify-between rounded-3xl border border-white/10 bg-white/[0.03] p-5 sm:p-8">
            <div>
              <div className="flex items-center justify-between gap-3">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/25 bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-200">
                  <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                  {copy.freeTag}
                </span>
                <span className="font-mono text-2xl font-bold text-white">{copy.freePrice}</span>
              </div>
              <h3 className="mt-5 text-2xl font-semibold tracking-tight text-white">{copy.freeTitle}</h3>
              <p className="mt-1.5 text-sm text-zinc-400">{copy.freeSub}</p>

              <ul className="mt-6 space-y-3 text-sm leading-6 text-zinc-300">
                {copy.freeItems.map((item) => (
                  <li key={item} className="flex items-start gap-2.5">
                    <Check className="mt-1 h-4 w-4 shrink-0 text-emerald-400" aria-hidden="true" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </article>

          {/* Optional Recap Plus 30-Day Pass */}
          <article className="relative flex flex-col justify-between overflow-hidden rounded-3xl border border-amber-400/25 bg-gradient-to-br from-amber-500/[0.1] via-zinc-950/90 to-red-500/[0.07] p-6 sm:p-8">
            <div>
              <div className="flex items-center justify-between gap-3">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-300/30 bg-amber-400/15 px-3 py-1 text-xs font-semibold text-amber-200">
                  <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                  {copy.plusTag}
                </span>
                <span className="font-mono text-2xl font-bold text-amber-200">{copy.plusPrice}</span>
              </div>
              <h3 className="mt-5 text-2xl font-semibold tracking-tight text-white">{copy.plusTitle}</h3>
              <p className="mt-1.5 text-sm text-zinc-300">{copy.plusSub}</p>

              <ul className="mt-6 space-y-3 text-sm leading-6 text-zinc-200">
                {copy.plusItems.map((item) => (
                  <li key={item} className="flex items-start gap-2.5">
                    <Check className="mt-1 h-4 w-4 shrink-0 text-amber-300" aria-hidden="true" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="mt-6 space-y-3 border-t border-white/10 pt-5">
              {copy.pricingCta && (
                <a
                  href={uploadHref}
                  data-rybbit-event="pricing_plus_cta_click"
                  data-rybbit-prop-platform={platform}
                  data-rybbit-prop-locale={locale}
                  className="inline-flex h-11 w-full items-center justify-center rounded-xl bg-amber-300 px-4 text-sm font-semibold text-zinc-950 transition-colors hover:bg-amber-200"
                >
                  {copy.pricingCta}
                </a>
              )}
              <p className="text-xs leading-5 text-zinc-400">
                {copy.plusNote}
              </p>
            </div>
          </article>
        </div>
      </div>
    </section>
  )
}

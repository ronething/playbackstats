import { ArrowUpRight, Play, Sparkles } from "lucide-react"

import { Button } from "@/components/ui/button"

type PromoSurface = "youtube" | "spotify"

interface NewYearPromoCardProps {
  surface: PromoSurface
}

const SURFACE_CONFIG: Record<
  PromoSurface,
  {
    href: string
    headingId: string
    description: string
  }
> = {
  youtube: {
    href: "https://newyear2027ai.video/?utm_source=playbackstats&utm_medium=result_card&utm_campaign=recap_2026&utm_content=yt_dashboard_share",
    headingId: "youtube-newyear-promo-title",
    description:
      "Finished your YouTube recap? Drop in one photo to create a 10-second vertical burning-2026 & 2027 fireworks video with synced audio—ready for Shorts, Reels, or TikTok.",
  },
  spotify: {
    href: "https://newyear2027ai.video/?utm_source=playbackstats&utm_medium=result_card&utm_campaign=recap_2026&utm_content=spotify_dashboard_share",
    headingId: "spotify-newyear-promo-title",
    description:
      "Wrapped up your Spotify stats? Drop in one photo to create a 10-second vertical burning-2026 & 2027 fireworks video with synced audio—ready for Reels, Stories, or TikTok.",
  },
}

const SPECS = ["1 Photo", "9:16 Vertical", "Synced Audio"] as const

export default function NewYearPromoCard({ surface }: NewYearPromoCardProps) {
  const config = SURFACE_CONFIG[surface]

  return (
    <section
      id="newyear-2027-promo"
      aria-labelledby={config.headingId}
      className="group relative w-full scroll-mt-24 overflow-hidden rounded-2xl border border-amber-400/20 bg-gradient-to-br from-amber-500/[0.12] via-zinc-950/95 to-rose-500/[0.09] p-5 sm:p-6"
    >
      <div className="pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full bg-amber-400/15 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-20 left-8 h-44 w-52 rounded-full bg-orange-500/15 blur-3xl" />

      <div className="relative flex flex-col gap-6 sm:flex-row sm:items-center">
        {/* Fanned 3-template 9:16 real WebP reel showcase */}
        <a
          href={config.href}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Preview New Year 2027 AI video templates"
          data-rybbit-event="promo_card_click"
          data-rybbit-prop-surface={surface}
          data-rybbit-prop-variant="fanned_3_posters"
          data-rybbit-prop-area="visual"
          data-rybbit-prop-destination="newyear2027ai"
          className="relative mx-auto flex h-48 w-56 shrink-0 items-center justify-center sm:mx-0 sm:h-52 sm:w-60"
        >
          {/* Left back card: 2027 Plan (Burning 2026) */}
          <div className="absolute z-[1] aspect-[9/16] w-[102px] -translate-x-[54px] translate-y-2 -rotate-[10deg] scale-[0.87] overflow-hidden rounded-xl border border-white/15 bg-zinc-900 brightness-75 shadow-xl shadow-black/60 transition-transform duration-300 ease-out group-hover:-translate-x-[64px] group-hover:translate-y-1 group-hover:-rotate-[13deg] group-hover:scale-90 group-hover:brightness-95 motion-reduce:transition-none">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/promo/newyear2027-plans.webp"
              alt=""
              aria-hidden="true"
              width={102}
              height={181}
              loading="lazy"
              className="h-full w-full object-cover"
            />
          </div>

          {/* Right back card: Midnight 2027 Fireworks Toast */}
          <div className="absolute z-[1] aspect-[9/16] w-[102px] translate-x-[54px] translate-y-2 rotate-[10deg] scale-[0.87] overflow-hidden rounded-xl border border-white/15 bg-zinc-900 brightness-[0.82] shadow-xl shadow-black/60 transition-transform duration-300 ease-out group-hover:translate-x-[64px] group-hover:translate-y-1 group-hover:rotate-[13deg] group-hover:scale-90 group-hover:brightness-95 motion-reduce:transition-none">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/promo/newyear2027-toast.webp"
              alt=""
              aria-hidden="true"
              width={102}
              height={181}
              loading="lazy"
              className="h-full w-full object-cover object-[center_12%]"
            />
          </div>

          {/* Center hero card: Burning 2026 Fireworks */}
          <div className="relative z-[3] aspect-[9/16] w-[112px] overflow-hidden rounded-[13px] border border-amber-300/50 bg-zinc-900 shadow-2xl shadow-black/75 ring-1 ring-orange-400/20 transition-transform duration-300 ease-out group-hover:scale-[1.03] motion-reduce:transition-none">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/promo/newyear2027-fireworks.webp"
              alt="New Year 2027 AI burning-2026 fireworks video preview"
              width={112}
              height={199}
              loading="lazy"
              className="h-full w-full object-cover"
            />
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/35 via-transparent to-black/80" />
            <span className="pointer-events-none absolute left-1.5 top-1.5 rounded-md border border-amber-300/30 bg-zinc-950/65 px-1.5 py-0.5 font-mono text-[9px] font-bold text-amber-100 backdrop-blur-sm">
              9:16
            </span>
            <span
              aria-hidden="true"
              className="pointer-events-none absolute left-1/2 top-1/2 flex h-9 w-9 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-white/45 bg-zinc-950/55 text-white backdrop-blur-sm"
            >
              <Play className="ml-0.5 h-4 w-4 fill-current" />
            </span>
            <div className="pointer-events-none absolute inset-x-2 bottom-1.5 flex items-center justify-between font-mono text-[9.5px] font-semibold text-white">
              <span className="inline-flex items-center gap-1">
                <span className="h-1.5 w-1.5 rounded-full bg-amber-300" />
                10s
              </span>
              <span>AUDIO</span>
            </div>
          </div>
        </a>

        <div className="flex flex-1 flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="min-w-0">
            <div className="inline-flex items-center gap-1.5 rounded-full border border-amber-300/25 bg-amber-400/10 px-2.5 py-1 text-xs font-medium text-amber-200">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              New Year 2027 AI · 9 Scenes
            </div>
            <h3 id={config.headingId} className="mt-2.5 text-balance font-semibold text-white sm:text-lg">
              Turn 1 photo into a burning 2026 &amp; 2027 fireworks video
            </h3>
            <p className="mt-1.5 max-w-xl text-sm leading-6 text-zinc-300">
              {config.description}
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              {SPECS.map((spec) => (
                <span
                  key={spec}
                  className="rounded-md border border-white/[0.08] bg-white/[0.045] px-2 py-0.5 font-mono text-[11px] text-zinc-400"
                >
                  {spec}
                </span>
              ))}
            </div>
          </div>

          <Button
            asChild
            className="h-11 shrink-0 bg-amber-300 font-semibold text-zinc-950 hover:bg-amber-200"
          >
            <a
              href={config.href}
              target="_blank"
              rel="noopener noreferrer"
              data-rybbit-event="promo_card_click"
              data-rybbit-prop-surface={surface}
              data-rybbit-prop-variant="fanned_3_posters"
              data-rybbit-prop-area="cta"
              data-rybbit-prop-destination="newyear2027ai"
              className="inline-flex items-center justify-center gap-1.5"
            >
              Create 2027 video
              <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            </a>
          </Button>
        </div>
      </div>
    </section>
  )
}

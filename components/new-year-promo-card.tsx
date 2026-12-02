import { ArrowUpRight, Film, Sparkles } from "lucide-react"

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
      "Done exploring your YouTube recap? Turn 1 photo into a 10-second 9:16 burning-2026 fireworks video with synced celebration audio—ready for Shorts, Reels, or TikTok.",
  },
  spotify: {
    href: "https://newyear2027ai.video/?utm_source=playbackstats&utm_medium=result_card&utm_campaign=recap_2026&utm_content=spotify_dashboard_share",
    headingId: "spotify-newyear-promo-title",
    description:
      "Wrapped up your Spotify listening stats? Turn 1 photo into a 10-second 9:16 burning-2026 fireworks video with synced celebration audio—ready for Reels, Stories, or TikTok.",
  },
}

export default function NewYearPromoCard({ surface }: NewYearPromoCardProps) {
  const config = SURFACE_CONFIG[surface]

  return (
    <section
      aria-labelledby={config.headingId}
      className="relative w-full overflow-hidden rounded-2xl border border-amber-400/20 bg-gradient-to-br from-amber-500/[0.11] via-zinc-950/90 to-rose-500/[0.08] p-5 sm:p-6"
    >
      <div className="pointer-events-none absolute -right-16 -top-16 h-44 w-44 rounded-full bg-amber-400/15 blur-3xl" />

      <div className="relative flex flex-col gap-5 sm:flex-row sm:items-center">
        <div
          aria-hidden="true"
          className="relative flex aspect-[9/16] w-24 shrink-0 flex-col justify-between overflow-hidden rounded-xl border border-amber-300/25 bg-gradient-to-b from-zinc-900 via-amber-950/70 to-rose-950/80 p-3 shadow-xl shadow-black/30 sm:w-28"
        >
          <div className="flex items-center justify-between text-[10px] font-semibold uppercase tracking-wider text-amber-200/90">
            <span>9:16</span>
            <Film className="h-3 w-3" />
          </div>
          <div className="my-auto text-center">
            <p className="text-[10px] font-medium uppercase tracking-[0.18em] text-zinc-400 line-through decoration-rose-400/80">
              2026
            </p>
            <p className="mt-1 bg-gradient-to-r from-amber-200 via-yellow-100 to-rose-200 bg-clip-text text-xl font-bold tracking-tight text-transparent">
              2027
            </p>
          </div>
          <span className="rounded-md bg-black/40 px-1.5 py-0.5 text-center font-mono text-[10px] text-amber-100/90">
            10s · AI
          </span>
        </div>

        <div className="flex flex-1 flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <div className="inline-flex items-center gap-1.5 rounded-full border border-amber-300/25 bg-amber-400/10 px-2.5 py-1 text-xs font-medium text-amber-200">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              Goodbye 2026 · Hello 2027
            </div>
            <h3 id={config.headingId} className="mt-3 text-balance font-semibold text-white sm:text-lg">
              Make a New Year 2027 AI fireworks video from one photo
            </h3>
            <p className="mt-1.5 max-w-xl text-sm leading-6 text-zinc-300">
              {config.description}
            </p>
          </div>

          <Button
            asChild
            className="h-11 shrink-0 bg-amber-300 font-semibold text-zinc-950 hover:bg-amber-200"
          >
            <a
              href={config.href}
              target="_blank"
              rel="noopener noreferrer"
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

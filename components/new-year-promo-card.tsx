import { ArrowUpRight, Play, Sparkles } from "lucide-react"

import { Button } from "@/components/ui/button"
import { getActivePromoOffer, type PromoSurface } from "@/lib/promo-config"

interface NewYearPromoCardProps {
  surface: Extract<PromoSurface, "youtube" | "spotify">
}

export default function NewYearPromoCard({
  surface,
}: NewYearPromoCardProps) {
  const promo = getActivePromoOffer(surface)
  const headingId = `${surface}-promo-title`
  const isAmber = promo.accent === "amber"

  return (
    <section
      id="matrix-video-promo"
      aria-labelledby={headingId}
      className={`group relative w-full overflow-hidden rounded-2xl border p-5 sm:p-6 ${
        isAmber
          ? "border-amber-400/20 bg-gradient-to-br from-amber-500/[0.12] via-zinc-950/95 to-rose-500/[0.09]"
          : "border-violet-400/20 bg-gradient-to-br from-violet-500/[0.12] via-zinc-950/95 to-emerald-500/[0.09]"
      }`}
    >
      <div
        className={`pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full blur-3xl ${
          isAmber ? "bg-amber-400/15" : "bg-violet-400/15"
        }`}
      />
      <div
        className={`pointer-events-none absolute -bottom-20 left-8 h-44 w-52 rounded-full blur-3xl ${
          isAmber ? "bg-orange-500/15" : "bg-emerald-500/15"
        }`}
      />

      <div className="relative flex flex-col gap-6 sm:flex-row sm:items-center">
        <a
          href={promo.href}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`Preview ${promo.ctaLabel}`}
          data-rybbit-event="promo_card_click"
          data-rybbit-prop-surface={surface}
          data-rybbit-prop-variant="fanned_3_posters"
          data-rybbit-prop-area="visual"
          data-rybbit-prop-destination={promo.destination}
          className="relative mx-auto flex h-[206px] w-56 shrink-0 items-center justify-center sm:mx-0 sm:h-52 sm:w-60"
        >
          <div className="absolute z-[1] aspect-[9/16] w-[102px] -translate-x-[54px] translate-y-2 -rotate-[10deg] scale-[0.87] overflow-hidden rounded-xl border border-white/15 bg-zinc-900 brightness-75 shadow-xl shadow-black/60 transition-transform duration-300 ease-out group-hover:-translate-x-[64px] group-hover:translate-y-1 group-hover:-rotate-[13deg] group-hover:scale-90 group-hover:brightness-95 motion-reduce:transition-none">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={promo.posters.left}
              alt=""
              aria-hidden="true"
              width={102}
              height={181}
              loading="lazy"
              className="h-full w-full object-cover"
            />
          </div>

          <div className="absolute z-[1] aspect-[9/16] w-[102px] translate-x-[54px] translate-y-2 rotate-[10deg] scale-[0.87] overflow-hidden rounded-xl border border-white/15 bg-zinc-900 brightness-[0.82] shadow-xl shadow-black/60 transition-transform duration-300 ease-out group-hover:translate-x-[64px] group-hover:translate-y-1 group-hover:rotate-[13deg] group-hover:scale-90 group-hover:brightness-95 motion-reduce:transition-none">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={promo.posters.right}
              alt=""
              aria-hidden="true"
              width={102}
              height={181}
              loading="lazy"
              className="h-full w-full object-cover object-[center_12%]"
            />
          </div>

          <div
            className={`relative z-[3] aspect-[9/16] w-[112px] overflow-hidden rounded-[13px] border bg-zinc-900 shadow-2xl shadow-black/75 transition-transform duration-300 ease-out group-hover:scale-[1.03] motion-reduce:transition-none ${
              isAmber ? "border-amber-300/50 ring-1 ring-orange-400/20" : "border-violet-300/50 ring-1 ring-violet-400/20"
            }`}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={promo.posters.center}
              alt={promo.posters.alt}
              width={112}
              height={199}
              loading="lazy"
              className="h-full w-full object-cover"
            />
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/35 via-transparent to-black/80" />
            <span className="pointer-events-none absolute left-1.5 top-1.5 rounded-md border border-white/25 bg-zinc-950/65 px-1.5 py-0.5 font-mono text-[9px] font-bold text-white backdrop-blur-sm">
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
                <span className={`h-1.5 w-1.5 rounded-full ${isAmber ? "bg-amber-300" : "bg-violet-300"}`} />
                10s
              </span>
              <span>AUDIO</span>
            </div>
          </div>
        </a>

        <div className="flex flex-1 flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="min-w-0">
            <div
              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium ${
                isAmber
                  ? "border-amber-300/25 bg-amber-400/10 text-amber-200"
                  : "border-violet-300/25 bg-violet-400/10 text-violet-200"
              }`}
            >
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              {promo.badge}
            </div>
            <h3 id={headingId} className="mt-2.5 text-balance font-semibold text-white sm:text-lg">
              {promo.title}
            </h3>
            <p className="mt-1.5 max-w-xl text-sm leading-6 text-zinc-300">
              {promo.description}
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              {promo.specs.map((spec) => (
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
            className={`h-auto min-h-[44px] shrink-0 whitespace-normal px-4 py-2.5 text-center font-semibold leading-snug ${
              isAmber
                ? "bg-amber-300 text-zinc-950 hover:bg-amber-200"
                : "bg-violet-300 text-zinc-950 hover:bg-violet-200"
            }`}
          >
            <a
              href={promo.href}
              target="_blank"
              rel="noopener noreferrer"
              data-rybbit-event="promo_card_click"
              data-rybbit-prop-surface={surface}
              data-rybbit-prop-variant="fanned_3_posters"
              data-rybbit-prop-area="cta"
              data-rybbit-prop-destination={promo.destination}
              className="inline-flex items-center justify-center gap-1.5"
            >
              {promo.ctaLabel}
              <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            </a>
          </Button>
        </div>
      </div>
    </section>
  )
}

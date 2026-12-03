"use client"

import Link from "next/link"
import { ArrowUpRight, CheckCircle2, Clock3, Play, Sparkles, X } from "lucide-react"

import CopyDesktopLinkButton from "@/components/copy-desktop-link-button"
import { getActivePromoOffer } from "@/lib/promo-config"

interface TakeoutWaitPanelProps {
  open: boolean
  onDismiss: () => void
  onTrySample?: () => void
  desktopUrl?: string
  surface: string
}

export default function TakeoutWaitPanel({
  open,
  onDismiss,
  onTrySample,
  desktopUrl,
  surface,
}: TakeoutWaitPanelProps) {
  if (!open) return null

  const promo = getActivePromoOffer("takeout_wait")
  const isAmber = promo.accent === "amber"

  return (
    <div
      role="region"
      aria-label="While Google prepares your Takeout archive"
      className="mt-3 overflow-hidden rounded-2xl border border-white/12 bg-zinc-900/90 p-4 text-left shadow-xl shadow-black/40 animate-fade-in"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2 text-xs font-semibold text-white">
          <Clock3 className="h-4 w-4 shrink-0 text-red-300" aria-hidden="true" />
          <span>Google Takeout usually takes 1–5 min to email your ZIP</span>
        </div>
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss Takeout waiting guide"
          className="rounded-lg p-1 text-zinc-500 transition-colors hover:bg-white/10 hover:text-white"
        >
          <X className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>

      <p className="mt-2 flex items-start gap-2 text-xs leading-5 text-zinc-400">
        <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400" aria-hidden="true" />
        <span>
          Quick tip: deselect all, pick <strong className="text-zinc-200">YouTube and YouTube Music</strong>, and
          leave only <strong className="text-zinc-200">history</strong> checked so it finishes fast.
        </span>
      </p>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <CopyDesktopLinkButton url={desktopUrl} surface={surface} label="Copy link to come back" showNativeShare />
        {onTrySample ? (
          <button
            type="button"
            onClick={onTrySample}
            className="inline-flex min-h-8 items-center gap-1.5 rounded-lg border border-red-400/25 bg-red-500/10 px-2.5 py-1 text-xs font-medium text-red-200 transition-colors hover:bg-red-500/20 hover:text-white"
          >
            <Play className="h-3 w-3 fill-current" aria-hidden="true" />
            <span>Preview sample dashboard</span>
          </button>
        ) : (
          <Link
            href="/dashboard?sample=1"
            className="inline-flex min-h-8 items-center gap-1.5 rounded-lg border border-red-400/25 bg-red-500/10 px-2.5 py-1 text-xs font-medium text-red-200 transition-colors hover:bg-red-500/20 hover:text-white"
          >
            <Play className="h-3 w-3 fill-current" aria-hidden="true" />
            <span>Preview sample dashboard</span>
          </Link>
        )}
      </div>

      <a
        href={promo.href}
        target="_blank"
        rel="noopener noreferrer"
        data-rybbit-event="promo_card_click"
        data-rybbit-prop-surface="takeout_wait"
        data-rybbit-prop-variant="wait_panel_strip"
        data-rybbit-prop-area="cta"
        data-rybbit-prop-destination={promo.destination}
        className={`mt-3 flex items-center gap-3 rounded-xl border p-2.5 transition-colors ${
          isAmber
            ? "border-amber-400/25 bg-amber-400/[0.08] hover:border-amber-300/40 hover:bg-amber-400/[0.14]"
            : "border-violet-400/25 bg-violet-400/[0.08] hover:border-violet-300/40 hover:bg-violet-400/[0.14]"
        }`}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={promo.posters.center}
          alt={promo.posters.alt}
          width={36}
          height={64}
          loading="lazy"
          className="h-12 w-7 shrink-0 rounded-md border border-white/15 object-cover"
        />
        <div className="min-w-0 flex-1">
          <div
            className={`flex items-center gap-1 text-[11px] font-semibold ${
              isAmber ? "text-amber-200" : "text-violet-200"
            }`}
          >
            <Sparkles className="h-3 w-3 shrink-0" aria-hidden="true" />
            <span className="truncate">{promo.badge}</span>
          </div>
          <p className="mt-0.5 text-xs leading-4 text-zinc-200">{promo.compactText}</p>
        </div>
        <ArrowUpRight
          className={`h-4 w-4 shrink-0 ${isAmber ? "text-amber-200" : "text-violet-200"}`}
          aria-hidden="true"
        />
      </a>
    </div>
  )
}

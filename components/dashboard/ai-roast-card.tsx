"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import {
  Check,
  Download,
  Film,
  Flame,
  Loader2,
  Lock,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Unlock,
} from "lucide-react"

import { Button } from "@/components/ui/button"
import { trackEvent } from "@/lib/analytics"
import type { Locale } from "@/lib/i18n"
import {
  getStoredPlusToken,
  requestRoastFull,
  requestRoastPreview,
} from "@/lib/recap-plus-client"
import { getRecapPlusCopy } from "@/lib/recap-plus-i18n"
import type {
  RoastFullResult,
  RoastPreviewResult,
  RoastSummaryInput,
  RoastTone,
} from "@/lib/roast-schema"

interface AiRoastCardProps {
  summary: RoastSummaryInput
  locale?: Locale
  isPlus: boolean
  onOpenPlusModal: (view?: "upgrade" | "restore") => void
  onVerdictReady?: (verdict: string) => void
  onApplyToReceipt?: (verdict: string) => void
  onJumpToVideo?: () => void
  onDownloadCsv?: () => void
}

const TONE_IDS: readonly RoastTone[] = ["savage", "therapist", "hype"]

export default function AiRoastCard({
  summary,
  locale = "en",
  isPlus,
  onOpenPlusModal,
  onVerdictReady,
  onApplyToReceipt,
  onJumpToVideo,
  onDownloadCsv,
}: AiRoastCardProps) {
  const plusCopy = getRecapPlusCopy(locale)
  const copy = plusCopy.roast
  const [preview, setPreview] = useState<RoastPreviewResult | null>(null)
  const [fullByTone, setFullByTone] = useState<Partial<Record<RoastTone, RoastFullResult>>>({})
  const [activeTone, setActiveTone] = useState<RoastTone>("savage")
  const [loadingPreview, setLoadingPreview] = useState(false)
  const [loadingFull, setLoadingFull] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const autoTriggeredFullRef = useRef(false)

  const activeFull = fullByTone[activeTone] ?? null
  const currentVerdict = activeFull?.verdict || preview?.verdict

  const handleGeneratePreview = async () => {
    setError(null)
    setLoadingPreview(true)
    trackEvent("ai_roast_preview_click", { platform: summary.platform, period: summary.periodLabel })
    try {
      const result = await requestRoastPreview(summary)
      setPreview(result)
      onVerdictReady?.(result.verdict)
      trackEvent("ai_roast_preview_success", { platform: summary.platform })
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not generate AI roast right now.")
    } finally {
      setLoadingPreview(false)
    }
  }

  const handleGenerateFull = useCallback(
    async (tone: RoastTone, force = false) => {
      if (!force && fullByTone[tone]) {
        setActiveTone(tone)
        onVerdictReady?.(fullByTone[tone]!.verdict)
        return
      }
      const token = getStoredPlusToken()
      if (!token) return
      setActiveTone(tone)
      setError(null)
      setLoadingFull(true)
      trackEvent("ai_roast_full_generate", { platform: summary.platform, tone })
      try {
        const result = await requestRoastFull(summary, tone, token)
        setFullByTone((prev) => ({ ...prev, [tone]: result }))
        onVerdictReady?.(result.verdict)
      } catch (err) {
        setError(err instanceof Error ? err.message : "Could not load full diagnosis.")
      } finally {
        setLoadingFull(false)
      }
    },
    [fullByTone, onVerdictReady, summary],
  )

  // Auto-load full savage diagnosis once if user already ran preview and then unlocked Plus
  useEffect(() => {
    if (isPlus && preview && !fullByTone.savage && !loadingFull && !autoTriggeredFullRef.current) {
      autoTriggeredFullRef.current = true
      void handleGenerateFull("savage")
    }
  }, [fullByTone.savage, handleGenerateFull, isPlus, loadingFull, preview])

  return (
    <section
      id="ai-roast-studio"
      aria-labelledby="ai-roast-title"
      className="scroll-mt-24 border-b border-white/[0.08] py-12 sm:py-14"
    >
      <div className="mb-6 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <span className="font-mono text-xs text-red-400">{copy.eyebrow}</span>
          <h2
            id="ai-roast-title"
            className="mt-2 text-2xl font-semibold tracking-[-0.03em] text-white sm:text-3xl"
          >
            {summary.platform === "spotify" ? copy.titleSpotify : copy.titleYoutube}
          </h2>
        </div>
        <p className="inline-flex items-center gap-1.5 text-xs text-zinc-400">
          <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-emerald-400" aria-hidden="true" />
          <span>{copy.privacyPill}</span>
        </p>
      </div>

      <div className="overflow-hidden rounded-3xl border border-white/[0.1] bg-gradient-to-br from-[#161116] via-[#111114] to-[#0d1114] p-5 shadow-2xl shadow-black/30 sm:p-7">
        {/* Top bar: status badge + trigger */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-red-400/25 bg-red-500/15 text-red-300">
              <Flame className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-sm font-semibold text-white">
                  {activeFull?.badge || preview?.badge || copy.defaultTitle}
                </span>
                {isPlus ? (
                  <span className="inline-flex items-center gap-1 rounded-full border border-emerald-400/30 bg-emerald-500/15 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-emerald-200">
                    <Unlock className="h-3 w-3" aria-hidden="true" />
                    {copy.plusActiveTag}
                  </span>
                ) : (
                  <span className="rounded-full border border-amber-400/30 bg-amber-400/10 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-amber-200">
                    {copy.freeTeaserTag}
                  </span>
                )}
              </div>
              <p className="mt-0.5 text-xs text-zinc-400">
                {copy.poweredBy.replace("{period}", summary.periodLabel)}
              </p>
            </div>
          </div>

          {!isPlus && !preview && (
            <Button
              type="button"
              onClick={() => void handleGeneratePreview()}
              disabled={loadingPreview}
              className="h-11 shrink-0 bg-red-500 font-semibold text-white hover:bg-red-400"
            >
              {loadingPreview ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
                  {copy.previewLoading}
                </>
              ) : (
                <>
                  <Flame className="mr-2 h-4 w-4" aria-hidden="true" />
                  {copy.previewCta}
                </>
              )}
            </Button>
          )}

          {isPlus && !activeFull && (
            <Button
              type="button"
              onClick={() => void handleGenerateFull(activeTone, true)}
              disabled={loadingFull}
              className="h-11 shrink-0 bg-emerald-500 font-semibold text-zinc-950 hover:bg-emerald-400"
            >
              {loadingFull ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
                  {copy.fullLoading}
                </>
              ) : (
                <>
                  <Sparkles className="mr-2 h-4 w-4" aria-hidden="true" />
                  {copy.fullCta}
                </>
              )}
            </Button>
          )}
        </div>

        {error && (
          <div role="alert" className="mt-4 rounded-xl border border-red-500/25 bg-red-500/10 px-4 py-3 text-xs text-red-200">
            {error}
          </div>
        )}

        {/* Free Preview Teaser */}
        {preview && !activeFull && (
          <div className="mt-6 space-y-3 rounded-2xl border border-red-400/20 bg-black/30 p-5">
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-red-300">
                {copy.freeTeaserPrefix} · {preview.badge}
              </span>
              <button
                type="button"
                onClick={() => void handleGeneratePreview()}
                disabled={loadingPreview}
                className="inline-flex items-center gap-1 text-xs text-zinc-400 transition-colors hover:text-white"
              >
                <RefreshCw className={`h-3 w-3 ${loadingPreview ? "animate-spin" : ""}`} aria-hidden="true" />
                <span>{copy.reroll}</span>
              </button>
            </div>
            <p className="text-base font-medium leading-7 text-white">“{preview.teaserLines[0]}”</p>
            <p className="text-sm leading-6 text-zinc-300">{preview.teaserLines[1]}</p>
            <p className="border-t border-white/[0.08] pt-3 font-mono text-xs text-amber-200">
              {copy.receiptStamp}: {preview.verdict}
            </p>
          </div>
        )}

        {/* Full Unlocked Diagnosis */}
        {isPlus && (
          <div className="mt-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 border-y border-white/[0.08] py-3">
              <div className="flex flex-wrap items-center gap-2">
                {TONE_IDS.map((toneId) => (
                  <button
                    key={toneId}
                    type="button"
                    disabled={loadingFull}
                    onClick={() => void handleGenerateFull(toneId)}
                    aria-pressed={activeTone === toneId}
                    className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                      activeTone === toneId
                        ? "border-red-400/50 bg-red-500/20 text-white"
                        : "border-white/10 bg-white/[0.03] text-zinc-400 hover:border-white/20 hover:text-white"
                    }`}
                  >
                    {copy.tones[toneId]}
                  </button>
                ))}
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {onJumpToVideo && (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={onJumpToVideo}
                    className="h-8 border-white/15 bg-white/[0.04] text-xs text-white hover:bg-white/10"
                  >
                    <Film className="mr-1.5 h-3.5 w-3.5 text-amber-300" aria-hidden="true" />
                    {copy.exportVideoBtn}
                  </Button>
                )}
                {currentVerdict && onApplyToReceipt && (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => onApplyToReceipt(currentVerdict)}
                    className="h-8 border-white/15 bg-white/[0.04] text-xs text-white hover:bg-white/10"
                  >
                    <Sparkles className="mr-1.5 h-3.5 w-3.5 text-amber-300" aria-hidden="true" />
                    {copy.stampReceiptBtn}
                  </Button>
                )}
                {onDownloadCsv && (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={onDownloadCsv}
                    className="h-8 border-white/15 bg-white/[0.04] text-xs text-white hover:bg-white/10"
                  >
                    <Download className="mr-1.5 h-3.5 w-3.5 text-emerald-300" aria-hidden="true" />
                    {copy.exportCsvBtn}
                  </Button>
                )}
              </div>
            </div>

            {loadingFull ? (
              <div className="flex items-center justify-center gap-3 rounded-2xl border border-white/10 bg-black/25 py-12 text-sm text-zinc-300">
                <Loader2 className="h-5 w-5 animate-spin text-red-300" aria-hidden="true" />
                <span>
                  {copy.writingFullPrefix} {copy.tones[activeTone]}…
                </span>
              </div>
            ) : activeFull ? (
              <div className="space-y-5">
                <div>
                  <h3 className="text-xl font-bold tracking-tight text-white sm:text-2xl">
                    {activeFull.headline}
                  </h3>
                  <p className="mt-2 font-mono text-xs text-amber-200">
                    VERDICT: “{activeFull.verdict}”
                  </p>
                </div>
                <div className="grid gap-3.5 sm:grid-cols-2">
                  {activeFull.sections.map((section, idx) => (
                    <article
                      key={`${section.title}-${idx}`}
                      className="rounded-2xl border border-white/[0.08] bg-white/[0.03] p-4 sm:p-5"
                    >
                      <p className="font-mono text-[11px] text-red-300">0{idx + 1}</p>
                      <h4 className="mt-1.5 text-base font-semibold text-white">{section.title}</h4>
                      <p className="mt-2 text-sm leading-6 text-zinc-300">{section.body}</p>
                    </article>
                  ))}
                </div>
                <div className="rounded-2xl border border-emerald-400/20 bg-emerald-500/[0.07] p-4">
                  <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.15em] text-emerald-300">
                    {copy.prescriptionTitle}
                  </p>
                  <p className="mt-1.5 text-sm leading-6 text-zinc-100">{activeFull.prescription2027}</p>
                </div>
              </div>
            ) : null}
          </div>
        )}

        {/* Paywall Upgrade Strip when not yet Plus */}
        {!isPlus && (
          <div className="mt-6 rounded-2xl border border-amber-400/25 bg-gradient-to-br from-amber-500/[0.09] via-zinc-950/85 to-red-500/[0.08] p-5">
            <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
              <div className="space-y-3">
                <div className="inline-flex items-center gap-1.5 rounded-full border border-amber-300/30 bg-amber-400/15 px-2.5 py-0.5 text-xs font-semibold text-amber-200">
                  <Lock className="h-3 w-3" aria-hidden="true" />
                  {copy.upgradePill}
                </div>
                <ul className="space-y-1.5 text-xs leading-5 text-zinc-300 sm:text-sm">
                  {plusCopy.perks.map((perk) => (
                    <li key={perk} className="flex items-start gap-2">
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" aria-hidden="true" />
                      <span>{perk}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="flex shrink-0 flex-col gap-2 sm:min-w-[240px]">
                <Button
                  type="button"
                  onClick={() => onOpenPlusModal("upgrade")}
                  className="h-11 w-full bg-amber-300 font-semibold text-zinc-950 hover:bg-amber-200"
                >
                  <Lock className="mr-2 h-4 w-4" aria-hidden="true" />
                  {copy.upgradeCta}
                </Button>

                <button
                  type="button"
                  onClick={() => onOpenPlusModal("restore")}
                  className="text-center text-xs font-medium text-amber-200/90 underline decoration-amber-300/35 underline-offset-4 transition-colors hover:text-amber-100"
                >
                  {copy.restoreLink}
                </button>

                <p className="text-center text-[11px] text-zinc-500">{copy.browserSavedNote}</p>
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  )
}

"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import {
  Check,
  CheckCircle2,
  Download,
  ExternalLink,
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
import { RECAP_PLUS_AMOUNT_CENTS, RECAP_PLUS_PRICE_LABEL } from "@/lib/recap-plus-config"
import {
  getPendingCheckout,
  getStoredPlusToken,
  requestRoastFull,
  requestRoastPreview,
  savePendingCheckout,
  startRecapPlusCheckout,
  verifyRecapPlusCheckout,
} from "@/lib/recap-plus-client"
import type {
  RoastFullResult,
  RoastPreviewResult,
  RoastSummaryInput,
  RoastTone,
} from "@/lib/roast-schema"

interface AiRoastCardProps {
  summary: RoastSummaryInput
  returnPath: string
  isPlus: boolean
  onPlusUnlocked: (token: string) => void
  onBeforeCheckout?: () => Promise<void>
  onVerdictReady?: (verdict: string) => void
  onApplyToReceipt?: (verdict: string) => void
  onDownloadCsv?: () => void
}

const TONES: ReadonlyArray<{ id: RoastTone; label: string; blurb: string }> = [
  { id: "savage", label: "Savage Roast", blurb: "Brutally honest" },
  { id: "therapist", label: "Therapist", blurb: "Comfort-loop audit" },
  { id: "hype", label: "Awards Hype", blurb: "Late-night tribute" },
]

const PLUS_PERKS = [
  "Full 4-chapter AI diagnosis in 3 switchable tones (Savage, Therapist, Awards Hype)",
  "3 animated 9:16 Story Recap video templates (Editorial, Receipt Roll, Neon Kinetic — silent for your own Reels/TikTok audio, with optional YouTube thumbnails)",
  "Thermal Receipt share card template with your AI verdict stamp + Hide Watermark toggle",
  "Dual CSV exports: Summary Rankings + Full Cleaned History CSV (ads stripped, Excel/Notion ready) across YouTube & Spotify",
] as const

export default function AiRoastCard({
  summary,
  returnPath,
  isPlus,
  onPlusUnlocked,
  onBeforeCheckout,
  onVerdictReady,
  onApplyToReceipt,
  onDownloadCsv,
}: AiRoastCardProps) {
  const [preview, setPreview] = useState<RoastPreviewResult | null>(null)
  const [fullByTone, setFullByTone] = useState<Partial<Record<RoastTone, RoastFullResult>>>({})
  const [activeTone, setActiveTone] = useState<RoastTone>("savage")
  const [loadingPreview, setLoadingPreview] = useState(false)
  const [loadingFull, setLoadingFull] = useState(false)
  const [checkoutBusy, setCheckoutBusy] = useState(false)
  const [verifyingPayment, setVerifyingPayment] = useState(false)
  const [pendingSessionId, setPendingSessionId] = useState<string | null>(null)
  const [pendingCheckoutUrl, setPendingCheckoutUrl] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [statusMessage, setStatusMessage] = useState<string | null>(null)
  const verifyingRef = useRef(false)

  const activeFull = fullByTone[activeTone] ?? null
  const currentVerdict = activeFull?.verdict || preview?.verdict

  const checkPendingSession = useCallback(
    async (target: string | { sessionId?: string; orderNo?: string }, silent = false) => {
      if (verifyingRef.current) return
      verifyingRef.current = true
      if (!silent) {
        setVerifyingPayment(true)
        setError(null)
      }
      try {
        const result = await verifyRecapPlusCheckout(target)
        if (result.unlocked && result.token) {
          setPendingSessionId(null)
          setPendingCheckoutUrl(null)
          setStatusMessage("Recap Plus unlocked! Generating your full AI diagnosis…")
          trackEvent("recap_plus_unlocked", { platform: summary.platform })
          if (typeof window !== "undefined") {
            const url = new URL(window.location.href)
            if (url.searchParams.has("checkout") || url.searchParams.has("order_no")) {
              url.searchParams.delete("checkout")
              url.searchParams.delete("order_no")
              window.history.replaceState({}, "", url.pathname + url.search + url.hash)
            }
          }
          onPlusUnlocked(result.token)
        } else if (!silent) {
          setStatusMessage(`Payment is currently "${result.status ?? "pending"}". Complete checkout, then click Verify again.`)
        }
      } catch (err) {
        if (!silent) {
          setError(err instanceof Error ? err.message : "Could not verify payment right now.")
        }
      } finally {
        verifyingRef.current = false
        if (!silent) setVerifyingPayment(false)
      }
    },
    [onPlusUnlocked, summary.platform],
  )

  // Auto-verify when returning from Anyway checkout (redirect or focus back from checkout tab)
  useEffect(() => {
    if (isPlus) return
    const pending = getPendingCheckout()
    const params = typeof window !== "undefined" ? new URLSearchParams(window.location.search) : null
    const returnedOrderNo = params?.get("checkout") === "success" ? params.get("order_no") : null

    if (pending) {
      setPendingSessionId(pending.sessionId)
      void checkPendingSession(pending.sessionId, true)
    } else if (returnedOrderNo) {
      void checkPendingSession({ orderNo: returnedOrderNo }, true)
    }

    const onFocus = () => {
      const latest = getPendingCheckout()
      if (latest) void checkPendingSession(latest.sessionId, true)
    }
    window.addEventListener("focus", onFocus)
    return () => window.removeEventListener("focus", onFocus)
  }, [checkPendingSession, isPlus])

  const handleGeneratePreview = async () => {
    setError(null)
    setStatusMessage(null)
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
        setStatusMessage(null)
      } catch (err) {
        setError(err instanceof Error ? err.message : "Could not load full diagnosis.")
      } finally {
        setLoadingFull(false)
      }
    },
    [fullByTone, onVerdictReady, summary],
  )

  // Auto-load full savage diagnosis immediately once Plus unlocks
  useEffect(() => {
    if (isPlus && !fullByTone.savage && !loadingFull && (preview || statusMessage)) {
      void handleGenerateFull("savage")
    }
  }, [fullByTone.savage, handleGenerateFull, isPlus, loadingFull, preview, statusMessage])

  const handleStartCheckout = async () => {
    setError(null)
    setStatusMessage(null)
    setCheckoutBusy(true)
    trackEvent("recap_plus_checkout_start", { platform: summary.platform, price_cents: RECAP_PLUS_AMOUNT_CENTS })
    try {
      await onBeforeCheckout?.()
      const checkout = await startRecapPlusCheckout({
        platform: summary.platform,
        returnPath,
      })
      savePendingCheckout({
        sessionId: checkout.sessionId,
        platform: summary.platform,
        createdAt: Date.now(),
      })
      setPendingSessionId(checkout.sessionId)
      setPendingCheckoutUrl(checkout.checkoutUrl)

      if (checkout.mode === "redirect") {
        window.location.assign(checkout.checkoutUrl)
      } else {
        window.open(checkout.checkoutUrl, "_blank", "noopener,noreferrer")
        setStatusMessage("Checkout opened in a new tab. Once paid, click 'I finished paying — Verify & Unlock' below.")
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not launch checkout.")
    } finally {
      setCheckoutBusy(false)
    }
  }

  return (
    <section
      id="ai-roast-studio"
      aria-labelledby="ai-roast-title"
      className="scroll-mt-24 border-b border-white/[0.08] py-12 sm:py-14"
    >
      <div className="mb-6 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <span className="font-mono text-xs text-red-400">AI ROAST · RECAP PLUS</span>
          <h2
            id="ai-roast-title"
            className="mt-2 text-2xl font-semibold tracking-[-0.03em] text-white sm:text-3xl"
          >
            Let AI roast your {summary.platform === "spotify" ? "listening" : "watching"} habits
          </h2>
        </div>
        <p className="inline-flex items-center gap-1.5 text-xs text-zinc-400">
          <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-emerald-400" aria-hidden="true" />
          <span>Opt-in only · sends anonymized top-12 stats, never your file</span>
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
                  {activeFull?.badge || preview?.badge || "Personalized AI Roast & Diagnosis"}
                </span>
                {isPlus ? (
                  <span className="inline-flex items-center gap-1 rounded-full border border-emerald-400/30 bg-emerald-500/15 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-emerald-200">
                    <Unlock className="h-3 w-3" aria-hidden="true" />
                    RECAP PLUS ACTIVE
                  </span>
                ) : (
                  <span className="rounded-full border border-amber-400/30 bg-amber-400/10 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-amber-200">
                    FREE 2-LINE TEASER
                  </span>
                )}
              </div>
              <p className="mt-0.5 text-xs text-zinc-400">
                Powered by Gemini 3 Flash · Built from your {summary.periodLabel} top creators, repeats, and peak hour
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
                  Roasting your history…
                </>
              ) : (
                <>
                  <Flame className="mr-2 h-4 w-4" aria-hidden="true" />
                  Roast my history (Free preview)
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
                  Generating diagnosis…
                </>
              ) : (
                <>
                  <Sparkles className="mr-2 h-4 w-4" aria-hidden="true" />
                  Generate full AI diagnosis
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

        {statusMessage && (
          <div role="status" className="mt-4 rounded-xl border border-amber-400/25 bg-amber-400/10 px-4 py-3 text-xs text-amber-100">
            {statusMessage}
          </div>
        )}

        {/* Free Preview Teaser */}
        {preview && !activeFull && (
          <div className="mt-6 space-y-3 rounded-2xl border border-red-400/20 bg-black/30 p-5">
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-red-300">
                Free Teaser · {preview.badge}
              </span>
              <button
                type="button"
                onClick={() => void handleGeneratePreview()}
                disabled={loadingPreview}
                className="inline-flex items-center gap-1 text-xs text-zinc-400 transition-colors hover:text-white"
              >
                <RefreshCw className={`h-3 w-3 ${loadingPreview ? "animate-spin" : ""}`} aria-hidden="true" />
                <span>Re-roll</span>
              </button>
            </div>
            <p className="text-base font-medium leading-7 text-white">“{preview.teaserLines[0]}”</p>
            <p className="text-sm leading-6 text-zinc-300">{preview.teaserLines[1]}</p>
            <p className="border-t border-white/[0.08] pt-3 font-mono text-xs text-amber-200">
              RECEIPT STAMP: {preview.verdict}
            </p>
          </div>
        )}

        {/* Full Unlocked Diagnosis */}
        {isPlus && (
          <div className="mt-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 border-y border-white/[0.08] py-3">
              <div className="flex flex-wrap items-center gap-2">
                {TONES.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    disabled={loadingFull}
                    onClick={() => void handleGenerateFull(item.id)}
                    aria-pressed={activeTone === item.id}
                    className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                      activeTone === item.id
                        ? "border-red-400/50 bg-red-500/20 text-white"
                        : "border-white/10 bg-white/[0.03] text-zinc-400 hover:border-white/20 hover:text-white"
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {currentVerdict && onApplyToReceipt && (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => onApplyToReceipt(currentVerdict)}
                    className="h-8 border-white/15 bg-white/[0.04] text-xs text-white hover:bg-white/10"
                  >
                    <Sparkles className="mr-1.5 h-3.5 w-3.5 text-amber-300" aria-hidden="true" />
                    Stamp on Receipt card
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
                    Export CSV
                  </Button>
                )}
              </div>
            </div>

            {loadingFull ? (
              <div className="flex items-center justify-center gap-3 rounded-2xl border border-white/10 bg-black/25 py-12 text-sm text-zinc-300">
                <Loader2 className="h-5 w-5 animate-spin text-red-300" aria-hidden="true" />
                <span>Writing your full {TONES.find((t) => t.id === activeTone)?.label} diagnosis…</span>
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
                    2027 Prescription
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
                  Recap Plus Pass · {RECAP_PLUS_PRICE_LABEL} one-time (YouTube &amp; Spotify, no subscription)
                </div>
                <ul className="space-y-1.5 text-xs leading-5 text-zinc-300 sm:text-sm">
                  {PLUS_PERKS.map((perk) => (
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
                  onClick={() => void handleStartCheckout()}
                  disabled={checkoutBusy}
                  className="h-11 w-full bg-amber-300 font-semibold text-zinc-950 hover:bg-amber-200"
                >
                  {checkoutBusy ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
                      Preparing checkout…
                    </>
                  ) : (
                    <>
                      Unlock Recap Plus — {RECAP_PLUS_PRICE_LABEL}
                      <ExternalLink className="ml-2 h-4 w-4" aria-hidden="true" />
                    </>
                  )}
                </Button>

                {pendingSessionId && (
                  <div className="flex flex-col gap-1.5">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={verifyingPayment}
                      onClick={() => void checkPendingSession(pendingSessionId, false)}
                      className="h-9 w-full border-emerald-400/35 bg-emerald-500/10 text-xs font-semibold text-emerald-200 hover:bg-emerald-500/20"
                    >
                      {verifyingPayment ? (
                        <>
                          <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                          Checking payment…
                        </>
                      ) : (
                        <>
                          <CheckCircle2 className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
                          I finished paying — Verify &amp; Unlock
                        </>
                      )}
                    </Button>
                    {pendingCheckoutUrl && (
                      <a
                        href={pendingCheckoutUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-center text-[11px] text-zinc-400 underline underline-offset-4 hover:text-white"
                      >
                        Re-open checkout tab
                      </a>
                    )}
                  </div>
                )}

                <p className="text-center text-[11px] text-zinc-500">
                  Instant unlock · your dashboard stays saved in this browser
                </p>
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  )
}

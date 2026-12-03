"use client"

import { useCallback, useEffect, useMemo, useRef, useState } from "react"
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

function buildLockedChapterLeads(summary: RoastSummaryInput): [
  { visible: string; blurred: string },
  { visible: string; blurred: string },
  { visible: string; blurred: string },
  { visible: string; blurred: string },
] {
  const topCreator = summary.topCreators[0]?.name || (summary.platform === "spotify" ? "your #1 artist" : "your #1 channel")
  const topCreatorMetric = summary.topCreators[0]?.metric || `${summary.totalEvents.toLocaleString("en-US")} plays`
  const topRepeat = summary.topRepeats[0]?.title || "your comfort replay"
  const topRepeatPlays = summary.topRepeats[0]?.plays ?? 3
  const peakHour = summary.peakHourLabel || "10:00 PM"
  const streak = summary.longestStreak ?? 0

  return [
    {
      visible: `${topCreator} (${topCreatorMetric}) isn't just a favorite —`,
      blurred:
        "it's the emotional load-bearing wall holding your entire algorithm together whenever decision fatigue hits.",
    },
    {
      visible: `Peaking around ${peakHour} on ${summary.favoriteDay || "weekends"} tells us`,
      blurred:
        "your circadian rhythm has officially surrendered to one-more-episode negotiations and late-night comfort loops.",
    },
    {
      visible: `Coming back to “${topRepeat.slice(0, 48)}” ${topRepeatPlays}× proves`,
      blurred:
        "you don't actually want novelty — you want predictable dopamine delivered on cue by a familiar voice.",
    },
    {
      visible:
        streak > 1
          ? `After a ${streak}-day unbroken streak, your 2027 reset starts with`
          : `At ${summary.dailyAverage ?? 1} per active day, your 2027 reset starts with`,
      blurred:
        "one ruthless queue rule after midnight, two wildcard creators outside your comfort zone, and a grass-touching quota.",
    },
  ]
}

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
  const sectionRef = useRef<HTMLElement | null>(null)
  const [preview, setPreview] = useState<RoastPreviewResult | null>(null)
  const [fullByTone, setFullByTone] = useState<Partial<Record<RoastTone, RoastFullResult>>>({})
  const [activeTone, setActiveTone] = useState<RoastTone>("savage")
  const [loadingPreview, setLoadingPreview] = useState(false)
  const [loadingFull, setLoadingFull] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const autoTriggeredPreviewRef = useRef(false)
  const autoTriggeredFullRef = useRef(false)

  const activeFull = fullByTone[activeTone] ?? null
  const currentVerdict = activeFull?.verdict || preview?.verdict
  const chapterLeads = useMemo(() => buildLockedChapterLeads(summary), [summary])

  const runPreview = useCallback(
    async (trigger: "auto" | "click") => {
      setError(null)
      setLoadingPreview(true)
      trackEvent(trigger === "auto" ? "ai_roast_preview_auto" : "ai_roast_preview_click", {
        platform: summary.platform,
        period: summary.periodLabel,
      })
      try {
        const result = await requestRoastPreview(summary)
        setPreview(result)
        onVerdictReady?.(result.verdict)
        trackEvent("ai_roast_preview_success", {
          platform: summary.platform,
          trigger,
        })
      } catch (err) {
        if (trigger === "click") {
          setError(err instanceof Error ? err.message : "Could not generate AI roast right now.")
        }
      } finally {
        setLoadingPreview(false)
      }
    },
    [onVerdictReady, summary],
  )

  // Auto-generate the free 2-line Savage Teaser once when the card scrolls near the viewport
  useEffect(() => {
    if (isPlus || preview || loadingPreview || autoTriggeredPreviewRef.current) return
    const node = sectionRef.current
    if (!node || typeof IntersectionObserver === "undefined") return

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting) && !autoTriggeredPreviewRef.current) {
          autoTriggeredPreviewRef.current = true
          observer.disconnect()
          void runPreview("auto")
        }
      },
      { rootMargin: "240px 0px" },
    )

    observer.observe(node)
    return () => observer.disconnect()
  }, [isPlus, loadingPreview, preview, runPreview])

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

  // Auto-load full savage diagnosis once when user unlocks Plus
  useEffect(() => {
    if (isPlus && !fullByTone.savage && !loadingFull && !autoTriggeredFullRef.current) {
      autoTriggeredFullRef.current = true
      void handleGenerateFull("savage")
    }
  }, [fullByTone.savage, handleGenerateFull, isPlus, loadingFull])

  const openUpgradeFromGate = (feature: string) => {
    trackEvent("recap_plus_gate_click", {
      platform: summary.platform,
      feature,
    })
    onOpenPlusModal("upgrade")
  }

  return (
    <section
      ref={sectionRef}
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
        {/* Top bar: status badge + manual fallback trigger if not yet loaded */}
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
              onClick={() => void runPreview("click")}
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

        {/* Free Loading Skeleton when auto-generating */}
        {!isPlus && loadingPreview && !preview && (
          <div
            aria-live="polite"
            className="mt-6 flex items-center gap-3 rounded-2xl border border-red-400/20 bg-black/30 p-5 text-sm text-zinc-300"
          >
            <Loader2 className="h-4 w-4 shrink-0 animate-spin text-red-300" aria-hidden="true" />
            <span>{copy.previewLoading}</span>
          </div>
        )}

        {/* Free 2-Line Savage Teaser (no free re-roll) */}
        {!isPlus && preview && (
          <div className="mt-6 space-y-3 rounded-2xl border border-red-400/25 bg-black/35 p-5">
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-red-300">
                {copy.freeTeaserPrefix} · {preview.badge}
              </span>
            </div>
            <p className="text-base font-medium leading-7 text-white">“{preview.teaserLines[0]}”</p>
            <p className="text-sm leading-6 text-zinc-300">{preview.teaserLines[1]}</p>
            <p className="border-t border-white/[0.08] pt-3 font-mono text-xs text-amber-200">
              {copy.receiptStamp}: {preview.verdict}
            </p>
          </div>
        )}

        {/* Curiosity-Gap Locked Tones + 4 Semi-Blurred Chapters when not yet Plus */}
        {!isPlus && (
          <div className="mt-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.08] pt-4">
              <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-zinc-400">
                {copy.lockedChaptersTitle}
              </span>
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="inline-flex items-center gap-1.5 rounded-lg border border-red-400/40 bg-red-500/15 px-2.5 py-1 text-xs font-medium text-white">
                  <Flame className="h-3 w-3 text-red-300" aria-hidden="true" />
                  {copy.tones.savage}
                </span>
                {(["therapist", "hype"] as const).map((lockedTone) => (
                  <button
                    key={lockedTone}
                    type="button"
                    onClick={() => openUpgradeFromGate(`ai_roast_tone_${lockedTone}`)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-amber-300/25 bg-amber-400/[0.07] px-2.5 py-1 text-xs font-medium text-amber-100 transition-colors hover:border-amber-300/50 hover:bg-amber-400/15"
                  >
                    <Lock className="h-3 w-3 text-amber-300" aria-hidden="true" />
                    <span>{copy.tones[lockedTone]}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="relative">
              <div className="grid gap-3 sm:grid-cols-2">
                {copy.chapterPreviewTitles.map((chapterTitle, idx) => {
                  const lead = chapterLeads[idx]
                  return (
                    <button
                      key={chapterTitle}
                      type="button"
                      onClick={() => openUpgradeFromGate(`ai_roast_chapter_${idx + 1}`)}
                      className="group relative overflow-hidden rounded-2xl border border-white/[0.08] bg-white/[0.025] p-4 text-left transition-colors hover:border-amber-300/35 hover:bg-amber-400/[0.05] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-[11px] font-semibold text-red-300">0{idx + 1}</span>
                        <span className="inline-flex items-center gap-1 rounded-full border border-amber-300/25 bg-amber-400/10 px-2 py-0.5 font-mono text-[10px] font-semibold text-amber-200 transition-colors group-hover:bg-amber-400/20">
                          <Lock className="h-2.5 w-2.5" aria-hidden="true" />
                          Plus
                        </span>
                      </div>
                      <h3 className="mt-1.5 text-sm font-semibold text-white">{chapterTitle}</h3>
                      <p className="mt-1.5 text-xs leading-5 text-zinc-300">
                        <span>{lead.visible} </span>
                        <span
                          aria-hidden="true"
                          inert
                          className="select-none text-zinc-400 blur-[4.5px]"
                        >
                          {lead.blurred}
                        </span>
                      </p>
                    </button>
                  )
                })}
              </div>
            </div>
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
                {activeFull && (
                  <button
                    type="button"
                    disabled={loadingFull}
                    onClick={() => void handleGenerateFull(activeTone, true)}
                    className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/[0.03] px-2.5 py-1.5 text-xs text-zinc-400 transition-colors hover:border-white/20 hover:text-white"
                  >
                    <RefreshCw className={`h-3 w-3 ${loadingFull ? "animate-spin" : ""}`} aria-hidden="true" />
                    <span>{copy.reroll}</span>
                  </button>
                )}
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

              <div className="flex shrink-0 flex-col gap-2 sm:min-w-[250px]">
                <Button
                  type="button"
                  onClick={() => openUpgradeFromGate("ai_roast_upgrade_cta")}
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

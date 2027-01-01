"use client"

import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react"
import {
  Check,
  CheckCircle2,
  Film,
  FileSpreadsheet,
  Flame,
  Image as ImageIcon,
  Info,
  KeyRound,
  Loader2,
  Lock,
  Mail,
  ShieldCheck,
  Sparkles,
  Unlock,
  Upload,
  X,
} from "lucide-react"

import { Button } from "@/components/ui/button"
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp"
import { bucketDurationMs, trackEvent } from "@/lib/analytics"
import type { Locale } from "@/lib/i18n"
import {
  classifyRoastError,
  cleanCheckoutCallbackUrl,
  clearReturnedCheckoutCallback,
  decodePlusTokenMeta,
  getPendingCheckout,
  getStoredPlusToken,
  requestPassRestoreCode,
  savePendingCheckout,
  startRecapPlusCheckout,
  type RecapPlusPlatform,
  verifyPassRestoreCode,
  verifyRecapPlusCheckout,
} from "@/lib/recap-plus-client"
import { RECAP_PLUS_AMOUNT_CENTS } from "@/lib/recap-plus-config"
import { getRecapPlusCopy, type PlusFeatureSource, type PlusPreviewRankItem } from "@/lib/recap-plus-i18n"

export type RecapPlusModalView = "upgrade" | "restore" | "status"

interface RecapPlusModalProps {
  open: boolean
  onClose: () => void
  platform: RecapPlusPlatform
  returnPath: string
  locale?: Locale
  isPlus: boolean
  isSample?: boolean
  initialView?: RecapPlusModalView
  sourceFeature?: PlusFeatureSource
  previewCardUrl?: string | null
  previewItems?: readonly PlusPreviewRankItem[] | null
  contextHighlight?: string | null
  onContinueFreeDownload?: (() => void) | null
  onUploadOwnHistory?: (() => void) | null
  onBeforeCheckout?: () => Promise<void>
  onUnlocked?: () => void
  onJumpSection?: (section: "ai_roast" | "video" | "dna" | "csv") => void
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function formatExpiry(epochSeconds: number, locale: Locale): string {
  const intlLocale =
    locale === "de" ? "de-DE" : locale === "fr" ? "fr-FR" : locale === "es" ? "es-ES" : locale === "ja" ? "ja-JP" : "en-US"
  return new Intl.DateTimeFormat(intlLocale, {
    year: "numeric",
    month: "short",
    day: "numeric",
  }).format(new Date(epochSeconds * 1000))
}

export default function RecapPlusModal({
  open,
  onClose,
  platform,
  returnPath,
  locale = "en",
  isPlus,
  isSample = false,
  initialView = "upgrade",
  sourceFeature = "general",
  previewCardUrl = null,
  previewItems = null,
  contextHighlight = null,
  onContinueFreeDownload = null,
  onUploadOwnHistory = null,
  onBeforeCheckout,
  onUnlocked,
  onJumpSection,
}: RecapPlusModalProps) {
  const copy = getRecapPlusCopy(locale).modal
  const dialogRef = useRef<HTMLDialogElement | null>(null)
  const sampleUploadButtonRef = useRef<HTMLButtonElement | null>(null)
  const openedAtRef = useRef<number>(0)
  const titleId = useId()
  const sampleNoticeId = useId()
  const restoreEmailId = useId()
  const restoreHintId = useId()
  const verifyingRef = useRef(false)

  const [view, setView] = useState<RecapPlusModalView>(isPlus ? "status" : initialView)
  const [checkoutBusy, setCheckoutBusy] = useState(false)
  const [verifyingPayment, setVerifyingPayment] = useState(false)
  const [pendingSessionId, setPendingSessionId] = useState<string | null>(null)
  const [pendingOrderNo, setPendingOrderNo] = useState<string | null>(null)
  const [pendingCheckoutUrl, setPendingCheckoutUrl] = useState<string | null>(null)

  const [restoreEmail, setRestoreEmail] = useState("")
  const [restoreCode, setRestoreCode] = useState("")
  const [restoreStep, setRestoreStep] = useState<"email" | "code">("email")
  const [restoreBusy, setRestoreBusy] = useState(false)

  const [error, setError] = useState<string | null>(null)
  const [statusMessage, setStatusMessage] = useState<string | null>(null)

  const passMeta = useMemo(() => {
    if (!isPlus) return null
    return decodePlusTokenMeta(getStoredPlusToken())
  }, [isPlus])

  const hasVisualPreview = Boolean(previewCardUrl || (previewItems && previewItems.length > 0))

  // Sync dialog open/close and view selection
  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return

    if (open) {
      setError(null)
      setStatusMessage(null)
      setView(isPlus ? "status" : initialView)
      if (!dialog.open) {
        openedAtRef.current = Date.now()
        dialog.showModal()
        if (isSample && !isPlus && initialView === "upgrade") {
          sampleUploadButtonRef.current?.focus()
        }
        trackEvent("recap_plus_modal_open", {
          platform,
          source: sourceFeature,
          view: isPlus ? "status" : initialView,
          has_preview: String(hasVisualPreview),
          has_context: String(Boolean(contextHighlight)),
          is_sample: Boolean(isSample),
        })
      }
    } else if (dialog.open) {
      dialog.close()
    }
  }, [contextHighlight, hasVisualPreview, initialView, isPlus, isSample, open, platform, sourceFeature])

  // Native close listener + Safari light-dismiss fallback (Modern Web Guidance)
  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return

    const handleClose = () => {
      dialog.returnValue = ""
      if (openedAtRef.current > 0) {
        trackEvent("recap_plus_modal_close", {
          platform,
          source: sourceFeature,
          view,
          dwell_bucket: bucketDurationMs(Date.now() - openedAtRef.current),
          is_sample: Boolean(isSample),
        })
        openedAtRef.current = 0
      }
      onClose()
    }
    dialog.addEventListener("close", handleClose)

    let removeFallback: (() => void) | undefined
    if (!("closedBy" in HTMLDialogElement.prototype)) {
      const outside = (e: PointerEvent) => {
        const rect = dialog.getBoundingClientRect()
        return e.clientX < rect.left || e.clientX > rect.right || e.clientY < rect.top || e.clientY > rect.bottom
      }
      let pressedOutside = false
      const onPointerDown = (e: PointerEvent) => {
        pressedOutside = outside(e)
      }
      const onPointerUp = (e: PointerEvent) => {
        if (pressedOutside && outside(e) && dialog.open) {
          dialog.close()
        }
      }
      dialog.addEventListener("pointerdown", onPointerDown)
      dialog.addEventListener("pointerup", onPointerUp)
      removeFallback = () => {
        dialog.removeEventListener("pointerdown", onPointerDown)
        dialog.removeEventListener("pointerup", onPointerUp)
      }
    }

    return () => {
      dialog.removeEventListener("close", handleClose)
      removeFallback?.()
    }
  }, [isSample, onClose, platform, sourceFeature, view])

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
          setPendingOrderNo(null)
          setPendingCheckoutUrl(null)
          setStatusMessage(copy.unlockedSuccess)
          cleanCheckoutCallbackUrl()
          clearReturnedCheckoutCallback()
          trackEvent("recap_plus_unlocked", { platform, is_sample: Boolean(isSample) })
          onUnlocked?.()
          setView("status")
        } else if (!silent) {
          setStatusMessage(
            `Payment is currently "${result.status ?? "pending"}". Complete checkout, then click Verify again.`,
          )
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
    [copy.unlockedSuccess, isSample, onUnlocked, platform, setError, setStatusMessage, setView],
  )

  // Auto-verify returning checkout or track cancelled return even before modal opens
  useEffect(() => {
    const returned = cleanCheckoutCallbackUrl()
    if (isPlus) {
      clearReturnedCheckoutCallback()
      return
    }
    const pending = getPendingCheckout()
    const returnedOrderNo = returned?.state === "success" ? returned.orderNo ?? null : null

    if (returned?.state === "cancelled") {
      clearReturnedCheckoutCallback()
      trackEvent("recap_plus_checkout_cancelled", { platform })
      setStatusMessage(copy.cancelledNotice)
    }

    if (pending) {
      setPendingSessionId(pending.sessionId)
      setPendingOrderNo(pending.orderNo ?? returnedOrderNo ?? null)
      void checkPendingSession(
        { sessionId: pending.sessionId, orderNo: pending.orderNo ?? returnedOrderNo ?? undefined },
        true,
      )
    } else if (returnedOrderNo) {
      setPendingOrderNo(returnedOrderNo)
      void checkPendingSession({ orderNo: returnedOrderNo }, true)
    }

    const onFocus = () => {
      const latest = getPendingCheckout()
      if (latest) {
        void checkPendingSession({ sessionId: latest.sessionId, orderNo: latest.orderNo }, true)
      }
    }
    window.addEventListener("focus", onFocus)
    return () => window.removeEventListener("focus", onFocus)
  }, [checkPendingSession, copy.cancelledNotice, isPlus, platform])

  const handleInstantCheckout = async () => {
    if (checkoutBusy) return
    setError(null)
    setStatusMessage(null)
    setCheckoutBusy(true)
    trackEvent("recap_plus_checkout_start", {
      platform,
      source: sourceFeature,
      price_cents: RECAP_PLUS_AMOUNT_CENTS,
      has_preview: String(hasVisualPreview),
      has_context: String(Boolean(contextHighlight)),
      is_sample: Boolean(isSample),
    })

    try {
      await onBeforeCheckout?.()
      const checkout = await startRecapPlusCheckout({
        platform,
        returnPath,
        locale,
      })
      savePendingCheckout({
        sessionId: checkout.sessionId,
        orderNo: checkout.orderNo,
        platform,
        createdAt: Date.now(),
      })
      setPendingSessionId(checkout.sessionId)
      setPendingOrderNo(checkout.orderNo ?? null)
      setPendingCheckoutUrl(checkout.checkoutUrl)

      if (checkout.mode === "redirect") {
        window.location.assign(checkout.checkoutUrl)
      } else {
        window.open(checkout.checkoutUrl, "_blank", "noopener,noreferrer")
        setStatusMessage(copy.popupHint)
      }
    } catch (err) {
      trackEvent("recap_plus_checkout_error", {
        platform,
        source: sourceFeature,
        is_sample: Boolean(isSample),
      })
      setError(err instanceof Error ? err.message : "Could not start checkout.")
    } finally {
      setCheckoutBusy(false)
    }
  }

  const handleSendRestoreCode = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const trimmed = restoreEmail.trim()
    if (!EMAIL_PATTERN.test(trimmed)) {
      setError(copy.emailError)
      return
    }
    setError(null)
    setStatusMessage(null)
    setRestoreBusy(true)
    trackEvent("recap_plus_restore_request", { platform })
    try {
      await requestPassRestoreCode(trimmed)
      setRestoreStep("code")
      setStatusMessage(copy.codeSentNotice)
    } catch (err) {
      const errMeta = classifyRoastError(err)
      trackEvent("recap_plus_restore_error", {
        platform,
        step: "request",
        error_kind: errMeta.errorKind,
        http_status: errMeta.httpStatus,
      })
      setError(err instanceof Error ? err.message : "Could not send verification code.")
    } finally {
      setRestoreBusy(false)
    }
  }

  const handleVerifyRestoreCode = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const cleanCode = restoreCode.replace(/\D/g, "")
    if (cleanCode.length !== 6) {
      setError(copy.otpHint)
      return
    }
    setError(null)
    setStatusMessage(null)
    setRestoreBusy(true)
    try {
      await verifyPassRestoreCode(restoreEmail.trim(), cleanCode)
      trackEvent("recap_plus_restore_success", { platform })
      setStatusMessage(copy.restoredSuccess)
      setRestoreCode("")
      onUnlocked?.()
      setView("status")
    } catch (err) {
      const errMeta = classifyRoastError(err)
      trackEvent("recap_plus_restore_error", {
        platform,
        step: "verify",
        error_kind: errMeta.errorKind,
        http_status: errMeta.httpStatus,
      })
      setError(err instanceof Error ? err.message : "Could not verify code.")
    } finally {
      setRestoreBusy(false)
    }
  }

  const closeDialog = () => {
    dialogRef.current?.close()
  }

  const handleJump = (section: "ai_roast" | "video" | "dna" | "csv") => {
    closeDialog()
    onJumpSection?.(section)
  }

  const activeTitle =
    view === "status"
      ? copy.activeTitle
      : view === "restore"
        ? copy.restoreTitle
        : copy.sourceTitle[sourceFeature]
  const activeSubtitle =
    view === "status"
      ? copy.activeSubtitle
      : view === "restore"
        ? copy.restoreSubtitle
        : copy.upgradeSubtitleCompact

  const orderedPerks = useMemo(() => {
    const leadIndex =
      sourceFeature === "receipt_card" || sourceFeature === "circle_studio"
        ? 1
        : sourceFeature === "top_rankings"
          ? 2
          : sourceFeature === "story_video" || sourceFeature === "csv_export"
            ? 3
            : 0
    return [
      copy.compactPerks[leadIndex],
      ...copy.compactPerks.filter((_, idx) => idx !== leadIndex),
    ]
  }, [copy.compactPerks, sourceFeature])

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      {...({ closedby: "any" } as Record<string, string>)}
      className="recap-plus-dialog"
    >
      <div className="relative flex max-h-[88dvh] w-full flex-col overflow-hidden rounded-t-[26px] rounded-b-none border-x-0 border-b-0 border-t border-white/15 bg-gradient-to-b from-[#171315] via-[#111114] to-[#0c0c0f] pb-[env(safe-area-inset-bottom)] text-white shadow-2xl shadow-black/85 sm:rounded-[1.75rem] sm:border sm:pb-0">
        <div className="pointer-events-none absolute -top-24 left-1/2 h-56 w-80 -translate-x-1/2 rounded-full bg-amber-400/15 blur-[90px]" />

        {/* Mobile drag handle indicator */}
        <div className="relative z-10 flex justify-center pt-2.5 sm:hidden" aria-hidden="true">
          <span className="h-1.5 w-11 rounded-full bg-white/20" />
        </div>

        {/* Header */}
        <div className="relative z-10 flex items-start justify-between gap-4 border-b border-white/[0.08] px-5 py-4 sm:px-6 sm:py-5">
          <div>
            <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-amber-300">
              {view === "status" ? (
                <Unlock className="h-3.5 w-3.5 text-emerald-300" aria-hidden="true" />
              ) : (
                <Lock className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              {copy.eyebrow}
            </span>
            <h1 id={titleId} className="mt-1.5 text-xl font-semibold tracking-[-0.02em] text-white sm:text-2xl">
              {activeTitle}
            </h1>
            <p className="mt-1 text-xs leading-5 text-zinc-400 sm:text-sm">{activeSubtitle}</p>
          </div>
          <button
            type="button"
            onClick={closeDialog}
            aria-label={copy.closeLabel}
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/10 bg-white/[0.05] text-zinc-300 transition-colors hover:bg-white/10 hover:text-white"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="relative z-10 flex-1 space-y-4 overflow-y-auto px-5 py-4 sm:px-6 sm:py-5">
          {error && (
            <div role="alert" className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-xs leading-5 text-red-200">
              {error}
            </div>
          )}

          {statusMessage && (
            <div role="status" className="rounded-xl border border-emerald-400/25 bg-emerald-500/10 px-4 py-3 text-xs leading-5 text-emerald-100">
              {statusMessage}
            </div>
          )}

          {view === "upgrade" && (
            <>
              {/* Trigger-contextual personalized hero card */}
              {previewCardUrl ? (
                <div className="flex items-center gap-4 rounded-2xl border border-amber-400/25 bg-amber-400/[0.08] p-3.5">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={previewCardUrl}
                    alt=""
                    aria-hidden="true"
                    width={sourceFeature === "story_video" ? 96 : 112}
                    height={sourceFeature === "story_video" ? 170 : 140}
                    draggable={false}
                    onContextMenu={(e) => e.preventDefault()}
                    className={`shrink-0 select-none rounded-xl border border-white/20 shadow-lg shadow-black/60 ${
                      sourceFeature === "story_video"
                        ? "h-[144px] w-[82px] object-cover sm:h-[164px] sm:w-[92px]"
                        : sourceFeature === "circle_studio"
                          ? "h-auto max-h-[156px] w-auto max-w-[116px] object-contain sm:max-h-[168px] sm:max-w-[124px]"
                          : "h-[128px] w-[102px] object-cover sm:h-[144px] sm:w-[116px]"
                    }`}
                  />
                  <div className="min-w-0 space-y-1.5">
                    <span className="inline-flex items-center rounded-full border border-amber-300/30 bg-amber-400/15 px-2.5 py-0.5 font-mono text-[10px] font-semibold text-amber-200">
                      {copy.oneTimePill}
                    </span>
                    {contextHighlight && (
                      <p className="text-xs font-semibold leading-5 text-white sm:text-sm">
                        {contextHighlight}
                      </p>
                    )}
                    <p className="text-xs leading-5 text-amber-100/90">
                      {copy.contextLabel[sourceFeature]}
                    </p>
                  </div>
                </div>
              ) : previewItems && previewItems.length > 0 ? (
                <div className="space-y-2.5 rounded-2xl border border-amber-400/25 bg-amber-400/[0.08] p-3.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    {contextHighlight ? (
                      <p className="text-xs font-semibold leading-5 text-white">{contextHighlight}</p>
                    ) : (
                      <p className="text-xs font-semibold leading-5 text-amber-100">{copy.contextLabel[sourceFeature]}</p>
                    )}
                    <span className="rounded-full border border-amber-300/30 bg-amber-400/15 px-2.5 py-0.5 font-mono text-[10px] font-semibold text-amber-200">
                      {copy.oneTimePill}
                    </span>
                  </div>
                  <div className="divide-y divide-white/[0.07] overflow-hidden rounded-xl border border-white/10 bg-black/40">
                    {previewItems.slice(0, 3).map((item, idx) => (
                      <div key={`${item.rank}-${idx}`} className="flex items-center justify-between gap-2 px-3 py-1.5 text-xs">
                        <div className="flex min-w-0 items-center gap-2.5">
                          <span className="w-7 shrink-0 font-mono font-semibold tabular-nums text-amber-300">
                            #{String(item.rank).padStart(2, "0")}
                          </span>
                          <span className="truncate font-medium text-zinc-100">
                            <span>{item.prefix}</span>
                            <span aria-hidden="true" inert className="select-none text-zinc-400 blur-[4px]">
                              {item.rest}
                            </span>
                          </span>
                        </div>
                        {item.meta && <span className="shrink-0 font-mono text-[10px] text-zinc-500">{item.meta}</span>}
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="space-y-1.5 rounded-2xl border border-amber-400/25 bg-amber-400/[0.08] px-4 py-3">
                  <span className="inline-flex items-center rounded-full border border-amber-300/30 bg-amber-400/15 px-2.5 py-0.5 font-mono text-[10px] font-semibold text-amber-200">
                    {copy.oneTimePill}
                  </span>
                  {contextHighlight && (
                    <p className="text-xs font-semibold leading-5 text-white">
                      {contextHighlight}
                    </p>
                  )}
                  <p className="text-xs leading-5 text-amber-100/90">
                    {copy.contextLabel[sourceFeature]}
                  </p>
                </div>
              )}

              {/* Sample-mode notice so users do not accidentally pay before uploading their own file */}
              {isSample && (
                <div
                  id={sampleNoticeId}
                  role="note"
                  className="flex items-start gap-2.5 rounded-xl border border-amber-300/35 bg-amber-400/[0.11] px-3.5 py-2.5 text-left"
                >
                  <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" aria-hidden="true" />
                  <div className="space-y-0.5 text-xs leading-5">
                    <p className="font-semibold text-white">{copy.sampleNoticeTitle}</p>
                    <p className="text-zinc-200">{copy.sampleNoticeBody}</p>
                  </div>
                </div>
              )}

              {/* Primary CTA placed directly above the fold on mobile & desktop */}
              <div className="space-y-2">
                {isSample && onUploadOwnHistory ? (
                  <>
                    <Button
                      ref={sampleUploadButtonRef}
                      type="button"
                      autoFocus
                      aria-describedby={sampleNoticeId}
                      onClick={() => {
                        trackEvent("recap_plus_sample_upload_click", {
                          platform,
                          source: sourceFeature,
                        })
                        closeDialog()
                        onUploadOwnHistory()
                      }}
                      className={
                        platform === "spotify"
                          ? "h-auto min-h-[48px] w-full whitespace-normal bg-[#1DB954] px-4 py-2.5 text-center text-sm font-semibold leading-snug text-zinc-950 shadow-lg shadow-[#1DB954]/20 hover:bg-[#1ed760]"
                          : platform === "apple-music"
                            ? "h-auto min-h-[48px] w-full whitespace-normal bg-[#FA233B] px-4 py-2.5 text-center text-sm font-semibold leading-snug text-white shadow-lg shadow-[#FA233B]/20 hover:bg-[#e11d37]"
                            : platform === "tiktok"
                              ? "h-auto min-h-[48px] w-full whitespace-normal bg-[#FE2C55] px-4 py-2.5 text-center text-sm font-semibold leading-snug text-white shadow-lg shadow-[#FE2C55]/20 hover:bg-[#ea284e]"
                              : platform === "netflix"
                                ? "h-auto min-h-[48px] w-full whitespace-normal bg-[#E50914] px-4 py-2.5 text-center text-sm font-semibold leading-snug text-white shadow-lg shadow-[#E50914]/20 hover:bg-[#cc0812]"
                                : platform === "youtube-music"
                                ? "h-auto min-h-[48px] w-full whitespace-normal bg-rose-500 px-4 py-2.5 text-center text-sm font-semibold leading-snug text-white shadow-lg shadow-rose-500/20 hover:bg-rose-400"
                                : "h-auto min-h-[48px] w-full whitespace-normal bg-red-500 px-4 py-2.5 text-center text-sm font-semibold leading-snug text-white shadow-lg shadow-red-500/20 hover:bg-red-400"
                      }
                    >
                      <Upload className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>{copy.sampleUploadCta}</span>
                    </Button>

                    <button
                      type="button"
                      disabled={checkoutBusy}
                      aria-describedby={sampleNoticeId}
                      onClick={() => void handleInstantCheckout()}
                      className="inline-flex min-h-10 w-full items-center justify-center rounded-xl border border-white/15 bg-white/[0.04] px-3 py-2 text-center text-xs font-medium text-zinc-200 transition-colors hover:border-amber-300/40 hover:bg-white/[0.08] hover:text-white disabled:opacity-60"
                    >
                      {checkoutBusy ? (
                        <>
                          <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                          {copy.checkoutBusy}
                        </>
                      ) : (
                        copy.sampleContinueCheckoutCta
                      )}
                    </button>
                  </>
                ) : (
                  <Button
                    type="button"
                    autoFocus={!isSample}
                    disabled={checkoutBusy}
                    aria-describedby={isSample ? sampleNoticeId : undefined}
                    onClick={() => void handleInstantCheckout()}
                    className={
                      isSample
                        ? "h-auto min-h-[44px] w-full whitespace-normal border border-white/15 bg-white/[0.06] px-4 py-2.5 text-center text-xs font-medium leading-snug text-zinc-100 hover:border-amber-300/40 hover:bg-white/[0.1]"
                        : "h-auto min-h-[48px] w-full whitespace-normal bg-amber-300 px-4 py-2.5 text-center text-sm font-semibold leading-snug text-zinc-950 shadow-lg shadow-amber-400/15 hover:bg-amber-200"
                    }
                  >
                    {checkoutBusy ? (
                      <>
                        <Loader2 className="h-4 w-4 shrink-0 animate-spin" aria-hidden="true" />
                        <span>{copy.checkoutBusy}</span>
                      </>
                    ) : (
                      <>
                        <Sparkles className="h-4 w-4 shrink-0" aria-hidden="true" />
                        <span>{isSample ? copy.sampleContinueCheckoutCta : copy.sourceCta[sourceFeature]}</span>
                      </>
                    )}
                  </Button>
                )}

                <p className="text-center font-mono text-[10.5px] tracking-wide text-zinc-300">
                  {copy.oneTimePill} · {copy.paymentMethodsNote}
                </p>

                {onContinueFreeDownload && (
                  <button
                    type="button"
                    onClick={() => {
                      onContinueFreeDownload()
                      closeDialog()
                    }}
                    className="w-full rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2 text-center text-xs font-medium text-zinc-300 transition-colors hover:bg-white/[0.08] hover:text-white"
                  >
                    {copy.freeDownloadCta}
                  </button>
                )}

                <p className="text-center text-[11px] leading-4 text-zinc-400">
                  {copy.checkoutEmailNote}
                </p>
              </div>

              {/* Compact bundle checklist ordered with the clicked feature first */}
              <div className="space-y-2 rounded-2xl border border-white/[0.08] bg-white/[0.03] p-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs font-semibold text-white">{copy.includedHeading}</p>
                  <span className="rounded-full border border-amber-300/30 bg-amber-400/15 px-2.5 py-0.5 font-mono text-[10px] font-semibold text-amber-200">
                    {copy.oneTimePill}
                  </span>
                </div>
                <ul className="space-y-1.5 text-xs leading-5 text-zinc-300">
                  {orderedPerks.map((perk, idx) => (
                    <li
                      key={perk}
                      className={`flex items-start gap-2 ${idx === 0 && sourceFeature !== "general" ? "font-medium text-white" : ""}`}
                    >
                      <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-300" aria-hidden="true" />
                      <span>{perk}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {pendingSessionId && (
                <div className="space-y-2 rounded-xl border border-emerald-400/25 bg-emerald-500/[0.08] p-3">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={verifyingPayment}
                    onClick={() =>
                      void checkPendingSession(
                        { sessionId: pendingSessionId, orderNo: pendingOrderNo ?? undefined },
                        false,
                      )
                    }
                    className="h-9 w-full border-emerald-400/35 bg-emerald-500/15 text-xs font-semibold text-emerald-100 hover:bg-emerald-500/25"
                  >
                    {verifyingPayment ? (
                      <>
                        <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                        {copy.verifyingPending}
                      </>
                    ) : (
                      <>
                        <CheckCircle2 className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
                        {copy.verifyPendingCta}
                      </>
                    )}
                  </Button>
                  {pendingCheckoutUrl && (
                    <a
                      href={pendingCheckoutUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="block text-center text-[11px] text-zinc-400 underline underline-offset-4 hover:text-white"
                    >
                      {copy.reopenCheckout}
                    </a>
                  )}
                </div>
              )}

              <div className="flex flex-col items-center justify-between gap-2 border-t border-white/[0.08] pt-4 text-xs sm:flex-row">
                <p className="inline-flex items-center gap-1.5 text-[11px] text-zinc-400">
                  <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-emerald-400" aria-hidden="true" />
                  <span>{copy.fairUseNote}</span>
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setError(null)
                    setStatusMessage(null)
                    setRestoreStep("email")
                    setView("restore")
                  }}
                  className="shrink-0 font-medium text-amber-200 underline decoration-amber-300/40 underline-offset-4 transition-colors hover:text-amber-100"
                >
                  {copy.switchToRestore}
                </button>
              </div>
            </>
          )}

          {view === "restore" && (
            <div className="space-y-4">
              {restoreStep === "email" ? (
                <form onSubmit={(e) => void handleSendRestoreCode(e)} className="space-y-4" noValidate>
                  <div>
                    <label htmlFor={restoreEmailId} className="block text-xs font-semibold text-white">
                      {copy.emailLabel}
                    </label>
                    <p id={restoreHintId} className="mt-1 text-[11px] leading-4 text-zinc-400">
                      {copy.restoreSubtitle}
                    </p>
                    <div className="relative mt-2.5">
                      <Mail
                        className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500"
                        aria-hidden="true"
                      />
                      <input
                        id={restoreEmailId}
                        type="email"
                        name="restore-email"
                        required
                        autoComplete="email"
                        value={restoreEmail}
                        onChange={(e) => {
                          setRestoreEmail(e.target.value)
                          if (error) setError(null)
                        }}
                        placeholder={copy.emailPlaceholder}
                        aria-describedby={restoreHintId}
                        className="ps-validated-input h-11 w-full rounded-xl border border-white/15 bg-black/40 pl-9 pr-3 text-sm text-white placeholder:text-zinc-500 focus:border-amber-300/60 focus:outline-none"
                      />
                    </div>
                  </div>

                  <Button
                    type="submit"
                    disabled={restoreBusy}
                    className="h-11 w-full bg-amber-300 text-sm font-semibold text-zinc-950 hover:bg-amber-200"
                  >
                    {restoreBusy ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
                        {copy.sendingCode}
                      </>
                    ) : (
                      <>
                        <KeyRound className="mr-2 h-4 w-4" aria-hidden="true" />
                        {copy.sendCodeCta}
                      </>
                    )}
                  </Button>
                </form>
              ) : (
                <form onSubmit={(e) => void handleVerifyRestoreCode(e)} className="space-y-4">
                  <div>
                    <span className="block text-xs font-semibold text-white">{copy.otpLabel}</span>
                    <p className="mt-1 text-[11px] leading-4 text-zinc-400">{copy.otpHint}</p>
                    <div className="mt-3 flex justify-center">
                      <InputOTP
                        maxLength={6}
                        value={restoreCode}
                        onChange={(value) => {
                          setRestoreCode(value.replace(/\D/g, ""))
                          if (error) setError(null)
                        }}
                        inputMode="numeric"
                        autoComplete="one-time-code"
                        aria-label={copy.otpLabel}
                      >
                        <InputOTPGroup className="gap-1.5">
                          {[0, 1, 2, 3, 4, 5].map((index) => (
                            <InputOTPSlot
                              key={index}
                              index={index}
                              className="h-12 w-11 rounded-xl border border-white/20 bg-black/45 font-mono text-lg font-semibold text-white first:rounded-xl last:rounded-xl"
                            />
                          ))}
                        </InputOTPGroup>
                      </InputOTP>
                    </div>
                  </div>

                  <Button
                    type="submit"
                    disabled={restoreBusy || restoreCode.length < 6}
                    className="h-11 w-full bg-emerald-400 text-sm font-semibold text-zinc-950 hover:bg-emerald-300"
                  >
                    {restoreBusy ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
                        {copy.verifyingCode}
                      </>
                    ) : (
                      <>
                        <Unlock className="mr-2 h-4 w-4" aria-hidden="true" />
                        {copy.verifyCodeCta}
                      </>
                    )}
                  </Button>

                  <div className="text-center">
                    <button
                      type="button"
                      disabled={restoreBusy}
                      onClick={() => {
                        setRestoreStep("email")
                        setRestoreCode("")
                        setError(null)
                      }}
                      className="text-xs text-zinc-400 underline underline-offset-4 hover:text-white"
                    >
                      {copy.resendCode}
                    </button>
                  </div>
                </form>
              )}

              <div className="border-t border-white/[0.08] pt-4 text-center">
                <button
                  type="button"
                  onClick={() => {
                    setError(null)
                    setStatusMessage(null)
                    setView("upgrade")
                  }}
                  className="text-xs font-medium text-zinc-300 hover:text-white"
                >
                  {copy.switchToUpgrade}
                </button>
              </div>
            </div>
          )}

          {view === "status" && (
            <div className="space-y-4">
              <div className="grid gap-3 rounded-2xl border border-emerald-400/20 bg-emerald-500/[0.07] p-4 sm:grid-cols-2">
                <div>
                  <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-emerald-300">
                    {copy.activeEmailLabel}
                  </span>
                  <p className="mt-1 font-mono text-sm font-semibold text-white">
                    {passMeta?.maskedEmail || "Verified in this browser"}
                  </p>
                </div>
                <div>
                  <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-emerald-300">
                    {copy.activeValidUntilLabel}
                  </span>
                  <p className="mt-1 font-mono text-sm font-semibold text-white">
                    {passMeta?.expiresAt ? formatExpiry(passMeta.expiresAt, locale) : "30-Day Pass"}
                  </p>
                </div>
              </div>

              {onJumpSection && (
                <div>
                  <p className="mb-2.5 text-xs font-semibold text-zinc-300">{copy.activePerksHeading}</p>
                  <div className="grid grid-cols-2 gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => handleJump("ai_roast")}
                      className="h-10 justify-start border-white/15 bg-white/[0.04] text-xs text-white hover:bg-white/10"
                    >
                      <Flame className="mr-2 h-3.5 w-3.5 text-red-300" aria-hidden="true" />
                      {copy.jumpAiRoast}
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => handleJump("video")}
                      className="h-10 justify-start border-white/15 bg-white/[0.04] text-xs text-white hover:bg-white/10"
                    >
                      <Film className="mr-2 h-3.5 w-3.5 text-amber-300" aria-hidden="true" />
                      {copy.jumpVideo}
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => handleJump("dna")}
                      className="h-10 justify-start border-white/15 bg-white/[0.04] text-xs text-white hover:bg-white/10"
                    >
                      <ImageIcon className="mr-2 h-3.5 w-3.5 text-sky-300" aria-hidden="true" />
                      {copy.jumpDna}
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => handleJump("csv")}
                      className="h-10 justify-start border-white/15 bg-white/[0.04] text-xs text-white hover:bg-white/10"
                    >
                      <FileSpreadsheet className="mr-2 h-3.5 w-3.5 text-emerald-300" aria-hidden="true" />
                      {copy.jumpCsv}
                    </Button>
                  </div>
                </div>
              )}

              <p className="text-[11px] leading-5 text-zinc-400">{copy.fairUseNote}</p>
            </div>
          )}
        </div>
      </div>
    </dialog>
  )
}

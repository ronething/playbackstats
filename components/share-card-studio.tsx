"use client"

import { useEffect, useId, useMemo, useRef, useState, useSyncExternalStore } from "react"
import {
  Check,
  Copy,
  Download,
  Expand,
  Grid2x2,
  Image as ImageIcon,
  Loader2,
  Lock,
  Share2,
  SlidersHorizontal,
  Upload,
  X,
} from "lucide-react"

import { Button } from "@/components/ui/button"
import { trackEvent } from "@/lib/analytics"
import { localizeHome, type Locale } from "@/lib/i18n"
import { getRecapPlusCopy, type PlusUpgradeRequest } from "@/lib/recap-plus-i18n"
import {
  buildAttributedShareUrl,
  buildShareMessage,
  isInAppBrowser,
} from "@/lib/social-share"
import {
  SHARE_CARD_ARTWORKS,
  canCopyShareCardImage,
  canNativeShareCardImage,
  copyShareCardBlob,
  downloadShareCardBlob,
  getDefaultShareCardOptions,
  isFreeShareCardConfig,
  loadUserPhotoFile,
  renderShareCardCanvas,
  shareShareCardBlob,
  type GeneratedShareCard,
  type ShareCardArtworkId,
  type ShareCardAspect,
  type ShareCardModel,
  type ShareCardOptions,
  type ShareCardTemplate,
  type ShareCardTopCount,
} from "@/lib/share-card-canvas"

interface ShareCardStudioProps {
  model: ShareCardModel
  heading: string
  headingId?: string
  description: string
  defaultFilename: string
  locale?: Locale
  isPlus?: boolean
  isSample?: boolean
  roastVerdict?: string
  requestedTemplate?: ShareCardTemplate | null
  onRequestPlusUpgrade?: (request?: PlusUpgradeRequest) => void
}

const TEMPLATE_OPTIONS: readonly { value: ShareCardTemplate; label: string; plus?: boolean }[] = [
  { value: "poster", label: "Poster" },
  { value: "ticket", label: "Ticket", plus: true },
  { value: "editorial", label: "Cover", plus: true },
  { value: "receipt", label: "Receipt", plus: true },
]

const ASPECT_OPTIONS: readonly { value: ShareCardAspect; label: string }[] = [
  { value: "4:5", label: "4:5 Feed" },
  { value: "9:16", label: "9:16 Story" },
]

const TOP_COUNT_OPTIONS: readonly { value: ShareCardTopCount; label: string }[] = [
  { value: 5, label: "Top 5" },
  { value: 3, label: "Top 3" },
  { value: 0, label: "Hide" },
]

export default function ShareCardStudio({
  model,
  heading,
  headingId,
  description,
  defaultFilename,
  locale = "en",
  isPlus = false,
  isSample = false,
  roastVerdict,
  requestedTemplate,
  onRequestPlusUpgrade,
}: ShareCardStudioProps) {
  const plusCopy = getRecapPlusCopy(locale)
  const plusCardCopy = plusCopy.shareCard
  const generatedHeadingId = useId()
  const titleId = headingId ?? generatedHeadingId
  const uploadInputId = useId()
  const signatureInputId = useId()
  const brightnessSliderId = useId()
  const blurSliderId = useId()
  const dialogRef = useRef<HTMLDialogElement | null>(null)
  const uploadInputRef = useRef<HTMLInputElement | null>(null)

  const [options, setOptions] = useState<ShareCardOptions>(() =>
    getDefaultShareCardOptions(model.defaultArtworkId),
  )
  const [hasPickedArtwork, setHasPickedArtwork] = useState(false)
  const [hasPickedTemplate, setHasPickedTemplate] = useState(false)
  const [lastRequestedTemplate, setLastRequestedTemplate] = useState<ShareCardTemplate | null | undefined>(
    requestedTemplate,
  )
  if (requestedTemplate !== lastRequestedTemplate) {
    setLastRequestedTemplate(requestedTemplate)
    if (requestedTemplate) {
      setHasPickedTemplate(false)
    }
  }
  const [preview, setPreview] = useState<GeneratedShareCard | null>(null)
  const [previewError, setPreviewError] = useState(false)
  const [actionState, setActionState] = useState<"idle" | "downloading" | "downloaded" | "copied" | "shared" | "error">("idle")
  const canCopy = useSyncExternalStore(
    () => () => {},
    canCopyShareCardImage,
    () => false,
  )
  const canNativeShare = useSyncExternalStore(
    () => () => {},
    canNativeShareCardImage,
    () => false,
  )
  const inAppBrowser = useSyncExternalStore(
    () => () => {},
    () => isInAppBrowser(),
    () => false,
  )

  const activeTemplate: ShareCardTemplate =
    !hasPickedTemplate && requestedTemplate ? requestedTemplate : options.template

  const activeArtworkId: ShareCardArtworkId = hasPickedArtwork ? options.artworkId : model.defaultArtworkId

  const requiresPlusExport =
    !isPlus &&
    !isFreeShareCardConfig(model.platform, {
      template: activeTemplate,
      artworkId: activeArtworkId,
      hideWatermark: options.hideWatermark,
    })

  const resolvedOptions = useMemo<ShareCardOptions>(
    () => ({
      ...options,
      artworkId: activeArtworkId,
      template: activeTemplate,
      roastVerdict,
      previewWatermark: requiresPlusExport,
    }),
    [activeArtworkId, activeTemplate, options, requiresPlusExport, roastVerdict],
  )

  const hasHourlyData = useMemo(() => model.hourly.some((v) => v > 0), [model.hourly])
  const hasRepeatItem = Boolean(model.repeatItem)
  const isYoutube = model.platform === "youtube" || model.platform === "youtube-music"
  const effectiveArtPlatform =
    model.platform === "tiktok" || model.platform === "youtube-music" || model.platform === "netflix"
      ? "youtube"
      : model.platform === "apple-music"
        ? "spotify"
        : model.platform
  const orderedArtworks = useMemo(
    () => [
      ...SHARE_CARD_ARTWORKS.filter((art) => art.platform === effectiveArtPlatform),
      ...SHARE_CARD_ARTWORKS.filter((art) => art.platform !== effectiveArtPlatform),
    ],
    [effectiveArtPlatform],
  )

  useEffect(() => {
    let cancelled = false
    const canvas = document.createElement("canvas")

    void renderShareCardCanvas(canvas, model, resolvedOptions)
      .then((result) => {
        if (cancelled) return
        setPreviewError(false)
        setActionState("idle")
        setPreview(result)
      })
      .catch((error) => {
        console.error("Share card render failed:", error)
        if (!cancelled) setPreviewError(true)
      })

    return () => {
      cancelled = true
    }
  }, [model, resolvedOptions])

  // Safari fallback for <dialog closedby="any"> light-dismiss behavior.
  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog || "closedBy" in HTMLDialogElement.prototype) return

    const handleBackdropClick = (event: MouseEvent) => {
      if (event.target !== dialog) return
      const rect = dialog.getBoundingClientRect()
      const isInside =
        rect.top <= event.clientY &&
        event.clientY <= rect.top + rect.height &&
        rect.left <= event.clientX &&
        event.clientX <= rect.left + rect.width
      if (!isInside) dialog.close()
    }

    dialog.addEventListener("click", handleBackdropClick)
    return () => dialog.removeEventListener("click", handleBackdropClick)
  }, [])

  const buildExportTelemetry = () => ({
    platform: model.platform,
    template: resolvedOptions.template,
    aspect: resolvedOptions.aspect,
    artwork: resolvedOptions.artworkId,
    top_count: String(resolvedOptions.topCount),
    show_rhythm: String(resolvedOptions.showRhythm && hasHourlyData),
    show_repeat: String(resolvedOptions.showRepeat && hasRepeatItem),
    has_signature: String(resolvedOptions.signature.trim().length > 0),
    clean_export: String(Boolean(resolvedOptions.hideWatermark)),
  })

  const buildDownloadFilename = () => {
    if (resolvedOptions.template === "poster" && resolvedOptions.aspect === "4:5") {
      return defaultFilename
    }
    const base = defaultFilename.replace(/\.png$/i, "")
    return `${base}-${resolvedOptions.template}-${resolvedOptions.aspect.replace(":", "x")}.png`
  }

  const updateOption = <K extends keyof ShareCardOptions>(
    key: K,
    value: ShareCardOptions[K],
    controlName: string,
    telemetryValue: string,
    isPlusLockedOption = false,
  ) => {
    if (key === "artworkId") setHasPickedArtwork(true)
    if (key === "template") setHasPickedTemplate(true)
    setOptions((prev) => ({ ...prev, [key]: value }))
    trackEvent("share_card_customize", {
      platform: model.platform,
      control: controlName,
      value: telemetryValue,
    })
    if (isPlusLockedOption && !isPlus) {
      trackEvent("recap_plus_gate_click", {
        platform: model.platform,
        feature: `preview_${controlName}_${telemetryValue}`,
        surface: "dna_studio",
        is_sample: Boolean(isSample),
      })
    }
  }

  const handlePhotoSelect = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) return
    try {
      const image = await loadUserPhotoFile(file)
      setHasPickedArtwork(true)
      setOptions((prev) => ({ ...prev, artworkId: "custom", customImage: image, brightness: 92, blur: 0 }))
      trackEvent("share_card_customize", {
        platform: model.platform,
        control: "custom_photo",
        value: "uploaded",
      })
      if (!isPlus) {
        trackEvent("recap_plus_gate_click", {
          platform: model.platform,
          feature: "preview_custom_photo",
          surface: "dna_studio",
          is_sample: Boolean(isSample),
        })
      }
    } catch (error) {
      console.error("Custom share card photo failed:", error)
      setActionState("error")
    }
  }

  const handleClearCustomPhoto = () => {
    if (uploadInputRef.current) uploadInputRef.current.value = ""
    setHasPickedArtwork(false)
    setOptions((prev) => ({
      ...prev,
      artworkId: model.defaultArtworkId,
      customImage: null,
      brightness: 100,
      blur: 0,
    }))
    trackEvent("share_card_customize", {
      platform: model.platform,
      control: "custom_photo",
      value: "cleared",
    })
  }

  const buildCardContextHighlight = () => {
    const styleName =
      resolvedOptions.template === "receipt"
        ? plusCopy.roast.receiptPreviewTitle
        : resolvedOptions.template === "editorial"
          ? "Cover"
          : resolvedOptions.template === "ticket"
            ? "Ticket"
            : resolvedOptions.artworkId === "collage"
              ? isYoutube
                ? plusCardCopy.collageYoutubeLabel
                : plusCardCopy.collageSpotifyLabel
              : plusCopy.modal.jumpDna
    return plusCopy.modal.highlightTemplates.card.replace("{style}", styleName)
  }

  const executeDirectDownload = () => {
    if (!preview) return
    setActionState("downloading")
    try {
      downloadShareCardBlob(preview.blob, buildDownloadFilename())
      setActionState("downloaded")
      trackEvent("share_card_download", buildExportTelemetry())
    } catch (error) {
      console.error("Share card download failed:", error)
      setActionState("error")
    }
  }

  const handleDownloadClick = () => {
    executeDirectDownload()
  }

  const handleCleanUpgradeClick = (feature: string) => {
    trackEvent("recap_plus_gate_click", {
      platform: model.platform,
      feature,
      surface: "dna_studio",
      is_sample: Boolean(isSample),
    })
    onRequestPlusUpgrade?.({
      previewCardUrl: preview?.previewUrl ?? null,
      contextHighlight: buildCardContextHighlight(),
      freeDownloadFallback: null,
    })
  }

  const handlePostDownloadPreview = (action: "preview_receipt" | "preview_collage") => {
    trackEvent("share_card_post_download_nudge", {
      platform: model.platform,
      action,
    })
    if (action === "preview_receipt") {
      updateOption("template", "receipt", "template", "receipt", true)
    } else {
      updateOption("artworkId", "collage", "artwork", "collage", true)
    }
  }

  const handleLockedExportClick = (surfaceSuffix = "") => {
    const featureBase =
      resolvedOptions.template === "receipt"
        ? "receipt_template"
        : resolvedOptions.template !== "poster"
          ? `${resolvedOptions.template}_template`
          : resolvedOptions.artworkId === "collage"
            ? "collage_backdrop"
            : resolvedOptions.artworkId === "custom"
              ? "custom_photo"
              : resolvedOptions.hideWatermark
                ? "hide_watermark"
                : "theme_backdrop"
    trackEvent("recap_plus_gate_click", {
      platform: model.platform,
      feature: `${featureBase}${surfaceSuffix}`,
      surface: "dna_studio",
      is_sample: Boolean(isSample),
    })
    onRequestPlusUpgrade?.({
      previewCardUrl: preview?.previewUrl ?? null,
      contextHighlight: buildCardContextHighlight(),
      freeDownloadFallback: null,
    })
  }

  const handleCopy = async () => {
    if (!preview) return
    try {
      await copyShareCardBlob(preview.blob)
      setActionState("copied")
      trackEvent("share_card_copy", buildExportTelemetry())
    } catch (error) {
      console.error("Share card copy failed:", error)
      setActionState("error")
    }
  }

  const handleShare = async () => {
    if (!preview) return
    try {
      const publicBaseUrl =
        model.platform === "spotify"
          ? `https://playbackstats.com${locale === "en" ? "/spotify" : `/${locale}/spotify`}`
          : model.platform === "youtube-music"
            ? `https://playbackstats.com${locale === "en" ? "/youtube-music" : `/${locale}/youtube-music`}`
            : model.platform === "apple-music"
              ? `https://playbackstats.com${locale === "en" ? "/apple-music" : `/${locale}/apple-music`}`
              : model.platform === "tiktok"
                ? `https://playbackstats.com${locale === "en" ? "/tiktok" : `/${locale}/tiktok`}`
                : model.platform === "netflix"
                  ? `https://playbackstats.com${locale === "en" ? "/netflix" : `/${locale}/netflix`}`
                  : `https://playbackstats.com${localizeHome(locale)}`
      const shareUrl = buildAttributedShareUrl(publicBaseUrl, "card")
      const shareText = `${buildShareMessage({
        platform: model.platform,
        archetypeTitle: model.archetypeTitle,
        isSample,
      })} ${shareUrl}`
      const outcome = await shareShareCardBlob(preview.blob, buildDownloadFilename(), heading, shareText)
      if (outcome === "shared") {
        setActionState("shared")
        trackEvent("share_card_share", buildExportTelemetry())
      }
    } catch (error) {
      console.error("Share card native share failed:", error)
      setActionState("error")
    }
  }

  const handleOpenPreview = () => {
    if (!preview) return
    if (requiresPlusExport) {
      trackEvent("recap_plus_gate_click", {
        platform: model.platform,
        feature: resolvedOptions.template === "receipt" ? "receipt_preview_zoom" : "plus_card_preview_zoom",
        surface: "dna_studio",
        is_sample: Boolean(isSample),
      })
      onRequestPlusUpgrade?.({
        previewCardUrl: preview.previewUrl,
        contextHighlight: buildCardContextHighlight(),
        freeDownloadFallback: null,
      })
      return
    }
    if (!dialogRef.current) return
    dialogRef.current.showModal()
    trackEvent("share_card_customize", {
      platform: model.platform,
      control: "zoom",
      value: resolvedOptions.template,
    })
  }

  const plusUnlockLabel =
    resolvedOptions.template === "receipt"
      ? plusCardCopy.unlockReceiptCta
      : resolvedOptions.hideWatermark
        ? plusCardCopy.unlockToExport
        : plusCardCopy.unlockStyleCta

  const accentActiveClass = isYoutube
    ? "border-rose-300/35 bg-rose-500/20 text-rose-100"
    : "border-[#86efac]/35 bg-[#1DB954]/20 text-emerald-100"

  const surfaceGradientClass = isYoutube
    ? "from-red-500/10 via-white/[0.025] to-rose-400/[0.05]"
    : "from-[#1DB954]/10 via-white/[0.025] to-emerald-400/[0.05]"

  const iconBadgeClass = isYoutube
    ? "border-red-300/20 bg-red-500/15 text-red-200"
    : "border-[#1DB954]/25 bg-[#1DB954]/15 text-[#4ade80]"

  const showBackdropSliders = activeArtworkId === "custom" || activeArtworkId === "collage"

  return (
    <section
      translate="no"
      aria-labelledby={titleId}
      className={`notranslate w-full overflow-x-clip rounded-2xl border border-white/[0.08] bg-gradient-to-br ${surfaceGradientClass} p-4 sm:p-6`}
    >
      <div className="flex flex-col gap-5 lg:grid lg:grid-cols-[minmax(0,300px)_1fr] lg:items-start lg:gap-7">
        {/* Left / Mobile Sticky Top Stage: Live Card Preview + Desktop Export Actions */}
        <div className="sticky top-14 z-20 -mx-4 flex flex-col items-center gap-2.5 border-b border-white/[0.08] bg-zinc-950/92 px-4 py-3 backdrop-blur-xl sm:-mx-6 sm:px-6 lg:static lg:mx-0 lg:gap-3 lg:border-0 lg:bg-transparent lg:p-0 lg:backdrop-blur-none">
          <button
            type="button"
            onClick={handleOpenPreview}
            disabled={!preview}
            aria-label="Open full-size share card preview"
            className={`group relative overflow-hidden rounded-2xl border border-white/15 bg-black/30 shadow-2xl shadow-black/40 transition-transform hover:scale-[1.01] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80 disabled:cursor-default ${
              options.aspect === "9:16" ? "w-32 sm:w-40 lg:w-60" : "w-40 sm:w-48 lg:w-72"
            }`}
          >
            {preview ? (
              <>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={preview.previewUrl}
                  alt={`Preview of your locally generated ${model.platform === "youtube" ? "YouTube" : model.platform === "youtube-music" ? "YouTube Music" : model.platform === "tiktok" ? "TikTok" : model.platform === "apple-music" ? "Apple Music" : model.platform === "netflix" ? "Netflix" : "Spotify"} DNA card`}
                  width={preview.width}
                  height={preview.height}
                  draggable={isPlus}
                  onContextMenu={!isPlus ? (e) => e.preventDefault() : undefined}
                  className={`block h-auto w-full ${!isPlus ? "select-none" : ""}`}
                />
                {requiresPlusExport ? (
                  <span
                    key="badge-plus"
                    className="pointer-events-none absolute bottom-2.5 right-2.5 inline-flex items-center gap-1 rounded-full border border-amber-300/35 bg-zinc-950/85 px-2.5 py-1 font-mono text-[10px] font-semibold text-amber-200 backdrop-blur"
                  >
                    <Lock className="h-3 w-3" aria-hidden="true" />
                    <span>{plusCardCopy.previewBadge}</span>
                  </span>
                ) : (
                  <span
                    key="badge-zoom"
                    className="pointer-events-none absolute top-2.5 right-2.5 inline-flex items-center gap-1 rounded-full border border-white/20 bg-zinc-950/75 px-2.5 py-1 text-[11px] font-medium text-zinc-100 opacity-0 backdrop-blur transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100"
                  >
                    <Expand className="h-3 w-3" aria-hidden="true" />
                    <span>Zoom</span>
                  </span>
                )}
              </>
            ) : (
              <div
                className={`flex items-center justify-center text-zinc-500 ${
                  options.aspect === "9:16" ? "aspect-[9/16]" : "aspect-[4/5]"
                }`}
              >
                {previewError ? (
                  <ImageIcon className="h-6 w-6" aria-hidden="true" />
                ) : (
                  <Loader2 className="h-6 w-6 animate-spin" aria-label="Preparing share card preview" />
                )}
              </div>
            )}
          </button>

          {/* Compact mobile quick-export strip directly under sticky preview */}
          <div translate="no" className="notranslate flex w-full max-w-[300px] items-center gap-2 lg:hidden">
            {requiresPlusExport ? (
              <Button
                key="mobile-sticky-plus-export"
                type="button"
                onClick={() => handleLockedExportClick("_mobile_sticky")}
                className="h-auto min-h-[38px] w-full whitespace-normal bg-amber-300 px-3 py-2 text-center text-xs font-semibold leading-tight text-zinc-950 hover:bg-amber-200"
              >
                <span className="inline-flex items-center justify-center gap-1.5">
                  <Lock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>{plusUnlockLabel}</span>
                </span>
              </Button>
            ) : (
              <>
                <Button
                  key="mobile-sticky-free-export"
                  type="button"
                  onClick={handleDownloadClick}
                  disabled={!preview || actionState === "downloading"}
                  className="h-9 flex-1 bg-white px-3 text-xs font-semibold text-zinc-950 hover:bg-zinc-200"
                >
                  {actionState === "downloading" || !preview ? (
                    <span key="ms-dl-prep" className="inline-flex items-center">
                      <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                      <span>Preparing…</span>
                    </span>
                  ) : actionState === "downloaded" ? (
                    <span key="ms-dl-saved" className="inline-flex items-center">
                      <Check className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
                      <span>Saved PNG</span>
                    </span>
                  ) : (
                    <span key="ms-dl-ready" className="inline-flex items-center">
                      <Download className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
                      <span>Download PNG</span>
                    </span>
                  )}
                </Button>

                {canNativeShare ? (
                  <Button
                    key="mobile-sticky-share"
                    type="button"
                    variant="outline"
                    onClick={() => void handleShare()}
                    disabled={!preview}
                    aria-label="Share PNG"
                    className="h-9 shrink-0 border-white/15 bg-white/[0.06] px-3 text-xs text-white hover:bg-white/12 hover:text-white"
                  >
                    {actionState === "shared" ? (
                      <span key="ms-sh-done" className="inline-flex items-center">
                        <Check className="mr-1 h-3.5 w-3.5" aria-hidden="true" />
                        <span>Shared</span>
                      </span>
                    ) : (
                      <span key="ms-sh-idle" className="inline-flex items-center">
                        <Share2 className="mr-1 h-3.5 w-3.5" aria-hidden="true" />
                        <span>Share</span>
                      </span>
                    )}
                  </Button>
                ) : canCopy ? (
                  <Button
                    key="mobile-sticky-copy"
                    type="button"
                    variant="outline"
                    onClick={() => void handleCopy()}
                    disabled={!preview}
                    aria-label="Copy PNG"
                    className="h-9 shrink-0 border-white/15 bg-white/[0.06] px-3 text-xs text-white hover:bg-white/12 hover:text-white"
                  >
                    {actionState === "copied" ? (
                      <span key="ms-cp-done" className="inline-flex items-center">
                        <Check className="mr-1 h-3.5 w-3.5" aria-hidden="true" />
                        <span>Copied</span>
                      </span>
                    ) : (
                      <span key="ms-cp-idle" className="inline-flex items-center">
                        <Copy className="mr-1 h-3.5 w-3.5" aria-hidden="true" />
                        <span>Copy</span>
                      </span>
                    )}
                  </Button>
                ) : null}
              </>
            )}
          </div>

          <div translate="no" className="notranslate hidden w-full max-w-72 flex-col gap-2 lg:flex">
            {requiresPlusExport ? (
              <Button
                key="desktop-plus-export"
                type="button"
                onClick={() => handleLockedExportClick()}
                className="min-h-10 h-auto w-full whitespace-normal bg-amber-300 px-3 py-2 text-center text-xs font-semibold leading-tight text-zinc-950 hover:bg-amber-200 sm:text-[13px]"
              >
                <span className="inline-flex items-center justify-center">
                  <Lock className="mr-2 h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{plusUnlockLabel}</span>
                </span>
              </Button>
            ) : (
              <Button
                key="desktop-free-export"
                type="button"
                onClick={handleDownloadClick}
                disabled={!preview || actionState === "downloading"}
                className="h-10 w-full bg-white text-zinc-950 hover:bg-zinc-200"
              >
                {actionState === "downloading" || !preview ? (
                  <span key="dl-prep" className="inline-flex items-center">
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
                    <span>Preparing…</span>
                  </span>
                ) : actionState === "downloaded" ? (
                  <span key="dl-saved" className="inline-flex items-center">
                    <Check className="mr-2 h-4 w-4" aria-hidden="true" />
                    <span>Saved PNG</span>
                  </span>
                ) : (
                  <span key="dl-ready" className="inline-flex items-center">
                    <Download className="mr-2 h-4 w-4" aria-hidden="true" />
                    <span>Download PNG</span>
                  </span>
                )}
              </Button>
            )}

            {!requiresPlusExport && (canNativeShare || canCopy) && (
              <div className={`grid gap-2 ${canNativeShare && canCopy ? "grid-cols-2" : "grid-cols-1"}`}>
                {canNativeShare && (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => void handleShare()}
                    disabled={!preview}
                    className="h-9 border-white/15 bg-white/[0.05] text-white hover:bg-white/10 hover:text-white"
                  >
                    {actionState === "shared" ? (
                      <span key="sh-done" className="inline-flex items-center">
                        <Check className="mr-1.5 h-4 w-4" aria-hidden="true" />
                        <span>Shared</span>
                      </span>
                    ) : (
                      <span key="sh-idle" className="inline-flex items-center">
                        <Share2 className="mr-1.5 h-4 w-4" aria-hidden="true" />
                        <span>Share</span>
                      </span>
                    )}
                  </Button>
                )}

                {canCopy && (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => void handleCopy()}
                    disabled={!preview}
                    className="h-9 border-white/15 bg-white/[0.05] text-white hover:bg-white/10 hover:text-white"
                  >
                    {actionState === "copied" ? (
                      <span key="cp-done" className="inline-flex items-center">
                        <Check className="mr-1.5 h-4 w-4" aria-hidden="true" />
                        <span>Copied</span>
                      </span>
                    ) : (
                      <span key="cp-idle" className="inline-flex items-center">
                        <Copy className="mr-1.5 h-4 w-4" aria-hidden="true" />
                        <span>Copy</span>
                      </span>
                    )}
                  </Button>
                )}
              </div>
            )}

            {!requiresPlusExport && !isPlus && (actionState === "downloaded" || actionState === "shared") ? (
              <div className="space-y-2 rounded-xl border border-amber-300/30 bg-amber-400/[0.08] p-2.5 text-left">
                <p className="text-[11px] font-semibold leading-4 text-amber-100">
                  {plusCardCopy.postDownloadSaved}
                </p>
                <p className="text-[11px] leading-4 text-zinc-300">{plusCardCopy.postDownloadPrompt}</p>
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => handlePostDownloadPreview("preview_receipt")}
                    className="rounded-lg border border-white/15 bg-black/35 px-2 py-1.5 text-[11px] font-medium text-zinc-100 transition-colors hover:border-amber-300/40 hover:text-amber-100"
                  >
                    {plusCardCopy.tryReceiptBtn}
                  </button>
                  <button
                    type="button"
                    onClick={() => handlePostDownloadPreview("preview_collage")}
                    className="rounded-lg border border-white/15 bg-black/35 px-2 py-1.5 text-[11px] font-medium text-zinc-100 transition-colors hover:border-amber-300/40 hover:text-amber-100"
                  >
                    {plusCardCopy.tryCollageBtn}
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    trackEvent("share_card_post_download_nudge", {
                      platform: model.platform,
                      action: "unlock",
                    })
                    handleCleanUpgradeClick("post_download_clean_unlock")
                  }}
                  className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-amber-300 px-2.5 py-1.5 text-xs font-semibold text-zinc-950 transition-colors hover:bg-amber-200"
                >
                  <Lock className="h-3 w-3" aria-hidden="true" />
                  <span>{plusCardCopy.unlockToExport}</span>
                </button>
              </div>
            ) : !requiresPlusExport && !isPlus ? (
              <button
                type="button"
                onClick={() => handleCleanUpgradeClick("studio_clean_png_cta")}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-amber-300/30 bg-amber-400/10 px-3 py-2 text-xs font-semibold text-amber-200 transition-colors hover:bg-amber-400/20"
              >
                <Lock className="h-3.5 w-3.5 text-amber-300" aria-hidden="true" />
                <span>{plusCardCopy.unlockToExport}</span>
              </button>
            ) : null}
          </div>

          <p
            className={`hidden text-center text-xs lg:block ${
              previewError || actionState === "error" ? "text-red-300" : "text-zinc-500"
            }`}
            aria-live="polite"
          >
            <span>
              {previewError || actionState === "error"
                ? "Could not export the image in this browser. Please try again."
                : inAppBrowser
                  ? "In Instagram or TikTok? Tap ••• → Open in browser if saving is blocked."
                  : requiresPlusExport
                    ? plusCardCopy.previewEnabledHint
                    : actionState === "shared"
                      ? "PNG shared from your device."
                      : actionState === "copied"
                        ? "PNG copied to clipboard. Paste it anywhere you share."
                        : actionState === "downloaded"
                          ? "PNG downloaded locally. Attach it anywhere you choose."
                          : "100% local in this browser tab — never uploaded."}
            </span>
          </p>
        </div>

        {/* Right: Studio Controls */}
        <div className="min-w-0 space-y-5">
          <div className="flex items-start gap-3">
            <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border ${iconBadgeClass}`}>
              <ImageIcon className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h2 id={titleId} className="text-base font-semibold text-white sm:text-lg">
                {heading}
              </h2>
              <p className="mt-0.5 text-sm leading-6 text-zinc-400">{description}</p>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <span className="mb-2 block font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-zinc-500">
                Style
              </span>
              <div className="grid grid-cols-4 gap-1 rounded-xl border border-white/[0.08] bg-black/35 p-1">
                {TEMPLATE_OPTIONS.map((item) => {
                  const active = resolvedOptions.template === item.value
                  return (
                    <button
                      key={item.value}
                      type="button"
                      onClick={() =>
                        updateOption("template", item.value, "template", item.value, Boolean(item.plus))
                      }
                      className={`inline-flex items-center justify-center gap-1 rounded-lg px-1.5 py-1.5 text-[11px] font-semibold transition-colors sm:px-2 sm:text-xs ${
                        active
                          ? `border ${accentActiveClass}`
                          : "border border-transparent text-zinc-400 hover:text-white"
                      }`}
                    >
                      <span>{item.label}</span>
                      {item.plus && !isPlus && (
                        <Lock className="h-3 w-3 shrink-0 text-amber-300" aria-label={plusCardCopy.plusStyleLabel} />
                      )}
                    </button>
                  )
                })}
              </div>
            </div>

            <div>
              <span className="mb-2 block font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-zinc-500">
                Format
              </span>
              <div className="grid grid-cols-2 gap-1 rounded-xl border border-white/[0.08] bg-black/35 p-1">
                {ASPECT_OPTIONS.map((item) => {
                  const active = options.aspect === item.value
                  return (
                    <button
                      key={item.value}
                      type="button"
                      onClick={() => updateOption("aspect", item.value, "aspect", item.value)}
                      className={`rounded-lg px-2 py-1.5 text-xs font-semibold transition-colors ${
                        active
                          ? `border ${accentActiveClass}`
                          : "border border-transparent text-zinc-400 hover:text-white"
                      }`}
                    >
                      {item.label}
                    </button>
                  )
                })}
              </div>
            </div>
          </div>

          {/* Backdrop Selector: Video/Artist Collage + 2 Free Default + 2 Plus Themes + Custom Photo */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-zinc-500">
                Backdrop artwork
              </span>
              <div className="flex items-center gap-2">
                <label
                  htmlFor={uploadInputId}
                  onClick={() =>
                    trackEvent("custom_photo_picker_open", {
                      platform: model.platform,
                    })
                  }
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-amber-300/30 bg-amber-400/10 px-2.5 py-1 text-xs font-medium text-amber-100 transition-colors hover:bg-amber-400/20"
                >
                  <Upload className="h-3.5 w-3.5 text-amber-300" aria-hidden="true" />
                  <span>{resolvedOptions.artworkId === "custom" ? "Change photo" : "Use my photo"}</span>
                  {!isPlus && <Lock className="h-3 w-3 text-amber-300" aria-hidden="true" />}
                </label>
                <input
                  ref={uploadInputRef}
                  id={uploadInputId}
                  type="file"
                  accept="image/*"
                  onChange={(e) => void handlePhotoSelect(e)}
                  className="sr-only"
                />
                {resolvedOptions.customImage && (
                  <button
                    type="button"
                    onClick={handleClearCustomPhoto}
                    className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/[0.03] px-2 py-1 text-xs text-zinc-400 hover:text-white"
                  >
                    <X className="h-3 w-3" aria-hidden="true" />
                    Reset
                  </button>
                )}
              </div>
            </div>

            <div className="no-scrollbar -mx-1 flex snap-x gap-2.5 overflow-x-auto px-1 pb-1 sm:mx-0 sm:grid sm:max-w-xl sm:grid-cols-5 sm:gap-2 sm:overflow-visible sm:px-0 sm:pb-0">
              {/* Personalized Top Videos / Top Artists Collage Tile */}
              <button
                type="button"
                onClick={() => updateOption("artworkId", "collage", "artwork", "collage", true)}
                className={`group relative flex aspect-[3/4] w-[78px] shrink-0 snap-start flex-col items-center justify-center overflow-hidden rounded-xl border bg-gradient-to-br p-2 text-center transition-all sm:w-auto ${
                  isYoutube
                    ? "from-red-500/30 via-zinc-900 to-amber-500/20"
                    : "from-[#1DB954]/30 via-zinc-900 to-emerald-500/20"
                } ${
                  activeArtworkId === "collage"
                    ? "border-amber-300 ring-2 ring-amber-300/30"
                    : "border-amber-300/25 opacity-90 hover:border-amber-300/55 hover:opacity-100"
                }`}
              >
                {!isPlus && (
                  <span className="absolute right-1 top-1 inline-flex items-center rounded-full border border-amber-300/40 bg-zinc-950/85 p-1 text-amber-200">
                    <Lock className="h-2.5 w-2.5" aria-hidden="true" />
                  </span>
                )}
                <Grid2x2 className="h-5 w-5 text-amber-200" aria-hidden="true" />
                <span className="mt-1.5 line-clamp-2 text-[10px] font-semibold leading-tight text-white">
                  {isYoutube ? plusCardCopy.collageYoutubeLabel : plusCardCopy.collageSpotifyLabel}
                </span>
              </button>

              {orderedArtworks.map((art) => {
                const active = activeArtworkId === art.id
                const isPlusArt = art.platform !== effectiveArtPlatform
                return (
                  <button
                    key={art.id}
                    type="button"
                    onClick={() => updateOption("artworkId", art.id, "artwork", art.id, isPlusArt)}
                    className={`group relative aspect-[3/4] w-[78px] shrink-0 snap-start overflow-hidden rounded-xl border transition-all sm:w-auto ${
                      active
                        ? "border-white ring-2 ring-white/25"
                        : "border-white/10 opacity-80 hover:border-white/35 hover:opacity-100"
                    }`}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={art.src}
                      alt={art.label}
                      width={90}
                      height={120}
                      loading="lazy"
                      className="h-full w-full object-cover"
                    />
                    {isPlusArt && !isPlus && (
                      <span className="absolute right-1 top-1 inline-flex items-center rounded-full border border-amber-300/40 bg-zinc-950/85 p-1 text-amber-200">
                        <Lock className="h-2.5 w-2.5" aria-hidden="true" />
                      </span>
                    )}
                    <span className="absolute inset-x-1 bottom-1 truncate rounded-md bg-zinc-950/75 px-1.5 py-0.5 text-center text-[10px] font-medium text-zinc-100 backdrop-blur">
                      {art.label}
                    </span>
                  </button>
                )
              })}
            </div>

            {showBackdropSliders && (
              <div className="grid gap-3 rounded-xl border border-white/[0.08] bg-black/30 p-3 sm:grid-cols-2">
                <div>
                  <div className="mb-1 flex items-center justify-between text-[11px] text-zinc-300">
                    <label htmlFor={brightnessSliderId} className="inline-flex items-center gap-1 font-medium">
                      <SlidersHorizontal className="h-3 w-3 text-amber-300" aria-hidden="true" />
                      {plusCardCopy.brightnessLabel}
                    </label>
                    <span className="font-mono text-zinc-400">{`${options.brightness}%`}</span>
                  </div>
                  <input
                    id={brightnessSliderId}
                    type="range"
                    min={45}
                    max={125}
                    step={5}
                    value={options.brightness}
                    aria-valuetext={`${options.brightness}%`}
                    onChange={(e) =>
                      setOptions((prev) => ({ ...prev, brightness: Number(e.target.value) }))
                    }
                    className="h-6 w-full cursor-pointer accent-amber-300"
                  />
                </div>
                <div>
                  <div className="mb-1 flex items-center justify-between text-[11px] text-zinc-300">
                    <label htmlFor={blurSliderId} className="font-medium">
                      {plusCardCopy.blurLabel}
                    </label>
                    <span className="font-mono text-zinc-400">{`${options.blur ?? 0}px`}</span>
                  </div>
                  <input
                    id={blurSliderId}
                    type="range"
                    min={0}
                    max={14}
                    step={1}
                    value={options.blur ?? 0}
                    aria-valuetext={`${options.blur ?? 0} pixels`}
                    onChange={(e) =>
                      setOptions((prev) => ({ ...prev, blur: Number(e.target.value) }))
                    }
                    className="h-6 w-full cursor-pointer accent-amber-300"
                  />
                </div>
              </div>
            )}
          </div>

          {/* Dynamic Module Toggles + Signature */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <span className="mb-2 block font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-zinc-500">
                Top list
              </span>
              <div className="grid grid-cols-3 gap-1 rounded-xl border border-white/[0.08] bg-black/35 p-1">
                {TOP_COUNT_OPTIONS.map((item) => {
                  const active = options.topCount === item.value
                  return (
                    <button
                      key={item.value}
                      type="button"
                      onClick={() => updateOption("topCount", item.value, "top_count", String(item.value))}
                      className={`rounded-lg px-2 py-1.5 text-xs font-semibold transition-colors ${
                        active
                          ? `border ${accentActiveClass}`
                          : "border border-transparent text-zinc-400 hover:text-white"
                      }`}
                    >
                      {item.label}
                    </button>
                  )
                })}
              </div>
            </div>

            <div>
              <label
                htmlFor={signatureInputId}
                className="mb-2 block font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-zinc-500"
              >
                Signature (optional)
              </label>
              <input
                id={signatureInputId}
                type="text"
                maxLength={24}
                value={options.signature}
                onChange={(e) => setOptions((prev) => ({ ...prev, signature: e.target.value }))}
                placeholder="@handle"
                className="h-[38px] w-full rounded-xl border border-white/[0.08] bg-black/35 px-3 font-mono text-xs text-white placeholder:text-zinc-600 focus:border-white/30 focus:outline-none"
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            {hasHourlyData && (
              <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-white/[0.08] bg-white/[0.03] px-3 py-2 text-xs font-medium text-zinc-200 select-none">
                <input
                  type="checkbox"
                  checked={options.showRhythm}
                  onChange={(e) =>
                    updateOption("showRhythm", e.target.checked, "rhythm", e.target.checked ? "on" : "off")
                  }
                  className="h-3.5 w-3.5 rounded accent-white"
                />
                <span>24h DNA rhythm</span>
              </label>
            )}
            {hasRepeatItem && (
              <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-white/[0.08] bg-white/[0.03] px-3 py-2 text-xs font-medium text-zinc-200 select-none">
                <input
                  type="checkbox"
                  checked={options.showRepeat}
                  onChange={(e) =>
                    updateOption("showRepeat", e.target.checked, "repeat", e.target.checked ? "on" : "off")
                  }
                  className="h-3.5 w-3.5 rounded accent-white"
                />
                <span>{model.platform === "youtube" ? "Most replayed video" : model.platform === "tiktok" ? "Longest binge session" : "Top track on repeat"}</span>
              </label>
            )}
            <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-amber-300/25 bg-amber-400/[0.06] px-3 py-2 text-xs font-medium text-amber-100 select-none">
              <input
                type="checkbox"
                checked={Boolean(options.hideWatermark)}
                onChange={(e) =>
                  updateOption("hideWatermark", e.target.checked, "hide_watermark", e.target.checked ? "on" : "off", e.target.checked)
                }
                className="h-3.5 w-3.5 rounded accent-amber-300"
              />
              <span>{plusCardCopy.hideWatermark}</span>
              {!isPlus && <Lock className="h-3 w-3 text-amber-300" aria-hidden="true" />}
            </label>
          </div>

          {/* Mobile bottom export bar so users don't need to scroll back up after tweaking controls */}
          <div translate="no" className="notranslate flex flex-col gap-2 border-t border-white/[0.08] pt-4 lg:hidden">
            {requiresPlusExport ? (
              <Button
                key="mobile-plus-export"
                type="button"
                onClick={() => handleLockedExportClick("_mobile")}
                className="h-auto min-h-[44px] w-full whitespace-normal bg-amber-300 px-4 py-2.5 text-center font-semibold leading-snug text-zinc-950 hover:bg-amber-200"
              >
                <span className="inline-flex items-center justify-center gap-2">
                  <Lock className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{plusUnlockLabel}</span>
                </span>
              </Button>
            ) : (
              <Button
                key="mobile-free-export"
                type="button"
                onClick={handleDownloadClick}
                disabled={!preview || actionState === "downloading"}
                className="h-11 w-full bg-white font-semibold text-zinc-950 hover:bg-zinc-200"
              >
                {actionState === "downloading" || !preview ? (
                  <span key="m-dl-prep" className="inline-flex items-center">
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
                    <span>Preparing…</span>
                  </span>
                ) : actionState === "downloaded" ? (
                  <span key="m-dl-saved" className="inline-flex items-center">
                    <Check className="mr-2 h-4 w-4" aria-hidden="true" />
                    <span>Saved PNG</span>
                  </span>
                ) : (
                  <span key="m-dl-ready" className="inline-flex items-center">
                    <Download className="mr-2 h-4 w-4" aria-hidden="true" />
                    <span>Download PNG</span>
                  </span>
                )}
              </Button>
            )}

            {!requiresPlusExport && !isPlus && (actionState === "downloaded" || actionState === "shared") ? (
              <div className="space-y-2 rounded-xl border border-amber-300/30 bg-amber-400/[0.08] p-3 text-left">
                <p className="text-xs font-semibold leading-4 text-amber-100">
                  {plusCardCopy.postDownloadSaved}
                </p>
                <p className="text-xs leading-4 text-zinc-300">{plusCardCopy.postDownloadPrompt}</p>
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => handlePostDownloadPreview("preview_receipt")}
                    className="rounded-lg border border-white/15 bg-black/35 px-2 py-2 text-xs font-medium text-zinc-100 transition-colors hover:border-amber-300/40 hover:text-amber-100"
                  >
                    {plusCardCopy.tryReceiptBtn}
                  </button>
                  <button
                    type="button"
                    onClick={() => handlePostDownloadPreview("preview_collage")}
                    className="rounded-lg border border-white/15 bg-black/35 px-2 py-2 text-xs font-medium text-zinc-100 transition-colors hover:border-amber-300/40 hover:text-amber-100"
                  >
                    {plusCardCopy.tryCollageBtn}
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    trackEvent("share_card_post_download_nudge", {
                      platform: model.platform,
                      action: "unlock",
                    })
                    handleCleanUpgradeClick("post_download_clean_unlock_mobile")
                  }}
                  className="inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-lg bg-amber-300 px-3 text-xs font-semibold text-zinc-950 transition-colors hover:bg-amber-200"
                >
                  <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{plusCardCopy.unlockToExport}</span>
                </button>
              </div>
            ) : !requiresPlusExport && !isPlus ? (
              <button
                type="button"
                onClick={() => handleCleanUpgradeClick("studio_clean_png_cta_mobile")}
                className="inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-xl border border-amber-300/30 bg-amber-400/10 px-3 text-xs font-semibold text-amber-200 transition-colors hover:bg-amber-400/20"
              >
                <Lock className="h-3.5 w-3.5 text-amber-300" aria-hidden="true" />
                <span>{plusCardCopy.unlockToExport}</span>
              </button>
            ) : null}

            {!requiresPlusExport && (canNativeShare || canCopy) && (
              <div className={`grid gap-2 ${canNativeShare && canCopy ? "grid-cols-2" : "grid-cols-1"}`}>
                {canNativeShare && (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => void handleShare()}
                    disabled={!preview}
                    className="h-10 border-white/15 bg-white/[0.05] text-white hover:bg-white/10 hover:text-white"
                  >
                    {actionState === "shared" ? (
                      <span key="m-sh-done" className="inline-flex items-center">
                        <Check className="mr-1.5 h-4 w-4" aria-hidden="true" />
                        <span>Shared</span>
                      </span>
                    ) : (
                      <span key="m-sh-idle" className="inline-flex items-center">
                        <Share2 className="mr-1.5 h-4 w-4" aria-hidden="true" />
                        <span>Share</span>
                      </span>
                    )}
                  </Button>
                )}

                {canCopy && (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => void handleCopy()}
                    disabled={!preview}
                    className="h-10 border-white/15 bg-white/[0.05] text-white hover:bg-white/10 hover:text-white"
                  >
                    {actionState === "copied" ? (
                      <span key="m-cp-done" className="inline-flex items-center">
                        <Check className="mr-1.5 h-4 w-4" aria-hidden="true" />
                        <span>Copied</span>
                      </span>
                    ) : (
                      <span key="m-cp-idle" className="inline-flex items-center">
                        <Copy className="mr-1.5 h-4 w-4" aria-hidden="true" />
                        <span>Copy</span>
                      </span>
                    )}
                  </Button>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Native top-layer modal dialog with closedby="any" + Safari fallback */}
      <dialog
        ref={dialogRef}
        aria-label="Full-size share card preview"
        {...({ closedby: "any" } as Record<string, string>)}
        className="m-auto max-h-[92vh] max-w-[92vw] overflow-visible bg-transparent p-0 backdrop:bg-black/85 backdrop:backdrop-blur-md"
      >
        <div className="relative flex flex-col items-center gap-3">
          <button
            type="button"
            onClick={() => dialogRef.current?.close()}
            aria-label="Close preview"
            className="self-end inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/20 bg-zinc-900/90 text-white hover:bg-zinc-800"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
          {preview && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={preview.previewUrl}
              alt="Full-size DNA share card"
              width={preview.width}
              height={preview.height}
              draggable={isPlus}
              onContextMenu={!isPlus ? (e) => e.preventDefault() : undefined}
              className={`max-h-[76vh] w-auto rounded-2xl border border-white/15 shadow-2xl ${!isPlus ? "select-none" : ""}`}
            />
          )}
          {preview && (
            <div translate="no" className="notranslate flex flex-wrap items-center justify-center gap-2">
              <Button
                key="zoom-free-export"
                type="button"
                onClick={handleDownloadClick}
                disabled={actionState === "downloading"}
                className="h-10 bg-white px-4 text-xs font-semibold text-zinc-950 hover:bg-zinc-200"
              >
                {actionState === "downloading" ? (
                  <span key="z-dl-prep" className="inline-flex items-center">
                    <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                    <span>Preparing…</span>
                  </span>
                ) : actionState === "downloaded" ? (
                  <span key="z-dl-saved" className="inline-flex items-center">
                    <Check className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
                    <span>Saved PNG</span>
                  </span>
                ) : (
                  <span key="z-dl-ready" className="inline-flex items-center">
                    <Download className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
                    <span>Download PNG</span>
                  </span>
                )}
              </Button>

              {canNativeShare && (
                <Button
                  key="zoom-native-share"
                  type="button"
                  variant="outline"
                  onClick={() => void handleShare()}
                  className="h-10 border-white/20 bg-zinc-900/90 px-3.5 text-xs font-medium text-white hover:bg-zinc-800 hover:text-white"
                >
                  {actionState === "shared" ? (
                    <span key="z-sh-done" className="inline-flex items-center">
                      <Check className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
                      <span>Shared</span>
                    </span>
                  ) : (
                    <span key="z-sh-idle" className="inline-flex items-center">
                      <Share2 className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
                      <span>Share</span>
                    </span>
                  )}
                </Button>
              )}

              {!isPlus && (
                <Button
                  key="zoom-plus-unlock"
                  type="button"
                  onClick={() => {
                    dialogRef.current?.close()
                    trackEvent("recap_plus_gate_click", {
                      platform: model.platform,
                      feature: "zoom_dialog_clean_unlock",
                      surface: "dna_studio",
                      is_sample: Boolean(isSample),
                    })
                    onRequestPlusUpgrade?.({
                      previewCardUrl: preview.previewUrl,
                      contextHighlight: buildCardContextHighlight(),
                      freeDownloadFallback: null,
                    })
                  }}
                  className="h-10 border border-amber-300/40 bg-amber-400/15 px-3.5 text-xs font-semibold text-amber-200 hover:bg-amber-400/25"
                >
                  <Lock className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
                  {plusCardCopy.unlockToExport}
                </Button>
              )}
            </div>
          )}
        </div>
      </dialog>
    </section>
  )
}

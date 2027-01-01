"use client"

import type React from "react"
import { useCallback, useEffect, useId, useRef, useState, useSyncExternalStore } from "react"
import Link from "next/link"
import {
  AlertTriangle,
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  Clock3,
  ExternalLink,
  FileArchive,
  Ghost,
  Loader2,
  Play,
  ShieldCheck,
  Upload,
  X,
} from "lucide-react"

import CopyDesktopLinkButton from "@/components/copy-desktop-link-button"
import MobileOutputHero from "@/components/mobile/mobile-output-hero"
import {
  bucketDurationMs,
  bucketFileSize,
  bucketRecordCount,
  getSafeFileExt,
  trackEvent,
} from "@/lib/analytics"
import { localizeHome, type Locale } from "@/lib/i18n"
import { localizeTikTokGuidePath } from "@/lib/localized-tiktok-guides"
import { isInAppBrowser } from "@/lib/social-share"
import { localizeSpotifyPath } from "@/lib/spotify-i18n"
import type { TikTokDataset } from "@/lib/tiktok-analysis"
import { getTikTokContent, localizeTikTokPath } from "@/lib/tiktok-i18n"
import {
  TikTokImportError,
  type TikTokImportErrorCode,
  type TikTokImportErrorReason,
  type TikTokImportProgressEvent,
} from "@/lib/tiktok-import"
import type { TikTokSampleVariant } from "@/lib/tiktok-sample-datasets"
import { processTikTokFilesLocally } from "@/lib/tiktok-worker-client"
import { cn } from "@/lib/utils"

const TIKTOK_DOWNLOAD_DATA_URL = "https://www.tiktok.com/setting/download-your-data"

interface TikTokUploadProps {
  locale?: Locale
  compact?: boolean
  surface?: string
  exportGuideHref?: string
  onDatasetReady: (dataset: TikTokDataset) => void
  onOpenSample?: (variant: TikTokSampleVariant) => void
}

interface UploadErrorState {
  code: TikTokImportErrorCode
  reason: TikTokImportErrorReason
  message: string
}

const DESKTOP_COPY_LABELS: Record<
  Locale,
  {
    copy: string
    copied: string
    noFile: string
    openTikTok: string
    steps: string
    webViewBanner: string
    webViewCopy: string
    waitHeading: string
    waitTip: string
    waitCopy: string
    waitSample: string
  }
> = {
  en: {
    copy: "Copy link for desktop",
    copied: "Link copied",
    noFile: "No file yet?",
    openTikTok: "Open TikTok Download Data",
    steps: "See export steps",
    webViewBanner: "Using TikTok’s in-app browser? Open in Safari or Chrome for smoother ZIP uploads & HD poster saves.",
    webViewCopy: "Copy link",
    waitHeading: "TikTok usually prepares your ZIP in a few minutes to a few hours (valid 4 days)",
    waitTip: "Pick All data (or Activity → Watch History) and JSON — standard TXT ZIPs work too. Drop the whole .zip here once ready.",
    waitCopy: "Copy link to come back",
    waitSample: "Explore sample while waiting",
  },
  de: {
    copy: "Link für Desktop kopieren",
    copied: "Link kopiert",
    noFile: "Noch keine Datei?",
    openTikTok: "TikTok-Datenexport öffnen",
    steps: "Export-Schritte",
    webViewBanner: "Im TikTok-In-App-Browser? Öffne die Seite in Safari oder Chrome für stabilere ZIP-Uploads & HD-Exporte.",
    webViewCopy: "Link kopieren",
    waitHeading: "TikTok erstellt dein ZIP meist in Minuten bis wenigen Stunden (4 Tage gültig)",
    waitTip: "Wähle Alle Daten (oder Aktivität → Wiedergabeverlauf) und JSON — Standard-TXT-ZIPs funktionieren ebenfalls.",
    waitCopy: "Link zum Zurückkehren kopieren",
    waitSample: "Währenddessen Beispiel testen",
  },
  fr: {
    copy: "Copier le lien pour PC",
    copied: "Lien copié",
    noFile: "Pas encore de fichier ?",
    openTikTok: "Ouvrir le téléchargement TikTok",
    steps: "Voir les étapes",
    webViewBanner: "Dans le navigateur intégré TikTok ? Ouvrez dans Safari ou Chrome pour un import ZIP et une sauvegarde HD fiables.",
    webViewCopy: "Copier le lien",
    waitHeading: "TikTok prépare généralement votre ZIP en quelques minutes à quelques heures (valable 4 jours)",
    waitTip: "Choisissez Toutes les données (ou Activité → Historique) et JSON — les ZIP TXT standards fonctionnent aussi.",
    waitCopy: "Copier le lien pour revenir",
    waitSample: "Explorer l’exemple en attendant",
  },
  es: {
    copy: "Copiar enlace para PC",
    copied: "Enlace copiado",
    noFile: "¿Sin archivo aún?",
    openTikTok: "Abrir descarga de TikTok",
    steps: "Ver pasos",
    webViewBanner: "¿En el navegador interno de TikTok? Abre en Safari o Chrome para subir tu ZIP y guardar imágenes HD sin fallos.",
    webViewCopy: "Copiar enlace",
    waitHeading: "TikTok suele preparar tu ZIP en unos minutos o pocas horas (caduca en 4 días)",
    waitTip: "Elige Todos los datos (o Actividad → Historial) y JSON — los ZIP TXT estándar también funcionan.",
    waitCopy: "Copiar enlace para volver",
    waitSample: "Ver ejemplo mientras esperas",
  },
  ja: {
    copy: "PC用にリンクをコピー",
    copied: "コピーしました",
    noFile: "まだファイルがない場合：",
    openTikTok: "TikTok データダウンロード",
    steps: "取得手順を見る",
    webViewBanner: "TikTokアプリ内ブラウザで開いていますか？Safari / Chromeで開くとZIP選択や高画質保存がスムーズです。",
    webViewCopy: "リンクをコピー",
    waitHeading: "TikTok の ZIP 作成には通常数分〜数時間かかります（ダウンロード期限4日）",
    waitTip: "「すべてのデータ」と JSON 形式がおすすめです（標準の TXT 形式 ZIP もそのまま解析できます）。",
    waitCopy: "戻る用リンクをコピー",
    waitSample: "待ち時間にサンプルを見る",
  },
}

export default function TikTokUpload({
  locale = "en",
  compact = false,
  surface = "tiktok_hero",
  exportGuideHref,
  onDatasetReady,
  onOpenSample,
}: TikTokUploadProps) {
  const copy = getTikTokContent(locale).upload
  const desktopCopy = DESKTOP_COPY_LABELS[locale] ?? DESKTOP_COPY_LABELS.en
  const resolvedGuideHref = exportGuideHref ?? localizeTikTokGuidePath(locale)
  const isAnchorGuide = resolvedGuideHref.startsWith("#")
  const inputId = useId()
  const fileInputRef = useRef<HTMLInputElement | null>(null)
  const [isDragging, setIsDragging] = useState(false)
  const [isProcessing, setIsProcessing] = useState(false)
  const [progress, setProgress] = useState<TikTokImportProgressEvent | null>(null)
  const [errorState, setErrorState] = useState<UploadErrorState | null>(null)
  const [showExportWait, setShowExportWait] = useState(false)
  const [dismissedWebViewBanner, setDismissedWebViewBanner] = useState(false)
  const inAppBrowser = useSyncExternalStore(
    () => () => {},
    () => isInAppBrowser(),
    () => false,
  )

  const handleFiles = useCallback(
    async (fileList: FileList | File[]) => {
      const files = Array.from(fileList)
      if (files.length === 0) return

      const startedAt = performance.now()
      const totalBytes = files.reduce((sum, f) => sum + f.size, 0)
      const primaryExt = getSafeFileExt(files[0].name)
      const sizeBucket = bucketFileSize(totalBytes)
      const tiktokFormat =
        primaryExt === ".zip"
          ? "tiktok_zip"
          : primaryExt === ".json"
            ? "tiktok_json"
            : primaryExt === ".txt"
              ? "tiktok_txt"
              : "tiktok_other"

      setErrorState(null)
      setIsProcessing(true)
      setProgress({ progress: 6, stage: "reading_files", fileName: files[0].name })

      trackEvent("tiktok_upload_start", {
        surface,
        locale,
        file_count: files.length,
        size_bucket: sizeBucket,
        ext: primaryExt,
      })
      trackEvent("upload_file_selected", {
        platform: "tiktok",
        surface,
        locale,
        format: tiktokFormat,
        file_count: files.length,
        size_bucket: sizeBucket,
      })

      try {
        const dataset = await processTikTokFilesLocally(
          {
            files: files.map((file) => ({
              name: file.name,
              path: (file as File & { webkitRelativePath?: string }).webkitRelativePath || file.name,
              size: file.size,
              file,
            })),
          },
          {
            onProgress: (event) => setProgress(event),
          },
        )

        const watchBucket = bucketRecordCount(dataset.watchHistory.length)
        const durationBucket = bucketDurationMs(performance.now() - startedAt)
        trackEvent("tiktok_upload_success", {
          surface,
          locale,
          watch_bucket: watchBucket,
          merged_exports: dataset.mergedExportCount,
          schema: dataset.schemaVariant,
          duration_bucket: durationBucket,
        })
        trackEvent("upload_analysis_complete", {
          platform: "tiktok",
          surface,
          locale,
          format: tiktokFormat,
          record_count_bucket: watchBucket,
          duration_bucket: durationBucket,
        })

        setIsProcessing(false)
        setProgress(null)
        onDatasetReady(dataset)
      } catch (err) {
        setIsProcessing(false)
        setProgress(null)
        if (err instanceof TikTokImportError) {
          setErrorState({ code: err.code, reason: err.reason, message: err.message })
          trackEvent("tiktok_upload_error", {
            surface,
            locale,
            code: err.code,
            reason: err.reason,
            schema_hint: err.diagnostics?.schemaHint,
            has_other_activity: err.diagnostics?.hasOtherActivity,
          })
          trackEvent("upload_error", {
            platform: "tiktok",
            surface,
            locale,
            error_code: err.code,
            error_reason: err.reason,
            file_ext: primaryExt,
            size_bucket: sizeBucket,
            schema_hint: err.diagnostics?.schemaHint,
            has_other_activity: err.diagnostics?.hasOtherActivity,
          })
          return
        }
        const message = err instanceof Error ? err.message : "Could not process the selected TikTok file(s)."
        setErrorState({ code: "browser_failure", reason: "read_failed", message })
        trackEvent("tiktok_upload_error", { surface, locale, code: "browser_failure", reason: "read_failed" })
        trackEvent("upload_error", {
          platform: "tiktok",
          surface,
          locale,
          error_code: "browser_failure",
          error_reason: "read_failed",
          file_ext: primaryExt,
          size_bucket: sizeBucket,
        })
      } finally {
        if (fileInputRef.current) fileInputRef.current.value = ""
      }
    },
    [locale, onDatasetReady, surface],
  )

  const handleDrop = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault()
    setIsDragging(false)
    if (isProcessing) return
    if (event.dataTransfer.files && event.dataTransfer.files.length > 0) {
      void handleFiles(event.dataTransfer.files)
    }
  }

  const stageLabel = progress ? copy.stages[progress.stage] : ""
  const desktopShareUrl = `https://playbackstats.com${localizeTikTokPath(locale)}#tiktok-upload`

  useEffect(() => {
    const input = fileInputRef.current
    if (!input) return
    const handleCancel = () =>
      trackEvent("upload_picker_cancel", { platform: "tiktok", locale, surface, source: "files" })
    input.addEventListener("cancel", handleCancel)
    return () => input.removeEventListener("cancel", handleCancel)
  }, [locale, surface])

  const openFilePicker = () => {
    if (isProcessing) return
    trackEvent("upload_picker_open", { platform: "tiktok", locale, surface, source: "files" })
    if (fileInputRef.current) {
      fileInputRef.current.value = ""
      fileInputRef.current.click()
    }
  }

  return (
    <div id="tiktok-upload" className="w-full">
      <input
        ref={fileInputRef}
        id={inputId}
        type="file"
        multiple
        accept=".zip,.json,.txt"
        className="sr-only"
        onClick={(event) => event.stopPropagation()}
        onChange={(event) => {
          if (event.target.files) void handleFiles(event.target.files)
        }}
      />

      {inAppBrowser && !dismissedWebViewBanner && (
        <div
          role="note"
          className="mb-3 flex items-start justify-between gap-2.5 rounded-2xl border border-[#25F4EE]/30 bg-[#25F4EE]/[0.08] px-3.5 py-2.5 text-left text-xs text-zinc-200"
        >
          <div className="min-w-0 flex-1 space-y-2">
            <div className="flex items-start gap-2">
              <ExternalLink className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#25F4EE]" aria-hidden="true" />
              <p className="leading-5">{desktopCopy.webViewBanner}</p>
            </div>
            <CopyDesktopLinkButton
              url={desktopShareUrl}
              label={desktopCopy.webViewCopy}
              copiedLabel={desktopCopy.copied}
              surface="tiktok_webview_banner"
              showNativeShare
            />
          </div>
          <button
            type="button"
            onClick={() => setDismissedWebViewBanner(true)}
            aria-label="Dismiss in-app browser notice"
            className="rounded-lg p-1 text-zinc-400 transition-colors hover:bg-white/10 hover:text-white"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      )}

      {!compact && !isProcessing && (
        <div className="space-y-3.5 sm:hidden">
          <MobileOutputHero platform="tiktok" locale={locale} />
          <div className="flex flex-col gap-2.5">
            <button
              type="button"
              onClick={openFilePicker}
              className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl bg-[#FE2C55] px-4 text-sm font-semibold text-white shadow-lg shadow-[#FE2C55]/25 transition-colors hover:bg-[#EA284E] active:scale-[0.99]"
            >
              <Upload className="h-4 w-4" aria-hidden="true" />
              <span>{copy.selectFiles}</span>
            </button>
            {onOpenSample && (
              <button
                type="button"
                onClick={() => onOpenSample("heavy")}
                className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-2xl border border-[#FE2C55]/35 bg-[#FE2C55]/[0.1] px-4 text-sm font-semibold text-[#FFD0DA] transition-colors hover:bg-[#FE2C55]/20 active:scale-[0.99]"
              >
                <Play className="h-4 w-4 fill-current" aria-hidden="true" />
                <span>{copy.tryHeavy}</span>
              </button>
            )}
          </div>
          <div className="flex flex-wrap items-center justify-center gap-2">
            {onOpenSample && (
              <button
                type="button"
                onClick={() => onOpenSample("lurker")}
                className="inline-flex min-h-8 items-center gap-1.5 rounded-lg border border-white/12 bg-white/[0.04] px-3 py-1 text-xs font-medium text-zinc-200 transition-colors hover:text-white"
              >
                <Ghost className="h-3 w-3 text-zinc-400" aria-hidden="true" />
                <span>{copy.tryLurker}</span>
              </button>
            )}
            <CopyDesktopLinkButton
              url={desktopShareUrl}
              label={desktopCopy.copy}
              copiedLabel={desktopCopy.copied}
              surface={`tiktok_${surface}_mobile`}
              showNativeShare
            />
          </div>
          <div className="flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1 text-xs text-zinc-400">
            <span className="text-zinc-500">{desktopCopy.noFile}</span>
            <a
              href={TIKTOK_DOWNLOAD_DATA_URL}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => {
                setShowExportWait(true)
                trackEvent("tiktok_download_outbound_click", { surface: `${surface}_mobile`, locale })
              }}
              className="inline-flex min-h-[30px] items-center gap-1 font-medium text-[#FF859D] underline-offset-4 transition-colors hover:text-[#FFB3C2] hover:underline"
            >
              <span>{desktopCopy.openTikTok}</span>
              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
            <span className="text-zinc-700" aria-hidden="true">·</span>
            {isAnchorGuide ? (
              <a
                href={resolvedGuideHref}
                className="inline-flex min-h-[30px] items-center gap-1 font-medium text-zinc-300 underline-offset-4 transition-colors hover:text-white hover:underline"
              >
                <span>{desktopCopy.steps}</span>
                <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
            ) : (
              <Link
                href={resolvedGuideHref}
                className="inline-flex min-h-[30px] items-center gap-1 font-medium text-zinc-300 underline-offset-4 transition-colors hover:text-white hover:underline"
              >
                <span>{desktopCopy.steps}</span>
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            )}
          </div>
          <div className="flex items-center justify-center gap-1.5 text-[11px] text-zinc-500">
            <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-[#25F4EE]/80" aria-hidden="true" />
            <span>{copy.privacyNote}</span>
          </div>
        </div>
      )}

      <div className={!compact && !isProcessing ? "hidden sm:block" : ""}>
      <div
        role="button"
        tabIndex={0}
        aria-label={copy.selectFiles}
        onClick={openFilePicker}
        onKeyDown={(event) => {
          if (!isProcessing && (event.key === "Enter" || event.key === " ")) {
            event.preventDefault()
            openFilePicker()
          }
        }}
        onDragOver={(event) => {
          event.preventDefault()
          if (!isProcessing) setIsDragging(true)
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
        className={cn(
          "group relative cursor-pointer rounded-3xl border border-dashed text-center transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FE2C55]/60",
          compact ? "px-5 py-6" : "px-6 py-8 sm:px-8 sm:py-10",
          isDragging
            ? "border-[#FE2C55]/75 bg-[#FE2C55]/[0.09]"
            : "border-white/[0.14] bg-[#161823]/45 hover:border-[#FE2C55]/45 hover:bg-[#161823]/75",
        )}
      >

        <div className="flex flex-col items-center justify-center space-y-3.5 sm:space-y-4">
          <div
            className={cn(
              "flex items-center justify-center rounded-2xl ring-1 ring-inset transition-all",
              compact ? "h-12 w-12" : "h-14 w-14 sm:h-16 sm:w-16",
              isDragging
                ? "scale-105 bg-[#FE2C55]/20 text-white ring-[#FE2C55]/40 shadow-[-2px_0_0_rgba(37,244,238,0.45),2px_0_0_rgba(254,44,85,0.45)]"
                : "bg-[#161823] text-white ring-white/[0.12] shadow-[-1.5px_0_0_rgba(37,244,238,0.45),1.5px_0_0_rgba(254,44,85,0.55)]",
            )}
          >
            {isProcessing ? (
              <Loader2 className="h-6 w-6 animate-spin" aria-hidden="true" />
            ) : (
              <Upload className="h-6 w-6 transition-transform group-hover:-translate-y-0.5 sm:h-7 sm:w-7" aria-hidden="true" />
            )}
          </div>

          <div className="space-y-1.5">
            <h2 className={cn("font-semibold tracking-[-0.02em] text-white", compact ? "text-base" : "text-lg sm:text-xl")}>
              {copy.dropTitle}
            </h2>
            <p className="mx-auto max-w-md text-sm leading-6 text-zinc-400">
              {copy.dropSubtitle}{" "}
              <span className="font-medium text-[#FF6B8A] underline-offset-4 group-hover:underline">
                {copy.selectFiles}
              </span>
            </p>
          </div>

          {isProcessing && progress ? (
            <div className="w-full max-w-sm space-y-2 pt-2" role="status" aria-live="polite">
              <div className="flex items-center justify-between text-xs text-zinc-300">
                <span className="truncate">{stageLabel}</span>
                <span className="font-mono tabular-nums text-[#FF6B8A]">{progress.progress}%</span>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                <div
                  className="h-full rounded-full bg-[#FE2C55] transition-[width] duration-200"
                  style={{ width: `${Math.max(8, progress.progress)}%` }}
                />
              </div>
            </div>
          ) : (
            <>
              <div className="flex items-center gap-2 rounded-xl border border-white/[0.08] bg-black/30 px-3 py-2 text-xs text-zinc-400">
                <FileArchive className="h-3.5 w-3.5 shrink-0 text-[#FE2C55]" aria-hidden="true" />
                <span>TikTok .zip (JSON or TXT) · user_data_tiktok.json · Multi-ZIP merge</span>
              </div>

              <div className="flex items-center gap-2 text-xs text-zinc-500">
                <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-[#25F4EE]/80" aria-hidden="true" />
                <span>{copy.privacyNote}</span>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Quick actions row matching YouTube FileUploadForm */}
      {onOpenSample && (
        <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
          <button
            type="button"
            onClick={() => onOpenSample("heavy")}
            className="inline-flex min-h-8 items-center gap-1.5 rounded-lg border border-[#FE2C55]/30 bg-[#FE2C55]/[0.12] px-3 py-1 text-xs font-medium text-[#FFD0DA] transition-colors hover:border-[#FE2C55]/50 hover:bg-[#FE2C55]/20"
          >
            <Play className="h-3 w-3 fill-current" aria-hidden="true" />
            <span>{copy.tryHeavy}</span>
          </button>
          <button
            type="button"
            onClick={() => onOpenSample("lurker")}
            className="inline-flex min-h-8 items-center gap-1.5 rounded-lg border border-white/12 bg-white/[0.04] px-3 py-1 text-xs font-medium text-zinc-200 transition-colors hover:border-white/20 hover:bg-white/[0.08] hover:text-white"
          >
            <Ghost className="h-3 w-3 text-zinc-400" aria-hidden="true" />
            <span>{copy.tryLurker}</span>
          </button>
          {!compact && (
            <CopyDesktopLinkButton
              url={desktopShareUrl}
              label={desktopCopy.copy}
              copiedLabel={desktopCopy.copied}
              surface={`tiktok_${surface}`}
              showNativeShare
            />
          )}
        </div>
      )}

      {!compact && (
        <>
          <div className="mt-2.5 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 px-2 text-xs text-zinc-400">
            <span className="text-zinc-500">{desktopCopy.noFile}</span>
            <a
              href={TIKTOK_DOWNLOAD_DATA_URL}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => {
                setShowExportWait(true)
                trackEvent("tiktok_download_outbound_click", { surface, locale })
              }}
              className="inline-flex min-h-[30px] items-center gap-1 font-medium text-[#FF859D] underline-offset-4 transition-colors hover:text-[#FFB3C2] hover:underline"
            >
              <span>{desktopCopy.openTikTok}</span>
              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
            <span className="text-zinc-700" aria-hidden="true">·</span>
            {isAnchorGuide ? (
              <a
                href={resolvedGuideHref}
                className="inline-flex min-h-[30px] items-center gap-1 font-medium text-zinc-300 underline-offset-4 transition-colors hover:text-white hover:underline"
              >
                <span>{desktopCopy.steps}</span>
                <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
            ) : (
              <Link
                href={resolvedGuideHref}
                className="inline-flex min-h-[30px] items-center gap-1 font-medium text-zinc-300 underline-offset-4 transition-colors hover:text-white hover:underline"
              >
                <span>{desktopCopy.steps}</span>
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            )}
          </div>

          <p className="mt-2 rounded-xl border border-white/[0.07] bg-white/[0.02] px-3 py-2 text-center text-[11px] leading-5 text-zinc-400">
            <span className="font-semibold text-zinc-200">JSON &amp; TXT ZIPs supported:</span>{" "}
            <span>{copy.multiZipNote}</span>
          </p>
        </>
      )}
      </div>

      {showExportWait && !isProcessing && (
        <div
          role="region"
          aria-label="While TikTok prepares your data download"
          className="mt-3 rounded-2xl border border-[#FE2C55]/25 bg-zinc-900/90 p-4 text-left shadow-xl shadow-black/40"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-2 text-xs font-semibold text-white">
              <Clock3 className="h-4 w-4 shrink-0 text-[#FF859D]" aria-hidden="true" />
              <span>{desktopCopy.waitHeading}</span>
            </div>
            <button
              type="button"
              onClick={() => setShowExportWait(false)}
              aria-label="Dismiss TikTok export waiting guide"
              className="rounded-lg p-1 text-zinc-500 transition-colors hover:bg-white/10 hover:text-white"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
          <p className="mt-2 flex items-start gap-2 text-xs leading-5 text-zinc-400">
            <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#25F4EE]" aria-hidden="true" />
            <span>{desktopCopy.waitTip}</span>
          </p>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <CopyDesktopLinkButton
              url={desktopShareUrl}
              label={desktopCopy.waitCopy}
              copiedLabel={desktopCopy.copied}
              surface="tiktok_export_wait"
              showNativeShare
            />
            {onOpenSample && (
              <button
                type="button"
                onClick={() => onOpenSample("heavy")}
                className="inline-flex min-h-8 items-center gap-1.5 rounded-lg border border-[#FE2C55]/30 bg-[#FE2C55]/12 px-2.5 py-1 text-xs font-medium text-[#FFD0DA] transition-colors hover:bg-[#FE2C55]/20 hover:text-white"
              >
                <Play className="h-3 w-3 fill-current" aria-hidden="true" />
                <span>{desktopCopy.waitSample}</span>
              </button>
            )}
          </div>
        </div>
      )}

      {errorState && (
        <div
          role="alert"
          className="mt-3 rounded-2xl border border-[#FE2C55]/35 bg-[#FE2C55]/10 p-4 text-left text-xs leading-6 text-[#FFD0DA]"
        >
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#FF6B8A]" aria-hidden="true" />
            <div className="space-y-2">
              <p className="font-medium text-white">{errorState.message}</p>
              {errorState.code === "txt_export_not_supported" && (
                <Link
                  href={localizeTikTokGuidePath(locale)}
                  className="inline-flex items-center gap-1 font-semibold text-[#25F4EE] underline-offset-4 hover:underline"
                >
                  <span>{copy.txtErrorCta}</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              )}
              {errorState.reason === "youtube_export" && (
                <Link
                  href={localizeHome(locale)}
                  className="inline-flex items-center gap-1 font-semibold text-[#25F4EE] underline-offset-4 hover:underline"
                >
                  <span>Open YouTube Analyzer</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              )}
              {errorState.reason === "spotify_export" && (
                <Link
                  href={localizeSpotifyPath(locale)}
                  className="inline-flex items-center gap-1 font-semibold text-[#25F4EE] underline-offset-4 hover:underline"
                >
                  <span>Open Spotify Analyzer</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

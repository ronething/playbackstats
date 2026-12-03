"use client"

import type React from "react"

import Link from "next/link"
import { useRef, useState, useSyncExternalStore } from "react"
import { useRouter } from "next/navigation"
import { ArrowDown, ArrowUpRight, CheckCircle2, FileArchive, FileCode2, FileJson, Loader2, Play, ShieldCheck, Smartphone, Upload, X } from "lucide-react"

import CopyDesktopLinkButton from "@/components/copy-desktop-link-button"
import TakeoutWaitPanel from "@/components/takeout-wait-panel"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { createSampleYoutubeSession } from "@/lib/sample-datasets"
import {
  bucketDurationMs,
  bucketFileSize,
  bucketRecordCount,
  getSafeFileExt,
  trackEvent,
} from "@/lib/analytics"
import { saveYoutubeDashboard } from "@/lib/youtube-dashboard-storage"
import { setYoutubeDatasetSession, type InMemoryYoutubeSession } from "@/lib/youtube-dataset-store"
import {
  YoutubeImportError,
  asYoutubeImportError,
  getYoutubeFileSizeLimit,
  getYoutubeInputFormat,
  rankYoutubeHistoryPath,
  type ImportErrorGuidance,
  type YoutubeImportErrorCode,
  type YoutubeImportErrorReason,
  type YoutubeInputFormat,
} from "@/lib/youtube-import"
import { processYoutubeFileLocally } from "@/lib/youtube-worker-client"
import { getLandingContent, localizeHome, type Locale } from "@/lib/i18n"

const QUICK_ACTION_COPY: Record<Locale, { trySample: string; copyDesktop: string; copied: string }> = {
  en: { trySample: "Try sample recap", copyDesktop: "Copy link for desktop", copied: "Link copied" },
  de: { trySample: "Beispiel-Rückblick testen", copyDesktop: "Link für Desktop kopieren", copied: "Link kopiert" },
  fr: { trySample: "Essayer l’exemple", copyDesktop: "Copier le lien pour ordinateur", copied: "Lien copié" },
  es: { trySample: "Probar resumen de ejemplo", copyDesktop: "Copiar enlace para PC", copied: "Enlace copiado" },
  ja: { trySample: "サンプル集計を試す", copyDesktop: "PC用にリンクをコピー", copied: "コピーしました" },
}

interface SelectedFile {
  file: File
  inputFormat: YoutubeInputFormat
}

const IN_APP_BROWSER_PATTERN = /GSA\/|FBAN|FBAV|Instagram|Line\/|MicroMessenger|TikTok/i

function detectInAppBrowser(): boolean {
  if (typeof navigator === "undefined") return false
  return IN_APP_BROWSER_PATTERN.test(navigator.userAgent)
}

function nextFrame(): Promise<void> {
  return new Promise((resolve) => window.requestAnimationFrame(() => resolve()))
}

interface DroppedEntryLike {
  isFile: boolean
  isDirectory: boolean
  name: string
  fullPath?: string
  file?: (success: (file: File) => void, error?: () => void) => void
  createReader?: () => {
    readEntries: (success: (entries: DroppedEntryLike[]) => void, error?: () => void) => void
  }
}

async function readDirectoryEntries(entry: DroppedEntryLike): Promise<DroppedEntryLike[]> {
  const reader = entry.createReader?.()
  if (!reader) return []
  const all: DroppedEntryLike[] = []
  while (all.length < 500) {
    const batch = await new Promise<DroppedEntryLike[]>((resolve) => {
      reader.readEntries(resolve, () => resolve([]))
    })
    if (batch.length === 0) break
    all.push(...batch)
  }
  return all
}

async function resolveFileFromDroppedDirectory(root: DroppedEntryLike): Promise<File | null> {
  const candidates: Array<{ rank: number; file: File }> = []
  const queue: Array<{ entry: DroppedEntryLike; depth: number; path: string }> = [
    { entry: root, depth: 0, path: root.name },
  ]
  let visited = 0

  while (queue.length > 0 && visited < 500) {
    const current = queue.shift()!
    visited += 1
    if (current.entry.isDirectory) {
      if (current.depth >= 5 || current.entry.name === "__MACOSX") continue
      const children = await readDirectoryEntries(current.entry)
      for (const child of children) {
        queue.push({
          entry: child,
          depth: current.depth + 1,
          path: `${current.path}/${child.name}`,
        })
      }
    } else if (current.entry.isFile && current.entry.file) {
      const rank = rankYoutubeHistoryPath(current.path)
      if (rank <= 0) continue
      const file = await new Promise<File | null>((resolve) => {
        current.entry.file?.(resolve, () => resolve(null))
      })
      if (file) candidates.push({ rank, file })
    }
  }

  candidates.sort((left, right) => right.rank - left.rank || right.file.size - left.file.size)
  return candidates[0]?.file ?? null
}

interface FileUploadFormProps {
  locale?: Locale
  surface?: "landing" | "dashboard_empty" | "guide"
  exportGuideHref?: string
  onComplete?: (session: InMemoryYoutubeSession) => void
}

export default function FileUploadForm({
  locale = "en",
  surface = "landing",
  exportGuideHref = "#how-to-export",
  onComplete,
}: FileUploadFormProps) {
  const router = useRouter()
  const content = getLandingContent(locale).upload
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [selection, setSelection] = useState<SelectedFile | null>(null)
  const [isDragging, setIsDragging] = useState(false)
  const [isProcessing, setIsProcessing] = useState(false)
  const [progress, setProgress] = useState(0)
  const [progressStage, setProgressStage] = useState("")
  const [error, setError] = useState<ImportErrorGuidance | null>(null)
  const [showTakeoutWait, setShowTakeoutWait] = useState(false)
  const isInAppBrowser = useSyncExternalStore(
    () => () => {},
    detectInAppBrowser,
    () => false,
  )

  const handleOpenSample = () => {
    trackEvent("sample_recap_open", { platform: "youtube", locale, surface })
    const sampleSession = { ...createSampleYoutubeSession(), locale }
    setYoutubeDatasetSession(sampleSession)
    if (onComplete) {
      onComplete(sampleSession)
      return
    }
    const params = new URLSearchParams({ sample: "1", period: "2026" })
    if (locale !== "en") params.set("lang", locale)
    router.push(`/dashboard?${params.toString()}`)
  }

  const reportFailure = (
    code: YoutubeImportErrorCode,
    meta?: { file?: File; hasHtmlInZip?: boolean; reason?: YoutubeImportErrorReason },
  ) => {
    setError(content.errors[code])
    trackEvent("upload_error", {
      platform: "youtube",
      locale,
      surface,
      error_code: code,
      error_reason: meta?.reason ?? "unknown",
      file_ext: meta?.file ? getSafeFileExt(meta.file.name) : "unknown",
      size_bucket: meta?.file ? bucketFileSize(meta.file.size) : "0",
      has_html_in_zip: Boolean(meta?.hasHtmlInZip),
    })
  }

  const openFilePicker = () => {
    trackEvent("upload_picker_open", { platform: "youtube", locale, surface })
    fileInputRef.current?.click()
  }

  const validateAndSetFile = (file: File) => {
    setError(null)
    let inputFormat: YoutubeInputFormat
    try {
      inputFormat = getYoutubeInputFormat(file)
    } catch (validationError) {
      const importError = asYoutubeImportError(validationError)
      setSelection(null)
      if (fileInputRef.current) fileInputRef.current.value = ""
      reportFailure(importError.code, {
        file,
        hasHtmlInZip: importError.hasHtmlInZip,
        reason: importError.reason,
      })
      return
    }

    const limit = getYoutubeFileSizeLimit(inputFormat)
    if (file.size > limit) {
      setSelection(null)
      if (fileInputRef.current) fileInputRef.current.value = ""
      reportFailure("memory_exhaustion", {
        file,
        reason:
          inputFormat === "takeout_zip"
            ? "archive_too_large"
            : inputFormat === "youtube_html"
              ? "html_too_large"
              : "json_too_large",
      })
      return
    }
    setSelection({ file, inputFormat })
    trackEvent("upload_file_selected", {
      platform: "youtube",
      locale,
      surface,
      format: inputFormat,
      size_bucket: bucketFileSize(file.size),
    })
  }

  const handleDrop = async (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault()
    setIsDragging(false)
    const firstItem = event.dataTransfer.items?.[0] as (DataTransferItem & {
      webkitGetAsEntry?: () => DroppedEntryLike | null
    }) | undefined
    const entry = firstItem?.webkitGetAsEntry?.()
    if (entry?.isDirectory) {
      const resolvedFile = await resolveFileFromDroppedDirectory(entry)
      if (resolvedFile) {
        validateAndSetFile(resolvedFile)
      } else {
        setSelection(null)
        reportFailure("incorrect_takeout_path", { reason: "folder_drop" })
      }
      return
    }
    const droppedFile = event.dataTransfer.files[0]
    if (droppedFile) validateAndSetFile(droppedFile)
  }

  const removeFile = () => {
    setSelection(null)
    setError(null)
    setProgress(0)
    setProgressStage("")
    if (fileInputRef.current) fileInputRef.current.value = ""
  }

  const processFile = async () => {
    if (!selection) return
    const { file, inputFormat } = selection
    const startedAt = performance.now()
    setIsProcessing(true)
    setError(null)
    setProgress(8)
    setProgressStage(
      inputFormat === "takeout_zip"
        ? content.progress.archive
        : inputFormat === "youtube_html"
          ? content.progress.html
          : content.progress.json,
    )
    try {
      const requestedPeriod = new URLSearchParams(window.location.search).get("period")
      const { dataset, defaultSnapshot, sourceFormat, initialRange } = await processYoutubeFileLocally(file, {
        requestedPeriod,
        onProgress: (nextProgress, stage) => {
          setProgress(nextProgress)
          if (stage === "summaries") setProgressStage(content.progress.summaries)
        },
      })

      const nextSession: InMemoryYoutubeSession = { dataset, inputFormat, locale }
      setYoutubeDatasetSession(nextSession)

      setProgress(86)
      setProgressStage(content.progress.saving)
      await nextFrame()
      try {
        saveYoutubeDashboard(defaultSnapshot, { inputFormat, locale })
      } catch (storageError) {
        if (storageError instanceof DOMException && storageError.name === "QuotaExceededError") {
          throw new YoutubeImportError("memory_exhaustion", "The browser could not store the compact dashboard.", {
            reason: "storage_quota",
          })
        }
        throw new YoutubeImportError("browser_failure", "The browser could not store the compact dashboard.", {
          reason: "read_failed",
        })
      }

      trackEvent("upload_analysis_complete", {
        platform: "youtube",
        locale,
        surface,
        format: inputFormat,
        source_format: sourceFormat,
        record_count_bucket: bucketRecordCount(dataset.summary.totalRecords),
        duration_bucket: bucketDurationMs(performance.now() - startedAt),
      })

      setProgress(100)
      setProgressStage(content.progress.opening)
      await nextFrame()

      if (onComplete) {
        onComplete(nextSession)
        return
      }

      const dashboardParams = new URLSearchParams()
      if (locale !== "en") dashboardParams.set("lang", locale)
      if (initialRange !== "all") {
        dashboardParams.set("period", initialRange.startsWith("year:") ? initialRange.slice(5) : initialRange)
      }
      const query = dashboardParams.toString()
      router.push(query ? `/dashboard?${query}` : "/dashboard")
    } catch (processingError) {
      const importError = asYoutubeImportError(processingError)
      reportFailure(importError.code, {
        file,
        hasHtmlInZip: importError.hasHtmlInZip,
        reason: importError.reason,
      })
      setIsProcessing(false)
      setProgress(0)
      setProgressStage("")
    }
  }

  const file = selection?.file
  const isZip = selection?.inputFormat === "takeout_zip"
  const isHtml = selection?.inputFormat === "youtube_html"
  const isAnchorGuide = exportGuideHref.startsWith("#")

  return (
    <div className="w-full">
      {error && (
        <div role="alert" className="mb-4 rounded-2xl border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-100 animate-scale-in">
          <p className="font-semibold">{error.title}</p>
          <p className="mt-1 leading-6 text-red-100/80">{error.message}</p>
          <p className="mt-2 text-xs leading-5 text-zinc-400">{error.action}</p>
        </div>
      )}

      {!file ? (
        <>
          <div
            role="button"
            tabIndex={0}
            aria-label={content.chooseAriaLabel}
            className={`group relative cursor-pointer rounded-3xl border border-dashed p-6 text-center transition-all duration-300 sm:p-8 ${
              isDragging
                ? "scale-[1.01] border-red-400 bg-red-500/10"
                : "border-white/15 bg-white/[0.04] hover:border-white/25 hover:bg-white/[0.06]"
            }`}
            onDragOver={(event) => {
              event.preventDefault()
              setIsDragging(true)
            }}
            onDragLeave={(event) => {
              event.preventDefault()
              if (!event.currentTarget.contains(event.relatedTarget as Node)) setIsDragging(false)
            }}
            onDrop={handleDrop}
            onClick={openFilePicker}
            onKeyDown={(event) => {
              if (event.key === "Enter" || event.key === " ") {
                event.preventDefault()
                openFilePicker()
              }
            }}
          >
            <div className="flex flex-col items-center justify-center space-y-3.5 sm:space-y-4">
              <div className={`flex h-14 w-14 items-center justify-center rounded-2xl ring-1 ring-inset transition-all sm:h-16 sm:w-16 ${
                isDragging
                  ? "scale-105 bg-red-500/20 text-red-200 ring-red-400/35"
                  : "bg-red-500/15 text-red-300 ring-red-500/25"
              }`}>
                <Upload className="h-7 w-7 transition-transform group-hover:-translate-y-0.5 sm:h-8 sm:w-8" aria-hidden="true" />
              </div>
              <div className="space-y-1.5 sm:space-y-2">
                <h2 className="text-xl font-semibold text-white">
                  {isDragging ? content.dropTitle : content.idleTitle}
                </h2>
                <p className="text-sm leading-6 text-zinc-400">
                  {content.descriptionStart} <span className="font-medium text-red-300">{content.chooseFile}</span>
                </p>
              </div>
              <div className="flex items-center gap-2 rounded-xl border border-white/[0.08] bg-black/20 px-3 py-2 text-xs text-zinc-500">
                <FileArchive className="h-3.5 w-3.5 shrink-0 text-red-300" aria-hidden="true" />
                {content.formats}
              </div>
              <div className="flex items-center gap-2 text-xs text-zinc-500">
                <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-red-300" aria-hidden="true" />
                {content.localNote}
              </div>
            </div>
          </div>

          {/* Keep the file input outside the clickable dropzone so synthetic click() never bubbles back. */}
          <input
            ref={fileInputRef}
            id={`file-upload-${surface}`}
            type="file"
            accept=".json,.zip,.html,.htm,application/json,application/zip,application/x-zip-compressed,text/html"
            className="hidden"
            onChange={(event) => {
              const selectedFile = event.target.files?.[0]
              if (selectedFile) validateAndSetFile(selectedFile)
            }}
          />

          <p className="mt-2.5 flex items-center justify-center gap-1.5 px-2 text-center text-[11px] leading-4 text-zinc-500 sm:hidden">
            <Smartphone className="h-3.5 w-3.5 shrink-0 text-zinc-400" aria-hidden="true" />
            <span>{content.mobileFileHint}</span>
          </p>

          {isInAppBrowser && (
            <p className="mt-2 rounded-xl border border-amber-400/20 bg-amber-400/[0.08] px-3 py-2 text-center text-xs leading-5 text-amber-100">
              {content.inAppBrowserTip}
            </p>
          )}

          <div className="mt-3 flex flex-wrap items-center justify-center gap-2 px-1">
            <button
              type="button"
              onClick={handleOpenSample}
              className="inline-flex min-h-8 items-center gap-1.5 rounded-lg border border-red-400/25 bg-red-500/10 px-3 py-1 text-xs font-medium text-red-100 transition-colors hover:border-red-400/40 hover:bg-red-500/20"
            >
              <Play className="h-3 w-3 fill-current" aria-hidden="true" />
              <span>{QUICK_ACTION_COPY[locale].trySample}</span>
            </button>
            <CopyDesktopLinkButton
              url={
                locale === "en"
                  ? "https://playbackstats.com/?period=2026#upload"
                  : `https://playbackstats.com${localizeHome(locale)}#upload`
              }
              label={QUICK_ACTION_COPY[locale].copyDesktop}
              copiedLabel={QUICK_ACTION_COPY[locale].copied}
              surface={`youtube_${surface}`}
              showNativeShare
            />
          </div>

          <div className="mt-2.5 flex flex-wrap items-center justify-center gap-x-3 gap-y-1.5 px-2 text-xs text-zinc-400">
            <span className="text-zinc-500">{content.noFilePrompt}</span>
            <a
              href="https://takeout.google.com/"
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => {
                trackEvent("takeout_outbound_click", { surface, locale })
                setShowTakeoutWait(true)
              }}
              className="inline-flex min-h-[32px] items-center gap-1 font-medium text-red-200 underline-offset-4 transition-colors hover:text-red-100 hover:underline"
            >
              {content.openTakeout}
              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
            <span className="text-zinc-700" aria-hidden="true">·</span>
            {isAnchorGuide ? (
              <a
                href={exportGuideHref}
                className="inline-flex min-h-[32px] items-center gap-1 font-medium text-zinc-300 underline-offset-4 transition-colors hover:text-white hover:underline"
              >
                {content.seeExportSteps}
                <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
            ) : (
              <Link
                href={exportGuideHref}
                className="inline-flex min-h-[32px] items-center gap-1 font-medium text-zinc-300 underline-offset-4 transition-colors hover:text-white hover:underline"
              >
                {content.seeExportSteps}
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            )}
          </div>

          <TakeoutWaitPanel
            open={showTakeoutWait}
            onDismiss={() => setShowTakeoutWait(false)}
            onTrySample={handleOpenSample}
            desktopUrl={
              locale === "en"
                ? "https://playbackstats.com/?period=2026#upload"
                : `https://playbackstats.com${localizeHome(locale)}#upload`
            }
            surface={`youtube_${surface}`}
          />
        </>
      ) : (
        <Card className="animate-scale-in border-white/10 bg-zinc-900/80 p-5 text-white shadow-2xl shadow-black/20">
          <div className="flex items-center justify-between gap-4">
            <div className="flex min-w-0 items-center gap-4">
              <div className="relative shrink-0 rounded-xl bg-red-500/15 p-3">
                {isZip ? (
                  <FileArchive className="h-6 w-6 text-red-300" />
                ) : isHtml ? (
                  <FileCode2 className="h-6 w-6 text-red-300" />
                ) : (
                  <FileJson className="h-6 w-6 text-red-300" />
                )}
                {!isProcessing && <div className="absolute -right-1 -top-1 h-3 w-3 rounded-full border-2 border-zinc-900 bg-emerald-400" />}
              </div>
              <div className="min-w-0">
                <p className="truncate font-semibold">{file.name}</p>
                <p className="text-sm text-zinc-400">{(file.size / (1024 * 1024)).toFixed(2)} MB · {content.processedLocally}</p>
              </div>
            </div>
            <Button type="button" variant="ghost" size="icon" onClick={removeFile} disabled={isProcessing} className="shrink-0 rounded-full text-zinc-400 hover:bg-white/10 hover:text-white">
              <X className="h-4 w-4" />
              <span className="sr-only">{content.removeFile}</span>
            </Button>
          </div>

          {isProcessing ? (
            <div className="mt-5 space-y-3" aria-live="polite">
              <div className="relative h-2 overflow-hidden rounded-full bg-white/10">
                <div className="absolute inset-y-0 left-0 rounded-full bg-gradient-to-r from-red-600 to-red-300 transition-[width] duration-300" style={{ width: `${progress}%` }} />
              </div>
              <div className="flex items-center justify-between gap-4 text-sm">
                <div className="flex min-w-0 items-center gap-2 text-zinc-400">
                  {progress < 100 ? <Loader2 className="h-4 w-4 shrink-0 animate-spin text-red-300" /> : <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />}
                  <span className="truncate">{progressStage}</span>
                </div>
                <span className="shrink-0 font-mono font-semibold text-red-300">{progress}%</span>
              </div>
            </div>
          ) : (
            <Button type="button" className="mt-5 h-12 w-full bg-red-500 text-base font-semibold text-white hover:bg-red-400" onClick={processFile}>
              {content.analyze}
              <span className="ml-2 text-lg" aria-hidden="true">→</span>
            </Button>
          )}
        </Card>
      )}
    </div>
  )
}

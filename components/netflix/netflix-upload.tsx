"use client"

import type React from "react"
import { useEffect, useRef, useState } from "react"
import {
  AlertCircle,
  AlertTriangle,
  FileArchive,
  FileSpreadsheet,
  FolderOpen,
  Loader2,
  Play,
  ShieldCheck,
  UploadCloud,
} from "lucide-react"

import CopyDesktopLinkButton from "@/components/copy-desktop-link-button"
import MobileOutputHero from "@/components/mobile/mobile-output-hero"
import { Button } from "@/components/ui/button"
import {
  bucketDurationMs,
  bucketFileSize,
  bucketRecordCount,
  getSafeFileExt,
  trackEvent,
} from "@/lib/analytics"
import type { Locale } from "@/lib/i18n"
import type { NetflixDataset } from "@/lib/netflix-analysis"
import { getNetflixContent, localizeNetflixPath } from "@/lib/netflix-i18n"
import {
  NetflixImportError,
  type NetflixFileEntryInput,
  type NetflixImportProgressEvent,
} from "@/lib/netflix-import"
import { processNetflixFilesLocally } from "@/lib/netflix-worker-client"
import { cn } from "@/lib/utils"

interface NetflixUploadProps {
  locale?: Locale
  compact?: boolean
  surface?: string
  onComplete: (dataset: NetflixDataset) => void
  onOpenSample?: () => void
  isOpeningSample?: boolean
}

type DirectoryInputProps = React.InputHTMLAttributes<HTMLInputElement> & {
  directory?: string
  webkitdirectory?: string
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

const directoryInputProps: DirectoryInputProps = {
  directory: "",
  webkitdirectory: "",
}

async function readDroppedEntry(entry: DroppedEntryLike, prefix = ""): Promise<NetflixFileEntryInput[]> {
  if (entry.isFile && entry.file) {
    return new Promise((resolve) => {
      entry.file!(
        (file) => resolve([{ file, path: prefix ? `${prefix}/${file.name}` : file.name }]),
        () => resolve([]),
      )
    })
  }
  if (entry.isDirectory && entry.createReader) {
    const reader = entry.createReader()
    const results: NetflixFileEntryInput[] = []
    const dirPrefix = prefix ? `${prefix}/${entry.name}` : entry.name
    const readBatch = (): Promise<DroppedEntryLike[]> =>
      new Promise((resolve) => {
        reader.readEntries(
          (batch) => resolve(batch),
          () => resolve([]),
        )
      })
    let batch = await readBatch()
    while (batch.length > 0) {
      for (const child of batch) {
        const nested = await readDroppedEntry(child, dirPrefix)
        results.push(...nested)
      }
      batch = await readBatch()
    }
    return results
  }
  return []
}

export default function NetflixUpload({
  locale = "en",
  compact = false,
  surface = "landing",
  onComplete,
  onOpenSample,
  isOpeningSample = false,
}: NetflixUploadProps) {
  const copy = getNetflixContent(locale).upload
  const fileInputRef = useRef<HTMLInputElement | null>(null)
  const folderInputRef = useRef<HTMLInputElement | null>(null)

  const [isDragging, setIsDragging] = useState(false)
  const [isProcessing, setIsProcessing] = useState(false)
  const [progress, setProgress] = useState<NetflixImportProgressEvent | null>(null)
  const [error, setError] = useState<{ code: string; message: string } | null>(null)

  const desktopShareUrl = `https://playbackstats.com${localizeNetflixPath(locale)}#netflix-upload`

  useEffect(() => {
    const fileInput = fileInputRef.current
    const folderInput = folderInputRef.current
    const handleFileCancel = () =>
      trackEvent("upload_picker_cancel", { platform: "netflix", locale, surface, source: "files" })
    const handleFolderCancel = () =>
      trackEvent("upload_picker_cancel", { platform: "netflix", locale, surface, source: "folder" })
    fileInput?.addEventListener("cancel", handleFileCancel)
    folderInput?.addEventListener("cancel", handleFolderCancel)
    return () => {
      fileInput?.removeEventListener("cancel", handleFileCancel)
      folderInput?.removeEventListener("cancel", handleFolderCancel)
    }
  }, [locale, surface])

  const openFilePicker = (source: "files" | "folder") => {
    trackEvent("upload_picker_open", { platform: "netflix", locale, surface, source })
    const target = source === "folder" ? folderInputRef.current : fileInputRef.current
    if (target) {
      target.value = ""
      target.click()
    }
  }

  const runBatch = async (entries: NetflixFileEntryInput[]) => {
    if (entries.length === 0) return
    setError(null)
    setIsProcessing(true)
    setProgress({ progress: 4, stage: "unzipping", detail: "Inspecting local Netflix files…" })

    const totalBytes = entries.reduce((sum, entry) => sum + entry.file.size, 0)
    const primaryExt = getSafeFileExt(entries[0].file.name ?? entries[0].path ?? "")
    const sizeBucket = bucketFileSize(totalBytes)
    const inputFormat =
      primaryExt === ".zip"
        ? "netflix_zip"
        : primaryExt === ".csv"
          ? "netflix_csv"
          : "netflix_other"

    trackEvent("upload_file_selected", {
      platform: "netflix",
      surface,
      locale,
      format: inputFormat,
      file_count: entries.length,
      size_bucket: sizeBucket,
    })

    const startedAt = performance.now()
    try {
      const dataset = await processNetflixFilesLocally(
        { entries },
        {
          onProgress: (ev) => setProgress(ev),
        },
      )
      const durationMs = Math.round(performance.now() - startedAt)
      trackEvent("netflix_import_success", {
        surface,
        locale,
        mode: dataset.source.mode,
        events: dataset.events.length,
        has_roi: dataset.source.hasBillingRoi,
        profiles: dataset.profiles.length,
        duration_ms: durationMs,
      })
      trackEvent("upload_analysis_complete", {
        platform: "netflix",
        surface,
        locale,
        format: dataset.source.mode,
        record_count_bucket: bucketRecordCount(dataset.events.length),
        duration_bucket: bucketDurationMs(durationMs),
      })
      setIsProcessing(false)
      onComplete(dataset)
    } catch (err) {
      const durationMs = Math.round(performance.now() - startedAt)
      const code = err instanceof NetflixImportError ? err.code : "corrupt_archive"
      const message =
        err instanceof Error
          ? err.message
          : "Could not read this Netflix export. Drop NetflixViewingHistory.csv or netflix-report.zip."
      trackEvent("netflix_import_error", {
        surface,
        locale,
        code,
        duration_bucket: bucketDurationMs(durationMs),
      })
      trackEvent("upload_error", {
        platform: "netflix",
        surface,
        locale,
        error_code: code,
        file_ext: primaryExt,
        size_bucket: sizeBucket,
      })
      setError({ code, message })
      setIsProcessing(false)
    }
  }

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files
    if (!files || files.length === 0) return
    const entries: NetflixFileEntryInput[] = Array.from(files).map((file) => ({
      file,
      path: (file as File & { webkitRelativePath?: string }).webkitRelativePath || file.name,
    }))
    event.target.value = ""
    void runBatch(entries)
  }

  const handleDrop = async (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault()
    setIsDragging(false)
    const items = event.dataTransfer.items
    if (items && items.length > 0) {
      const entries: NetflixFileEntryInput[] = []
      const webkitEntries: DroppedEntryLike[] = []
      for (const item of Array.from(items)) {
        const maybe = (item as DataTransferItem & { webkitGetAsEntry?: () => DroppedEntryLike | null })
          .webkitGetAsEntry?.()
        if (maybe) webkitEntries.push(maybe)
      }
      if (webkitEntries.length > 0) {
        for (const entry of webkitEntries) {
          const nested = await readDroppedEntry(entry)
          entries.push(...nested)
        }
        if (entries.length > 0) {
          void runBatch(entries)
          return
        }
      }
    }
    const files = event.dataTransfer.files
    if (files && files.length > 0) {
      void runBatch(Array.from(files).map((file) => ({ file, path: file.name })))
    }
  }

  return (
    <div id="netflix-upload" className="w-full" translate="no">
      {!compact && (
        <div className="mb-5 sm:hidden">
          <MobileOutputHero platform="netflix" locale={locale} />
        </div>
      )}

      <div
        onDragOver={(e) => {
          e.preventDefault()
          setIsDragging(true)
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={(e) => void handleDrop(e)}
        className={cn(
          "relative rounded-3xl border border-dashed transition-all",
          compact ? "p-5" : "p-6 sm:p-8",
          isDragging
            ? "border-[#E50914] bg-[#E50914]/[0.12] shadow-[0_0_40px_rgba(229,9,20,0.2)]"
            : "border-white/15 bg-white/[0.03] hover:border-[#E50914]/45 hover:bg-white/[0.045]",
        )}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept=".zip,.csv,text/csv,application/zip"
          multiple
          className="sr-only"
          onChange={handleFileChange}
          aria-label={copy.selectFileLabel}
        />
        <input
          ref={folderInputRef}
          type="file"
          multiple
          className="sr-only"
          onChange={handleFileChange}
          aria-label={copy.selectFolderLabel}
          {...directoryInputProps}
        />

        {isProcessing ? (
          <div className="flex flex-col items-center justify-center py-6 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-[#E50914]/35 bg-[#E50914]/15 text-[#FCA5A5]">
              <Loader2 className="h-6 w-6 animate-spin" aria-hidden="true" />
            </div>
            <p className="mt-4 text-sm font-semibold text-white">
              {progress?.detail || "Analyzing Netflix export locally…"}
            </p>
            {progress?.fileName && (
              <p className="mt-1 max-w-full truncate font-mono text-xs text-zinc-400">
                {progress.fileName}
              </p>
            )}
            <div className="mt-4 h-1.5 w-full max-w-xs overflow-hidden rounded-full bg-white/10">
              <div
                className="h-full rounded-full bg-[#E50914] transition-all duration-200"
                style={{ width: `${Math.max(6, Math.min(100, progress?.progress ?? 12))}%` }}
              />
            </div>
          </div>
        ) : (
          <div className="flex flex-col items-center text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-[#E50914]/35 bg-[#E50914]/[0.14] text-[#FCA5A5]">
              <UploadCloud className="h-6 w-6" aria-hidden="true" />
            </div>

            <h2 className="mt-4 text-lg font-semibold tracking-tight text-white sm:text-xl">
              {copy.dropTitle}
            </h2>
            <p className="mt-1.5 max-w-md text-xs leading-5 text-zinc-400 sm:text-sm">
              {copy.dropSubtitle}
            </p>

            <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/12 bg-white/[0.04] px-2.5 py-1 text-[11px] font-medium text-zinc-200">
                <FileSpreadsheet className="h-3 w-3 text-zinc-400" aria-hidden="true" />
                {copy.trackQuickBadge}
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#E50914]/35 bg-[#E50914]/15 px-2.5 py-1 text-[11px] font-semibold text-[#FCA5A5]">
                <FileArchive className="h-3 w-3 text-[#F87171]" aria-hidden="true" />
                {copy.trackDeepBadge}
              </span>
            </div>

            <div className="mt-5 flex w-full flex-col gap-2.5 sm:w-auto sm:flex-row sm:flex-wrap sm:justify-center">
              <Button
                type="button"
                onClick={() => openFilePicker("files")}
                className="h-11 rounded-xl bg-[#E50914] px-5 text-sm font-semibold text-white shadow-lg shadow-[#E50914]/25 hover:bg-[#cc0812]"
              >
                <FileArchive className="mr-2 h-4 w-4" aria-hidden="true" />
                {copy.selectFileLabel}
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => openFilePicker("folder")}
                className="h-11 rounded-xl border-white/15 bg-white/[0.04] px-4 text-sm font-medium text-zinc-200 hover:bg-white/[0.09] hover:text-white"
              >
                <FolderOpen className="mr-2 h-4 w-4" aria-hidden="true" />
                {copy.selectFolderLabel}
              </Button>
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-center gap-3">
              {onOpenSample && (
                <button
                  type="button"
                  disabled={isOpeningSample}
                  onClick={onOpenSample}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-[#FCA5A5] transition-colors hover:text-white disabled:opacity-60"
                >
                  <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                  <span>{isOpeningSample ? copy.openingSampleLabel : copy.trySampleLabel}</span>
                </button>
              )}
              {!compact && (
                <CopyDesktopLinkButton
                  url={desktopShareUrl}
                  surface={`netflix_${surface}`}
                  showNativeShare
                />
              )}
            </div>

            <p className="mt-4 font-mono text-[11px] text-zinc-500">{copy.acceptedSummary}</p>
          </div>
        )}
      </div>

      {error && (
        <div
          role="alert"
          className="mt-3 flex items-start gap-2.5 rounded-2xl border border-amber-400/30 bg-amber-500/10 p-3.5 text-left text-xs leading-5 text-amber-100"
        >
          {error.code === "wrong_platform" ? (
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" aria-hidden="true" />
          ) : (
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" aria-hidden="true" />
          )}
          <div>
            <p className="font-semibold text-white">Could not load Netflix viewing history</p>
            <p className="mt-0.5 text-amber-100/90">{error.message}</p>
          </div>
        </div>
      )}

      <div className="mt-3 flex items-start gap-2 rounded-2xl border border-white/[0.07] bg-white/[0.02] px-3.5 py-2.5 text-[11.5px] leading-5 text-zinc-400">
        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" aria-hidden="true" />
        <span>{copy.privacyNote}</span>
      </div>
    </div>
  )
}

"use client"

import type React from "react"
import { useEffect, useRef, useState } from "react"
import {
  AlertCircle,
  AlertTriangle,
  FileArchive,
  FolderOpen,
  Loader2,
  Play,
  ShieldCheck,
  UploadCloud,
} from "lucide-react"

import CopyDesktopLinkButton from "@/components/copy-desktop-link-button"
import { Button } from "@/components/ui/button"
import MobileOutputHero from "@/components/mobile/mobile-output-hero"
import {
  bucketDurationMs,
  bucketFileSize,
  bucketRecordCount,
  getSafeFileExt,
  trackEvent,
} from "@/lib/analytics"
import type { AppleMusicDataset } from "@/lib/apple-music-analysis"
import { getAppleMusicContent, localizeAppleMusicPath } from "@/lib/apple-music-i18n"
import {
  AppleMusicImportError,
  type AppleMusicFileEntryInput,
  type AppleMusicImportProgressEvent,
} from "@/lib/apple-music-import"
import { processAppleMusicFilesLocally } from "@/lib/apple-music-worker-client"
import type { Locale } from "@/lib/i18n"
import { cn } from "@/lib/utils"

interface AppleMusicUploadProps {
  locale?: Locale
  compact?: boolean
  surface?: string
  onComplete: (dataset: AppleMusicDataset) => void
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

async function readDroppedEntry(entry: DroppedEntryLike, prefix = ""): Promise<AppleMusicFileEntryInput[]> {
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
    const results: AppleMusicFileEntryInput[] = []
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

export default function AppleMusicUpload({
  locale = "en",
  compact = false,
  surface = "landing",
  onComplete,
  onOpenSample,
  isOpeningSample = false,
}: AppleMusicUploadProps) {
  const copy = getAppleMusicContent(locale).upload
  const fileInputRef = useRef<HTMLInputElement | null>(null)
  const folderInputRef = useRef<HTMLInputElement | null>(null)

  const [isDragging, setIsDragging] = useState(false)
  const [isProcessing, setIsProcessing] = useState(false)
  const [progress, setProgress] = useState<AppleMusicImportProgressEvent | null>(null)
  const [error, setError] = useState<{ code: string; message: string } | null>(null)

  const desktopShareUrl = `https://playbackstats.com${localizeAppleMusicPath(locale)}#apple-music-upload`

  useEffect(() => {
    const fileInput = fileInputRef.current
    const folderInput = folderInputRef.current
    const handleFileCancel = () =>
      trackEvent("upload_picker_cancel", { platform: "apple-music", locale, surface, source: "files" })
    const handleFolderCancel = () =>
      trackEvent("upload_picker_cancel", { platform: "apple-music", locale, surface, source: "folder" })
    fileInput?.addEventListener("cancel", handleFileCancel)
    folderInput?.addEventListener("cancel", handleFolderCancel)
    return () => {
      fileInput?.removeEventListener("cancel", handleFileCancel)
      folderInput?.removeEventListener("cancel", handleFolderCancel)
    }
  }, [locale, surface])

  const openFilePicker = (source: "files" | "folder") => {
    trackEvent("upload_picker_open", { platform: "apple-music", locale, surface, source })
    const target = source === "folder" ? folderInputRef.current : fileInputRef.current
    if (target) {
      target.value = ""
      target.click()
    }
  }

  const runBatch = async (entries: AppleMusicFileEntryInput[]) => {
    if (entries.length === 0) return
    setError(null)
    setIsProcessing(true)
    setProgress({ progress: 4, stage: "unzipping", detail: "Reading local files…" })

    const totalBytes = entries.reduce((sum, entry) => sum + entry.file.size, 0)
    const primaryExt = getSafeFileExt(entries[0].file.name ?? entries[0].path ?? "")
    const sizeBucket = bucketFileSize(totalBytes)
    const inputFormat =
      primaryExt === ".zip"
        ? "apple_music_zip"
        : primaryExt === ".csv"
          ? "apple_music_csv"
          : primaryExt === ".json"
            ? "apple_music_json"
            : "apple_music_other"

    trackEvent("upload_file_selected", {
      platform: "apple-music",
      surface,
      locale,
      format: inputFormat,
      file_count: entries.length,
      size_bucket: sizeBucket,
    })

    const startedAt = performance.now()
    try {
      const dataset = await processAppleMusicFilesLocally(
        { entries },
        {
          onProgress: (ev) => setProgress(ev),
        },
      )
      const durationMs = Math.round(performance.now() - startedAt)
      trackEvent("apple_music_import_success", {
        surface,
        locale,
        format: dataset.source.format,
        plays: dataset.plays.length,
        has_roi: dataset.source.hasSubscriptionRoi,
        duration_ms: durationMs,
      })
      trackEvent("upload_analysis_complete", {
        platform: "apple-music",
        surface,
        locale,
        format: inputFormat,
        source_format: dataset.source.format,
        record_count_bucket: bucketRecordCount(dataset.plays.length),
        duration_bucket: bucketDurationMs(durationMs),
      })
      setIsProcessing(false)
      setProgress(null)
      onComplete(dataset)
    } catch (err) {
      setIsProcessing(false)
      setProgress(null)
      if (err instanceof AppleMusicImportError) {
        trackEvent("apple_music_import_error", {
          surface,
          locale,
          code: err.code,
          reason: err.reason,
        })
        trackEvent("upload_error", {
          platform: "apple-music",
          surface,
          locale,
          error_code: err.code,
          error_reason: err.reason,
          file_ext: primaryExt,
          size_bucket: sizeBucket,
        })
        setError({ code: err.code, message: err.message })
      } else {
        trackEvent("upload_error", {
          platform: "apple-music",
          surface,
          locale,
          error_code: "corrupt_archive",
          error_reason: "read_failed",
          file_ext: primaryExt,
          size_bucket: sizeBucket,
        })
        setError({
          code: "corrupt_archive",
          message: err instanceof Error ? err.message : "Could not read this Apple Music export.",
        })
      }
    }
  }

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const fileList = event.target.files
    if (!fileList || fileList.length === 0) return
    const entries: AppleMusicFileEntryInput[] = Array.from(fileList).map((file) => ({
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
      const collected: AppleMusicFileEntryInput[] = []
      const webkitItems = Array.from(items).map((item) =>
        (item as DataTransferItem & { webkitGetAsEntry?: () => DroppedEntryLike | null }).webkitGetAsEntry?.(),
      )
      if (webkitItems.some(Boolean)) {
        for (const entry of webkitItems) {
          if (entry) {
            collected.push(...(await readDroppedEntry(entry)))
          }
        }
        if (collected.length > 0) {
          void runBatch(collected)
          return
        }
      }
    }
    const files = Array.from(event.dataTransfer.files || [])
    if (files.length > 0) {
      void runBatch(files.map((file) => ({ file, path: file.name })))
    }
  }

  return (
    <div id="apple-music-upload" className="space-y-3">
      <input
        ref={fileInputRef}
        type="file"
        multiple
        accept=".zip,.csv,.json,application/zip,text/csv,application/json"
        className="sr-only"
        aria-label={copy.selectFiles}
        onChange={handleFileChange}
      />
      <input
        ref={folderInputRef}
        type="file"
        multiple
        {...directoryInputProps}
        className="sr-only"
        aria-label={copy.selectFolder}
        onChange={handleFileChange}
      />

      {!compact && !isProcessing && (
        <div className="space-y-4 sm:hidden">
          <MobileOutputHero platform="apple-music" locale={locale} />
          <div className="flex flex-col gap-2.5">
            {onOpenSample ? (
              <Button
                type="button"
                disabled={isOpeningSample}
                onClick={onOpenSample}
                className="h-[46px] w-full rounded-2xl border border-white/15 bg-gradient-to-b from-[#FF2F4B] to-[#FA233B] text-sm font-semibold text-white shadow-lg shadow-[#FA233B]/25 hover:brightness-110 active:scale-[0.99]"
              >
                <Play className="mr-1.5 h-4 w-4 fill-current" aria-hidden="true" />
                {copy.trySample}
              </Button>
            ) : null}
            <Button
              type="button"
              variant="outline"
              onClick={() => openFilePicker("files")}
              className="h-[46px] w-full rounded-2xl border-white/15 bg-white/[0.05] text-sm font-medium text-white hover:bg-white/10 active:scale-[0.99]"
            >
              <FileArchive className="mr-1.5 h-4 w-4 text-[#FB5C74]" aria-hidden="true" />
              {copy.selectFiles}
            </Button>
          </div>
          <div className="flex justify-center">
            <CopyDesktopLinkButton
              url={desktopShareUrl}
              surface={`apple_music_${surface}_mobile`}
              showNativeShare
            />
          </div>
          <div className="flex items-center justify-center gap-1.5 text-[11px] leading-4 text-zinc-500">
            <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-[#FB5C74]" aria-hidden="true" />
            <span>{copy.privacyNote}</span>
          </div>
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
          "relative rounded-[20px] border-2 border-dashed transition-all duration-200",
          !compact && !isProcessing && "hidden sm:block",
          compact ? "p-5" : "p-6 sm:p-8",
          isDragging
            ? "border-[#FA233B] bg-[#FA233B]/[0.12]"
            : "border-[#FA233B]/35 bg-[radial-gradient(ellipse_80%_55%_at_50%_0%,rgba(250,35,59,0.12),transparent_72%)] bg-zinc-950/80 hover:border-[#FA233B]/60",
        )}
      >
        {isProcessing && progress ? (
          <div className="space-y-4 py-3 text-left" role="status" aria-live="polite">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <Loader2 className="h-4 w-4 animate-spin text-[#FB5C74]" aria-hidden="true" />
                <span className="text-sm font-semibold text-white">
                  {progress.stage === "unzipping"
                    ? "Unpacking nested Apple ZIP…"
                    : progress.stage === "indexing"
                      ? "Indexing Daily Tracks & Track IDs…"
                      : progress.stage === "streaming"
                        ? "Streaming Play Activity.csv locally…"
                        : "Finalizing lifetime telemetry…"}
                </span>
              </div>
              <span className="font-mono text-xs font-semibold text-[#FDA4AF]">{progress.progress}%</span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-white/[0.08]">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#FA233B] to-[#FB5C74] transition-all duration-200"
                style={{ width: `${Math.max(6, progress.progress)}%` }}
              />
            </div>
            <p className="truncate font-mono text-xs text-zinc-400">
              {progress.detail || progress.fileName || "100% browser Web Worker · zero uploads"}
            </p>
          </div>
        ) : (
          <div className="text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-[#FA233B]/35 bg-[#FA233B]/15 text-[#FB5C74] shadow-[inset_0_1px_0_rgba(255,255,255,0.2)]">
              <UploadCloud className="h-5 w-5" aria-hidden="true" />
            </div>

            <h2 className={cn("mt-4 font-bold tracking-tight text-white", compact ? "text-base" : "text-lg")}>
              {copy.title}
            </h2>
            <p className="mx-auto mt-1.5 max-w-md text-xs leading-5 text-zinc-400 sm:text-[13px]">
              {copy.subtitle}
            </p>

            <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
              <Button
                type="button"
                onClick={() => openFilePicker("files")}
                className="h-10 rounded-xl border border-white/15 bg-gradient-to-b from-[#FF2F4B] to-[#FA233B] px-4 text-xs font-semibold text-white shadow-lg shadow-[#FA233B]/25 hover:brightness-110 active:scale-[0.98] sm:text-sm"
              >
                <FileArchive className="mr-1.5 h-4 w-4" aria-hidden="true" />
                {copy.selectFiles}
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => openFilePicker("folder")}
                className="h-10 rounded-xl border-white/15 bg-white/[0.04] px-3.5 text-xs font-medium text-zinc-200 hover:bg-white/[0.1] hover:text-white active:scale-[0.98]"
              >
                <FolderOpen className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
                {copy.selectFolder}
              </Button>
              {onOpenSample ? (
                <Button
                  type="button"
                  variant="ghost"
                  disabled={isOpeningSample}
                  onClick={onOpenSample}
                  className="h-10 rounded-xl border border-white/10 bg-white/[0.03] px-3.5 text-xs font-medium text-[#FDA4AF] hover:bg-[#FA233B]/15 hover:text-white"
                >
                  <Play className="mr-1.5 h-3.5 w-3.5 fill-current" aria-hidden="true" />
                  {copy.trySample}
                </Button>
              ) : null}
            </div>

            {!compact && (
              <div className="mt-3 flex justify-center">
                <CopyDesktopLinkButton
                  url={desktopShareUrl}
                  surface={`apple_music_${surface}`}
                  showNativeShare
                />
              </div>
            )}

            <div className="mt-4 flex items-center justify-center gap-1.5 text-[11px] leading-4 text-zinc-500">
              <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-[#FB5C74]" aria-hidden="true" />
              <span>{copy.privacyNote}</span>
            </div>
          </div>
        )}
      </div>

      {error ? (
        <div
          role="alert"
          className={cn(
            "rounded-2xl border p-4 text-left text-xs leading-5",
            error.code === "game_center_part2"
              ? "border-amber-400/40 bg-amber-500/10 text-amber-100"
              : "border-[#FA233B]/40 bg-[#FA233B]/10 text-rose-100",
          )}
        >
          <div className="flex items-start gap-2.5">
            {error.code === "game_center_part2" ? (
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" aria-hidden="true" />
            ) : (
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#FB5C74]" aria-hidden="true" />
            )}
            <div className="space-y-1">
              <p className="font-semibold text-white">
                {error.code === "game_center_part2" ? copy.part2HintTitle : "Could not read Apple Music export"}
              </p>
              <p className="text-zinc-200/90">
                {error.code === "game_center_part2" ? copy.part2HintBody : error.message}
              </p>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  )
}

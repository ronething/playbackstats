"use client"

import type React from "react"

import Link from "next/link"
import { useRef, useState } from "react"
import {
  AlertCircle,
  ArrowDown,
  ArrowUpRight,
  CheckCircle2,
  FileArchive,
  FileJson,
  Files,
  FolderOpen,
  Loader2,
  Play,
  ShieldCheck,
  UploadCloud,
  X,
} from "lucide-react"

import CopyDesktopLinkButton from "@/components/copy-desktop-link-button"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { localizeHome, type Locale } from "@/lib/i18n"
import { createSampleSpotifyDataset } from "@/lib/sample-datasets"
import { getSpotifyContent, localizeSpotifyPath } from "@/lib/spotify-i18n"
import {
  bucketDurationMs,
  bucketFileSize,
  bucketRecordCount,
  getSafeFileExt,
  trackEvent,
} from "@/lib/analytics"
import {
  analyzeSpotifyStreams,
  mergeSpotifyStreams,
  parseSpotifyExport,
  type SpotifyDataset,
  type SpotifyStream,
} from "@/lib/spotify-analysis"
import {
  SPOTIFY_EXCLUDED_FILE_PATTERN,
  SPOTIFY_STREAMING_FILE_PATTERN,
  SPOTIFY_ZIP_LIMITS,
  classifySpotifyEmptyUpload,
  extractSpotifyStreamsFromZip,
  isYoutubeTakeoutJson,
  isYoutubeTakeoutPath,
  type SpotifyEmptyUploadReason,
  type SpotifyEmptyUploadSignals,
} from "@/lib/spotify-import"
import { ZipReaderError } from "@/lib/zip-reader"

interface SpotifyUploadProps {
  onComplete: (dataset: SpotifyDataset) => void
  onOpenSample?: () => void
  isOpeningSample?: boolean
  locale?: Locale
  surface?: "landing" | "guide"
}

interface SelectedFiles {
  files: File[]
  ignoredCount: number
  hasTechnicalLogs: boolean
}

interface SpotifyErrorState {
  message: string
  code: string
  reason: string
}

type DirectoryInputProps = React.InputHTMLAttributes<HTMLInputElement> & {
  directory?: string
  webkitdirectory?: string
}

const directoryInputProps: DirectoryInputProps = {
  directory: "",
  webkitdirectory: "",
}

const MAX_SINGLE_JSON_BYTES = 250 * 1024 * 1024
const MAX_TOTAL_JSON_BYTES = 1024 * 1024 * 1024

function isZipFile(file: File): boolean {
  return (
    file.name.toLowerCase().endsWith(".zip") ||
    file.type === "application/zip" ||
    file.type === "application/x-zip-compressed"
  )
}

function isJsonFile(file: File): boolean {
  return file.name.toLowerCase().endsWith(".json") || file.type === "application/json"
}

function selectStreamingFiles(fileList: FileList | File[]): SelectedFiles {
  const allFiles = Array.from(fileList)
  const hasTechnicalLogs = allFiles.some(
    (file) => !isZipFile(file) && SPOTIFY_EXCLUDED_FILE_PATTERN.test(file.webkitRelativePath || file.name),
  )
  const zipFiles = allFiles.filter(isZipFile)
  const jsonFiles = allFiles.filter(
    (file) =>
      !isZipFile(file) &&
      isJsonFile(file) &&
      !SPOTIFY_EXCLUDED_FILE_PATTERN.test(file.webkitRelativePath || file.name),
  )
  const likelyStreamingFiles = jsonFiles.filter((file) =>
    SPOTIFY_STREAMING_FILE_PATTERN.test(file.webkitRelativePath || file.name),
  )
  const jsonCandidates = likelyStreamingFiles.length > 0 ? likelyStreamingFiles : jsonFiles
  const candidates = [...zipFiles, ...jsonCandidates]

  const seenFiles = new Set<string>()
  const files = candidates.filter((file) => {
    const identity = [file.webkitRelativePath || file.name, file.size, file.lastModified].join("|")
    if (seenFiles.has(identity)) return false
    seenFiles.add(identity)
    return true
  })

  return {
    files,
    ignoredCount: allFiles.length - files.length,
    hasTechnicalLogs,
  }
}

function describeSpotifyFormat(files: File[]): "spotify_zip" | "spotify_json" | "spotify_mixed" {
  const hasZip = files.some(isZipFile)
  const hasJson = files.some((file) => !isZipFile(file))
  if (hasZip && hasJson) return "spotify_mixed"
  return hasZip ? "spotify_zip" : "spotify_json"
}

function formatBytes(bytes: number): string {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`
}

function appendStreams(target: SpotifyStream[], source: SpotifyStream[]): void {
  for (let index = 0; index < source.length; index += 1) {
    target.push(source[index])
  }
}

function nextFrame(): Promise<void> {
  return new Promise((resolve) => window.requestAnimationFrame(() => resolve()))
}

export default function SpotifyUpload({
  onComplete,
  onOpenSample,
  isOpeningSample = false,
  locale = "en",
  surface = "landing",
}: SpotifyUploadProps) {
  const copy = getSpotifyContent(locale).upload
  const desktopUrl = `https://playbackstats.com${localizeSpotifyPath(locale)}`
  const fileInputRef = useRef<HTMLInputElement>(null)
  const directoryInputRef = useRef<HTMLInputElement>(null)
  const [selection, setSelection] = useState<SelectedFiles>({ files: [], ignoredCount: 0, hasTechnicalLogs: false })
  const [isDragging, setIsDragging] = useState(false)
  const [isProcessing, setIsProcessing] = useState(false)
  const [progress, setProgress] = useState(0)
  const [stage, setStage] = useState("")
  const [error, setError] = useState<SpotifyErrorState | null>(null)
  const youtubeHomePath = localizeHome(locale)

  const reportError = (message: string, errorCode: string, errorReason: string, sampleFiles?: File[]) => {
    setError({ message, code: errorCode, reason: errorReason })
    const firstFile = sampleFiles?.[0]
    const bytes = sampleFiles?.reduce((sum, file) => sum + file.size, 0) ?? 0
    trackEvent("upload_error", {
      platform: "spotify",
      locale,
      surface,
      error_code: errorCode,
      error_reason: errorReason,
      file_ext: firstFile ? getSafeFileExt(firstFile.name) : "none",
      size_bucket: bucketFileSize(bytes),
    })
  }

  const emptyReasonMessage = (reason: SpotifyEmptyUploadReason): string => {
    switch (reason) {
      case "youtube_export_in_spotify":
        return copy.errors.youtubeExport
      case "technical_logs_only":
        return copy.errors.technicalLogsOnly
      case "invalid_json":
        return copy.errors.invalidJson
      case "no_match_in_zip":
        return copy.errors.noMatchInZip
      case "empty_records":
        return copy.errors.emptyHistory
    }
  }

  const setFiles = (files: FileList | File[]) => {
    const rawFiles = Array.from(files)
    const nextSelection = selectStreamingFiles(rawFiles)
    setError(null)

    if (nextSelection.files.length === 0) {
      setSelection({ files: [], ignoredCount: 0, hasTechnicalLogs: false })
      if (rawFiles.some((file) => isYoutubeTakeoutPath(file.webkitRelativePath || file.name))) {
        reportError(
          copy.errors.youtubeExport,
          "incorrect_takeout_path",
          "youtube_export_in_spotify",
          rawFiles,
        )
        return
      }
      if (nextSelection.hasTechnicalLogs) {
        reportError(
          copy.errors.technicalLogsOnly,
          "empty_history",
          "technical_logs_only",
          rawFiles,
        )
        return
      }
      reportError(
        copy.errors.unsupportedFormat,
        "unsupported_format",
        "bad_extension",
        rawFiles,
      )
      return
    }

    const jsonSelectedFiles = nextSelection.files.filter((file) => !isZipFile(file))
    const totalJsonBytes = jsonSelectedFiles.reduce((sum, file) => sum + file.size, 0)
    const oversizedJsonFile = jsonSelectedFiles.find((file) => file.size > MAX_SINGLE_JSON_BYTES)
    const oversizedZip = nextSelection.files.find(
      (file) => isZipFile(file) && file.size > SPOTIFY_ZIP_LIMITS.archiveBytes,
    )
    if (oversizedZip || oversizedJsonFile || totalJsonBytes > MAX_TOTAL_JSON_BYTES) {
      setSelection({ files: [], ignoredCount: 0, hasTechnicalLogs: false })
      reportError(
        oversizedZip
          ? copy.errors.zipTooLarge
          : oversizedJsonFile
            ? copy.errors.jsonTooLarge
            : copy.errors.totalJsonTooLarge,
        "memory_exhaustion",
        oversizedZip ? "archive_too_large" : "json_too_large",
        nextSelection.files,
      )
      return
    }

    const totalBytes = nextSelection.files.reduce((sum, file) => sum + file.size, 0)
    setSelection(nextSelection)
    trackEvent("upload_file_selected", {
      platform: "spotify",
      locale,
      surface,
      format: describeSpotifyFormat(nextSelection.files),
      file_count: nextSelection.files.length,
      size_bucket: bucketFileSize(totalBytes),
    })
  }

  const clearSelection = () => {
    setSelection({ files: [], ignoredCount: 0, hasTechnicalLogs: false })
    setError(null)
    setProgress(0)
    setStage("")
    if (fileInputRef.current) fileInputRef.current.value = ""
    if (directoryInputRef.current) directoryInputRef.current.value = ""
  }

  const handleDrop = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault()
    setIsDragging(false)
    if (event.dataTransfer.files.length > 0) setFiles(event.dataTransfer.files)
  }

  const processFiles = async () => {
    if (selection.files.length === 0) return

    const startedAt = performance.now()
    const inputFormat = describeSpotifyFormat(selection.files)
    setIsProcessing(true)
    setError(null)
    setProgress(3)
    const extended: SpotifyStream[] = []
    const standard: SpotifyStream[] = []
    let recognizedFiles = 0
    let ignoredFiles = selection.ignoredCount
    const emptySignals: SpotifyEmptyUploadSignals = {
      hasYoutubeExport: false,
      hasTechnicalLogs: selection.hasTechnicalLogs,
      hasInvalidJson: false,
      hasStreamingCandidate: false,
      validJsonFiles: 0,
      hasZip: false,
    }

    try {
      for (let index = 0; index < selection.files.length; index += 1) {
        const file = selection.files[index]
        setStage(isZipFile(file) ? `${copy.stageExtracting} ${file.name}` : `${copy.stageReading} ${file.name}`)
        setProgress(Math.round(5 + (index / selection.files.length) * 72))
        await nextFrame()

        if (isZipFile(file)) {
          const extracted = await extractSpotifyStreamsFromZip(file)
          recognizedFiles += extracted.recognizedFiles
          ignoredFiles += extracted.ignoredFiles
          emptySignals.hasZip = true
          emptySignals.hasYoutubeExport ||= extracted.diagnostics.hasYoutubeExport
          emptySignals.hasTechnicalLogs ||= extracted.diagnostics.hasTechnicalLogs
          emptySignals.hasInvalidJson ||= extracted.diagnostics.hasInvalidJson
          emptySignals.hasStreamingCandidate ||= extracted.diagnostics.hasStreamingCandidate
          emptySignals.validJsonFiles += extracted.diagnostics.validJsonFiles
          appendStreams(extended, extracted.extended)
          appendStreams(standard, extracted.standard)
          continue
        }

        const filePath = file.webkitRelativePath || file.name
        if (isYoutubeTakeoutPath(filePath)) {
          emptySignals.hasYoutubeExport = true
          ignoredFiles += 1
          continue
        }
        if (SPOTIFY_STREAMING_FILE_PATTERN.test(filePath)) {
          emptySignals.hasStreamingCandidate = true
        }

        const text = await file.text()
        let data: unknown
        try {
          data = JSON.parse(text)
        } catch {
          emptySignals.hasInvalidJson = true
          ignoredFiles += 1
          continue
        }

        emptySignals.validJsonFiles += 1
        if (isYoutubeTakeoutJson(data)) {
          emptySignals.hasYoutubeExport = true
          ignoredFiles += 1
          continue
        }

        const parsed = parseSpotifyExport(data)
        if (parsed.extended.length + parsed.standard.length === 0) {
          ignoredFiles += 1
        } else {
          recognizedFiles += 1
          appendStreams(extended, parsed.extended)
          appendStreams(standard, parsed.standard)
        }
      }

      if (extended.length + standard.length === 0) {
        const classification = classifySpotifyEmptyUpload(emptySignals)
        reportError(
          emptyReasonMessage(classification.reason),
          classification.code,
          classification.reason,
          selection.files,
        )
        return
      }

      setProgress(82)
      setStage(copy.stageDedup)
      await nextFrame()
      const dataset = mergeSpotifyStreams(extended, standard, { recognizedFiles, ignoredFiles })

      setProgress(91)
      setStage(copy.stageBuilding)
      await nextFrame()
      analyzeSpotifyStreams(dataset)

      trackEvent("upload_analysis_complete", {
        platform: "spotify",
        locale,
        surface,
        format: inputFormat,
        source_format: dataset.source.format,
        record_count_bucket: bucketRecordCount(dataset.streams.length),
        duration_bucket: bucketDurationMs(performance.now() - startedAt),
      })

      setProgress(100)
      setStage(copy.stageReady)
      await nextFrame()
      onComplete(dataset)
    } catch (processingError) {
      if (processingError instanceof ZipReaderError) {
        reportError(
          processingError.code === "memory_exhaustion"
            ? copy.errors.zipMemoryLimit
            : copy.errors.zipReadFailed,
          processingError.code,
          processingError.reason,
          selection.files,
        )
      } else {
        const message = processingError instanceof Error
          ? processingError.message
          : copy.errors.genericFailed
        reportError(message, "browser_failure", "read_failed", selection.files)
      }
    } finally {
      setIsProcessing(false)
    }
  }

  const totalBytes = selection.files.reduce((sum, file) => sum + file.size, 0)
  const hasZip = selection.files.some(isZipFile)

  return (
    <div className="space-y-3.5">
      {error && (
        <div
          role="alert"
          data-error-reason={error.reason}
          className="flex items-start gap-3 rounded-2xl border border-red-500/25 bg-red-500/10 p-4 text-sm text-red-100"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-300" aria-hidden="true" />
          <div className="space-y-3">
            <p className="leading-6">{error.message}</p>
            {error.reason === "youtube_export_in_spotify" && (
              <Link
                href={youtubeHomePath}
                onClick={() =>
                  trackEvent("upload_error_recovery_click", {
                    platform: "spotify",
                    locale,
                    surface,
                    error_code: error.code,
                    error_reason: error.reason,
                    action: "open_youtube",
                  })
                }
                className="inline-flex min-h-9 items-center gap-1.5 rounded-xl bg-red-500 px-3.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-red-400"
              >
                <span>{copy.errors.openYoutubeAnalyzer}</span>
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            )}
            {(error.reason === "technical_logs_only" ||
              error.reason === "no_match_in_zip" ||
              error.reason === "empty_records") && (
              <a
                href="https://www.spotify.com/account/privacy/"
                target="_blank"
                rel="noopener noreferrer"
                onClick={() =>
                  trackEvent("upload_error_recovery_click", {
                    platform: "spotify",
                    locale,
                    surface,
                    error_code: error.code,
                    error_reason: error.reason,
                    action: "open_spotify_privacy",
                  })
                }
                className="inline-flex min-h-9 items-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.06] px-3.5 py-1.5 text-xs font-medium text-white transition-colors hover:bg-white/[0.12]"
              >
                <span>{copy.errors.openSpotifyPrivacy}</span>
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
            )}
          </div>
        </div>
      )}

      {selection.files.length === 0 ? (
        <>
          <div
            className={`rounded-3xl border border-dashed p-6 transition-all sm:p-8 ${
              isDragging
                ? "scale-[1.01] border-[#1DB954] bg-[#1DB954]/10"
                : "border-white/15 bg-white/[0.04] hover:border-white/25 hover:bg-white/[0.06]"
            }`}
            onDragEnter={(event) => {
              event.preventDefault()
              setIsDragging(true)
            }}
            onDragOver={(event) => event.preventDefault()}
            onDragLeave={(event) => {
              if (!event.currentTarget.contains(event.relatedTarget as Node)) setIsDragging(false)
            }}
            onDrop={handleDrop}
          >
            <div className="mx-auto flex max-w-md flex-col items-center text-center">
              <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#1DB954]/15 text-[#4ade80] ring-1 ring-inset ring-[#1DB954]/25 sm:mb-5 sm:h-16 sm:w-16">
                <UploadCloud className="h-7 w-7 sm:h-8 sm:w-8" aria-hidden="true" />
              </div>
              <h2 className="text-xl font-semibold text-white">{copy.title}</h2>
              <p className="mt-2 text-sm leading-6 text-zinc-400">
                {copy.subtitleBeforeZip} <span className="font-medium text-emerald-200">.zip</span>{" "}
                {copy.subtitleAfterZip}
              </p>

              <div className="mt-5 flex w-full flex-col gap-3 sm:mt-6 sm:flex-row">
                <Button
                  type="button"
                  className="h-11 flex-1 bg-[#1DB954] font-semibold text-zinc-950 hover:bg-[#1ed760]"
                  onClick={() => {
                    trackEvent("upload_picker_open", { platform: "spotify", locale, surface, source: "files" })
                    fileInputRef.current?.click()
                  }}
                >
                  <Files className="mr-2 h-4 w-4" aria-hidden="true" />
                  {copy.chooseZipOrJson}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  className="h-11 flex-1 border-white/15 bg-white/[0.04] text-white hover:bg-white/10 hover:text-white"
                  onClick={() => {
                    trackEvent("upload_picker_open", { platform: "spotify", locale, surface, source: "folder" })
                    directoryInputRef.current?.click()
                  }}
                >
                  <FolderOpen className="mr-2 h-4 w-4" aria-hidden="true" />
                  {copy.chooseFolder}
                </Button>
              </div>

              <input
                ref={fileInputRef}
                className="hidden"
                type="file"
                accept=".zip,.json,application/zip,application/x-zip-compressed,application/json"
                multiple
                onChange={(event) => event.target.files && setFiles(event.target.files)}
              />
              <input
                ref={directoryInputRef}
                className="hidden"
                type="file"
                multiple
                {...directoryInputProps}
                onChange={(event) => event.target.files && setFiles(event.target.files)}
              />

              <div className="mt-5 flex items-center gap-2 text-xs text-zinc-500">
                <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-[#4ade80]" aria-hidden="true" />
                {copy.privacyLine}
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-white/[0.08] bg-white/[0.025] p-3.5 text-left">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-semibold text-zinc-200">
                {copy.waitPrompt}
              </p>
              <a
                href="#how-to-export"
                className="inline-flex items-center gap-1 text-[11px] font-medium text-zinc-400 underline-offset-4 transition-colors hover:text-white hover:underline"
              >
                <span>{copy.exportStepsLink}</span>
                <ArrowDown className="h-3 w-3" aria-hidden="true" />
              </a>
            </div>
            <p className="mt-1 text-xs leading-5 text-zinc-400">
              {copy.waitBodyBeforeStrong}{" "}
              <strong className="font-medium text-zinc-200">{copy.waitBodyStrong}</strong>{" "}
              {copy.waitBodyAfterStrong}
            </p>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <a
                href="https://www.spotify.com/account/privacy/"
                target="_blank"
                rel="noopener noreferrer"
                onClick={() =>
                  trackEvent("spotify_privacy_outbound_click", {
                    platform: "spotify",
                    surface: surface === "guide" ? "guide_upload" : "hero_upload",
                    locale,
                  })
                }
                className="inline-flex min-h-8 items-center gap-1 rounded-lg border border-[#1DB954]/35 bg-[#1DB954]/12 px-3 py-1 text-xs font-semibold text-emerald-200 transition-colors hover:border-[#1DB954]/60 hover:bg-[#1DB954]/20"
              >
                <span>{copy.openPrivacy}</span>
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
              <button
                type="button"
                disabled={isOpeningSample}
                onClick={() => {
                  if (onOpenSample) {
                    onOpenSample()
                    return
                  }
                  trackEvent("sample_recap_open", { platform: "spotify", surface, locale })
                  onComplete(createSampleSpotifyDataset())
                }}
                className="inline-flex min-h-8 items-center gap-1.5 rounded-lg border border-white/15 bg-white/[0.04] px-3 py-1 text-xs font-medium text-zinc-200 transition-colors hover:border-white/25 hover:bg-white/[0.09] hover:text-white disabled:opacity-70"
              >
                <Play className="h-3 w-3 fill-current text-[#4ade80]" aria-hidden="true" />
                <span>{isOpeningSample ? copy.openingSample : copy.trySample}</span>
              </button>
              <CopyDesktopLinkButton
                url={desktopUrl}
                label={copy.copyDesktopLabel}
                copiedLabel={copy.copiedDesktopLabel}
                surface="spotify_landing"
                showNativeShare
              />
            </div>
          </div>
        </>
      ) : (
        <Card className="border-white/10 bg-zinc-900/80 text-white shadow-2xl shadow-black/20">
          <CardContent className="p-5 sm:p-6">
            <div className="flex items-start justify-between gap-4">
              <div className="flex min-w-0 items-start gap-3">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#1DB954]/15 text-[#4ade80]">
                  {hasZip ? <FileArchive className="h-5 w-5" aria-hidden="true" /> : <FileJson className="h-5 w-5" aria-hidden="true" />}
                </div>
                <div className="min-w-0">
                  <p className="font-semibold">
                    {selection.files.length} Spotify {selection.files.length === 1 ? copy.fileSingular : copy.filePlural}
                  </p>
                  <p className="mt-1 text-sm text-zinc-400">
                    {formatBytes(totalBytes)} {copy.selectedSuffix}
                    {selection.ignoredCount > 0 ? ` · ${selection.ignoredCount} ${copy.ignoredSuffix}` : ""}
                  </p>
                </div>
              </div>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                disabled={isProcessing}
                className="shrink-0 rounded-full text-zinc-400 hover:bg-white/10 hover:text-white"
                onClick={clearSelection}
              >
                <X className="h-4 w-4" aria-hidden="true" />
                <span className="sr-only">{copy.clearSelectionAria}</span>
              </Button>
            </div>

            <div className="mt-4 max-h-32 space-y-1 overflow-auto rounded-xl border border-white/10 bg-black/20 p-3 text-xs text-zinc-400">
              {selection.files.slice(0, 8).map((file) => (
                <div key={`${file.webkitRelativePath}-${file.name}-${file.size}`} className="flex items-center justify-between gap-4">
                  <span className="truncate">{file.webkitRelativePath || file.name}</span>
                  <span className="shrink-0 font-mono text-zinc-500">{formatBytes(file.size)}</span>
                </div>
              ))}
              {selection.files.length > 8 && (
                <p>
                  {copy.moreFilesPrefix} {selection.files.length - 8} {copy.moreFilesSuffix}
                </p>
              )}
            </div>

            {isProcessing ? (
              <div className="mt-5 space-y-3" aria-live="polite">
                <div className="h-2 overflow-hidden rounded-full bg-white/10">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#1DB954] to-emerald-300 transition-[width] duration-300"
                    style={{ width: `${progress}%` }}
                  />
                </div>
                <div className="flex items-center justify-between gap-4 text-sm">
                  <span className="flex min-w-0 items-center gap-2 text-zinc-400">
                    {progress === 100 ? (
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-[#4ade80]" />
                    ) : (
                      <Loader2 className="h-4 w-4 shrink-0 animate-spin text-[#4ade80]" />
                    )}
                    <span className="truncate">{stage}</span>
                  </span>
                  <span className="shrink-0 font-mono text-[#4ade80]">{progress}%</span>
                </div>
              </div>
            ) : (
              <Button
                type="button"
                className="mt-5 h-12 w-full bg-[#1DB954] text-base font-semibold text-zinc-950 hover:bg-[#1ed760]"
                onClick={processFiles}
              >
                {copy.analyzeCta}
              </Button>
            )}
          </CardContent>
        </Card>
      )}

      <p className="text-center text-xs leading-5 text-zinc-500">
        {copy.bestResultsBeforeZip} <strong className="font-medium text-zinc-400">my_spotify_data.zip</strong>{" "}
        {copy.bestResultsMiddle}{" "}
        <strong className="font-medium text-zinc-400">Streaming_History_Audio_*.json</strong>{" "}
        {copy.bestResultsAfterStandard}{" "}
        <strong className="font-medium text-zinc-400">StreamingHistory_music_*.json</strong>
      </p>
    </div>
  )
}

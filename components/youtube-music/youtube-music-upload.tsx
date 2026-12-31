"use client"

import type React from "react"
import { useEffect, useRef, useState, useSyncExternalStore } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import {
  AlertCircle,
  ArrowUpRight,
  CheckCircle2,
  FileArchive,
  FileCode2,
  FileJson,
  FolderOpen,
  Loader2,
  Music,
  Play,
  ShieldCheck,
  Upload,
  X,
} from "lucide-react"

import { Button } from "@/components/ui/button"
import MobileOutputHero from "@/components/mobile/mobile-output-hero"
import { bucketDurationMs, bucketFileSize, bucketRecordCount, getSafeFileExt, trackEvent } from "@/lib/analytics"
import { getLandingContent, type Locale } from "@/lib/i18n"
import { localizeAppleMusicPath } from "@/lib/apple-music-i18n"
import { localizeSpotifyPath } from "@/lib/spotify-i18n"
import { localizeTikTokPath } from "@/lib/tiktok-i18n"
import { getYoutubeMusicContent } from "@/lib/youtube-music-i18n"
import { getYoutubeDatasetSession, setYoutubeDatasetSession, type InMemoryYoutubeSession } from "@/lib/youtube-dataset-store"
import {
  YoutubeImportError,
  asYoutubeImportError,
  getYoutubeFileSizeLimit,
  getYoutubeInputFormat,
  rankYoutubeHistoryPath,
  type YoutubeInputFormat,
} from "@/lib/youtube-import"
import { resolveYoutubeUploadRecovery, type ResolvedUploadRecovery } from "@/lib/youtube-upload-recovery"
import { processYoutubeFileLocally } from "@/lib/youtube-worker-client"

interface SelectedFile {
  file: File
  inputFormat: YoutubeInputFormat
}

interface YoutubeMusicUploadProps {
  locale?: Locale
  onComplete: (session: InMemoryYoutubeSession) => void
  onOpenSample: () => void
  isOpeningSample?: boolean
}

const TAKEOUT_YOUTUBE_URL = "https://takeout.google.com/settings/takeout/custom/youtube"

const subscribeNoop = () => () => {}

export default function YoutubeMusicUpload({
  locale = "en",
  onComplete,
  onOpenSample,
  isOpeningSample = false,
}: YoutubeMusicUploadProps) {
  const router = useRouter()
  const copy = getYoutubeMusicContent(locale).upload
  const uploadGuidance = getLandingContent(locale).upload.errors
  const fileInputRef = useRef<HTMLInputElement>(null)
  const folderInputRef = useRef<HTMLInputElement>(null)

  const [selected, setSelected] = useState<SelectedFile | null>(null)
  const [isDragging, setIsDragging] = useState(false)
  const [isProcessing, setIsProcessing] = useState(false)
  const [progress, setProgress] = useState(0)
  const [stageMessage, setStageMessage] = useState("")
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [recovery, setRecovery] = useState<ResolvedUploadRecovery | null>(null)
  const [zeroMusicSession, setZeroMusicSession] = useState<InMemoryYoutubeSession | null>(null)
  const loadedSession = useSyncExternalStore(subscribeNoop, getYoutubeDatasetSession, () => null)
  const existingMusicSession =
    loadedSession && !loadedSession.isSample && loadedSession.dataset.summary.youtubeMusicCount > 0
      ? loadedSession
      : null

  useEffect(() => {
    const fileInput = fileInputRef.current
    const folderInput = folderInputRef.current
    const handleFileCancel = () =>
      trackEvent("upload_picker_cancel", { platform: "youtube-music", locale, surface: "landing", source: "files" })
    const handleFolderCancel = () =>
      trackEvent("upload_picker_cancel", { platform: "youtube-music", locale, surface: "landing", source: "folder" })
    fileInput?.addEventListener("cancel", handleFileCancel)
    folderInput?.addEventListener("cancel", handleFolderCancel)
    return () => {
      fileInput?.removeEventListener("cancel", handleFileCancel)
      folderInput?.removeEventListener("cancel", handleFolderCancel)
    }
  }, [locale])

  const openFilePicker = (source: "files" | "folder") => {
    trackEvent("upload_picker_open", { platform: "youtube-music", locale, surface: "landing", source })
    const target = source === "folder" ? folderInputRef.current : fileInputRef.current
    if (target) {
      target.value = ""
      target.click()
    }
  }

  const tryGetYoutubeInputFormat = (file: File): YoutubeInputFormat | null => {
    try {
      return getYoutubeInputFormat(file)
    } catch {
      return null
    }
  }

  const pickBestFileFromList = (fileList: FileList | File[]): File | null => {
    const files = Array.from(fileList)
    if (files.length === 0) return null
    if (files.length === 1) return files[0]

    let bestFile: File | null = null
    let bestScore = -1
    for (const candidate of files) {
      const relPath = (candidate as File & { webkitRelativePath?: string }).webkitRelativePath || candidate.name
      const score = rankYoutubeHistoryPath(relPath)
      if (score > bestScore) {
        bestScore = score
        bestFile = candidate
      }
    }
    if (bestFile && bestScore > 0) return bestFile

    const firstSupported = files.find((candidate) => Boolean(tryGetYoutubeInputFormat(candidate)))
    return firstSupported ?? files[0]
  }

  const acceptFile = (file: File | null) => {
    if (!file) return
    setErrorMessage(null)
    setRecovery(null)
    setZeroMusicSession(null)

    let inputFormat: YoutubeInputFormat
    try {
      inputFormat = getYoutubeInputFormat(file)
    } catch (validationError) {
      const importError = asYoutubeImportError(validationError)
      setErrorMessage(importError.message)
      setRecovery(
        resolveYoutubeUploadRecovery(
          locale,
          importError.code,
          importError.reason,
          uploadGuidance[importError.code],
          file.size,
        ),
      )
      setSelected(null)
      trackEvent("youtube_music_upload_error", {
        code: importError.code,
        reason: importError.reason,
        locale,
      })
      trackEvent("upload_error", {
        platform: "youtube-music",
        locale,
        surface: "landing",
        error_code: importError.code,
        error_reason: importError.reason,
        file_ext: getSafeFileExt(file.name),
        size_bucket: bucketFileSize(file.size),
      })
      return
    }

    const sizeLimit = getYoutubeFileSizeLimit(inputFormat)
    if (file.size > sizeLimit) {
      const sizeReason =
        inputFormat === "takeout_zip"
          ? "archive_too_large"
          : inputFormat === "youtube_html"
            ? "html_too_large"
            : "json_too_large"
      const importError = new YoutubeImportError(
        "memory_exhaustion",
        `This file exceeds the ${(sizeLimit / (1024 * 1024)).toFixed(0)} MB browser memory limit.`,
        { reason: sizeReason },
      )
      setErrorMessage(importError.message)
      setRecovery(
        resolveYoutubeUploadRecovery(
          locale,
          importError.code,
          importError.reason,
          uploadGuidance[importError.code],
          file.size,
        ),
      )
      setSelected(null)
      trackEvent("youtube_music_upload_error", {
        code: importError.code,
        reason: importError.reason,
        locale,
      })
      trackEvent("upload_error", {
        platform: "youtube-music",
        locale,
        surface: "landing",
        error_code: importError.code,
        error_reason: importError.reason,
        file_ext: getSafeFileExt(file.name),
        size_bucket: bucketFileSize(file.size),
      })
      return
    }

    setSelected({ file, inputFormat })
    trackEvent("upload_file_selected", {
      platform: "youtube-music",
      locale,
      surface: "landing",
      format: inputFormat,
      size_bucket: bucketFileSize(file.size),
    })
  }

  const handleDrop = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault()
    setIsDragging(false)
    acceptFile(pickBestFileFromList(event.dataTransfer.files))
  }

  const handleAnalyze = async () => {
    if (!selected || isProcessing) return
    setIsProcessing(true)
    setErrorMessage(null)
    setRecovery(null)
    setZeroMusicSession(null)
    setProgress(10)
    setStageMessage("Reading Takeout file locally...")
    const startedAt = performance.now()

    trackEvent("youtube_music_upload_start", {
      file_ext: getSafeFileExt(selected.file.name),
      size_bucket: bucketFileSize(selected.file.size),
      locale,
    })

    try {
      const result = await processYoutubeFileLocally(selected.file, {
        requestedPeriod: null,
        onProgress: (nextProgress) => {
          setProgress(nextProgress)
          setStageMessage("Extracting YouTube Music records locally...")
        },
      })

      const nextSession: InMemoryYoutubeSession = {
        dataset: result.dataset,
        inputFormat: result.inputFormat,
        locale,
        isSample: false,
      }

      if (result.dataset.summary.youtubeMusicCount === 0) {
        setZeroMusicSession(nextSession)
        setIsProcessing(false)
        setProgress(0)
        trackEvent("youtube_music_upload_empty", {
          total_youtube_records: bucketRecordCount(result.dataset.summary.totalRecords),
          locale,
        })
        return
      }

      setYoutubeDatasetSession(nextSession)
      const durationBucket = bucketDurationMs(performance.now() - startedAt)
      const musicCountBucket = bucketRecordCount(result.dataset.summary.youtubeMusicCount)
      trackEvent("youtube_music_upload_success", {
        input_format: result.inputFormat,
        music_count_bucket: musicCountBucket,
        duration_bucket: durationBucket,
        locale,
      })
      trackEvent("upload_analysis_complete", {
        platform: "youtube-music",
        locale,
        surface: "landing",
        format: result.inputFormat,
        source_format: result.sourceFormat,
        record_count_bucket: musicCountBucket,
        duration_bucket: durationBucket,
      })
      setProgress(100)
      onComplete(nextSession)
    } catch (error) {
      const importError = asYoutubeImportError(error)
      setErrorMessage(importError.message)
      setRecovery(
        resolveYoutubeUploadRecovery(
          locale,
          importError.code,
          importError.reason,
          uploadGuidance[importError.code],
          selected.file.size,
        ),
      )
      trackEvent("youtube_music_upload_error", {
        code: importError.code,
        reason: importError.reason,
        locale,
      })
      trackEvent("upload_error", {
        platform: "youtube-music",
        locale,
        surface: "landing",
        error_code: importError.code,
        error_reason: importError.reason,
        file_ext: getSafeFileExt(selected.file.name),
        size_bucket: bucketFileSize(selected.file.size),
      })
    } finally {
      setIsProcessing(false)
    }
  }

  const handleOpenRegularYoutube = () => {
    if (!zeroMusicSession) return
    setYoutubeDatasetSession(zeroMusicSession)
    const target = locale === "en" ? "/dashboard" : `/dashboard?lang=${locale}`
    router.push(target)
  }

  const SelectedIcon =
    selected?.inputFormat === "takeout_zip"
      ? FileArchive
      : selected?.inputFormat === "youtube_html"
        ? FileCode2
        : FileJson

  return (
    <div className="space-y-4">
      {existingMusicSession && !selected && (
        <div className="flex flex-col gap-2.5 rounded-2xl border border-rose-400/25 bg-rose-500/[0.08] p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <p className="text-xs font-medium text-rose-200">{copy.loadedTakeoutPrefix}</p>
            <p className="mt-0.5 font-mono text-xs text-zinc-400">
              {existingMusicSession.dataset.summary.youtubeMusicCount.toLocaleString("en-US")} YouTube Music plays ready
            </p>
          </div>
          <Button
            type="button"
            size="sm"
            onClick={() => onComplete({ ...existingMusicSession, locale })}
            className="shrink-0 rounded-xl bg-rose-500 text-white hover:bg-rose-400"
          >
            <Music className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
            {copy.loadedTakeoutCta}
          </Button>
        </div>
      )}

      <input
        ref={fileInputRef}
        type="file"
        accept=".zip,.json,.html,.htm"
        className="sr-only"
        onChange={(event) => {
          acceptFile(pickBestFileFromList(event.target.files ?? []))
          event.target.value = ""
        }}
      />
      <input
        ref={folderInputRef}
        type="file"
        multiple
        // @ts-expect-error webkitdirectory is supported across desktop Chromium/Safari/Firefox
        webkitdirectory=""
        className="sr-only"
        onChange={(event) => {
          acceptFile(pickBestFileFromList(event.target.files ?? []))
          event.target.value = ""
        }}
      />

      {!selected && (
        <div className="space-y-4 sm:hidden">
          <MobileOutputHero platform="youtube-music" locale={locale} />
          <div className="flex flex-col gap-2.5">
            <Button
              type="button"
              disabled={isOpeningSample}
              onClick={onOpenSample}
              className="h-[46px] w-full rounded-2xl bg-rose-500 text-sm font-semibold text-white shadow-lg shadow-rose-500/25 hover:bg-rose-400 active:scale-[0.99]"
            >
              <Play className="mr-1.5 h-4 w-4 fill-current" aria-hidden="true" />
              {copy.trySample}
            </Button>
            <Button
              type="button"
              variant="outline"
              disabled={isProcessing}
              onClick={() => openFilePicker("files")}
              className="h-[46px] w-full rounded-2xl border-white/15 bg-white/[0.05] text-sm font-medium text-white hover:bg-white/10 active:scale-[0.99]"
            >
              <Upload className="mr-1.5 h-4 w-4 text-rose-300" aria-hidden="true" />
              {copy.chooseFile}
            </Button>
          </div>
          <p className="flex items-center justify-center gap-1.5 text-[11px] text-zinc-500">
            <ShieldCheck className="h-3.5 w-3.5 text-rose-300" aria-hidden="true" />
            <span>{copy.privacyLine}</span>
          </p>
        </div>
      )}

      <div
        onDragOver={(event) => {
          event.preventDefault()
          setIsDragging(true)
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
        className={`rounded-2xl border border-dashed p-5 text-center transition-colors sm:p-6 ${
          !selected ? "hidden sm:block " : ""
        }${
          isDragging
            ? "border-rose-400/70 bg-rose-500/10"
            : "border-white/15 bg-white/[0.025] hover:border-white/25"
        }`}
      >

        <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-2xl border border-rose-400/25 bg-rose-500/12 text-rose-300">
          <Upload className="h-5 w-5" aria-hidden="true" />
        </div>

        <h2 className="mt-3.5 text-base font-semibold text-white">{copy.title}</h2>
        <p className="mx-auto mt-1.5 max-w-md text-xs leading-5 text-zinc-400">{copy.subtitle}</p>

        <div className="mt-5 flex flex-col justify-center gap-2.5 sm:flex-row">
          <Button
            type="button"
            disabled={isProcessing}
            onClick={() => openFilePicker("files")}
            className="h-10 rounded-xl bg-rose-500 px-4 text-sm font-semibold text-white hover:bg-rose-400"
          >
            {copy.chooseFile}
          </Button>
          <Button
            type="button"
            variant="outline"
            disabled={isProcessing}
            onClick={() => openFilePicker("folder")}
            className="h-10 rounded-xl border-white/15 bg-white/[0.03] px-3.5 text-xs font-medium text-zinc-200 hover:bg-white/[0.08] hover:text-white"
          >
            <FolderOpen className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
            {copy.chooseFolder}
          </Button>
        </div>

        <p className="mt-4 flex items-center justify-center gap-1.5 text-[11px] text-zinc-500">
          <ShieldCheck className="h-3.5 w-3.5 text-rose-300" aria-hidden="true" />
          <span>{copy.privacyLine}</span>
        </p>
      </div>

      {selected && (
        <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
          <div className="flex items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-rose-500/15 text-rose-300">
                <SelectedIcon className="h-4 w-4" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-white">{selected.file.name}</p>
                <p className="font-mono text-xs text-zinc-400">
                  {(selected.file.size / (1024 * 1024)).toFixed(2)} MB
                </p>
              </div>
            </div>
            {!isProcessing && (
              <button
                type="button"
                aria-label="Clear selected file"
                onClick={() => {
                  setSelected(null)
                  setErrorMessage(null)
                  setRecovery(null)
                  setZeroMusicSession(null)
                }}
                className="rounded-lg p-1.5 text-zinc-400 hover:bg-white/10 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          {isProcessing ? (
            <div className="mt-4 space-y-2">
              <div className="flex items-center justify-between text-xs text-zinc-300">
                <span className="inline-flex items-center gap-2">
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-rose-300" />
                  {stageMessage}
                </span>
                <span className="font-mono tabular-nums">{Math.round(progress)}%</span>
              </div>
              <div className="h-1.5 overflow-hidden rounded-full bg-white/10">
                <div
                  className="h-full rounded-full bg-rose-500 transition-all duration-300"
                  style={{ width: `${Math.max(8, progress)}%` }}
                />
              </div>
            </div>
          ) : (
            <Button
              type="button"
              onClick={() => void handleAnalyze()}
              className="mt-4 h-10 w-full rounded-xl bg-white text-sm font-semibold text-zinc-950 hover:bg-zinc-200"
            >
              <CheckCircle2 className="mr-1.5 h-4 w-4" aria-hidden="true" />
              {copy.analyzeCta}
            </Button>
          )}
        </div>
      )}

      {zeroMusicSession && (
        <div role="alert" className="rounded-2xl border border-amber-400/30 bg-amber-500/[0.08] p-4 text-left">
          <div className="flex items-start gap-2.5">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" aria-hidden="true" />
            <div className="space-y-2.5 text-xs leading-5 text-zinc-300">
              <p className="font-semibold text-amber-100">{copy.noMusicTitle}</p>
              <p>{copy.noMusicBody}</p>
              <div className="flex flex-wrap gap-2 pt-1">
                <Button
                  type="button"
                  size="sm"
                  onClick={handleOpenRegularYoutube}
                  className="h-8 rounded-lg bg-white text-xs font-semibold text-zinc-950 hover:bg-zinc-200"
                >
                  {copy.openRegularYoutube}
                  <ArrowUpRight className="ml-1 h-3.5 w-3.5" />
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={onOpenSample}
                  className="h-8 rounded-lg border-white/15 bg-white/[0.04] text-xs text-zinc-200 hover:bg-white/[0.1]"
                >
                  <Play className="mr-1 h-3 w-3 fill-current" />
                  {copy.trySample}
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}

      {errorMessage && (
        <div
          role="alert"
          className={`rounded-2xl border p-4 text-left text-xs leading-5 ${
            recovery?.tone === "emerald"
              ? "border-emerald-400/30 bg-emerald-500/[0.08] text-emerald-50"
              : "border-red-400/30 bg-red-500/[0.08] text-red-100"
          }`}
        >
          <div className="flex items-start gap-2.5">
            <AlertCircle
              className={`mt-0.5 h-4 w-4 shrink-0 ${
                recovery?.tone === "emerald" ? "text-emerald-300" : "text-red-300"
              }`}
              aria-hidden="true"
            />
            <div className="space-y-1.5">
              <p className="font-semibold text-white">{recovery?.guidance.title ?? errorMessage}</p>
              <p className={recovery?.tone === "emerald" ? "text-emerald-100/85" : "text-red-200/85"}>
                {recovery?.guidance.message ?? errorMessage}
              </p>
              {recovery?.guidance.action && (
                <p className={recovery?.tone === "emerald" ? "text-zinc-300" : "text-red-200/80"}>
                  {recovery.guidance.action}
                </p>
              )}
              {(recovery?.showSpotifyLink || recovery?.showTikTokLink || recovery?.showAppleMusicLink) && (
                <div className="flex flex-wrap gap-2 pt-1.5">
                  {recovery.showSpotifyLink && (
                    <Link
                      href={localizeSpotifyPath(locale)}
                      className="inline-flex h-8 items-center gap-1 rounded-lg bg-emerald-400 px-3 text-xs font-semibold text-zinc-950 hover:bg-emerald-300"
                    >
                      <span>{recovery.labels.openSpotify}</span>
                      <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                  )}
                  {recovery.showTikTokLink && (
                    <Link
                      href={localizeTikTokPath(locale)}
                      className="inline-flex h-8 items-center gap-1 rounded-lg bg-[#FE2C55] px-3 text-xs font-semibold text-white hover:bg-[#EA284E]"
                    >
                      <span>{recovery.labels.openTikTok}</span>
                      <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                  )}
                  {recovery.showAppleMusicLink && (
                    <Link
                      href={localizeAppleMusicPath(locale)}
                      className="inline-flex h-8 items-center gap-1 rounded-lg bg-[#FA233B] px-3 text-xs font-semibold text-white hover:bg-[#e11d37]"
                    >
                      <span>{recovery.labels.openAppleMusic}</span>
                      <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-white/[0.07] bg-white/[0.02] px-4 py-3 text-xs text-zinc-400">
        <div className="flex flex-wrap items-center gap-3">
          <a
            href={TAKEOUT_YOUTUBE_URL}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() =>
              trackEvent("takeout_outbound_click", {
                platform: "youtube-music",
                surface: "ytm_upload",
                locale,
              })
            }
            className="inline-flex items-center gap-1 font-medium text-rose-300 hover:text-rose-200 hover:underline"
          >
            <span>{copy.openTakeout}</span>
            <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
          </a>
          <a href="#how-to-export" className="text-zinc-400 hover:text-white hover:underline">
            {copy.exportStepsLink}
          </a>
        </div>
        <button
          type="button"
          disabled={isOpeningSample}
          onClick={onOpenSample}
          className="hidden items-center gap-1.5 font-medium text-white hover:text-rose-200 disabled:opacity-60 sm:inline-flex"
        >
          <Play className="h-3 w-3 fill-current text-rose-400" aria-hidden="true" />
          <span>{isOpeningSample ? copy.openingSample : copy.trySample}</span>
        </button>
      </div>
    </div>
  )
}

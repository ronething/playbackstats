"use client"

import type React from "react"

import Link from "next/link"
import { useEffect, useRef, useState, useSyncExternalStore } from "react"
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
  Smartphone,
  UploadCloud,
  X,
  Youtube,
} from "lucide-react"

import CopyDesktopLinkButton from "@/components/copy-desktop-link-button"
import MobileOutputHero from "@/components/mobile/mobile-output-hero"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import {
  bucketDurationMs,
  bucketFileSize,
  bucketRecordCount,
  getSafeFileExt,
  trackEvent,
} from "@/lib/analytics"
import { localizeHome, type Locale } from "@/lib/i18n"
import { createSampleSpotifyDataset } from "@/lib/sample-datasets"
import type { SpotifyDataset } from "@/lib/spotify-analysis"
import { getSpotifyContent, localizeSpotifyPath } from "@/lib/spotify-i18n"
import {
  SPOTIFY_EXCLUDED_FILE_PATTERN,
  SPOTIFY_STREAMING_FILE_PATTERN,
  SPOTIFY_ZIP_LIMITS,
  SpotifyImportError,
  isYoutubeTakeoutPath,
  type SpotifyEmptyUploadReason,
} from "@/lib/spotify-import"
import { processSpotifyFilesLocally } from "@/lib/spotify-worker-client"

interface SpotifyUploadProps {
  onComplete: (dataset: SpotifyDataset) => void
  onOpenSample?: () => void
  isOpeningSample?: boolean
  locale?: Locale
  surface?: "landing" | "guide"
  exportGuideHref?: string
}

interface SelectedFileEntry {
  file: File
  path: string
}

interface SelectedFiles {
  entries: SelectedFileEntry[]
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

const MAX_SINGLE_JSON_BYTES = 250 * 1024 * 1024
const MAX_TOTAL_JSON_BYTES = 1024 * 1024 * 1024
const IN_APP_BROWSER_PATTERN = /GSA\/|FBAN|FBAV|Instagram|Line\/|MicroMessenger|TikTok/i

const UPLOAD_HELPER_COPY: Record<
  Locale,
  {
    chooseAnother: string
    mobileFileHint: string
    inAppBrowserTip: string
    pickerCancelTitle: string
    pickerCancelBody: string
    dismissLabel: string
  }
> = {
  en: {
    chooseAnother: "Choose another file",
    mobileFileHint: "On mobile, select my_spotify_data.zip from Files / Downloads — no unzipping needed.",
    inAppBrowserTip:
      "Opened inside an in-app browser? Open this page in Safari or Chrome if the file picker does not let you pick ZIP files.",
    pickerCancelTitle: "Don’t have your Spotify ZIP on this device yet?",
    pickerCancelBody:
      "Explore the live sample dashboard right now, or copy this link to upload from your computer.",
    dismissLabel: "Dismiss upload helper",
  },
  de: {
    chooseAnother: "Andere Datei wählen",
    mobileFileHint: "Auf dem Handy my_spotify_data.zip direkt aus Dateien / Downloads wählen — kein Entpacken nötig.",
    inAppBrowserTip:
      "In einem In-App-Browser geöffnet? Öffne diese Seite in Safari oder Chrome, falls sich ZIP-Dateien nicht auswählen lassen.",
    pickerCancelTitle: "Spotify-ZIP noch nicht auf diesem Gerät?",
    pickerCancelBody:
      "Teste sofort das Beispiel-Dashboard oder kopiere den Link für deinen Computer.",
    dismissLabel: "Upload-Hinweis schließen",
  },
  fr: {
    chooseAnother: "Choisir un autre fichier",
    mobileFileHint:
      "Sur mobile, sélectionnez my_spotify_data.zip depuis Fichiers / Téléchargements — sans décompresser.",
    inAppBrowserTip:
      "Ouvert dans un navigateur intégré ? Ouvrez cette page dans Safari ou Chrome si le sélecteur bloque les fichiers ZIP.",
    pickerCancelTitle: "Pas encore de ZIP Spotify sur cet appareil ?",
    pickerCancelBody:
      "Explorez le tableau de bord exemple maintenant ou copiez le lien pour l’ouvrir sur ordinateur.",
    dismissLabel: "Fermer l’aide à l’import",
  },
  es: {
    chooseAnother: "Elegir otro archivo",
    mobileFileHint:
      "En móvil, selecciona my_spotify_data.zip desde Archivos / Descargas — sin descomprimir.",
    inAppBrowserTip:
      "¿Abierto en un navegador integrado? Abre esta página en Safari o Chrome si el selector no permite elegir archivos ZIP.",
    pickerCancelTitle: "¿Aún no tienes tu ZIP de Spotify en este dispositivo?",
    pickerCancelBody:
      "Explora el panel de ejemplo ahora o copia este enlace para subirlo desde tu ordenador.",
    dismissLabel: "Cerrar ayuda de carga",
  },
  ja: {
    chooseAnother: "別のファイルを選択",
    mobileFileHint: "スマホでは「ファイル / ダウンロード」から my_spotify_data.zip をそのまま選べます（解凍不要）。",
    inAppBrowserTip:
      "アプリ内ブラウザで開いていますか？ZIP ファイルを選べない場合は Safari または Chrome で開き直してください。",
    pickerCancelTitle: "この端末に Spotify の ZIP がまだありませんか？",
    pickerCancelBody:
      "今すぐサンプル画面を体験するか、リンクをコピーして PC から読み込めます。",
    dismissLabel: "案内を閉じる",
  },
}

function detectInAppBrowser(): boolean {
  if (typeof navigator === "undefined") return false
  return IN_APP_BROWSER_PATTERN.test(navigator.userAgent)
}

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

async function readDirectoryEntries(entry: DroppedEntryLike): Promise<DroppedEntryLike[]> {
  const reader = entry.createReader?.()
  if (!reader) return []
  const all: DroppedEntryLike[] = []
  while (all.length < 2000) {
    const batch = await new Promise<DroppedEntryLike[]>((resolve) => {
      reader.readEntries(resolve, () => resolve([]))
    })
    if (batch.length === 0) break
    all.push(...batch)
  }
  return all
}

async function collectFilesFromDroppedItems(
  items: DataTransferItemList,
): Promise<SelectedFileEntry[]> {
  const results: SelectedFileEntry[] = []
  const queue: Array<{ entry: DroppedEntryLike; depth: number; path: string }> = []

  for (let index = 0; index < items.length; index += 1) {
    const item = items[index] as DataTransferItem & {
      webkitGetAsEntry?: () => DroppedEntryLike | null
    }
    const entry = item.webkitGetAsEntry?.()
    if (entry) {
      queue.push({ entry, depth: 0, path: entry.name })
    }
  }

  let visited = 0
  while (queue.length > 0 && visited < 2000) {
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
      if (current.path.includes("__MACOSX/")) continue
      const file = await new Promise<File | null>((resolve) => {
        current.entry.file?.(resolve, () => resolve(null))
      })
      if (file) results.push({ file, path: current.path })
    }
  }

  return results
}

function selectStreamingEntries(rawEntries: SelectedFileEntry[]): SelectedFiles {
  const hasTechnicalLogs = rawEntries.some(
    (entry) => !isZipFile(entry.file) && SPOTIFY_EXCLUDED_FILE_PATTERN.test(entry.path),
  )
  const zipEntries = rawEntries.filter((entry) => isZipFile(entry.file))
  const jsonEntries = rawEntries.filter(
    (entry) =>
      !isZipFile(entry.file) &&
      isJsonFile(entry.file) &&
      !SPOTIFY_EXCLUDED_FILE_PATTERN.test(entry.path) &&
      !isYoutubeTakeoutPath(entry.path),
  )
  const likelyStreamingEntries = jsonEntries.filter((entry) =>
    SPOTIFY_STREAMING_FILE_PATTERN.test(entry.path),
  )
  const jsonCandidates = likelyStreamingEntries.length > 0 ? likelyStreamingEntries : jsonEntries
  const candidates = [...zipEntries, ...jsonCandidates]

  const seenFiles = new Set<string>()
  const entries = candidates.filter((entry) => {
    const identity = [entry.path, entry.file.size, entry.file.lastModified].join("|")
    if (seenFiles.has(identity)) return false
    seenFiles.add(identity)
    return true
  })

  return {
    entries,
    ignoredCount: rawEntries.length - entries.length,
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

function nextFrame(): Promise<void> {
  return new Promise((resolve) => window.requestAnimationFrame(() => resolve()))
}

export default function SpotifyUpload({
  onComplete,
  onOpenSample,
  isOpeningSample = false,
  locale = "en",
  surface = "landing",
  exportGuideHref = "#how-to-export",
}: SpotifyUploadProps) {
  const copy = getSpotifyContent(locale).upload
  const helperCopy = UPLOAD_HELPER_COPY[locale] ?? UPLOAD_HELPER_COPY.en
  const desktopUrl = `https://playbackstats.com${localizeSpotifyPath(locale)}`
  const fileInputRef = useRef<HTMLInputElement>(null)
  const directoryInputRef = useRef<HTMLInputElement>(null)
  const errorAlertRef = useRef<HTMLDivElement>(null)
  const [selection, setSelection] = useState<SelectedFiles>({
    entries: [],
    ignoredCount: 0,
    hasTechnicalLogs: false,
  })
  const [isDragging, setIsDragging] = useState(false)
  const [isProcessing, setIsProcessing] = useState(false)
  const [progress, setProgress] = useState(0)
  const [stage, setStage] = useState("")
  const [error, setError] = useState<SpotifyErrorState | null>(null)
  const [pickerDismissed, setPickerDismissed] = useState(false)
  const isInAppBrowser = useSyncExternalStore(
    () => () => {},
    detectInAppBrowser,
    () => false,
  )
  const youtubeHomePath = localizeHome(locale)

  useEffect(() => {
    if (error) {
      errorAlertRef.current?.focus()
    }
  }, [error])

  useEffect(() => {
    const fileInput = fileInputRef.current
    const dirInput = directoryInputRef.current
    const handleCancel = (source: "files" | "folder") => () => {
      setPickerDismissed(true)
      trackEvent("upload_picker_cancel", { platform: "spotify", locale, surface, source })
    }
    const onFileCancel = handleCancel("files")
    const onDirCancel = handleCancel("folder")
    fileInput?.addEventListener("cancel", onFileCancel)
    dirInput?.addEventListener("cancel", onDirCancel)
    return () => {
      fileInput?.removeEventListener("cancel", onFileCancel)
      dirInput?.removeEventListener("cancel", onDirCancel)
    }
  }, [locale, surface])

  const openFilePicker = (source: "files" | "folder" = "files") => {
    trackEvent("upload_picker_open", { platform: "spotify", locale, surface, source })
    if (source === "folder") {
      if (directoryInputRef.current) directoryInputRef.current.value = ""
      directoryInputRef.current?.click()
      return
    }
    if (fileInputRef.current) fileInputRef.current.value = ""
    fileInputRef.current?.click()
  }

  const triggerSampleOpen = (sampleSurface: string) => {
    if (onOpenSample) {
      onOpenSample()
      return
    }
    trackEvent("sample_recap_open", { platform: "spotify", surface: sampleSurface, locale })
    onComplete(createSampleSpotifyDataset())
  }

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

  const applySelectedEntries = (rawEntries: SelectedFileEntry[]) => {
    const rawFiles = rawEntries.map((entry) => entry.file)
    const nextSelection = selectStreamingEntries(rawEntries)
    setError(null)
    setPickerDismissed(false)

    if (nextSelection.entries.length === 0) {
      setSelection({ entries: [], ignoredCount: 0, hasTechnicalLogs: false })
      if (rawEntries.some((entry) => isYoutubeTakeoutPath(entry.path))) {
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

    const selectedFiles = nextSelection.entries.map((entry) => entry.file)
    const jsonSelectedFiles = selectedFiles.filter((file) => !isZipFile(file))
    const totalJsonBytes = jsonSelectedFiles.reduce((sum, file) => sum + file.size, 0)
    const oversizedJsonFile = jsonSelectedFiles.find((file) => file.size > MAX_SINGLE_JSON_BYTES)
    const oversizedZip = selectedFiles.find(
      (file) => isZipFile(file) && file.size > SPOTIFY_ZIP_LIMITS.archiveBytes,
    )
    if (oversizedZip || oversizedJsonFile || totalJsonBytes > MAX_TOTAL_JSON_BYTES) {
      setSelection({ entries: [], ignoredCount: 0, hasTechnicalLogs: false })
      reportError(
        oversizedZip
          ? copy.errors.zipTooLarge
          : oversizedJsonFile
            ? copy.errors.jsonTooLarge
            : copy.errors.totalJsonTooLarge,
        "memory_exhaustion",
        oversizedZip ? "archive_too_large" : "json_too_large",
        selectedFiles,
      )
      return
    }

    const totalBytes = selectedFiles.reduce((sum, file) => sum + file.size, 0)
    setSelection(nextSelection)
    trackEvent("upload_file_selected", {
      platform: "spotify",
      locale,
      surface,
      format: describeSpotifyFormat(selectedFiles),
      file_count: selectedFiles.length,
      size_bucket: bucketFileSize(totalBytes),
    })
  }

  const setFiles = (files: FileList | File[]) => {
    const rawEntries: SelectedFileEntry[] = Array.from(files).map((file) => ({
      file,
      path: file.webkitRelativePath || file.name,
    }))
    applySelectedEntries(rawEntries)
  }

  const clearSelection = () => {
    setSelection({ entries: [], ignoredCount: 0, hasTechnicalLogs: false })
    setError(null)
    setProgress(0)
    setStage("")
    if (fileInputRef.current) fileInputRef.current.value = ""
    if (directoryInputRef.current) directoryInputRef.current.value = ""
  }

  const handleDrop = async (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault()
    setIsDragging(false)
    if (event.dataTransfer.items && event.dataTransfer.items.length > 0) {
      const hasDirectory = Array.from(event.dataTransfer.items).some((item) => {
        const entry = (item as DataTransferItem & { webkitGetAsEntry?: () => DroppedEntryLike | null })
          .webkitGetAsEntry?.()
        return Boolean(entry?.isDirectory)
      })
      if (hasDirectory) {
        const collected = await collectFilesFromDroppedItems(event.dataTransfer.items)
        applySelectedEntries(collected)
        return
      }
    }
    if (event.dataTransfer.files.length > 0) {
      setFiles(event.dataTransfer.files)
    }
  }

  const processFiles = async () => {
    if (selection.entries.length === 0) return

    const selectedFiles = selection.entries.map((entry) => entry.file)
    const selectedPaths = selection.entries.map((entry) => entry.path)
    const startedAt = performance.now()
    const inputFormat = describeSpotifyFormat(selectedFiles)
    setIsProcessing(true)
    setError(null)
    setProgress(3)
    setStage(
      isZipFile(selectedFiles[0])
        ? `${copy.stageExtracting} ${selectedFiles[0].name}`
        : `${copy.stageReading} ${selectedFiles[0].name}`,
    )

    try {
      const dataset = await processSpotifyFilesLocally(
        {
          files: selectedFiles,
          paths: selectedPaths,
          ignoredCount: selection.ignoredCount,
          hasTechnicalLogs: selection.hasTechnicalLogs,
        },
        {
          onProgress: (progressEvent) => {
            setProgress(progressEvent.progress)
            if (progressEvent.stage === "extracting") {
              setStage(`${copy.stageExtracting} ${progressEvent.fileName ?? ""}`.trim())
            } else if (progressEvent.stage === "reading") {
              setStage(`${copy.stageReading} ${progressEvent.fileName ?? ""}`.trim())
            } else if (progressEvent.stage === "dedup") {
              setStage(copy.stageDedup)
            } else if (progressEvent.stage === "building") {
              setStage(copy.stageBuilding)
            }
          },
        },
      )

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
      if (processingError instanceof SpotifyImportError) {
        const reason = processingError.reason
        const message =
          reason === "youtube_export_in_spotify" ||
          reason === "technical_logs_only" ||
          reason === "invalid_json" ||
          reason === "no_match_in_zip" ||
          reason === "empty_records"
            ? emptyReasonMessage(reason)
            : processingError.code === "memory_exhaustion"
              ? copy.errors.zipMemoryLimit
              : processingError.code === "invalid_archive"
                ? copy.errors.zipReadFailed
                : copy.errors.genericFailed
        reportError(message, processingError.code, processingError.reason, selectedFiles)
      } else {
        const message = processingError instanceof Error ? processingError.message : copy.errors.genericFailed
        reportError(message, "browser_failure", "read_failed", selectedFiles)
      }
    } finally {
      setIsProcessing(false)
    }
  }

  const selectedFiles = selection.entries.map((entry) => entry.file)
  const totalBytes = selectedFiles.reduce((sum, file) => sum + file.size, 0)
  const hasZip = selectedFiles.some(isZipFile)
  const isYoutubeCrossHint = error?.reason === "youtube_export_in_spotify"
  const showSpotifyPrivacyRecovery =
    error?.reason === "technical_logs_only" ||
    error?.reason === "no_match_in_zip" ||
    error?.reason === "empty_records" ||
    error?.reason === "bad_extension"

  const trackRecoveryAction = (
    action: "open_youtube" | "open_spotify_privacy" | "choose_another" | "try_sample",
  ) => {
    if (!error) return
    trackEvent("upload_error_recovery_click", {
      platform: "spotify",
      locale,
      surface,
      error_code: error.code,
      error_reason: error.reason,
      action,
    })
  }

  return (
    <div className="space-y-3.5">
      {/* Keep file inputs mounted across states so recovery actions can always reopen the picker. */}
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

      {error && (
        <div
          ref={errorAlertRef}
          role="alert"
          tabIndex={-1}
          data-error-reason={error.reason}
          className="flex items-start gap-3 rounded-2xl border border-red-500/25 bg-red-500/10 p-4 text-left text-sm text-red-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-red-400/60"
        >
          {isYoutubeCrossHint ? (
            <Youtube className="mt-0.5 h-5 w-5 shrink-0 text-red-300" aria-hidden="true" />
          ) : (
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-300" aria-hidden="true" />
          )}
          <div className="min-w-0 flex-1 space-y-3">
            <p className="leading-6">{error.message}</p>
            <div className="flex flex-wrap items-center gap-2">
              {isYoutubeCrossHint && (
                <Link
                  href={youtubeHomePath}
                  onClick={() => trackRecoveryAction("open_youtube")}
                  className="inline-flex min-h-9 items-center gap-1.5 rounded-xl bg-red-500 px-3.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-red-400"
                >
                  <span>{copy.errors.openYoutubeAnalyzer}</span>
                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              )}

              <button
                type="button"
                onClick={() => {
                  trackRecoveryAction("choose_another")
                  openFilePicker("files")
                }}
                className={`inline-flex min-h-9 items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                  isYoutubeCrossHint
                    ? "border border-white/15 bg-white/[0.06] text-white hover:bg-white/[0.12]"
                    : "bg-white text-zinc-950 hover:bg-zinc-200"
                }`}
              >
                <FolderOpen className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{helperCopy.chooseAnother}</span>
              </button>

              {showSpotifyPrivacyRecovery && (
                <a
                  href="https://www.spotify.com/account/privacy/"
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => {
                    trackRecoveryAction("open_spotify_privacy")
                    trackEvent("spotify_privacy_outbound_click", {
                      platform: "spotify",
                      surface: `${surface}_error`,
                      locale,
                    })
                  }}
                  className="inline-flex min-h-9 items-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.06] px-3.5 py-1.5 text-xs font-medium text-white transition-colors hover:bg-white/[0.12]"
                >
                  <span>{copy.errors.openSpotifyPrivacy}</span>
                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
              )}

              {!isYoutubeCrossHint && (
                <button
                  type="button"
                  disabled={isOpeningSample}
                  onClick={() => {
                    trackRecoveryAction("try_sample")
                    triggerSampleOpen(`${surface}_error`)
                  }}
                  className="inline-flex min-h-9 items-center gap-1.5 rounded-xl border border-[#1DB954]/35 bg-[#1DB954]/15 px-3.5 py-1.5 text-xs font-medium text-emerald-100 transition-colors hover:bg-[#1DB954]/25 disabled:opacity-70"
                >
                  <Play className="h-3 w-3 fill-current" aria-hidden="true" />
                  <span>{isOpeningSample ? copy.openingSample : copy.trySample}</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {selection.entries.length === 0 ? (
        <>
          {surface === "landing" && (
            <div className="space-y-4 sm:hidden">
              <MobileOutputHero platform="spotify" locale={locale} />
              <div className="flex flex-col gap-2.5">
                <button
                  type="button"
                  disabled={isOpeningSample}
                  onClick={() => triggerSampleOpen("landing_mobile_hero")}
                  className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-2xl bg-[#1DB954] px-4 text-sm font-semibold text-zinc-950 shadow-lg shadow-[#1DB954]/20 transition-colors hover:bg-[#1ed760] active:scale-[0.99] disabled:opacity-70"
                >
                  <Play className="h-4 w-4 fill-current" aria-hidden="true" />
                  <span>{isOpeningSample ? copy.openingSample : copy.trySample}</span>
                </button>
                <button
                  type="button"
                  onClick={() => openFilePicker("files")}
                  className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-2xl border border-white/15 bg-white/[0.05] px-4 text-sm font-medium text-white transition-colors hover:bg-white/10 active:scale-[0.99]"
                >
                  <Files className="h-4 w-4 text-[#4ade80]" aria-hidden="true" />
                  <span>{copy.chooseZipOrJson}</span>
                </button>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-2">
                <CopyDesktopLinkButton
                  url={desktopUrl}
                  label={copy.copyDesktopLabel}
                  copiedLabel={copy.copiedDesktopLabel}
                  surface="spotify_landing_mobile"
                  showNativeShare
                />
                <a
                  href="https://www.spotify.com/account/privacy/"
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() =>
                    trackEvent("spotify_privacy_outbound_click", {
                      platform: "spotify",
                      surface: "hero_upload_mobile",
                      locale,
                    })
                  }
                  className="inline-flex min-h-8 items-center gap-1 rounded-lg border border-white/10 bg-white/[0.03] px-3 py-1 text-xs font-medium text-zinc-300 transition-colors hover:text-white"
                >
                  <span>{copy.openPrivacy}</span>
                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
              </div>
              <div className="flex items-center justify-center gap-1.5 text-[11px] text-zinc-500">
                <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-[#4ade80]" aria-hidden="true" />
                <span>{copy.privacyLine}</span>
              </div>
            </div>
          )}

          <div className={surface === "landing" ? "hidden space-y-4 sm:block" : "space-y-4"}>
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
            onDrop={(event) => void handleDrop(event)}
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
                  onClick={() => openFilePicker("files")}
                >
                  <Files className="mr-2 h-4 w-4" aria-hidden="true" />
                  {copy.chooseZipOrJson}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  className="h-11 flex-1 border-white/15 bg-white/[0.04] text-white hover:bg-white/10 hover:text-white"
                  onClick={() => openFilePicker("folder")}
                >
                  <FolderOpen className="mr-2 h-4 w-4" aria-hidden="true" />
                  {copy.chooseFolder}
                </Button>
              </div>

              <div className="mt-5 flex items-center gap-2 text-xs text-zinc-500">
                <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-[#4ade80]" aria-hidden="true" />
                {copy.privacyLine}
              </div>
            </div>
          </div>

          {pickerDismissed && (
            <div
              role="status"
              className="rounded-2xl border border-amber-400/25 bg-amber-400/[0.08] p-3.5 text-left animate-fade-in"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="space-y-1">
                  <p className="text-xs font-semibold text-white">{helperCopy.pickerCancelTitle}</p>
                  <p className="text-xs leading-5 text-zinc-300">{helperCopy.pickerCancelBody}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setPickerDismissed(false)}
                  aria-label={helperCopy.dismissLabel}
                  className="rounded-lg p-1 text-zinc-400 transition-colors hover:bg-white/10 hover:text-white"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={isOpeningSample}
                  onClick={() => triggerSampleOpen(`${surface}_picker_cancel`)}
                  className="inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-[#1DB954] px-3 py-1.5 text-xs font-semibold text-zinc-950 transition-colors hover:bg-[#1ed760] disabled:opacity-70"
                >
                  <Play className="h-3 w-3 fill-current" aria-hidden="true" />
                  <span>{isOpeningSample ? copy.openingSample : copy.trySample}</span>
                </button>
                <CopyDesktopLinkButton
                  url={desktopUrl}
                  label={copy.copyDesktopLabel}
                  copiedLabel={copy.copiedDesktopLabel}
                  surface={`spotify_${surface}_picker_cancel`}
                  showNativeShare
                />
                <a
                  href="https://www.spotify.com/account/privacy/"
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() =>
                    trackEvent("spotify_privacy_outbound_click", {
                      platform: "spotify",
                      surface: `${surface}_picker_cancel`,
                      locale,
                    })
                  }
                  className="inline-flex min-h-9 items-center gap-1 rounded-lg border border-white/15 bg-white/[0.06] px-3 py-1.5 text-xs font-medium text-zinc-100 transition-colors hover:bg-white/[0.12]"
                >
                  <span>{copy.openPrivacy}</span>
                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
              </div>
            </div>
          )}

          <p className="flex items-center justify-center gap-1.5 px-2 text-center text-[11px] leading-4 text-zinc-500 sm:hidden">
            <Smartphone className="h-3.5 w-3.5 shrink-0 text-zinc-400" aria-hidden="true" />
            <span>{helperCopy.mobileFileHint}</span>
          </p>

          {isInAppBrowser && (
            <p className="rounded-xl border border-amber-400/20 bg-amber-400/[0.08] px-3 py-2 text-center text-xs leading-5 text-amber-100">
              {helperCopy.inAppBrowserTip}
            </p>
          )}

          <div className="rounded-2xl border border-white/[0.08] bg-white/[0.025] p-3.5 text-left">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-semibold text-zinc-200">{copy.waitPrompt}</p>
              <a
                href={exportGuideHref}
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
            <div className="mt-3 space-y-2">
              <div className="flex flex-wrap items-center gap-2">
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
                  onClick={() => triggerSampleOpen(surface)}
                  className="inline-flex min-h-8 items-center gap-1.5 rounded-lg border border-white/15 bg-white/[0.04] px-3 py-1 text-xs font-medium text-zinc-200 transition-colors hover:border-white/25 hover:bg-white/[0.09] hover:text-white disabled:opacity-70"
                >
                  <Play className="h-3 w-3 fill-current text-[#4ade80]" aria-hidden="true" />
                  <span>{isOpeningSample ? copy.openingSample : copy.trySample}</span>
                </button>
              </div>
              <div className="flex items-center">
                <CopyDesktopLinkButton
                  url={desktopUrl}
                  label={copy.copyDesktopLabel}
                  copiedLabel={copy.copiedDesktopLabel}
                  surface={surface === "guide" ? "spotify_guide" : "spotify_landing"}
                  showNativeShare
                />
              </div>
            </div>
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
                    {selection.entries.length} Spotify {selection.entries.length === 1 ? copy.fileSingular : copy.filePlural}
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
              {selection.entries.slice(0, 8).map((entry) => (
                <div key={`${entry.path}-${entry.file.size}`} className="flex items-center justify-between gap-4">
                  <span className="truncate">{entry.path}</span>
                  <span className="shrink-0 font-mono text-zinc-500">{formatBytes(entry.file.size)}</span>
                </div>
              ))}
              {selection.entries.length > 8 && (
                <p>
                  {copy.moreFilesPrefix} {selection.entries.length - 8} {copy.moreFilesSuffix}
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
                onClick={() => void processFiles()}
              >
                {copy.analyzeCta}
              </Button>
            )}
          </CardContent>
        </Card>
      )}

      <p className={`text-center text-xs leading-5 text-zinc-500 ${surface === "landing" && selection.entries.length === 0 ? "hidden sm:block" : ""}`}>
        {copy.bestResultsBeforeZip} <strong className="font-medium text-zinc-400">my_spotify_data.zip</strong>{" "}
        {copy.bestResultsMiddle}{" "}
        <strong className="font-medium text-zinc-400">Streaming_History_Audio_*.json</strong>{" "}
        {copy.bestResultsAfterStandard}{" "}
        <strong className="font-medium text-zinc-400">StreamingHistory_music_*.json</strong>
      </p>
    </div>
  )
}

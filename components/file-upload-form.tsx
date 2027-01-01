"use client"

import type React from "react"

import Link from "next/link"
import { useEffect, useRef, useState, useSyncExternalStore } from "react"
import { useRouter } from "next/navigation"
import { AlertCircle, ArrowDown, ArrowUpRight, CheckCircle2, FileArchive, FileCode2, FileJson, FolderOpen, Loader2, Music2, Play, ShieldCheck, Smartphone, Upload, X } from "lucide-react"

import CopyDesktopLinkButton from "@/components/copy-desktop-link-button"
import LocalSessionResumeBanner from "@/components/local-session-resume-banner"
import MobileOutputHero from "@/components/mobile/mobile-output-hero"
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
import {
  clearLocalSessionMeta,
  clearPendingDataset,
  getLocalSessionMeta,
  saveLocalSessionMeta,
  savePendingDataset,
} from "@/lib/recap-plus-client"
import { clearYoutubeDashboard, saveYoutubeDashboard } from "@/lib/youtube-dashboard-storage"
import {
  clearYoutubeDatasetSession,
  getYoutubeDatasetSession,
  setYoutubeDatasetSession,
  type InMemoryYoutubeSession,
  type PersistedYoutubeSession,
} from "@/lib/youtube-dataset-store"
import {
  YoutubeImportError,
  asYoutubeImportError,
  getYoutubeFileSizeLimit,
  getYoutubeInputFormat,
  rankYoutubeHistoryPath,
  type YoutubeImportErrorCode,
  type YoutubeImportErrorReason,
  type YoutubeInputFormat,
} from "@/lib/youtube-import"
import {
  resolveYoutubeUploadRecovery,
  type ResolvedUploadRecovery,
} from "@/lib/youtube-upload-recovery"
import { processYoutubeFileLocally } from "@/lib/youtube-worker-client"
import { getLandingContent, localizeHome, type Locale } from "@/lib/i18n"
import { localizeAppleMusicPath } from "@/lib/apple-music-i18n"
import { localizeSpotifyPath } from "@/lib/spotify-i18n"
import { localizeTikTokPath } from "@/lib/tiktok-i18n"

const QUICK_ACTION_COPY: Record<
  Locale,
  {
    trySample: string
    copyDesktop: string
    copied: string
    mobileHandoffLead: string
    takeoutTipPrefix: string
    takeoutTipBody: string
    pickerCancelTitle: string
    pickerCancelBody: string
    dismissLabel: string
  }
> = {
  en: {
    trySample: "Try sample recap",
    copyDesktop: "Copy link for desktop",
    copied: "Link copied",
    mobileHandoffLead: "No Takeout file on your phone yet?",
    takeoutTipPrefix: "Avoid huge multi-part ZIPs:",
    takeoutTipBody: "In Takeout, click Deselect all first, then pick only YouTube and YouTube Music → history.",
    pickerCancelTitle: "Don’t have the Takeout ZIP on this device yet?",
    pickerCancelBody: "Explore the live sample dashboard right now, or copy this link to upload from your computer.",
    dismissLabel: "Dismiss upload helper",
  },
  de: {
    trySample: "Beispiel-Rückblick testen",
    copyDesktop: "Link für Desktop kopieren",
    copied: "Link kopiert",
    mobileHandoffLead: "Noch keine Takeout-Datei auf dem Handy?",
    takeoutTipPrefix: "Riesige Teil-ZIPs vermeiden:",
    takeoutTipBody: "In Takeout zuerst „Auswahl aufheben“ klicken und nur YouTube und YouTube Music → Verlauf wählen.",
    pickerCancelTitle: "Takeout-ZIP noch nicht auf diesem Gerät?",
    pickerCancelBody: "Teste sofort das Beispiel-Dashboard oder kopiere den Link für deinen Computer.",
    dismissLabel: "Upload-Hinweis schließen",
  },
  fr: {
    trySample: "Essayer l’exemple",
    copyDesktop: "Copier le lien pour ordinateur",
    copied: "Lien copié",
    mobileHandoffLead: "Pas encore de fichier Takeout sur votre téléphone ?",
    takeoutTipPrefix: "Évitez les gros ZIP en plusieurs parties :",
    takeoutTipBody: "Dans Takeout, cliquez d’abord sur « Tout désélectionner », puis cochez uniquement YouTube et YouTube Music → historique.",
    pickerCancelTitle: "Pas encore de fichier Takeout sur cet appareil ?",
    pickerCancelBody: "Explorez le tableau de bord exemple maintenant ou copiez le lien pour l’ouvrir sur ordinateur.",
    dismissLabel: "Fermer l’aide à l’import",
  },
  es: {
    trySample: "Probar resumen de ejemplo",
    copyDesktop: "Copiar enlace para PC",
    copied: "Enlace copiado",
    mobileHandoffLead: "¿Aún no tienes el archivo Takeout en tu móvil?",
    takeoutTipPrefix: "Evita ZIPs enormes en varias partes:",
    takeoutTipBody: "En Takeout pulsa primero «Desmarcar todo» y elige solo YouTube y YouTube Music → historial.",
    pickerCancelTitle: "¿Aún no tienes el ZIP de Takeout en este dispositivo?",
    pickerCancelBody: "Explora el panel de ejemplo ahora o copia este enlace para subirlo desde tu ordenador.",
    dismissLabel: "Cerrar ayuda de carga",
  },
  ja: {
    trySample: "サンプル集計を試す",
    copyDesktop: "PC用にリンクをコピー",
    copied: "コピーしました",
    mobileHandoffLead: "スマホに Takeout ファイルがまだありませんか？",
    takeoutTipPrefix: "大容量の分割 ZIP を防ぐコツ：",
    takeoutTipBody: "Takeout で最初に「選択をすべて解除」を押し、「YouTube と YouTube Music → 履歴」だけ選んでください。",
    pickerCancelTitle: "この端末に Takeout ZIP がまだありませんか？",
    pickerCancelBody: "今すぐサンプル画面を体験するか、リンクをコピーして PC から読み込めます。",
    dismissLabel: "案内を閉じる",
  },
}

interface SelectedFile {
  file: File
  inputFormat: YoutubeInputFormat
}

interface UploadErrorState {
  code: YoutubeImportErrorCode
  reason: YoutubeImportErrorReason
  recovery: ResolvedUploadRecovery
  failedFile?: File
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
  const errorAlertRef = useRef<HTMLDivElement>(null)
  const [selection, setSelection] = useState<SelectedFile | null>(null)
  const [isDragging, setIsDragging] = useState(false)
  const [isProcessing, setIsProcessing] = useState(false)
  const [progress, setProgress] = useState(0)
  const [progressStage, setProgressStage] = useState("")
  const [errorState, setErrorState] = useState<UploadErrorState | null>(null)
  const [isTikTokHandoff, setIsTikTokHandoff] = useState(false)
  const [showTakeoutWait, setShowTakeoutWait] = useState(false)
  const [pickerDismissed, setPickerDismissed] = useState(false)
  const [sessionCleared, setSessionCleared] = useState(false)
  const isInAppBrowser = useSyncExternalStore(
    () => () => {},
    detectInAppBrowser,
    () => false,
  )
  const resumableSnapshot = useSyncExternalStore(
    () => () => {},
    () => {
      if (surface !== "landing") return null
      const inMemory = getYoutubeDatasetSession()
      if (inMemory && !inMemory.isSample) {
        return `${inMemory.dataset.summary.totalRecords}|${inMemory.locale ?? locale}`
      }
      const meta = getLocalSessionMeta("youtube")
      return meta ? `${meta.recordCount}|${meta.locale ?? locale}` : null
    },
    () => null,
  )
  const resumableSession =
    !sessionCleared && resumableSnapshot
      ? {
          recordCount: Number(resumableSnapshot.split("|")[0]),
          locale: resumableSnapshot.split("|")[1] || locale,
        }
      : null

  useEffect(() => {
    if (errorState) {
      errorAlertRef.current?.focus()
    }
  }, [errorState])

  useEffect(() => {
    const input = fileInputRef.current
    if (!input) return
    const handleCancel = () => {
      setPickerDismissed(true)
      trackEvent("upload_picker_cancel", { platform: "youtube", locale, surface })
    }
    input.addEventListener("cancel", handleCancel)
    return () => input.removeEventListener("cancel", handleCancel)
  }, [locale, surface])

  const handleOpenSample = (sampleSurface: string = surface) => {
    trackEvent("sample_recap_open", { platform: "youtube", locale, surface: sampleSurface })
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

  const trackRecoveryAction = (
    action:
      | "choose_another"
      | "open_spotify"
      | "open_tiktok"
      | "direct_tiktok_handoff"
      | "open_apple_music"
      | "open_takeout"
      | "try_sample",
  ) => {
    if (!errorState) return
    trackEvent("upload_error_recovery_click", {
      platform: "youtube",
      locale,
      surface,
      error_code: errorState.code,
      error_reason: errorState.reason,
      action,
    })
  }

  const handleDirectTikTokHandoff = async (file: File) => {
    if (isTikTokHandoff) return
    trackRecoveryAction("direct_tiktok_handoff")
    setIsTikTokHandoff(true)
    const startedAt = performance.now()
    const ext = getSafeFileExt(file.name)
    const sizeBucket = bucketFileSize(file.size)
    trackEvent("tiktok_upload_start", {
      surface: "youtube_cross_handoff",
      locale,
      file_count: 1,
      size_bucket: sizeBucket,
      ext,
    })
    try {
      const [{ processTikTokFilesLocally }, { setTikTokDatasetSession }] = await Promise.all([
        import("@/lib/tiktok-worker-client"),
        import("@/lib/tiktok-dataset-store"),
      ])
      const dataset = await processTikTokFilesLocally({
        files: [{ name: file.name, path: file.name, size: file.size, file }],
      })
      trackEvent("tiktok_upload_success", {
        surface: "youtube_cross_handoff",
        locale,
        watch_bucket: bucketRecordCount(dataset.watchHistory.length),
        merged_exports: dataset.mergedExportCount,
        schema: dataset.schemaVariant,
        duration_bucket: bucketDurationMs(performance.now() - startedAt),
      })
      setTikTokDatasetSession({ dataset, range: "all", isSample: false })
      router.push(`${localizeTikTokPath(locale)}?view=dashboard`)
    } catch {
      setIsTikTokHandoff(false)
      router.push(localizeTikTokPath(locale))
    }
  }

  const reportFailure = (
    code: YoutubeImportErrorCode,
    meta?: { file?: File; hasHtmlInZip?: boolean; reason?: YoutubeImportErrorReason },
  ) => {
    const reason: YoutubeImportErrorReason = meta?.reason ?? "read_failed"
    const recovery = resolveYoutubeUploadRecovery(locale, code, reason, content.errors[code], meta?.file?.size)
    setErrorState({
      code,
      reason,
      recovery,
      failedFile: reason === "tiktok_export_in_youtube" ? meta?.file : undefined,
    })
    trackEvent("upload_error", {
      platform: "youtube",
      locale,
      surface,
      error_code: code,
      error_reason: reason,
      file_ext: meta?.file ? getSafeFileExt(meta.file.name) : "unknown",
      size_bucket: meta?.file ? bucketFileSize(meta.file.size) : "0",
      has_html_in_zip: Boolean(meta?.hasHtmlInZip),
    })
  }

  const openFilePicker = () => {
    trackEvent("upload_picker_open", { platform: "youtube", locale, surface })
    if (fileInputRef.current) fileInputRef.current.value = ""
    fileInputRef.current?.click()
  }

  const validateAndSetFile = (file: File) => {
    setErrorState(null)
    setPickerDismissed(false)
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
    setErrorState(null)
    setProgress(0)
    setProgressStage("")
    if (fileInputRef.current) fileInputRef.current.value = ""
  }

  const processFile = async () => {
    if (!selection) return
    const { file, inputFormat } = selection
    const startedAt = performance.now()
    setIsProcessing(true)
    setErrorState(null)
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

      // Persist a short-lived local IndexedDB handoff before navigating to /dashboard so
      // cross-layout transitions (non-English -> /dashboard) or deploy-skew MPA reloads
      // never drop the freshly parsed interactive dataset into read-only snapshot mode.
      const handoff: PersistedYoutubeSession = { ...nextSession, restoreSource: "fresh_upload" }
      await savePendingDataset("youtube", handoff)
      saveLocalSessionMeta("youtube", {
        recordCount: dataset.summary.totalRecords,
        locale,
      })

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
      if (importError.code !== "browser_failure") {
        setSelection(null)
        if (fileInputRef.current) fileInputRef.current.value = ""
      }
      setIsProcessing(false)
      setProgress(0)
      setProgressStage("")
    }
  }

  const file = selection?.file
  const isZip = selection?.inputFormat === "takeout_zip"
  const isHtml = selection?.inputFormat === "youtube_html"
  const isAnchorGuide = exportGuideHref.startsWith("#")
  const isSpotifyHint = errorState?.recovery.tone === "emerald"

  return (
    <div className="w-full">
      {/* Keep the file input mounted across states so recovery actions can always reopen the picker. */}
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

      {errorState && (
        <div
          ref={errorAlertRef}
          role="alert"
          tabIndex={-1}
          className={`mb-4 rounded-2xl border p-4 text-left text-sm animate-scale-in focus:outline-none focus-visible:ring-2 ${
            isSpotifyHint
              ? "border-emerald-400/30 bg-emerald-500/10 text-emerald-50 focus-visible:ring-emerald-400/60"
              : "border-red-500/25 bg-red-500/10 text-red-100 focus-visible:ring-red-400/60"
          }`}
        >
          <div className="flex items-start gap-3">
            {isSpotifyHint ? (
              <Music2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-300" aria-hidden="true" />
            ) : (
              <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-300" aria-hidden="true" />
            )}
            <div className="min-w-0 flex-1">
              <p className="font-semibold text-white">{errorState.recovery.guidance.title}</p>
              <p className={`mt-1 leading-6 ${isSpotifyHint ? "text-emerald-100/85" : "text-red-100/85"}`}>
                {errorState.recovery.guidance.message}
              </p>
              <p className="mt-2 text-xs leading-5 text-zinc-300">{errorState.recovery.guidance.action}</p>

              <div className="mt-3.5 flex flex-wrap items-center gap-2">
                {errorState.recovery.showSpotifyLink && (
                  <Link
                    href={localizeSpotifyPath(locale)}
                    onClick={() => trackRecoveryAction("open_spotify")}
                    className="inline-flex min-h-9 items-center gap-1.5 rounded-xl bg-emerald-400 px-3.5 py-1.5 text-xs font-semibold text-zinc-950 transition-colors hover:bg-emerald-300"
                  >
                    <Music2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{errorState.recovery.labels.openSpotify}</span>
                    <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                )}

                {errorState.recovery.showTikTokLink &&
                  (errorState.reason === "tiktok_export_in_youtube" && errorState.failedFile ? (
                    <button
                      type="button"
                      disabled={isTikTokHandoff}
                      onClick={() => void handleDirectTikTokHandoff(errorState.failedFile!)}
                      className="inline-flex min-h-9 items-center gap-1.5 rounded-xl bg-[#FE2C55] px-3.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#EA284E] disabled:opacity-65"
                    >
                      {isTikTokHandoff ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                      ) : (
                        <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                      )}
                      <span>
                        {isTikTokHandoff ? "Opening TikTok Wrapped…" : errorState.recovery.labels.openTikTok}
                      </span>
                      {!isTikTokHandoff && <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />}
                    </button>
                  ) : (
                    <Link
                      href={localizeTikTokPath(locale)}
                      onClick={() => trackRecoveryAction("open_tiktok")}
                      className="inline-flex min-h-9 items-center gap-1.5 rounded-xl bg-[#FE2C55] px-3.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#EA284E]"
                    >
                      <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                      <span>{errorState.recovery.labels.openTikTok}</span>
                      <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                  ))}

                {errorState.recovery.showAppleMusicLink && (
                  <Link
                    href={localizeAppleMusicPath(locale)}
                    onClick={() => trackRecoveryAction("open_apple_music")}
                    className="inline-flex min-h-9 items-center gap-1.5 rounded-xl bg-[#FA233B] px-3.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#e11d37]"
                  >
                    <Music2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{errorState.recovery.labels.openAppleMusic}</span>
                    <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                )}

                {errorState.recovery.showChooseAnother && (
                  <button
                    type="button"
                    onClick={() => {
                      trackRecoveryAction("choose_another")
                      openFilePicker()
                    }}
                    className={`inline-flex min-h-9 items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                      isSpotifyHint
                        ? "border border-white/15 bg-white/[0.06] text-white hover:bg-white/[0.12]"
                        : "bg-white text-zinc-950 hover:bg-zinc-200"
                    }`}
                  >
                    <FolderOpen className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{errorState.recovery.labels.chooseAnother}</span>
                  </button>
                )}

                {errorState.recovery.showTakeoutLink && (
                  <a
                    href="https://takeout.google.com/"
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => {
                      trackRecoveryAction("open_takeout")
                      trackEvent("takeout_outbound_click", { surface: `${surface}_error`, locale })
                      setShowTakeoutWait(true)
                    }}
                    className="inline-flex min-h-9 items-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.06] px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-white/[0.12]"
                  >
                    <span>{errorState.recovery.labels.openTakeout}</span>
                    <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </a>
                )}

                {errorState.recovery.showSampleLink && (
                  <button
                    type="button"
                    onClick={() => {
                      trackRecoveryAction("try_sample")
                      handleOpenSample(`${surface}_error`)
                    }}
                    className="inline-flex min-h-9 items-center gap-1.5 rounded-xl border border-red-400/30 bg-red-500/15 px-3 py-1.5 text-xs font-medium text-red-100 transition-colors hover:bg-red-500/25"
                  >
                    <Play className="h-3 w-3 fill-current" aria-hidden="true" />
                    <span>{errorState.recovery.labels.trySample}</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {!file ? (
        <>
          {surface === "landing" && resumableSession && (
            <LocalSessionResumeBanner
              platform="youtube"
              locale={locale}
              recordCount={resumableSession.recordCount}
              onResume={() => {
                trackEvent("local_session_resume", {
                  platform: "youtube",
                  locale,
                  surface: "landing",
                })
                const targetLocale =
                  resumableSession.locale && resumableSession.locale !== "en"
                    ? resumableSession.locale
                    : locale
                router.push(targetLocale !== "en" ? `/dashboard?lang=${targetLocale}` : "/dashboard")
              }}
              onClear={() => {
                trackEvent("local_session_clear", {
                  platform: "youtube",
                  locale,
                  surface: "landing",
                })
                clearYoutubeDatasetSession()
                clearYoutubeDashboard()
                clearLocalSessionMeta("youtube")
                void clearPendingDataset("youtube")
                setSessionCleared(true)
              }}
            />
          )}

          {surface === "landing" && (
            <div className="space-y-4 sm:hidden">
              <MobileOutputHero platform="youtube" locale={locale} />
              <div className="flex flex-col gap-2.5">
                <button
                  type="button"
                  onClick={() => handleOpenSample("landing_mobile_hero")}
                  className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-2xl bg-red-500 px-4 text-sm font-semibold text-white shadow-lg shadow-red-500/25 transition-colors hover:bg-red-400 active:scale-[0.99]"
                >
                  <Play className="h-4 w-4 fill-current" aria-hidden="true" />
                  <span>{QUICK_ACTION_COPY[locale].trySample}</span>
                </button>
                <button
                  type="button"
                  onClick={openFilePicker}
                  className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-2xl border border-white/15 bg-white/[0.05] px-4 text-sm font-medium text-white transition-colors hover:bg-white/10 active:scale-[0.99]"
                >
                  <Upload className="h-4 w-4 text-red-300" aria-hidden="true" />
                  <span>{`${content.chooseFile.charAt(0).toUpperCase()}${content.chooseFile.slice(1)}`}</span>
                </button>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-2">
                <CopyDesktopLinkButton
                  url={`https://playbackstats.com${localizeHome(locale)}?period=2026#upload`}
                  label={QUICK_ACTION_COPY[locale].copyDesktop}
                  copiedLabel={QUICK_ACTION_COPY[locale].copied}
                  surface={`youtube_${surface}_mobile`}
                  showNativeShare
                />
                <a
                  href="https://takeout.google.com/"
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => {
                    trackEvent("takeout_outbound_click", { surface: `${surface}_mobile`, locale })
                    setShowTakeoutWait(true)
                  }}
                  className="inline-flex min-h-8 items-center gap-1 rounded-lg border border-white/10 bg-white/[0.03] px-3 py-1 text-xs font-medium text-zinc-300 transition-colors hover:text-white"
                >
                  <span>{content.openTakeout}</span>
                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
              </div>
              <div className="flex items-center justify-center gap-1.5 text-[11px] text-zinc-500">
                <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-red-300" aria-hidden="true" />
                <span>{content.localNote}</span>
              </div>
            </div>
          )}

          <div className={surface === "landing" ? "hidden sm:block" : ""}>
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

          {pickerDismissed && (
            <div
              role="status"
              className="mt-3 rounded-2xl border border-amber-400/25 bg-amber-400/[0.08] p-3.5 text-left animate-fade-in"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="space-y-1">
                  <p className="text-xs font-semibold text-white">{QUICK_ACTION_COPY[locale].pickerCancelTitle}</p>
                  <p className="text-xs leading-5 text-zinc-300">{QUICK_ACTION_COPY[locale].pickerCancelBody}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setPickerDismissed(false)}
                  aria-label={QUICK_ACTION_COPY[locale].dismissLabel}
                  className="rounded-lg p-1 text-zinc-400 transition-colors hover:bg-white/10 hover:text-white"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleOpenSample(`${surface}_picker_cancel`)}
                  className="inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-red-500 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-red-400"
                >
                  <Play className="h-3 w-3 fill-current" aria-hidden="true" />
                  <span>{QUICK_ACTION_COPY[locale].trySample}</span>
                </button>
                <CopyDesktopLinkButton
                  url={`https://playbackstats.com${localizeHome(locale)}?period=2026#upload`}
                  label={QUICK_ACTION_COPY[locale].copyDesktop}
                  copiedLabel={QUICK_ACTION_COPY[locale].copied}
                  surface={`youtube_${surface}_picker_cancel`}
                  showNativeShare
                />
                <a
                  href="https://takeout.google.com/"
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => {
                    trackEvent("takeout_outbound_click", { surface: `${surface}_picker_cancel`, locale })
                    setShowTakeoutWait(true)
                  }}
                  className="inline-flex min-h-9 items-center gap-1 rounded-lg border border-white/15 bg-white/[0.06] px-3 py-1.5 text-xs font-medium text-zinc-100 transition-colors hover:bg-white/[0.12]"
                >
                  <span>{content.openTakeout}</span>
                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
              </div>
            </div>
          )}

          <p className="mt-2.5 flex items-center justify-center gap-1.5 px-2 text-center text-[11px] leading-4 text-zinc-500 sm:hidden">
            <Smartphone className="h-3.5 w-3.5 shrink-0 text-zinc-400" aria-hidden="true" />
            <span>{content.mobileFileHint}</span>
          </p>

          {isInAppBrowser && (
            <p className="mt-2 rounded-xl border border-amber-400/20 bg-amber-400/[0.08] px-3 py-2 text-center text-xs leading-5 text-amber-100">
              {content.inAppBrowserTip}
            </p>
          )}

          <div className="mt-3 rounded-2xl border border-white/[0.08] bg-white/[0.025] px-3 py-2.5 sm:border-0 sm:bg-transparent sm:p-0 sm:px-1">
            <p className="mb-2 text-center text-[11px] font-medium text-zinc-400 sm:hidden">
              {QUICK_ACTION_COPY[locale].mobileHandoffLead}
            </p>
            <div className="flex flex-wrap items-center justify-center gap-2">
              <button
                type="button"
                onClick={() => handleOpenSample()}
                className="inline-flex min-h-8 items-center gap-1.5 rounded-lg border border-red-400/25 bg-red-500/10 px-3 py-1 text-xs font-medium text-red-100 transition-colors hover:border-red-400/40 hover:bg-red-500/20"
              >
                <Play className="h-3 w-3 fill-current" aria-hidden="true" />
                <span>{QUICK_ACTION_COPY[locale].trySample}</span>
              </button>
              <CopyDesktopLinkButton
                url={`https://playbackstats.com${localizeHome(locale)}?period=2026#upload`}
                label={QUICK_ACTION_COPY[locale].copyDesktop}
                copiedLabel={QUICK_ACTION_COPY[locale].copied}
                surface={`youtube_${surface}`}
                showNativeShare
              />
            </div>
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

          <p className="mt-2 rounded-xl border border-white/[0.07] bg-white/[0.02] px-3 py-2 text-center text-[11px] leading-5 text-zinc-400">
            <span className="font-semibold text-zinc-200">{QUICK_ACTION_COPY[locale].takeoutTipPrefix}</span>{" "}
            <span>{QUICK_ACTION_COPY[locale].takeoutTipBody}</span>
          </p>
          </div>

          <TakeoutWaitPanel
            open={showTakeoutWait}
            onDismiss={() => setShowTakeoutWait(false)}
            onTrySample={() => handleOpenSample()}
            desktopUrl={`https://playbackstats.com${localizeHome(locale)}?period=2026#upload`}
            surface={`youtube_${surface}`}
            locale={locale}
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
                {!isProcessing && (
                  <div
                    className={`absolute -right-1 -top-1 h-3 w-3 rounded-full border-2 border-zinc-900 ${
                      errorState ? "bg-red-400" : "bg-emerald-400"
                    }`}
                  />
                )}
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

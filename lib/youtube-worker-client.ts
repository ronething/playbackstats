import {
  DEFAULT_YOUTUBE_FILTERS,
  analyzeYoutubeDataset,
  normalizeYoutubeHistory,
  parseYoutubePeriodParam,
  type YoutubeDashboardData,
  type YoutubeDataset,
  type YoutubeAnalysisRange,
} from "@/lib/youtube-analysis"
import {
  YoutubeImportError,
  readYoutubeHistoryFile,
  type YoutubeInputFormat,
  type YoutubeSourceFormat,
} from "@/lib/youtube-import"
import type { YoutubeWorkerRequest, YoutubeWorkerResponse } from "@/lib/youtube-import.worker"

export interface YoutubeProcessedImport {
  dataset: YoutubeDataset
  defaultSnapshot: YoutubeDashboardData
  inputFormat: YoutubeInputFormat
  sourceFormat: YoutubeSourceFormat
  initialRange: YoutubeAnalysisRange
}

interface ProcessYoutubeFileOptions {
  requestedPeriod: string | null
  onProgress?: (progress: number, stage: "summaries") => void
}

async function yieldToMain(): Promise<void> {
  if (typeof window !== "undefined") {
    const maybeScheduler = (window as Window & { scheduler?: { yield?: () => Promise<void> } }).scheduler
    if (typeof maybeScheduler?.yield === "function") {
      await maybeScheduler.yield()
      return
    }
  }
  await new Promise<void>((resolve) => setTimeout(resolve, 0))
}

async function processOnMainThread(
  file: File,
  { requestedPeriod, onProgress }: ProcessYoutubeFileOptions,
): Promise<YoutubeProcessedImport> {
  await yieldToMain()
  const parsed = await readYoutubeHistoryFile(file)
  onProgress?.(58, "summaries")
  await yieldToMain()

  let dataset: YoutubeDataset
  try {
    dataset = normalizeYoutubeHistory(parsed.records)
  } catch (analysisError) {
    if (
      analysisError instanceof Error &&
      analysisError.message === "No valid dated YouTube viewing records were found."
    ) {
      throw new YoutubeImportError("empty_history", analysisError.message, { reason: "empty_records" })
    }
    throw analysisError
  }

  const initialRange = parseYoutubePeriodParam(requestedPeriod, dataset.summary.availableYears)
  const defaultSnapshot =
    analyzeYoutubeDataset(dataset, { ...DEFAULT_YOUTUBE_FILTERS, range: initialRange }).data
    ?? analyzeYoutubeDataset(dataset, { range: initialRange }).data
    ?? analyzeYoutubeDataset(dataset).data

  if (!defaultSnapshot) {
    throw new YoutubeImportError("empty_history", "No valid dated YouTube viewing records were found.", {
      reason: "empty_records",
    })
  }

  return {
    dataset,
    defaultSnapshot,
    inputFormat: parsed.inputFormat,
    sourceFormat: parsed.sourceFormat,
    initialRange,
  }
}

export async function processYoutubeFileLocally(
  file: File,
  options: ProcessYoutubeFileOptions,
): Promise<YoutubeProcessedImport> {
  if (typeof Worker === "undefined") {
    return processOnMainThread(file, options)
  }

  let worker: Worker
  try {
    worker = new Worker(new URL("./youtube-import.worker.ts", import.meta.url), { type: "module" })
  } catch {
    return processOnMainThread(file, options)
  }

  return new Promise<YoutubeProcessedImport>((resolve, reject) => {
    let settled = false

    const cleanup = () => {
      worker.onmessage = null
      worker.onerror = null
      worker.onmessageerror = null
      worker.terminate()
    }

    worker.onmessage = (event: MessageEvent<YoutubeWorkerResponse>) => {
      const payload = event.data
      if (payload.type === "progress") {
        options.onProgress?.(payload.progress, payload.stage)
        return
      }
      if (settled) return
      settled = true
      cleanup()
      if (payload.type === "complete") {
        resolve({
          dataset: payload.dataset,
          defaultSnapshot: payload.defaultSnapshot,
          inputFormat: payload.inputFormat,
          sourceFormat: payload.sourceFormat,
          initialRange: payload.initialRange,
        })
      } else {
        reject(
          new YoutubeImportError(payload.code, payload.message, {
            hasHtmlInZip: payload.hasHtmlInZip,
            reason: payload.reason,
          }),
        )
      }
    }

    worker.onerror = (event) => {
      event.preventDefault()
      if (settled) return
      settled = true
      cleanup()
      // If the worker script failed to initialize (e.g. CSP or browser quirk), fall back cleanly.
      processOnMainThread(file, options).then(resolve, reject)
    }

    worker.onmessageerror = () => {
      if (settled) return
      settled = true
      cleanup()
      reject(
        new YoutubeImportError("memory_exhaustion", "The browser could not transfer the parsed dataset from the worker.", {
          reason: "out_of_memory",
        }),
      )
    }

    const request: YoutubeWorkerRequest = { file, requestedPeriod: options.requestedPeriod }
    worker.postMessage(request)
  })
}

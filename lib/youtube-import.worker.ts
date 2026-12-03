import {
  DEFAULT_YOUTUBE_FILTERS,
  analyzeYoutubeDataset,
  normalizeYoutubeHistory,
  parseYoutubePeriodParam,
  type YoutubeDashboardData,
  type YoutubeDataset,
  type YoutubeAnalysisRange,
} from "./youtube-analysis.ts"
import {
  YoutubeImportError,
  asYoutubeImportError,
  readYoutubeHistoryFile,
  type YoutubeImportErrorCode,
  type YoutubeImportErrorReason,
  type YoutubeInputFormat,
  type YoutubeSourceFormat,
} from "./youtube-import.ts"

export interface YoutubeWorkerRequest {
  file: File
  requestedPeriod: string | null
}

export type YoutubeWorkerResponse =
  | { type: "progress"; progress: number; stage: "summaries" }
  | {
      type: "complete"
      dataset: YoutubeDataset
      defaultSnapshot: YoutubeDashboardData
      inputFormat: YoutubeInputFormat
      sourceFormat: YoutubeSourceFormat
      initialRange: YoutubeAnalysisRange
    }
  | {
      type: "error"
      code: YoutubeImportErrorCode
      reason: YoutubeImportErrorReason
      hasHtmlInZip: boolean
      message: string
    }

const workerScope = self as unknown as {
  onmessage: ((event: MessageEvent<YoutubeWorkerRequest>) => void) | null
  postMessage: (message: YoutubeWorkerResponse) => void
}

workerScope.onmessage = async (event) => {
  const { file, requestedPeriod } = event.data
  try {
    const parsed = await readYoutubeHistoryFile(file)
    workerScope.postMessage({ type: "progress", progress: 58, stage: "summaries" })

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

    workerScope.postMessage({
      type: "complete",
      dataset,
      defaultSnapshot,
      inputFormat: parsed.inputFormat,
      sourceFormat: parsed.sourceFormat,
      initialRange,
    })
  } catch (error) {
    const mapped = asYoutubeImportError(error)
    workerScope.postMessage({
      type: "error",
      code: mapped.code,
      reason: mapped.reason,
      hasHtmlInZip: mapped.hasHtmlInZip,
      message: mapped.message,
    })
  }
}

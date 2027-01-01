import { analyzeTikTokDataset, type TikTokDataset } from "./tiktok-analysis.ts"
import {
  TikTokImportError,
  processTikTokFileBatch,
  type TikTokFileBatchInput,
  type TikTokImportErrorCode,
  type TikTokImportErrorDiagnostics,
  type TikTokImportErrorReason,
  type TikTokImportProgressStage,
} from "./tiktok-import.ts"

export type TikTokWorkerRequest = TikTokFileBatchInput

export type TikTokWorkerResponse =
  | {
      type: "progress"
      progress: number
      stage: TikTokImportProgressStage
      fileName?: string
    }
  | {
      type: "complete"
      dataset: TikTokDataset
    }
  | {
      type: "error"
      code: TikTokImportErrorCode
      reason: TikTokImportErrorReason
      message: string
      diagnostics?: TikTokImportErrorDiagnostics
    }

const workerScope = self as unknown as {
  onmessage: ((event: MessageEvent<TikTokWorkerRequest>) => void) | null
  postMessage: (message: TikTokWorkerResponse) => void
}

workerScope.onmessage = async (event) => {
  try {
    const dataset = await processTikTokFileBatch(event.data, {
      onProgress: (progressEvent) => {
        workerScope.postMessage({
          type: "progress",
          progress: progressEvent.progress,
          stage: progressEvent.stage,
          fileName: progressEvent.fileName,
        })
      },
    })
    analyzeTikTokDataset(dataset)
    workerScope.postMessage({ type: "complete", dataset })
  } catch (error) {
    if (error instanceof TikTokImportError) {
      workerScope.postMessage({
        type: "error",
        code: error.code,
        reason: error.reason,
        message: error.message,
        diagnostics: error.diagnostics,
      })
      return
    }
    workerScope.postMessage({
      type: "error",
      code: "browser_failure",
      reason: "read_failed",
      message: error instanceof Error ? error.message : "Failed to analyze TikTok files.",
    })
  }
}

import { analyzeSpotifyStreams, type SpotifyDataset } from "./spotify-analysis.ts"
import {
  SpotifyImportError,
  processSpotifyFileBatch,
  type SpotifyFileBatchInput,
  type SpotifyImportErrorCode,
  type SpotifyImportErrorReason,
  type SpotifyImportProgressStage,
} from "./spotify-import.ts"

export type SpotifyWorkerRequest = SpotifyFileBatchInput

export type SpotifyWorkerResponse =
  | {
      type: "progress"
      progress: number
      stage: SpotifyImportProgressStage
      fileName?: string
    }
  | {
      type: "complete"
      dataset: SpotifyDataset
    }
  | {
      type: "error"
      code: SpotifyImportErrorCode
      reason: SpotifyImportErrorReason
      message: string
    }

const workerScope = self as unknown as {
  onmessage: ((event: MessageEvent<SpotifyWorkerRequest>) => void) | null
  postMessage: (message: SpotifyWorkerResponse) => void
}

workerScope.onmessage = async (event) => {
  try {
    const dataset = await processSpotifyFileBatch(event.data, {
      onProgress: (progressEvent) => {
        workerScope.postMessage({
          type: "progress",
          progress: progressEvent.progress,
          stage: progressEvent.stage,
          fileName: progressEvent.fileName,
        })
      },
    })
    analyzeSpotifyStreams(dataset)
    workerScope.postMessage({ type: "complete", dataset })
  } catch (error) {
    if (error instanceof SpotifyImportError) {
      workerScope.postMessage({
        type: "error",
        code: error.code,
        reason: error.reason,
        message: error.message,
      })
      return
    }
    workerScope.postMessage({
      type: "error",
      code: "browser_failure",
      reason: "read_failed",
      message: error instanceof Error ? error.message : "Failed to analyze Spotify files.",
    })
  }
}

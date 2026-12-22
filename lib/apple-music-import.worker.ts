import type { AppleMusicDataset } from "./apple-music-analysis.ts"
import {
  AppleMusicImportError,
  processAppleMusicFileBatch,
  type AppleMusicFileBatchInput,
  type AppleMusicImportErrorCode,
  type AppleMusicImportProgressEvent,
} from "./apple-music-import.ts"

export type AppleMusicWorkerRequest = AppleMusicFileBatchInput

export type AppleMusicWorkerResponse =
  | ({ type: "progress" } & AppleMusicImportProgressEvent)
  | { type: "complete"; dataset: AppleMusicDataset }
  | { type: "error"; code: AppleMusicImportErrorCode; reason: string; message: string }

function postWorkerMessage(message: AppleMusicWorkerResponse): void {
  ;(self as unknown as Worker).postMessage(message)
}

self.addEventListener("message", (event: MessageEvent<AppleMusicWorkerRequest>) => {
  void (async () => {
    try {
      const dataset = await processAppleMusicFileBatch(event.data, {
        onProgress: (progressEvent) => {
          postWorkerMessage({ type: "progress", ...progressEvent })
        },
      })
      postWorkerMessage({ type: "complete", dataset })
    } catch (error) {
      if (error instanceof AppleMusicImportError) {
        postWorkerMessage({
          type: "error",
          code: error.code,
          reason: error.reason,
          message: error.message,
        })
        return
      }
      if (error instanceof RangeError) {
        postWorkerMessage({
          type: "error",
          code: "memory_exhaustion",
          reason: "out_of_memory",
          message: "The browser ran out of memory while parsing your Apple Music archive.",
        })
        return
      }
      postWorkerMessage({
        type: "error",
        code: "corrupt_archive",
        reason: "unexpected_error",
        message: error instanceof Error ? error.message : "Could not parse this Apple Music export.",
      })
    }
  })()
})

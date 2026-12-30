import type { NetflixDataset } from "./netflix-analysis.ts"
import {
  NetflixImportError,
  processNetflixFileBatch,
  type NetflixFileBatchInput,
  type NetflixImportErrorCode,
  type NetflixImportProgressEvent,
} from "./netflix-import.ts"

export type NetflixWorkerRequest = NetflixFileBatchInput

export type NetflixWorkerResponse =
  | ({ type: "progress" } & NetflixImportProgressEvent)
  | { type: "complete"; dataset: NetflixDataset }
  | { type: "error"; code: NetflixImportErrorCode; reason: string; message: string }

function postWorkerMessage(message: NetflixWorkerResponse): void {
  ;(self as unknown as Worker).postMessage(message)
}

self.addEventListener("message", (event: MessageEvent<NetflixWorkerRequest>) => {
  void (async () => {
    try {
      const dataset = await processNetflixFileBatch(event.data, {
        onProgress: (progressEvent) => {
          postWorkerMessage({ type: "progress", ...progressEvent })
        },
      })
      postWorkerMessage({ type: "complete", dataset })
    } catch (error) {
      if (error instanceof NetflixImportError) {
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
          message: "The browser ran out of memory while parsing your Netflix archive.",
        })
        return
      }
      postWorkerMessage({
        type: "error",
        code: "corrupt_archive",
        reason: "unexpected_error",
        message: error instanceof Error ? error.message : "Could not parse this Netflix export.",
      })
    }
  })()
})

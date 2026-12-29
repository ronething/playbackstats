import type { NetflixDataset } from "@/lib/netflix-analysis"
import {
  NetflixImportError,
  processNetflixFileBatch,
  type NetflixFileBatchInput,
  type NetflixImportProgressEvent,
} from "@/lib/netflix-import"
import type { NetflixWorkerRequest, NetflixWorkerResponse } from "@/lib/netflix-import.worker"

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
  input: NetflixFileBatchInput,
  onProgress?: (event: NetflixImportProgressEvent) => void,
): Promise<NetflixDataset> {
  await yieldToMain()
  return processNetflixFileBatch(input, {
    onProgress,
    yieldStep: yieldToMain,
  })
}

export async function processNetflixFilesLocally(
  input: NetflixFileBatchInput,
  options: {
    onProgress?: (event: NetflixImportProgressEvent) => void
  } = {},
): Promise<NetflixDataset> {
  const withTz: NetflixFileBatchInput = {
    ...input,
    timezoneOffsetMinutes:
      input.timezoneOffsetMinutes ?? (typeof Date !== "undefined" ? new Date().getTimezoneOffset() : 0),
  }

  if (typeof Worker === "undefined") {
    return processOnMainThread(withTz, options.onProgress)
  }

  let worker: Worker
  try {
    worker = new Worker(new URL("./netflix-import.worker.ts", import.meta.url), { type: "module" })
  } catch {
    return processOnMainThread(withTz, options.onProgress)
  }

  return new Promise<NetflixDataset>((resolve, reject) => {
    let settled = false

    const cleanup = () => {
      worker.onmessage = null
      worker.onerror = null
      worker.onmessageerror = null
      worker.terminate()
    }

    worker.onmessage = (event: MessageEvent<NetflixWorkerResponse>) => {
      const payload = event.data
      if (payload.type === "progress") {
        options.onProgress?.({
          progress: payload.progress,
          stage: payload.stage,
          fileName: payload.fileName,
          detail: payload.detail,
        })
        return
      }
      if (settled) return
      settled = true
      cleanup()
      if (payload.type === "complete") {
        resolve(payload.dataset)
      } else {
        reject(new NetflixImportError(payload.code, payload.reason, payload.message))
      }
    }

    worker.onerror = (event) => {
      event.preventDefault()
      if (settled) return
      settled = true
      cleanup()
      processOnMainThread(withTz, options.onProgress).then(resolve, reject)
    }

    worker.onmessageerror = () => {
      if (settled) return
      settled = true
      cleanup()
      reject(
        new NetflixImportError(
          "memory_exhaustion",
          "out_of_memory",
          "The browser could not transfer the parsed Netflix dataset from the worker.",
        ),
      )
    }

    const request: NetflixWorkerRequest = withTz
    worker.postMessage(request)
  })
}

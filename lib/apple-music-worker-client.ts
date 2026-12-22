import type { AppleMusicDataset } from "@/lib/apple-music-analysis"
import {
  AppleMusicImportError,
  processAppleMusicFileBatch,
  type AppleMusicFileBatchInput,
  type AppleMusicImportProgressEvent,
} from "@/lib/apple-music-import"
import type { AppleMusicWorkerRequest, AppleMusicWorkerResponse } from "@/lib/apple-music-import.worker"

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
  input: AppleMusicFileBatchInput,
  onProgress?: (event: AppleMusicImportProgressEvent) => void,
): Promise<AppleMusicDataset> {
  await yieldToMain()
  return processAppleMusicFileBatch(input, {
    onProgress,
    yieldStep: yieldToMain,
  })
}

export async function processAppleMusicFilesLocally(
  input: AppleMusicFileBatchInput,
  options: {
    onProgress?: (event: AppleMusicImportProgressEvent) => void
  } = {},
): Promise<AppleMusicDataset> {
  const withTz: AppleMusicFileBatchInput = {
    ...input,
    timezoneOffsetMinutes:
      input.timezoneOffsetMinutes ?? (typeof Date !== "undefined" ? new Date().getTimezoneOffset() : 0),
  }

  if (typeof Worker === "undefined") {
    return processOnMainThread(withTz, options.onProgress)
  }

  let worker: Worker
  try {
    worker = new Worker(new URL("./apple-music-import.worker.ts", import.meta.url), { type: "module" })
  } catch {
    return processOnMainThread(withTz, options.onProgress)
  }

  return new Promise<AppleMusicDataset>((resolve, reject) => {
    let settled = false

    const cleanup = () => {
      worker.onmessage = null
      worker.onerror = null
      worker.onmessageerror = null
      worker.terminate()
    }

    worker.onmessage = (event: MessageEvent<AppleMusicWorkerResponse>) => {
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
        reject(new AppleMusicImportError(payload.code, payload.reason, payload.message))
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
        new AppleMusicImportError(
          "memory_exhaustion",
          "out_of_memory",
          "The browser could not transfer the parsed Apple Music dataset from the worker.",
        ),
      )
    }

    const request: AppleMusicWorkerRequest = withTz
    worker.postMessage(request)
  })
}

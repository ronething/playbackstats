import { analyzeTikTokDataset, type TikTokDataset } from "@/lib/tiktok-analysis"
import {
  TikTokImportError,
  processTikTokFileBatch,
  type TikTokFileBatchInput,
  type TikTokImportProgressEvent,
} from "@/lib/tiktok-import"
import type { TikTokWorkerRequest, TikTokWorkerResponse } from "@/lib/tiktok-import.worker"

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
  input: TikTokFileBatchInput,
  onProgress?: (event: TikTokImportProgressEvent) => void,
): Promise<TikTokDataset> {
  await yieldToMain()
  const dataset = await processTikTokFileBatch(input, {
    onProgress,
    yieldStep: yieldToMain,
  })
  analyzeTikTokDataset(dataset)
  return dataset
}

export async function processTikTokFilesLocally(
  input: TikTokFileBatchInput,
  options: {
    onProgress?: (event: TikTokImportProgressEvent) => void
  } = {},
): Promise<TikTokDataset> {
  if (typeof Worker === "undefined") {
    return processOnMainThread(input, options.onProgress)
  }

  let worker: Worker
  try {
    worker = new Worker(new URL("./tiktok-import.worker.ts", import.meta.url), { type: "module" })
  } catch {
    return processOnMainThread(input, options.onProgress)
  }

  return new Promise<TikTokDataset>((resolve, reject) => {
    let settled = false

    const cleanup = () => {
      worker.onmessage = null
      worker.onerror = null
      worker.onmessageerror = null
      worker.terminate()
    }

    worker.onmessage = (event: MessageEvent<TikTokWorkerResponse>) => {
      const payload = event.data
      if (payload.type === "progress") {
        options.onProgress?.({
          progress: payload.progress,
          stage: payload.stage,
          fileName: payload.fileName,
        })
        return
      }
      if (settled) return
      settled = true
      cleanup()
      if (payload.type === "complete") {
        resolve(payload.dataset)
      } else {
        reject(new TikTokImportError(payload.code, payload.reason, payload.message, payload.diagnostics))
      }
    }

    worker.onerror = (event) => {
      event.preventDefault()
      if (settled) return
      settled = true
      cleanup()
      processOnMainThread(input, options.onProgress).then(resolve, reject)
    }

    worker.onmessageerror = () => {
      if (settled) return
      settled = true
      cleanup()
      reject(
        new TikTokImportError(
          "memory_exhaustion",
          "out_of_memory",
          "The browser could not transfer the parsed TikTok dataset from the worker.",
        ),
      )
    }

    const request: TikTokWorkerRequest = input
    worker.postMessage(request)
  })
}

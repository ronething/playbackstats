import { analyzeSpotifyStreams, type SpotifyDataset } from "@/lib/spotify-analysis"
import {
  SpotifyImportError,
  processSpotifyFileBatch,
  type SpotifyFileBatchInput,
  type SpotifyImportProgressEvent,
} from "@/lib/spotify-import"
import type { SpotifyWorkerRequest, SpotifyWorkerResponse } from "@/lib/spotify-import.worker"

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
  input: SpotifyFileBatchInput,
  onProgress?: (event: SpotifyImportProgressEvent) => void,
): Promise<SpotifyDataset> {
  await yieldToMain()
  const dataset = await processSpotifyFileBatch(input, {
    onProgress,
    yieldStep: yieldToMain,
  })
  analyzeSpotifyStreams(dataset)
  return dataset
}

export async function processSpotifyFilesLocally(
  input: SpotifyFileBatchInput,
  options: {
    onProgress?: (event: SpotifyImportProgressEvent) => void
  } = {},
): Promise<SpotifyDataset> {
  if (typeof Worker === "undefined") {
    return processOnMainThread(input, options.onProgress)
  }

  let worker: Worker
  try {
    worker = new Worker(new URL("./spotify-import.worker.ts", import.meta.url), { type: "module" })
  } catch {
    return processOnMainThread(input, options.onProgress)
  }

  return new Promise<SpotifyDataset>((resolve, reject) => {
    let settled = false

    const cleanup = () => {
      worker.onmessage = null
      worker.onerror = null
      worker.onmessageerror = null
      worker.terminate()
    }

    worker.onmessage = (event: MessageEvent<SpotifyWorkerResponse>) => {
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
        reject(new SpotifyImportError(payload.code, payload.reason, payload.message))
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
        new SpotifyImportError(
          "memory_exhaustion",
          "out_of_memory",
          "The browser could not transfer the parsed Spotify dataset from the worker.",
        ),
      )
    }

    const request: SpotifyWorkerRequest = input
    worker.postMessage(request)
  })
}

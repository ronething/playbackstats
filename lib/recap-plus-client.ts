import type { RoastFullResult, RoastPreviewResult, RoastSummaryInput, RoastTone } from "@/lib/roast-schema"

const PLUS_TOKEN_KEY = "playbackstats:plus_token:v1"
const PENDING_CHECKOUT_KEY = "playbackstats:pending_checkout:v1"
const IDB_NAME = "playbackstats-local-checkout"
const IDB_STORE = "pending_datasets"
const DATASET_TTL_MS = 24 * 60 * 60 * 1000

export interface PendingCheckoutState {
  sessionId: string
  platform: "youtube" | "spotify"
  createdAt: number
}

export function getStoredPlusToken(): string | null {
  if (typeof window === "undefined") return null
  try {
    return window.localStorage.getItem(PLUS_TOKEN_KEY)
  } catch {
    return null
  }
}

export function subscribePlusStatus(onStoreChange: () => void): () => void {
  if (typeof window === "undefined") return () => {}
  window.addEventListener("playbackstats:plus-changed", onStoreChange)
  window.addEventListener("storage", onStoreChange)
  return () => {
    window.removeEventListener("playbackstats:plus-changed", onStoreChange)
    window.removeEventListener("storage", onStoreChange)
  }
}

export function getPlusStatusSnapshot(): boolean {
  return Boolean(getStoredPlusToken())
}

export function savePlusToken(token: string): void {
  if (typeof window === "undefined") return
  try {
    window.localStorage.setItem(PLUS_TOKEN_KEY, token)
    window.dispatchEvent(new Event("playbackstats:plus-changed"))
  } catch {
    // Ignore storage quota errors
  }
}

export function getPendingCheckout(): PendingCheckoutState | null {
  if (typeof window === "undefined") return null
  try {
    const raw = window.localStorage.getItem(PENDING_CHECKOUT_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as PendingCheckoutState
    if (!parsed?.sessionId || Date.now() - parsed.createdAt > DATASET_TTL_MS) {
      window.localStorage.removeItem(PENDING_CHECKOUT_KEY)
      return null
    }
    return parsed
  } catch {
    return null
  }
}

export function savePendingCheckout(state: PendingCheckoutState): void {
  if (typeof window === "undefined") return
  try {
    window.localStorage.setItem(PENDING_CHECKOUT_KEY, JSON.stringify(state))
  } catch {
    // Ignore storage quota errors
  }
}

export function clearPendingCheckout(): void {
  if (typeof window === "undefined") return
  try {
    window.localStorage.removeItem(PENDING_CHECKOUT_KEY)
  } catch {
    // Ignore storage errors
  }
}

function openCheckoutDb(): Promise<IDBDatabase | null> {
  if (typeof window === "undefined" || !("indexedDB" in window)) return Promise.resolve(null)
  return new Promise((resolve) => {
    try {
      const req = window.indexedDB.open(IDB_NAME, 1)
      req.onupgradeneeded = () => {
        const db = req.result
        if (!db.objectStoreNames.contains(IDB_STORE)) {
          db.createObjectStore(IDB_STORE)
        }
      }
      req.onsuccess = () => resolve(req.result)
      req.onerror = () => resolve(null)
    } catch {
      resolve(null)
    }
  })
}

export async function savePendingDataset<T>(key: "youtube" | "spotify", payload: T): Promise<void> {
  const db = await openCheckoutDb()
  if (!db) return
  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(IDB_STORE, "readwrite")
      tx.objectStore(IDB_STORE).put({ payload, savedAt: Date.now() }, key)
      tx.oncomplete = () => {
        db.close()
        resolve()
      }
      tx.onerror = () => {
        db.close()
        resolve()
      }
    } catch {
      db.close()
      resolve()
    }
  })
}

export async function loadPendingDataset<T>(key: "youtube" | "spotify"): Promise<T | null> {
  const db = await openCheckoutDb()
  if (!db) return null
  return new Promise<T | null>((resolve) => {
    try {
      const tx = db.transaction(IDB_STORE, "readonly")
      const req = tx.objectStore(IDB_STORE).get(key)
      req.onsuccess = () => {
        db.close()
        const entry = req.result as { payload: T; savedAt: number } | undefined
        if (!entry || Date.now() - entry.savedAt > DATASET_TTL_MS) {
          resolve(null)
          return
        }
        resolve(entry.payload)
      }
      req.onerror = () => {
        db.close()
        resolve(null)
      }
    } catch {
      db.close()
      resolve(null)
    }
  })
}

export async function clearPendingDataset(key: "youtube" | "spotify"): Promise<void> {
  const db = await openCheckoutDb()
  if (!db) return
  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(IDB_STORE, "readwrite")
      tx.objectStore(IDB_STORE).delete(key)
      tx.oncomplete = () => {
        db.close()
        resolve()
      }
      tx.onerror = () => {
        db.close()
        resolve()
      }
    } catch {
      db.close()
      resolve()
    }
  })
}

export async function requestRoastPreview(summary: RoastSummaryInput): Promise<RoastPreviewResult> {
  const res = await fetch("/api/roast", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ mode: "preview", tone: "savage", summary }),
  })
  const data = (await res.json()) as RoastPreviewResult & { error?: string }
  if (!res.ok) {
    throw new Error(data.error || "Could not generate AI roast preview")
  }
  return data
}

export async function requestRoastFull(
  summary: RoastSummaryInput,
  tone: RoastTone,
  token: string,
): Promise<RoastFullResult> {
  const res = await fetch("/api/roast", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ mode: "full", tone, summary }),
  })
  const data = (await res.json()) as RoastFullResult & { error?: string }
  if (!res.ok) {
    throw new Error(data.error || "Could not generate full AI diagnosis")
  }
  return data
}

export async function startRecapPlusCheckout(input: {
  platform: "youtube" | "spotify"
  returnPath: string
}): Promise<{ sessionId: string; checkoutUrl: string; mode: "redirect" | "popup" }> {
  const res = await fetch("/api/checkout", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  })
  const data = (await res.json()) as {
    sessionId?: string
    checkoutUrl?: string
    mode?: "redirect" | "popup"
    error?: string
  }
  if (!res.ok || !data.sessionId || !data.checkoutUrl) {
    throw new Error(data.error || "Could not start checkout")
  }
  return {
    sessionId: data.sessionId,
    checkoutUrl: data.checkoutUrl,
    mode: data.mode ?? "redirect",
  }
}

export async function verifyRecapPlusCheckout(
  target: string | { sessionId?: string; orderNo?: string },
): Promise<{
  unlocked: boolean
  status?: string
  token?: string
}> {
  const params = new URLSearchParams()
  if (typeof target === "string") {
    params.set("session_id", target)
  } else {
    if (target.sessionId) params.set("session_id", target.sessionId)
    if (target.orderNo) params.set("order_no", target.orderNo)
  }
  const res = await fetch(`/api/checkout/verify?${params.toString()}`, {
    method: "GET",
    cache: "no-store",
  })
  const data = (await res.json()) as {
    unlocked?: boolean
    status?: string
    token?: string
    error?: string
  }
  if (!res.ok) {
    throw new Error(data.error || "Could not verify payment status")
  }
  if (data.unlocked && data.token) {
    savePlusToken(data.token)
    clearPendingCheckout()
  }
  return {
    unlocked: Boolean(data.unlocked),
    status: data.status,
    token: data.token,
  }
}

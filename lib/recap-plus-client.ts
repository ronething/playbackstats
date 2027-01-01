import { trackEvent } from "./analytics.ts"
import { getStoredOrderAttribution, normalizeEntryPath, sanitizeUtmSource } from "./attribution.ts"
import { RECAP_PLUS_AMOUNT_CENTS, RECAP_PLUS_CURRENCY } from "./recap-plus-config.ts"
import type { RoastFullResult, RoastPreviewResult, RoastSummaryInput, RoastTone } from "@/lib/roast-schema"

const PLUS_TOKEN_KEY = "playbackstats:plus_token:v1"
const PENDING_CHECKOUT_KEY = "playbackstats:pending_checkout:v1"
const LOCAL_SESSION_META_PREFIX = "playbackstats:local_session_meta:v1:"
const ROAST_PREVIEW_CACHE_KEY = "playbackstats:roast_preview_cache:v1"
export const PAID_ORDER_DEDUPE_PREFIX = "rybbit_paid_order_"
const MAX_CACHED_ROAST_PREVIEWS = 12
const IDB_NAME = "playbackstats-local-checkout"
const IDB_STORE = "pending_datasets"
const DATASET_TTL_MS = 24 * 60 * 60 * 1000

export type RecapPlusPlatform = "youtube" | "spotify" | "youtube-music" | "tiktok" | "apple-music" | "netflix"

export interface PendingCheckoutState {
  sessionId: string
  orderNo?: string
  platform: RecapPlusPlatform
  createdAt: number
}

export interface ClientPlusMeta {
  sid: string
  email?: string
  maskedEmail?: string
  expiresAt: number
}

function maskEmailClient(email: string): string {
  const normalized = email.trim().toLowerCase()
  const atIndex = normalized.indexOf("@")
  if (atIndex <= 0) return normalized
  const local = normalized.slice(0, atIndex)
  const domain = normalized.slice(atIndex + 1)
  const visible = local.length <= 2 ? local.slice(0, 1) : local.slice(0, 2)
  return `${visible}***@${domain}`
}

export function decodePlusTokenMeta(token: string | null | undefined): ClientPlusMeta | null {
  if (!token || typeof token !== "string") return null
  const parts = token.split(".")
  if (parts.length !== 2 || !parts[0] || !parts[1]) return null
  try {
    const normalized = parts[0].replace(/-/g, "+").replace(/_/g, "/")
    const padded = normalized + "=".repeat((4 - (normalized.length % 4)) % 4)
    const binary = atob(padded)
    const bytes = new Uint8Array(binary.length)
    for (let i = 0; i < binary.length; i += 1) {
      bytes[i] = binary.charCodeAt(i)
    }
    const payload = JSON.parse(new TextDecoder().decode(bytes)) as {
      v?: string
      sid?: string
      email?: string
      exp?: number
    }
    const now = Math.floor(Date.now() / 1000)
    if (payload.v !== "rp1" || typeof payload.sid !== "string" || !payload.sid) return null
    if (typeof payload.exp !== "number" || payload.exp <= now) return null
    return {
      sid: payload.sid,
      email: typeof payload.email === "string" ? payload.email : undefined,
      maskedEmail: typeof payload.email === "string" ? maskEmailClient(payload.email) : undefined,
      expiresAt: payload.exp,
    }
  } catch {
    return null
  }
}

export function getStoredPlusToken(): string | null {
  if (typeof window === "undefined") return null
  try {
    const token = window.localStorage.getItem(PLUS_TOKEN_KEY)
    if (!token) return null
    if (!decodePlusTokenMeta(token)) {
      window.localStorage.removeItem(PLUS_TOKEN_KEY)
      return null
    }
    return token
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

export function clearPlusToken(): void {
  if (typeof window === "undefined") return
  try {
    window.localStorage.removeItem(PLUS_TOKEN_KEY)
    window.dispatchEvent(new Event("playbackstats:plus-changed"))
  } catch {
    // Ignore storage errors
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

const CHECKOUT_CALLBACK_STORAGE_KEY = "playbackstats:checkout_callback:v1"
const CHECKOUT_PRIMARY_QUERY_PARAMS = ["checkout", "order_no", "anyway_order_id", "sig"] as const
const CHECKOUT_CALLBACK_QUERY_PARAMS = [
  ...CHECKOUT_PRIMARY_QUERY_PARAMS,
  "status",
  "platform",
  "product",
] as const

export interface ReturnedCheckoutCallback {
  state: "success" | "cancelled"
  orderNo?: string
}

export function stripCheckoutCallbackParams(href: string): string | null {
  const url = new URL(href)
  if (!CHECKOUT_PRIMARY_QUERY_PARAMS.some((key) => url.searchParams.has(key))) {
    return null
  }
  for (const key of CHECKOUT_CALLBACK_QUERY_PARAMS) {
    url.searchParams.delete(key)
  }
  return `${url.pathname}${url.search}${url.hash}`
}

export function readReturnedCheckoutCallback(): ReturnedCheckoutCallback | null {
  if (typeof window === "undefined") return null
  try {
    const raw = window.sessionStorage.getItem(CHECKOUT_CALLBACK_STORAGE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as Partial<ReturnedCheckoutCallback>
    if (parsed.state !== "success" && parsed.state !== "cancelled") return null
    return {
      state: parsed.state,
      orderNo: typeof parsed.orderNo === "string" && parsed.orderNo ? parsed.orderNo : undefined,
    }
  } catch {
    return null
  }
}

export function clearReturnedCheckoutCallback(): void {
  if (typeof window === "undefined") return
  try {
    window.sessionStorage.removeItem(CHECKOUT_CALLBACK_STORAGE_KEY)
  } catch {
    // Ignore storage errors
  }
}

/**
 * Stashes minimal return state (`checkout` + `order_no`) in sessionStorage before scrubbing
 * sensitive Anyway callback params (`sig`, `anyway_order_id`, `order_no`, etc.) from the URL.
 */
export function cleanCheckoutCallbackUrl(): ReturnedCheckoutCallback | null {
  if (typeof window === "undefined") return null
  const url = new URL(window.location.href)
  const state = url.searchParams.get("checkout")
  const orderNo = url.searchParams.get("order_no")?.trim() || undefined
  let stashed: ReturnedCheckoutCallback | null = null
  if (state === "success" || state === "cancelled") {
    stashed = state === "success" ? { state, orderNo } : { state }
    try {
      window.sessionStorage.setItem(CHECKOUT_CALLBACK_STORAGE_KEY, JSON.stringify(stashed))
    } catch {
      // Ignore storage errors
    }
  }
  const cleaned = stripCheckoutCallbackParams(url.href)
  if (cleaned) {
    window.history.replaceState(window.history.state, "", cleaned)
  }
  return stashed ?? readReturnedCheckoutCallback()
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

export type PendingDatasetKey = "youtube" | "spotify" | "youtube-music" | "tiktok" | "apple-music" | "netflix"

export interface LocalSessionMeta {
  platform: PendingDatasetKey
  recordCount: number
  savedAt: number
  locale?: string
}

export function saveLocalSessionMeta(
  key: PendingDatasetKey,
  meta: Omit<LocalSessionMeta, "platform" | "savedAt">,
): void {
  if (typeof window === "undefined") return
  try {
    const entry: LocalSessionMeta = {
      platform: key,
      recordCount: Math.max(0, Math.floor(meta.recordCount)),
      savedAt: Date.now(),
      locale: meta.locale,
    }
    window.sessionStorage.setItem(`${LOCAL_SESSION_META_PREFIX}${key}`, JSON.stringify(entry))
  } catch {
    // Ignore storage quota errors
  }
}

export function getLocalSessionMeta(key: PendingDatasetKey): LocalSessionMeta | null {
  if (typeof window === "undefined") return null
  try {
    const raw = window.sessionStorage.getItem(`${LOCAL_SESSION_META_PREFIX}${key}`)
    if (!raw) return null
    const parsed = JSON.parse(raw) as Partial<LocalSessionMeta>
    if (
      parsed.platform !== key ||
      typeof parsed.recordCount !== "number" ||
      parsed.recordCount <= 0 ||
      typeof parsed.savedAt !== "number" ||
      Date.now() - parsed.savedAt > DATASET_TTL_MS
    ) {
      window.sessionStorage.removeItem(`${LOCAL_SESSION_META_PREFIX}${key}`)
      return null
    }
    return {
      platform: key,
      recordCount: parsed.recordCount,
      savedAt: parsed.savedAt,
      locale: typeof parsed.locale === "string" ? parsed.locale : undefined,
    }
  } catch {
    return null
  }
}

export function clearLocalSessionMeta(key: PendingDatasetKey): void {
  if (typeof window === "undefined") return
  try {
    window.sessionStorage.removeItem(`${LOCAL_SESSION_META_PREFIX}${key}`)
  } catch {
    // Ignore storage errors
  }
}

export async function savePendingDataset<T>(key: PendingDatasetKey, payload: T): Promise<void> {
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

export async function loadPendingDataset<T>(key: PendingDatasetKey): Promise<T | null> {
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

export async function clearPendingDataset(key: PendingDatasetKey): Promise<void> {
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

export function buildRoastPreviewCacheKey(summary: RoastSummaryInput): string {
  const topCreator = summary.topCreators[0]?.name ?? ""
  const topRepeat = summary.topRepeats[0]?.title ?? ""
  return [
    summary.platform,
    summary.locale,
    summary.periodLabel,
    summary.totalEvents,
    summary.uniqueCreators,
    topCreator,
    topRepeat,
  ].join("|")
}

export function getCachedRoastPreview(summary: RoastSummaryInput): RoastPreviewResult | null {
  if (typeof window === "undefined") return null
  try {
    const raw = window.sessionStorage.getItem(ROAST_PREVIEW_CACHE_KEY)
    if (!raw) return null
    const store = JSON.parse(raw) as Record<string, RoastPreviewResult>
    const hit = store?.[buildRoastPreviewCacheKey(summary)]
    if (
      hit &&
      typeof hit.badge === "string" &&
      Array.isArray(hit.teaserLines) &&
      hit.teaserLines.length >= 2 &&
      typeof hit.verdict === "string"
    ) {
      return hit
    }
    return null
  } catch {
    return null
  }
}

export function saveCachedRoastPreview(summary: RoastSummaryInput, preview: RoastPreviewResult): void {
  if (typeof window === "undefined") return
  try {
    const raw = window.sessionStorage.getItem(ROAST_PREVIEW_CACHE_KEY)
    const store = raw ? (JSON.parse(raw) as Record<string, RoastPreviewResult>) : {}
    const key = buildRoastPreviewCacheKey(summary)
    delete store[key]
    store[key] = preview
    const keys = Object.keys(store)
    while (keys.length > MAX_CACHED_ROAST_PREVIEWS) {
      const oldest = keys.shift()
      if (oldest) delete store[oldest]
    }
    window.sessionStorage.setItem(ROAST_PREVIEW_CACHE_KEY, JSON.stringify(store))
  } catch {
    // Ignore sessionStorage quota errors
  }
}

export type RoastErrorKind =
  | "rate_limited"
  | "bad_request"
  | "unauthorized"
  | "upstream"
  | "timeout"
  | "network"

export class RoastRequestError extends Error {
  readonly status?: number
  readonly errorKind: RoastErrorKind

  constructor(
    message: string,
    options: { status?: number; errorKind: RoastErrorKind; cause?: unknown },
  ) {
    super(message, options.cause !== undefined ? { cause: options.cause } : undefined)
    this.name = "RoastRequestError"
    this.status = options.status
    this.errorKind = options.errorKind
  }
}

export function classifyHttpRoastError(status: number): RoastErrorKind {
  if (status === 429) return "rate_limited"
  if (status === 401 || status === 402 || status === 403) return "unauthorized"
  if (status >= 400 && status < 500) return "bad_request"
  return "upstream"
}

export function classifyRoastError(err: unknown): { errorKind: RoastErrorKind; httpStatus?: number } {
  if (err instanceof RoastRequestError) {
    return { errorKind: err.errorKind, httpStatus: err.status }
  }
  if (err instanceof DOMException && (err.name === "TimeoutError" || err.name === "AbortError")) {
    return { errorKind: "timeout" }
  }
  return { errorKind: "network" }
}

async function postRecapJson<T>(
  url: string,
  body: unknown,
  networkMessage: string,
  extraHeaders?: Record<string, string>,
): Promise<{ res: Response; data: Partial<T> & { error?: string } }> {
  let res: Response
  try {
    res = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...extraHeaders,
      },
      body: JSON.stringify(body),
    })
  } catch (err) {
    const errorKind =
      err instanceof DOMException && (err.name === "TimeoutError" || err.name === "AbortError")
        ? "timeout"
        : "network"
    throw new RoastRequestError(networkMessage, { errorKind, cause: err })
  }
  const data = (await res.json().catch(() => ({}))) as Partial<T> & { error?: string }
  return { res, data }
}

export async function requestRoastPreview(summary: RoastSummaryInput): Promise<RoastPreviewResult> {
  const cached = getCachedRoastPreview(summary)
  if (cached) return cached
  const { res, data } = await postRecapJson<RoastPreviewResult>(
    "/api/roast",
    { mode: "preview", tone: "savage", summary },
    "Could not reach AI roast service",
  )
  if (!res.ok) {
    throw new RoastRequestError(data.error || "Could not generate AI roast preview", {
      status: res.status,
      errorKind: classifyHttpRoastError(res.status),
    })
  }
  const preview = data as RoastPreviewResult
  saveCachedRoastPreview(summary, preview)
  return preview
}

export async function requestRoastFull(
  summary: RoastSummaryInput,
  tone: RoastTone,
  token: string,
): Promise<RoastFullResult> {
  const { res, data } = await postRecapJson<RoastFullResult>(
    "/api/roast",
    { mode: "full", tone, summary },
    "Could not reach AI roast service",
    { Authorization: `Bearer ${token}` },
  )
  if (!res.ok) {
    if (res.status === 402) {
      clearPlusToken()
    }
    throw new RoastRequestError(data.error || "Could not generate full AI diagnosis", {
      status: res.status,
      errorKind: classifyHttpRoastError(res.status),
    })
  }
  return data as RoastFullResult
}

export function inferRecapPlusPlatform(
  orderNo: string | null | undefined,
  explicitPlatform?: string | null,
): RecapPlusPlatform {
  const candidate = explicitPlatform?.trim().toLowerCase()
  if (
    candidate === "youtube" ||
    candidate === "spotify" ||
    candidate === "youtube-music" ||
    candidate === "tiktok" ||
    candidate === "apple-music"
  ) {
    return candidate
  }
  const normalizedOrder = orderNo?.trim().toLowerCase() || ""
  if (normalizedOrder.startsWith("pbplus-youtube-music-")) return "youtube-music"
  if (normalizedOrder.startsWith("pbplus-apple-music-")) return "apple-music"
  if (normalizedOrder.startsWith("pbplus-tiktok-")) return "tiktok"
  if (normalizedOrder.startsWith("pbplus-spotify-")) return "spotify"
  return "youtube"
}

export function emitPurchaseCompletedOnce(input: {
  orderNo: string
  platform?: string | null
  paymentProvider?: string | null
  amountCents?: number | null
  currency?: string | null
  firstSource?: string | null
  firstEntryPath?: string | null
}): boolean {
  const orderNo = input.orderNo.trim()
  if (!orderNo || typeof window === "undefined") return false

  const dedupeKey = `${PAID_ORDER_DEDUPE_PREFIX}${orderNo}`
  try {
    if (window.localStorage.getItem(dedupeKey)) {
      return false
    }
    window.localStorage.setItem(dedupeKey, String(Date.now()))
  } catch {
    // Still emit once for this session if storage writes are blocked
  }

  const localAttr = getStoredOrderAttribution()
  const cents =
    typeof input.amountCents === "number" && Number.isFinite(input.amountCents) && input.amountCents >= 0
      ? input.amountCents
      : RECAP_PLUS_AMOUNT_CENTS
  const revenueUsd = Number((cents / 100).toFixed(2))
  const currency = (input.currency?.trim() || RECAP_PLUS_CURRENCY).toUpperCase()
  const platform = inferRecapPlusPlatform(orderNo, input.platform)
  const paymentProvider = input.paymentProvider?.trim().toLowerCase() || "waffo"
  const firstSource = sanitizeUtmSource(input.firstSource) || localAttr?.first_source || "direct"
  const firstEntryPath = normalizeEntryPath(
    input.firstEntryPath || localAttr?.first_entry_path || window.location.pathname || "/",
  )

  trackEvent("purchase_completed", {
    order_no: orderNo,
    platform,
    payment_provider: paymentProvider,
    revenue_usd: revenueUsd,
    currency,
    first_source: firstSource,
    first_entry_path: firstEntryPath,
  })
  return true
}

export async function startRecapPlusCheckout(input: {
  platform: RecapPlusPlatform
  returnPath: string
  email?: string
  locale?: string
}): Promise<{ sessionId: string; orderNo?: string; checkoutUrl: string; mode: "redirect" | "popup" }> {
  const attribution = getStoredOrderAttribution()
  const res = await fetch("/api/checkout", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      ...input,
      ...(attribution ? { attribution } : {}),
    }),
  })
  const data = (await res.json()) as {
    sessionId?: string
    orderNo?: string
    checkoutUrl?: string
    mode?: "redirect" | "popup"
    error?: string
  }
  if (!res.ok || !data.sessionId || !data.checkoutUrl) {
    throw new Error(data.error || "Could not start checkout")
  }
  return {
    sessionId: data.sessionId,
    orderNo: data.orderNo,
    checkoutUrl: data.checkoutUrl,
    mode: data.mode ?? "redirect",
  }
}

export interface VerifyRecapPlusCheckoutResult {
  unlocked: boolean
  status?: string
  token?: string
  orderNo?: string
  platform?: RecapPlusPlatform
  paymentProvider?: "waffo" | "anyway"
  amountCents?: number
  currency?: string
  firstSource?: string | null
  firstEntryPath?: string | null
  email?: string | null
  expiresAt?: number
}

const inFlightVerifications = new Map<string, Promise<VerifyRecapPlusCheckoutResult>>()

export function isCheckoutVerificationInFlight(): boolean {
  return inFlightVerifications.size > 0
}

export async function verifyRecapPlusCheckout(
  target: string | { sessionId?: string; orderNo?: string },
): Promise<VerifyRecapPlusCheckoutResult> {
  const params = new URLSearchParams()
  const targetOrderNo = typeof target === "string" ? undefined : target.orderNo
  if (typeof target === "string") {
    params.set("session_id", target)
  } else {
    if (target.sessionId) params.set("session_id", target.sessionId)
    if (target.orderNo) params.set("order_no", target.orderNo)
  }
  const queryKey = params.toString()
  const existingInFlight = inFlightVerifications.get(queryKey)
  if (existingInFlight) {
    return existingInFlight
  }

  const runVerify = async (): Promise<VerifyRecapPlusCheckoutResult> => {
    const res = await fetch(`/api/checkout/verify?${queryKey}`, {
      method: "GET",
      cache: "no-store",
    })
    const data = (await res.json()) as {
      unlocked?: boolean
      status?: string
      token?: string
      orderNo?: string
      platform?: string
      paymentProvider?: "waffo" | "anyway"
      amountCents?: number
      currency?: string
      firstSource?: string | null
      firstEntryPath?: string | null
      email?: string | null
      expiresAt?: number
      error?: string
    }
    if (!res.ok) {
      throw new Error(data.error || "Could not verify payment status")
    }

    const pending = getPendingCheckout()
    const resolvedOrderNo =
      data.orderNo ||
      targetOrderNo ||
      pending?.orderNo ||
      (data.token ? decodePlusTokenMeta(data.token)?.sid : undefined)
    const resolvedPlatform = inferRecapPlusPlatform(
      resolvedOrderNo,
      data.platform ?? pending?.platform,
    )

    if (data.unlocked && data.token) {
      savePlusToken(data.token)
      clearPendingCheckout()
      if (resolvedOrderNo) {
        emitPurchaseCompletedOnce({
          orderNo: resolvedOrderNo,
          platform: resolvedPlatform,
          paymentProvider: data.paymentProvider,
          amountCents: data.amountCents,
          currency: data.currency,
          firstSource: data.firstSource,
          firstEntryPath: data.firstEntryPath,
        })
      }
    }

    return {
      unlocked: Boolean(data.unlocked),
      status: data.status,
      token: data.token,
      orderNo: resolvedOrderNo,
      platform: resolvedPlatform,
      paymentProvider: data.paymentProvider,
      amountCents: data.amountCents,
      currency: data.currency,
      firstSource: data.firstSource,
      firstEntryPath: data.firstEntryPath,
      email: data.email,
      expiresAt: data.expiresAt,
    }
  }

  const promise = runVerify().finally(() => {
    inFlightVerifications.delete(queryKey)
  })
  inFlightVerifications.set(queryKey, promise)
  return promise
}

export async function requestPassRestoreCode(email: string): Promise<{ sent: boolean }> {
  const { res, data } = await postRecapJson<{ sent: boolean }>(
    "/api/plus/restore/request",
    { email },
    "Could not reach verification service",
  )
  if (!res.ok) {
    throw new RoastRequestError(data.error || "Could not send verification code", {
      status: res.status,
      errorKind: classifyHttpRoastError(res.status),
    })
  }
  return { sent: Boolean(data.sent) }
}

export async function verifyPassRestoreCode(
  email: string,
  code: string,
): Promise<{ unlocked: boolean; email?: string; expiresAt?: number | null }> {
  const { res, data } = await postRecapJson<{
    unlocked?: boolean
    token?: string
    email?: string
    expiresAt?: number | null
  }>(
    "/api/plus/restore/verify",
    { email, code },
    "Could not reach verification service",
  )
  if (!res.ok || !data.unlocked || !data.token) {
    throw new RoastRequestError(data.error || "Could not verify code", {
      status: res.status,
      errorKind: res.ok ? "upstream" : classifyHttpRoastError(res.status),
    })
  }
  savePlusToken(data.token)
  clearPendingCheckout()
  return {
    unlocked: true,
    email: data.email,
    expiresAt: data.expiresAt,
  }
}

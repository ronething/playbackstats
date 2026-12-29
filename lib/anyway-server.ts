import { buildGatewayAttributionMetadata, type OrderAttribution } from "./attribution.ts"
import {
  RECAP_PLUS_AMOUNT_CENTS,
  RECAP_PLUS_CURRENCY,
  RECAP_PLUS_DESCRIPTION,
  RECAP_PLUS_PRODUCT_NAME,
} from "./recap-plus-config.ts"

export {
  RECAP_PLUS_AMOUNT_CENTS,
  RECAP_PLUS_CURRENCY,
  RECAP_PLUS_DESCRIPTION,
  RECAP_PLUS_PRODUCT_NAME,
}

const DEFAULT_ANYWAY_BASE_URL = "https://merchant-api-prod.anyway.sh"
const WEBHOOK_SIGNING_KEY_URLS = {
  staging: "https://webapp-api-stg.anyway.sh/v1/webhooks/signing-key",
  production: "https://api.anyway.sh/v1/webhooks/signing-key",
} as const

type AnywayEnvironment = keyof typeof WEBHOOK_SIGNING_KEY_URLS

const signingKeyCache = new Map<AnywayEnvironment, CryptoKey[]>()

export interface AnywayCheckoutSession {
  id: string
  status: string
  url?: string
  amount?: number
  currency?: string
  orderId?: string | null
  merchantReference?: string
  customerEmail?: string | null
  customer_email?: string | null
  email?: string | null
  customer?: { email?: string | null } | null
  metadata?: Record<string, unknown> | null
}

export interface AnywayOrderRecord {
  id?: string
  orderId?: string
  status?: string
  amountCents?: number
  currency?: string
  merchantReference?: string
  merchant_reference?: string
  customerEmail?: string | null
  customer_email?: string | null
  email?: string | null
  customer?: { email?: string | null } | null
  metadata?: Record<string, unknown> | null
}

export function extractAnywayCustomerEmail(
  source:
    | {
        customerEmail?: string | null
        customer_email?: string | null
        email?: string | null
        customer?: { email?: string | null } | null
        metadata?: Record<string, unknown> | null
      }
    | null
    | undefined,
): string | undefined {
  if (!source) return undefined
  const metaEmail = source.metadata?.email
  const candidates = [
    source.customerEmail,
    source.customer_email,
    source.email,
    source.customer?.email,
    typeof metaEmail === "string" ? metaEmail : undefined,
  ]
  for (const candidate of candidates) {
    if (typeof candidate === "string" && candidate.trim().includes("@")) {
      return candidate.trim().toLowerCase()
    }
  }
  return undefined
}

export interface AnywayRuntimeConfig {
  apiKey?: string | null
  apiBaseUrl?: string | null
}

export function getAnywayEnvironment(override?: AnywayRuntimeConfig): AnywayEnvironment {
  const apiBase = (
    override?.apiBaseUrl?.trim() ||
    process.env.ANYWAY_API_BASE_URL?.trim() ||
    DEFAULT_ANYWAY_BASE_URL
  ).toLowerCase()
  return apiBase.includes("stg") ? "staging" : "production"
}

function getAnywayConfig(override?: AnywayRuntimeConfig): { apiBase: string; apiKey: string } {
  const apiKey = override?.apiKey?.trim() || process.env.ANYWAY_API_KEY?.trim()
  if (!apiKey) {
    throw new Error("ANYWAY_API_KEY is not configured")
  }
  const apiBase = (
    override?.apiBaseUrl?.trim() ||
    process.env.ANYWAY_API_BASE_URL?.trim() ||
    DEFAULT_ANYWAY_BASE_URL
  ).replace(/\/+$/, "")
  return { apiBase, apiKey }
}

async function anywayFetch<T>(path: string, init: RequestInit, override?: AnywayRuntimeConfig): Promise<T> {
  const { apiBase, apiKey } = getAnywayConfig(override)
  const headers = new Headers(init.headers)
  headers.set("X-API-Key", apiKey)
  if (init.body && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json")
  }

  const response = await fetch(`${apiBase}${path}`, {
    ...init,
    headers,
    cache: "no-store",
  })

  const text = await response.text()
  let parsed: Record<string, unknown> = {}
  if (text) {
    try {
      parsed = JSON.parse(text) as Record<string, unknown>
    } catch {
      parsed = { message: text }
    }
  }

  if (!response.ok) {
    const nestedError = parsed.error as Record<string, unknown> | undefined
    const message =
      (typeof nestedError?.message === "string" && nestedError.message) ||
      (typeof parsed.message === "string" && parsed.message) ||
      `Anyway API error (${response.status})`
    throw new Error(message)
  }

  return parsed as T
}

export async function createRecapPlusCheckoutSession(
  input: {
    origin: string
    returnPath: string
    platform: "youtube" | "spotify" | "youtube-music" | "tiktok" | "apple-music" | "netflix"
    email?: string
    attribution?: OrderAttribution | null
  },
  override?: AnywayRuntimeConfig,
): Promise<{ session: AnywayCheckoutSession; orderNo: string; usesHttpsRedirect: boolean }> {
  const reference = `pbplus-${input.platform}-${crypto.randomUUID().replace(/-/g, "")}`
  const safePath =
    input.returnPath.startsWith("/") && !input.returnPath.startsWith("//")
      ? input.returnPath
      : "/dashboard"
  const isHttps = input.origin.startsWith("https://")
  const normalizedEmail = input.email?.trim().toLowerCase()
  const attributionMeta = buildGatewayAttributionMetadata(input.attribution)

  const payload: Record<string, unknown> = {
    pricingData: {
      productData: {
        name: RECAP_PLUS_PRODUCT_NAME,
        description: RECAP_PLUS_DESCRIPTION,
      },
      amount: RECAP_PLUS_AMOUNT_CENTS,
      currency: RECAP_PLUS_CURRENCY,
      pricingType: "ONE_TIME",
    },
    quantity: 1,
    merchantReference: reference,
    ...(normalizedEmail ? { customerEmail: normalizedEmail } : {}),
    metadata: {
      order_no: reference,
      product: "recap_plus",
      platform: input.platform,
      ...(normalizedEmail ? { email: normalizedEmail } : {}),
      ...attributionMeta,
    },
  }

  // Anyway requires successUrl/cancelUrl to be empty or absolute HTTPS URLs.
  if (isHttps) {
    const cleanPath = safePath.split("#")[0] || "/dashboard"
    const separator = cleanPath.includes("?") ? "&" : "?"
    payload.successUrl = `${input.origin}${cleanPath}${separator}checkout=success&order_no=${encodeURIComponent(reference)}`
    payload.cancelUrl = `${input.origin}${cleanPath}${separator}checkout=cancelled`
  }

  const result = await anywayFetch<{ data?: AnywayCheckoutSession }>(
    "/v1/checkout-sessions",
    {
      method: "POST",
      headers: {
        "Idempotency-Key": reference,
      },
      body: JSON.stringify(payload),
    },
    override,
  )

  if (!result?.data?.id || !result.data.url) {
    throw new Error("Anyway did not return a valid checkout session")
  }

  return { session: result.data, orderNo: reference, usesHttpsRedirect: isHttps }
}

export async function fetchAnywayCheckoutSession(
  sessionId: string,
  override?: AnywayRuntimeConfig,
): Promise<AnywayCheckoutSession> {
  const result = await anywayFetch<{ data?: AnywayCheckoutSession }>(
    `/v1/checkout-sessions/${encodeURIComponent(sessionId)}`,
    { method: "GET" },
    override,
  )
  if (!result?.data?.id) {
    throw new Error("Checkout session not found")
  }
  return result.data
}

export async function findAnywayOrderByReference(
  reference: string,
  override?: AnywayRuntimeConfig,
): Promise<AnywayOrderRecord | null> {
  const query = new URLSearchParams({
    merchant_reference: reference,
    size: "5",
  })
  const result = await anywayFetch<{ data?: { records?: AnywayOrderRecord[] } }>(
    `/v1/orders?${query.toString()}`,
    { method: "GET" },
    override,
  )
  const records = result?.data?.records ?? []
  return records.find((order) => (order.merchantReference ?? order.merchant_reference) === reference) ?? null
}

const NON_PAID_SESSION_STATUSES = new Set([
  "OPEN",
  "PENDING",
  "EXPIRED",
  "CANCELLED",
  "CANCELED",
  "FAILED",
  "REFUNDED",
])

export function isCheckoutSessionPaid(session: AnywayCheckoutSession): boolean {
  const normalized = String(session.status || "").toUpperCase()
  if (normalized === "COMPLETED" || normalized === "PAID" || normalized === "SUCCEEDED" || normalized === "COMPLETE") {
    return true
  }
  if (normalized && NON_PAID_SESSION_STATUSES.has(normalized)) {
    return false
  }
  return Boolean(session.orderId)
}

export function isOrderPaid(order: AnywayOrderRecord): boolean {
  const normalized = String(order.status || "").toUpperCase()
  return normalized === "PAID" || normalized === "COMPLETED" || normalized === "SUCCEEDED"
}

export function isRecapPlusOrderNo(orderNo: string | null | undefined): boolean {
  return typeof orderNo === "string" && /^pbplus-[a-z0-9_-]{6,100}$/i.test(orderNo.trim())
}

export function isRecapPlusOrderTarget(input: {
  orderNo?: string | null
  product?: string | null
  hasExistingPass?: boolean
}): boolean {
  if (input.orderNo) {
    return isRecapPlusOrderNo(input.orderNo)
  }
  if (input.product) {
    return input.product === "recap_plus"
  }
  return Boolean(input.hasExistingPass)
}

function decodeBase64Url(value: string): Uint8Array {
  const normalized = value.replace(/-/g, "+").replace(/_/g, "/")
  const padded = normalized + "=".repeat((4 - (normalized.length % 4)) % 4)
  const binary = atob(padded)
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i)
  }
  return bytes
}

function toArrayBuffer(bytes: Uint8Array): ArrayBuffer {
  return bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer
}

async function getWebhookSigningKeys(environment: AnywayEnvironment, refresh = false): Promise<CryptoKey[]> {
  const cached = signingKeyCache.get(environment)
  if (cached && !refresh) {
    return cached
  }

  const response = await fetch(WEBHOOK_SIGNING_KEY_URLS[environment], { cache: "no-store" })
  if (!response.ok) {
    throw new Error(`Failed to fetch Anyway webhook signing keys (${response.status})`)
  }

  const body = (await response.json()) as { keys?: Array<{ crv?: string; x?: string }> }
  const jwks = Array.isArray(body?.keys) ? body.keys : []
  const keys = await Promise.all(
    jwks
      .filter((jwk): jwk is { crv: string; x: string } => jwk?.crv === "Ed25519" && typeof jwk?.x === "string")
      .map((jwk) =>
        crypto.subtle.importKey(
          "raw",
          toArrayBuffer(decodeBase64Url(jwk.x)),
          { name: "Ed25519" },
          false,
          ["verify"],
        ),
      ),
  )

  if (keys.length === 0) {
    throw new Error("Anyway webhook signing key list is empty")
  }

  signingKeyCache.set(environment, keys)
  return keys
}

/**
 * Verifies Standard Webhooks Ed25519 signatures sent by Anyway.
 * Signed payload format: `${webhookId}.${timestamp}.${rawBody}` with `v1a,<base64>` signature.
 */
export async function verifyAnywayWebhookSignature(
  rawBody: string,
  headers: {
    webhookId: string
    webhookTimestamp: string
    webhookSignature: string
  },
  environment: AnywayEnvironment = getAnywayEnvironment(),
): Promise<boolean> {
  const { webhookId, webhookTimestamp, webhookSignature } = headers
  if (!rawBody || !webhookId || !webhookTimestamp || !webhookSignature) {
    return false
  }

  const nowSeconds = Math.floor(Date.now() / 1000)
  const parsedTimestamp = Number.parseInt(webhookTimestamp, 10)
  if (!Number.isFinite(parsedTimestamp) || Math.abs(nowSeconds - parsedTimestamp) > 300) {
    return false
  }

  const signatures = webhookSignature
    .split(" ")
    .map((part) => part.trim())
    .filter(Boolean)
    .map((part) => {
      const [version, encoded] = part.split(",", 2)
      if (version !== "v1a" || !encoded) return null
      try {
        return decodeBase64Url(encoded)
      } catch {
        return null
      }
    })
    .filter((sig): sig is Uint8Array => Boolean(sig))

  if (signatures.length === 0) {
    return false
  }

  const signedContent = new TextEncoder().encode(`${webhookId}.${webhookTimestamp}.${rawBody}`)

  // Platform signing keys can rotate; retry once with a fresh JWKS fetch.
  for (const refresh of [false, true]) {
    const keys = await getWebhookSigningKeys(environment, refresh)
    for (const signature of signatures) {
      for (const key of keys) {
        const valid = await crypto.subtle.verify(
          { name: "Ed25519" },
          key,
          toArrayBuffer(signature),
          toArrayBuffer(signedContent),
        )
        if (valid) return true
      }
    }
  }

  return false
}

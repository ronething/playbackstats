import {
  WaffoPancake,
  verifyWebhook,
  type WebhookEvent,
  type WebhookEventData,
} from "@waffo/pancake-ts"

import { buildGatewayAttributionMetadata, type OrderAttribution } from "./attribution.ts"
import { RECAP_PLUS_AMOUNT_CENTS, RECAP_PLUS_CURRENCY } from "./recap-plus-config.ts"

export const DEFAULT_WAFFO_MERCHANT_ID = "MER_2zlUgTeeN4UmDmuLzkkaD0"
export const DEFAULT_WAFFO_STORE_ID = "STO_0pAyQHGDBwIFxTDIZJtRVP"
export const DEFAULT_WAFFO_PLUS_PRODUCT_ID = "PROD_5BnTSXlQYnrwPfPwAKh5FG"

export type WaffoEnvironment = "test" | "prod"

export interface WaffoRuntimeConfig {
  merchantId?: string | null
  privateKey?: string | null
  storeId?: string | null
  environment?: WaffoEnvironment | null
  plusProductId?: string | null
  apiBaseUrl?: string | null
}

export interface WaffoOnetimeOrderRecord {
  id: string
  buyerEmail?: string | null
  currency?: string | null
  status?: string | null
  orderMerchantExternalId?: string | null
  metadata?: Record<string, unknown> | string | null
  priceSnapshot?: {
    currency?: string | null
    subtotal?: number | string | null
    taxAmount?: number | string | null
    total?: number | string | null
  } | null
  createdAt?: string | null
}

export interface WaffoPaymentRecord {
  id: string
  orderId?: string | null
  status?: string | null
  refundStatus?: string | null
  orderMerchantExternalId?: string | null
  snapshotAmountDetails?: {
    total?: number | string | null
    currency?: string | null
  } | null
}

export function normalizeWaffoPrivateKey(raw: string): string {
  const trimmed = raw.trim()
  if (!trimmed) return ""

  const unescaped = trimmed.replace(/\\n/g, "\n")
  if (unescaped.includes("-----BEGIN")) {
    return unescaped
  }

  // Support base64-encoded PEM stored in CI/Wrangler secrets
  if (/^[A-Za-z0-9+/=\s]+$/.test(trimmed)) {
    try {
      const decoded = Buffer.from(trimmed.replace(/\s+/g, ""), "base64").toString("utf-8").trim()
      if (decoded.includes("-----BEGIN")) {
        return decoded
      }
    } catch {
      // Fall through and let @waffo/pancake-ts handle raw base64 DER
    }
  }

  return unescaped
}

export function getWaffoEnvironment(override?: string | null): WaffoEnvironment {
  const raw = (override?.trim() || process.env.WAFFO_ENVIRONMENT?.trim() || "prod").toLowerCase()
  return raw === "test" ? "test" : "prod"
}

export function getWaffoStoreId(override?: string | null): string {
  return override?.trim() || process.env.WAFFO_STORE_ID?.trim() || DEFAULT_WAFFO_STORE_ID
}

export function getWaffoPlusProductId(override?: WaffoRuntimeConfig): string {
  return (
    override?.plusProductId?.trim() ||
    process.env.WAFFO_PLUS_PRODUCT_ID?.trim() ||
    DEFAULT_WAFFO_PLUS_PRODUCT_ID
  )
}

export function parseDisplayAmountToCents(value: string | number | null | undefined): number | undefined {
  if (typeof value === "number" && Number.isFinite(value) && value >= 0) {
    return Math.round(value * 100)
  }
  if (typeof value === "string") {
    const cleaned = value.trim()
    if (!cleaned) return undefined
    const parsed = Number(cleaned)
    if (Number.isFinite(parsed) && parsed >= 0) {
      return Math.round(parsed * 100)
    }
  }
  return undefined
}

export function createWaffoClient(override?: WaffoRuntimeConfig): WaffoPancake {
  const merchantId =
    override?.merchantId?.trim() || process.env.WAFFO_MERCHANT_ID?.trim() || DEFAULT_WAFFO_MERCHANT_ID
  const rawKey = override?.privateKey?.trim() || process.env.WAFFO_PRIVATE_KEY?.trim()
  if (!merchantId || !rawKey) {
    throw new Error("WAFFO_MERCHANT_ID and WAFFO_PRIVATE_KEY are required")
  }

  const baseUrl = override?.apiBaseUrl?.trim() || process.env.WAFFO_API_BASE_URL?.trim() || undefined
  return new WaffoPancake({
    merchantId,
    privateKey: normalizeWaffoPrivateKey(rawKey),
    ...(baseUrl ? { baseUrl } : {}),
  })
}

export async function createWaffoRecapPlusCheckoutSession(
  input: {
    origin: string
    returnPath: string
    platform: "youtube" | "spotify" | "youtube-music" | "tiktok" | "apple-music" | "netflix"
    locale?: string
    email?: string
    attribution?: OrderAttribution | null
  },
  override?: WaffoRuntimeConfig,
): Promise<{
  sessionId: string
  checkoutUrl: string
  orderNo: string
  amountCents: number
  currency: string
  usesHttpsRedirect: boolean
}> {
  const client = createWaffoClient(override)
  const orderNo = `pbplus-${input.platform}-${crypto.randomUUID().replace(/-/g, "")}`
  const productId = getWaffoPlusProductId(override)
  const safePath =
    input.returnPath.startsWith("/") && !input.returnPath.startsWith("//")
      ? input.returnPath
      : "/dashboard"
  const isHttps = input.origin.startsWith("https://")
  const normalizedEmail = input.email?.trim().toLowerCase()

  let successUrl: string | undefined
  if (isHttps) {
    const cleanPath = safePath.split("#")[0] || "/dashboard"
    const separator = cleanPath.includes("?") ? "&" : "?"
    successUrl = `${input.origin}${cleanPath}${separator}checkout=success&order_no=${encodeURIComponent(orderNo)}`
  }

  const metadata: Record<string, string> = {
    order_no: orderNo,
    product: "recap_plus",
    platform: input.platform,
    locale: input.locale || "en",
    ...buildGatewayAttributionMetadata(input.attribution),
  }
  if (normalizedEmail) {
    metadata.email = normalizedEmail
  }

  // Waffo rejects buyerEmail > 64 chars at session creation; keep longer emails in metadata/D1 only
  const buyerEmail = normalizedEmail && normalizedEmail.length <= 64 ? normalizedEmail : undefined

  const session = await client.checkout.createSession(
    {
      productId,
      currency: RECAP_PLUS_CURRENCY,
      orderMerchantExternalId: orderNo,
      language: "en",
      darkMode: true,
      metadata,
      ...(buyerEmail ? { buyerEmail, lockBuyerEmail: false } : {}),
      ...(successUrl ? { successUrl } : {}),
    },
    { idempotencyKey: orderNo },
  )

  if (!session?.sessionId || !session?.checkoutUrl) {
    throw new Error("Waffo Pancake did not return a valid checkout session")
  }

  return {
    sessionId: session.sessionId,
    checkoutUrl: session.checkoutUrl,
    orderNo,
    amountCents: RECAP_PLUS_AMOUNT_CENTS,
    currency: RECAP_PLUS_CURRENCY,
    usesHttpsRedirect: isHttps,
  }
}

export async function findWaffoOrderByExternalId(
  orderNo: string,
  override?: WaffoRuntimeConfig,
): Promise<{ order: WaffoOnetimeOrderRecord | null; payment: WaffoPaymentRecord | null }> {
  const client = createWaffoClient(override)
  const storeId = getWaffoStoreId(override?.storeId)

  const result = await client.graphql.query<{
    onetimeOrders?: WaffoOnetimeOrderRecord[]
    payments?: WaffoPaymentRecord[]
  }>({
    query: `query($storeId: String!, $ref: String!) {
      onetimeOrders(storeId: $storeId, filter: { orderMerchantExternalId: { eq: $ref } }, limit: 5) {
        id
        buyerEmail
        currency
        status
        orderMerchantExternalId
        metadata
        priceSnapshot {
          currency
          subtotal
          taxAmount
          total
        }
        createdAt
      }
      payments(filter: { orderMerchantExternalId: { eq: $ref } }, limit: 5) {
        id
        orderId
        status
        refundStatus
        orderMerchantExternalId
        snapshotAmountDetails {
          total
          currency
        }
      }
    }`,
    variables: { storeId, ref: orderNo },
  })

  if (result.errors && result.errors.length > 0 && !result.data) {
    throw new Error(result.errors[0]?.message || "Waffo GraphQL order lookup failed")
  }

  const orders = result.data?.onetimeOrders ?? []
  const payments = result.data?.payments ?? []
  const order = orders.find((item) => item.orderMerchantExternalId === orderNo) ?? orders[0] ?? null
  const payment =
    payments.find((item) => item.orderId === order?.id) ??
    payments.find((item) => item.orderMerchantExternalId === orderNo) ??
    payments[0] ??
    null

  return { order, payment }
}

export function isWaffoOrderPaid(order: WaffoOnetimeOrderRecord | null | undefined): boolean {
  return String(order?.status || "").toLowerCase() === "completed"
}

export function isWaffoPaymentRefunded(payment: WaffoPaymentRecord | null | undefined): boolean {
  return String(payment?.refundStatus || "").toLowerCase() === "refunded"
}

export function parseWaffoMetadata(
  raw: Record<string, unknown> | string | null | undefined,
): Record<string, unknown> | null {
  if (!raw) return null
  if (typeof raw === "string") {
    try {
      const parsed = JSON.parse(raw) as unknown
      return parsed && typeof parsed === "object" && !Array.isArray(parsed)
        ? (parsed as Record<string, unknown>)
        : null
    } catch {
      return null
    }
  }
  return raw
}

export function extractWaffoCustomerEmail(
  source:
    | {
        buyerEmail?: string | null
        metadata?: Record<string, unknown> | string | null
        orderMetadata?: Record<string, string> | null
      }
    | null
    | undefined,
): string | undefined {
  if (!source) return undefined
  const parsedMeta = parseWaffoMetadata(source.metadata)
  const metaEmail = source.orderMetadata?.email ?? parsedMeta?.email
  const candidates = [source.buyerEmail, typeof metaEmail === "string" ? metaEmail : undefined]
  for (const candidate of candidates) {
    if (typeof candidate === "string" && candidate.trim().includes("@")) {
      return candidate.trim().toLowerCase()
    }
  }
  return undefined
}

export function verifyWaffoWebhookEvent(
  rawBody: string,
  signatureHeader: string | null | undefined,
  options?: {
    environment?: WaffoEnvironment
    storeId?: string | null
    publicKey?: string
  },
): WebhookEvent<WebhookEventData> {
  const expectedEnv = getWaffoEnvironment(options?.environment)
  const expectedStoreId = getWaffoStoreId(options?.storeId)

  const event = verifyWebhook<WebhookEventData>(rawBody, signatureHeader, {
    environment: expectedEnv,
    ...(options?.publicKey ? { publicKey: options.publicKey } : {}),
  })

  if (event.storeId !== expectedStoreId) {
    throw new WaffoWebhookScopeError(`Unexpected webhook storeId: ${event.storeId}`)
  }
  if (event.mode !== expectedEnv) {
    throw new WaffoWebhookScopeError(`Unexpected webhook mode: ${event.mode} (expected ${expectedEnv})`)
  }

  return event
}

export class WaffoWebhookScopeError extends Error {
  constructor(message: string) {
    super(message)
    this.name = "WaffoWebhookScopeError"
  }
}

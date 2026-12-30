import { getCloudflareContext } from "@opennextjs/cloudflare"

import {
  DEFAULT_WAFFO_MERCHANT_ID,
  DEFAULT_WAFFO_PLUS_PRODUCT_ID,
  DEFAULT_WAFFO_STORE_ID,
  type WaffoEnvironment,
} from "./waffo-server.ts"

export type PaymentProvider = "waffo" | "anyway"

export interface D1PreparedStatementLike {
  bind(...values: unknown[]): D1PreparedStatementLike
  first<T = Record<string, unknown>>(column?: string): Promise<T | null>
  run(): Promise<{ success: boolean; meta?: { changes?: number } }>
  all<T = Record<string, unknown>>(): Promise<{ results?: T[] }>
}

export interface D1DatabaseLike {
  prepare(query: string): D1PreparedStatementLike
}

export interface SendEmailMessageInput {
  from: string | { name: string; email: string }
  to: string | { name: string; email: string } | Array<string | { name: string; email: string }>
  replyTo?: string | { name: string; email: string }
  subject: string
  text?: string
  html?: string
}

export interface SendEmailBindingLike {
  send(message: SendEmailMessageInput): Promise<{ messageId?: string }>
}

export interface RuntimeCloudflareContext {
  db: D1DatabaseLike | null
  email: SendEmailBindingLike | null
  feishuWebhookUrl: string | null
  feishuAlertWebhookUrl: string | null
  paymentProvider: PaymentProvider
  waffoMerchantId: string
  waffoPrivateKey: string | null
  waffoStoreId: string
  waffoEnvironment: WaffoEnvironment
  waffoPlusProductId: string
  waffoApiBaseUrl: string | null
  anywayApiKey: string | null
  anywayApiBaseUrl: string | null
  youtubeApiKey: string | null
  waitUntil: (promise: Promise<unknown>) => void
}

interface RawCloudflareEnv {
  DB?: D1DatabaseLike
  EMAIL?: SendEmailBindingLike
  FEISHU_WEBHOOK_URL?: string
  FEISHU_ALERT_WEBHOOK_URL?: string
  PAYMENT_PROVIDER?: string
  WAFFO_MERCHANT_ID?: string
  WAFFO_PRIVATE_KEY?: string
  WAFFO_STORE_ID?: string
  WAFFO_ENVIRONMENT?: string
  WAFFO_PLUS_PRODUCT_ID?: string
  WAFFO_API_BASE_URL?: string
  ANYWAY_API_KEY?: string
  ANYWAY_API_BASE_URL?: string
  YOUTUBE_API_KEY?: string
}

function readEnvValue(env: RawCloudflareEnv, key: keyof RawCloudflareEnv): string | null {
  const fromCf = env[key]
  if (typeof fromCf === "string" && fromCf.trim()) {
    return fromCf.trim()
  }
  const fromProcess = process.env[key]
  if (typeof fromProcess === "string" && fromProcess.trim()) {
    return fromProcess.trim()
  }
  return null
}

function resolvePaymentProvider(explicit: string | null, hasWaffo: boolean): PaymentProvider {
  const normalized = explicit?.toLowerCase()
  if (normalized === "waffo") return "waffo"
  if (normalized === "anyway") return "anyway"
  return hasWaffo ? "waffo" : "anyway"
}

function buildContext(
  env: RawCloudflareEnv,
  waitUntil: (promise: Promise<unknown>) => void,
): RuntimeCloudflareContext {
  const waffoMerchantId = readEnvValue(env, "WAFFO_MERCHANT_ID") || DEFAULT_WAFFO_MERCHANT_ID
  const waffoPrivateKey = readEnvValue(env, "WAFFO_PRIVATE_KEY")
  const rawWaffoEnv = readEnvValue(env, "WAFFO_ENVIRONMENT")?.toLowerCase()
  const waffoEnvironment: WaffoEnvironment = rawWaffoEnv === "test" ? "test" : "prod"

  return {
    db: env.DB ?? null,
    email: env.EMAIL ?? null,
    feishuWebhookUrl: readEnvValue(env, "FEISHU_WEBHOOK_URL"),
    feishuAlertWebhookUrl: readEnvValue(env, "FEISHU_ALERT_WEBHOOK_URL"),
    paymentProvider: resolvePaymentProvider(
      readEnvValue(env, "PAYMENT_PROVIDER"),
      Boolean(waffoMerchantId && waffoPrivateKey),
    ),
    waffoMerchantId,
    waffoPrivateKey,
    waffoStoreId: readEnvValue(env, "WAFFO_STORE_ID") || DEFAULT_WAFFO_STORE_ID,
    waffoEnvironment,
    waffoPlusProductId: readEnvValue(env, "WAFFO_PLUS_PRODUCT_ID") || DEFAULT_WAFFO_PLUS_PRODUCT_ID,
    waffoApiBaseUrl: readEnvValue(env, "WAFFO_API_BASE_URL"),
    anywayApiKey: readEnvValue(env, "ANYWAY_API_KEY"),
    anywayApiBaseUrl: readEnvValue(env, "ANYWAY_API_BASE_URL"),
    youtubeApiKey: readEnvValue(env, "YOUTUBE_API_KEY"),
    waitUntil,
  }
}

export async function getRuntimeCloudflareContext(): Promise<RuntimeCloudflareContext> {
  try {
    const context = await getCloudflareContext({ async: true })
    const env = (context?.env ?? {}) as RawCloudflareEnv
    const ctx = context?.ctx

    return buildContext(env, (promise: Promise<unknown>) => {
      const safe = promise.catch((err) => {
        console.error("[background task error]", err)
      })
      if (ctx && typeof ctx.waitUntil === "function") {
        ctx.waitUntil(safe)
      } else {
        void safe
      }
    })
  } catch {
    return buildContext({}, (promise: Promise<unknown>) => {
      void promise.catch((err) => {
        console.error("[background task error]", err)
      })
    })
  }
}

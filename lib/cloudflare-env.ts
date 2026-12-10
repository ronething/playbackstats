import { getCloudflareContext } from "@opennextjs/cloudflare"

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
  waitUntil: (promise: Promise<unknown>) => void
}

interface RawCloudflareEnv {
  DB?: D1DatabaseLike
  EMAIL?: SendEmailBindingLike
  FEISHU_WEBHOOK_URL?: string
  FEISHU_ALERT_WEBHOOK_URL?: string
}

export async function getRuntimeCloudflareContext(): Promise<RuntimeCloudflareContext> {
  try {
    const context = await getCloudflareContext({ async: true })
    const env = (context?.env ?? {}) as RawCloudflareEnv
    const ctx = context?.ctx

    return {
      db: env.DB ?? null,
      email: env.EMAIL ?? null,
      feishuWebhookUrl: env.FEISHU_WEBHOOK_URL?.trim() || process.env.FEISHU_WEBHOOK_URL?.trim() || null,
      feishuAlertWebhookUrl: env.FEISHU_ALERT_WEBHOOK_URL?.trim() || process.env.FEISHU_ALERT_WEBHOOK_URL?.trim() || null,
      waitUntil: (promise: Promise<unknown>) => {
        const safe = promise.catch((err) => {
          console.error("[background task error]", err)
        })
        if (ctx && typeof ctx.waitUntil === "function") {
          ctx.waitUntil(safe)
        } else {
          void safe
        }
      },
    }
  } catch {
    return {
      db: null,
      email: null,
      feishuWebhookUrl: process.env.FEISHU_WEBHOOK_URL?.trim() || null,
      feishuAlertWebhookUrl: process.env.FEISHU_ALERT_WEBHOOK_URL?.trim() || null,
      waitUntil: (promise: Promise<unknown>) => {
        void promise.catch((err) => {
          console.error("[background task error]", err)
        })
      },
    }
  }
}

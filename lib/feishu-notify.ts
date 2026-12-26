import { RECAP_PLUS_PRICE_LABEL } from "./recap-plus-config.ts"

export interface FeishuAttributionFields {
  firstSource?: string | null
  firstMedium?: string | null
  firstCampaign?: string | null
  firstEntryPath?: string | null
}

export type FeishuOrderEvent =
  | ({
      type: "order_created"
      orderNo: string
      sessionId: string
      email: string
      platform: string
      amountCents?: number
      currency?: string
    } & FeishuAttributionFields)
  | ({
      type: "order_paid"
      orderNo: string
      anywayOrderId?: string | null
      email: string
      platform: string
      amountCents?: number
      currency?: string
      source: "webhook" | "verify"
    } & FeishuAttributionFields)
  | ({
      type: "order_refunded"
      orderNo: string
      anywayOrderId?: string | null
      email: string
      platform: string
    } & FeishuAttributionFields)

export interface FeishuRoastFailureEvent {
  model: string
  mode: "preview" | "full"
  platform: string
  locale: string
  error: string
}

function formatUtcTimestamp(): string {
  return new Date().toISOString().replace("T", " ").slice(0, 19) + " UTC"
}

async function postFeishuCard(
  webhookUrl: string | null | undefined,
  card: { template: "green" | "red" | "blue"; title: string; lines: string[] },
): Promise<boolean> {
  const url = webhookUrl?.trim()
  if (!url) return false

  const payload = {
    msg_type: "interactive",
    card: {
      header: {
        template: card.template,
        title: {
          tag: "plain_text",
          content: card.title,
        },
      },
      elements: [
        {
          tag: "markdown",
          content: card.lines.join("\n"),
        },
      ],
    },
  }

  try {
    const response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(4000),
    })
    return response.ok
  } catch (error) {
    console.error("[feishu notify failed]", error)
    return false
  }
}

function formatMoney(amountCents?: number, currency?: string): string {
  if (typeof amountCents !== "number") return RECAP_PLUS_PRICE_LABEL
  const cur = (currency || "USD").toUpperCase()
  const value = (amountCents / 100).toFixed(2)
  return cur === "USD" ? `$${value} USD` : `${value} ${cur}`
}

function sanitizeMarkdownToken(value: string | null | undefined, maxLen = 160): string | null {
  if (typeof value !== "string") return null
  const clean = value.replace(/[\r\n`]+/g, " ").trim().slice(0, maxLen)
  return clean || null
}

export function buildFeishuOrderLines(event: FeishuOrderEvent, timestamp = formatUtcTimestamp()): string[] {
  const lines: string[] = [
    `**订单号**：\`${event.orderNo}\``,
    `**平台**：${event.platform}`,
    `**用户邮箱**：${event.email || "未提供"}`,
  ]

  if (event.type === "order_created") {
    lines.push(`**金额**：${formatMoney(event.amountCents, event.currency)}`)
    lines.push(`**Session**：\`${event.sessionId}\``)
  } else if (event.type === "order_paid") {
    lines.push(`**金额**：${formatMoney(event.amountCents, event.currency)}`)
    if (event.anywayOrderId) {
      const label = event.anywayOrderId.startsWith("ORD_") ? "Waffo 订单" : "渠道订单"
      lines.push(`**${label}**：\`${event.anywayOrderId}\``)
    }
    lines.push(`**确认来源**：${event.source}`)
  } else if (event.anywayOrderId) {
    const label = event.anywayOrderId.startsWith("ORD_") ? "Waffo 订单" : "渠道订单"
    lines.push(`**${label}**：\`${event.anywayOrderId}\``)
  }

  const safeSource = sanitizeMarkdownToken(event.firstSource, 100)
  const safeMedium = sanitizeMarkdownToken(event.firstMedium, 60)
  const safeCampaign = sanitizeMarkdownToken(event.firstCampaign, 100)
  const safeEntryPath = sanitizeMarkdownToken(event.firstEntryPath, 160)

  if (safeSource) {
    const mediumPart = safeMedium && safeMedium !== safeSource ? ` (${safeMedium})` : ""
    const campaignPart = safeCampaign ? ` · campaign: \`${safeCampaign}\`` : ""
    lines.push(`**首次来源**：\`${safeSource}\`${mediumPart}${campaignPart}`)
  }
  if (safeEntryPath) {
    lines.push(`**着陆页**：\`${safeEntryPath}\``)
  }

  lines.push(`**时间**：${timestamp}`)
  return lines
}

export async function notifyFeishuOrderEvent(
  webhookUrl: string | null | undefined,
  event: FeishuOrderEvent,
): Promise<boolean> {
  const url = webhookUrl?.trim()
  if (!url) return false

  const template =
    event.type === "order_paid" ? "green" : event.type === "order_refunded" ? "red" : "blue"
  const title =
    event.type === "order_paid"
      ? "✅ Playback Stats 收款成功"
      : event.type === "order_refunded"
        ? "⚠️ Playback Stats 订单退款"
        : "🧾 Playback Stats 新订单创建"

  const lines = buildFeishuOrderLines(event)

  return postFeishuCard(webhookUrl, { template, title, lines })
}

export async function notifyFeishuRoastFailure(
  webhookUrl: string | null | undefined,
  event: FeishuRoastFailureEvent,
): Promise<boolean> {
  const sanitizedError = event.error.replace(/\s+/g, " ").replace(/`/g, "'").trim().slice(0, 400) || "Unknown error"
  return postFeishuCard(webhookUrl, {
    template: "red",
    title: "🚨 Playback Stats AI 调用失败",
    lines: [
      `**模型**：\`${event.model}\``,
      `**模式**：${event.mode}`,
      `**平台 / 语言**：${event.platform} / ${event.locale}`,
      `**错误**：\`${sanitizedError}\``,
      `**时间**：${formatUtcTimestamp()}`,
    ],
  })
}

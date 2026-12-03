import { RECAP_PLUS_PRICE_LABEL } from "@/lib/recap-plus-config"

export type FeishuOrderEvent =
  | {
      type: "order_created"
      orderNo: string
      sessionId: string
      email: string
      platform: string
      amountCents?: number
      currency?: string
    }
  | {
      type: "order_paid"
      orderNo: string
      anywayOrderId?: string | null
      email: string
      platform: string
      amountCents?: number
      currency?: string
      source: "webhook" | "verify"
    }
  | {
      type: "order_refunded"
      orderNo: string
      anywayOrderId?: string | null
      email: string
      platform: string
    }

function formatMoney(amountCents?: number, currency?: string): string {
  if (typeof amountCents !== "number") return RECAP_PLUS_PRICE_LABEL
  const cur = (currency || "USD").toUpperCase()
  const value = (amountCents / 100).toFixed(2)
  return cur === "USD" ? `$${value} USD` : `${value} ${cur}`
}

export async function notifyFeishuOrderEvent(
  webhookUrl: string | null | undefined,
  event: FeishuOrderEvent,
): Promise<boolean> {
  const url = webhookUrl?.trim()
  if (!url) return false

  const timestamp = new Date().toISOString().replace("T", " ").slice(0, 19) + " UTC"
  const template =
    event.type === "order_paid" ? "green" : event.type === "order_refunded" ? "red" : "blue"
  const title =
    event.type === "order_paid"
      ? "✅ Playback Stats 收款成功"
      : event.type === "order_refunded"
        ? "⚠️ Playback Stats 订单退款"
        : "🧾 Playback Stats 新订单创建"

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
    if (event.anywayOrderId) lines.push(`**Anyway 订单**：\`${event.anywayOrderId}\``)
    lines.push(`**确认来源**：${event.source}`)
  } else if (event.anywayOrderId) {
    lines.push(`**Anyway 订单**：\`${event.anywayOrderId}\``)
  }

  lines.push(`**时间**：${timestamp}`)

  const payload = {
    msg_type: "interactive",
    card: {
      header: {
        template,
        title: {
          tag: "plain_text",
          content: title,
        },
      },
      elements: [
        {
          tag: "markdown",
          content: lines.join("\n"),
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

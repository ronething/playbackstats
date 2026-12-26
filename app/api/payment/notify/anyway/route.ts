import type { NextRequest } from "next/server"

import {
  extractAnywayCustomerEmail,
  isOrderPaid,
  isRecapPlusOrderTarget,
  verifyAnywayWebhookSignature,
} from "@/lib/anyway-server"
import { mergeOrderAttribution, sanitizeOrderAttribution } from "@/lib/attribution"
import { getRuntimeCloudflareContext } from "@/lib/cloudflare-env"
import { notifyFeishuOrderEvent } from "@/lib/feishu-notify"
import { getPassByLookup, markPassRefunded } from "@/lib/plus-db"
import { fulfillPaidPass } from "@/lib/plus-fulfillment"

interface AnywayWebhookPayload {
  type?: string
  data?: {
    customer?: {
      email?: string
    }
    order?: {
      orderId?: string
      id?: string
      merchantReference?: string
      status?: string
      amountCents?: number
      amount?: number
      currency?: string
      customerEmail?: string
      customer_email?: string
      email?: string
      customer?: { email?: string }
      metadata?: Record<string, unknown>
    }
    session?: {
      id?: string
      orderId?: string
      merchantReference?: string
      status?: string
      amount?: number
      currency?: string
      customerEmail?: string
      customer_email?: string
      email?: string
      customer?: { email?: string }
      metadata?: Record<string, unknown>
    }
  }
}

function readMeta(meta: Record<string, unknown> | undefined, key: string): string | undefined {
  const value = meta?.[key]
  return typeof value === "string" && value.trim() ? value.trim() : undefined
}

export async function POST(request: NextRequest) {
  try {
    const rawBody = await request.text()
    const webhookId = request.headers.get("webhook-id")?.trim() || ""
    const webhookTimestamp = request.headers.get("webhook-timestamp")?.trim() || ""
    const webhookSignature = request.headers.get("webhook-signature")?.trim() || ""

    if (!rawBody || !webhookId || !webhookTimestamp || !webhookSignature) {
      return Response.json({ error: "Missing webhook signature headers" }, { status: 401 })
    }

    const valid = await verifyAnywayWebhookSignature(rawBody, {
      webhookId,
      webhookTimestamp,
      webhookSignature,
    })

    if (!valid) {
      return Response.json({ error: "Invalid webhook signature" }, { status: 401 })
    }

    const payload = JSON.parse(rawBody) as AnywayWebhookPayload
    const eventType = String(payload?.type || "unknown")
    const normalizedType = eventType.toLowerCase()
    const order = payload?.data?.order
    const session = payload?.data?.session

    const orderNo =
      order?.merchantReference ||
      session?.merchantReference ||
      readMeta(order?.metadata, "order_no") ||
      readMeta(session?.metadata, "order_no")
    const sessionId = session?.id
    const anywayOrderId = order?.orderId ?? order?.id ?? session?.orderId ?? null
    const email =
      extractAnywayCustomerEmail(order) ||
      extractAnywayCustomerEmail(session) ||
      (typeof payload?.data?.customer?.email === "string" && payload.data.customer.email.includes("@")
        ? payload.data.customer.email.trim().toLowerCase()
        : undefined)
    const platform = readMeta(order?.metadata, "platform") || readMeta(session?.metadata, "platform") || "youtube"
    const product = readMeta(order?.metadata, "product") || readMeta(session?.metadata, "product")

    const cf = await getRuntimeCloudflareContext()
    const existingPass =
      !orderNo && !product
        ? await getPassByLookup(cf.db, {
            sessionId,
            anywayOrderId: anywayOrderId ?? undefined,
          })
        : null

    if (
      !isRecapPlusOrderTarget({
        orderNo,
        product,
        hasExistingPass: Boolean(existingPass),
      })
    ) {
      return Response.json({
        received: true,
        ignored: true,
        webhookId,
        eventType,
        orderId: anywayOrderId,
      })
    }

    const isRefundEvent =
      normalizedType.includes("refund") || String(order?.status || "").toUpperCase() === "REFUNDED"
    const isPaidEvent =
      !isRefundEvent &&
      (normalizedType.includes("paid") ||
        normalizedType.includes("completed") ||
        normalizedType.includes("succeeded") ||
        (order ? isOrderPaid(order) : false))

    const metaAttribution = mergeOrderAttribution(
      sanitizeOrderAttribution(order?.metadata),
      sanitizeOrderAttribution(session?.metadata),
    )

    if (isRefundEvent) {
      const refundedPass = await markPassRefunded(cf.db, {
        orderNo,
        sessionId,
        anywayOrderId: anywayOrderId ?? undefined,
      })
      if (cf.feishuWebhookUrl) {
        cf.waitUntil(
          notifyFeishuOrderEvent(cf.feishuWebhookUrl, {
            type: "order_refunded",
            orderNo: refundedPass?.order_no || orderNo || anywayOrderId || "unknown",
            anywayOrderId,
            email: refundedPass?.email || email || "",
            platform: refundedPass?.platform || platform,
            firstSource: refundedPass?.utm_source ?? metaAttribution?.first_source,
            firstMedium: refundedPass?.utm_medium ?? metaAttribution?.first_medium,
            firstCampaign: refundedPass?.utm_campaign ?? metaAttribution?.first_campaign,
            firstEntryPath: refundedPass?.first_entry_path ?? metaAttribution?.first_entry_path,
          }),
        )
      }
    } else if (isPaidEvent) {
      await fulfillPaidPass(cf, {
        orderNo,
        sessionId,
        anywayOrderId,
        email,
        platform,
        amountCents: order?.amountCents ?? order?.amount ?? session?.amount,
        currency: order?.currency ?? session?.currency,
        attribution: metaAttribution,
        source: "webhook",
      })
    }

    return Response.json({
      received: true,
      webhookId,
      eventType,
      orderId: anywayOrderId,
    })
  } catch (error) {
    console.error("[anyway webhook error]", error)
    return Response.json({ error: "Invalid webhook request" }, { status: 400 })
  }
}

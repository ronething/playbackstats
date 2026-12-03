import type { NextRequest } from "next/server"

import { verifyAnywayWebhookSignature } from "@/lib/anyway-server"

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

    const payload = JSON.parse(rawBody) as {
      type?: string
      data?: { order?: { orderId?: string; id?: string; merchantReference?: string; status?: string } }
    }
    const eventType = payload?.type || "unknown"
    const order = payload?.data?.order

    return Response.json({
      received: true,
      webhookId,
      eventType,
      orderId: order?.orderId ?? order?.id ?? null,
    })
  } catch (error) {
    const message = error instanceof Error ? error.message : "Invalid webhook request"
    return Response.json({ error: message }, { status: 400 })
  }
}

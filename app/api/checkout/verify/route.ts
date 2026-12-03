import type { NextRequest } from "next/server"

import {
  fetchAnywayCheckoutSession,
  findAnywayOrderByReference,
  isCheckoutSessionPaid,
  isOrderPaid,
} from "@/lib/anyway-server"
import { getRuntimeCloudflareContext } from "@/lib/cloudflare-env"
import { maskEmail } from "@/lib/plus-db"
import { fulfillPaidPass } from "@/lib/plus-fulfillment"
import { signPlusToken } from "@/lib/plus-token"

function readMetadataString(metadata: Record<string, unknown> | null | undefined, key: string): string | undefined {
  const value = metadata?.[key]
  return typeof value === "string" && value.trim() ? value.trim() : undefined
}

export async function GET(request: NextRequest) {
  const sessionId = request.nextUrl.searchParams.get("session_id")?.trim()
  const orderNo = request.nextUrl.searchParams.get("order_no")?.trim()

  if (!sessionId && !orderNo) {
    return Response.json({ error: "Missing session_id or order_no" }, { status: 400 })
  }

  if (sessionId && !/^[A-Za-z0-9_-]{6,120}$/.test(sessionId)) {
    return Response.json({ error: "Invalid session_id" }, { status: 400 })
  }

  if (orderNo && !/^pbplus-[a-z0-9_-]{6,100}$/i.test(orderNo)) {
    return Response.json({ error: "Invalid order_no" }, { status: 400 })
  }

  try {
    const cf = await getRuntimeCloudflareContext()

    if (sessionId) {
      const session = await fetchAnywayCheckoutSession(sessionId)
      const paid = isCheckoutSessionPaid(session)
      if (!paid) {
        return Response.json({
          unlocked: false,
          sessionId: session.id,
          status: session.status,
        })
      }

      const fulfilled = await fulfillPaidPass(cf, {
        orderNo: session.merchantReference || readMetadataString(session.metadata, "order_no") || orderNo,
        sessionId: session.id,
        anywayOrderId: session.orderId,
        email: session.customerEmail || readMetadataString(session.metadata, "email"),
        platform: readMetadataString(session.metadata, "platform"),
        amountCents: session.amount,
        currency: session.currency,
        source: "verify",
      })

      if (fulfilled.refunded) {
        return Response.json({
          unlocked: false,
          sessionId: session.id,
          status: "refunded",
        })
      }

      const token = await signPlusToken({
        sid: fulfilled.orderNo,
        email: fulfilled.email || undefined,
        expiresAt: fulfilled.expiresAt,
      })
      return Response.json({
        unlocked: true,
        sessionId: session.id,
        orderNo: fulfilled.orderNo,
        status: session.status,
        orderId: session.orderId ?? null,
        email: fulfilled.email ? maskEmail(fulfilled.email) : null,
        expiresAt: fulfilled.expiresAt,
        token,
      })
    }

    const order = await findAnywayOrderByReference(orderNo!)
    if (!order || !isOrderPaid(order)) {
      return Response.json({
        unlocked: false,
        orderNo,
        status: order?.status ?? "pending",
      })
    }

    const fulfilled = await fulfillPaidPass(cf, {
      orderNo: order.merchantReference || orderNo!,
      anywayOrderId: order.orderId ?? order.id ?? null,
      email: order.customerEmail || readMetadataString(order.metadata, "email"),
      platform: readMetadataString(order.metadata, "platform"),
      amountCents: order.amountCents,
      currency: order.currency,
      source: "verify",
    })

    if (fulfilled.refunded) {
      return Response.json({
        unlocked: false,
        orderNo: fulfilled.orderNo,
        status: "refunded",
      })
    }

    const token = await signPlusToken({
      sid: fulfilled.orderNo,
      email: fulfilled.email || undefined,
      expiresAt: fulfilled.expiresAt,
    })
    return Response.json({
      unlocked: true,
      sessionId: fulfilled.orderNo,
      orderNo: fulfilled.orderNo,
      status: order.status ?? "PAID",
      orderId: order.orderId ?? order.id ?? null,
      email: fulfilled.email ? maskEmail(fulfilled.email) : null,
      expiresAt: fulfilled.expiresAt,
      token,
    })
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to verify checkout session"
    return Response.json({ error: message }, { status: 502 })
  }
}

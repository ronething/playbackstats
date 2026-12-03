import type { NextRequest } from "next/server"

import {
  fetchAnywayCheckoutSession,
  findAnywayOrderByReference,
  isCheckoutSessionPaid,
  isOrderPaid,
} from "@/lib/anyway-server"
import { signPlusToken } from "@/lib/plus-token"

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

      const token = await signPlusToken(session.id)
      return Response.json({
        unlocked: true,
        sessionId: session.id,
        status: session.status,
        orderId: session.orderId ?? null,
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

    const resolvedId = order.orderId || order.id || orderNo!
    const token = await signPlusToken(resolvedId)
    return Response.json({
      unlocked: true,
      sessionId: resolvedId,
      status: order.status ?? "PAID",
      orderId: order.orderId ?? order.id ?? null,
      token,
    })
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to verify checkout session"
    return Response.json({ error: message }, { status: 502 })
  }
}

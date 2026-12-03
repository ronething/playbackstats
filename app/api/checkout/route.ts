import type { NextRequest } from "next/server"
import { z } from "zod"

import { createRecapPlusCheckoutSession, RECAP_PLUS_AMOUNT_CENTS } from "@/lib/anyway-server"

const checkoutBodySchema = z.object({
  platform: z.enum(["youtube", "spotify"]).default("youtube"),
  returnPath: z.string().max(200).default("/dashboard"),
})

export async function POST(request: NextRequest) {
  try {
    const raw = await request.json().catch(() => ({}))
    const parsed = checkoutBodySchema.safeParse(raw)
    if (!parsed.success) {
      return Response.json({ error: "Invalid checkout request" }, { status: 400 })
    }

    const origin = request.nextUrl.origin
    const { session, usesHttpsRedirect } = await createRecapPlusCheckoutSession({
      origin,
      returnPath: parsed.data.returnPath,
      platform: parsed.data.platform,
    })

    return Response.json({
      sessionId: session.id,
      checkoutUrl: session.url,
      amount: session.amount ?? RECAP_PLUS_AMOUNT_CENTS,
      currency: session.currency ?? "USD",
      mode: usesHttpsRedirect ? "redirect" : "popup",
    })
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not start checkout"
    return Response.json({ error: message }, { status: 500 })
  }
}

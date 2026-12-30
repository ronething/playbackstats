import type { NextRequest } from "next/server"

import { getRuntimeCloudflareContext } from "@/lib/cloudflare-env"
import { SHARE_SLUG_PATTERN } from "@/lib/viral-schema"
import { deleteSharedSnapshot, getSharedSnapshot } from "@/lib/viral-store"

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ slug: string }> },
) {
  const { slug } = await context.params
  if (!SHARE_SLUG_PATTERN.test(slug)) {
    return Response.json({ error: "Not found" }, { status: 404 })
  }

  const cf = await getRuntimeCloudflareContext()
  const snapshot = await getSharedSnapshot(cf.db, slug)
  if (!snapshot) {
    return Response.json({ error: "Share link expired or not found" }, { status: 404 })
  }

  return Response.json(snapshot, {
    headers: { "Cache-Control": "public, max-age=60" },
  })
}

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ slug: string }> },
) {
  const { slug } = await context.params
  if (!SHARE_SLUG_PATTERN.test(slug)) {
    return Response.json({ error: "Not found" }, { status: 404 })
  }

  const token = request.headers.get("x-delete-token")?.trim() || ""
  if (!token) {
    return Response.json({ error: "Missing delete token" }, { status: 401 })
  }

  const cf = await getRuntimeCloudflareContext()
  const deleted = await deleteSharedSnapshot(cf.db, slug, token)
  if (!deleted) {
    return Response.json({ error: "Invalid delete token or link already removed" }, { status: 404 })
  }

  return Response.json({ deleted: true }, { headers: { "Cache-Control": "no-store" } })
}

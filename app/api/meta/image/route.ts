import type { NextRequest } from "next/server"

import { isTrustedAvatarImageUrl } from "@/lib/viral-schema"

const MAX_IMAGE_BYTES = 2 * 1024 * 1024
const FETCH_TIMEOUT_MS = 6000

export async function GET(request: NextRequest) {
  const rawUrl = request.nextUrl.searchParams.get("url")
  if (!isTrustedAvatarImageUrl(rawUrl)) {
    return new Response("Invalid or untrusted image URL", { status: 400 })
  }

  try {
    const upstream = await fetch(rawUrl, {
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
      headers: {
        Accept: "image/avif,image/webp,image/png,image/jpeg,*/*;q=0.8",
      },
    })
    if (!upstream.ok) {
      return new Response("Upstream image unavailable", { status: 502 })
    }

    const contentType = upstream.headers.get("content-type") || ""
    if (!contentType.toLowerCase().startsWith("image/")) {
      return new Response("Unsupported media type", { status: 415 })
    }

    const bytes = await upstream.arrayBuffer()
    if (bytes.byteLength === 0 || bytes.byteLength > MAX_IMAGE_BYTES) {
      return new Response("Image size out of bounds", { status: 413 })
    }

    return new Response(bytes, {
      status: 200,
      headers: {
        "Content-Type": contentType,
        "Cache-Control": "public, max-age=604800, stale-while-revalidate=86400",
        "Access-Control-Allow-Origin": "*",
        "Cross-Origin-Resource-Policy": "cross-origin",
      },
    })
  } catch {
    return new Response("Failed to fetch image", { status: 504 })
  }
}

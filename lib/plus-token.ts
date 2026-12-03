const TOKEN_VERSION = "rp1"
const DEFAULT_TTL_SECONDS = 60 * 60 * 24 * 365 // 1 year local pass

export interface PlusTokenPayload {
  v: typeof TOKEN_VERSION
  sid: string
  iat: number
  exp: number
}

function getSigningSecret(): string {
  const secret = process.env.RECAP_PLUS_SECRET?.trim()
  if (secret && secret.length >= 16) return secret
  if (process.env.NODE_ENV !== "production") {
    return "playbackstats-local-dev-signing-secret-v1"
  }
  throw new Error("RECAP_PLUS_SECRET is not configured")
}

function toBase64Url(bytes: Uint8Array): string {
  let binary = ""
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i])
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "")
}

function fromBase64Url(value: string): Uint8Array {
  const padded = value.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((value.length + 3) % 4)
  const binary = atob(padded)
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i)
  }
  return bytes
}

async function importHmacKey(secret: string): Promise<CryptoKey> {
  return crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign", "verify"],
  )
}

export async function signPlusToken(sessionId: string): Promise<string> {
  const now = Math.floor(Date.now() / 1000)
  const payload: PlusTokenPayload = {
    v: TOKEN_VERSION,
    sid: sessionId,
    iat: now,
    exp: now + DEFAULT_TTL_SECONDS,
  }
  const encodedPayload = toBase64Url(new TextEncoder().encode(JSON.stringify(payload)))
  const key = await importHmacKey(getSigningSecret())
  const signature = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(encodedPayload))
  return `${encodedPayload}.${toBase64Url(new Uint8Array(signature))}`
}

export async function verifyPlusToken(token: string | null | undefined): Promise<PlusTokenPayload | null> {
  if (!token || typeof token !== "string") return null
  const parts = token.split(".")
  if (parts.length !== 2) return null
  const [encodedPayload, encodedSig] = parts
  if (!encodedPayload || !encodedSig) return null

  try {
    const key = await importHmacKey(getSigningSecret())
    const sigBytes = fromBase64Url(encodedSig)
    const sigBuffer = new ArrayBuffer(sigBytes.byteLength)
    new Uint8Array(sigBuffer).set(sigBytes)
    const valid = await crypto.subtle.verify(
      "HMAC",
      key,
      sigBuffer,
      new TextEncoder().encode(encodedPayload),
    )
    if (!valid) return null

    const payload = JSON.parse(new TextDecoder().decode(fromBase64Url(encodedPayload))) as PlusTokenPayload
    if (payload.v !== TOKEN_VERSION || typeof payload.sid !== "string" || !payload.sid) return null
    const now = Math.floor(Date.now() / 1000)
    if (typeof payload.exp !== "number" || payload.exp < now) return null
    return payload
  } catch {
    return null
  }
}

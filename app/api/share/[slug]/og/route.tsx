import { ImageResponse } from "next/og"
import type { NextRequest } from "next/server"

import { getRuntimeCloudflareContext } from "@/lib/cloudflare-env"
import {
  ORBIT_THEMES,
  computeOrbitLayout,
  formatPercentileRankTag,
  getOrbitAvatarTint,
  getOrbitInitials,
  getViralPlatformMeta,
} from "@/lib/orbit-layout"
import { SHARE_SLUG_PATTERN, isTrustedAvatarImageUrl } from "@/lib/viral-schema"
import { getSharedSnapshot } from "@/lib/viral-store"

const OG_WIDTH = 1200
const OG_HEIGHT = 630
const OG_AVATAR_FETCH_TIMEOUT_MS = 1800
const OG_FONT_FETCH_TIMEOUT_MS = 2200
const MAX_AVATAR_BYTES = 512 * 1024

function bytesToBase64(bytes: Uint8Array): string {
  let binary = ""
  const chunk = 0x8000
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk))
  }
  return btoa(binary)
}

async function fetchAvatarDataUri(url: string | undefined): Promise<string | null> {
  if (!isTrustedAvatarImageUrl(url)) return null
  try {
    const res = await fetch(url, {
      signal: AbortSignal.timeout(OG_AVATAR_FETCH_TIMEOUT_MS),
      headers: { Accept: "image/jpeg,image/png;q=0.9" },
    })
    if (!res.ok) return null
    const ct = (res.headers.get("content-type") || "").toLowerCase()
    if (!ct.startsWith("image/jpeg") && !ct.startsWith("image/png") && !ct.startsWith("image/jpg")) {
      return null
    }
    const buf = await res.arrayBuffer()
    if (buf.byteLength === 0 || buf.byteLength > MAX_AVATAR_BYTES) return null
    const mime = ct.startsWith("image/png") ? "image/png" : "image/jpeg"
    return `data:${mime};base64,${bytesToBase64(new Uint8Array(buf))}`
  } catch {
    return null
  }
}

/**
 * Fetches an ultra-lightweight (~4–15KB) TrueType subset font from Google Fonts
 * containing only the exact characters needed when CJK/non-Latin glyphs appear.
 */
async function loadCjkSubsetFont(rawText: string): Promise<ArrayBuffer | null> {
  const hasNonLatin = /[^\u0000-\u024F\u2000-\u206F]/.test(rawText)
  if (!hasNonLatin) return null

  const uniqueChars = Array.from(new Set(Array.from(rawText))).slice(0, 260).join("")
  if (!uniqueChars) return null

  try {
    const cssUrl = `https://fonts.googleapis.com/css2?family=Noto+Sans+SC:wght@700&text=${encodeURIComponent(uniqueChars)}`
    const cssRes = await fetch(cssUrl, {
      signal: AbortSignal.timeout(OG_FONT_FETCH_TIMEOUT_MS),
      headers: {
        // Legacy UA triggers Google Fonts to return a direct TrueType (.ttf) URL compatible with Satori
        "User-Agent": "Mozilla/5.0 (Macintosh; U; Intel Mac OS X 10_6_8; en-us) AppleWebKit/534.50",
      },
    })
    if (!cssRes.ok) return null
    const css = await cssRes.text()
    const match = /url\((https:\/\/[^)]+)\)\s*format\(['"]?truetype['"]?\)/i.exec(css)
    if (!match?.[1]) return null

    const fontRes = await fetch(match[1], {
      signal: AbortSignal.timeout(OG_FONT_FETCH_TIMEOUT_MS),
    })
    if (!fontRes.ok) return null
    return await fontRes.arrayBuffer()
  } catch {
    return null
  }
}

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ slug: string }> },
) {
  const { slug } = await context.params
  const cf = await getRuntimeCloudflareContext()
  const snapshot = SHARE_SLUG_PATTERN.test(slug) ? await getSharedSnapshot(cf.db, slug) : null

  if (!snapshot) {
    return new ImageResponse(
      (
        <div
          style={{
            width: "100%",
            height: "100%",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            background: "linear-gradient(135deg, #18101c 0%, #09090b 100%)",
            color: "#ffffff",
            fontFamily: "sans-serif",
          }}
        >
          <div style={{ fontSize: 22, letterSpacing: "0.18em", color: "#fb7185", marginBottom: 16 }}>
            PLAYBACK STATS
          </div>
          <div style={{ fontSize: 48, fontWeight: 800 }}>Creator &amp; Artist Circles</div>
          <div style={{ fontSize: 24, color: "#a1a1aa", marginTop: 14 }}>
            See who owns your YouTube &amp; music time — parsed locally
          </div>
        </div>
      ),
      {
        width: OG_WIDTH,
        height: OG_HEIGHT,
        headers: { "Cache-Control": "public, max-age=300" },
      },
    )
  }

  const { payload } = snapshot
  const theme = ORBIT_THEMES[payload.theme]
  const isLight = theme.tone === "light"
  const platformMeta = getViralPlatformMeta(payload.platform)
  const isTop12 = payload.layout === "top12"
  const isStory = payload.layout === "story916"
  const visibleItems = payload.items.slice(0, isTop12 ? 12 : Math.min(payload.ringSize, 24))
  const layout = computeOrbitLayout({
    items: visibleItems,
    ringSize: visibleItems.length <= 8 ? 8 : 24,
    centerX: 280,
    centerY: 280,
    maxRadius: 230,
  })

  const platformBadge = isTop12
    ? `${platformMeta.label.toUpperCase()} TOP 12`
    : isStory
      ? `${platformMeta.label.toUpperCase()} 9:16 STORY`
      : `${platformMeta.label.toUpperCase()} ${platformMeta.circleNoun.toUpperCase()}`
  const heading =
    payload.displayName === "YOU"
      ? isTop12
        ? `${payload.periodLabel} Top 12`
        : `${payload.periodLabel} Circle`
      : isTop12
        ? `${payload.displayName}'s Top 12`
        : `${payload.displayName}'s Circle`

  const textPool = [
    platformBadge,
    heading,
    payload.displayName,
    payload.archetypeTitle,
    payload.heroMetric,
    payload.heroLabel,
    payload.percentile?.headline ?? "",
    ...visibleItems.slice(0, 12).map((item) => `${item.name} ${item.metricLabel} ${getOrbitInitials(item.name)}`),
    "GLOBAL RANK TOP Make yours free playbackstats.com #1234567890%",
  ].join(" ")

  const [cjkFontData, dataUris] = await Promise.all([
    loadCjkSubsetFont(textPool),
    Promise.all(
      visibleItems.map((item, idx) =>
        idx < (isTop12 ? 12 : 16) ? fetchAvatarDataUri(item.avatarUrl) : Promise.resolve(null),
      ),
    ),
  ])

  const fontFamily = cjkFontData ? '"Noto Sans SC", sans-serif' : "sans-serif"

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "35px 52px",
          background: `radial-gradient(circle at 28% 50%, ${theme.bgStart} 0%, ${theme.bgMid} 56%, ${theme.bgEnd} 100%)`,
          color: theme.textPrimary,
          fontFamily,
        }}
      >
        {/* Left: Orbit Circle OR Top 12 4x3 Grid */}
        {isTop12 ? (
          <div
            style={{
              width: 560,
              height: 540,
              display: "flex",
              flexWrap: "wrap",
              gap: 12,
              alignContent: "center",
              justifyContent: "center",
              flexShrink: 0,
            }}
          >
            {visibleItems.slice(0, 12).map((item, idx) => {
              const src = dataUris[idx]
              const isTop1 = item.rank === 1
              return (
                <div
                  key={item.rank}
                  style={{
                    width: 130,
                    height: 162,
                    borderRadius: 18,
                    backgroundColor: isLight
                      ? isTop1
                        ? "#16161a"
                        : "#faf7f1"
                      : isTop1
                        ? "rgba(252, 211, 77, 0.12)"
                        : "rgba(255,255,255,0.05)",
                    border: isTop1
                      ? `2px solid ${theme.crownColor}`
                      : isLight
                        ? "1px solid rgba(24,24,27,0.16)"
                        : "1px solid rgba(255,255,255,0.12)",
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    justifyContent: "center",
                    padding: "10px 8px",
                    gap: 8,
                  }}
                >
                  <div
                    style={{
                      fontSize: 12,
                      fontWeight: 700,
                      color: isTop1 ? theme.crownColor : "#a1a1aa",
                      display: "flex",
                    }}
                  >
                    #{item.rank}
                  </div>
                  <div
                    style={{
                      width: 74,
                      height: 74,
                      borderRadius: 9999,
                      border: isTop1 ? `2.5px solid ${theme.crownColor}` : "1.5px solid rgba(255,255,255,0.28)",
                      backgroundColor: getOrbitAvatarTint(idx),
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      overflow: "hidden",
                    }}
                  >
                    {src ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={src}
                        alt=""
                        width={74}
                        height={74}
                        style={{ width: 74, height: 74, objectFit: "cover", borderRadius: 9999 }}
                      />
                    ) : (
                      <div style={{ fontSize: 22, fontWeight: 700, color: "#ffffff", display: "flex" }}>
                        {getOrbitInitials(item.name)}
                      </div>
                    )}
                  </div>
                  <div
                    style={{
                      fontSize: 12,
                      fontWeight: 700,
                      color: isLight && !isTop1 ? "#16161a" : "#ffffff",
                      maxWidth: 112,
                      overflow: "hidden",
                      whiteSpace: "nowrap",
                      textOverflow: "ellipsis",
                      display: "flex",
                    }}
                  >
                    {item.name.slice(0, 12)}
                  </div>
                </div>
              )
            })}
          </div>
        ) : (
          <div
            style={{
              position: "relative",
              width: 560,
              height: 560,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              flexShrink: 0,
            }}
          >
            {layout.rings.map((ring) => (
              <div
                key={ring.ringIndex}
                style={{
                  position: "absolute",
                  left: layout.centerX - ring.radius,
                  top: layout.centerY - ring.radius,
                  width: ring.radius * 2,
                  height: ring.radius * 2,
                  borderRadius: 9999,
                  border: `1.5px dashed ${isLight ? "rgba(24,24,27,0.18)" : "rgba(255,255,255,0.16)"}`,
                  display: "flex",
                }}
              />
            ))}

            {layout.nodes.map((node) => {
              const idx = node.item.rank - 1
              const src = dataUris[idx]
              const d = Math.round(node.radius * 2)
              const isTop1 = node.item.rank === 1
              return (
                <div
                  key={node.item.rank}
                  style={{
                    position: "absolute",
                    left: Math.round(node.x - node.radius),
                    top: Math.round(node.y - node.radius),
                    width: d,
                    height: d,
                    borderRadius: 9999,
                    border: isTop1
                      ? `3.5px solid ${theme.crownColor}`
                      : node.ringIndex === 0
                        ? "2px solid rgba(255,255,255,0.7)"
                        : "1.5px solid rgba(255,255,255,0.28)",
                    backgroundColor: getOrbitAvatarTint(idx),
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    overflow: "hidden",
                  }}
                >
                  {src ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={src}
                      alt=""
                      width={d}
                      height={d}
                      style={{ width: d, height: d, objectFit: "cover", borderRadius: 9999 }}
                    />
                  ) : (
                    <div
                      style={{
                        fontSize: Math.max(12, Math.round(node.radius * 0.68)),
                        fontWeight: 700,
                        color: "#ffffff",
                        display: "flex",
                      }}
                    >
                      {getOrbitInitials(node.item.name)}
                    </div>
                  )}
                </div>
              )
            })}

            <div
              style={{
                position: "absolute",
                left: Math.round(layout.centerX - layout.centerRadius),
                top: Math.round(layout.centerY - layout.centerRadius),
                width: Math.round(layout.centerRadius * 2),
                height: Math.round(layout.centerRadius * 2),
                borderRadius: 9999,
                backgroundColor: "#0a0a0f",
                border: `3.5px solid ${theme.accent}`,
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                padding: 8,
              }}
            >
              <div style={{ fontSize: 18, fontWeight: 700, color: "#ffffff", display: "flex" }}>
                {payload.displayName.slice(0, 10)}
              </div>
              <div
                style={{
                  fontSize: 14,
                  fontWeight: 700,
                  color: theme.accent,
                  marginTop: 2,
                  display: "flex",
                }}
              >
                {payload.heroMetric}
              </div>
            </div>
          </div>
        )}

        {/* Right: Editorial Summary + Percentile + CTA */}
        <div
          style={{
            width: 500,
            display: "flex",
            flexDirection: "column",
            justifyContent: "center",
            gap: 18,
          }}
        >
          <div
            style={{
              display: "flex",
              alignSelf: "flex-start",
              padding: "7px 14px",
              borderRadius: 999,
              backgroundColor: isLight ? "rgba(24,24,27,0.07)" : "rgba(255,255,255,0.08)",
              border: isLight ? "1px solid rgba(24,24,27,0.18)" : "1px solid rgba(255,255,255,0.16)",
              color: theme.accent,
              fontSize: 14,
              fontWeight: 700,
              letterSpacing: "0.1em",
            }}
          >
            {platformBadge}
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
            <div style={{ fontSize: 44, fontWeight: 700, lineHeight: 1.1, display: "flex" }}>
              {heading}
            </div>
            <div style={{ fontSize: 20, color: theme.textMuted, display: "flex" }}>
              {payload.archetypeTitle} · {payload.heroMetric} {payload.heroLabel}
            </div>
          </div>

          {payload.percentile && (
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                gap: 4,
                padding: "14px 18px",
                borderRadius: 18,
                backgroundColor: isLight ? "rgba(200, 67, 39, 0.10)" : "rgba(16, 185, 129, 0.14)",
                border: isLight ? "1px solid rgba(200, 67, 39, 0.36)" : "1px solid rgba(52, 211, 153, 0.36)",
              }}
            >
              <div style={{ fontSize: 13, fontWeight: 700, color: isLight ? "#c84327" : "#34d399", display: "flex" }}>
                GLOBAL RANK · {formatPercentileRankTag(payload.percentile.percentile).toUpperCase()}
              </div>
              <div style={{ fontSize: 20, fontWeight: 700, color: theme.textPrimary, display: "flex" }}>
                {payload.percentile.headline}
              </div>
            </div>
          )}

          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {payload.items.slice(0, 3).map((item) => (
              <div
                key={item.rank}
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  padding: "9px 14px",
                  borderRadius: 12,
                  backgroundColor: isLight ? "#faf7f1" : "rgba(255,255,255,0.05)",
                  border: isLight ? "1px solid rgba(24,24,27,0.14)" : "1px solid rgba(255,255,255,0.09)",
                  fontSize: 17,
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <span style={{ color: item.rank === 1 ? theme.crownColor : theme.textMuted, fontWeight: 700 }}>
                    #{item.rank}
                  </span>
                  <span style={{ fontWeight: 700, color: theme.textPrimary }}>
                    {item.name.slice(0, 24)}
                  </span>
                </div>
                <span style={{ color: theme.textMuted, fontSize: 15 }}>{item.metricLabel}</span>
              </div>
            ))}
          </div>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              marginTop: 6,
            }}
          >
            <div style={{ fontSize: 18, fontWeight: 700, color: theme.textPrimary, display: "flex" }}>
              playbackstats.com
            </div>
            <div
              style={{
                display: "flex",
                padding: "8px 16px",
                borderRadius: 999,
                backgroundColor: isLight ? "#16161a" : "#ffffff",
                color: isLight ? "#faf7f1" : "#09090b",
                fontSize: 15,
                fontWeight: 700,
              }}
            >
              Make yours free →
            </div>
          </div>
        </div>
      </div>
    ),
    {
      width: OG_WIDTH,
      height: OG_HEIGHT,
      ...(cjkFontData
        ? {
            fonts: [
              {
                name: "Noto Sans SC",
                data: cjkFontData,
                style: "normal" as const,
                weight: 700 as const,
              },
            ],
          }
        : {}),
      headers: {
        "Cache-Control": "public, max-age=3600, stale-while-revalidate=86400",
      },
    },
  )
}

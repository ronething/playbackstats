import { encode as encodeQr } from "uqr"

import {
  ORBIT_THEMES,
  computeOrbitLayout,
  formatPercentileRankTag,
  getOrbitAvatarTint,
  getOrbitBrandUrl,
  getOrbitInitials,
  getOrbitQrTargetUrl,
  getProxiedAvatarUrl,
  getViralPlatformMeta,
} from "./orbit-layout.ts"
import type {
  GlobalPercentileBadge,
  OrbitItem,
  OrbitLayoutMode,
  OrbitRingSize,
  OrbitThemeId,
  ViralPlatform,
} from "./viral-schema.ts"

export const ORBIT_CANVAS_SIZE = 1200
export const TOP12_CANVAS_WIDTH = 1080
export const TOP12_CANVAS_HEIGHT = 1350

export interface RenderOrbitCanvasInput {
  platform: ViralPlatform
  layout: OrbitLayoutMode
  displayName: string
  centerEmoji?: string
  centerAvatarImage?: HTMLImageElement | null
  periodLabel: string
  ringSize: OrbitRingSize
  theme: OrbitThemeId
  heroMetric: string
  heroLabel: string
  archetypeTitle: string
  percentile?: GlobalPercentileBadge | null
  items: readonly OrbitItem[]
  sharePathLabel?: string
  hideWatermark?: boolean
  previewWatermark?: boolean | string
}

export interface GeneratedOrbitCanvas {
  blob: Blob
  previewUrl: string
  width: number
  height: number
}

const FONT_SANS =
  '"Geist", -apple-system, BlinkMacSystemFont, "PingFang SC", "Hiragino Sans GB", "Segoe UI", sans-serif'
const FONT_MONO = '"Geist Mono", ui-monospace, "SFMono-Regular", Consolas, monospace'

const bitmapCache = new Map<string, Promise<HTMLImageElement | null>>()

function loadProxiedBitmap(
  avatarUrl: string | undefined,
  timeoutMs = 4500,
): Promise<HTMLImageElement | null> {
  if (typeof window === "undefined" || !avatarUrl) return Promise.resolve(null)
  const proxied = getProxiedAvatarUrl(avatarUrl)
  if (!proxied) return Promise.resolve(null)

  const cached = bitmapCache.get(proxied)
  if (cached) return cached

  const promise = new Promise<HTMLImageElement | null>((resolve) => {
    const img = new window.Image()
    img.crossOrigin = "anonymous"
    img.decoding = "async"
    const timer = window.setTimeout(() => resolve(null), timeoutMs)
    img.onload = () => {
      window.clearTimeout(timer)
      resolve(img.naturalWidth > 0 ? img : null)
    }
    img.onerror = () => {
      window.clearTimeout(timer)
      resolve(null)
    }
    img.src = proxied
  })

  bitmapCache.set(proxied, promise)
  return promise
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  const radius = Math.min(r, w / 2, h / 2)
  ctx.beginPath()
  ctx.moveTo(x + radius, y)
  ctx.arcTo(x + w, y, x + w, y + h, radius)
  ctx.arcTo(x + w, y + h, x, y + h, radius)
  ctx.arcTo(x, y + h, x, y, radius)
  ctx.arcTo(x, y, x + w, y, radius)
  ctx.closePath()
}

function truncateText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string {
  if (ctx.measureText(text).width <= maxWidth) return text
  let trimmed = text
  while (trimmed.length > 1 && ctx.measureText(`${trimmed}…`).width > maxWidth) {
    trimmed = trimmed.slice(0, -1)
  }
  return `${trimmed}…`
}

function drawQrCodeBadge(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  boxSize: number,
  url: string,
): void {
  const qr = encodeQr(url, { ecc: "L", border: 0 })
  const moduleCount = qr.size
  const minQuiet = 7
  const cell = Math.max(1, Math.floor((boxSize - minQuiet * 2) / moduleCount))
  const matrixPx = cell * moduleCount
  const originX = Math.round(x + (boxSize - matrixPx) / 2)
  const originY = Math.round(y + (boxSize - matrixPx) / 2)

  ctx.save()
  drawRoundedRect(ctx, x, y, boxSize, boxSize, 12)
  ctx.fillStyle = "#f4f4f5"
  ctx.fill()

  ctx.fillStyle = "#09090b"
  for (let row = 0; row < moduleCount; row += 1) {
    const rowData = qr.data[row]
    for (let col = 0; col < moduleCount; col += 1) {
      if (rowData[col]) {
        ctx.fillRect(originX + col * cell, originY + row * cell, cell, cell)
      }
    }
  }
  ctx.restore()
}

function drawCircularAvatar(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement | null,
  x: number,
  y: number,
  radius: number,
  fallbackName: string,
  tintIndex: number,
  strokeStyle: string,
  lineWidth: number,
) {
  ctx.save()
  ctx.beginPath()
  ctx.arc(x, y, radius, 0, Math.PI * 2)
  ctx.closePath()
  ctx.clip()

  if (img) {
    const side = Math.min(img.naturalWidth, img.naturalHeight)
    const sx = (img.naturalWidth - side) / 2
    const sy = (img.naturalHeight - side) / 2
    ctx.drawImage(img, sx, sy, side, side, x - radius, y - radius, radius * 2, radius * 2)
  } else {
    ctx.fillStyle = getOrbitAvatarTint(tintIndex)
    ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2)
    ctx.fillStyle = "#ffffff"
    ctx.textAlign = "center"
    ctx.textBaseline = "middle"
    ctx.font = `800 ${Math.round(radius * 0.72)}px ${FONT_SANS}`
    ctx.fillText(getOrbitInitials(fallbackName), x, y + 1)
  }
  ctx.restore()

  ctx.beginPath()
  ctx.arc(x, y, radius, 0, Math.PI * 2)
  ctx.strokeStyle = strokeStyle
  ctx.lineWidth = lineWidth
  ctx.stroke()
}

async function renderTop12Poster(input: RenderOrbitCanvasInput): Promise<GeneratedOrbitCanvas> {
  const width = TOP12_CANVAS_WIDTH
  const height = TOP12_CANVAS_HEIGHT
  const canvas = document.createElement("canvas")
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext("2d")
  if (!ctx) throw new Error("Canvas 2D context unavailable")

  const theme = ORBIT_THEMES[input.theme]
  const platformMeta = getViralPlatformMeta(input.platform)
  const visibleItems = input.items.slice(0, 12)
  const bitmaps = await Promise.all(visibleItems.map((item) => loadProxiedBitmap(item.avatarUrl)))

  // 1. Deep Dark Studio Backdrop with Top-Right Spotlight Glow
  const bg = ctx.createLinearGradient(0, 0, 0, height)
  bg.addColorStop(0, theme.bgStart)
  bg.addColorStop(0.36, theme.bgMid)
  bg.addColorStop(1, theme.bgEnd)
  ctx.fillStyle = bg
  ctx.fillRect(0, 0, width, height)

  const spot = ctx.createRadialGradient(width * 0.76, 238, 30, width * 0.76, 238, 420)
  spot.addColorStop(0, theme.accentGlow)
  spot.addColorStop(0.55, theme.accentSoft)
  spot.addColorStop(1, "rgba(0,0,0,0)")
  ctx.fillStyle = spot
  ctx.fillRect(0, 0, width, 540)

  // Subtle decorative orbital arcs behind #1 spotlight
  ctx.save()
  ctx.setLineDash([5, 8])
  ctx.strokeStyle = "rgba(255,255,255,0.10)"
  ctx.lineWidth = 1.5
  for (const r of [162, 212]) {
    ctx.beginPath()
    ctx.arc(width - 230, 238, r, 0, Math.PI * 2)
    ctx.stroke()
  }
  ctx.restore()

  // 2. Top-Left Editorial Header
  const pillText = `${platformMeta.label.toUpperCase()} · ${input.periodLabel.toUpperCase()}`
  ctx.font = `700 17px ${FONT_MONO}`
  const pillW = ctx.measureText(pillText).width + 34
  drawRoundedRect(ctx, 56, 52, pillW, 38, 19)
  ctx.fillStyle = "rgba(255,255,255,0.08)"
  ctx.fill()
  ctx.strokeStyle = "rgba(255,255,255,0.16)"
  ctx.lineWidth = 1.3
  ctx.stroke()
  ctx.fillStyle = theme.accent
  ctx.textAlign = "left"
  ctx.textBaseline = "middle"
  ctx.fillText(pillText, 73, 71)

  // Display name eyebrow if custom
  const ownerPrefix =
    input.displayName.trim() && input.displayName.trim().toUpperCase() !== "YOU"
      ? `${input.displayName.trim()}’s`
      : "My"

  ctx.fillStyle = "#ffffff"
  ctx.font = `800 58px ${FONT_SANS}`
  ctx.textBaseline = "top"
  ctx.fillText(truncateText(ctx, `${ownerPrefix} ${input.periodLabel}`, 520), 56, 114)
  ctx.fillStyle = theme.accent
  ctx.fillText(`Top ${visibleItems.length} ${platformMeta.label}`, 56, 180)

  ctx.font = `600 22px ${FONT_SANS}`
  ctx.fillStyle = theme.textMuted
  ctx.fillText(
    truncateText(ctx, `${input.archetypeTitle} · ${input.heroMetric} ${input.heroLabel}`, 520),
    56,
    256,
  )

  // Global Percentile Badge in Hero
  if (input.percentile) {
    const pctText = `${formatPercentileRankTag(input.percentile.percentile).toUpperCase()} · ${input.percentile.headline}`
    ctx.font = `600 17px ${FONT_SANS}`
    const safePct = truncateText(ctx, pctText, 490)
    const boxW = ctx.measureText(safePct).width + 32
    drawRoundedRect(ctx, 56, 304, boxW, 42, 21)
    ctx.fillStyle = "rgba(16, 185, 129, 0.16)"
    ctx.fill()
    ctx.strokeStyle = "rgba(52, 211, 153, 0.44)"
    ctx.lineWidth = 1.4
    ctx.stroke()
    ctx.fillStyle = "#ecfdf5"
    ctx.textBaseline = "middle"
    ctx.fillText(safePct, 72, 325)
  }

  // 3. Top-Right #1 Hero Spotlight
  const top1 = visibleItems[0]
  if (top1) {
    const sx = width - 230
    const sy = 216
    const sr = 114

    // Golden halo
    const topGlow = ctx.createRadialGradient(sx, sy, sr * 0.65, sx, sy, sr * 1.48)
    topGlow.addColorStop(0, "rgba(252, 211, 77, 0.38)")
    topGlow.addColorStop(1, "rgba(252, 211, 77, 0)")
    ctx.fillStyle = topGlow
    ctx.beginPath()
    ctx.arc(sx, sy, sr * 1.48, 0, Math.PI * 2)
    ctx.fill()

    drawCircularAvatar(ctx, bitmaps[0] ?? null, sx, sy, sr, top1.name, 0, theme.crownColor, 5)

    // Crown #1 pill at top of spotlight
    drawRoundedRect(ctx, sx - 58, sy - sr - 22, 116, 32, 16)
    ctx.fillStyle = theme.crownColor
    ctx.fill()
    ctx.fillStyle = "#09090b"
    ctx.font = `800 15px ${FONT_MONO}`
    ctx.textAlign = "center"
    ctx.textBaseline = "middle"
    ctx.fillText("#1 FAVORITE", sx, sy - sr - 6)

    // Name & metric capsule underneath #1
    const capW = 310
    const capH = 62
    drawRoundedRect(ctx, sx - capW / 2, sy + sr - 14, capW, capH, 18)
    ctx.fillStyle = "rgba(9, 9, 12, 0.92)"
    ctx.fill()
    ctx.strokeStyle = "rgba(252, 211, 77, 0.45)"
    ctx.lineWidth = 1.6
    ctx.stroke()

    ctx.fillStyle = "#ffffff"
    ctx.font = `800 22px ${FONT_SANS}`
    ctx.fillText(truncateText(ctx, top1.name, capW - 28), sx, sy + sr + 8)
    ctx.fillStyle = theme.crownColor
    ctx.font = `600 14px ${FONT_MONO}`
    ctx.fillText(top1.metricLabel, sx, sy + sr + 32)
  }

  // Divider line
  ctx.strokeStyle = "rgba(255,255,255,0.09)"
  ctx.lineWidth = 1.5
  ctx.beginPath()
  ctx.moveTo(56, 424)
  ctx.lineTo(width - 56, 424)
  ctx.stroke()

  // 4. 4 x 3 Dark Glass Editorial Grid (#1 .. #12)
  const cols = 4
  const padX = 56
  const gap = 16
  const cardW = (width - padX * 2 - gap * (cols - 1)) / cols
  const cardH = 240
  const startY = 444

  for (let i = 0; i < visibleItems.length; i += 1) {
    const item = visibleItems[i]
    const col = i % cols
    const row = Math.floor(i / cols)
    const x = padX + col * (cardW + gap)
    const y = startY + row * (cardH + gap)
    const isTop1 = item.rank === 1

    // Tile background with subtle tint sheen
    drawRoundedRect(ctx, x, y, cardW, cardH, 22)
    ctx.fillStyle = isTop1 ? "rgba(252, 211, 77, 0.10)" : "rgba(255, 255, 255, 0.045)"
    ctx.fill()
    ctx.strokeStyle = isTop1 ? "rgba(252, 211, 77, 0.55)" : "rgba(255, 255, 255, 0.11)"
    ctx.lineWidth = isTop1 ? 2 : 1.2
    ctx.stroke()

    // Rank tag top-left
    ctx.textAlign = "left"
    ctx.textBaseline = "middle"
    ctx.font = `800 15px ${FONT_MONO}`
    ctx.fillStyle = isTop1 ? theme.crownColor : "rgba(255,255,255,0.52)"
    ctx.fillText(`#${item.rank}`, x + 16, y + 24)

    // Circular avatar
    const ax = x + cardW / 2
    const ay = y + 104
    const ar = 58
    drawCircularAvatar(
      ctx,
      bitmaps[i] ?? null,
      ax,
      ay,
      ar,
      item.name,
      i,
      isTop1 ? theme.crownColor : "rgba(255,255,255,0.34)",
      isTop1 ? 3 : 1.8,
    )

    // Creator/artist name
    ctx.textAlign = "center"
    ctx.textBaseline = "middle"
    ctx.fillStyle = "#ffffff"
    ctx.font = `700 19px ${FONT_SANS}`
    ctx.fillText(truncateText(ctx, item.name, cardW - 24), ax, y + 190)

    // Metric label
    ctx.fillStyle = isTop1 ? theme.crownColor : theme.textMuted
    ctx.font = `600 14px ${FONT_MONO}`
    ctx.fillText(truncateText(ctx, item.metricLabel, cardW - 24), ax, y + 219)
  }

  // 5. Bottom PlaybackStats Signature Bar
  const footH = input.hideWatermark ? 68 : 114
  const footY = input.hideWatermark ? height - 104 : height - 134
  const brandUrl = input.sharePathLabel || getOrbitBrandUrl(input.platform)
  drawRoundedRect(ctx, 56, footY, width - 112, footH, 22)
  ctx.fillStyle = input.hideWatermark ? "rgba(255,255,255,0.04)" : "rgba(9, 9, 14, 0.92)"
  ctx.fill()
  ctx.strokeStyle = input.hideWatermark ? "rgba(255,255,255,0.10)" : theme.accent
  ctx.lineWidth = input.hideWatermark ? 1.2 : 1.8
  ctx.stroke()

  if (input.hideWatermark) {
    ctx.textAlign = "left"
    ctx.textBaseline = "middle"
    ctx.fillStyle = "#ffffff"
    ctx.font = `700 18px ${FONT_SANS}`
    ctx.fillText(
      truncateText(ctx, `${ownerPrefix} ${input.periodLabel} ${platformMeta.label} Archive`, 520),
      80,
      footY + footH / 2,
    )
    ctx.textAlign = "right"
    ctx.fillStyle = theme.accent
    ctx.font = `700 17px ${FONT_MONO}`
    ctx.fillText(truncateText(ctx, `${input.heroMetric} ${input.heroLabel}`, 340), width - 80, footY + footH / 2)
  } else {
    // PlaybackStats 3-bar emblem
    const barX = 82
    const barBaseY = footY + 72
    ctx.fillStyle = "rgba(255,255,255,0.52)"
    ctx.fillRect(barX, barBaseY - 15, 5.5, 15)
    ctx.fillStyle = theme.accent
    ctx.fillRect(barX + 10, barBaseY - 31, 5.5, 31)
    ctx.fillStyle = "rgba(255,255,255,0.88)"
    ctx.fillRect(barX + 20, barBaseY - 22, 5.5, 22)

    const qrSize = 100
    const qrX = width - 56 - 7 - qrSize
    const qrY = footY + 7
    const textMaxW = qrX - (barX + 44) - 24

    ctx.textAlign = "left"
    ctx.textBaseline = "middle"
    ctx.fillStyle = theme.accent
    ctx.font = `700 13px ${FONT_MONO}`
    ctx.fillText("SCAN QR OR VISIT · MAKE YOURS FREE", barX + 44, footY + 32)

    ctx.fillStyle = "#ffffff"
    ctx.font = `800 24px ${FONT_MONO}`
    ctx.fillText(truncateText(ctx, brandUrl, textMaxW), barX + 44, footY + 62)

    ctx.fillStyle = "#a1a1aa"
    ctx.font = `600 14.5px ${FONT_SANS}`
    ctx.fillText(truncateText(ctx, "100% browser-local · zero history uploaded", textMaxW), barX + 44, footY + 90)

    drawQrCodeBadge(ctx, qrX, qrY, qrSize, getOrbitQrTargetUrl(input.platform, input.sharePathLabel))
  }

  if (input.previewWatermark) {
    const wmText =
      typeof input.previewWatermark === "string"
        ? input.previewWatermark
        : "RECAP PLUS · PREVIEW"
    ctx.save()
    ctx.translate(width / 2, height / 2)
    ctx.rotate(-0.34)
    ctx.font = `800 42px ${FONT_MONO}`
    ctx.textAlign = "center"
    ctx.textBaseline = "middle"
    ctx.fillStyle = "rgba(255, 255, 255, 0.22)"
    ctx.fillText(wmText, 0, 0)
    ctx.restore()
  }

  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((result) => {
      if (result) resolve(result)
      else reject(new Error("Failed to render Top 12 poster PNG"))
    }, "image/png")
  })

  return {
    blob,
    previewUrl: URL.createObjectURL(blob),
    width,
    height,
  }
}

export async function renderOrbitCardCanvas(
  input: RenderOrbitCanvasInput,
): Promise<GeneratedOrbitCanvas> {
  if (input.layout === "top12") {
    return renderTop12Poster(input)
  }

  const size = ORBIT_CANVAS_SIZE
  const canvas = document.createElement("canvas")
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext("2d")
  if (!ctx) throw new Error("Canvas 2D context unavailable")

  const theme = ORBIT_THEMES[input.theme]
  const platformMeta = getViralPlatformMeta(input.platform)
  const visibleItems = input.items.slice(0, input.ringSize)
  const bitmaps = await Promise.all(visibleItems.map((item) => loadProxiedBitmap(item.avatarUrl)))

  // 1. Background gradient
  const bg = ctx.createRadialGradient(size * 0.5, size * 0.46, 40, size * 0.5, size * 0.5, size * 0.72)
  bg.addColorStop(0, theme.bgStart)
  bg.addColorStop(0.58, theme.bgMid)
  bg.addColorStop(1, theme.bgEnd)
  ctx.fillStyle = bg
  ctx.fillRect(0, 0, size, size)

  const glow = ctx.createRadialGradient(size * 0.5, size * 0.52, 20, size * 0.5, size * 0.52, 460)
  glow.addColorStop(0, theme.accentGlow)
  glow.addColorStop(0.55, theme.accentSoft)
  glow.addColorStop(1, "rgba(0,0,0,0)")
  ctx.fillStyle = glow
  ctx.fillRect(0, 0, size, size)

  // 2. Top Header
  const platformTag = `${platformMeta.label.toUpperCase()} ${platformMeta.circleNoun.toUpperCase()}`
  ctx.font = `700 18px ${FONT_MONO}`
  const tagText = `${platformTag} · ${input.periodLabel.toUpperCase()}`
  const tagWidth = ctx.measureText(tagText).width + 36
  drawRoundedRect(ctx, 56, 44, tagWidth, 40, 20)
  ctx.fillStyle = "rgba(255,255,255,0.08)"
  ctx.fill()
  ctx.strokeStyle = "rgba(255,255,255,0.16)"
  ctx.lineWidth = 1.5
  ctx.stroke()
  ctx.fillStyle = theme.accent
  ctx.textAlign = "left"
  ctx.textBaseline = "middle"
  ctx.fillText(tagText, 74, 64)

  ctx.textAlign = "right"
  ctx.font = `700 20px ${FONT_SANS}`
  ctx.fillStyle = theme.textPrimary
  ctx.fillText(input.archetypeTitle, size - 56, 56)
  ctx.font = `500 15px ${FONT_MONO}`
  ctx.fillStyle = theme.textMuted
  ctx.fillText(`TOP ${visibleItems.length} ORBIT`, size - 56, 80)

  // 3. Concentric Orbit Geometry
  const centerX = size * 0.5
  const centerY = size * 0.515
  const maxRadius = 425
  const layout = computeOrbitLayout({
    items: visibleItems,
    ringSize: input.ringSize,
    centerX,
    centerY,
    maxRadius,
  })

  ctx.save()
  ctx.setLineDash([6, 9])
  ctx.strokeStyle = theme.ringStroke
  ctx.lineWidth = 1.6
  for (const ring of layout.rings) {
    ctx.beginPath()
    ctx.arc(centerX, centerY, ring.radius, 0, Math.PI * 2)
    ctx.stroke()
  }
  ctx.restore()

  ctx.beginPath()
  ctx.arc(centerX, centerY, maxRadius + 30, 0, Math.PI * 2)
  ctx.strokeStyle = "rgba(255,255,255,0.05)"
  ctx.lineWidth = 1
  ctx.stroke()

  // 4. Orbit Nodes (outer-to-inner)
  const nodesBackToFront = [...layout.nodes].reverse()
  for (const node of nodesBackToFront) {
    const itemIdx = node.item.rank - 1
    const img = bitmaps[itemIdx] ?? null
    const isTop1 = node.item.rank === 1

    if (isTop1) {
      const topGlow = ctx.createRadialGradient(
        node.x,
        node.y,
        node.radius * 0.6,
        node.x,
        node.y,
        node.radius * 1.65,
      )
      topGlow.addColorStop(0, "rgba(252, 211, 77, 0.45)")
      topGlow.addColorStop(1, "rgba(252, 211, 77, 0)")
      ctx.fillStyle = topGlow
      ctx.beginPath()
      ctx.arc(node.x, node.y, node.radius * 1.65, 0, Math.PI * 2)
      ctx.fill()
    }

    drawCircularAvatar(
      ctx,
      img,
      node.x,
      node.y,
      node.radius,
      node.item.name,
      itemIdx,
      isTop1
        ? theme.crownColor
        : node.ringIndex === 0
          ? "rgba(255,255,255,0.68)"
          : "rgba(255,255,255,0.28)",
      isTop1 ? 4.5 : node.ringIndex === 0 ? 2.5 : 1.6,
    )

    if (isTop1) {
      const pillW = 54
      const pillH = 24
      drawRoundedRect(ctx, node.x - pillW / 2, node.y - node.radius - 18, pillW, pillH, 12)
      ctx.fillStyle = theme.crownColor
      ctx.fill()
      ctx.fillStyle = "#09090b"
      ctx.font = `800 13px ${FONT_MONO}`
      ctx.textAlign = "center"
      ctx.textBaseline = "middle"
      ctx.fillText("#1", node.x, node.y - node.radius - 6)
    }

    if (node.ringIndex === 0) {
      ctx.font = `700 ${input.ringSize === 8 ? 17 : 13.5}px ${FONT_SANS}`
      const maxLabelW = input.ringSize === 8 ? 168 : 114
      const label = truncateText(ctx, node.item.name, maxLabelW)
      const pillW = Math.min(maxLabelW + 18, ctx.measureText(label).width + 18)
      const pillH = input.ringSize === 8 ? 28 : 23
      const pillY = node.y + node.radius + 7

      drawRoundedRect(ctx, node.x - pillW / 2, pillY, pillW, pillH, pillH / 2)
      ctx.fillStyle = "rgba(9, 9, 11, 0.84)"
      ctx.fill()
      ctx.strokeStyle = isTop1 ? "rgba(252, 211, 77, 0.55)" : "rgba(255,255,255,0.16)"
      ctx.lineWidth = 1.2
      ctx.stroke()

      ctx.fillStyle = "#ffffff"
      ctx.textAlign = "center"
      ctx.textBaseline = "middle"
      ctx.fillText(label, node.x, pillY + pillH / 2 + 0.5)
    }
  }

  // 5. Center User Circle (supports optional local photo OR emoji OR clean monogram/stats)
  const cr = layout.centerRadius
  ctx.save()
  ctx.beginPath()
  ctx.arc(centerX, centerY, cr + 8, 0, Math.PI * 2)
  ctx.fillStyle = theme.accentSoft
  ctx.fill()

  ctx.beginPath()
  ctx.arc(centerX, centerY, cr, 0, Math.PI * 2)
  ctx.closePath()
  ctx.clip()

  if (input.centerAvatarImage) {
    const img = input.centerAvatarImage
    const side = Math.min(img.naturalWidth, img.naturalHeight)
    const sx = (img.naturalWidth - side) / 2
    const sy = (img.naturalHeight - side) / 2
    ctx.drawImage(img, sx, sy, side, side, centerX - cr, centerY - cr, cr * 2, cr * 2)
    // Bottom subtle scrim for legible stat label
    const scrim = ctx.createLinearGradient(0, centerY - cr * 0.1, 0, centerY + cr)
    scrim.addColorStop(0, "rgba(9, 9, 12, 0.05)")
    scrim.addColorStop(1, "rgba(9, 9, 12, 0.86)")
    ctx.fillStyle = scrim
    ctx.fillRect(centerX - cr, centerY - cr, cr * 2, cr * 2)

    ctx.textAlign = "center"
    ctx.textBaseline = "middle"
    ctx.font = `800 ${Math.round(cr * 0.24)}px ${FONT_SANS}`
    ctx.fillStyle = "#ffffff"
    ctx.fillText(truncateText(ctx, input.displayName.trim() || "YOU", cr * 1.4), centerX, centerY + cr * 0.42)
    ctx.font = `700 ${Math.round(cr * 0.19)}px ${FONT_MONO}`
    ctx.fillStyle = theme.accent
    ctx.fillText(truncateText(ctx, input.heroMetric, cr * 1.4), centerX, centerY + cr * 0.68)
  } else {
    ctx.fillStyle = "#0b0b10"
    ctx.fillRect(centerX - cr, centerY - cr, cr * 2, cr * 2)
    ctx.textAlign = "center"
    ctx.textBaseline = "middle"

    if (input.centerEmoji) {
      ctx.font = `${Math.round(cr * 0.46)}px ${FONT_SANS}`
      ctx.fillText(input.centerEmoji, centerX, centerY - cr * 0.34)
      ctx.font = `800 ${Math.round(cr * 0.24)}px ${FONT_SANS}`
      ctx.fillStyle = "#ffffff"
      ctx.fillText(truncateText(ctx, input.displayName.trim() || "YOU", cr * 1.5), centerX, centerY + cr * 0.16)
      ctx.font = `700 ${Math.round(cr * 0.20)}px ${FONT_MONO}`
      ctx.fillStyle = theme.accent
      ctx.fillText(truncateText(ctx, input.heroMetric, cr * 1.5), centerX, centerY + cr * 0.46)
    } else {
      ctx.font = `800 ${Math.round(cr * 0.34)}px ${FONT_SANS}`
      ctx.fillStyle = "#ffffff"
      const safeName = truncateText(ctx, input.displayName.trim() || "YOU", cr * 1.65)
      ctx.fillText(safeName, centerX, centerY - cr * 0.16)
      ctx.font = `700 ${Math.round(cr * 0.24)}px ${FONT_MONO}`
      ctx.fillStyle = theme.accent
      ctx.fillText(truncateText(ctx, input.heroMetric, cr * 1.65), centerX, centerY + cr * 0.22)
      ctx.font = `500 ${Math.round(cr * 0.145)}px ${FONT_SANS}`
      ctx.fillStyle = theme.textMuted
      ctx.fillText(truncateText(ctx, input.heroLabel, cr * 1.65), centerX, centerY + cr * 0.48)
    }
  }
  ctx.restore()

  ctx.beginPath()
  ctx.arc(centerX, centerY, cr, 0, Math.PI * 2)
  ctx.strokeStyle = theme.accent
  ctx.lineWidth = 4.5
  ctx.stroke()

  // 6. Bottom Footer Strip
  const footerCenterY = size - 82
  const brandUrl = input.sharePathLabel || getOrbitBrandUrl(input.platform)
  let brandZoneW = 0

  if (!input.hideWatermark) {
    const qrSize = 114
    const qrX = size - 56 - qrSize
    const qrY = footerCenterY - qrSize / 2

    const eyebrowText = "SCAN OR VISIT · MAKE YOURS FREE"
    ctx.font = `800 20px ${FONT_MONO}`
    const safeUrl = truncateText(ctx, brandUrl, 360)
    const urlW = ctx.measureText(safeUrl).width
    ctx.font = `700 12px ${FONT_MONO}`
    const eyebrowW = ctx.measureText(eyebrowText).width
    const contentW = Math.max(urlW, eyebrowW)

    const pillH = 74
    const pillW = Math.round(22 + 22 + 12 + contentW + 24)
    const pillX = qrX - 14 - pillW
    const pillY = footerCenterY - pillH / 2
    brandZoneW = pillW + 14 + qrSize

    drawRoundedRect(ctx, pillX, pillY, pillW, pillH, 20)
    ctx.fillStyle = "rgba(9, 9, 14, 0.92)"
    ctx.fill()
    ctx.strokeStyle = theme.accent
    ctx.lineWidth = 1.8
    ctx.stroke()

    // 3-bar PlaybackStats emblem inside pill
    const barX = pillX + 22
    const barBaseY = pillY + 50
    ctx.fillStyle = "rgba(255,255,255,0.52)"
    ctx.fillRect(barX, barBaseY - 13, 4.5, 13)
    ctx.fillStyle = theme.accent
    ctx.fillRect(barX + 8.5, barBaseY - 25, 4.5, 25)
    ctx.fillStyle = "rgba(255,255,255,0.88)"
    ctx.fillRect(barX + 17, barBaseY - 18, 4.5, 18)

    const textX = barX + 34
    ctx.textAlign = "left"
    ctx.textBaseline = "middle"
    ctx.font = `700 12px ${FONT_MONO}`
    ctx.fillStyle = theme.accent
    ctx.fillText(eyebrowText, textX, pillY + 25)

    ctx.font = `800 20px ${FONT_MONO}`
    ctx.fillStyle = "#ffffff"
    ctx.fillText(safeUrl, textX, pillY + 50)

    drawQrCodeBadge(ctx, qrX, qrY, qrSize, getOrbitQrTargetUrl(input.platform, input.sharePathLabel))
  }

  if (input.percentile) {
    const pctText = `${formatPercentileRankTag(input.percentile.percentile).toUpperCase()} · ${input.percentile.headline}`
    ctx.font = `600 17px ${FONT_SANS}`
    const maxPctW = input.hideWatermark ? size - 160 : Math.max(240, size - 136 - brandZoneW - 22)
    const safePct = truncateText(ctx, pctText, maxPctW)
    const boxW = ctx.measureText(safePct).width + 32
    drawRoundedRect(ctx, 56, footerCenterY - 24, boxW, 48, 24)
    ctx.fillStyle = theme.accentSoft
    ctx.fill()
    ctx.strokeStyle = theme.accent
    ctx.lineWidth = 1.4
    ctx.stroke()
    ctx.fillStyle = "#ffffff"
    ctx.textAlign = "left"
    ctx.textBaseline = "middle"
    ctx.fillText(safePct, 72, footerCenterY)
  }

  if (input.previewWatermark) {
    const wmText =
      typeof input.previewWatermark === "string"
        ? input.previewWatermark
        : "RECAP PLUS · PREVIEW"
    ctx.save()
    ctx.translate(size / 2, size / 2)
    ctx.rotate(-0.34)
    ctx.font = `800 42px ${FONT_MONO}`
    ctx.textAlign = "center"
    ctx.textBaseline = "middle"
    ctx.fillStyle = "rgba(255, 255, 255, 0.22)"
    ctx.fillText(wmText, 0, 0)
    ctx.restore()
  }

  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((result) => {
      if (result) resolve(result)
      else reject(new Error("Failed to render orbit PNG"))
    }, "image/png")
  })

  return {
    blob,
    previewUrl: URL.createObjectURL(blob),
    width: size,
    height: size,
  }
}

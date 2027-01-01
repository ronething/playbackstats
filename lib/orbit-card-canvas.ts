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
export const STORY916_CANVAS_WIDTH = 1080
export const STORY916_CANVAS_HEIGHT = 1920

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
const FONT_SERIF = 'Georgia, "Iowan Old Style", "Times New Roman", serif'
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
  bgColor = "#f4f4f5",
  fgColor = "#09090b",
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
  ctx.fillStyle = bgColor
  ctx.fill()

  ctx.fillStyle = fgColor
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
  shadowColor?: string,
) {
  ctx.save()
  if (shadowColor) {
    ctx.shadowColor = shadowColor
    ctx.shadowBlur = 18
    ctx.shadowOffsetY = 6
    ctx.beginPath()
    ctx.arc(x, y, radius, 0, Math.PI * 2)
    ctx.fillStyle = "#111114"
    ctx.fill()
    ctx.shadowColor = "transparent"
  }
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

function drawSubtleNoise(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  alpha = 0.032,
  dark = true,
): void {
  ctx.save()
  ctx.fillStyle = dark ? `rgba(20, 18, 15, ${alpha})` : `rgba(255, 255, 255, ${alpha})`
  let seed = 1337
  const rand = () => {
    seed = (seed * 16807) % 2147483647
    return (seed - 1) / 2147483646
  }
  for (let i = 0; i < 3800; i += 1) {
    const x = rand() * w
    const y = rand() * h
    const s = rand() > 0.7 ? 2 : 1.2
    ctx.fillRect(x, y, s, s)
  }
  ctx.restore()
}

function drawPaperCornerMarks(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  inset = 28,
  len = 20,
): void {
  ctx.save()
  ctx.strokeStyle = "rgba(20, 20, 24, 0.16)"
  ctx.lineWidth = 1.4
  ctx.strokeRect(inset, inset, w - inset * 2, h - inset * 2)
  ctx.strokeStyle = "rgba(20, 20, 24, 0.45)"
  ctx.lineWidth = 2
  const corners: ReadonlyArray<readonly [number, number, number, number]> = [
    [inset, inset, 1, 1],
    [w - inset, inset, -1, 1],
    [inset, h - inset, 1, -1],
    [w - inset, h - inset, -1, -1],
  ]
  for (const [cx, cy, dx, dy] of corners) {
    ctx.beginPath()
    ctx.moveTo(cx, cy + dy * len)
    ctx.lineTo(cx, cy)
    ctx.lineTo(cx + dx * len, cy)
    ctx.stroke()
  }
  ctx.restore()
}

function drawVinylRecordBackdrop(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  discR: number,
): void {
  ctx.save()
  const outerGlow = ctx.createRadialGradient(cx, cy, discR * 0.85, cx, cy, discR * 1.14)
  outerGlow.addColorStop(0, "rgba(230, 192, 110, 0.20)")
  outerGlow.addColorStop(0.5, "rgba(230, 192, 110, 0.06)")
  outerGlow.addColorStop(1, "rgba(0,0,0,0)")
  ctx.fillStyle = outerGlow
  ctx.beginPath()
  ctx.arc(cx, cy, discR * 1.14, 0, Math.PI * 2)
  ctx.fill()

  const discGrad = ctx.createRadialGradient(
    cx - discR * 0.2,
    cy - discR * 0.25,
    discR * 0.05,
    cx,
    cy,
    discR,
  )
  discGrad.addColorStop(0, "#1c1c21")
  discGrad.addColorStop(0.5, "#101014")
  discGrad.addColorStop(0.92, "#09090c")
  discGrad.addColorStop(1, "#18181d")
  ctx.fillStyle = discGrad
  ctx.beginPath()
  ctx.arc(cx, cy, discR, 0, Math.PI * 2)
  ctx.fill()

  ctx.save()
  ctx.beginPath()
  ctx.arc(cx, cy, discR - 2, 0, Math.PI * 2)
  ctx.clip()

  for (const baseAngle of [-Math.PI * 0.22, Math.PI * 0.78]) {
    const wedge = ctx.createRadialGradient(cx, cy, discR * 0.18, cx, cy, discR)
    wedge.addColorStop(0, "rgba(255, 244, 214, 0.02)")
    wedge.addColorStop(0.45, "rgba(255, 244, 214, 0.13)")
    wedge.addColorStop(0.75, "rgba(255, 244, 214, 0.07)")
    wedge.addColorStop(1, "rgba(255, 244, 214, 0.01)")
    ctx.fillStyle = wedge
    ctx.beginPath()
    ctx.moveTo(cx, cy)
    ctx.arc(cx, cy, discR, baseAngle - 0.34, baseAngle + 0.34)
    ctx.closePath()
    ctx.fill()
  }

  for (let r = discR * 0.24; r < discR - 10; r += 7.5) {
    ctx.beginPath()
    ctx.arc(cx, cy, r, 0, Math.PI * 2)
    const bright = Math.round(r) % 3 === 0
    ctx.strokeStyle = bright ? "rgba(255, 248, 230, 0.065)" : "rgba(255, 255, 255, 0.025)"
    ctx.lineWidth = bright ? 1.1 : 0.8
    ctx.stroke()
  }
  ctx.restore()

  ctx.beginPath()
  ctx.arc(cx, cy, discR, 0, Math.PI * 2)
  ctx.strokeStyle = "rgba(232, 197, 123, 0.42)"
  ctx.lineWidth = 2.5
  ctx.stroke()
  ctx.restore()
}

function drawAcidBackdrop(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  const bg = ctx.createLinearGradient(0, 0, w, h)
  bg.addColorStop(0, "#10052c")
  bg.addColorStop(0.48, "#1f094d")
  bg.addColorStop(1, "#090617")
  ctx.fillStyle = bg
  ctx.fillRect(0, 0, w, h)

  const blobs = [
    { x: w * 0.82, y: h * 0.18, r: w * 0.46, c1: "rgba(255, 42, 133, 0.42)", c2: "rgba(255, 42, 133, 0)" },
    { x: w * 0.16, y: h * 0.78, r: w * 0.48, c1: "rgba(0, 229, 255, 0.30)", c2: "rgba(0, 229, 255, 0)" },
    { x: w * 0.52, y: h * 0.48, r: w * 0.42, c1: "rgba(212, 255, 43, 0.16)", c2: "rgba(212, 255, 43, 0)" },
  ]
  for (const b of blobs) {
    const g = ctx.createRadialGradient(b.x, b.y, 20, b.x, b.y, b.r)
    g.addColorStop(0, b.c1)
    g.addColorStop(1, b.c2)
    ctx.fillStyle = g
    ctx.fillRect(0, 0, w, h)
  }

  ctx.save()
  ctx.strokeStyle = "rgba(255, 255, 255, 0.045)"
  ctx.lineWidth = 1
  const step = 64
  for (let x = 0; x <= w; x += step) {
    ctx.beginPath()
    ctx.moveTo(x, 0)
    ctx.lineTo(x, h)
    ctx.stroke()
  }
  for (let y = 0; y <= h; y += step) {
    ctx.beginPath()
    ctx.moveTo(0, y)
    ctx.lineTo(w, y)
    ctx.stroke()
  }
  ctx.restore()
}

function drawBrutalistPill(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
  fill: string,
  text: string,
  textColor: string,
  font: string,
  shadowOffset = 5,
): void {
  ctx.save()
  drawRoundedRect(ctx, x + shadowOffset, y + shadowOffset, w, h, r)
  ctx.fillStyle = "#07070a"
  ctx.fill()
  drawRoundedRect(ctx, x, y, w, h, r)
  ctx.fillStyle = fill
  ctx.fill()
  ctx.strokeStyle = "#07070a"
  ctx.lineWidth = 2.4
  ctx.stroke()
  ctx.fillStyle = textColor
  ctx.font = font
  ctx.textAlign = "center"
  ctx.textBaseline = "middle"
  ctx.fillText(truncateText(ctx, text, w - 20), x + w / 2, y + h / 2 + 1)
  ctx.restore()
}

function drawPreviewWatermark(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  previewWatermark: boolean | string | undefined,
  isLightTheme: boolean,
): void {
  if (!previewWatermark) return
  const wmText =
    typeof previewWatermark === "string" ? previewWatermark : "RECAP PLUS · PREVIEW"
  ctx.save()
  ctx.translate(width / 2, height * 0.49)
  ctx.rotate(-0.33)
  ctx.font = `800 40px ${FONT_MONO}`
  ctx.textAlign = "center"
  ctx.textBaseline = "middle"
  ctx.fillStyle = isLightTheme ? "rgba(22, 22, 26, 0.15)" : "rgba(255, 255, 255, 0.20)"
  ctx.fillText(wmText, 0, 0)
  ctx.restore()
}

function drawOrbitCenterHub(
  ctx: CanvasRenderingContext2D,
  input: RenderOrbitCanvasInput,
  cx: number,
  cy: number,
  baseRadius: number,
): void {
  const theme = ORBIT_THEMES[input.theme]
  const isPaper = input.theme === "paper"
  const isVinyl = input.theme === "vinyl"
  const isAcid = input.theme === "acid"
  const cr = isVinyl ? baseRadius + 8 : baseRadius
  const safeDisplayName = input.displayName.trim() || "YOU"

  if (input.centerAvatarImage) {
    ctx.save()
    ctx.beginPath()
    ctx.arc(cx, cy, cr + 7, 0, Math.PI * 2)
    ctx.fillStyle = isAcid ? "#07070a" : theme.accentSoft
    ctx.fill()

    ctx.beginPath()
    ctx.arc(cx, cy, cr, 0, Math.PI * 2)
    ctx.closePath()
    ctx.clip()

    const img = input.centerAvatarImage
    const side = Math.min(img.naturalWidth, img.naturalHeight)
    const sx = (img.naturalWidth - side) / 2
    const sy = (img.naturalHeight - side) / 2
    ctx.drawImage(img, sx, sy, side, side, cx - cr, cy - cr, cr * 2, cr * 2)

    const scrim = ctx.createLinearGradient(0, cy - cr * 0.1, 0, cy + cr)
    scrim.addColorStop(0, "rgba(9, 9, 12, 0.05)")
    scrim.addColorStop(1, "rgba(9, 9, 12, 0.86)")
    ctx.fillStyle = scrim
    ctx.fillRect(cx - cr, cy - cr, cr * 2, cr * 2)

    ctx.textAlign = "center"
    ctx.textBaseline = "middle"
    ctx.font = `800 ${Math.round(cr * 0.24)}px ${FONT_SANS}`
    ctx.fillStyle = "#ffffff"
    ctx.fillText(truncateText(ctx, safeDisplayName, cr * 1.4), cx, cy + cr * 0.42)
    ctx.font = `700 ${Math.round(cr * 0.19)}px ${FONT_MONO}`
    ctx.fillStyle = theme.accent
    ctx.fillText(truncateText(ctx, input.heroMetric, cr * 1.4), cx, cy + cr * 0.68)
    ctx.restore()

    ctx.beginPath()
    ctx.arc(cx, cy, cr, 0, Math.PI * 2)
    ctx.strokeStyle = isPaper ? "#16161a" : theme.accent
    ctx.lineWidth = 4.5
    ctx.stroke()
    return
  }

  if (isPaper) {
    ctx.save()
    ctx.shadowColor = "rgba(24, 20, 14, 0.15)"
    ctx.shadowBlur = 22
    ctx.shadowOffsetY = 6
    ctx.beginPath()
    ctx.arc(cx, cy, cr, 0, Math.PI * 2)
    ctx.fillStyle = "#16161a"
    ctx.fill()
    ctx.restore()

    ctx.beginPath()
    ctx.arc(cx, cy, cr - 6, 0, Math.PI * 2)
    ctx.strokeStyle = "rgba(244, 239, 230, 0.25)"
    ctx.lineWidth = 1.2
    ctx.stroke()

    ctx.textAlign = "center"
    ctx.textBaseline = "middle"
    if (input.centerEmoji) {
      ctx.font = `${Math.round(cr * 0.42)}px ${FONT_SANS}`
      ctx.fillText(input.centerEmoji, cx, cy - cr * 0.34)
      ctx.font = `italic 700 ${Math.round(cr * 0.24)}px ${FONT_SERIF}`
      ctx.fillStyle = "#faf7f1"
      ctx.fillText(truncateText(ctx, safeDisplayName, cr * 1.5), cx, cy + cr * 0.14)
      ctx.font = `700 ${Math.round(cr * 0.19)}px ${FONT_MONO}`
      ctx.fillStyle = "#f4a28c"
      ctx.fillText(truncateText(ctx, input.heroMetric, cr * 1.5), cx, cy + cr * 0.46)
    } else {
      ctx.font = `italic 700 ${Math.round(cr * 0.34)}px ${FONT_SERIF}`
      ctx.fillStyle = "#faf7f1"
      ctx.fillText(truncateText(ctx, safeDisplayName, cr * 1.6), cx, cy - cr * 0.16)
      ctx.font = `700 ${Math.round(cr * 0.22)}px ${FONT_MONO}`
      ctx.fillStyle = "#f4a28c"
      ctx.fillText(truncateText(ctx, input.heroMetric, cr * 1.6), cx, cy + cr * 0.21)
      ctx.font = `600 ${Math.round(cr * 0.125)}px ${FONT_MONO}`
      ctx.fillStyle = "#a1a1aa"
      ctx.fillText(truncateText(ctx, `${input.periodLabel.toUpperCase()} ARCHIVE`, cr * 1.6), cx, cy + cr * 0.49)
    }
    return
  }

  if (isVinyl) {
    const lblGrad = ctx.createRadialGradient(cx - 12, cy - 16, 10, cx, cy, cr)
    lblGrad.addColorStop(0, "#f2d694")
    lblGrad.addColorStop(0.65, "#c99a45")
    lblGrad.addColorStop(1, "#8c6523")
    ctx.beginPath()
    ctx.arc(cx, cy, cr, 0, Math.PI * 2)
    ctx.fillStyle = lblGrad
    ctx.fill()
    ctx.strokeStyle = "#16120c"
    ctx.lineWidth = 3
    ctx.stroke()

    ctx.beginPath()
    ctx.arc(cx, cy, cr - 9, 0, Math.PI * 2)
    ctx.strokeStyle = "rgba(22, 18, 12, 0.35)"
    ctx.lineWidth = 1.2
    ctx.stroke()

    ctx.textAlign = "center"
    ctx.textBaseline = "middle"
    ctx.font = `800 ${Math.max(10, Math.round(cr * 0.12))}px ${FONT_MONO}`
    ctx.fillStyle = "#2b1f0b"
    ctx.fillText("SIDE A · 33⅓ RPM", cx, cy - cr * 0.45)

    if (input.centerEmoji) {
      ctx.font = `${Math.round(cr * 0.28)}px ${FONT_SANS}`
      ctx.fillText(input.centerEmoji, cx, cy - cr * 0.19)
    } else {
      ctx.font = `800 ${Math.round(cr * 0.25)}px ${FONT_SANS}`
      ctx.fillStyle = "#120e07"
      ctx.fillText(truncateText(ctx, safeDisplayName, cr * 1.45), cx, cy - cr * 0.18)
    }

    // Center spindle hole
    ctx.beginPath()
    ctx.arc(cx, cy + 4, Math.max(6, Math.round(cr * 0.09)), 0, Math.PI * 2)
    ctx.fillStyle = "#09090b"
    ctx.fill()
    ctx.strokeStyle = "rgba(255, 255, 255, 0.22)"
    ctx.lineWidth = 1.2
    ctx.stroke()

    ctx.font = `800 ${Math.round(cr * 0.20)}px ${FONT_MONO}`
    ctx.fillStyle = "#120e07"
    ctx.fillText(truncateText(ctx, input.heroMetric.toUpperCase(), cr * 1.5), cx, cy + cr * 0.37)
    ctx.font = `700 ${Math.max(9.5, Math.round(cr * 0.11))}px ${FONT_MONO}`
    ctx.fillStyle = "#3a2a10"
    ctx.fillText(truncateText(ctx, `${input.periodLabel.toUpperCase()} LP`, cr * 1.4), cx, cy + cr * 0.59)
    return
  }

  if (isAcid) {
    ctx.beginPath()
    ctx.arc(cx + 5, cy + 5, cr + 3, 0, Math.PI * 2)
    ctx.fillStyle = "#07070a"
    ctx.fill()
    ctx.beginPath()
    ctx.arc(cx, cy, cr, 0, Math.PI * 2)
    ctx.fillStyle = "#d4ff2b"
    ctx.fill()
    ctx.strokeStyle = "#07070a"
    ctx.lineWidth = 5
    ctx.stroke()

    ctx.textAlign = "center"
    ctx.textBaseline = "middle"
    if (input.centerEmoji) {
      ctx.font = `${Math.round(cr * 0.42)}px ${FONT_SANS}`
      ctx.fillText(input.centerEmoji, cx, cy - cr * 0.33)
      ctx.font = `900 ${Math.round(cr * 0.24)}px ${FONT_SANS}`
      ctx.fillStyle = "#09090b"
      ctx.fillText(truncateText(ctx, safeDisplayName, cr * 1.45), cx, cy + cr * 0.14)
      ctx.font = `900 ${Math.round(cr * 0.20)}px ${FONT_MONO}`
      ctx.fillStyle = "#5b21b6"
      ctx.fillText(truncateText(ctx, input.heroMetric.toUpperCase(), cr * 1.45), cx, cy + cr * 0.46)
    } else {
      ctx.font = `900 ${Math.round(cr * 0.35)}px ${FONT_SANS}`
      ctx.fillStyle = "#09090b"
      ctx.fillText(truncateText(ctx, safeDisplayName, cr * 1.55), cx, cy - cr * 0.16)
      ctx.font = `900 ${Math.round(cr * 0.23)}px ${FONT_MONO}`
      ctx.fillStyle = "#5b21b6"
      ctx.fillText(truncateText(ctx, input.heroMetric.toUpperCase(), cr * 1.55), cx, cy + cr * 0.21)
      ctx.font = `800 ${Math.round(cr * 0.13)}px ${FONT_MONO}`
      ctx.fillStyle = "#09090b"
      ctx.fillText(truncateText(ctx, input.heroLabel.toUpperCase(), cr * 1.5), cx, cy + cr * 0.49)
    }
    return
  }

  // Default dark themes (cosmos / midnight / sunset / emerald)
  ctx.save()
  ctx.beginPath()
  ctx.arc(cx, cy, cr + 8, 0, Math.PI * 2)
  ctx.fillStyle = theme.accentSoft
  ctx.fill()

  ctx.beginPath()
  ctx.arc(cx, cy, cr, 0, Math.PI * 2)
  ctx.fillStyle = "#0b0b10"
  ctx.fill()

  ctx.textAlign = "center"
  ctx.textBaseline = "middle"
  if (input.centerEmoji) {
    ctx.font = `${Math.round(cr * 0.46)}px ${FONT_SANS}`
    ctx.fillText(input.centerEmoji, cx, cy - cr * 0.34)
    ctx.font = `800 ${Math.round(cr * 0.24)}px ${FONT_SANS}`
    ctx.fillStyle = "#ffffff"
    ctx.fillText(truncateText(ctx, safeDisplayName, cr * 1.5), cx, cy + cr * 0.16)
    ctx.font = `700 ${Math.round(cr * 0.20)}px ${FONT_MONO}`
    ctx.fillStyle = theme.accent
    ctx.fillText(truncateText(ctx, input.heroMetric, cr * 1.5), cx, cy + cr * 0.46)
  } else {
    ctx.font = `800 ${Math.round(cr * 0.34)}px ${FONT_SANS}`
    ctx.fillStyle = "#ffffff"
    ctx.fillText(truncateText(ctx, safeDisplayName, cr * 1.65), cx, cy - cr * 0.16)
    ctx.font = `700 ${Math.round(cr * 0.24)}px ${FONT_MONO}`
    ctx.fillStyle = theme.accent
    ctx.fillText(truncateText(ctx, input.heroMetric, cr * 1.65), cx, cy + cr * 0.22)
    ctx.font = `500 ${Math.round(cr * 0.145)}px ${FONT_SANS}`
    ctx.fillStyle = theme.textMuted
    ctx.fillText(truncateText(ctx, input.heroLabel, cr * 1.65), cx, cy + cr * 0.48)
  }
  ctx.restore()

  ctx.beginPath()
  ctx.arc(cx, cy, cr, 0, Math.PI * 2)
  ctx.strokeStyle = theme.accent
  ctx.lineWidth = 4.5
  ctx.stroke()
}

function drawOrbitNodesStyled(
  ctx: CanvasRenderingContext2D,
  input: RenderOrbitCanvasInput,
  nodes: ReturnType<typeof computeOrbitLayout>["nodes"],
  bitmaps: ReadonlyArray<HTMLImageElement | null>,
): void {
  const theme = ORBIT_THEMES[input.theme]
  const isPaper = input.theme === "paper"
  const isVinyl = input.theme === "vinyl"
  const isAcid = input.theme === "acid"

  const nodesBackToFront = [...nodes].reverse()
  for (const node of nodesBackToFront) {
    const itemIdx = node.item.rank - 1
    const img = bitmaps[itemIdx] ?? null
    const isTop1 = node.item.rank === 1

    if (isTop1 && !isPaper) {
      const glowColor = isAcid
        ? "rgba(212, 255, 43, 0.52)"
        : isVinyl
          ? "rgba(232, 197, 123, 0.45)"
          : "rgba(252, 211, 77, 0.45)"
      const topGlow = ctx.createRadialGradient(
        node.x,
        node.y,
        node.radius * 0.55,
        node.x,
        node.y,
        node.radius * 1.75,
      )
      topGlow.addColorStop(0, glowColor)
      topGlow.addColorStop(1, "rgba(0, 0, 0, 0)")
      ctx.fillStyle = topGlow
      ctx.beginPath()
      ctx.arc(node.x, node.y, node.radius * 1.75, 0, Math.PI * 2)
      ctx.fill()
    }

    const stroke = isPaper
      ? isTop1
        ? "#c84327"
        : node.ringIndex === 0
          ? "#18181b"
          : "rgba(24, 24, 27, 0.28)"
      : isVinyl
        ? isTop1
          ? "#f2d388"
          : node.ringIndex === 0
            ? "rgba(249, 245, 235, 0.76)"
            : "rgba(232, 197, 123, 0.34)"
        : isAcid
          ? isTop1
            ? "#d4ff2b"
            : node.ringIndex === 0
              ? "#00e5ff"
              : "rgba(255, 255, 255, 0.52)"
          : isTop1
            ? theme.crownColor
            : node.ringIndex === 0
              ? "rgba(255, 255, 255, 0.68)"
              : "rgba(255, 255, 255, 0.28)"

    const shadow = isPaper
      ? "rgba(24, 20, 14, 0.17)"
      : isVinyl || isAcid
        ? "rgba(0, 0, 0, 0.55)"
        : undefined

    drawCircularAvatar(
      ctx,
      img,
      node.x,
      node.y,
      node.radius,
      node.item.name,
      itemIdx,
      stroke,
      isTop1 ? (isAcid ? 5 : 4.5) : node.ringIndex === 0 ? (isAcid ? 3 : 2.5) : 1.6,
      shadow,
    )

    if (isTop1) {
      if (isAcid) {
        drawBrutalistPill(
          ctx,
          node.x - 66,
          node.y - node.radius - 26,
          132,
          27,
          13.5,
          "#d4ff2b",
          "#1 OBSESSION",
          "#09090b",
          `900 12px ${FONT_MONO}`,
          3,
        )
      } else if (isVinyl) {
        drawRoundedRect(ctx, node.x - 32, node.y - node.radius - 19, 64, 24, 12)
        ctx.fillStyle = "#e8c57b"
        ctx.fill()
        ctx.fillStyle = "#120f0a"
        ctx.font = `800 12.5px ${FONT_MONO}`
        ctx.textAlign = "center"
        ctx.textBaseline = "middle"
        ctx.fillText("A1 · #1", node.x, node.y - node.radius - 7)
      } else if (isPaper) {
        drawRoundedRect(ctx, node.x - 28, node.y - node.radius - 19, 56, 24, 12)
        ctx.fillStyle = "#c84327"
        ctx.fill()
        ctx.fillStyle = "#fdfbf7"
        ctx.font = `800 12.5px ${FONT_MONO}`
        ctx.textAlign = "center"
        ctx.textBaseline = "middle"
        ctx.fillText("#01", node.x, node.y - node.radius - 7)
      } else {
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
    }

    if (node.ringIndex === 0) {
      ctx.font = `700 ${input.ringSize === 8 ? 17 : 13.5}px ${FONT_SANS}`
      const maxLabelW = input.ringSize === 8 ? 168 : 116
      const label = truncateText(ctx, node.item.name, maxLabelW)
      const pillW = Math.min(maxLabelW + 20, ctx.measureText(label).width + 20)
      const pillH = input.ringSize === 8 ? 28 : 24
      const pillY = node.y + node.radius + 7

      if (isAcid) {
        drawBrutalistPill(
          ctx,
          node.x - pillW / 2,
          pillY,
          pillW,
          pillH,
          8,
          isTop1 ? "#ffffff" : "#110733",
          label,
          isTop1 ? "#09090b" : "#ffffff",
          `800 ${input.ringSize === 8 ? 16 : 13}px ${FONT_SANS}`,
          3,
        )
      } else if (isPaper) {
        drawRoundedRect(ctx, node.x - pillW / 2, pillY, pillW, pillH, pillH / 2)
        ctx.fillStyle = "#faf7f1"
        ctx.fill()
        ctx.strokeStyle = isTop1 ? "#c84327" : "rgba(24, 24, 27, 0.28)"
        ctx.lineWidth = 1.3
        ctx.stroke()
        ctx.fillStyle = "#16161a"
        ctx.textAlign = "center"
        ctx.textBaseline = "middle"
        ctx.fillText(label, node.x, pillY + pillH / 2 + 0.5)
      } else {
        drawRoundedRect(ctx, node.x - pillW / 2, pillY, pillW, pillH, pillH / 2)
        ctx.fillStyle = isVinyl ? "rgba(15, 12, 10, 0.90)" : "rgba(9, 9, 11, 0.84)"
        ctx.fill()
        ctx.strokeStyle = isTop1
          ? isVinyl
            ? "rgba(232, 197, 123, 0.78)"
            : "rgba(252, 211, 77, 0.55)"
          : isVinyl
            ? "rgba(232, 197, 123, 0.28)"
            : "rgba(255, 255, 255, 0.16)"
        ctx.lineWidth = 1.2
        ctx.stroke()
        ctx.fillStyle = isVinyl ? "#f9f5eb" : "#ffffff"
        ctx.textAlign = "center"
        ctx.textBaseline = "middle"
        ctx.fillText(label, node.x, pillY + pillH / 2 + 0.5)
      }
    }
  }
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
  const isPaper = input.theme === "paper"
  const isVinyl = input.theme === "vinyl"
  const isAcid = input.theme === "acid"
  const platformMeta = getViralPlatformMeta(input.platform)
  const visibleItems = input.items.slice(0, 12)
  const bitmaps = await Promise.all(visibleItems.map((item) => loadProxiedBitmap(item.avatarUrl)))
  const ownerPrefix =
    input.displayName.trim() && input.displayName.trim().toUpperCase() !== "YOU"
      ? `${input.displayName.trim()}’s`
      : "My"

  // 1. Backdrop
  if (isPaper) {
    const bg = ctx.createLinearGradient(0, 0, width, height)
    bg.addColorStop(0, "#f6f2ea")
    bg.addColorStop(1, "#e7dfd0")
    ctx.fillStyle = bg
    ctx.fillRect(0, 0, width, height)
    drawSubtleNoise(ctx, width, height, 0.032, true)
    drawPaperCornerMarks(ctx, width, height, 28, 18)
  } else if (isVinyl) {
    const bg = ctx.createLinearGradient(0, 0, 0, height)
    bg.addColorStop(0, "#17130f")
    bg.addColorStop(0.5, "#0d0b09")
    bg.addColorStop(1, "#060607")
    ctx.fillStyle = bg
    ctx.fillRect(0, 0, width, height)
    drawSubtleNoise(ctx, width, height, 0.03, false)
  } else if (isAcid) {
    drawAcidBackdrop(ctx, width, height)
  } else {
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
  }

  // 2. Top Header + #1 Hero Spotlight
  const top1 = visibleItems[0]
  if (isPaper) {
    ctx.textAlign = "left"
    ctx.textBaseline = "top"
    ctx.font = `700 15px ${FONT_MONO}`
    ctx.fillStyle = "#c84327"
    ctx.fillText(
      `CURATED ARCHIVE · ${platformMeta.label.toUpperCase()} ${input.periodLabel.toUpperCase()}`,
      60,
      56,
    )
    ctx.font = `italic 700 58px ${FONT_SERIF}`
    ctx.fillStyle = "#16161a"
    ctx.fillText(truncateText(ctx, `Top ${visibleItems.length} ${platformMeta.label}`, 560), 58, 94)
    ctx.font = `600 21px ${FONT_SANS}`
    ctx.fillStyle = "#52525b"
    ctx.fillText(
      truncateText(ctx, `${input.archetypeTitle} · ${input.heroMetric} ${input.heroLabel}`, 540),
      60,
      174,
    )

    if (input.percentile) {
      const pctText = `${formatPercentileRankTag(input.percentile.percentile).toUpperCase()} · ${input.percentile.headline}`
      ctx.font = `700 15px ${FONT_MONO}`
      const safePct = truncateText(ctx, pctText, 500)
      const boxW = ctx.measureText(safePct).width + 28
      drawRoundedRect(ctx, 60, 224, boxW, 38, 19)
      ctx.fillStyle = "rgba(200, 67, 39, 0.10)"
      ctx.fill()
      ctx.strokeStyle = "rgba(200, 67, 39, 0.40)"
      ctx.lineWidth = 1.3
      ctx.stroke()
      ctx.fillStyle = "#c84327"
      ctx.textBaseline = "middle"
      ctx.fillText(safePct, 74, 243)
    }

    if (top1) {
      const sx = width - 210
      const sy = 196
      const sr = 104
      ctx.save()
      ctx.setLineDash([4, 6])
      ctx.strokeStyle = "rgba(200, 67, 39, 0.35)"
      ctx.lineWidth = 1.5
      ctx.beginPath()
      ctx.arc(sx, sy, sr + 24, 0, Math.PI * 2)
      ctx.stroke()
      ctx.restore()

      drawCircularAvatar(ctx, bitmaps[0] ?? null, sx, sy, sr, top1.name, 0, "#c84327", 4.5, "rgba(24,20,14,0.18)")
      drawRoundedRect(ctx, sx - 64, sy - sr - 20, 128, 28, 14)
      ctx.fillStyle = "#16161a"
      ctx.fill()
      ctx.fillStyle = "#faf7f1"
      ctx.font = `800 13px ${FONT_MONO}`
      ctx.textAlign = "center"
      ctx.textBaseline = "middle"
      ctx.fillText("NO. 01 PICK", sx, sy - sr - 6)

      drawRoundedRect(ctx, sx - 138, sy + sr - 14, 276, 56, 14)
      ctx.fillStyle = "#faf7f1"
      ctx.fill()
      ctx.strokeStyle = "#16161a"
      ctx.lineWidth = 1.6
      ctx.stroke()
      ctx.fillStyle = "#16161a"
      ctx.font = `800 20px ${FONT_SANS}`
      ctx.fillText(truncateText(ctx, top1.name, 250), sx, sy + sr + 6)
      ctx.fillStyle = "#c84327"
      ctx.font = `700 13px ${FONT_MONO}`
      ctx.fillText(truncateText(ctx, top1.metricLabel, 250), sx, sy + sr + 28)
    }
  } else if (isVinyl) {
    if (top1) {
      const sx = width - 216
      const sy = 204
      drawVinylRecordBackdrop(ctx, sx, sy, 152)
      drawCircularAvatar(ctx, bitmaps[0] ?? null, sx, sy, 86, top1.name, 0, "#e8c57b", 4.5, "rgba(0,0,0,0.65)")
      drawRoundedRect(ctx, sx - 64, sy - 110, 128, 28, 14)
      ctx.fillStyle = "#e8c57b"
      ctx.fill()
      ctx.fillStyle = "#141008"
      ctx.font = `800 13px ${FONT_MONO}`
      ctx.textAlign = "center"
      ctx.textBaseline = "middle"
      ctx.fillText("A1 · HEAVY PLAY", sx, sy - 96)

      drawRoundedRect(ctx, sx - 134, sy + 76, 268, 56, 14)
      ctx.fillStyle = "rgba(12, 10, 8, 0.94)"
      ctx.fill()
      ctx.strokeStyle = "rgba(232, 197, 123, 0.65)"
      ctx.lineWidth = 1.6
      ctx.stroke()
      ctx.fillStyle = "#f9f5eb"
      ctx.font = `800 20px ${FONT_SANS}`
      ctx.fillText(truncateText(ctx, top1.name, 244), sx, sy + 96)
      ctx.fillStyle = "#e8c57b"
      ctx.font = `700 13px ${FONT_MONO}`
      ctx.fillText(truncateText(ctx, top1.metricLabel, 244), sx, sy + 118)
    }

    ctx.textAlign = "left"
    ctx.textBaseline = "top"
    ctx.font = `700 15px ${FONT_MONO}`
    ctx.fillStyle = "#e8c57b"
    ctx.fillText("HI-FI STEREO PRESSING · 33⅓ RPM", 60, 58)
    ctx.font = `800 56px ${FONT_SANS}`
    ctx.fillStyle = "#f9f5eb"
    ctx.fillText(truncateText(ctx, `${input.periodLabel.toUpperCase()} TOP ${visibleItems.length}`, 540), 58, 96)
    ctx.font = `800 42px ${FONT_SANS}`
    ctx.fillStyle = "#e8c57b"
    ctx.fillText(`${platformMeta.label.toUpperCase()} LP`, 58, 160)
    ctx.font = `600 20px ${FONT_SANS}`
    ctx.fillStyle = "#a89f8d"
    ctx.fillText(
      truncateText(ctx, `${input.archetypeTitle} · ${input.heroMetric} ${input.heroLabel}`, 530),
      60,
      222,
    )
    if (input.percentile) {
      const pctText = `${formatPercentileRankTag(input.percentile.percentile).toUpperCase()} · ${input.percentile.headline}`
      ctx.font = `700 14.5px ${FONT_MONO}`
      const safePct = truncateText(ctx, pctText, 500)
      const boxW = ctx.measureText(safePct).width + 28
      drawRoundedRect(ctx, 60, 272, boxW, 38, 19)
      ctx.fillStyle = "rgba(232, 197, 123, 0.12)"
      ctx.fill()
      ctx.strokeStyle = "rgba(232, 197, 123, 0.36)"
      ctx.lineWidth = 1.3
      ctx.stroke()
      ctx.fillStyle = "#f9f5eb"
      ctx.textBaseline = "middle"
      ctx.fillText(safePct, 74, 291)
    }
  } else if (isAcid) {
    drawBrutalistPill(
      ctx,
      56,
      50,
      360,
      44,
      12,
      "#d4ff2b",
      `${platformMeta.label.toUpperCase()} · ${input.periodLabel.toUpperCase()} TOP ${visibleItems.length}`,
      "#09090b",
      `900 16px ${FONT_MONO}`,
      5,
    )
    ctx.textAlign = "left"
    ctx.textBaseline = "top"
    ctx.fillStyle = "#ffffff"
    ctx.font = `900 56px ${FONT_SANS}`
    ctx.fillText(truncateText(ctx, `${ownerPrefix.toUpperCase()} ${input.periodLabel.toUpperCase()}`, 540), 56, 114)
    ctx.fillStyle = "#00e5ff"
    ctx.fillText(`TOP ${visibleItems.length} ${platformMeta.label.toUpperCase()}`, 56, 178)
    ctx.font = `700 20px ${FONT_SANS}`
    ctx.fillStyle = "#e9d5ff"
    ctx.fillText(truncateText(ctx, `${input.archetypeTitle} · ${input.heroMetric} ${input.heroLabel}`, 520), 56, 250)

    if (top1) {
      const sx = width - 224
      const sy = 208
      const sr = 108
      drawCircularAvatar(ctx, bitmaps[0] ?? null, sx, sy, sr, top1.name, 0, "#d4ff2b", 5.5, "rgba(0,0,0,0.65)")
      drawBrutalistPill(ctx, sx - 76, sy - sr - 24, 152, 30, 15, "#ff2a85", "#1 OBSESSION", "#ffffff", `900 13px ${FONT_MONO}`, 4)
      drawBrutalistPill(ctx, sx - 144, sy + sr - 12, 288, 52, 14, "#ffffff", `${top1.name} · ${top1.metricLabel}`, "#09090b", `800 16px ${FONT_SANS}`, 4)
    }
  } else {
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

    if (top1) {
      const sx = width - 230
      const sy = 216
      const sr = 114
      const topGlow = ctx.createRadialGradient(sx, sy, sr * 0.65, sx, sy, sr * 1.48)
      topGlow.addColorStop(0, "rgba(252, 211, 77, 0.38)")
      topGlow.addColorStop(1, "rgba(252, 211, 77, 0)")
      ctx.fillStyle = topGlow
      ctx.beginPath()
      ctx.arc(sx, sy, sr * 1.48, 0, Math.PI * 2)
      ctx.fill()

      drawCircularAvatar(ctx, bitmaps[0] ?? null, sx, sy, sr, top1.name, 0, theme.crownColor, 5)

      drawRoundedRect(ctx, sx - 58, sy - sr - 22, 116, 32, 16)
      ctx.fillStyle = theme.crownColor
      ctx.fill()
      ctx.fillStyle = "#09090b"
      ctx.font = `800 15px ${FONT_MONO}`
      ctx.textAlign = "center"
      ctx.textBaseline = "middle"
      ctx.fillText("#1 FAVORITE", sx, sy - sr - 6)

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
  }

  // Divider line
  const dividerY = isPaper ? 378 : isVinyl ? 392 : 418
  ctx.strokeStyle = isPaper
    ? "rgba(24, 24, 27, 0.16)"
    : isVinyl
      ? "rgba(232, 197, 123, 0.22)"
      : isAcid
        ? "rgba(212, 255, 43, 0.35)"
        : "rgba(255,255,255,0.09)"
  ctx.lineWidth = 1.5
  ctx.beginPath()
  ctx.moveTo(56, dividerY)
  ctx.lineTo(width - 56, dividerY)
  ctx.stroke()

  // 3. 4 x 3 Editorial Grid (#1 .. #12)
  const cols = 4
  const padX = 56
  const gap = 16
  const cardW = (width - padX * 2 - gap * (cols - 1)) / cols
  const startY = dividerY + 22
  const footReserve = input.hideWatermark ? 120 : 156
  const cardH = Math.min(256, Math.floor((height - startY - footReserve - gap * 2) / 3))

  for (let i = 0; i < visibleItems.length; i += 1) {
    const item = visibleItems[i]
    const col = i % cols
    const row = Math.floor(i / cols)
    const x = padX + col * (cardW + gap)
    const y = startY + row * (cardH + gap)
    const isTop1 = item.rank === 1

    if (isAcid) {
      drawRoundedRect(ctx, x + 5, y + 5, cardW, cardH, 18)
      ctx.fillStyle = "#07070a"
      ctx.fill()
      drawRoundedRect(ctx, x, y, cardW, cardH, 18)
      ctx.fillStyle = isTop1 ? "#ff2a85" : "#180a3d"
      ctx.fill()
      ctx.strokeStyle = isTop1 ? "#07070a" : "rgba(0, 229, 255, 0.55)"
      ctx.lineWidth = 2.2
      ctx.stroke()
    } else if (isPaper) {
      drawRoundedRect(ctx, x, y, cardW, cardH, 16)
      ctx.fillStyle = isTop1 ? "#16161a" : "#faf7f1"
      ctx.fill()
      ctx.strokeStyle = isTop1 ? "#c84327" : "rgba(24, 24, 27, 0.14)"
      ctx.lineWidth = isTop1 ? 2.2 : 1.3
      ctx.stroke()
    } else if (isVinyl) {
      drawRoundedRect(ctx, x, y, cardW, cardH, 16)
      ctx.fillStyle = isTop1 ? "rgba(232, 197, 123, 0.14)" : "rgba(255, 250, 240, 0.035)"
      ctx.fill()
      ctx.strokeStyle = isTop1 ? "#e8c57b" : "rgba(232, 197, 123, 0.18)"
      ctx.lineWidth = isTop1 ? 2 : 1.2
      ctx.stroke()
    } else {
      drawRoundedRect(ctx, x, y, cardW, cardH, 22)
      ctx.fillStyle = isTop1 ? "rgba(252, 211, 77, 0.10)" : "rgba(255, 255, 255, 0.045)"
      ctx.fill()
      ctx.strokeStyle = isTop1 ? "rgba(252, 211, 77, 0.55)" : "rgba(255, 255, 255, 0.11)"
      ctx.lineWidth = isTop1 ? 2 : 1.2
      ctx.stroke()
    }

    ctx.textAlign = "left"
    ctx.textBaseline = "middle"
    ctx.font = `800 14.5px ${FONT_MONO}`
    const rankLabel = isVinyl
      ? `${i < 6 ? "A" : "B"}${(i % 6) + 1}`
      : isPaper
        ? String(item.rank).padStart(2, "0")
        : `#${item.rank}`
    ctx.fillStyle = isPaper
      ? isTop1
        ? "#f4a28c"
        : "#c84327"
      : isVinyl
        ? "#e8c57b"
        : isAcid
          ? isTop1
            ? "#d4ff2b"
            : "#00e5ff"
          : isTop1
            ? theme.crownColor
            : "rgba(255,255,255,0.52)"
    ctx.fillText(rankLabel, x + 16, y + 24)

    const ax = x + cardW / 2
    const ay = y + Math.round(cardH * 0.43)
    const ar = Math.min(58, Math.round(cardH * 0.24))
    drawCircularAvatar(
      ctx,
      bitmaps[i] ?? null,
      ax,
      ay,
      ar,
      item.name,
      i,
      isPaper
        ? isTop1
          ? "#f4a28c"
          : "rgba(24,24,27,0.22)"
        : isVinyl
          ? isTop1
            ? "#e8c57b"
            : "rgba(249,245,235,0.35)"
          : isAcid
            ? "#d4ff2b"
            : isTop1
              ? theme.crownColor
              : "rgba(255,255,255,0.34)",
      isTop1 ? 3 : 1.8,
      isPaper ? "rgba(24,20,14,0.12)" : undefined,
    )

    ctx.textAlign = "center"
    ctx.textBaseline = "middle"
    ctx.fillStyle = isPaper ? (isTop1 ? "#faf7f1" : "#16161a") : "#ffffff"
    ctx.font = `700 18.5px ${FONT_SANS}`
    ctx.fillText(truncateText(ctx, item.name, cardW - 22), ax, y + cardH - 50)

    ctx.fillStyle = isPaper
      ? isTop1
        ? "#d4d4d8"
        : "#71717a"
      : isVinyl
        ? isTop1
          ? "#e8c57b"
          : "#a89f8d"
        : isAcid
          ? "#d4ff2b"
          : isTop1
            ? theme.crownColor
            : theme.textMuted
    ctx.font = `600 13.5px ${FONT_MONO}`
    ctx.fillText(truncateText(ctx, item.metricLabel, cardW - 22), ax, y + cardH - 22)
  }

  // 4. Bottom Signature / QR Footer
  const brandUrl = input.sharePathLabel || getOrbitBrandUrl(input.platform)
  if (input.hideWatermark) {
    const footH = 66
    const footY = height - 100
    if (isPaper) {
      ctx.strokeStyle = "rgba(24,24,27,0.16)"
      ctx.lineWidth = 1.4
      ctx.beginPath()
      ctx.moveTo(56, footY - 8)
      ctx.lineTo(width - 56, footY - 8)
      ctx.stroke()
      ctx.textAlign = "left"
      ctx.textBaseline = "middle"
      ctx.fillStyle = "#16161a"
      ctx.font = `italic 700 20px ${FONT_SERIF}`
      ctx.fillText(truncateText(ctx, `${ownerPrefix} ${input.periodLabel} ${platformMeta.label} Archive`, 520), 60, footY + 28)
      ctx.textAlign = "right"
      ctx.fillStyle = "#c84327"
      ctx.font = `700 15px ${FONT_MONO}`
      ctx.fillText(truncateText(ctx, `${input.heroMetric.toUpperCase()} · ${input.archetypeTitle.toUpperCase()}`, 380), width - 60, footY + 28)
    } else if (isAcid) {
      drawBrutalistPill(
        ctx,
        56,
        footY,
        width - 112,
        60,
        14,
        "#ffffff",
        `${ownerPrefix.toUpperCase()} ${input.periodLabel.toUpperCase()} ${platformMeta.label.toUpperCase()} · ${input.heroMetric.toUpperCase()} ${input.heroLabel.toUpperCase()}`,
        "#09090b",
        `900 16px ${FONT_MONO}`,
        5,
      )
    } else {
      drawRoundedRect(ctx, 56, footY, width - 112, footH, 16)
      ctx.fillStyle = isVinyl ? "rgba(232, 197, 123, 0.08)" : "rgba(255,255,255,0.04)"
      ctx.fill()
      ctx.strokeStyle = isVinyl ? "rgba(232, 197, 123, 0.28)" : "rgba(255,255,255,0.10)"
      ctx.lineWidth = 1.2
      ctx.stroke()
      ctx.textAlign = "left"
      ctx.textBaseline = "middle"
      ctx.fillStyle = isVinyl ? "#e8c57b" : "#ffffff"
      ctx.font = `700 17px ${isVinyl ? FONT_MONO : FONT_SANS}`
      ctx.fillText(
        truncateText(
          ctx,
          isVinyl
            ? `CAT. PB-${input.periodLabel.toUpperCase()} · STEREO COLLECTOR EDITION`
            : `${ownerPrefix} ${input.periodLabel} ${platformMeta.label} Archive`,
          560,
        ),
        80,
        footY + footH / 2,
      )
      ctx.textAlign = "right"
      ctx.fillStyle = isVinyl ? "#f9f5eb" : theme.accent
      ctx.font = `700 17px ${FONT_MONO}`
      ctx.fillText(truncateText(ctx, `${input.heroMetric} ${input.heroLabel}`, 340), width - 80, footY + footH / 2)
    }
  } else {
    const footH = 114
    const footY = height - 134
    drawRoundedRect(ctx, 56, footY, width - 112, footH, 22)
    ctx.fillStyle = isPaper ? "#16161a" : "rgba(9, 9, 14, 0.92)"
    ctx.fill()
    ctx.strokeStyle = theme.accent
    ctx.lineWidth = 1.8
    ctx.stroke()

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

  drawPreviewWatermark(ctx, width, height, input.previewWatermark, isPaper)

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

async function renderStory916Poster(input: RenderOrbitCanvasInput): Promise<GeneratedOrbitCanvas> {
  const width = STORY916_CANVAS_WIDTH
  const height = STORY916_CANVAS_HEIGHT
  const canvas = document.createElement("canvas")
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext("2d")
  if (!ctx) throw new Error("Canvas 2D context unavailable")

  const theme = ORBIT_THEMES[input.theme]
  const isPaper = input.theme === "paper"
  const isVinyl = input.theme === "vinyl"
  const isAcid = input.theme === "acid"
  const platformMeta = getViralPlatformMeta(input.platform)
  const visibleItems = input.items.slice(0, input.ringSize)
  const bitmaps = await Promise.all(visibleItems.map((item) => loadProxiedBitmap(item.avatarUrl)))
  const cx = width * 0.5
  const cy = 875
  const maxRadius = 448
  const layout = computeOrbitLayout({
    items: visibleItems,
    ringSize: input.ringSize,
    centerX: cx,
    centerY: cy,
    maxRadius,
  })

  // 1. Backdrop
  if (isPaper) {
    const bg = ctx.createLinearGradient(0, 0, width, height)
    bg.addColorStop(0, "#f6f2ea")
    bg.addColorStop(0.55, "#efe9dc")
    bg.addColorStop(1, "#e5ddcc")
    ctx.fillStyle = bg
    ctx.fillRect(0, 0, width, height)
    drawSubtleNoise(ctx, width, height, 0.032, true)
    drawPaperCornerMarks(ctx, width, height, 34, 22)
  } else if (isVinyl) {
    const bg = ctx.createRadialGradient(cx, cy, 80, cx, cy, 1100)
    bg.addColorStop(0, "#1c1712")
    bg.addColorStop(0.55, "#0d0b09")
    bg.addColorStop(1, "#050506")
    ctx.fillStyle = bg
    ctx.fillRect(0, 0, width, height)
    drawSubtleNoise(ctx, width, height, 0.03, false)
    drawVinylRecordBackdrop(ctx, cx, cy, 474)
  } else if (isAcid) {
    drawAcidBackdrop(ctx, width, height)
  } else {
    const bg = ctx.createLinearGradient(0, 0, 0, height)
    bg.addColorStop(0, theme.bgStart)
    bg.addColorStop(0.45, theme.bgMid)
    bg.addColorStop(1, theme.bgEnd)
    ctx.fillStyle = bg
    ctx.fillRect(0, 0, width, height)
    const glow = ctx.createRadialGradient(cx, cy, 30, cx, cy, 520)
    glow.addColorStop(0, theme.accentGlow)
    glow.addColorStop(0.55, theme.accentSoft)
    glow.addColorStop(1, "rgba(0,0,0,0)")
    ctx.fillStyle = glow
    ctx.fillRect(0, 0, width, height)
  }

  // 2. Top Safe-Zone Masthead (0..160px clear for IG Story / TikTok top UI)
  const subline = `${input.archetypeTitle}  ·  ${input.heroMetric} ${input.heroLabel}${
    input.percentile ? `  ·  ${formatPercentileRankTag(input.percentile.percentile)}` : ""
  }`

  if (isPaper) {
    ctx.textAlign = "center"
    ctx.textBaseline = "top"
    ctx.font = `700 17px ${FONT_MONO}`
    ctx.fillStyle = "#c84327"
    ctx.fillText(`${platformMeta.label.toUpperCase()} ARCHIVE · ${input.periodLabel.toUpperCase()} STORY`, cx, 168)
    ctx.font = `italic 700 64px ${FONT_SERIF}`
    ctx.fillStyle = "#16161a"
    ctx.fillText(truncateText(ctx, `My ${platformMeta.circleNoun}`, width - 120), cx, 206)
    ctx.font = `600 22px ${FONT_SANS}`
    ctx.fillStyle = "#52525b"
    ctx.fillText(truncateText(ctx, subline, width - 140), cx, 294)
    ctx.strokeStyle = "rgba(24,24,27,0.14)"
    ctx.lineWidth = 1.4
    ctx.beginPath()
    ctx.moveTo(140, 348)
    ctx.lineTo(width - 140, 348)
    ctx.stroke()
  } else if (isVinyl) {
    ctx.textAlign = "center"
    ctx.textBaseline = "top"
    ctx.font = `700 17px ${FONT_MONO}`
    ctx.fillStyle = "#e8c57b"
    ctx.fillText("SIDE A · 33⅓ RPM · HI-FI STEREO", cx, 168)
    ctx.font = `800 60px ${FONT_SANS}`
    ctx.fillStyle = "#f9f5eb"
    ctx.fillText(truncateText(ctx, `${input.periodLabel.toUpperCase()} ${platformMeta.label.toUpperCase()} LP`, width - 120), cx, 206)
    ctx.font = `600 22px ${FONT_SANS}`
    ctx.fillStyle = "#a89f8d"
    ctx.fillText(truncateText(ctx, subline, width - 140), cx, 292)
  } else if (isAcid) {
    drawBrutalistPill(
      ctx,
      cx - 220,
      164,
      440,
      44,
      12,
      "#d4ff2b",
      `★ ${platformMeta.label.toUpperCase()} ${input.periodLabel.toUpperCase()} STORY EDITION`,
      "#09090b",
      `900 16.5px ${FONT_MONO}`,
      5,
    )
    ctx.textAlign = "center"
    ctx.textBaseline = "top"
    ctx.font = `900 62px ${FONT_SANS}`
    ctx.fillStyle = "#ffffff"
    ctx.fillText(truncateText(ctx, `MY ${platformMeta.circleNoun.toUpperCase()}`, width - 110), cx, 228)
    ctx.font = `700 21px ${FONT_MONO}`
    ctx.fillStyle = "#00e5ff"
    ctx.fillText(truncateText(ctx, subline.toUpperCase(), width - 120), cx, 306)
  } else {
    const tag = `${platformMeta.label.toUpperCase()} · ${input.periodLabel.toUpperCase()} STORY`
    ctx.font = `700 16px ${FONT_MONO}`
    const tagW = ctx.measureText(tag).width + 36
    drawRoundedRect(ctx, cx - tagW / 2, 166, tagW, 38, 19)
    ctx.fillStyle = "rgba(255,255,255,0.08)"
    ctx.fill()
    ctx.strokeStyle = "rgba(255,255,255,0.18)"
    ctx.lineWidth = 1.4
    ctx.stroke()
    ctx.textAlign = "center"
    ctx.textBaseline = "middle"
    ctx.fillStyle = theme.accent
    ctx.fillText(tag, cx, 185)

    ctx.textBaseline = "top"
    ctx.font = `800 60px ${FONT_SANS}`
    ctx.fillStyle = "#ffffff"
    ctx.fillText(truncateText(ctx, `My ${platformMeta.circleNoun}`, width - 120), cx, 218)
    ctx.font = `600 22px ${FONT_SANS}`
    ctx.fillStyle = theme.textMuted
    ctx.fillText(truncateText(ctx, subline, width - 140), cx, 296)
  }

  // 3. Orbit Rings & Nodes
  if (!isVinyl) {
    ctx.save()
    for (let i = 0; i < layout.rings.length; i += 1) {
      const ring = layout.rings[i]
      ctx.beginPath()
      ctx.arc(cx, cy, ring.radius, 0, Math.PI * 2)
      if (isAcid) {
        ctx.strokeStyle = i === 0 ? "rgba(212,255,43,0.58)" : "rgba(0,229,255,0.40)"
        ctx.lineWidth = i === 0 ? 2.8 : 2
        ctx.setLineDash(i === 1 ? [10, 8] : [])
      } else if (isPaper) {
        ctx.strokeStyle = "rgba(24,24,27,0.16)"
        ctx.lineWidth = 1.5
        ctx.setLineDash([])
      } else {
        ctx.strokeStyle = theme.ringStroke
        ctx.lineWidth = 1.6
        ctx.setLineDash([6, 9])
      }
      ctx.stroke()
    }
    ctx.restore()
  }

  drawOrbitNodesStyled(ctx, input, layout.nodes, bitmaps)
  drawOrbitCenterHub(ctx, input, cx, cy, layout.centerRadius)

  // 4. Lower Story Module: Top 3 Heavy Rotation Podium
  const top3 = visibleItems.slice(0, 3)
  const podY = 1435
  const padX = 64
  const gap = 18
  const cardW = (width - padX * 2 - gap * 2) / 3
  const cardH = 212

  ctx.textAlign = "left"
  ctx.textBaseline = "middle"
  ctx.font = `800 15px ${FONT_MONO}`
  ctx.fillStyle = isPaper ? "#c84327" : isVinyl ? "#e8c57b" : isAcid ? "#d4ff2b" : theme.accent
  ctx.fillText(
    isVinyl ? "HEAVY ROTATION · SIDE A TRACKLIST" : `TOP ${top3.length} HEAVY ROTATION`,
    padX,
    podY - 24,
  )

  for (let i = 0; i < top3.length; i += 1) {
    const it = top3[i]
    const x = padX + i * (cardW + gap)
    if (isPaper) {
      drawRoundedRect(ctx, x, podY, cardW, cardH, 18)
      ctx.fillStyle = i === 0 ? "#16161a" : "#faf7f1"
      ctx.fill()
      ctx.strokeStyle = i === 0 ? "#c84327" : "rgba(24,24,27,0.16)"
      ctx.lineWidth = i === 0 ? 2.2 : 1.3
      ctx.stroke()
    } else if (isVinyl) {
      drawRoundedRect(ctx, x, podY, cardW, cardH, 18)
      ctx.fillStyle = i === 0 ? "rgba(232,197,123,0.14)" : "rgba(255,250,240,0.04)"
      ctx.fill()
      ctx.strokeStyle = i === 0 ? "#e8c57b" : "rgba(232,197,123,0.22)"
      ctx.lineWidth = i === 0 ? 2 : 1.2
      ctx.stroke()
    } else if (isAcid) {
      drawRoundedRect(ctx, x + 5, podY + 5, cardW, cardH, 18)
      ctx.fillStyle = "#07070a"
      ctx.fill()
      drawRoundedRect(ctx, x, podY, cardW, cardH, 18)
      ctx.fillStyle = i === 0 ? "#ff2a85" : "#180a3d"
      ctx.fill()
      ctx.strokeStyle = i === 0 ? "#07070a" : "#00e5ff"
      ctx.lineWidth = 2.4
      ctx.stroke()
    } else {
      drawRoundedRect(ctx, x, podY, cardW, cardH, 18)
      ctx.fillStyle = i === 0 ? "rgba(252,211,77,0.12)" : "rgba(255,255,255,0.05)"
      ctx.fill()
      ctx.strokeStyle = i === 0 ? "rgba(252,211,77,0.5)" : "rgba(255,255,255,0.12)"
      ctx.lineWidth = i === 0 ? 2 : 1.2
      ctx.stroke()
    }

    ctx.textAlign = "left"
    ctx.font = `800 15px ${FONT_MONO}`
    ctx.fillStyle = isPaper
      ? i === 0
        ? "#f4a28c"
        : "#c84327"
      : isVinyl
        ? "#e8c57b"
        : isAcid
          ? i === 0
            ? "#d4ff2b"
            : "#00e5ff"
          : i === 0
            ? theme.crownColor
            : theme.textMuted
    ctx.fillText(`#0${i + 1}`, x + 18, podY + 26)

    drawCircularAvatar(
      ctx,
      bitmaps[i] ?? null,
      x + cardW / 2,
      podY + 86,
      46,
      it.name,
      i,
      isPaper
        ? i === 0
          ? "#f4a28c"
          : "#16161a"
        : isVinyl
          ? "#e8c57b"
          : isAcid
            ? "#d4ff2b"
            : i === 0
              ? theme.crownColor
              : "rgba(255,255,255,0.35)",
      2.5,
    )

    ctx.textAlign = "center"
    ctx.fillStyle = isPaper ? (i === 0 ? "#faf7f1" : "#16161a") : "#ffffff"
    ctx.font = `800 20px ${FONT_SANS}`
    ctx.fillText(truncateText(ctx, it.name, cardW - 24), x + cardW / 2, podY + 158)
    ctx.fillStyle = isPaper
      ? i === 0
        ? "#d4d4d8"
        : "#71717a"
      : isVinyl
        ? "#e8c57b"
        : isAcid
          ? "#d4ff2b"
          : i === 0
            ? theme.crownColor
            : theme.textMuted
    ctx.font = `700 15px ${FONT_MONO}`
    ctx.fillText(truncateText(ctx, it.metricLabel, cardW - 24), x + cardW / 2, podY + 186)
  }

  // 5. Story Bottom Signature Strip (safe above y=1760 for IG Story reply bar)
  const sigY = 1678
  const brandUrl = input.sharePathLabel || getOrbitBrandUrl(input.platform)
  const leftLabel = input.percentile
    ? `${formatPercentileRankTag(input.percentile.percentile).toUpperCase()} · ${input.percentile.headline.toUpperCase()}`
    : `${platformMeta.label.toUpperCase()} · ${input.heroMetric.toUpperCase()} ${input.heroLabel.toUpperCase()}`

  if (!input.hideWatermark) {
    const barH = 98
    drawRoundedRect(ctx, padX, sigY - 8, width - padX * 2, barH, 20)
    ctx.fillStyle = isPaper ? "#16161a" : "rgba(9, 9, 14, 0.92)"
    ctx.fill()
    ctx.strokeStyle = theme.accent
    ctx.lineWidth = 1.8
    ctx.stroke()

    const qrSize = 84
    const qrX = width - padX - 7 - qrSize
    const qrY = sigY - 1
    ctx.textAlign = "left"
    ctx.textBaseline = "middle"
    ctx.fillStyle = theme.accent
    ctx.font = `700 13px ${FONT_MONO}`
    ctx.fillText("SCAN OR VISIT · MAKE YOURS FREE", padX + 26, sigY + 22)
    ctx.fillStyle = "#ffffff"
    ctx.font = `800 22px ${FONT_MONO}`
    ctx.fillText(truncateText(ctx, brandUrl, qrX - padX - 50), padX + 26, sigY + 56)
    drawQrCodeBadge(ctx, qrX, qrY, qrSize, getOrbitQrTargetUrl(input.platform, input.sharePathLabel))
  } else if (isPaper) {
    drawRoundedRect(ctx, padX, sigY, width - padX * 2, 74, 20)
    ctx.fillStyle = "#faf7f1"
    ctx.fill()
    ctx.strokeStyle = "rgba(24,24,27,0.16)"
    ctx.lineWidth = 1.4
    ctx.stroke()
    ctx.textAlign = "left"
    ctx.textBaseline = "middle"
    ctx.font = `700 16px ${FONT_MONO}`
    ctx.fillStyle = "#c84327"
    ctx.fillText(truncateText(ctx, leftLabel, 560), padX + 26, sigY + 37)
    ctx.textAlign = "right"
    ctx.font = `italic 700 20px ${FONT_SERIF}`
    ctx.fillStyle = "#16161a"
    ctx.fillText(`${input.periodLabel} Story Edition`, width - padX - 26, sigY + 37)
  } else if (isVinyl) {
    drawRoundedRect(ctx, padX, sigY, width - padX * 2, 74, 20)
    ctx.fillStyle = "rgba(232,197,123,0.09)"
    ctx.fill()
    ctx.strokeStyle = "rgba(232,197,123,0.32)"
    ctx.lineWidth = 1.4
    ctx.stroke()
    ctx.textAlign = "left"
    ctx.textBaseline = "middle"
    ctx.font = `700 16px ${FONT_MONO}`
    ctx.fillStyle = "#e8c57b"
    ctx.fillText(truncateText(ctx, `CAT. PB-${input.periodLabel.toUpperCase()} · ${leftLabel}`, 620), padX + 26, sigY + 37)
    ctx.textAlign = "right"
    ctx.font = `700 16px ${FONT_MONO}`
    ctx.fillStyle = "#f9f5eb"
    ctx.fillText(truncateText(ctx, `${input.heroMetric.toUpperCase()} ARCHIVED`, 260), width - padX - 26, sigY + 37)
  } else if (isAcid) {
    drawBrutalistPill(
      ctx,
      padX,
      sigY,
      width - padX * 2,
      70,
      16,
      "#ffffff",
      `${leftLabel} · ${input.periodLabel.toUpperCase()}`,
      "#09090b",
      `900 17px ${FONT_MONO}`,
      5,
    )
  } else {
    drawRoundedRect(ctx, padX, sigY, width - padX * 2, 74, 20)
    ctx.fillStyle = "rgba(255,255,255,0.05)"
    ctx.fill()
    ctx.strokeStyle = "rgba(255,255,255,0.14)"
    ctx.lineWidth = 1.4
    ctx.stroke()
    ctx.textAlign = "left"
    ctx.textBaseline = "middle"
    ctx.font = `700 16px ${FONT_MONO}`
    ctx.fillStyle = theme.accent
    ctx.fillText(truncateText(ctx, leftLabel, 600), padX + 26, sigY + 37)
    ctx.textAlign = "right"
    ctx.font = `700 16px ${FONT_SANS}`
    ctx.fillStyle = "#ffffff"
    ctx.fillText(`${input.periodLabel} Story`, width - padX - 26, sigY + 37)
  }

  drawPreviewWatermark(ctx, width, height, input.previewWatermark, isPaper)

  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((result) => {
      if (result) resolve(result)
      else reject(new Error("Failed to render 9:16 Story PNG"))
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
  if (input.layout === "story916") {
    return renderStory916Poster(input)
  }

  const size = ORBIT_CANVAS_SIZE
  const canvas = document.createElement("canvas")
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext("2d")
  if (!ctx) throw new Error("Canvas 2D context unavailable")

  const theme = ORBIT_THEMES[input.theme]
  const isPaper = input.theme === "paper"
  const isVinyl = input.theme === "vinyl"
  const isAcid = input.theme === "acid"
  const platformMeta = getViralPlatformMeta(input.platform)
  const visibleItems = input.items.slice(0, input.ringSize)
  const bitmaps = await Promise.all(visibleItems.map((item) => loadProxiedBitmap(item.avatarUrl)))

  const centerX = size * 0.5
  const centerY = size * (isPaper || isVinyl ? 0.52 : 0.515)
  const maxRadius = isPaper || isVinyl ? 415 : 425
  const layout = computeOrbitLayout({
    items: visibleItems,
    ringSize: input.ringSize,
    centerX,
    centerY,
    maxRadius,
  })

  // 1. Background
  if (isPaper) {
    const bg = ctx.createLinearGradient(0, 0, size, size)
    bg.addColorStop(0, "#f6f2ea")
    bg.addColorStop(0.5, "#efe9dc")
    bg.addColorStop(1, "#e6dece")
    ctx.fillStyle = bg
    ctx.fillRect(0, 0, size, size)
    drawSubtleNoise(ctx, size, size, 0.032, true)
    drawPaperCornerMarks(ctx, size, size, 30, 20)

    const spot = ctx.createRadialGradient(centerX, centerY, 40, centerX, centerY, 440)
    spot.addColorStop(0, "rgba(200, 67, 39, 0.08)")
    spot.addColorStop(1, "rgba(200, 67, 39, 0)")
    ctx.fillStyle = spot
    ctx.fillRect(0, 0, size, size)
  } else if (isVinyl) {
    const bg = ctx.createRadialGradient(size * 0.5, size * 0.45, 50, size * 0.5, size * 0.5, size * 0.78)
    bg.addColorStop(0, "#191512")
    bg.addColorStop(0.65, "#0d0b0a")
    bg.addColorStop(1, "#060607")
    ctx.fillStyle = bg
    ctx.fillRect(0, 0, size, size)
    drawSubtleNoise(ctx, size, size, 0.03, false)
    drawVinylRecordBackdrop(ctx, centerX, centerY, 446)
  } else if (isAcid) {
    drawAcidBackdrop(ctx, size, size)
  } else {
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
  }

  // 2. Top Header
  if (isPaper) {
    ctx.textAlign = "left"
    ctx.textBaseline = "top"
    ctx.font = `700 14px ${FONT_MONO}`
    ctx.fillStyle = "#c84327"
    ctx.fillText(`ARCHIVE EDITION · ${platformMeta.label.toUpperCase()} · ${input.periodLabel.toUpperCase()}`, 62, 54)
    ctx.font = `italic 700 42px ${FONT_SERIF}`
    ctx.fillStyle = "#16161a"
    ctx.fillText(platformMeta.circleNoun, 60, 76)

    ctx.textAlign = "right"
    ctx.font = `700 14px ${FONT_MONO}`
    ctx.fillStyle = "#52525b"
    ctx.fillText(`NO. 01 / TOP ${visibleItems.length} ORBIT`, size - 62, 54)
    ctx.font = `600 18px ${FONT_SANS}`
    ctx.fillStyle = "#18181b"
    ctx.fillText(truncateText(ctx, input.archetypeTitle, 360), size - 62, 82)

    ctx.strokeStyle = "rgba(24,24,27,0.12)"
    ctx.lineWidth = 1.2
    ctx.beginPath()
    ctx.moveTo(60, 134)
    ctx.lineTo(size - 60, 134)
    ctx.stroke()
  } else if (isVinyl) {
    ctx.textAlign = "left"
    ctx.textBaseline = "top"
    ctx.font = `700 13px ${FONT_MONO}`
    ctx.fillStyle = "#e8c57b"
    ctx.fillText(`HI-FI STEREO · 33⅓ RPM · ${input.periodLabel.toUpperCase()} PRESSING`, 56, 48)
    ctx.font = `800 32px ${FONT_SANS}`
    ctx.fillStyle = "#f9f5eb"
    ctx.fillText(`${platformMeta.label.toUpperCase()} ${platformMeta.circleNoun.toUpperCase().replace("CIRCLE", "LP")}`, 56, 70)

    ctx.textAlign = "right"
    ctx.font = `700 13px ${FONT_MONO}`
    ctx.fillStyle = "#a89f8d"
    ctx.fillText(`SIDE A · TOP ${visibleItems.length} ROTATION`, size - 56, 48)
    ctx.font = `600 18px ${FONT_SANS}`
    ctx.fillStyle = "#e8c57b"
    ctx.fillText(truncateText(ctx, input.archetypeTitle, 340), size - 56, 74)
  } else if (isAcid) {
    const leftPillText = `${platformMeta.label.toUpperCase()} ${input.periodLabel.toUpperCase()} · TOP ${visibleItems.length} ORBIT`
    ctx.font = `900 16px ${FONT_MONO}`
    const leftPillW = Math.min(480, Math.max(300, ctx.measureText(leftPillText).width + 40))
    drawBrutalistPill(ctx, 52, 44, leftPillW, 46, 12, "#d4ff2b", leftPillText, "#09090b", `900 16px ${FONT_MONO}`, 5)

    const rightPillText = `★ ${input.archetypeTitle.toUpperCase()}`
    ctx.font = `800 15px ${FONT_SANS}`
    const rightPillW = Math.min(340, Math.max(220, ctx.measureText(rightPillText).width + 36))
    drawBrutalistPill(ctx, size - 52 - rightPillW, 44, rightPillW, 46, 12, "#ff2a85", rightPillText, "#ffffff", `800 15px ${FONT_SANS}`, 5)
  } else {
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
  }

  // 3. Concentric Orbit Geometry
  if (!isVinyl) {
    ctx.save()
    for (let i = 0; i < layout.rings.length; i += 1) {
      const ring = layout.rings[i]
      ctx.beginPath()
      ctx.arc(centerX, centerY, ring.radius, 0, Math.PI * 2)
      if (isPaper) {
        ctx.strokeStyle = "rgba(24,24,27,0.16)"
        ctx.lineWidth = 1.3
        ctx.setLineDash([])
      } else if (isAcid) {
        ctx.strokeStyle = i === 0 ? "rgba(212,255,43,0.55)" : "rgba(0,229,255,0.38)"
        ctx.lineWidth = i === 0 ? 2.8 : 2
        ctx.setLineDash(i === 1 ? [10, 8] : [])
      } else {
        ctx.strokeStyle = theme.ringStroke
        ctx.lineWidth = 1.6
        ctx.setLineDash([6, 9])
      }
      ctx.stroke()
    }
    if (isPaper) {
      ctx.setLineDash([3, 7])
      ctx.beginPath()
      ctx.arc(centerX, centerY, maxRadius + 26, 0, Math.PI * 2)
      ctx.strokeStyle = "rgba(200,67,39,0.22)"
      ctx.lineWidth = 1.2
      ctx.stroke()
    } else if (!isAcid) {
      ctx.setLineDash([])
      ctx.beginPath()
      ctx.arc(centerX, centerY, maxRadius + 30, 0, Math.PI * 2)
      ctx.strokeStyle = "rgba(255,255,255,0.05)"
      ctx.lineWidth = 1
      ctx.stroke()
    }
    ctx.restore()
  }

  // 4. Orbit Nodes & Center Hub
  drawOrbitNodesStyled(ctx, input, layout.nodes, bitmaps)
  drawOrbitCenterHub(ctx, input, centerX, centerY, layout.centerRadius)

  // 5. Bottom Footer Strip
  const footerCenterY = size - 82
  const brandUrl = input.sharePathLabel || getOrbitBrandUrl(input.platform)
  const top1Item = visibleItems[0]

  if (!input.hideWatermark) {
    let brandZoneW = 0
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
    ctx.fillStyle = isPaper ? "#16161a" : "rgba(9, 9, 14, 0.92)"
    ctx.fill()
    ctx.strokeStyle = theme.accent
    ctx.lineWidth = 1.8
    ctx.stroke()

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

    if (input.percentile) {
      const pctText = `${formatPercentileRankTag(input.percentile.percentile).toUpperCase()} · ${input.percentile.headline}`
      ctx.font = `600 17px ${FONT_SANS}`
      const maxPctW = Math.max(240, size - 136 - brandZoneW - 22)
      const safePct = truncateText(ctx, pctText, maxPctW)
      const boxW = ctx.measureText(safePct).width + 32
      drawRoundedRect(ctx, 56, footerCenterY - 24, boxW, 48, 24)
      ctx.fillStyle = isPaper ? "#faf7f1" : theme.accentSoft
      ctx.fill()
      ctx.strokeStyle = theme.accent
      ctx.lineWidth = 1.4
      ctx.stroke()
      ctx.fillStyle = isPaper ? "#16161a" : "#ffffff"
      ctx.textAlign = "left"
      ctx.textBaseline = "middle"
      ctx.fillText(safePct, 72, footerCenterY)
    }
  } else if (isPaper) {
    ctx.strokeStyle = "rgba(24,24,27,0.12)"
    ctx.lineWidth = 1.2
    ctx.beginPath()
    ctx.moveTo(60, size - 102)
    ctx.lineTo(size - 60, size - 102)
    ctx.stroke()
    ctx.textAlign = "left"
    ctx.textBaseline = "middle"
    ctx.font = `700 15px ${FONT_MONO}`
    ctx.fillStyle = "#c84327"
    const leftText = input.percentile
      ? `${formatPercentileRankTag(input.percentile.percentile).toUpperCase()} · ${input.percentile.headline.toUpperCase()}`
      : `${input.heroMetric.toUpperCase()} ${input.heroLabel.toUpperCase()}`
    ctx.fillText(truncateText(ctx, leftText, 640), 62, size - 68)
    if (top1Item) {
      ctx.textAlign = "right"
      ctx.font = `italic 600 18px ${FONT_SERIF}`
      ctx.fillStyle = "#52525b"
      ctx.fillText(truncateText(ctx, `#1 ${top1Item.name} · ${top1Item.metricLabel}`, 400), size - 62, size - 68)
    }
  } else if (isVinyl) {
    drawRoundedRect(ctx, 56, size - 96, size - 112, 54, 14)
    ctx.fillStyle = "rgba(232,197,123,0.08)"
    ctx.fill()
    ctx.strokeStyle = "rgba(232,197,123,0.28)"
    ctx.lineWidth = 1.3
    ctx.stroke()
    ctx.textAlign = "left"
    ctx.textBaseline = "middle"
    ctx.font = `700 15px ${FONT_MONO}`
    ctx.fillStyle = "#e8c57b"
    const leftText = input.percentile
      ? `CAT. PB-${input.periodLabel.toUpperCase()} · ${formatPercentileRankTag(input.percentile.percentile).toUpperCase()} ${platformMeta.label.toUpperCase()}`
      : `CAT. PB-${input.periodLabel.toUpperCase()} · ${input.heroMetric.toUpperCase()} ${input.heroLabel.toUpperCase()}`
    ctx.fillText(truncateText(ctx, leftText, 600), 78, size - 69)
    if (top1Item) {
      ctx.textAlign = "right"
      ctx.font = `600 15px ${FONT_MONO}`
      ctx.fillStyle = "#f9f5eb"
      ctx.fillText(truncateText(ctx, `HEAVY ROTATION: ${top1Item.name.toUpperCase()}`, 420), size - 78, size - 69)
    }
  } else if (isAcid) {
    const leftText = input.percentile
      ? `${formatPercentileRankTag(input.percentile.percentile).toUpperCase()} · CERTIFIED OBSESSED`
      : `${input.heroMetric.toUpperCase()} ${input.heroLabel.toUpperCase()}`
    drawBrutalistPill(ctx, 52, size - 96, 420, 50, 12, "#00e5ff", leftText, "#09090b", `900 16px ${FONT_MONO}`, 5)
    if (top1Item) {
      drawBrutalistPill(
        ctx,
        size - 382,
        size - 96,
        330,
        50,
        12,
        "#ffffff",
        `#1 ${top1Item.name.toUpperCase()} · ${top1Item.metricLabel.toUpperCase()}`,
        "#09090b",
        `900 14.5px ${FONT_MONO}`,
        5,
      )
    }
  } else if (input.percentile) {
    const pctText = `${formatPercentileRankTag(input.percentile.percentile).toUpperCase()} · ${input.percentile.headline}`
    ctx.font = `600 17px ${FONT_SANS}`
    const safePct = truncateText(ctx, pctText, size - 160)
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

  drawPreviewWatermark(ctx, size, size, input.previewWatermark, isPaper)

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

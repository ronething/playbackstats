import { encode as encodeQr } from "uqr"

import { isTrustedAppleArtworkUrl, loadAppleMusicArtworkBitmap } from "./apple-music-artwork.ts"
import { extractSpotifyTrackId, loadSpotifyArtworkBitmap } from "./spotify-artwork.ts"
import { getYoutubeThumbnailUrl } from "./youtube-thumbnails.ts"

export type ShareCardPlatform = "youtube" | "youtube-music" | "spotify" | "tiktok" | "apple-music" | "netflix"
export type ShareCardTemplate = "poster" | "ticket" | "editorial" | "receipt"
export type ShareCardAspect = "4:5" | "9:16"
export type ShareCardTopCount = 5 | 3 | 0
export type BuiltInArtworkId =
  | "yt-night-owl"
  | "yt-cinema-prism"
  | "sp-evening-vinyl"
  | "sp-midnight-audio"
export type ShareCardArtworkId = BuiltInArtworkId | "collage" | "custom"

export interface ShareCardArtwork {
  id: BuiltInArtworkId
  label: string
  platform: ShareCardPlatform
  src: string
}

export const SHARE_CARD_ARTWORKS: readonly ShareCardArtwork[] = [
  {
    id: "yt-night-owl",
    label: "Midnight Window",
    platform: "youtube",
    src: "/share-art/yt-night-owl.webp",
  },
  {
    id: "yt-cinema-prism",
    label: "Cinema Prism",
    platform: "youtube",
    src: "/share-art/yt-cinema-prism.webp",
  },
  {
    id: "sp-evening-vinyl",
    label: "Emerald Vinyl",
    platform: "spotify",
    src: "/share-art/sp-evening-vinyl.webp",
  },
  {
    id: "sp-midnight-audio",
    label: "Midnight Studio",
    platform: "spotify",
    src: "/share-art/sp-midnight-audio.webp",
  },
] as const

export interface ShareCardOptions {
  template: ShareCardTemplate
  aspect: ShareCardAspect
  artworkId: ShareCardArtworkId
  topCount: ShareCardTopCount
  showRhythm: boolean
  showRepeat: boolean
  brightness: number
  blur?: number
  signature: string
  customImage?: HTMLImageElement | null
  hideWatermark?: boolean
  roastVerdict?: string
  previewWatermark?: boolean
}

export interface ShareCardPalette {
  accent: string
  accentLight: string
  accentMid: string
  accentSoft: string
  accentBorder: string
  bgBase: string
  logoRing: string
  avatarFirstText: string
  avatarTints: readonly string[]
  barShades: readonly string[]
}

export interface ShareCardRankedItem {
  name: string
  value: number
  metricLabel: string
}

export interface ShareCardRepeatItem {
  eyebrow: string
  countLabel: string
  title: string
  subtitle?: string
}

export interface ShareCardModel {
  platform: ShareCardPlatform
  palette: ShareCardPalette
  defaultArtworkId: BuiltInArtworkId
  editionLabel: string
  periodBadge: string
  dateRange: string
  eyebrow: string
  heroValue: string
  heroCaption: string
  serial: string
  subStats: readonly { val: string; unit: string }[]
  archetypeTitle: string
  archetypeDetail: string
  traits: readonly string[]
  dnaTitle: string
  hourly: readonly number[]
  peakHourIndex: number
  peakHourLabel: string
  topTitle: string
  topEmptyLabel: string
  topItems: readonly ShareCardRankedItem[]
  collageVideoUrls?: readonly string[]
  repeatItem: ShareCardRepeatItem | null
  rhythm: readonly { label: string; value: string }[]
  footerUrl: string
}

export interface GeneratedShareCard {
  blob: Blob
  previewUrl: string
  width: number
  height: number
}

const FONT_SANS = '"Geist", ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif'
const FONT_MONO = '"Geist Mono", ui-monospace, "SFMono-Regular", Consolas, monospace'

const imageCache = new Map<string, Promise<HTMLImageElement | null>>()
let grainCanvasCache: HTMLCanvasElement | null = null

export function getShareCardDimensions(aspect: ShareCardAspect): { width: number; height: number } {
  return aspect === "9:16"
    ? { width: 1080, height: 1920 }
    : { width: 1080, height: 1350 }
}

export function getDefaultShareCardOptions(defaultArtworkId: BuiltInArtworkId): ShareCardOptions {
  return {
    template: "poster",
    aspect: "4:5",
    artworkId: defaultArtworkId,
    topCount: 5,
    showRhythm: true,
    showRepeat: true,
    brightness: 100,
    blur: 0,
    signature: "",
    customImage: null,
  }
}

export function isFreeShareCardConfig(
  platform: ShareCardPlatform,
  options: Pick<ShareCardOptions, "template" | "artworkId" | "hideWatermark">,
): boolean {
  if (options.template !== "poster") return false
  if (options.hideWatermark) return false
  if (options.artworkId === "custom" || options.artworkId === "collage") return false
  const art = SHARE_CARD_ARTWORKS.find((item) => item.id === options.artworkId)
  if (!art) return false
  if (platform === "tiktok" || platform === "youtube-music" || platform === "netflix") return art.platform === "youtube"
  if (platform === "apple-music") return art.platform === "spotify"
  return art.platform === platform
}

const remoteThumbCache = new Map<string, Promise<HTMLImageElement | null>>()

function loadRemoteThumbnail(rawUrl: string): Promise<HTMLImageElement | null> {
  if (typeof window === "undefined") return Promise.resolve(null)
  if (extractSpotifyTrackId(rawUrl)) {
    return loadSpotifyArtworkBitmap(rawUrl, 4500)
  }
  if (isTrustedAppleArtworkUrl(rawUrl)) {
    return loadAppleMusicArtworkBitmap(rawUrl, 4500)
  }
  const thumbUrl = getYoutubeThumbnailUrl(rawUrl, "mqdefault")
  if (!thumbUrl) return Promise.resolve(null)
  const cached = remoteThumbCache.get(thumbUrl)
  if (cached) return cached

  const promise = new Promise<HTMLImageElement | null>((resolve) => {
    const img = new window.Image()
    img.crossOrigin = "anonymous"
    img.decoding = "async"
    const timer = window.setTimeout(() => resolve(null), 3500)
    img.onload = () => {
      window.clearTimeout(timer)
      // Reject YouTube's 120x90 gray placeholder returned for deleted/unavailable videos
      resolve(img.naturalWidth > 160 ? img : null)
    }
    img.onerror = () => {
      window.clearTimeout(timer)
      resolve(null)
    }
    img.src = thumbUrl
  })
  remoteThumbCache.set(thumbUrl, promise)
  return promise
}

async function buildCollageBackdropCanvas(model: ShareCardModel): Promise<HTMLCanvasElement | null> {
  if (typeof document === "undefined") return null
  const W = 1080
  const H = 1350
  const off = document.createElement("canvas")
  off.width = W
  off.height = H
  const ctx = off.getContext("2d")
  if (!ctx) return null

  ctx.fillStyle = model.palette.bgBase
  ctx.fillRect(0, 0, W, H)

  const isSquareArt = model.platform === "spotify" || model.platform === "apple-music"
  const urls = (model.collageVideoUrls ?? []).slice(0, isSquareArt ? 8 : 12)
  const loaded = (await Promise.all(urls.map((u) => loadRemoteThumbnail(u)))).filter(
    (item): item is HTMLImageElement => Boolean(item),
  )

  ctx.save()
  ctx.translate(W / 2, H / 2)
  ctx.rotate(-0.11)

  const cols = isSquareArt ? 4 : 3
  const rows = 5
  const tileW = isSquareArt ? 310 : 410
  const tileH = isSquareArt ? 310 : 232
  const gap = isSquareArt ? 20 : 18
  const gridW = cols * tileW + (cols - 1) * gap
  const gridH = rows * tileH + (rows - 1) * gap
  const startX = -gridW / 2
  const startY = -gridH / 2

  for (let r = 0; r < rows; r += 1) {
    const rowShift = r % 2 === 1 ? -70 : 30
    for (let c = 0; c < cols; c += 1) {
      const idx = r * cols + c
      const tx = startX + c * (tileW + gap) + rowShift
      const ty = startY + r * (tileH + gap)

      ctx.save()
      roundRect(ctx, tx, ty, tileW, tileH, 20)
      ctx.clip()

      if (loaded.length > 0) {
        const thumb = loaded[idx % loaded.length]
        ctx.drawImage(thumb, tx, ty, tileW, tileH)
        ctx.fillStyle = "rgba(8, 8, 12, 0.24)"
        ctx.fillRect(tx, ty, tileW, tileH)
      } else {
        const item = model.topItems[idx % Math.max(1, model.topItems.length)]
        const grad = ctx.createLinearGradient(tx, ty, tx + tileW, ty + tileH)
        grad.addColorStop(0, idx % 2 === 0 ? `${model.palette.accent}55` : "#18181b")
        grad.addColorStop(1, "#09090b")
        ctx.fillStyle = grad
        ctx.fillRect(tx, ty, tileW, tileH)
        if (item) {
          ctx.fillStyle = "rgba(255,255,255,0.22)"
          setFont(ctx, 800, 56, FONT_MONO)
          ctx.fillText(`#${String((idx % model.topItems.length) + 1).padStart(2, "0")}`, tx + 26, ty + 82)
          ctx.fillStyle = "rgba(255,255,255,0.85)"
          setFont(ctx, 700, 26, FONT_SANS)
          ctx.fillText(truncateText(ctx, item.name, tileW - 52), tx + 26, ty + 148)
          ctx.fillStyle = model.palette.accentLight
          setFont(ctx, 600, 18, FONT_MONO)
          ctx.fillText(item.metricLabel, tx + 26, ty + 184)
        }
      }
      ctx.restore()

      roundRect(ctx, tx, ty, tileW, tileH, 20)
      ctx.strokeStyle = "rgba(255, 255, 255, 0.14)"
      ctx.lineWidth = 2
      ctx.stroke()
    }
  }
  ctx.restore()

  const vignette = ctx.createRadialGradient(W / 2, H * 0.36, 80, W / 2, H * 0.5, H * 0.8)
  vignette.addColorStop(0, "rgba(8, 8, 12, 0.08)")
  vignette.addColorStop(1, "rgba(8, 8, 12, 0.72)")
  ctx.fillStyle = vignette
  ctx.fillRect(0, 0, W, H)

  return off
}

export function loadLocalImage(src: string): Promise<HTMLImageElement | null> {
  if (typeof window === "undefined") return Promise.resolve(null)
  const cached = imageCache.get(src)
  if (cached) return cached

  const promise = new Promise<HTMLImageElement | null>((resolve) => {
    const img = new window.Image()
    img.decoding = "async"
    img.onload = () => resolve(img)
    img.onerror = () => resolve(null)
    img.src = src
  })
  imageCache.set(src, promise)
  return promise
}

export function loadUserPhotoFile(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file)
    const img = new window.Image()
    img.onload = () => {
      URL.revokeObjectURL(objectUrl)
      resolve(img)
    }
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl)
      reject(new Error("Could not read the selected image."))
    }
    img.src = objectUrl
  })
}

function setFont(
  ctx: CanvasRenderingContext2D,
  weight: number,
  size: number,
  family = FONT_SANS,
): void {
  ctx.font = `${weight} ${size}px ${family}`
}

function setLetterSpacing(ctx: CanvasRenderingContext2D, value: string): void {
  if ("letterSpacing" in ctx) {
    ;(ctx as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = value
  }
}

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  const rr = Math.min(r, w / 2, h / 2)
  ctx.beginPath()
  ctx.moveTo(x + rr, y)
  ctx.arcTo(x + w, y, x + w, y + h, rr)
  ctx.arcTo(x + w, y + h, x, y + h, rr)
  ctx.arcTo(x, y + h, x, y, rr)
  ctx.arcTo(x, y, x + w, y, rr)
  ctx.closePath()
}

function truncateText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string {
  if (ctx.measureText(text).width <= maxWidth) return text
  let out = text
  while (out.length > 1 && ctx.measureText(`${out}…`).width > maxWidth) {
    out = out.slice(0, -1)
  }
  return `${out.trimEnd()}…`
}

function fitText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  initialSize: number,
  minSize: number,
  weight = 800,
  family = FONT_SANS,
): void {
  let size = initialSize
  setFont(ctx, weight, size, family)
  while (size > minSize && ctx.measureText(text).width > maxWidth) {
    size -= 2
    setFont(ctx, weight, size, family)
  }
}

function getInitials(name: string): string {
  const cleaned = name.replace(/[^\p{L}\p{N}\s]/gu, " ").trim()
  const words = cleaned.split(/\s+/).filter(Boolean)
  if (words.length === 0) return name.trim().slice(0, 2).toUpperCase() || "•"
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase()
  return `${words[0][0]}${words[1][0]}`.toUpperCase()
}

type BackdropDrawable = HTMLImageElement | HTMLCanvasElement

function drawCoverImage(
  ctx: CanvasRenderingContext2D,
  img: BackdropDrawable | null,
  x: number,
  y: number,
  w: number,
  h: number,
  focalY: number,
  brightness: number,
  fallbackAccent: string,
  blurPx = 0,
): void {
  if (!img || img.width === 0 || img.height === 0) {
    const fallback = ctx.createRadialGradient(x + w * 0.65, y + h * 0.3, 20, x + w * 0.65, y + h * 0.3, Math.max(w, h) * 0.75)
    fallback.addColorStop(0, `${fallbackAccent}55`)
    fallback.addColorStop(1, "#09090b")
    ctx.fillStyle = fallback
    ctx.fillRect(x, y, w, h)
    return
  }

  const imgRatio = img.width / img.height
  const boxRatio = w / h
  let sx = 0
  let sy = 0
  let sw = img.width
  let sh = img.height
  if (imgRatio > boxRatio) {
    sw = img.height * boxRatio
    sx = (img.width - sw) / 2
  } else {
    sh = img.width / boxRatio
    sy = (img.height - sh) * focalY
  }

  ctx.save()
  const filters: string[] = []
  if (brightness !== 100) filters.push(`brightness(${brightness}%)`)
  if (blurPx > 0) filters.push(`blur(${blurPx}px)`)
  if (filters.length > 0 && "filter" in ctx) {
    ctx.filter = filters.join(" ")
  }
  const bleed = blurPx > 0 ? Math.ceil(blurPx * 2) : 0
  ctx.drawImage(img, sx, sy, sw, sh, x - bleed, y - bleed, w + bleed * 2, h + bleed * 2)
  ctx.restore()
}

function drawCompactQrBadge(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  boxSize: number,
  url: string,
): void {
  const qr = encodeQr(url, { ecc: "L", border: 0 })
  const moduleCount = qr.size
  const minQuiet = 6
  const cell = Math.max(1, Math.floor((boxSize - minQuiet * 2) / moduleCount))
  const matrixPx = cell * moduleCount
  const originX = Math.round(x + (boxSize - matrixPx) / 2)
  const originY = Math.round(y + (boxSize - matrixPx) / 2)

  ctx.save()
  roundRect(ctx, x, y, boxSize, boxSize, 12)
  ctx.fillStyle = "#f4f4f5"
  ctx.fill()
  ctx.fillStyle = "#09090b"
  for (let row = 0; row < moduleCount; row += 1) {
    const line = qr.data[row]
    for (let col = 0; col < moduleCount; col += 1) {
      if (line[col]) {
        ctx.fillRect(originX + col * cell, originY + row * cell, cell, cell)
      }
    }
  }
  ctx.restore()
}

function drawBrandBadgeWatermark(
  ctx: CanvasRenderingContext2D,
  rightX: number,
  centerY: number,
  urlText: string,
  accentColor: string,
): number {
  ctx.save()
  const label = `MADE AT ${urlText.toUpperCase()}`
  setFont(ctx, 700, 14.5, FONT_MONO)
  setLetterSpacing(ctx, "0.6px")
  const textW = ctx.measureText(label).width
  const pillH = 38
  const pillW = Math.round(textW + 52)
  const px = rightX - pillW
  const py = Math.round(centerY - pillH / 2)

  roundRect(ctx, px, py, pillW, pillH, 19)
  ctx.fillStyle = "rgba(9, 9, 12, 0.88)"
  ctx.fill()
  ctx.strokeStyle = accentColor
  ctx.lineWidth = 1.6
  ctx.stroke()

  const dotX = px + 21
  const dotY = py + pillH / 2
  ctx.beginPath()
  ctx.arc(dotX, dotY, 9, 0, Math.PI * 2)
  ctx.fillStyle = accentColor
  ctx.fill()

  ctx.beginPath()
  ctx.moveTo(dotX - 2.5, dotY - 4.2)
  ctx.lineTo(dotX - 2.5, dotY + 4.2)
  ctx.lineTo(dotX + 4.5, dotY)
  ctx.closePath()
  ctx.fillStyle = "#09090b"
  ctx.fill()

  ctx.fillStyle = "#ffffff"
  ctx.textAlign = "left"
  ctx.fillText(label, px + 37, py + 24)
  setLetterSpacing(ctx, "0px")
  ctx.restore()
  return pillW
}

function drawGrain(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  if (typeof document === "undefined") return
  if (!grainCanvasCache) {
    const off = document.createElement("canvas")
    off.width = 160
    off.height = 160
    const octx = off.getContext("2d")
    if (octx) {
      const data = octx.createImageData(160, 160)
      let seed = 4219
      const rand = () => {
        seed = (seed * 16807) % 2147483647
        return (seed - 1) / 2147483646
      }
      for (let i = 0; i < data.data.length; i += 4) {
        const v = rand() > 0.5 ? 255 : 0
        data.data[i] = v
        data.data[i + 1] = v
        data.data[i + 2] = v
        data.data[i + 3] = Math.floor(rand() * 10)
      }
      octx.putImageData(data, 0, 0)
      grainCanvasCache = off
    }
  }
  if (!grainCanvasCache) return
  const pattern = ctx.createPattern(grainCanvasCache, "repeat")
  if (pattern) {
    ctx.save()
    ctx.fillStyle = pattern
    ctx.fillRect(0, 0, w, h)
    ctx.restore()
  }
}

function drawLogo(ctx: CanvasRenderingContext2D, x: number, y: number, size: number, ringColor: string): void {
  roundRect(ctx, x, y, size, size, Math.round(size * 0.27))
  ctx.fillStyle = "rgba(11, 13, 20, 0.86)"
  ctx.fill()
  ctx.strokeStyle = "rgba(255, 255, 255, 0.18)"
  ctx.lineWidth = 1.5
  ctx.stroke()

  const cx = x + size / 2
  const cy = y + size / 2
  ctx.beginPath()
  ctx.arc(cx, cy, size * 0.28, 0, Math.PI * 2)
  ctx.strokeStyle = ringColor
  ctx.lineWidth = size * 0.08
  ctx.stroke()

  ctx.beginPath()
  ctx.moveTo(cx - size * 0.08, cy - size * 0.14)
  ctx.lineTo(cx - size * 0.08, cy + size * 0.14)
  ctx.lineTo(cx + size * 0.17, cy)
  ctx.closePath()
  ctx.fillStyle = "#ffffff"
  ctx.fill()
}

function drawInlineSubStats(
  ctx: CanvasRenderingContext2D,
  subStats: readonly { val: string; unit: string }[],
  x: number,
  y: number,
): void {
  let curX = x
  subStats.forEach((item, idx) => {
    if (idx > 0) {
      ctx.fillStyle = "rgba(255, 255, 255, 0.22)"
      ctx.fillRect(curX, y - 16, 1.5, 19)
      curX += 18
    }
    setFont(ctx, 700, 19, FONT_MONO)
    ctx.fillStyle = "#ffffff"
    ctx.fillText(item.val, curX, y)
    curX += ctx.measureText(item.val).width + 6

    setFont(ctx, 500, 16, FONT_SANS)
    ctx.fillStyle = "#a1a1aa"
    ctx.fillText(item.unit, curX, y)
    curX += ctx.measureText(item.unit).width + 18
  })
}

function hasHourlySignal(hourly: readonly number[]): boolean {
  return hourly.length === 24 && hourly.some((value) => value > 0)
}

function drawDnaStrip(
  ctx: CanvasRenderingContext2D,
  model: ShareCardModel,
  x: number,
  y: number,
  w: number,
  h: number,
  surfaceAlpha: number,
): void {
  const { palette } = model
  roundRect(ctx, x, y, w, h, 20)
  ctx.fillStyle = `rgba(255, 255, 255, ${surfaceAlpha})`
  ctx.fill()
  ctx.strokeStyle = "rgba(255, 255, 255, 0.09)"
  ctx.lineWidth = 1.2
  ctx.stroke()

  ctx.fillStyle = "#e4e4e7"
  setFont(ctx, 700, 13, FONT_MONO)
  setLetterSpacing(ctx, "1.6px")
  ctx.fillText(model.dnaTitle, x + 22, y + 30)
  setLetterSpacing(ctx, "0px")

  if (model.peakHourLabel !== "—") {
    setFont(ctx, 700, 12.5, FONT_MONO)
    const peakText = `PEAK ${model.peakHourLabel}`
    const pw = ctx.measureText(peakText).width + 22
    roundRect(ctx, x + w - 20 - pw, y + 14, pw, 24, 12)
    ctx.fillStyle = palette.accentSoft
    ctx.fill()
    ctx.strokeStyle = palette.accentBorder
    ctx.lineWidth = 1
    ctx.stroke()
    ctx.fillStyle = palette.accentLight
    ctx.textAlign = "right"
    ctx.fillText(peakText, x + w - 20 - 11, y + 30)
    ctx.textAlign = "left"
  }

  const chartX = x + 24
  const chartW = w - 48
  const chartBottom = y + h - 30
  const maxBarH = h - 76
  const maxVal = Math.max(...model.hourly, 1)
  const slotW = chartW / 24
  const barW = Math.max(8, Math.floor(slotW * 0.56))

  model.hourly.forEach((val, hour) => {
    const ratio = val / maxVal
    const bh = Math.max(6, Math.round(ratio * maxBarH))
    const bx = chartX + hour * slotW + (slotW - barW) / 2
    const by = chartBottom - bh
    const isPeak = hour === model.peakHourIndex && val > 0
    const isHigh = ratio >= 0.65

    if (isPeak) {
      const glow = ctx.createRadialGradient(bx + barW / 2, by + bh / 2, 2, bx + barW / 2, by + bh / 2, 28)
      glow.addColorStop(0, `${palette.accent}70`)
      glow.addColorStop(1, `${palette.accent}00`)
      ctx.fillStyle = glow
      ctx.fillRect(bx - 22, by - 18, barW + 44, bh + 36)
    }

    roundRect(ctx, bx, by, barW, bh, barW / 2)
    if (isPeak) {
      const g = ctx.createLinearGradient(bx, by, bx, chartBottom)
      g.addColorStop(0, "#ffffff")
      g.addColorStop(0.3, palette.accentLight)
      g.addColorStop(1, palette.accent)
      ctx.fillStyle = g
    } else if (isHigh) {
      ctx.fillStyle = `${palette.accentMid}bb`
    } else {
      ctx.fillStyle = `rgba(255, 255, 255, ${(0.12 + ratio * 0.25).toFixed(2)})`
    }
    ctx.fill()
  })

  setFont(ctx, 500, 11.5, FONT_MONO)
  ctx.fillStyle = "#71717a"
  const ticks: readonly { label: string; align: CanvasTextAlign; px: number }[] = [
    { label: "12 AM", align: "left", px: chartX },
    { label: "6 AM", align: "center", px: chartX + 6 * slotW + slotW / 2 },
    { label: "12 PM", align: "center", px: chartX + 12 * slotW + slotW / 2 },
    { label: "6 PM", align: "center", px: chartX + 18 * slotW + slotW / 2 },
    { label: "11 PM", align: "right", px: chartX + chartW },
  ]
  ticks.forEach((t) => {
    ctx.textAlign = t.align
    ctx.fillText(t.label, t.px, y + h - 10)
  })
  ctx.textAlign = "left"
}

function drawTopList(
  ctx: CanvasRenderingContext2D,
  model: ShareCardModel,
  x: number,
  y: number,
  w: number,
  requestedCount: number,
  compact: boolean,
): number {
  const { palette } = model
  const items = model.topItems.slice(0, requestedCount)
  ctx.fillStyle = "#ffffff"
  setFont(ctx, 700, compact ? 20 : 22)
  ctx.fillText(items.length > 0 ? `${model.topTitle} · Top ${items.length}` : model.topTitle, x, y + 20)

  let rowY = y + 34
  if (items.length === 0) {
    const emptyH = 82
    roundRect(ctx, x, rowY, w, emptyH, 16)
    ctx.fillStyle = "rgba(255, 255, 255, 0.035)"
    ctx.fill()
    ctx.fillStyle = "#a1a1aa"
    setFont(ctx, 500, 18)
    ctx.fillText(model.topEmptyLabel, x + 22, rowY + 48)
    return 34 + emptyH
  }

  const maxVal = Math.max(items[0].value, 0.1)
  const firstH = compact ? 64 : 70
  const otherH = compact ? 52 : 56
  const gap = compact ? 7 : 8

  items.forEach((item, idx) => {
    const isFirst = idx === 0
    const rh = isFirst ? firstH : otherH
    roundRect(ctx, x, rowY, w, rh, isFirst ? 17 : 14)
    if (isFirst) {
      const g = ctx.createLinearGradient(x, rowY, x + w, rowY)
      g.addColorStop(0, palette.accentSoft)
      g.addColorStop(1, "rgba(255, 255, 255, 0.035)")
      ctx.fillStyle = g
      ctx.fill()
      ctx.strokeStyle = palette.accentBorder
      ctx.lineWidth = 1.25
      ctx.stroke()
    } else {
      ctx.fillStyle = "rgba(255, 255, 255, 0.032)"
      ctx.fill()
      ctx.strokeStyle = "rgba(255, 255, 255, 0.06)"
      ctx.lineWidth = 1
      ctx.stroke()
    }

    const cy = rowY + rh / 2
    ctx.fillStyle = isFirst ? palette.accentLight : "#71717a"
    setFont(ctx, 700, isFirst ? 17 : 14.5, FONT_MONO)
    ctx.fillText(String(idx + 1).padStart(2, "0"), x + 16, cy + 5)

    const avSize = isFirst ? 38 : 32
    const avX = x + 50
    roundRect(ctx, avX, cy - avSize / 2, avSize, avSize, isFirst ? 11 : 9)
    ctx.fillStyle = isFirst ? palette.accent : palette.avatarTints[idx % palette.avatarTints.length]
    ctx.fill()
    ctx.fillStyle = isFirst ? palette.avatarFirstText : "#f4f4f5"
    setFont(ctx, 800, isFirst ? 14 : 12, FONT_MONO)
    ctx.textAlign = "center"
    ctx.fillText(getInitials(item.name), avX + avSize / 2, cy + 5)
    ctx.textAlign = "left"

    const tx = avX + avSize + 14
    const textY = isFirst ? rowY + 29 : rowY + 24

    ctx.textAlign = "right"
    setFont(ctx, 600, isFirst ? 16 : 14.5, FONT_MONO)
    const metricW = ctx.measureText(item.metricLabel).width
    ctx.fillStyle = isFirst ? "#ffffff" : "#a1a1aa"
    ctx.fillText(item.metricLabel, x + w - 16, textY)
    ctx.textAlign = "left"

    setFont(ctx, isFirst ? 700 : 600, isFirst ? 22 : 18.5, FONT_SANS)
    ctx.fillStyle = isFirst ? "#ffffff" : "#e4e4e7"
    const nameMaxW = Math.max(120, w - (tx - x) - metricW - 32)
    ctx.fillText(truncateText(ctx, item.name, nameMaxW), tx, textY)

    const barY = isFirst ? rowY + 45 : rowY + 37
    const barW = w - (tx - x) - 16
    const barH = isFirst ? 7.5 : 5.5
    roundRect(ctx, tx, barY, barW, barH, barH / 2)
    ctx.fillStyle = "rgba(255, 255, 255, 0.08)"
    ctx.fill()

    const fillW = Math.max(20, Math.round((item.value / maxVal) * barW))
    roundRect(ctx, tx, barY, fillW, barH, barH / 2)
    if (isFirst) {
      const fg = ctx.createLinearGradient(tx, barY, tx + fillW, barY)
      fg.addColorStop(0, palette.accent)
      fg.addColorStop(1, palette.accentLight)
      ctx.fillStyle = fg
    } else {
      ctx.fillStyle = palette.barShades[Math.min(idx, palette.barShades.length - 1)]
    }
    ctx.fill()

    rowY += rh + gap
  })

  return rowY - y
}

function drawRepeatAndRhythmBento(
  ctx: CanvasRenderingContext2D,
  model: ShareCardModel,
  x: number,
  y: number,
  w: number,
  showRepeat: boolean,
): void {
  const { palette, repeatItem } = model
  if (showRepeat && repeatItem) {
    const h = 110
    const repW = Math.round(w * 0.55)
    const ryX = x + repW + 14
    const ryW = w - repW - 14

    roundRect(ctx, x, y, repW, h, 20)
    ctx.fillStyle = "rgba(255, 255, 255, 0.04)"
    ctx.fill()
    ctx.strokeStyle = "rgba(255, 255, 255, 0.09)"
    ctx.lineWidth = 1.2
    ctx.stroke()

    ctx.fillStyle = palette.accentLight
    setFont(ctx, 700, 12, FONT_MONO)
    setLetterSpacing(ctx, "1.4px")
    ctx.fillText(repeatItem.eyebrow, x + 20, y + 29)
    setLetterSpacing(ctx, "0px")

    setFont(ctx, 700, 12, FONT_MONO)
    const cw = ctx.measureText(repeatItem.countLabel).width + 18
    roundRect(ctx, x + repW - 18 - cw, y + 14, cw, 22, 11)
    ctx.fillStyle = palette.accentSoft
    ctx.fill()
    ctx.fillStyle = palette.accentLight
    ctx.textAlign = "right"
    ctx.fillText(repeatItem.countLabel, x + repW - 18 - 9, y + 29)
    ctx.textAlign = "left"

    setFont(ctx, 700, 20, FONT_SANS)
    ctx.fillStyle = "#ffffff"
    ctx.fillText(truncateText(ctx, repeatItem.title, repW - 40), x + 20, y + 63)

    if (repeatItem.subtitle) {
      setFont(ctx, 500, 15, FONT_SANS)
      ctx.fillStyle = "#8b8b96"
      ctx.fillText(truncateText(ctx, repeatItem.subtitle, repW - 40), x + 20, y + 89)
    }

    roundRect(ctx, ryX, y, ryW, h, 20)
    ctx.fillStyle = "rgba(255, 255, 255, 0.04)"
    ctx.fill()
    ctx.strokeStyle = "rgba(255, 255, 255, 0.09)"
    ctx.stroke()

    const cellW = ryW / model.rhythm.length
    model.rhythm.forEach((cell, i) => {
      const cx = ryX + i * cellW
      if (i > 0) {
        ctx.fillStyle = "rgba(255, 255, 255, 0.08)"
        ctx.fillRect(cx, y + 20, 1, h - 40)
      }
      ctx.textAlign = "center"
      ctx.fillStyle = "#71717a"
      setFont(ctx, 600, 11, FONT_MONO)
      ctx.fillText(cell.label, cx + cellW / 2, y + 39)
      fitText(ctx, cell.value, cellW - 16, 25, 18, 700, FONT_SANS)
      ctx.fillStyle = "#ffffff"
      ctx.fillText(cell.value, cx + cellW / 2, y + 79)
    })
    ctx.textAlign = "left"
    return
  }

  const h = 84
  roundRect(ctx, x, y, w, h, 20)
  ctx.fillStyle = "rgba(255, 255, 255, 0.04)"
  ctx.fill()
  ctx.strokeStyle = "rgba(255, 255, 255, 0.09)"
  ctx.stroke()
  const cellW = w / model.rhythm.length
  model.rhythm.forEach((cell, i) => {
    const cx = x + i * cellW
    if (i > 0) {
      ctx.fillStyle = "rgba(255, 255, 255, 0.08)"
      ctx.fillRect(cx, y + 18, 1, h - 36)
    }
    ctx.textAlign = "center"
    ctx.fillStyle = "#71717a"
    setFont(ctx, 600, 12, FONT_MONO)
    ctx.fillText(cell.label, cx + cellW / 2, y + 32)
    fitText(ctx, cell.value, cellW - 24, 26, 20, 700, FONT_SANS)
    ctx.fillStyle = "#ffffff"
    ctx.fillText(cell.value, cx + cellW / 2, y + 65)
  })
  ctx.textAlign = "left"
}

function drawBarcode(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  seedStr: string,
  alpha: number,
): void {
  let seed = 17
  for (let i = 0; i < seedStr.length; i += 1) {
    seed = (seed * 31 + seedStr.charCodeAt(i)) % 999983
  }
  const rand = () => {
    seed = (seed * 16807) % 2147483647
    return (seed - 1) / 2147483646
  }
  ctx.fillStyle = `rgba(255, 255, 255, ${alpha})`
  let cur = x
  const widths = [2, 3, 5, 7]
  const gaps = [2, 3, 4]
  while (cur < x + w - 4) {
    const bw = widths[Math.floor(rand() * widths.length)]
    const gap = gaps[Math.floor(rand() * gaps.length)]
    if (cur + bw > x + w) break
    ctx.fillRect(cur, y, bw, h)
    cur += bw + gap
  }
}

function renderPosterTemplate(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  model: ShareCardModel,
  img: BackdropDrawable | null,
  opts: ShareCardOptions,
): void {
  const { palette } = model
  ctx.fillStyle = palette.bgBase
  ctx.fillRect(0, 0, W, H)

  const showDna = opts.showRhythm && hasHourlySignal(model.hourly)
  const showRepeat = opts.showRepeat && Boolean(model.repeatItem)
  const visibleTopCount = opts.topCount > 0 ? Math.min(opts.topCount, model.topItems.length) : 0
  const showTopSection = opts.topCount > 0

  const hasQrFooter = !opts.hideWatermark && model.platform === "tiktok" && opts.aspect === "9:16"
  const footerH = hasQrFooter ? 126 : 74
  const bentoH = showRepeat ? 110 : 84
  const topH = !showTopSection ? 0 : visibleTopCount > 0 ? 34 + 70 + (visibleTopCount - 1) * 64 : 116
  const dnaH = showDna ? 142 : 0
  const heroH = 196

  let stackH = footerH + 18 + bentoH
  if (topH > 0) stackH += topH + 18
  if (dnaH > 0) stackH += dnaH + 18
  stackH += heroH + 18

  const contentStartY = Math.max(290, H - stackH - 36)
  const artBottomY = Math.min(H, contentStartY + 250)

  ctx.save()
  roundRect(ctx, 26, 26, W - 52, H - 52, 34)
  ctx.clip()

  drawCoverImage(ctx, img, 26, 26, W - 52, artBottomY - 26, 0.3, opts.brightness, palette.accent, opts.blur ?? 0)

  const veil = ctx.createLinearGradient(0, 26, 0, artBottomY + 10)
  veil.addColorStop(0, "rgba(8, 8, 10, 0.52)")
  veil.addColorStop(0.24, "rgba(8, 8, 10, 0.06)")
  veil.addColorStop(0.56, "rgba(8, 8, 10, 0.34)")
  veil.addColorStop(0.84, `${palette.bgBase}ee`)
  veil.addColorStop(1, palette.bgBase)
  ctx.fillStyle = veil
  ctx.fillRect(26, 26, W - 52, artBottomY)

  const glow = ctx.createRadialGradient(W * 0.85, H * 0.88, 20, W * 0.85, H * 0.88, 520)
  glow.addColorStop(0, `${palette.accent}22`)
  glow.addColorStop(1, "rgba(0, 0, 0, 0)")
  ctx.fillStyle = glow
  ctx.fillRect(0, H * 0.4, W, H * 0.6)

  drawGrain(ctx, W, H)
  ctx.restore()

  roundRect(ctx, 26, 26, W - 52, H - 52, 34)
  ctx.strokeStyle = "rgba(255, 255, 255, 0.12)"
  ctx.lineWidth = 1.5
  ctx.stroke()

  const cleanSig = opts.signature.trim().slice(0, 24)
  if (opts.hideWatermark) {
    ctx.fillStyle = "#ffffff"
    setFont(ctx, 700, 21)
    ctx.fillText(cleanSig || model.eyebrow, 62, 79)
    setFont(ctx, 700, 11.5, FONT_MONO)
    setLetterSpacing(ctx, "1.4px")
    ctx.fillStyle = palette.accentLight
    ctx.fillText(model.editionLabel, 62, 98)
    setLetterSpacing(ctx, "0px")
  } else {
    drawLogo(ctx, 60, 58, 44, palette.logoRing)
    ctx.fillStyle = "#ffffff"
    setFont(ctx, 700, 20)
    ctx.fillText("Playback Stats", 118, 79)
    setFont(ctx, 700, 11.5, FONT_MONO)
    setLetterSpacing(ctx, "1.4px")
    ctx.fillStyle = palette.accentLight
    ctx.fillText(model.editionLabel, 118, 98)
    setLetterSpacing(ctx, "0px")
  }

  setFont(ctx, 700, 13.5, FONT_MONO)
  const periodLabel = `${model.periodBadge} · ${model.dateRange}`
  const pW = Math.min(460, ctx.measureText(periodLabel).width + 30)
  roundRect(ctx, W - 60 - pW, 62, pW, 36, 18)
  ctx.fillStyle = "rgba(9, 9, 11, 0.56)"
  ctx.fill()
  ctx.strokeStyle = "rgba(255, 255, 255, 0.18)"
  ctx.lineWidth = 1.2
  ctx.stroke()
  ctx.fillStyle = "#f4f4f5"
  ctx.textAlign = "right"
  ctx.fillText(truncateText(ctx, periodLabel, pW - 24), W - 60 - 15, 85)
  ctx.textAlign = "left"

  let y = contentStartY

  setFont(ctx, 700, 13, FONT_MONO)
  setLetterSpacing(ctx, "1.6px")
  const archPill = `✦  ${model.archetypeTitle.toUpperCase()}  ·  ${model.archetypeDetail.toUpperCase()}`
  const apW = Math.min(952, ctx.measureText(archPill).width + 34)
  roundRect(ctx, 62, y, apW, 34, 17)
  ctx.fillStyle = "rgba(9, 9, 11, 0.68)"
  ctx.fill()
  ctx.strokeStyle = palette.accentBorder
  ctx.lineWidth = 1.25
  ctx.stroke()
  ctx.fillStyle = palette.accentLight
  ctx.fillText(truncateText(ctx, archPill, apW - 28), 79, y + 22)
  setLetterSpacing(ctx, "0px")

  ctx.save()
  setLetterSpacing(ctx, "-4px")
  fitText(ctx, model.heroValue, 620, 114, 76, 800, FONT_SANS)
  ctx.fillStyle = "#ffffff"
  ctx.shadowColor = "rgba(0, 0, 0, 0.45)"
  ctx.shadowBlur = 24
  ctx.fillText(model.heroValue, 58, y + 132)
  ctx.restore()

  ctx.fillStyle = "#d4d4d8"
  setFont(ctx, 500, 22)
  ctx.fillText(model.heroCaption, 64, y + 168)

  let ty = y + 66
  model.traits.slice(0, 2).forEach((trait) => {
    setFont(ctx, 600, 14, FONT_SANS)
    const tw = Math.min(260, ctx.measureText(trait).width + 30)
    roundRect(ctx, W - 62 - tw, ty, tw, 32, 16)
    ctx.fillStyle = "rgba(255, 255, 255, 0.08)"
    ctx.fill()
    ctx.strokeStyle = "rgba(255, 255, 255, 0.14)"
    ctx.lineWidth = 1
    ctx.stroke()
    ctx.fillStyle = "#f4f4f5"
    ctx.textAlign = "right"
    ctx.fillText(truncateText(ctx, trait, tw - 24), W - 62 - 15, ty + 21)
    ctx.textAlign = "left"
    ty += 42
  })

  drawInlineSubStats(ctx, model.subStats, 64, y + 206)
  y += heroH + 34

  if (showDna) {
    drawDnaStrip(ctx, model, 62, y, W - 124, 142, 0.036)
    y += 142 + 18
  }

  if (showTopSection) {
    const usedH = drawTopList(ctx, model, 62, y, W - 124, opts.topCount, false)
    y += usedH + 14
  }

  drawRepeatAndRhythmBento(ctx, model, 62, y, W - 124, showRepeat)

  if (opts.hideWatermark) {
    const fy = H - 58
    ctx.fillStyle = "rgba(255, 255, 255, 0.08)"
    ctx.fillRect(62, fy - 34, W - 124, 1)
    ctx.fillStyle = "#a1a1aa"
    setFont(ctx, 600, 15, FONT_MONO)
    ctx.fillText(cleanSig ? `${cleanSig}  ·  ${model.dateRange}` : model.dateRange, 62, fy)
    drawBarcode(ctx, W - 62 - 118, fy - 17, 118, 20, `${model.serial}${cleanSig}`, 0.28)
  } else if (hasQrFooter) {
    const qrSize = 86
    const qrX = W - 62 - qrSize
    const qrY = H - 38 - qrSize
    ctx.fillStyle = "rgba(255, 255, 255, 0.09)"
    ctx.fillRect(62, qrY - 18, W - 124, 1)
    drawCompactQrBadge(ctx, qrX, qrY, qrSize, "https://playbackstats.com/tiktok?r=qr")

    ctx.fillStyle = "#f4f4f5"
    setFont(ctx, 700, 16, FONT_MONO)
    ctx.fillText("SCAN TO DECODE YOUR TIKTOK", 62, qrY + 28)

    ctx.fillStyle = palette.accentLight
    setFont(ctx, 700, 15, FONT_MONO)
    ctx.fillText(`MAKE YOURS FREE · ${model.footerUrl.toUpperCase()}`, 62, qrY + 54)

    ctx.fillStyle = "#a1a1aa"
    setFont(ctx, 600, 13.5, FONT_MONO)
    const leftNote = cleanSig ? `${cleanSig}  ·  100% BROWSER-LOCAL` : `NO. ${model.serial}  ·  100% BROWSER-LOCAL`
    ctx.fillText(truncateText(ctx, leftNote, qrX - 84), 62, qrY + 78)
  } else {
    const fy = H - 58
    ctx.fillStyle = "rgba(255, 255, 255, 0.08)"
    ctx.fillRect(62, fy - 34, W - 124, 1)
    const badgeW = drawBrandBadgeWatermark(ctx, W - 58, fy - 6, model.footerUrl, palette.accent)
    ctx.fillStyle = "#a1a1aa"
    setFont(ctx, 600, 15, FONT_MONO)
    const leftNote = cleanSig ? `${cleanSig}  ·  100% LOCAL` : `NO. ${model.serial}  ·  100% LOCAL`
    ctx.fillText(truncateText(ctx, leftNote, W - 130 - badgeW), 62, fy)
  }
}

function renderTicketTemplate(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  model: ShareCardModel,
  img: BackdropDrawable | null,
  opts: ShareCardOptions,
): void {
  const { palette } = model
  ctx.fillStyle = "#050507"
  ctx.fillRect(0, 0, W, H)

  const bgGlow = ctx.createRadialGradient(W * 0.5, H * 0.25, 20, W * 0.5, H * 0.25, 760)
  bgGlow.addColorStop(0, `${palette.accent}28`)
  bgGlow.addColorStop(1, "rgba(0, 0, 0, 0)")
  ctx.fillStyle = bgGlow
  ctx.fillRect(0, 0, W, H)

  const px = 54
  const py = 46
  const pw = W - 108
  const ph = H - 92

  const showDna = opts.showRhythm && hasHourlySignal(model.hourly)
  const showRepeat = opts.showRepeat && Boolean(model.repeatItem)
  const visibleTopCount = opts.topCount > 0 ? Math.min(opts.topCount, model.topItems.length) : 0
  const showTopSection = opts.topCount > 0

  const barcodeZoneH = 104
  const repeatH = showRepeat ? 92 : 0
  const topH = !showTopSection ? 0 : visibleTopCount > 0 ? 34 + 64 + (visibleTopCount - 1) * 59 : 116
  const dnaH = showDna ? 126 : 0
  const statsBarH = 74

  let bottomStubH = 26 + statsBarH + 16 + barcodeZoneH + 18
  if (dnaH > 0) bottomStubH += dnaH + 14
  if (topH > 0) bottomStubH += topH + 12
  if (repeatH > 0) bottomStubH += repeatH + 14

  const tearY = Math.max(py + 390, py + ph - bottomStubH)

  const traceTicketPath = () => {
    const r = 34
    const nr = 24
    ctx.beginPath()
    ctx.moveTo(px + r, py)
    ctx.lineTo(px + pw - r, py)
    ctx.quadraticCurveTo(px + pw, py, px + pw, py + r)
    ctx.lineTo(px + pw, tearY - nr)
    ctx.arc(px + pw, tearY, nr, -Math.PI / 2, Math.PI / 2, true)
    ctx.lineTo(px + pw, py + ph - r)
    ctx.quadraticCurveTo(px + pw, py + ph, px + pw - r, py + ph)
    ctx.lineTo(px + r, py + ph)
    ctx.quadraticCurveTo(px, py + ph, px, py + ph - r)
    ctx.lineTo(px, tearY + nr)
    ctx.arc(px, tearY, nr, Math.PI / 2, -Math.PI / 2, true)
    ctx.lineTo(px, py + r)
    ctx.quadraticCurveTo(px, py, px + r, py)
    ctx.closePath()
  }

  ctx.save()
  traceTicketPath()
  ctx.fillStyle = "#0e0e12"
  ctx.fill()
  ctx.clip()

  const stubH = tearY - py
  drawCoverImage(ctx, img, px, py, pw, stubH, 0.28, opts.brightness, palette.accent, opts.blur ?? 0)

  const stubVeil = ctx.createLinearGradient(0, py, 0, tearY)
  stubVeil.addColorStop(0, "rgba(8, 8, 10, 0.58)")
  stubVeil.addColorStop(0.28, "rgba(8, 8, 10, 0.08)")
  stubVeil.addColorStop(0.62, "rgba(10, 10, 14, 0.48)")
  stubVeil.addColorStop(1, "rgba(14, 14, 18, 0.96)")
  ctx.fillStyle = stubVeil
  ctx.fillRect(px, py, pw, stubH)

  ctx.fillStyle = palette.accent
  ctx.fillRect(px, py, pw, 6)

  drawGrain(ctx, W, H)

  setFont(ctx, 700, 13, FONT_MONO)
  setLetterSpacing(ctx, "2px")
  const admit = `ADMIT ONE  ·  ${model.editionLabel}`
  const aw = ctx.measureText(admit).width + 26
  roundRect(ctx, px + 30, py + 30, aw, 32, 8)
  ctx.fillStyle = "rgba(9, 9, 11, 0.68)"
  ctx.fill()
  ctx.strokeStyle = palette.accentBorder
  ctx.lineWidth = 1.2
  ctx.stroke()
  ctx.fillStyle = palette.accentLight
  ctx.fillText(admit, px + 43, py + 51)
  setLetterSpacing(ctx, "0px")

  ctx.textAlign = "right"
  ctx.fillStyle = "rgba(255, 255, 255, 0.82)"
  setFont(ctx, 600, 14, FONT_MONO)
  ctx.fillText(`NO. ${model.serial}`, px + pw - 30, py + 50)
  ctx.textAlign = "left"

  ctx.fillStyle = palette.accentLight
  setFont(ctx, 700, 14, FONT_MONO)
  setLetterSpacing(ctx, "2px")
  ctx.fillText(`${model.archetypeTitle.toUpperCase()}  ·  ${model.dateRange}`, px + 34, tearY - 134)
  setLetterSpacing(ctx, "0px")

  ctx.save()
  setLetterSpacing(ctx, "-4px")
  fitText(ctx, model.heroValue, 540, 102, 70, 800, FONT_SANS)
  ctx.fillStyle = "#ffffff"
  ctx.fillText(model.heroValue, px + 30, tearY - 46)
  ctx.restore()

  ctx.textAlign = "right"
  ctx.fillStyle = "#d4d4d8"
  setFont(ctx, 500, 19)
  ctx.fillText(truncateText(ctx, model.heroCaption, 340), px + pw - 34, tearY - 78)
  ctx.fillStyle = "#a1a1aa"
  setFont(ctx, 500, 15)
  ctx.fillText(truncateText(ctx, model.archetypeDetail, 340), px + pw - 34, tearY - 50)
  ctx.textAlign = "left"

  ctx.save()
  ctx.setLineDash([10, 10])
  ctx.strokeStyle = "rgba(255, 255, 255, 0.22)"
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.moveTo(px + 34, tearY)
  ctx.lineTo(px + pw - 34, tearY)
  ctx.stroke()
  ctx.restore()

  let y = tearY + 28
  const innerX = px + 34
  const innerW = pw - 68

  roundRect(ctx, innerX, y, innerW, statsBarH, 16)
  ctx.fillStyle = "rgba(255, 255, 255, 0.032)"
  ctx.fill()
  ctx.strokeStyle = "rgba(255, 255, 255, 0.08)"
  ctx.lineWidth = 1
  ctx.stroke()

  const cols = [
    { label: model.subStats[0]?.unit.toUpperCase() || "TOTAL", value: model.subStats[0]?.val || "—" },
    { label: `${model.rhythm[0]?.label || "PEAK"} HOUR`, value: model.rhythm[0]?.value || "—" },
    { label: "TOP DAY", value: model.rhythm[1]?.value || "—" },
    { label: "STREAK", value: model.rhythm[2]?.value || "—" },
  ]
  const cw = innerW / cols.length
  cols.forEach((c, i) => {
    const cx = innerX + i * cw
    if (i > 0) {
      ctx.fillStyle = "rgba(255, 255, 255, 0.08)"
      ctx.fillRect(cx, y + 16, 1, statsBarH - 32)
    }
    ctx.textAlign = "center"
    ctx.fillStyle = "#71717a"
    setFont(ctx, 600, 11, FONT_MONO)
    ctx.fillText(c.label, cx + cw / 2, y + 27)
    fitText(ctx, c.value, cw - 18, 23, 17, 700, FONT_SANS)
    ctx.fillStyle = "#ffffff"
    ctx.fillText(c.value, cx + cw / 2, y + 57)
  })
  ctx.textAlign = "left"
  y += statsBarH + 16

  if (showDna) {
    drawDnaStrip(ctx, model, innerX, y, innerW, 126, 0.03)
    y += 126 + 14
  }

  if (showTopSection) {
    const used = drawTopList(ctx, model, innerX, y, innerW, opts.topCount, true)
    y += used + 12
  }

  if (showRepeat && model.repeatItem) {
    roundRect(ctx, innerX, y, innerW, 84, 16)
    ctx.fillStyle = "rgba(255, 255, 255, 0.032)"
    ctx.fill()
    ctx.strokeStyle = "rgba(255, 255, 255, 0.08)"
    ctx.stroke()
    ctx.fillStyle = palette.accentLight
    setFont(ctx, 700, 11.5, FONT_MONO)
    ctx.fillText(`${model.repeatItem.eyebrow}  ·  ${model.repeatItem.countLabel}`, innerX + 18, y + 28)
    ctx.fillStyle = "#ffffff"
    setFont(ctx, 700, 19, FONT_SANS)
    ctx.fillText(truncateText(ctx, model.repeatItem.title, innerW - 36), innerX + 18, y + 58)
  }

  const barTop = py + ph - 96
  ctx.fillStyle = "rgba(255, 255, 255, 0.08)"
  ctx.fillRect(innerX, barTop - 12, innerW, 1)

  const cleanSig = opts.signature.trim().slice(0, 24)
  drawBarcode(ctx, innerX, barTop, innerW, 44, `${model.serial}${cleanSig}${model.heroValue}`, 0.82)

  setFont(ctx, 600, 13, FONT_MONO)
  ctx.fillStyle = "#a1a1aa"
  const sigTxt = cleanSig ? `PASS HOLDER: ${cleanSig.toUpperCase()}` : "LOCAL ARCHIVE PASS · ZERO UPLOAD"
  ctx.fillText(truncateText(ctx, sigTxt, innerW - 260), innerX, barTop + 68)
  ctx.textAlign = "right"
  ctx.fillStyle = "#ffffff"
  ctx.fillText(opts.hideWatermark ? model.editionLabel.toUpperCase() : model.footerUrl.toUpperCase(), innerX + innerW, barTop + 68)
  ctx.textAlign = "left"

  ctx.restore()

  traceTicketPath()
  ctx.strokeStyle = "rgba(255, 255, 255, 0.16)"
  ctx.lineWidth = 1.75
  ctx.stroke()
}

function renderEditorialTemplate(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  model: ShareCardModel,
  img: BackdropDrawable | null,
  opts: ShareCardOptions,
): void {
  const { palette } = model
  ctx.fillStyle = "#060608"
  ctx.fillRect(0, 0, W, H)

  drawCoverImage(ctx, img, 0, 0, W, H, 0.24, opts.brightness, palette.accent, opts.blur ?? 0)

  const vg = ctx.createLinearGradient(0, 0, 0, H)
  vg.addColorStop(0, "rgba(6, 6, 8, 0.58)")
  vg.addColorStop(0.22, "rgba(6, 6, 8, 0.08)")
  vg.addColorStop(0.48, "rgba(6, 6, 8, 0.22)")
  vg.addColorStop(0.75, "rgba(6, 6, 8, 0.82)")
  vg.addColorStop(1, "rgba(6, 6, 8, 0.96)")
  ctx.fillStyle = vg
  ctx.fillRect(0, 0, W, H)

  drawGrain(ctx, W, H)

  const m = 34
  ctx.strokeStyle = "rgba(255, 255, 255, 0.18)"
  ctx.lineWidth = 1
  ctx.strokeRect(m, m, W - m * 2, H - m * 2)

  const cleanSigTop = opts.signature.trim().slice(0, 24)
  ctx.fillStyle = "#ffffff"
  setFont(ctx, 700, 15, FONT_MONO)
  setLetterSpacing(ctx, "3px")
  ctx.fillText(
    opts.hideWatermark ? (cleanSigTop ? cleanSigTop.toUpperCase() : model.eyebrow) : "PLAYBACK STATS",
    64,
    80,
  )
  ctx.textAlign = "right"
  ctx.fillStyle = palette.accentLight
  ctx.fillText(`${model.periodBadge}  //  ${model.editionLabel}`, W - 64, 80)
  ctx.textAlign = "left"
  setLetterSpacing(ctx, "0px")

  const showDna = opts.showRhythm && hasHourlySignal(model.hourly)
  const showRepeat = opts.showRepeat && Boolean(model.repeatItem)
  const topListRows = opts.topCount > 0 ? Math.min(opts.topCount, model.topItems.length) : 0

  let cardH = 228
  if (showDna) cardH += 136
  if (topListRows > 0) cardH += 36 + topListRows * 46
  if (showRepeat) cardH += 62

  const cardY = H - 56 - cardH
  const cardX = 56
  const cardW = W - 112

  ctx.save()
  ctx.fillStyle = palette.accentLight
  setFont(ctx, 700, 15, FONT_MONO)
  setLetterSpacing(ctx, "2.4px")
  ctx.fillText(model.eyebrow, 64, cardY - 94)
  setLetterSpacing(ctx, "0px")

  setLetterSpacing(ctx, "-2.5px")
  fitText(ctx, model.archetypeTitle, 940, 74, 52, 800, FONT_SANS)
  ctx.fillStyle = "#ffffff"
  ctx.shadowColor = "rgba(0, 0, 0, 0.65)"
  ctx.shadowBlur = 30
  ctx.fillText(model.archetypeTitle, 60, cardY - 26)
  ctx.restore()

  roundRect(ctx, cardX, cardY, cardW, cardH, 28)
  ctx.fillStyle = "rgba(9, 9, 12, 0.78)"
  ctx.fill()
  ctx.strokeStyle = "rgba(255, 255, 255, 0.16)"
  ctx.lineWidth = 1.5
  ctx.stroke()

  let y = cardY + 34
  const ix = cardX + 34
  const iw = cardW - 68

  ctx.save()
  setLetterSpacing(ctx, "-3px")
  fitText(ctx, model.heroValue, 430, 78, 54, 800, FONT_SANS)
  ctx.fillStyle = "#ffffff"
  ctx.fillText(model.heroValue, ix, y + 62)
  ctx.restore()

  ctx.fillStyle = "#a1a1aa"
  setFont(ctx, 500, 18)
  ctx.fillText(truncateText(ctx, model.heroCaption, 440), ix + 2, y + 94)

  const rBoxW = 360
  const rBoxX = ix + iw - rBoxW
  roundRect(ctx, rBoxX, y + 10, rBoxW, 82, 16)
  ctx.fillStyle = "rgba(255, 255, 255, 0.05)"
  ctx.fill()
  ctx.strokeStyle = "rgba(255, 255, 255, 0.1)"
  ctx.stroke()

  const rcw = rBoxW / model.rhythm.length
  model.rhythm.forEach((cell, i) => {
    const cx = rBoxX + i * rcw
    if (i > 0) {
      ctx.fillStyle = "rgba(255, 255, 255, 0.09)"
      ctx.fillRect(cx, y + 24, 1, 54)
    }
    ctx.textAlign = "center"
    ctx.fillStyle = "#a1a1aa"
    setFont(ctx, 600, 10.5, FONT_MONO)
    ctx.fillText(cell.label, cx + rcw / 2, y + 36)
    fitText(ctx, cell.value, rcw - 14, 21, 16, 700, FONT_SANS)
    ctx.fillStyle = "#ffffff"
    ctx.fillText(cell.value, cx + rcw / 2, y + 69)
  })
  ctx.textAlign = "left"

  y += 120

  if (showDna) {
    drawDnaStrip(ctx, model, ix, y, iw, 118, 0.04)
    y += 136
  }

  if (topListRows > 0) {
    ctx.fillStyle = "#a1a1aa"
    setFont(ctx, 700, 12, FONT_MONO)
    setLetterSpacing(ctx, "1.6px")
    ctx.fillText(`${model.topTitle.toUpperCase()} · TOP ${topListRows}`, ix, y + 12)
    setLetterSpacing(ctx, "0px")
    y += 28

    const items = model.topItems.slice(0, topListRows)
    const maxV = Math.max(items[0].value, 0.1)
    items.forEach((item, idx) => {
      const isFirst = idx === 0
      ctx.fillStyle = isFirst ? palette.accentLight : "#71717a"
      setFont(ctx, 700, 15, FONT_MONO)
      ctx.fillText(String(idx + 1).padStart(2, "0"), ix, y + 20)

      ctx.textAlign = "right"
      setFont(ctx, 600, 15, FONT_MONO)
      const mw = ctx.measureText(item.metricLabel).width
      ctx.fillStyle = isFirst ? "#ffffff" : "#a1a1aa"
      ctx.fillText(item.metricLabel, ix + iw, y + 20)
      ctx.textAlign = "left"

      setFont(ctx, isFirst ? 700 : 600, isFirst ? 20 : 18, FONT_SANS)
      ctx.fillStyle = isFirst ? "#ffffff" : "#e4e4e7"
      ctx.fillText(truncateText(ctx, item.name, iw - 60 - mw), ix + 40, y + 20)

      roundRect(ctx, ix + 40, y + 30, iw - 40, 5, 2.5)
      ctx.fillStyle = "rgba(255, 255, 255, 0.09)"
      ctx.fill()
      roundRect(ctx, ix + 40, y + 30, Math.max(18, Math.round((item.value / maxV) * (iw - 40))), 5, 2.5)
      ctx.fillStyle = isFirst ? palette.accentMid : palette.barShades[Math.min(idx, palette.barShades.length - 1)]
      ctx.fill()

      y += 46
    })
    y += 8
  }

  if (showRepeat && model.repeatItem) {
    roundRect(ctx, ix, y, iw, 48, 12)
    ctx.fillStyle = palette.accentSoft
    ctx.fill()
    ctx.strokeStyle = palette.accentBorder
    ctx.stroke()

    ctx.fillStyle = palette.accentLight
    setFont(ctx, 700, 12, FONT_MONO)
    const labelText = `${model.repeatItem.eyebrow}:`
    ctx.fillText(labelText, ix + 16, y + 29)
    const lw = ctx.measureText(labelText).width

    ctx.fillStyle = "#ffffff"
    setFont(ctx, 600, 16, FONT_SANS)
    ctx.fillText(
      truncateText(ctx, `${model.repeatItem.title} (${model.repeatItem.countLabel})`, iw - lw - 42),
      ix + 24 + lw,
      y + 30,
    )
  }

  const fy = cardY + cardH - 28
  ctx.fillStyle = "rgba(255, 255, 255, 0.1)"
  ctx.fillRect(ix, fy - 28, iw, 1)
  ctx.fillStyle = "#ffffff"
  setFont(ctx, 700, 15, FONT_MONO)
  ctx.fillText(opts.hideWatermark ? model.periodBadge.toUpperCase() : model.footerUrl, ix, fy)
  ctx.textAlign = "right"
  ctx.fillStyle = "#a1a1aa"
  const cleanSig = opts.signature.trim().slice(0, 24)
  ctx.fillText(cleanSig || "100% LOCAL · PRIVATE", ix + iw, fy)
  ctx.textAlign = "left"
}

function renderReceiptTemplate(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  model: ShareCardModel,
  img: BackdropDrawable | null,
  opts: ShareCardOptions,
): void {
  const isStory = H > 1500
  const palette = model.palette

  // Subtle blurred dark studio backdrop
  ctx.fillStyle = "#09090b"
  ctx.fillRect(0, 0, W, H)
  if (img) {
    ctx.save()
    ctx.globalAlpha = 0.28
    drawCoverImage(ctx, img, 0, 0, W, H, 0.3, opts.brightness, palette.accent, Math.max(2, opts.blur ?? 0))
    ctx.restore()
  }
  const vignette = ctx.createRadialGradient(W / 2, H / 2, 120, W / 2, H / 2, H * 0.72)
  vignette.addColorStop(0, "rgba(9,9,11,0.35)")
  vignette.addColorStop(1, "rgba(9,9,11,0.92)")
  ctx.fillStyle = vignette
  ctx.fillRect(0, 0, W, H)

  // Paper dimensions with serrated zig-zag top and bottom edges
  const paperW = 860
  const paperX = Math.round((W - paperW) / 2)
  const paperY = isStory ? 140 : 72
  const paperH = H - paperY * 2
  const toothW = 20
  const toothH = 14
  const teeth = Math.floor(paperW / toothW)

  const tracePaper = () => {
    ctx.beginPath()
    ctx.moveTo(paperX, paperY + toothH)
    for (let i = 0; i < teeth; i += 1) {
      const tx = paperX + i * toothW
      ctx.lineTo(tx + toothW / 2, paperY)
      ctx.lineTo(tx + toothW, paperY + toothH)
    }
    ctx.lineTo(paperX + paperW, paperY + paperH - toothH)
    for (let i = teeth - 1; i >= 0; i -= 1) {
      const tx = paperX + i * toothW
      ctx.lineTo(tx + toothW / 2, paperY + paperH)
      ctx.lineTo(tx, paperY + paperH - toothH)
    }
    ctx.closePath()
  }

  ctx.save()
  ctx.shadowColor = "rgba(0,0,0,0.65)"
  ctx.shadowBlur = 64
  ctx.shadowOffsetY = 24
  tracePaper()
  const paperGrad = ctx.createLinearGradient(paperX, paperY, paperX, paperY + paperH)
  paperGrad.addColorStop(0, "#faf6ef")
  paperGrad.addColorStop(0.5, "#f5f0e6")
  paperGrad.addColorStop(1, "#eee7da")
  ctx.fillStyle = paperGrad
  ctx.fill()
  ctx.restore()

  const ix = paperX + 64
  const iw = paperW - 128
  let y = paperY + 86

  const drawDashedRule = (lineY: number) => {
    ctx.save()
    ctx.strokeStyle = "rgba(24, 24, 27, 0.25)"
    ctx.lineWidth = 2
    ctx.setLineDash([7, 7])
    ctx.beginPath()
    ctx.moveTo(ix, lineY)
    ctx.lineTo(ix + iw, lineY)
    ctx.stroke()
    ctx.restore()
  }

  // Receipt Header
  ctx.textAlign = "center"
  ctx.fillStyle = "#18181b"
  setFont(ctx, 800, 38, FONT_MONO)
  const receiptHeading =
    model.platform === "spotify"
      ? "SPOTIFY RECEIPT"
      : model.platform === "apple-music"
        ? "APPLE MUSIC RECEIPT"
        : model.platform === "tiktok"
          ? "TIKTOK RECEIPT"
          : model.platform === "youtube-music"
            ? "YT MUSIC RECEIPT"
            : "YOUTUBE RECEIPT"
  ctx.fillText(receiptHeading, W / 2, y)
  y += 34
  ctx.fillStyle = "#52525b"
  setFont(ctx, 600, 17, FONT_MONO)
  ctx.fillText(`${model.editionLabel.toUpperCase()}  ·  ORDER #${model.serial.slice(-6)}`, W / 2, y)
  y += 28
  ctx.fillText(model.dateRange.toUpperCase(), W / 2, y)
  ctx.textAlign = "left"

  y += 28
  drawDashedRule(y)
  y += 38

  // Table header
  ctx.fillStyle = "#52525b"
  setFont(ctx, 700, 15, FONT_MONO)
  ctx.fillText("QTY   ITEM / CREATOR", ix, y)
  ctx.textAlign = "right"
  ctx.fillText("COUNT", ix + iw, y)
  ctx.textAlign = "left"
  y += 18
  drawDashedRule(y)
  y += 42

  // Itemized top rows
  const count = opts.topCount === 0 ? 5 : Math.min(opts.topCount, 5)
  const items = model.topItems.slice(0, count)
  items.forEach((item, idx) => {
    ctx.fillStyle = "#18181b"
    setFont(ctx, 700, 21, FONT_MONO)
    ctx.fillText(String(idx + 1).padStart(2, "0"), ix, y)
    ctx.fillText(truncateText(ctx, item.name.toUpperCase(), iw - 230), ix + 56, y)
    ctx.textAlign = "right"
    ctx.fillText(item.metricLabel.toUpperCase(), ix + iw, y)
    ctx.textAlign = "left"
    y += isStory ? 60 : 48
  })

  if (opts.showRepeat && model.repeatItem) {
    y += 6
    ctx.fillStyle = "#3f3f46"
    setFont(ctx, 600, 16, FONT_MONO)
    ctx.fillText(
      truncateText(ctx, `REPLAY: ${model.repeatItem.title.toUpperCase()}`, iw - 110),
      ix,
      y,
    )
    ctx.textAlign = "right"
    ctx.fillText(model.repeatItem.countLabel.toUpperCase(), ix + iw, y)
    ctx.textAlign = "left"
    y += 34
  }

  y += 12
  drawDashedRule(y)
  y += 44

  // Totals block
  ctx.fillStyle = "#18181b"
  setFont(ctx, 800, 26, FONT_MONO)
  ctx.fillText("TOTAL ACTIVITY", ix, y)
  ctx.textAlign = "right"
  ctx.fillText(model.heroValue, ix + iw, y)
  ctx.textAlign = "left"
  y += 34

  ctx.fillStyle = "#52525b"
  setFont(ctx, 600, 16, FONT_MONO)
  model.rhythm.forEach((entry) => {
    ctx.fillText(entry.label.toUpperCase(), ix, y)
    ctx.textAlign = "right"
    ctx.fillText(entry.value.toUpperCase(), ix + iw, y)
    ctx.textAlign = "left"
    y += 30
  })

  y += 12
  drawDashedRule(y)
  y += 38

  // AI Roast Verdict Stamp Box
  const verdict =
    opts.roastVerdict?.trim() ||
    `${model.archetypeTitle}: ${model.archetypeDetail}.`
  const boxH = isStory ? 180 : 148
  roundRect(ctx, ix, y, iw, boxH, 14)
  ctx.fillStyle = "rgba(24, 24, 27, 0.055)"
  ctx.fill()
  ctx.strokeStyle = palette.accent
  ctx.lineWidth = 2.5
  ctx.stroke()

  ctx.fillStyle = palette.accent
  setFont(ctx, 800, 14, FONT_MONO)
  ctx.fillText("AI DIAGNOSIS STAMP", ix + 24, y + 34)

  ctx.fillStyle = "#18181b"
  setFont(ctx, 700, isStory ? 23 : 20, FONT_MONO)
  const words = verdict.split(/\s+/).filter(Boolean)
  const lines: string[] = []
  let line = ""
  for (const w of words) {
    const candidate = line ? `${line} ${w}` : w
    if (ctx.measureText(candidate).width <= iw - 48) {
      line = candidate
    } else {
      if (line) lines.push(line)
      line = w
      if (lines.length >= 3) break
    }
  }
  if (line && lines.length < 3) lines.push(line)
  lines.forEach((l, i) => ctx.fillText(l, ix + 24, y + 72 + i * (isStory ? 34 : 30)))

  // Footer barcode & customer signature
  const footerBottom = paperY + paperH - 54
  const cleanSig = opts.signature.trim().slice(0, 24)
  ctx.save()
  ctx.fillStyle = "#18181b"
  const barX = ix + Math.round((iw - 420) / 2)
  const barY = footerBottom - 98
  let seed = 7
  const seedStr = `${model.serial}${cleanSig}${model.heroValue}`
  for (let i = 0; i < seedStr.length; i += 1) {
    seed = (seed * 31 + seedStr.charCodeAt(i)) % 997
  }
  let bx = barX
  while (bx < barX + 420) {
    seed = (seed * 1103515245 + 12345) & 0x7fffffff
    const bw = 2 + (seed % 5)
    ctx.fillRect(bx, barY, Math.min(bw, barX + 420 - bx), 54)
    bx += bw + 2 + ((seed >> 4) % 4)
  }
  ctx.restore()

  ctx.textAlign = "center"
  ctx.fillStyle = "#3f3f46"
  setFont(ctx, 700, 15, FONT_MONO)
  ctx.fillText(
    cleanSig ? `CARDHOLDER: ${cleanSig.toUpperCase()}` : "THANK YOU FOR WATCHING",
    W / 2,
    footerBottom - 20,
  )
  if (!opts.hideWatermark) {
    ctx.fillStyle = "#27272a"
    setFont(ctx, 700, 15.5, FONT_MONO)
    ctx.fillText(`MAKE YOURS FREE · ${model.footerUrl.toUpperCase()}`, W / 2, footerBottom + 6)
  }
  ctx.textAlign = "left"
}

export async function renderShareCardCanvas(
  canvas: HTMLCanvasElement,
  model: ShareCardModel,
  options: ShareCardOptions,
): Promise<GeneratedShareCard> {
  if (typeof document !== "undefined" && document.fonts?.ready) {
    await document.fonts.ready
  }

  const { width, height } = getShareCardDimensions(options.aspect)
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext("2d")
  if (!ctx) throw new Error("This browser could not create the share card.")

  let artworkImage: BackdropDrawable | null = null
  if (options.artworkId === "custom" && options.customImage) {
    artworkImage = options.customImage
  } else if (options.artworkId === "collage") {
    artworkImage = await buildCollageBackdropCanvas(model)
  } else {
    const artwork =
      SHARE_CARD_ARTWORKS.find((item) => item.id === options.artworkId) ??
      SHARE_CARD_ARTWORKS.find((item) => item.id === model.defaultArtworkId)
    if (artwork) {
      artworkImage = await loadLocalImage(artwork.src)
    }
  }

  if (options.template === "receipt") {
    renderReceiptTemplate(ctx, width, height, model, artworkImage, options)
  } else if (options.template === "ticket") {
    renderTicketTemplate(ctx, width, height, model, artworkImage, options)
  } else if (options.template === "editorial") {
    renderEditorialTemplate(ctx, width, height, model, artworkImage, options)
  } else {
    renderPosterTemplate(ctx, width, height, model, artworkImage, options)
  }

  if (options.previewWatermark) {
    ctx.save()
    ctx.translate(width / 2, height / 2)
    ctx.rotate(-Math.PI / 6)
    ctx.font = '700 44px ui-monospace, "SFMono-Regular", Menlo, monospace'
    ctx.textAlign = "center"
    ctx.textBaseline = "middle"
    const isLight = options.template === "receipt"
    ctx.fillStyle = isLight ? "rgba(24, 24, 27, 0.22)" : "rgba(255, 255, 255, 0.24)"
    for (let y = -height * 0.7; y <= height * 0.7; y += 260) {
      ctx.fillText("RECAP PLUS PREVIEW", 0, y)
    }
    ctx.restore()
  }

  const previewUrl = canvas.toDataURL("image/png")
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"))
  if (!blob) throw new Error("This browser could not export the share card.")
  return { blob, previewUrl, width, height }
}

export function downloadShareCardBlob(blob: Blob, filename: string): void {
  const objectUrl = URL.createObjectURL(blob)
  const link = document.createElement("a")
  link.href = objectUrl
  link.download = filename
  link.hidden = true
  document.body.appendChild(link)
  link.click()
  link.remove()
  window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1_000)
}

export function canCopyShareCardImage(): boolean {
  return (
    typeof navigator !== "undefined" &&
    typeof ClipboardItem !== "undefined" &&
    typeof navigator.clipboard?.write === "function"
  )
}

export async function copyShareCardBlob(blob: Blob): Promise<void> {
  if (!canCopyShareCardImage()) {
    throw new Error("Image clipboard copy is not supported in this browser.")
  }
  await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })])
}

export function canNativeShareCardImage(): boolean {
  if (
    typeof navigator === "undefined" ||
    typeof navigator.share !== "function" ||
    typeof navigator.canShare !== "function" ||
    typeof File === "undefined"
  ) {
    return false
  }
  try {
    const probe = new File([new Uint8Array(1)], "share-card.png", { type: "image/png" })
    return navigator.canShare({ files: [probe] })
  } catch {
    return false
  }
}

export async function shareShareCardBlob(
  blob: Blob,
  filename: string,
  title: string,
  text?: string,
): Promise<"shared" | "cancelled"> {
  if (!canNativeShareCardImage()) {
    throw new Error("Native image sharing is not supported in this browser.")
  }
  const file = new File([blob], filename, { type: "image/png" })
  const payloadWithText: ShareData = text ? { files: [file], title, text } : { files: [file], title }
  const payload =
    text && typeof navigator.canShare === "function" && navigator.canShare(payloadWithText)
      ? payloadWithText
      : { files: [file], title }
  try {
    await navigator.share(payload)
    return "shared"
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") {
      return "cancelled"
    }
    throw error
  }
}

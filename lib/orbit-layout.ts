import type {
  GlobalPercentileBadge,
  OrbitItem,
  OrbitLayoutMode,
  OrbitRingSize,
  OrbitThemeId,
  ViralPlatform,
} from "./viral-schema.ts"

export interface OrbitThemePalette {
  id: OrbitThemeId
  label: string
  tone: "dark" | "light"
  swatchBg: string
  bgStart: string
  bgMid: string
  bgEnd: string
  accent: string
  accentSoft: string
  accentGlow: string
  ringStroke: string
  crownColor: string
  textPrimary: string
  textMuted: string
}

export const ORBIT_THEMES: Record<OrbitThemeId, OrbitThemePalette> = {
  cosmos: {
    id: "cosmos",
    label: "Cosmos",
    tone: "dark",
    swatchBg: "#fb7185",
    bgStart: "#1b1024",
    bgMid: "#0d0b14",
    bgEnd: "#07070a",
    accent: "#fb7185",
    accentSoft: "rgba(251, 113, 133, 0.22)",
    accentGlow: "rgba(244, 63, 94, 0.34)",
    ringStroke: "rgba(255, 255, 255, 0.12)",
    crownColor: "#fcd34d",
    textPrimary: "#ffffff",
    textMuted: "#a1a1aa",
  },
  midnight: {
    id: "midnight",
    label: "Midnight",
    tone: "dark",
    swatchBg: "#38bdf8",
    bgStart: "#0f172a",
    bgMid: "#090d1a",
    bgEnd: "#05070e",
    accent: "#38bdf8",
    accentSoft: "rgba(56, 189, 248, 0.22)",
    accentGlow: "rgba(56, 189, 248, 0.32)",
    ringStroke: "rgba(186, 230, 253, 0.14)",
    crownColor: "#fcd34d",
    textPrimary: "#f8fafc",
    textMuted: "#94a3b8",
  },
  sunset: {
    id: "sunset",
    label: "Sunset",
    tone: "dark",
    swatchBg: "#fb923c",
    bgStart: "#2b1314",
    bgMid: "#140b0e",
    bgEnd: "#090708",
    accent: "#fb923c",
    accentSoft: "rgba(251, 146, 60, 0.22)",
    accentGlow: "rgba(249, 115, 22, 0.34)",
    ringStroke: "rgba(254, 215, 170, 0.14)",
    crownColor: "#fde047",
    textPrimary: "#fff7ed",
    textMuted: "#d6d3d1",
  },
  emerald: {
    id: "emerald",
    label: "Emerald",
    tone: "dark",
    swatchBg: "#1DB954",
    bgStart: "#092116",
    bgMid: "#07120d",
    bgEnd: "#050a08",
    accent: "#1DB954",
    accentSoft: "rgba(29, 185, 84, 0.22)",
    accentGlow: "rgba(34, 197, 94, 0.34)",
    ringStroke: "rgba(167, 243, 208, 0.14)",
    crownColor: "#fcd34d",
    textPrimary: "#ecfdf5",
    textMuted: "#a1a1aa",
  },
  paper: {
    id: "paper",
    label: "Paper",
    tone: "light",
    swatchBg: "linear-gradient(135deg, #f6f2ea 55%, #c84327 100%)",
    bgStart: "#f6f2ea",
    bgMid: "#efe9dc",
    bgEnd: "#e6dece",
    accent: "#c84327",
    accentSoft: "rgba(200, 67, 39, 0.12)",
    accentGlow: "rgba(200, 67, 39, 0.08)",
    ringStroke: "rgba(24, 24, 27, 0.16)",
    crownColor: "#c84327",
    textPrimary: "#16161a",
    textMuted: "#52525b",
  },
  vinyl: {
    id: "vinyl",
    label: "Vinyl",
    tone: "dark",
    swatchBg: "linear-gradient(135deg, #1b1815 40%, #e8c57b 100%)",
    bgStart: "#191512",
    bgMid: "#0d0b0a",
    bgEnd: "#060607",
    accent: "#e8c57b",
    accentSoft: "rgba(232, 197, 123, 0.16)",
    accentGlow: "rgba(232, 197, 123, 0.24)",
    ringStroke: "rgba(232, 197, 123, 0.24)",
    crownColor: "#f2d388",
    textPrimary: "#f9f5eb",
    textMuted: "#a89f8d",
  },
  acid: {
    id: "acid",
    label: "Acid",
    tone: "dark",
    swatchBg: "linear-gradient(135deg, #ff2a85 0%, #d4ff2b 100%)",
    bgStart: "#1f094d",
    bgMid: "#10052c",
    bgEnd: "#090617",
    accent: "#d4ff2b",
    accentSoft: "rgba(212, 255, 43, 0.20)",
    accentGlow: "rgba(255, 42, 133, 0.36)",
    ringStroke: "rgba(0, 229, 255, 0.40)",
    crownColor: "#d4ff2b",
    textPrimary: "#ffffff",
    textMuted: "#c4b5fd",
  },
}

export function getSelectableOrbitThemes(platform: ViralPlatform): OrbitThemeId[] {
  const defaultTheme = getViralPlatformMeta(platform).defaultTheme
  return [defaultTheme, "paper", "vinyl", "acid"]
}

const AVATAR_TINTS = [
  "#e11d48",
  "#ea580c",
  "#0284c7",
  "#7c3aed",
  "#059669",
  "#d97706",
  "#db2777",
  "#2563eb",
  "#0d9488",
  "#4f46e5",
] as const

export function getOrbitAvatarTint(index: number): string {
  return AVATAR_TINTS[index % AVATAR_TINTS.length]
}

export function getOrbitInitials(name: string): string {
  const cleaned = name.replace(/[^\p{L}\p{N}\s]+/gu, " ").trim()
  if (!cleaned) return "?"
  const parts = cleaned.split(/\s+/).filter(Boolean)
  if (parts.length === 1) {
    return Array.from(parts[0]).slice(0, 2).join("").toUpperCase()
  }
  return (Array.from(parts[0])[0] + Array.from(parts[1])[0]).toUpperCase()
}

export interface OrbitRingSpec {
  ringIndex: number
  capacity: number
  radiusRatio: number
  nodeRadiusRatio: number
}

export interface PositionedOrbitNode {
  item: OrbitItem
  ringIndex: number
  x: number
  y: number
  radius: number
}

export interface ComputedOrbitLayout {
  centerX: number
  centerY: number
  centerRadius: number
  rings: Array<{ ringIndex: number; radius: number }>
  nodes: PositionedOrbitNode[]
}

export function getOrbitRingSpecs(ringSize: OrbitRingSize, itemCount: number): OrbitRingSpec[] {
  const effective = Math.min(ringSize, Math.max(1, itemCount))
  if (effective <= 8) {
    return [{ ringIndex: 0, capacity: 8, radiusRatio: 0.63, nodeRadiusRatio: 0.165 }]
  }
  if (effective <= 24) {
    return [
      { ringIndex: 0, capacity: 8, radiusRatio: 0.45, nodeRadiusRatio: 0.118 },
      { ringIndex: 1, capacity: 16, radiusRatio: 0.78, nodeRadiusRatio: 0.088 },
    ]
  }
  return [
    { ringIndex: 0, capacity: 8, radiusRatio: 0.37, nodeRadiusRatio: 0.095 },
    { ringIndex: 1, capacity: 16, radiusRatio: 0.62, nodeRadiusRatio: 0.072 },
    { ringIndex: 2, capacity: 26, radiusRatio: 0.85, nodeRadiusRatio: 0.056 },
  ]
}

export function computeOrbitLayout(options: {
  items: readonly OrbitItem[]
  ringSize: OrbitRingSize
  centerX: number
  centerY: number
  maxRadius: number
}): ComputedOrbitLayout {
  const { centerX, centerY, maxRadius, ringSize } = options
  const visibleItems = options.items.slice(0, ringSize)
  const specs = getOrbitRingSpecs(ringSize, visibleItems.length)
  const centerRadius = maxRadius * (specs.length === 1 ? 0.22 : specs.length === 2 ? 0.19 : 0.165)

  const rings: Array<{ ringIndex: number; radius: number }> = []
  const nodes: PositionedOrbitNode[] = []

  let cursor = 0
  for (const spec of specs) {
    const remaining = visibleItems.length - cursor
    if (remaining <= 0) break
    const sliceCount = Math.min(spec.capacity, remaining)
    const ringRadius = maxRadius * spec.radiusRatio
    const nodeRadius = maxRadius * spec.nodeRadiusRatio
    rings.push({ ringIndex: spec.ringIndex, radius: ringRadius })

    const angleOffset = spec.ringIndex === 1 ? Math.PI / sliceCount : spec.ringIndex === 2 ? 0.12 : 0
    for (let i = 0; i < sliceCount; i += 1) {
      const item = visibleItems[cursor]
      cursor += 1
      const angle = -Math.PI / 2 + (i * 2 * Math.PI) / sliceCount + angleOffset
      nodes.push({
        item,
        ringIndex: spec.ringIndex,
        x: centerX + Math.cos(angle) * ringRadius,
        y: centerY + Math.sin(angle) * ringRadius,
        radius: item.rank === 1 ? nodeRadius * 1.12 : nodeRadius,
      })
    }
  }

  return { centerX, centerY, centerRadius, rings, nodes }
}

export function getViralPlatformMeta(platform: ViralPlatform): {
  label: string
  circleNoun: string
  entityNoun: string
  defaultTheme: OrbitThemeId
  createPath: string
  samplePath: string
} {
  switch (platform) {
    case "spotify":
      return {
        label: "Spotify",
        circleNoun: "Artist Circle",
        entityNoun: "artists",
        defaultTheme: "emerald",
        createPath: "/spotify",
        samplePath: "/spotify?sample=1",
      }
    case "apple-music":
      return {
        label: "Apple Music",
        circleNoun: "Artist Circle",
        entityNoun: "artists",
        defaultTheme: "cosmos",
        createPath: "/apple-music",
        samplePath: "/apple-music?sample=1",
      }
    case "youtube-music":
      return {
        label: "YouTube Music",
        circleNoun: "Artist Circle",
        entityNoun: "artists",
        defaultTheme: "sunset",
        createPath: "/youtube-music",
        samplePath: "/youtube-music?sample=1",
      }
    default:
      return {
        label: "YouTube",
        circleNoun: "Creator Circle",
        entityNoun: "channels",
        defaultTheme: "cosmos",
        createPath: "/",
        samplePath: "/dashboard?sample=1",
      }
  }
}

export function buildOrbitSharePostText(input: {
  platform: ViralPlatform
  periodLabel: string
  items: readonly OrbitItem[]
  percentile?: GlobalPercentileBadge | null
  shareUrl?: string
  layout?: OrbitLayoutMode
}): string {
  const meta = getViralPlatformMeta(input.platform)
  const heading =
    input.layout === "top12"
      ? `My ${input.periodLabel} ${meta.label} Top 12`
      : input.layout === "story916"
        ? `My ${input.periodLabel} ${meta.label} ${meta.circleNoun} Story`
        : `My ${input.periodLabel} ${meta.label} ${meta.circleNoun}`
  const top1 = input.items[0]?.name
  const others = input.items
    .slice(1, 5)
    .map((item) => item.name)
    .join(" · ")
  const lines = [heading]
  if (top1) {
    lines.push(`#1 ${top1}`)
  }
  if (others) {
    lines.push(`Inner ring: ${others}`)
  }
  if (input.percentile) {
    lines.push(`${input.percentile.headline} (${input.percentile.valueLabel})`)
  }
  const prompt =
    input.platform === "youtube"
      ? "See who owns your screen time:"
      : "See who owns your listening time:"
  lines.push(input.shareUrl ? `${prompt}\n${input.shareUrl}` : prompt)

  return lines.join("\n")
}

export function getProxiedAvatarUrl(avatarUrl: string | undefined): string | null {
  if (!avatarUrl) return null
  return `/api/meta/image?url=${encodeURIComponent(avatarUrl)}`
}

export function formatPercentileRankTag(percentile: number): string {
  return percentile >= 50 ? `Top ${Math.max(1, 100 - percentile)}%` : `${percentile}th pct`
}

export function getOrbitBrandUrl(platform: ViralPlatform): string {
  const meta = getViralPlatformMeta(platform)
  return meta.createPath === "/" ? "playbackstats.com" : `playbackstats.com${meta.createPath}`
}

export function getOrbitQrTargetUrl(platform: ViralPlatform, sharePathLabel?: string): string {
  const cleanHostPath = (sharePathLabel || getOrbitBrandUrl(platform)).replace(/^https?:\/\//i, "").replace(/\/+$/, "")
  return `https://${cleanHostPath}?r=qr`
}

export function isFreeOrbitConfig(input: {
  platform: ViralPlatform
  layout: OrbitLayoutMode
  ringSize: OrbitRingSize
  theme: OrbitThemeId
  hideWatermark?: boolean
}): boolean {
  if (input.hideWatermark) return false
  if (input.layout === "story916") return false
  if (input.layout === "orbit" && input.ringSize === 50) return false
  const meta = getViralPlatformMeta(input.platform)
  return input.theme === meta.defaultTheme
}

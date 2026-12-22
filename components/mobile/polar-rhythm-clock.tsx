"use client"

import { useMemo, useState } from "react"

export interface PolarHourSlot {
  hour: number
  value: number
  formattedValue: string
}

interface PolarRhythmClockProps {
  slots: readonly PolarHourSlot[]
  peakHour: number
  accentHex: string
  unitHint?: string
  peakSummary?: string
}

function formatHourRange(hour: number): string {
  const start = `${String(hour).padStart(2, "0")}:00`
  const end = `${String((hour + 1) % 24).padStart(2, "0")}:00`
  return `${start}–${end}`
}

export default function PolarRhythmClock({
  slots,
  peakHour,
  accentHex,
  unitHint = "Tap any hour wedge",
  peakSummary,
}: PolarRhythmClockProps) {
  const [selectedHour, setSelectedHour] = useState<number>(peakHour)

  const normalized = useMemo(() => {
    const map = new Map<number, PolarHourSlot>()
    for (const s of slots) map.set(s.hour, s)
    return Array.from({ length: 24 }, (_, hour) => {
      return map.get(hour) ?? { hour, value: 0, formattedValue: "0" }
    })
  }, [slots])

  const maxValue = useMemo(
    () => Math.max(1, ...normalized.map((s) => s.value)),
    [normalized],
  )

  const activeSlot = normalized[selectedHour] ?? normalized[peakHour] ?? normalized[0]
  const activeHourLabel = `${String(activeSlot.hour).padStart(2, "0")}:00`

  const cx = 120
  const cy = 120
  const innerR = 42
  const maxLen = 64

  return (
    <div translate="no" className="notranslate flex flex-col items-center">
      <div className="relative flex items-center justify-center">
        <svg
          viewBox="0 0 240 240"
          className="h-[228px] w-[228px] select-none"
          role="img"
          aria-label={`24-hour polar rhythm chart peaking at ${String(peakHour).padStart(2, "0")}:00`}
        >
          {/* Subtle reference rings */}
          <circle
            cx={cx}
            cy={cy}
            r={innerR + maxLen * 0.5}
            fill="none"
            stroke="rgba(255,255,255,0.05)"
            strokeDasharray="2 3"
          />
          <circle
            cx={cx}
            cy={cy}
            r={innerR + maxLen}
            fill="none"
            stroke="rgba(255,255,255,0.06)"
          />
          <circle
            cx={cx}
            cy={cy}
            r={innerR - 4}
            fill="#09090b"
            stroke="rgba(255,255,255,0.09)"
          />

          {normalized.map((slot) => {
            const ratio = slot.value > 0 ? slot.value / maxValue : 0
            const len = slot.value > 0 ? Math.max(8, ratio * maxLen) : 4
            const a1 = ((slot.hour * 15 - 90 - 5.4) * Math.PI) / 180
            const a2 = ((slot.hour * 15 - 90 + 5.4) * Math.PI) / 180
            const r1 = innerR
            const r2 = innerR + len
            const x1 = cx + r1 * Math.cos(a1)
            const y1 = cy + r1 * Math.sin(a1)
            const x2 = cx + r2 * Math.cos(a1)
            const y2 = cy + r2 * Math.sin(a1)
            const x3 = cx + r2 * Math.cos(a2)
            const y3 = cy + r2 * Math.sin(a2)
            const x4 = cx + r1 * Math.cos(a2)
            const y4 = cy + r1 * Math.sin(a2)
            const isSelected = slot.hour === activeSlot.hour
            const isPeak = slot.hour === peakHour
            const isStrong = ratio >= 0.68
            const fill = isSelected || isPeak || isStrong ? accentHex : "rgba(255,255,255,0.22)"
            const fillOpacity = isSelected ? 1 : isPeak ? 0.86 : isStrong ? 0.65 : slot.value > 0 ? 0.55 : 0.25

            const d = `M${x1.toFixed(1)},${y1.toFixed(1)} L${x2.toFixed(1)},${y2.toFixed(1)} A${r2.toFixed(1)},${r2.toFixed(1)} 0 0,1 ${x3.toFixed(1)},${y3.toFixed(1)} L${x4.toFixed(1)},${y4.toFixed(1)} A${r1},${r1} 0 0,0 ${x1.toFixed(1)},${y1.toFixed(1)} Z`

            return (
              <path
                key={slot.hour}
                d={d}
                fill={fill}
                fillOpacity={fillOpacity}
                stroke={isSelected ? "#ffffff" : "none"}
                strokeWidth={isSelected ? 1.25 : 0}
                className="cursor-pointer transition-opacity duration-150"
                role="button"
                tabIndex={0}
                aria-label={`${formatHourRange(slot.hour)}: ${slot.formattedValue}`}
                onClick={() => setSelectedHour(slot.hour)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault()
                    setSelectedHour(slot.hour)
                  }
                }}
              />
            )
          })}

          {/* Cardinal 24h markers */}
          <text x={120} y={11} textAnchor="middle" fill="#71717a" fontSize="10" fontFamily="ui-monospace, monospace">
            00
          </text>
          <text x={229} y={124} textAnchor="middle" fill="#71717a" fontSize="10" fontFamily="ui-monospace, monospace">
            06
          </text>
          <text x={120} y={236} textAnchor="middle" fill="#71717a" fontSize="10" fontFamily="ui-monospace, monospace">
            12
          </text>
          <text x={11} y={124} textAnchor="middle" fill="#71717a" fontSize="10" fontFamily="ui-monospace, monospace">
            18
          </text>
        </svg>

        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
          <span className="font-mono text-lg font-bold tracking-tight tabular-nums text-white">
            {activeHourLabel}
          </span>
          <span className="mt-0.5 max-w-[74px] truncate font-mono text-[10px] font-medium text-zinc-300">
            {activeSlot.formattedValue}
          </span>
        </div>
      </div>

      <div className="mt-3 flex w-full flex-wrap items-center justify-between gap-2 border-t border-white/[0.06] pt-3 font-mono text-[11px] text-zinc-400">
        <span>
          {formatHourRange(activeSlot.hour)} · <strong className="text-white">{activeSlot.formattedValue}</strong>
        </span>
        <span className="text-zinc-500">{peakSummary ?? unitHint}</span>
      </div>
    </div>
  )
}

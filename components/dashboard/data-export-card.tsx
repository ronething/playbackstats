"use client"

import { useState } from "react"
import { Check, Download, FileSpreadsheet, Lock, Table2 } from "lucide-react"

import { Button } from "@/components/ui/button"
import { trackEvent } from "@/lib/analytics"
import type { CsvTablePreview } from "@/lib/csv-export"
import type { Locale } from "@/lib/i18n"
import { getRecapPlusCopy, type PlusUpgradeRequest } from "@/lib/recap-plus-i18n"

type DataExportPlatform = "youtube" | "spotify" | "youtube-music" | "tiktok" | "apple-music" | "netflix"

const DATA_EXPORT_ACCENT_CLASS: Record<DataExportPlatform, string> = {
  youtube: "text-red-400",
  "youtube-music": "text-rose-300",
  spotify: "text-[#4ade80]",
  tiktok: "text-[#FF859D]",
  "apple-music": "text-[#FB5C74]",
  netflix: "text-[#F87171]",
}

interface DataExportCardProps {
  platform: DataExportPlatform
  locale?: Locale
  periodLabel: string
  isPlus: boolean
  isSample?: boolean
  summaryPreview: CsvTablePreview
  historyPreview?: CsvTablePreview | null
  onDownloadSummary: () => string | void
  onDownloadHistory?: () => string | void
  onRequestPlusUpgrade?: (request?: PlusUpgradeRequest) => void
}

export default function DataExportCard({
  platform,
  locale = "en",
  periodLabel,
  isPlus,
  isSample = false,
  summaryPreview,
  historyPreview,
  onDownloadSummary,
  onDownloadHistory,
  onRequestPlusUpgrade,
}: DataExportCardProps) {
  const copy = getRecapPlusCopy(locale).csv
  const hasFullHistory = Boolean(historyPreview && historyPreview.totalRows > 0 && onDownloadHistory)
  const [activeTab, setActiveTab] = useState<"history" | "summary">(hasFullHistory ? "history" : "summary")
  const [downloadedKey, setDownloadedKey] = useState<"history" | "summary" | null>(null)

  const resolvedTab = activeTab === "history" && hasFullHistory ? "history" : "summary"
  const activePreview = resolvedTab === "history" && historyPreview ? historyPreview : summaryPreview
  const visibleCols = Math.min(activePreview.headers.length, 6)
  const extraColCount = Math.max(0, activePreview.headers.length - visibleCols)

  const handleAction = (kind: "history" | "summary") => {
    if (!isPlus) {
      trackEvent("recap_plus_gate_click", { platform, feature: `csv_${kind}`, is_sample: Boolean(isSample) })
      const targetPreview = kind === "history" && historyPreview ? historyPreview : summaryPreview
      const contextHighlight = getRecapPlusCopy(locale).modal.highlightTemplates.csv
        .replace("{rows}", targetPreview.totalRows.toLocaleString("en-US"))
        .replace("{cols}", String(targetPreview.headers.length))
      onRequestPlusUpgrade?.({ contextHighlight })
      return
    }
    trackEvent("csv_export_download", { platform, kind, period: periodLabel })
    if (kind === "history") {
      onDownloadHistory?.()
    } else {
      onDownloadSummary()
    }
    setDownloadedKey(kind)
    window.setTimeout(() => {
      setDownloadedKey((current) => (current === kind ? null : current))
    }, 2400)
  }

  return (
    <div id="csv-export-card" className="space-y-4 rounded-2xl border border-white/[0.08] bg-white/[0.025] p-5 sm:p-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <span
            className={`font-mono text-[11px] font-semibold uppercase tracking-[0.16em] ${DATA_EXPORT_ACCENT_CLASS[platform]}`}
          >
            {copy.eyebrow}
          </span>
          <h3 className="mt-1 text-lg font-semibold tracking-tight text-white">
            <span>{`${copy.titlePrefix} ${periodLabel} ${copy.titleSuffix}`}</span>
          </h3>
          <p className="mt-1 text-xs leading-5 text-zinc-400">{copy.subtitle}</p>
        </div>

        <div translate="no" className="notranslate inline-flex shrink-0 items-center gap-1 rounded-xl border border-white/10 bg-black/30 p-1">
          {hasFullHistory && historyPreview && (
            <button
              type="button"
              onClick={() => setActiveTab("history")}
              aria-pressed={resolvedTab === "history"}
              className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors ${
                resolvedTab === "history" ? "bg-white/15 text-white" : "text-zinc-400 hover:text-zinc-200"
              }`}
            >
              <Table2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{`${copy.fullHistoryTab} (${historyPreview.totalRows.toLocaleString("en-US")})`}</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => setActiveTab("summary")}
            aria-pressed={resolvedTab === "summary"}
            className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors ${
              resolvedTab === "summary" ? "bg-white/15 text-white" : "text-zinc-400 hover:text-zinc-200"
            }`}
          >
            <FileSpreadsheet className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{`${copy.summaryTab} (${summaryPreview.totalRows.toLocaleString("en-US")})`}</span>
          </button>
        </div>
      </div>

      {/* Live 5-row monospace table preview */}
      <div translate="no" className="notranslate overflow-hidden rounded-xl border border-white/10 bg-[#0b0b0e]">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left font-mono text-[11px]">
            <thead>
              <tr className="border-b border-white/10 bg-white/[0.04] text-zinc-400">
                {activePreview.headers.slice(0, visibleCols).map((header) => (
                  <th key={header} className="whitespace-nowrap px-3 py-2 font-semibold">
                    {header}
                  </th>
                ))}
                {extraColCount > 0 && (
                  <th className="whitespace-nowrap px-3 py-2 font-semibold text-zinc-500">
                    +{extraColCount} cols
                  </th>
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.06] text-zinc-200">
              {activePreview.rows.map((row, rowIdx) => (
                <tr key={rowIdx} className="hover:bg-white/[0.02]">
                  {row.slice(0, visibleCols).map((cell, colIdx) => (
                    <td
                      key={`${rowIdx}-${colIdx}`}
                      className="max-w-[210px] truncate whitespace-nowrap px-3 py-2 text-zinc-300"
                      title={cell}
                    >
                      {cell || "—"}
                    </td>
                  ))}
                  {extraColCount > 0 && (
                    <td className="whitespace-nowrap px-3 py-2 text-zinc-500">…</td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.08] bg-white/[0.02] px-3 py-2 font-mono text-[11px] text-zinc-500">
          <span>
            {copy.previewCount
              .replace("{shown}", String(activePreview.rows.length))
              .replace("{total}", activePreview.totalRows.toLocaleString("en-US"))
              .replace("{cols}", String(activePreview.headers.length))}
          </span>
          <span>{copy.localNote}</span>
        </div>
      </div>

      {/* Dual download buttons */}
      <div translate="no" className="notranslate flex flex-wrap items-center gap-2.5">
        {hasFullHistory && historyPreview && (
          <Button
            type="button"
            onClick={() => handleAction("history")}
            className={
              isPlus
                ? "h-10 bg-white font-semibold text-zinc-950 hover:bg-zinc-200"
                : "h-10 bg-amber-300 font-semibold text-zinc-950 hover:bg-amber-200"
            }
          >
            {downloadedKey === "history" ? (
              <span key="hist-saved" className="inline-flex items-center">
                <Check className="mr-2 h-4 w-4" aria-hidden="true" />
                <span>{copy.savedHistory}</span>
              </span>
            ) : isPlus ? (
              <span key="hist-dl" className="inline-flex items-center">
                <Download className="mr-2 h-4 w-4" aria-hidden="true" />
                <span>{`${copy.downloadHistory} (${historyPreview.totalRows.toLocaleString("en-US")})`}</span>
              </span>
            ) : (
              <span key="hist-lock" className="inline-flex items-center">
                <Lock className="mr-2 h-4 w-4" aria-hidden="true" />
                <span>{copy.unlockHistory}</span>
              </span>
            )}
          </Button>
        )}

        <Button
          type="button"
          variant="outline"
          onClick={() => handleAction("summary")}
          className="h-10 border-white/15 bg-white/[0.05] text-white hover:bg-white/10 hover:text-white"
        >
          {downloadedKey === "summary" ? (
            <span key="sum-saved" className="inline-flex items-center">
              <Check className="mr-2 h-4 w-4 text-emerald-300" aria-hidden="true" />
              <span>{copy.savedSummary}</span>
            </span>
          ) : isPlus ? (
            <span key="sum-dl" className="inline-flex items-center">
              <Download className="mr-2 h-4 w-4 text-emerald-300" aria-hidden="true" />
              <span>{copy.downloadSummary}</span>
            </span>
          ) : (
            <span key="sum-lock" className="inline-flex items-center">
              <Lock className="mr-2 h-4 w-4 text-amber-300" aria-hidden="true" />
              <span>{copy.unlockSummary}</span>
            </span>
          )}
        </Button>
      </div>

      {!isPlus && <p className="text-xs leading-5 text-zinc-400">{copy.bundleHint}</p>}
    </div>
  )
}

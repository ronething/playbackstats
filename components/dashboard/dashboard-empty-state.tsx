"use client"

import { useState } from "react"
import Link from "next/link"
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Clock3,
  Film,
  Flame,
  Image as ImageIcon,
  Music2,
  Play,
  Sparkles,
} from "lucide-react"

import CopyDesktopLinkButton from "@/components/copy-desktop-link-button"
import FileUploadForm from "@/components/file-upload-form"
import TakeoutWaitPanel from "@/components/takeout-wait-panel"
import { Button } from "@/components/ui/button"
import { trackEvent } from "@/lib/analytics"
import { localizeAppleMusicPath } from "@/lib/apple-music-i18n"
import { localizeHome, type Locale } from "@/lib/i18n"
import { getSampleRoastPreview } from "@/lib/sample-datasets"
import { localizeSpotifyPath } from "@/lib/spotify-i18n"
import { localizeTikTokPath } from "@/lib/tiktok-i18n"
import type { InMemoryYoutubeSession } from "@/lib/youtube-dataset-store"
import { localizeYoutubeMusicPath } from "@/lib/youtube-music-i18n"

export type DashboardEmptySampleSurface =
  | "dashboard_empty_hero"
  | "dashboard_empty_preview"
  | "dashboard_empty_wait"

interface DashboardEmptyStateProps {
  locale: Locale
  homeHref: string
  backToHomeLabel: string
  loadError: string | null
  onBackToHome: () => void
  onUploadComplete: (nextSession: InMemoryYoutubeSession) => void
  onOpenSample: (surface: DashboardEmptySampleSurface) => void
}

interface EmptyStateCopy {
  eyebrow: string
  heading: string
  subtitle: string
  trySampleCta: string
  copyDesktop: string
  copied: string
  getTakeoutCta: string
  previewBadge: string
  previewHeading: string
  previewSubline: string
  statPlays: string
  statChannels: string
  statPeakHour: string
  topChannelsLabel: string
  playsUnit: string
  roastEyebrow: string
  features: readonly [string, string, string]
  openFullSampleCta: string
  spotifyLink: string
}

const EMPTY_STATE_COPY: Record<Locale, EmptyStateCopy> = {
  en: {
    eyebrow: "YouTube Dashboard · 100% Local",
    heading: "Open your YouTube stats — or explore the live sample",
    subtitle:
      "Import a Google Takeout ZIP, watch-history.json, or watch-history.html locally in your browser. No file on this device yet? Preview the full interactive dashboard in one tap.",
    trySampleCta: "Explore interactive sample",
    copyDesktop: "Send link to desktop",
    copied: "Link copied",
    getTakeoutCta: "Get Google Takeout ZIP",
    previewBadge: "Interactive sample preview",
    previewHeading: "See what opens inside the dashboard",
    previewSubline: "Sample 2026 dataset — explore charts, Story Recap, AI Roast & share cards instantly.",
    statPlays: "Sample plays",
    statChannels: "Channels",
    statPeakHour: "Peak hour",
    topChannelsLabel: "Top channels in sample",
    playsUnit: "plays",
    roastEyebrow: "AI Roast preview",
    features: ["7-Slide Story Recap", "AI Roast & Receipt", "DNA Share Card"],
    openFullSampleCta: "Open full interactive sample",
    spotifyLink: "Looking for Spotify stats?",
  },
  de: {
    eyebrow: "YouTube-Dashboard · 100 % Lokal",
    heading: "YouTube-Statistiken öffnen — oder Live-Beispiel testen",
    subtitle:
      "Importiere eine Google-Takeout-ZIP, watch-history.json oder watch-history.html direkt lokal im Browser. Noch keine Datei auf diesem Gerät? Starte das interaktive Beispiel mit einem Klick.",
    trySampleCta: "Interaktives Beispiel öffnen",
    copyDesktop: "Link für Desktop kopieren",
    copied: "Link kopiert",
    getTakeoutCta: "Google Takeout ZIP holen",
    previewBadge: "Interaktive Beispielvorschau",
    previewHeading: "Das erwartet dich im Dashboard",
    previewSubline: "2026-Beispieldaten — teste Charts, Story Recap, KI-Roast & Share-Cards sofort.",
    statPlays: "Beispiel-Aufrufe",
    statChannels: "Kanäle",
    statPeakHour: "Spitzenzeit",
    topChannelsLabel: "Top-Kanäle im Beispiel",
    playsUnit: "Aufrufe",
    roastEyebrow: "KI-Roast-Vorschau",
    features: ["7-Folien Story Recap", "KI-Roast & Beleg", "DNA-Share-Card"],
    openFullSampleCta: "Komplettes Beispiel öffnen",
    spotifyLink: "Spotify-Statistiken gesucht?",
  },
  fr: {
    eyebrow: "Tableau de bord YouTube · 100 % Local",
    heading: "Ouvrez vos stats YouTube — ou testez l’exemple interactif",
    subtitle:
      "Importez votre ZIP Google Takeout, watch-history.json ou watch-history.html localement dans votre navigateur. Pas encore de fichier sur cet appareil ? Explorez la démo complète en un clic.",
    trySampleCta: "Explorer l’exemple interactif",
    copyDesktop: "Envoyer le lien sur PC",
    copied: "Lien copié",
    getTakeoutCta: "Obtenir le ZIP Google Takeout",
    previewBadge: "Aperçu interactif de démo",
    previewHeading: "Ce qui s’ouvre dans votre tableau de bord",
    previewSubline: "Jeu de données 2026 de démonstration — graphiques, Story Recap, Roast IA et cartes.",
    statPlays: "Vues démo",
    statChannels: "Chaînes",
    statPeakHour: "Heure pic",
    topChannelsLabel: "Top chaînes dans la démo",
    playsUnit: "vues",
    roastEyebrow: "Aperçu Roast IA",
    features: ["Story Recap 7 slides", "Roast IA & Reçu", "Carte ADN"],
    openFullSampleCta: "Ouvrir l’exemple complet",
    spotifyLink: "Vous cherchez vos stats Spotify ?",
  },
  es: {
    eyebrow: "Panel de YouTube · 100 % Local",
    heading: "Abre tus estadísticas de YouTube — o prueba la demo en vivo",
    subtitle:
      "Importa tu ZIP de Google Takeout, watch-history.json o watch-history.html localmente en tu navegador. ¿Sin archivo en este dispositivo? Explora el panel interactivo al instante.",
    trySampleCta: "Explorar ejemplo interactivo",
    copyDesktop: "Enviar enlace a PC",
    copied: "Enlace copiado",
    getTakeoutCta: "Obtener ZIP de Google Takeout",
    previewBadge: "Vista previa interactiva de ejemplo",
    previewHeading: "Esto es lo que verás en el panel",
    previewSubline: "Datos de ejemplo 2026 — explora gráficos, Story Recap, Roast IA y tarjetas al instante.",
    statPlays: "Vistas demo",
    statChannels: "Canales",
    statPeakHour: "Hora pico",
    topChannelsLabel: "Top canales del ejemplo",
    playsUnit: "vistas",
    roastEyebrow: "Vista previa Roast IA",
    features: ["Story Recap 7 slides", "Roast IA y Recibo", "Tarjeta ADN"],
    openFullSampleCta: "Abrir ejemplo completo",
    spotifyLink: "¿Buscas estadísticas de Spotify?",
  },
  ja: {
    eyebrow: "YouTube ダッシュボード · 100% ローカル処理",
    heading: "YouTube 視聴履歴を分析 — またはサンプルを今すぐ体験",
    subtitle:
      "Google Takeout の ZIP・watch-history.json・watch-history.html をブラウザ内で安全に分析します。この端末にファイルがなくても、ワンタップでサンプルダッシュボードを体験できます。",
    trySampleCta: "サンプルを今すぐ体験",
    copyDesktop: "PC 用リンクをコピー",
    copied: "コピーしました",
    getTakeoutCta: "Google Takeout ZIP を取得",
    previewBadge: "インタラクティブ サンプルプレビュー",
    previewHeading: "ダッシュボードで見られる内容",
    previewSubline: "2026年サンプルデータ — ランキング・ストーリー・AI毒舌診断・シェアカードを体験。",
    statPlays: "サンプル再生",
    statChannels: "チャンネル数",
    statPeakHour: "ピーク時間帯",
    topChannelsLabel: "サンプル上位チャンネル",
    playsUnit: "回",
    roastEyebrow: "AI 毒舌診断プレビュー",
    features: ["7枚ストーリー再生", "AI診断＆レシート", "DNAシェアカード"],
    openFullSampleCta: "フルサンプルを開く",
    spotifyLink: "Spotify の再生履歴を分析したいですか？",
  },
}

// Derived directly from createSampleYoutubeSession() 2026 summary
const SAMPLE_HIGHLIGHT_CHANNELS = [
  { name: "Veritasium", count: 153, barPct: 100 },
  { name: "Fireship", count: 130, barPct: 85 },
  { name: "Kurzgesagt – In a Nutshell", count: 116, barPct: 76 },
] as const

export default function DashboardEmptyState({
  locale,
  homeHref,
  backToHomeLabel,
  loadError,
  onBackToHome,
  onUploadComplete,
  onOpenSample,
}: DashboardEmptyStateProps) {
  const [showWaitPanel, setShowWaitPanel] = useState(false)
  const copy = EMPTY_STATE_COPY[locale] ?? EMPTY_STATE_COPY.en
  const roastPreview = getSampleRoastPreview("youtube", locale)
  const desktopUrl = `https://playbackstats.com${localizeHome(locale)}?period=2026#upload`

  return (
    <div className="relative mx-auto w-full max-w-5xl">
      <div className="pointer-events-none absolute inset-x-0 top-[-14rem] -z-10 flex justify-center overflow-hidden" aria-hidden="true">
        <div className="h-[26rem] w-[48rem] rounded-full bg-red-600/[0.07] blur-[140px]" />
      </div>

      {/* Top Header + Above-the-Fold Activation Controls (mobile & desktop) */}
      <header className="max-w-3xl">
        <div className="inline-flex items-center gap-2 rounded-full border border-red-400/25 bg-red-500/10 px-3 py-1 font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-red-200">
          <Film className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>{copy.eyebrow}</span>
        </div>

        <h1 className="mt-3.5 text-balance text-2xl font-semibold leading-tight tracking-tight text-white sm:text-4xl">
          {copy.heading}
        </h1>

        <p className="mt-2.5 text-pretty text-sm leading-6 text-zinc-400 sm:text-base">
          {copy.subtitle}
        </p>

        {loadError && (
          <div
            key="dashboard-load-error"
            role="alert"
            className="mt-4 flex items-start gap-2.5 rounded-2xl border border-red-500/25 bg-red-500/10 px-4 py-3 text-sm text-red-100"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-300" aria-hidden="true" />
            <span>{loadError}</span>
          </div>
        )}

        <div className="mt-5 flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => onOpenSample("dashboard_empty_hero")}
            className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-red-500 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-red-400 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-400 active:scale-[0.98]"
          >
            <Play className="h-4 w-4 fill-current shrink-0" aria-hidden="true" />
            <span>{copy.trySampleCta}</span>
          </button>

          <CopyDesktopLinkButton
            url={desktopUrl}
            label={copy.copyDesktop}
            copiedLabel={copy.copied}
            surface="youtube_dashboard_empty_hero"
            showNativeShare
            className="min-h-11 rounded-xl border-white/15 bg-white/[0.04] px-3.5 text-xs text-zinc-200 hover:border-white/25 hover:bg-white/[0.09]"
          />

          <a
            href="https://takeout.google.com/"
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => {
              trackEvent("takeout_outbound_click", { surface: "dashboard_empty_hero", locale })
              setShowWaitPanel(true)
            }}
            className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-white/12 bg-white/[0.03] px-3.5 py-2 text-xs font-medium text-zinc-200 transition-colors hover:border-white/25 hover:bg-white/[0.08] hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white/70"
          >
            <span>{copy.getTakeoutCta}</span>
            <ArrowUpRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          </a>
        </div>

        <TakeoutWaitPanel
          open={showWaitPanel}
          onDismiss={() => setShowWaitPanel(false)}
          onTrySample={() => onOpenSample("dashboard_empty_wait")}
          desktopUrl={desktopUrl}
          surface="takeout_wait_dashboard_empty"
          locale={locale}
        />
      </header>

      {/* Main 2-Column Studio Grid: Local Uploader + Visual Sample Dashboard Preview */}
      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1.08fr)_minmax(0,0.92fr)] lg:items-start">
        <section className="rounded-3xl border border-white/10 bg-[#111114] p-5 sm:p-6">
          <FileUploadForm
            locale={locale}
            surface="dashboard_empty"
            exportGuideHref={`${homeHref}#how-to-export`}
            onComplete={onUploadComplete}
          />
        </section>

        <article className="rounded-3xl border border-white/10 bg-[#111114] p-5 sm:p-6">
          <header className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-1 text-[11px] font-medium text-zinc-300">
              <Sparkles className="h-3 w-3 text-red-300 shrink-0" aria-hidden="true" />
              <span>{copy.previewBadge}</span>
            </span>
            <span className="rounded-full border border-red-400/25 bg-red-500/10 px-2.5 py-0.5 font-mono text-[11px] font-semibold tabular-nums text-red-200">
              2026
            </span>
          </header>

          <h2 className="mt-3 text-balance text-lg font-semibold tracking-tight text-white">
            {copy.previewHeading}
          </h2>
          <p className="mt-1 text-pretty text-xs leading-5 text-zinc-400">
            {copy.previewSubline}
          </p>

          {/* Compact Sample KPI Strip */}
          <dl className="mt-4 grid grid-cols-3 gap-2.5">
            <div className="rounded-2xl border border-white/[0.08] bg-white/[0.03] px-3 py-2.5">
              <dt className="text-[11px] text-zinc-400">{copy.statPlays}</dt>
              <dd className="mt-1 font-mono text-base font-semibold tabular-nums text-white">836</dd>
            </div>
            <div className="rounded-2xl border border-white/[0.08] bg-white/[0.03] px-3 py-2.5">
              <dt className="text-[11px] text-zinc-400">{copy.statChannels}</dt>
              <dd className="mt-1 font-mono text-base font-semibold tabular-nums text-white">16</dd>
            </div>
            <div className="rounded-2xl border border-white/[0.08] bg-white/[0.03] px-3 py-2.5">
              <dt className="flex items-center gap-1 text-[11px] text-zinc-400">
                <Clock3 className="h-3 w-3 shrink-0 text-red-300" aria-hidden="true" />
                <span>{copy.statPeakHour}</span>
              </dt>
              <dd className="mt-1 font-mono text-base font-semibold tabular-nums text-white">23:00</dd>
            </div>
          </dl>

          {/* Sample Top 3 Channels */}
          <div className="mt-4">
            <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-zinc-500">
              {copy.topChannelsLabel}
            </p>
            <ol className="mt-2.5 space-y-2.5">
              {SAMPLE_HIGHLIGHT_CHANNELS.map((channel, index) => (
                <li key={channel.name} className="space-y-1">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="min-w-0 truncate font-medium text-zinc-200">
                      <span className="mr-2 font-mono text-zinc-500 tabular-nums">#{index + 1}</span>
                      {channel.name}
                    </span>
                    <span className="shrink-0 font-mono text-zinc-400 tabular-nums">
                      {channel.count} {copy.playsUnit}
                    </span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/[0.06]" aria-hidden="true">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-red-500 to-rose-400"
                      style={{ width: `${channel.barPct}%` }}
                    />
                  </div>
                </li>
              ))}
            </ol>
          </div>

          {/* Sample Localized AI Roast Teaser */}
          <div className="mt-4 rounded-2xl border border-amber-400/20 bg-amber-400/[0.06] p-3.5">
            <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-amber-200">
              <Flame className="h-3.5 w-3.5 shrink-0 text-amber-300" aria-hidden="true" />
              <span>{copy.roastEyebrow}</span>
              <span className="text-amber-300/50" aria-hidden="true">·</span>
              <span className="truncate font-normal normal-case tracking-normal text-amber-100">
                {roastPreview.badge}
              </span>
            </div>
            <p className="mt-1.5 text-xs leading-5 text-zinc-200">
              “{roastPreview.verdict}”
            </p>
          </div>

          {/* Feature Chips */}
          <ul className="mt-4 flex flex-wrap gap-1.5 text-[11px] text-zinc-300" role="list">
            <li className="inline-flex items-center gap-1 rounded-full border border-white/10 bg-white/[0.03] px-2.5 py-1">
              <Play className="h-3 w-3 text-red-300" aria-hidden="true" />
              <span>{copy.features[0]}</span>
            </li>
            <li className="inline-flex items-center gap-1 rounded-full border border-white/10 bg-white/[0.03] px-2.5 py-1">
              <Flame className="h-3 w-3 text-amber-300" aria-hidden="true" />
              <span>{copy.features[1]}</span>
            </li>
            <li className="inline-flex items-center gap-1 rounded-full border border-white/10 bg-white/[0.03] px-2.5 py-1">
              <ImageIcon className="h-3 w-3 text-zinc-300" aria-hidden="true" />
              <span>{copy.features[2]}</span>
            </li>
          </ul>

          <footer className="mt-5 border-t border-white/[0.08] pt-4">
            <button
              type="button"
              onClick={() => onOpenSample("dashboard_empty_preview")}
              className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-red-400/30 bg-red-500/15 px-4 py-2.5 text-sm font-semibold text-red-100 transition-colors hover:border-red-400/45 hover:bg-red-500/25 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-400 active:scale-[0.99]"
            >
              <span>{copy.openFullSampleCta}</span>
              <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
            </button>
          </footer>
        </article>
      </div>

      {/* Bottom Secondary Links */}
      <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.08] pt-5 text-xs text-zinc-400">
        <Button
          type="button"
          variant="ghost"
          onClick={onBackToHome}
          className="min-h-10 px-3 text-xs text-zinc-400 hover:bg-white/[0.06] hover:text-white"
        >
          <ArrowLeft className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
          <span>{backToHomeLabel}</span>
        </Button>

        <div className="flex flex-wrap items-center gap-1.5">
          <Link
            href={localizeSpotifyPath(locale)}
            className="inline-flex min-h-10 items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-medium text-emerald-300 transition-colors hover:bg-emerald-500/10 hover:text-emerald-200"
          >
            <Music2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>{copy.spotifyLink}</span>
            <ArrowRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          </Link>
          <Link
            href={localizeAppleMusicPath(locale)}
            className="inline-flex min-h-10 items-center rounded-lg px-2.5 py-2 text-xs font-medium text-zinc-400 transition-colors hover:bg-white/[0.06] hover:text-white"
          >
            Apple Music
          </Link>
          <Link
            href={localizeTikTokPath(locale)}
            className="inline-flex min-h-10 items-center rounded-lg px-2.5 py-2 text-xs font-medium text-zinc-400 transition-colors hover:bg-white/[0.06] hover:text-white"
          >
            TikTok
          </Link>
          <Link
            href={localizeYoutubeMusicPath(locale)}
            className="inline-flex min-h-10 items-center rounded-lg px-2.5 py-2 text-xs font-medium text-zinc-400 transition-colors hover:bg-white/[0.06] hover:text-white"
          >
            YT Music
          </Link>
        </div>
      </div>
    </div>
  )
}

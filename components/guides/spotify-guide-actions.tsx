"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { useState } from "react"
import { ArrowRight, CheckCircle2, Clock3, ExternalLink, Play, X } from "lucide-react"

import CopyDesktopLinkButton from "@/components/copy-desktop-link-button"
import SpotifyInteractivePreview from "@/components/spotify/spotify-interactive-preview"
import SpotifyUpload from "@/components/spotify/spotify-upload"
import { Button } from "@/components/ui/button"
import { trackEvent, type AnalyticsProperties } from "@/lib/analytics"
import type { Locale } from "@/lib/i18n"
import type { SpotifyAnalysisRange, SpotifyDataset } from "@/lib/spotify-analysis"
import { setSpotifyDatasetSession } from "@/lib/spotify-dataset-store"
import { localizeSpotifyPath } from "@/lib/spotify-i18n"

export type SpotifyGuideSlug =
  | "spotify-extended-streaming-history"
  | "how-to-see-old-spotify-wrapped"
  | "how-to-see-spotify-hours-listened"

const DEFAULT_STEPS_LABEL: Record<Locale, string> = {
  en: "See step-by-step guide",
  de: "Schritt-für-Schritt-Anleitung",
  fr: "Voir le guide étape par étape",
  es: "Ver guía paso a paso",
  ja: "エクスポート手順を見る",
}

const WAIT_PANEL_COPY: Record<
  Locale,
  {
    eyebrow: string
    title: string
    tips: [string, string]
    trySample: string
    copyDesktop: string
    copiedDesktop: string
    dismissAria: string
  }
> = {
  en: {
    eyebrow: "Spotify Privacy opened in a new tab",
    title: "While Spotify prepares your archive",
    tips: [
      "Check Extended streaming history and leave Technical log information unchecked.",
      "Click Confirm in Spotify’s email right away—archives usually arrive within days (up to 30 days).",
    ],
    trySample: "Try interactive sample",
    copyDesktop: "Copy link for desktop",
    copiedDesktop: "Link copied",
    dismissAria: "Dismiss Spotify export reminder",
  },
  de: {
    eyebrow: "Spotify-Datenschutz im neuen Tab geöffnet",
    title: "Während Spotify dein Archiv vorbereitet",
    tips: [
      "Wähle „Erweiterter Streaming-Verlauf“ und lasse „Technische Protokollinformationen“ deaktiviert.",
      "Bestätige sofort die E-Mail von Spotify – das Archiv kommt meist in wenigen Tagen (bis zu 30 Tage).",
    ],
    trySample: "Interaktives Beispiel testen",
    copyDesktop: "Link für Desktop kopieren",
    copiedDesktop: "Link kopiert",
    dismissAria: "Spotify-Export-Hinweis schließen",
  },
  fr: {
    eyebrow: "Confidentialité Spotify ouverte dans un nouvel onglet",
    title: "Pendant que Spotify prépare votre archive",
    tips: [
      "Cochez « Historique de streaming étendu » et laissez « Informations techniques » décoché.",
      "Cliquez sur Confirmer dans l’e-mail de Spotify — l’archive arrive souvent en quelques jours (jusqu’à 30 jours).",
    ],
    trySample: "Tester l’exemple interactif",
    copyDesktop: "Copier le lien pour ordinateur",
    copiedDesktop: "Lien copié",
    dismissAria: "Fermer le rappel d’export Spotify",
  },
  es: {
    eyebrow: "Privacidad de Spotify abierta en otra pestaña",
    title: "Mientras Spotify prepara tu archivo",
    tips: [
      "Marca «Historial de reproducción ampliado» y deja sin marcar «Información técnica de registro».",
      "Confirma el correo de Spotify al instante: el archivo suele llegar en unos días (hasta 30 días).",
    ],
    trySample: "Probar ejemplo interactivo",
    copyDesktop: "Copiar enlace para PC",
    copiedDesktop: "Enlace copiado",
    dismissAria: "Cerrar recordatorio de exportación de Spotify",
  },
  ja: {
    eyebrow: "Spotify プライバシーページを別タブで開きました",
    title: "Spotify のデータ準備を待つあいだに",
    tips: [
      "「拡張ストリーミング履歴」にチェックを入れ、「技術ログ情報」は外したままリクエストしてください。",
      "すぐ届く確認メールのリンクをクリックすると準備が始まります（通常数日〜最大30日）。",
    ],
    trySample: "サンプルを今すぐ試す",
    copyDesktop: "PC用にリンクをコピー",
    copiedDesktop: "コピーしました",
    dismissAria: "Spotify エクスポート案内を閉じる",
  },
}

interface SpotifyGuideActionsProps {
  guide: SpotifyGuideSlug
  locale?: Locale
  openPrivacyLabel?: string
  secondaryHref?: string
  secondaryLabel?: string
  samplePeriod?: "2026" | "all"
  sampleLabel?: string
  showSampleCta?: boolean
}

export function SpotifyGuideActions({
  guide,
  locale = "en",
  openPrivacyLabel = "Open Spotify Account Privacy",
  secondaryHref = "#steps-title",
  secondaryLabel,
  samplePeriod = "2026",
  sampleLabel = "Try interactive sample",
  showSampleCta = true,
}: SpotifyGuideActionsProps) {
  const router = useRouter()
  const [showWaitPanel, setShowWaitPanel] = useState(false)
  const spotifyPath = localizeSpotifyPath(locale)
  const resolvedSecondaryLabel = secondaryLabel ?? DEFAULT_STEPS_LABEL[locale] ?? DEFAULT_STEPS_LABEL.en
  const waitCopy = WAIT_PANEL_COPY[locale] ?? WAIT_PANEL_COPY.en
  const desktopUrl = `https://playbackstats.com${spotifyPath}#spotify-upload`

  const handleOpenSample = (surface: "guide_hero" | "guide_spotify_wait") => {
    trackEvent("sample_recap_open", {
      platform: "spotify",
      locale,
      surface,
      guide,
      period: samplePeriod,
    })
    router.push(
      samplePeriod === "2026" ? `${spotifyPath}?sample=1&period=2026` : `${spotifyPath}?sample=1`,
    )
  }

  return (
    <div>
      <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
        <Button asChild className="h-11 bg-[#1DB954] font-semibold text-zinc-950 hover:bg-[#1ed760]">
          <a
            href="https://www.spotify.com/account/privacy/"
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => {
              trackEvent("spotify_privacy_outbound_click", {
                platform: "spotify",
                locale,
                surface: `guide_hero_${guide}`,
              })
              setShowWaitPanel(true)
            }}
          >
            <span>{openPrivacyLabel}</span>
            <ExternalLink className="ml-2 h-4 w-4" aria-hidden="true" />
          </a>
        </Button>

        {showSampleCta && (
          <Button
            type="button"
            variant="ghost"
            onClick={() => handleOpenSample("guide_hero")}
            className="h-11 border border-[#1DB954]/35 bg-[#1DB954]/15 px-4 font-semibold text-emerald-50 hover:bg-[#1DB954]/25 hover:text-white"
          >
            <Play className="mr-2 h-3.5 w-3.5 fill-current text-[#4ade80]" aria-hidden="true" />
            <span>{sampleLabel}</span>
          </Button>
        )}

        <Button
          asChild
          variant="outline"
          className="h-11 border-white/15 bg-white/[0.04] text-white hover:bg-white/[0.09] hover:text-white"
        >
          <Link
            href={secondaryHref}
            onClick={() =>
              trackEvent("guide_steps_jump_click", {
                platform: "spotify",
                locale,
                guide,
                target: secondaryHref,
              })
            }
          >
            <span>{resolvedSecondaryLabel}</span>
            <ArrowRight className="ml-2 h-4 w-4" aria-hidden="true" />
          </Link>
        </Button>
      </div>

      {showWaitPanel && (
        <div
          role="region"
          aria-label={waitCopy.title}
          className="mt-4 rounded-2xl border border-[#1DB954]/25 bg-zinc-950/85 p-4 text-left text-xs text-zinc-300"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.14em] text-[#4ade80]">
                <Clock3 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{waitCopy.eyebrow}</span>
              </p>
              <p className="mt-1.5 text-sm font-semibold text-white">{waitCopy.title}</p>
            </div>
            <button
              type="button"
              onClick={() => setShowWaitPanel(false)}
              aria-label={waitCopy.dismissAria}
              className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-white/[0.04] text-zinc-400 transition-colors hover:bg-white/10 hover:text-white"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>

          <ul className="mt-3 space-y-2 leading-5 text-zinc-300">
            {waitCopy.tips.map((tip) => (
              <li key={tip} className="flex items-start gap-2">
                <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#4ade80]" aria-hidden="true" />
                <span>{tip}</span>
              </li>
            ))}
          </ul>

          <div className="mt-3.5 flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => handleOpenSample("guide_spotify_wait")}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#1DB954]/35 bg-[#1DB954]/15 px-3 text-xs font-medium text-emerald-100 transition-colors hover:bg-[#1DB954]/25"
            >
              <Play className="h-3 w-3 fill-current text-[#4ade80]" aria-hidden="true" />
              <span>{waitCopy.trySample}</span>
            </button>
            <CopyDesktopLinkButton
              url={desktopUrl}
              label={waitCopy.copyDesktop}
              copiedLabel={waitCopy.copiedDesktop}
              surface={`spotify_wait_guide_${guide}`}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-white/15 bg-white/[0.05] px-3 text-xs font-medium text-zinc-200 transition-colors hover:bg-white/10 hover:text-white"
            />
          </div>
        </div>
      )}
    </div>
  )
}

interface SpotifyGuideInlineUploadProps {
  guide: SpotifyGuideSlug
  locale?: Locale
  defaultRange?: SpotifyAnalysisRange
}

export function SpotifyGuideInlineUpload({
  guide,
  locale = "en",
  defaultRange = "all",
}: SpotifyGuideInlineUploadProps) {
  const router = useRouter()
  const spotifyPath = localizeSpotifyPath(locale)

  const handleComplete = (dataset: SpotifyDataset) => {
    setSpotifyDatasetSession({ dataset, range: defaultRange })
    router.push(spotifyPath)
  }

  const handleOpenSample = () => {
    trackEvent("sample_recap_open", {
      platform: "spotify",
      locale,
      surface: "guide_upload",
      guide,
    })
    router.push(
      defaultRange === "year:2026" ? `${spotifyPath}?sample=1&period=2026` : `${spotifyPath}?sample=1`,
    )
  }

  return (
    <SpotifyUpload
      surface="guide"
      locale={locale}
      exportGuideHref="#steps-title"
      onComplete={handleComplete}
      onOpenSample={handleOpenSample}
    />
  )
}

interface SpotifyGuidePreviewProps {
  guide: SpotifyGuideSlug
  locale?: Locale
  defaultPeriod?: "2026" | "all"
  heading?: string
  subheading?: string
  className?: string
}

export function SpotifyGuidePreview({
  guide,
  locale = "en",
  defaultPeriod = "2026",
  heading,
  subheading,
  className = "mt-16 scroll-mt-24 sm:mt-20",
}: SpotifyGuidePreviewProps) {
  const router = useRouter()
  const spotifyPath = localizeSpotifyPath(locale)

  const handleOpenSample = (
    nextRange: SpotifyAnalysisRange,
    surface: string,
    meta?: AnalyticsProperties,
  ) => {
    trackEvent("sample_recap_open", {
      platform: "spotify",
      locale,
      surface,
      guide,
      ...meta,
    })
    router.push(
      nextRange === "year:2026" ? `${spotifyPath}?sample=1&period=2026` : `${spotifyPath}?sample=1`,
    )
  }

  return (
    <SpotifyInteractivePreview
      locale={locale}
      onOpenSample={handleOpenSample}
      embedded
      uploadHref="#guide-upload"
      defaultPeriod={defaultPeriod}
      heading={heading}
      subheading={subheading}
      className={className}
    />
  )
}

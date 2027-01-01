"use client"

import { ArrowUpRight } from "lucide-react"

import type { Locale } from "@/lib/i18n"

type ResumePlatform = "youtube" | "spotify" | "youtube-music"

interface ResumeBannerCopy {
  titleYoutube: string
  titleSpotify: string
  titleYoutubeMusic: string
  bodyYoutube: string
  bodySpotify: string
  bodyYoutubeMusic: string
  resume: string
  opening: string
  clear: string
}

const RESUME_COPY: Record<Locale, ResumeBannerCopy> = {
  en: {
    titleYoutube: "Your YouTube history is still ready locally",
    titleSpotify: "Your Spotify history is still ready locally",
    titleYoutubeMusic: "Your YouTube Music history is still ready locally",
    bodyYoutube: "{count} watch events kept in this browser — jump back without re-uploading.",
    bodySpotify: "{count} streams kept in this browser — jump back without re-uploading.",
    bodyYoutubeMusic: "{count} music plays kept in this browser — jump back without re-uploading.",
    resume: "Resume",
    opening: "Opening…",
    clear: "Clear",
  },
  de: {
    titleYoutube: "Dein YouTube-Verlauf ist noch lokal bereit",
    titleSpotify: "Dein Spotify-Verlauf ist noch lokal bereit",
    titleYoutubeMusic: "Dein YouTube-Music-Verlauf ist noch lokal bereit",
    bodyYoutube: "{count} Aufrufe im Browser gespeichert — direkt zurück ohne erneuten Upload.",
    bodySpotify: "{count} Streams im Browser gespeichert — direkt zurück ohne erneuten Upload.",
    bodyYoutubeMusic: "{count} Wiedergaben im Browser gespeichert — direkt zurück ohne erneuten Upload.",
    resume: "Fortsetzen",
    opening: "Wird geöffnet…",
    clear: "Löschen",
  },
  fr: {
    titleYoutube: "Votre historique YouTube est toujours prêt localement",
    titleSpotify: "Votre historique Spotify est toujours prêt localement",
    titleYoutubeMusic: "Votre historique YouTube Music est toujours prêt localement",
    bodyYoutube: "{count} vidéos conservées dans ce navigateur — reprenez sans réimporter.",
    bodySpotify: "{count} écoutes conservées dans ce navigateur — reprenez sans réimporter.",
    bodyYoutubeMusic: "{count} écoutes conservées dans ce navigateur — reprenez sans réimporter.",
    resume: "Reprendre",
    opening: "Ouverture…",
    clear: "Effacer",
  },
  es: {
    titleYoutube: "Tu historial de YouTube sigue listo localmente",
    titleSpotify: "Tu historial de Spotify sigue listo localmente",
    titleYoutubeMusic: "Tu historial de YouTube Music sigue listo localmente",
    bodyYoutube: "{count} reproducciones guardadas en este navegador — vuelve sin volver a subir.",
    bodySpotify: "{count} reproducciones guardadas en este navegador — vuelve sin volver a subir.",
    bodyYoutubeMusic: "{count} reproducciones guardadas en este navegador — vuelve sin volver a subir.",
    resume: "Reanudar",
    opening: "Abriendo…",
    clear: "Borrar",
  },
  ja: {
    titleYoutube: "直前のYouTube履歴がブラウザ内に残っています",
    titleSpotify: "直前のSpotify履歴がブラウザ内に残っています",
    titleYoutubeMusic: "直前のYouTube Music履歴がブラウザ内に残っています",
    bodyYoutube: "{count} 件の視聴履歴をローカル保持中 — 再アップロードなしで続きを見られます。",
    bodySpotify: "{count} 件の再生履歴をローカル保持中 — 再アップロードなしで続きを見られます。",
    bodyYoutubeMusic: "{count} 件の再生履歴をローカル保持中 — 再アップロードなしで続きを見られます。",
    resume: "続きを見る",
    opening: "読み込み中…",
    clear: "消去",
  },
}

const ACCENT: Record<
  ResumePlatform,
  {
    wrapper: string
    title: string
    primaryBtn: string
  }
> = {
  youtube: {
    wrapper: "border-emerald-400/30 bg-emerald-500/[0.08]",
    title: "text-emerald-100",
    primaryBtn: "bg-emerald-400 text-zinc-950 hover:bg-emerald-300",
  },
  spotify: {
    wrapper: "border-[#1DB954]/35 bg-[#1DB954]/[0.1]",
    title: "text-emerald-100",
    primaryBtn: "bg-[#1DB954] text-zinc-950 hover:bg-[#1ed760]",
  },
  "youtube-music": {
    wrapper: "border-rose-400/35 bg-rose-500/[0.1]",
    title: "text-rose-100",
    primaryBtn: "bg-rose-400 text-zinc-950 hover:bg-rose-300",
  },
}

interface LocalSessionResumeBannerProps {
  platform: ResumePlatform
  locale?: Locale
  recordCount: number
  isResuming?: boolean
  onResume: () => void
  onClear: () => void
}

export default function LocalSessionResumeBanner({
  platform,
  locale = "en",
  recordCount,
  isResuming = false,
  onResume,
  onClear,
}: LocalSessionResumeBannerProps) {
  const copy = RESUME_COPY[locale] ?? RESUME_COPY.en
  const accent = ACCENT[platform]
  const title =
    platform === "spotify"
      ? copy.titleSpotify
      : platform === "youtube-music"
        ? copy.titleYoutubeMusic
        : copy.titleYoutube
  const bodyTemplate =
    platform === "spotify"
      ? copy.bodySpotify
      : platform === "youtube-music"
        ? copy.bodyYoutubeMusic
        : copy.bodyYoutube

  return (
    <div
      className={`mb-3.5 flex flex-col gap-2.5 rounded-2xl border p-3.5 text-left sm:flex-row sm:items-center sm:justify-between ${accent.wrapper}`}
    >
      <div className="min-w-0">
        <p className={`text-xs font-semibold ${accent.title}`}>{title}</p>
        <p className="mt-0.5 text-[11px] leading-5 text-zinc-300">
          {bodyTemplate.replace("{count}", recordCount.toLocaleString("en-US"))}
        </p>
      </div>
      <div className="flex shrink-0 items-center gap-2">
        <button
          type="button"
          disabled={isResuming}
          onClick={onResume}
          className={`inline-flex min-h-9 items-center gap-1.5 rounded-xl px-3.5 text-xs font-semibold transition-colors disabled:opacity-70 ${accent.primaryBtn}`}
        >
          <span>{isResuming ? copy.opening : copy.resume}</span>
          <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={onClear}
          className="inline-flex min-h-9 items-center rounded-xl border border-white/15 bg-white/[0.04] px-3 text-xs font-medium text-zinc-300 transition-colors hover:bg-white/[0.1] hover:text-white"
        >
          {copy.clear}
        </button>
      </div>
    </div>
  )
}

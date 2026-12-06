"use client"

import Link from "next/link"
import { ArrowUpRight, CheckCircle2, Clock3, Play, Sparkles, X } from "lucide-react"

import CopyDesktopLinkButton from "@/components/copy-desktop-link-button"
import type { Locale } from "@/lib/i18n"
import { getActivePromoOffer, type PromoDestination } from "@/lib/promo-config"

interface TakeoutWaitCopy {
  regionLabel: string
  heading: string
  dismissLabel: string
  tipBeforeProduct: string
  productName: string
  tipBetween: string
  historyLabel: string
  tipAfter: string
  copyLinkLabel: string
  copiedLabel: string
  sampleCta: string
  promoText: Record<PromoDestination, string>
}

const TAKEOUT_WAIT_COPY: Record<Locale, TakeoutWaitCopy> = {
  en: {
    regionLabel: "While Google prepares your Takeout archive",
    heading: "Google Takeout usually takes 1–5 min to email your ZIP",
    dismissLabel: "Dismiss Takeout waiting guide",
    tipBeforeProduct: "Quick tip: deselect all, pick ",
    productName: "YouTube and YouTube Music",
    tipBetween: ", and leave only ",
    historyLabel: "history",
    tipAfter: " checked so it finishes fast.",
    copyLinkLabel: "Copy link to come back",
    copiedLabel: "Link copied",
    sampleCta: "Preview sample dashboard",
    promoText: {
      newyear2027ai: "Waiting for Takeout? Turn 1 photo into a 10s Goodbye 2026 fireworks video",
      videoeffectsai: "Waiting for Takeout? Turn 1 photo into a 9:16 AI video effect with synced audio",
    },
  },
  de: {
    regionLabel: "Während Google dein Takeout-Archiv erstellt",
    heading: "Google Takeout sendet deine ZIP meist in 1–5 Min. per E-Mail",
    dismissLabel: "Takeout-Wartehinweis schließen",
    tipBeforeProduct: "Kurz-Tipp: Klicke „Auswahl aufheben“, wähle ",
    productName: "YouTube und YouTube Music",
    tipBetween: " und lasse nur ",
    historyLabel: "Verlauf",
    tipAfter: " aktiv — so geht es am schnellsten.",
    copyLinkLabel: "Link zum Zurückkehren kopieren",
    copiedLabel: "Link kopiert",
    sampleCta: "Beispiel-Dashboard ansehen",
    promoText: {
      newyear2027ai: "Während Takeout lädt: Aus 1 Foto ein 10-Sek.-Feuerwerksvideo für 2027 erstellen",
      videoeffectsai: "Während Takeout lädt: Aus 1 Foto einen 9:16-KI-Videoclip mit Ton erstellen",
    },
  },
  fr: {
    regionLabel: "Pendant que Google prépare votre archive Takeout",
    heading: "Google Takeout envoie votre ZIP par e-mail en 1 à 5 min",
    dismissLabel: "Fermer le guide d’attente Takeout",
    tipBeforeProduct: "Astuce : cliquez sur « Tout désélectionner », cochez ",
    productName: "YouTube et YouTube Music",
    tipBetween: " puis gardez uniquement ",
    historyLabel: "historique",
    tipAfter: " pour accélérer l’export.",
    copyLinkLabel: "Copier le lien pour revenir",
    copiedLabel: "Lien copié",
    sampleCta: "Explorer le tableau de bord démo",
    promoText: {
      newyear2027ai: "En attendant Takeout : créez une vidéo feux d’artifice 2027 de 10 s avec 1 photo",
      videoeffectsai: "En attendant Takeout : transformez 1 photo en clip vidéo IA 9:16 avec audio",
    },
  },
  es: {
    regionLabel: "Mientras Google prepara tu archivo de Takeout",
    heading: "Google Takeout suele tardar 1–5 min en enviar tu ZIP por correo",
    dismissLabel: "Cerrar aviso de espera de Takeout",
    tipBeforeProduct: "Consejo rápido: pulsa «Anular toda la selección», elige ",
    productName: "YouTube y YouTube Music",
    tipBetween: " y deja marcado solo ",
    historyLabel: "historial",
    tipAfter: " para que termine rápido.",
    copyLinkLabel: "Copiar enlace para volver",
    copiedLabel: "Enlace copiado",
    sampleCta: "Ver panel de ejemplo",
    promoText: {
      newyear2027ai: "¿Esperando Takeout? Convierte 1 foto en un video de fuegos artificiales 2027",
      videoeffectsai: "¿Esperando Takeout? Crea un clip de video IA 9:16 con audio desde 1 foto",
    },
  },
  ja: {
    regionLabel: "Google Takeout の作成完了を待つ間のガイド",
    heading: "Google Takeout の ZIP は通常 1〜5 分でメールに届きます",
    dismissLabel: "Takeout 待機ガイドを閉じる",
    tipBeforeProduct: "時短のコツ：「選択をすべて解除」を押し、",
    productName: "YouTube と YouTube Music",
    tipBetween: " の中から ",
    historyLabel: "履歴",
    tipAfter: " だけを残すと数分で完了します。",
    copyLinkLabel: "戻る用リンクをコピー",
    copiedLabel: "コピーしました",
    sampleCta: "サンプル画面を体験",
    promoText: {
      newyear2027ai: "待ち時間に：写真1枚から 2026→2027 花火ショート動画（10秒）を作成",
      videoeffectsai: "待ち時間に：写真1枚から音ハメ 9:16 AI 動画エフェクトを作成",
    },
  },
}

interface TakeoutWaitPanelProps {
  open: boolean
  onDismiss: () => void
  onTrySample?: () => void
  desktopUrl?: string
  surface: string
  locale?: Locale
}

export default function TakeoutWaitPanel({
  open,
  onDismiss,
  onTrySample,
  desktopUrl,
  surface,
  locale = "en",
}: TakeoutWaitPanelProps) {
  if (!open) return null

  const copy = TAKEOUT_WAIT_COPY[locale] ?? TAKEOUT_WAIT_COPY.en
  const promo = getActivePromoOffer("takeout_wait")
  const isAmber = promo.accent === "amber"
  const sampleHref = locale === "en" ? "/dashboard?sample=1" : `/dashboard?sample=1&lang=${locale}`

  return (
    <div
      role="region"
      aria-label={copy.regionLabel}
      className="mt-3 overflow-hidden rounded-2xl border border-white/12 bg-zinc-900/90 p-4 text-left shadow-xl shadow-black/40 animate-fade-in"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2 text-xs font-semibold text-white">
          <Clock3 className="h-4 w-4 shrink-0 text-red-300" aria-hidden="true" />
          <span>{copy.heading}</span>
        </div>
        <button
          type="button"
          onClick={onDismiss}
          aria-label={copy.dismissLabel}
          className="rounded-lg p-1 text-zinc-500 transition-colors hover:bg-white/10 hover:text-white"
        >
          <X className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>

      <p className="mt-2 flex items-start gap-2 text-xs leading-5 text-zinc-400">
        <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400" aria-hidden="true" />
        <span>
          {copy.tipBeforeProduct}
          <strong className="text-zinc-200">{copy.productName}</strong>
          {copy.tipBetween}
          <strong className="text-zinc-200">{copy.historyLabel}</strong>
          {copy.tipAfter}
        </span>
      </p>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <CopyDesktopLinkButton
          url={desktopUrl}
          surface={surface}
          label={copy.copyLinkLabel}
          copiedLabel={copy.copiedLabel}
          showNativeShare
        />
        {onTrySample ? (
          <button
            type="button"
            onClick={onTrySample}
            className="inline-flex min-h-8 items-center gap-1.5 rounded-lg border border-red-400/25 bg-red-500/10 px-2.5 py-1 text-xs font-medium text-red-200 transition-colors hover:bg-red-500/20 hover:text-white"
          >
            <Play className="h-3 w-3 fill-current" aria-hidden="true" />
            <span>{copy.sampleCta}</span>
          </button>
        ) : (
          <Link
            href={sampleHref}
            className="inline-flex min-h-8 items-center gap-1.5 rounded-lg border border-red-400/25 bg-red-500/10 px-2.5 py-1 text-xs font-medium text-red-200 transition-colors hover:bg-red-500/20 hover:text-white"
          >
            <Play className="h-3 w-3 fill-current" aria-hidden="true" />
            <span>{copy.sampleCta}</span>
          </Link>
        )}
      </div>

      <a
        href={promo.href}
        target="_blank"
        rel="noopener noreferrer"
        data-rybbit-event="promo_card_click"
        data-rybbit-prop-surface="takeout_wait"
        data-rybbit-prop-variant="wait_panel_strip"
        data-rybbit-prop-area="cta"
        data-rybbit-prop-destination={promo.destination}
        className={`mt-3 flex items-center gap-3 rounded-xl border p-2.5 transition-colors ${
          isAmber
            ? "border-amber-400/25 bg-amber-400/[0.08] hover:border-amber-300/40 hover:bg-amber-400/[0.14]"
            : "border-violet-400/25 bg-violet-400/[0.08] hover:border-violet-300/40 hover:bg-violet-400/[0.14]"
        }`}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={promo.posters.center}
          alt={promo.posters.alt}
          width={36}
          height={64}
          loading="lazy"
          className="h-12 w-7 shrink-0 rounded-md border border-white/15 object-cover"
        />
        <div className="min-w-0 flex-1">
          <div
            className={`flex items-center gap-1 text-[11px] font-semibold ${
              isAmber ? "text-amber-200" : "text-violet-200"
            }`}
          >
            <Sparkles className="h-3 w-3 shrink-0" aria-hidden="true" />
            <span className="truncate">{promo.badge}</span>
          </div>
          <p className="mt-0.5 text-xs leading-4 text-zinc-200">
            {copy.promoText[promo.destination] ?? promo.compactText}
          </p>
        </div>
        <ArrowUpRight
          className={`h-4 w-4 shrink-0 ${isAmber ? "text-amber-200" : "text-violet-200"}`}
          aria-hidden="true"
        />
      </a>
    </div>
  )
}

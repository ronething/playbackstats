import type { Metadata } from "next"
import Link from "next/link"
import { ArrowRight } from "lucide-react"

import PlaybackFooter from "@/components/playback-footer"
import PlaybackHeader from "@/components/playback-header"
import SharedOrbitView from "@/components/shared-orbit-view"
import { getRuntimeCloudflareContext } from "@/lib/cloudflare-env"
import { getViralPlatformMeta } from "@/lib/orbit-layout"
import { SHARE_SLUG_PATTERN } from "@/lib/viral-schema"
import { getSharedSnapshot } from "@/lib/viral-store"

export const dynamic = "force-dynamic"

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>
}): Promise<Metadata> {
  const { slug } = await params
  if (!SHARE_SLUG_PATTERN.test(slug)) {
    return {
      title: "Circle Not Found | Playback Stats",
      robots: { index: false, follow: false },
    }
  }

  const cf = await getRuntimeCloudflareContext()
  const snapshot = await getSharedSnapshot(cf.db, slug)
  if (!snapshot) {
    return {
      title: "Circle Link Expired | Playback Stats",
      robots: { index: false, follow: false },
    }
  }

  const { payload } = snapshot
  const platformMeta = getViralPlatformMeta(payload.platform)
  const platformName =
    payload.layout === "top12"
      ? `${platformMeta.label} Top 12`
      : `${platformMeta.label} ${platformMeta.circleNoun}`
  const title =
    payload.displayName === "YOU"
      ? `${payload.periodLabel} ${platformName} | Playback Stats`
      : `${payload.displayName}’s ${platformName} | Playback Stats`
  const top3 = payload.items
    .slice(0, 3)
    .map((item) => item.name)
    .join(", ")
  const pctPart = payload.percentile ? ` ${payload.percentile.headline}.` : ""
  const description = `#1 ${payload.items[0]?.name ?? ""} · Top 3: ${top3}.${pctPart} Make your own Circle privately in your browser on Playback Stats.`

  const ogImageUrl = `https://playbackstats.com/api/share/${slug}/og`

  return {
    title,
    description,
    robots: { index: false, follow: true },
    openGraph: {
      type: "website",
      siteName: "Playback Stats",
      title,
      description,
      url: `https://playbackstats.com/s/${slug}`,
      images: [
        {
          url: ogImageUrl,
          width: 1200,
          height: 630,
          alt: title,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [ogImageUrl],
    },
  }
}

export default async function SharedCirclePage({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  const cf = await getRuntimeCloudflareContext()
  const snapshot = SHARE_SLUG_PATTERN.test(slug)
    ? await getSharedSnapshot(cf.db, slug, { incrementView: true })
    : null

  return (
    <div className="dark flex min-h-screen flex-col bg-zinc-950 text-white">
      <PlaybackHeader />
      <main id="main-content" className="flex-1">
        {snapshot ? (
          <SharedOrbitView
            slug={snapshot.slug}
            payload={snapshot.payload}
            viewCount={snapshot.viewCount}
          />
        ) : (
          <div className="mx-auto flex max-w-xl flex-col items-center px-4 py-24 text-center">
            <span className="font-mono text-xs uppercase tracking-[0.18em] text-zinc-500">
              Playback Stats
            </span>
            <h1 className="mt-4 text-3xl font-bold tracking-[-0.03em] text-white">
              This share link has expired or been removed
            </h1>
            <p className="mt-3 text-sm leading-6 text-zinc-400">
              Shared Circle links expire automatically after 30 days or whenever their creator deletes them. You can still generate your own Circle locally in seconds.
            </p>
            <div className="mt-7 flex flex-wrap justify-center gap-3">
              <Link
                href="/"
                className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-white px-5 text-sm font-semibold text-zinc-950 hover:bg-zinc-200"
              >
                <span>YouTube Circle</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                href="/spotify"
                className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-white/15 bg-white/[0.06] px-5 text-sm font-semibold text-white hover:bg-white/12"
              >
                <span>Spotify Circle</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </div>
        )}
      </main>
      <PlaybackFooter />
    </div>
  )
}

import Link from "next/link"
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  FileArchive,
  FileSpreadsheet,
  FolderArchive,
  Lock,
  ShieldCheck,
} from "lucide-react"

import {
  AppleMusicGuideActions,
  AppleMusicGuideInlineUpload,
} from "@/components/guides/apple-music-guide-actions"
import JsonLd, { buildGuideStructuredData } from "@/components/json-ld"
import PlaybackFooter from "@/components/playback-footer"
import PlaybackHeader from "@/components/playback-header"
import { Button } from "@/components/ui/button"
import { localizeAppleMusicPath } from "@/lib/apple-music-i18n"
import { localizeHome, type Locale } from "@/lib/i18n"
import {
  getAppleMusicGuideAlternateLinks,
  getAppleMusicGuideContent,
  localizeAppleMusicGuidePath,
} from "@/lib/localized-apple-music-guides"
import { localizeSpotifyPath } from "@/lib/spotify-i18n"

const stepIcons = [Lock, CheckCircle2, FileArchive, FolderArchive] as const

interface AppleMusicGuideViewProps {
  locale?: Locale
}

export default function AppleMusicGuideView({ locale = "en" }: AppleMusicGuideViewProps) {
  const content = getAppleMusicGuideContent(locale)
  const appleMusicPath = localizeAppleMusicPath(locale)
  const guidePath = localizeAppleMusicGuidePath(locale)
  const canonicalUrl = `https://playbackstats.com${guidePath}`
  const alternateLinks = getAppleMusicGuideAlternateLinks(locale)

  const structuredData = buildGuideStructuredData({
    url: canonicalUrl,
    headline: content.structuredData.headline,
    description: content.structuredData.description,
    inLanguage: locale,
    imagePath: "/og-youtube.jpg",
    breadcrumbs: [
      {
        name: content.structuredData.appleMusicBreadcrumbName,
        url: `https://playbackstats.com${appleMusicPath}`,
      },
      {
        name: content.structuredData.pageBreadcrumbName,
        url: canonicalUrl,
      },
    ],
    faqs: [...content.faqSection.items],
  })

  return (
    <div className="dark flex min-h-screen flex-col bg-zinc-950 text-white">
      <JsonLd data={structuredData} />
      <PlaybackHeader
        activePlatform="apple-music"
        guideHref="#steps-title"
        currentPath={guidePath}
        locale={locale}
      />

      <main id="main-content" className="flex-1">
        <section className="relative overflow-hidden border-b border-white/[0.07]">
          <div className="pointer-events-none absolute inset-0">
            <div className="absolute left-[-14rem] top-[-16rem] h-[34rem] w-[34rem] rounded-full bg-[#FA233B]/[0.11] blur-[110px]" />
            <div className="absolute right-[-12rem] top-[4rem] h-[28rem] w-[28rem] rounded-full bg-[#FB5C74]/[0.06] blur-[110px]" />
            <div className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.025)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.025)_1px,transparent_1px)] bg-[size:48px_48px] [mask-image:linear-gradient(to_bottom,black,transparent_88%)]" />
          </div>

          <div className="relative mx-auto w-full max-w-5xl px-4 py-7 sm:px-6 sm:py-16 lg:px-8 lg:py-20">
            <nav aria-label="Breadcrumb" className="flex flex-wrap items-center justify-between gap-4">
              <Link
                href={appleMusicPath}
                className="inline-flex items-center gap-2 text-sm text-zinc-500 transition-colors hover:text-white"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                {content.hero.backLabel}
              </Link>
              <div className="flex flex-wrap items-center gap-3">
                {alternateLinks.map((alt) => (
                  <Link
                    key={alt.locale}
                    href={alt.href}
                    hrefLang={alt.locale}
                    lang={alt.locale}
                    className="text-xs font-medium text-zinc-500 transition-colors hover:text-white"
                  >
                    {alt.label}
                  </Link>
                ))}
              </div>
            </nav>

            <div className="mt-6 max-w-4xl sm:mt-10">
              <div className="inline-flex items-center gap-2 rounded-full border border-[#FA233B]/35 bg-[#FA233B]/[0.12] px-3 py-1.5 text-xs font-medium text-[#FECDD3]">
                <FileSpreadsheet className="h-3.5 w-3.5 text-[#FB5C74]" aria-hidden="true" />
                {content.hero.badge}
              </div>
              <h1
                className={`mt-5 font-bold text-white sm:mt-7 ${
                  locale === "ja"
                    ? "text-3xl leading-[1.24] tracking-[-0.02em] sm:text-5xl sm:leading-[1.2]"
                    : "text-balance text-4xl tracking-[-0.04em] sm:text-5xl lg:text-6xl"
                }`}
              >
                {content.hero.title}
              </h1>
              <p className="mt-5 max-w-3xl text-base leading-8 text-zinc-400 sm:mt-6 sm:text-lg">
                {content.hero.description}
              </p>
            </div>

            <div className="mt-6 grid gap-5 rounded-3xl border border-[#FA233B]/25 bg-white/[0.03] p-5 sm:mt-10 sm:gap-6 sm:p-8 lg:grid-cols-[1.05fr_0.95fr] lg:items-center lg:gap-8">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#FB5C74]">
                  QUICK START · PART 1 VS PART 2
                </p>
                <p className="mt-4 text-base leading-8 text-zinc-200">
                  Already downloaded your Apple Privacy archive? Drop the larger <strong>Part 1 ZIP</strong> right here — no unzipping needed. Our browser Web Worker unpacks{" "}
                  <code className="rounded bg-white/10 px-1.5 py-0.5 text-xs text-[#FECDD3]">
                    Apple_Media_Services.zip
                  </code>{" "}
                  locally and skips Game Center Part 2 automatically.
                </p>
                <div className="mt-5 flex items-start gap-2 rounded-2xl border border-white/10 bg-zinc-950/75 px-4 py-3 text-xs leading-6 text-zinc-300">
                  <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#FB5C74]" aria-hidden="true" />
                  <span>
                    Zero Apple ID login. IP addresses, GPS coordinates, device IDs, Click Activity, and payment details are never read or uploaded.
                  </span>
                </div>
                <AppleMusicGuideActions
                  locale={locale}
                  openPrivacyLabel={content.hero.openPrivacyLabel}
                  seeStepsLabel={content.hero.seeStepsLabel}
                  trySampleLabel={content.hero.trySampleLabel}
                />
              </div>

              <div
                id="guide-upload"
                className="rounded-[1.75rem] border border-white/10 bg-zinc-950/85 p-3 shadow-2xl shadow-black/30 sm:p-4"
              >
                <AppleMusicGuideInlineUpload locale={locale} />
              </div>
            </div>
          </div>
        </section>

        <article className="mx-auto w-full max-w-5xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
          <section aria-labelledby="steps-title">
            <div className="max-w-3xl">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#FB5C74]">
                PRIVACY.APPLE.COM EXPORT
              </p>
              <h2 id="steps-title" className="mt-4 text-balance text-2xl font-bold tracking-tight text-white sm:text-4xl">
                {content.stepsSection.title}
              </h2>
              <p className="mt-3 text-sm leading-7 text-zinc-400">{content.stepsSection.subtitle}</p>
            </div>

            <ol className="mt-8 grid gap-4 sm:grid-cols-2">
              {content.stepsSection.steps.map((step, index) => {
                const Icon = stepIcons[index]
                return (
                  <li key={step.title} className="rounded-3xl border border-white/[0.08] bg-white/[0.03] p-6 sm:p-7">
                    <div className="flex items-center justify-between">
                      <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#FA233B]/[0.14] text-[#FB5C74]">
                        <Icon className="h-5 w-5" aria-hidden="true" />
                      </span>
                      <span className="font-mono text-xs font-semibold text-zinc-600">0{index + 1}</span>
                    </div>
                    <h3 className="mt-6 text-lg font-semibold text-white">{step.title}</h3>
                    <p className="mt-3 text-sm leading-7 text-zinc-400">{step.detail}</p>
                    {step.tip ? (
                      <p className="mt-3 rounded-xl border border-[#FA233B]/20 bg-[#FA233B]/[0.07] px-3 py-2 text-xs text-[#FECDD3]">
                        {step.tip}
                      </p>
                    ) : null}
                  </li>
                )
              })}
            </ol>
          </section>

          <section aria-labelledby="files-title" className="mt-20 sm:mt-24">
            <div className="max-w-3xl">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#FB5C74]">ARCHIVE ANATOMY</p>
              <h2 id="files-title" className="mt-4 break-words text-2xl font-bold tracking-tight text-white [overflow-wrap:anywhere] sm:text-4xl">
                {content.filesSection.title}
              </h2>
            </div>

            <div className="mt-8 overflow-hidden rounded-3xl border border-white/10">
              <div
                role="region"
                aria-label={content.filesSection.caption}
                tabIndex={0}
                className="overflow-x-auto"
              >
                <table className="w-full min-w-[660px] border-collapse text-left text-sm">
                  <caption className="sr-only">{content.filesSection.caption}</caption>
                  <thead className="bg-white/[0.05] text-xs uppercase tracking-[0.12em] text-zinc-400">
                    <tr>
                      <th scope="col" className="px-5 py-4 font-semibold">File inside ZIP</th>
                      <th scope="col" className="px-5 py-4 font-semibold">Typical size</th>
                      <th scope="col" className="px-5 py-4 font-semibold">Role</th>
                      <th scope="col" className="px-5 py-4 font-semibold">Notes</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/[0.08] bg-white/[0.02]">
                    {content.filesSection.rows.map((row) => (
                      <tr key={row.file} className="align-top">
                        <th scope="row" className="px-5 py-4 font-mono text-xs font-semibold text-white">
                          {row.file}
                        </th>
                        <td className="px-5 py-4 font-mono text-xs text-zinc-400">{row.size}</td>
                        <td className="px-5 py-4 text-xs font-medium text-[#FDA4AF]">{row.role}</td>
                        <td className="px-5 py-4 text-xs leading-6 text-zinc-300">{row.notes}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </section>

          <section aria-labelledby="faq-title" className="mt-20 sm:mt-24">
            <div className="max-w-3xl">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#FB5C74]">FAQ</p>
              <h2 id="faq-title" className="mt-4 text-balance text-2xl font-bold tracking-tight text-white sm:text-4xl">
                {content.faqSection.title}
              </h2>
            </div>
            <div className="mt-10 grid gap-x-10 gap-y-8 md:grid-cols-2">
              {content.faqSection.items.map((faq) => (
                <section key={faq.question} className="border-t border-white/10 pt-5">
                  <h3 className="font-semibold text-white">{faq.question}</h3>
                  <p className="mt-2 text-sm leading-7 text-zinc-400">{faq.answer}</p>
                </section>
              ))}
            </div>
          </section>

          <section aria-labelledby="next-title" className="mt-20 sm:mt-24">
            <div className="rounded-3xl border border-[#FA233B]/25 bg-gradient-to-br from-[#FA233B]/[0.1] via-zinc-900/70 to-transparent p-7 sm:p-10">
              <h2 id="next-title" className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
                Ready to see your all-time Apple Music stats?
              </h2>
              <p className="mt-4 max-w-2xl text-sm leading-7 text-zinc-300 sm:text-base">
                Open the interactive analyzer with your Part 1 ZIP or test the live sample dashboard first.
              </p>
              <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
                <Button asChild className="h-11 bg-[#FA233B] font-semibold text-white hover:bg-[#e11d37]">
                  <Link href={appleMusicPath}>
                    Open Apple Music Analyzer
                    <ArrowRight className="ml-2 h-4 w-4" aria-hidden="true" />
                  </Link>
                </Button>
                <Button
                  asChild
                  variant="outline"
                  className="h-11 border-white/10 bg-white/[0.03] text-white hover:bg-white/[0.08] hover:text-white"
                >
                  <Link href={localizeSpotifyPath(locale)}>Spotify Analyzer</Link>
                </Button>
                <Button
                  asChild
                  variant="outline"
                  className="h-11 border-white/10 bg-white/[0.03] text-white hover:bg-white/[0.08] hover:text-white"
                >
                  <Link href={localizeHome(locale)}>YouTube Analyzer</Link>
                </Button>
              </div>
            </div>
          </section>
        </article>
      </main>

      <PlaybackFooter locale={locale} />
    </div>
  )
}

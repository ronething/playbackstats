import Link from "next/link"
import { Metadata } from "next"

import PlaybackFooter from "@/components/playback-footer"
import PlaybackHeader from "@/components/playback-header"
import { RECAP_PLUS_PRICE_LABEL } from "@/lib/recap-plus-config"

export const metadata: Metadata = {
  title: "Terms of Service | Playback Stats",
  description: "Terms of service and usage conditions for Playback Stats.",
  openGraph: {
    title: "Terms of Service | Playback Stats",
    description: "Terms of service and usage conditions for Playback Stats.",
    url: "https://playbackstats.com/terms",
  },
  twitter: {
    title: "Terms of Service | Playback Stats",
    description: "Terms of service and usage conditions for Playback Stats.",
  },
  alternates: {
    canonical: "https://playbackstats.com/terms",
  },
}

export default function TermsOfService() {
  return (
    <div className="dark flex min-h-screen flex-col bg-zinc-950 text-white">
      <PlaybackHeader />
      <main id="main-content" className="flex-1">
        <div className="mx-auto w-full max-w-7xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
          <article className="mx-auto max-w-3xl space-y-10 text-sm leading-7 text-zinc-300 [&_h2]:text-xl [&_h2]:font-semibold [&_h2]:tracking-tight [&_h2]:text-white [&_li]:pl-1 [&_strong]:font-semibold [&_strong]:text-white sm:text-base">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-zinc-500">Playback Stats</p>
              <h1 className="mt-4 text-4xl font-bold tracking-[-0.04em] text-white sm:text-5xl">Terms of Service</h1>
              <p className="mt-4 text-sm text-zinc-500">Last updated: {new Date().toLocaleDateString()}</p>
            </div>

            <section className="space-y-4">
              <h2 className="text-2xl font-bold">1. Introduction</h2>
              <p>
                Welcome to Playback Stats. By accessing or using our website, you agree to be bound by
                these Terms of Service. If you do not agree to these terms, please do not use our service.
              </p>
            </section>

            <section className="space-y-4">
              <h2 className="text-2xl font-bold">2. Description of Service &amp; Optional Recap Plus Pass</h2>
              <p>
                Playback Stats provides free, local browser tools for visualizing supported YouTube, YouTube Music,
                Spotify, TikTok, and Apple Music history data. Core analysis, charts, filters, interactive Story Recap
                playback, base share cards, and a short AI Roast preview are available free of charge without creating
                an account.
              </p>
              <p>
                We also offer an optional <strong>Recap Plus 30-Day Pass</strong> for a one-time payment of{" "}
                {RECAP_PLUS_PRICE_LABEL} USD
                with no recurring subscription or automatic renewal. A single pass unlocks full 3-tone AI diagnoses,
                animated 9:16 Story video exports, the Thermal Receipt share card and watermark-free PNG exports, and
                cleaned CSV exports across all supported analyzers (YouTube, YouTube Music, Spotify, TikTok, and Apple
                Music) for 30 days from the purchase date. You may analyze
                multiple files during your 30-day pass period; reasonable fair-use limits apply to AI-generated
                diagnoses while local video, image, and CSV exports are unlimited.
              </p>
              <p>
                Your pass is associated with the email address provided at checkout so you can restore access on another
                browser or device via a one-time email verification code. Because Recap Plus is a one-time payment with
                no recurring subscription or automatic renewal, there is no subscription to cancel.
              </p>
              <p>
                <strong>Refund Policy:</strong> If you experience a billing error, accidental duplicate purchase, or a
                technical issue that prevents you from using Recap Plus features, contact{" "}
                <a
                  href="mailto:support@playbackstats.com"
                  className="font-medium text-white underline decoration-white/30 underline-offset-4 hover:decoration-white"
                >
                  support@playbackstats.com
                </a>{" "}
                within 14 days of purchase with your order reference and checkout email. Approved refunds are processed
                back to the original payment method, and the associated Recap Plus Pass will be deactivated once
                refunded.
              </p>
            </section>

            <section className="space-y-4">
              <h2 className="text-2xl font-bold">3. User Responsibilities</h2>
              <p>By using our service, you agree to:</p>
              <ul className="list-disc pl-6 space-y-2">
                <li>Provide only history data that you are authorized to process</li>
                <li>Use the service only for personal, non-commercial purposes</li>
                <li>Not attempt to reverse engineer, modify, or manipulate the service</li>
                <li>Not use the service to violate any laws or regulations</li>
                <li>
                  Accept full responsibility for any consequences that may arise from your use of the visualizations and
                  insights provided
                </li>
              </ul>
            </section>

            <section className="space-y-4">
              <h2 className="text-2xl font-bold">4. Acceptable Use Policy &amp; AI Commentary Standards</h2>
              <p>
                Playback Stats processes your YouTube, YouTube Music, Spotify, TikTok, and Apple Music export files
                locally in your browser and renders share
                cards and 9:16 recap videos client-side from your own statistics—it does not generate AI images or AI
                videos. Promotional links to external partner tools lead to separate third-party websites governed by
                their own terms and policies.
              </p>
              <p>
                <strong>AI Models Used:</strong> Our optional text-only AI Roast preview and Recap Plus AI diagnosis
                commentary are powered by <strong>OpenAI GPT-5.4 mini</strong> (with <strong>OpenAI GPT-5.4 nano</strong>{" "}
                and <strong>Google Gemini</strong> as fallback models) using only anonymized aggregate summary metrics.
              </p>
              <p>
                <strong>Prohibited Content &amp; Uses:</strong> You may not use Playback Stats or its AI commentary
                features to create, submit, promote, or distribute any of the following six prohibited categories:
              </p>
              <ul className="list-disc pl-6 space-y-2">
                <li>
                  <strong>Sexually Explicit / NSFW Content:</strong> Pornography, sexually explicit material, or adult
                  exploitation content.
                </li>
                <li>
                  <strong>Violence &amp; Gore:</strong> Graphic violence, gore, self-harm encouragement, or threats of
                  physical harm.
                </li>
                <li>
                  <strong>Hate Speech &amp; Harassment:</strong> Content promoting hatred, discrimination, slurs, or
                  targeted harassment against protected groups or individuals.
                </li>
                <li>
                  <strong>Child Safety Violations (CSAM):</strong> Any child sexual abuse material, child exploitation,
                  or content endangering minors (zero tolerance).
                </li>
                <li>
                  <strong>Deepfakes &amp; Impersonation:</strong> Non-consensual synthetic likenesses, deceptive
                  impersonation of real individuals, or fraudulent identity claims.
                </li>
                <li>
                  <strong>Intellectual Property Infringement:</strong> Content or automated use that infringes third-party
                  copyrights, trademarks, or proprietary rights.
                </li>
              </ul>
              <p>
                <strong>Content Moderation &amp; Enforcement:</strong> AI text requests are constrained by structured
                input schemas, strict rate limits, and automated safety filters. Confirmed violations result in
                immediate request blocking, service restriction or termination, and revocation of any associated Recap
                Plus Pass without refund where abuse or fraud is involved.
              </p>
              <p>
                <strong>Reporting Violations:</strong> To report suspected abuse, unsafe outputs, or policy violations,
                email{" "}
                <a
                  href="mailto:support@playbackstats.com"
                  className="font-medium text-white underline decoration-white/30 underline-offset-4 hover:decoration-white"
                >
                  support@playbackstats.com
                </a>{" "}
                with details and relevant timestamps. Our team reviews every report within 24–48 hours and takes
                appropriate moderation or enforcement action.
              </p>
            </section>

            <section className="space-y-4">
              <h2 className="text-2xl font-bold">5. Term, Violations &amp; Termination</h2>
              <p>
                These Terms remain in effect while you access or use Playback Stats. If we determine that you have
                violated these Terms—including abusive automated scraping, attempting to bypass rate limits or security
                controls, fraudulent transactions, payment disputes/chargebacks, or unlawful use—we may immediately
                restrict, suspend, or terminate your access to the service and revoke any associated Recap Plus Pass
                without prior notice.
              </p>
              <p>
                When a Recap Plus Pass is revoked due to a confirmed violation, fraud, or chargeback, access to paid
                features ends immediately and any unauthorized usage or automated tokens may be invalidated. If you
                believe a suspension or pass revocation occurred in error, you may appeal or request a review by
                emailing{" "}
                <a
                  href="mailto:support@playbackstats.com"
                  className="font-medium text-white underline decoration-white/30 underline-offset-4 hover:decoration-white"
                >
                  support@playbackstats.com
                </a>{" "}
                with your order reference, and we will respond within 5 business days to restore access where
                appropriate.
              </p>
            </section>

            <section className="space-y-4">
              <h2 className="text-2xl font-bold">6. Intellectual Property</h2>
              <p>
                All content, features, and functionality of Playback Stats are subject to applicable copyright,
                trademark, open-source licenses, and other intellectual property laws.
              </p>
              <p>
                You are granted a limited, non-exclusive, non-transferable license to use the service for personal,
                non-commercial purposes only.
              </p>
            </section>

            <section className="space-y-4">
              <h2 className="text-2xl font-bold">7. Disclaimer of Warranties</h2>
              <p>
                Playback Stats is provided &quot;as is&quot; and &quot;as available&quot; without any
                warranties of any kind, either express or implied. We do not guarantee that:
              </p>
              <ul className="list-disc pl-6 space-y-2">
                <li>The service will meet your specific requirements</li>
                <li>The service will be uninterrupted, timely, secure, or error-free</li>
                <li>The results obtained from using the service will be accurate or reliable</li>
                <li>Any errors in the service will be corrected</li>
              </ul>
            </section>

            <section className="space-y-4">
              <h2 className="text-2xl font-bold">8. Limitation of Liability</h2>
              <p>
                In no event shall Playback Stats, its directors, employees, partners, agents, suppliers, or
                affiliates be liable for any indirect, incidental, special, consequential, or punitive damages,
                including without limitation, loss of profits, data, use, goodwill, or other intangible losses,
                resulting from:
              </p>
              <ul className="list-disc pl-6 space-y-2">
                <li>Your access to or use of or inability to access or use the service</li>
                <li>Any conduct or content of any third party on the service</li>
                <li>Any content obtained from the service</li>
                <li>Unauthorized access, use, or alteration of your transmissions or content</li>
              </ul>
            </section>

            <section className="space-y-4">
              <h2 className="text-2xl font-bold">9. Data Usage and Privacy</h2>
              <p>
                We process supported history files entirely in your browser and do not collect, store, or transmit
                their contents or generated insights. Limited aggregate site analytics are described in our{" "}
                <Link href="/privacy" className="font-medium text-white underline decoration-white/30 underline-offset-4 hover:decoration-white">
                  Privacy Policy
                </Link>
                .
              </p>
              <p>
                Optional Spotify playback is supplied by Spotify through its official embedded player and is subject
                to Spotify&apos;s availability, terms, privacy practices, regional restrictions, and account rules.
                Playback Stats does not host or provide downloads of Spotify audio.
              </p>
            </section>

            <section className="space-y-4">
              <h2 className="text-2xl font-bold">10. Changes to Terms</h2>
              <p>
                We reserve the right to modify or replace these Terms of Service at any time at our sole discretion. If
                a revision is material, we will provide at least 30 days&apos; notice prior to any new terms taking
                effect. What constitutes a material change will be determined at our sole discretion.
              </p>
              <p>
                By continuing to access or use our service after any revisions become effective, you agree to be bound
                by the revised terms. If you do not agree to the new terms, you are no longer authorized to use the
                service.
              </p>
            </section>

            <section className="space-y-4">
              <h2 className="text-2xl font-bold">11. Governing Law</h2>
              <p>
                These Terms shall be governed by and construed in accordance with applicable laws, without regard to
                conflict of law principles.
              </p>
              <p>
                Our failure to enforce any right or provision of these Terms will not be considered a waiver of those
                rights.
              </p>
            </section>

            <section className="space-y-4">
              <h2 className="text-2xl font-bold">12. Contact Us</h2>
              <p>
                If you have any questions about these Terms, please contact us at:{" "}
                <a
                  href="mailto:support@playbackstats.com"
                  className="font-medium text-white underline decoration-white/30 underline-offset-4 hover:decoration-white"
                >
                  support@playbackstats.com
                </a>
              </p>
            </section>
          </article>
        </div>
      </main>
      <PlaybackFooter />
    </div>
  )
}

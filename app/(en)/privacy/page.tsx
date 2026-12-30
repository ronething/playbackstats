import { Metadata } from "next"

import PlaybackFooter from "@/components/playback-footer"
import PlaybackHeader from "@/components/playback-header"

export const metadata: Metadata = {
  title: "Privacy Policy | Playback Stats",
  description: "Privacy and local data-processing practices for Playback Stats.",
  openGraph: {
    title: "Privacy Policy | Playback Stats",
    description: "Privacy and local data-processing practices for Playback Stats.",
    url: "https://playbackstats.com/privacy",
  },
  twitter: {
    title: "Privacy Policy | Playback Stats",
    description: "Privacy and local data-processing practices for Playback Stats.",
  },
  alternates: {
    canonical: "https://playbackstats.com/privacy",
  },
}

export default function PrivacyPolicy() {
  return (
    <div className="dark flex min-h-screen flex-col bg-zinc-950 text-white">
      <PlaybackHeader />
      <main id="main-content" className="flex-1">
        <div className="mx-auto w-full max-w-7xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
          <article className="mx-auto max-w-3xl space-y-10 text-sm leading-7 text-zinc-300 [&_h2]:text-xl [&_h2]:font-semibold [&_h2]:tracking-tight [&_h2]:text-white [&_li]:pl-1 [&_strong]:font-semibold [&_strong]:text-white sm:text-base">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-zinc-500">Playback Stats</p>
              <h1 className="mt-4 text-4xl font-bold tracking-[-0.04em] text-white sm:text-5xl">Privacy Policy</h1>
              <p className="mt-4 text-sm text-zinc-500">Last updated: {new Date().toLocaleDateString()}</p>
            </div>

            <section className="space-y-4">
              <h2 className="text-2xl font-bold">Introduction</h2>
              <p>
                Playback Stats helps you visualize personal YouTube, YouTube Music, Spotify, TikTok, and Apple Music
                history. This policy explains which data stays in your browser and which limited site-level analytics
                may be collected.
              </p>
            </section>

            <section className="space-y-4">
              <h2 className="text-2xl font-bold">Data Collection and Processing</h2>
              <p>
                <strong>Local-First Parsing · Opt-In Cloud Features:</strong> When you select a supported YouTube,
                YouTube Music, Spotify, TikTok, Apple Music, or Netflix history export, all file parsing and analysis
                run strictly locally in your browser without network transmission:
              </p>
              <ul className="list-disc pl-6 space-y-2">
                <li>The file is processed locally on your device</li>
                <li>Your selected history file is never sent to our servers</li>
                <li>Google Takeout ZIP inspection and extraction also happen locally, with archive safety limits</li>
                <li>
                  Your raw playback records stay in your browser&apos;s memory only for the duration of your session —
                  only explicit opt-in features (such as publishing a redacted Circle share link, AI Roast summaries, or
                  anonymous numeric percentile benchmarks) make network requests
                </li>
              </ul>
            </section>

            <section className="space-y-4">
              <h2 className="text-2xl font-bold">Information Usage</h2>
              <p>
                File contents are used only to calculate the visualizations shown in your current browser session.
                Spotify parsing uses a field allowlist and ignores account, IP address, location, and technical-log data.
              </p>
            </section>

            <section className="space-y-4">
              <h2 className="text-2xl font-bold">Site Analytics</h2>
              <p>
                The website may use aggregate analytics for page views, file-download events, and outbound-link
                events. Uploaded history contents, file contents, analysis results, track titles, and artist names are
                not included in those analytics events.
              </p>
            </section>

            <section className="space-y-4">
              <h2 className="text-2xl font-bold">Third-Party Services</h2>
              <p>
                History processing and visualization happen locally in your browser. Links to services such as
                Spotify, Google, GitHub, or other external sites are governed by those services&apos; own privacy policies.
              </p>
              <p>
                On the YouTube dashboard, video thumbnails for the small set of displayed top and milestone videos are
                requested directly by your browser from YouTube&apos;s public thumbnail host (
                <code className="font-mono text-zinc-200">i.ytimg.com</code>) using{" "}
                <code className="font-mono text-zinc-200">no-referrer</code>. Playback Stats does not proxy, log, or
                receive those video IDs or your history file.
              </p>
              <p>
                On the Spotify dashboard, public album cover artwork for the small set of displayed top artists, tracks,
                albums, and milestone bookends is requested directly by your browser from Spotify&apos;s public oEmbed
                and CDN hosts (<code className="font-mono text-zinc-200">open.spotify.com/oembed</code> and{" "}
                <code className="font-mono text-zinc-200">spotifycdn.com</code>) with{" "}
                <code className="font-mono text-zinc-200">no-referrer</code> and without credentials. Playback Stats
                does not proxy, log, or receive those track IDs or your history file.
              </p>
              <p>
                Spotify track players are optional and are not loaded until you click Play. At that point, your
                browser connects directly to Spotify and supplies the selected Spotify Track ID. Spotify may receive
                standard request information such as your IP address, browser details, referrer, and cookies according
                to Spotify&apos;s own privacy practices. Playback Stats does not proxy, cache, download, or receive the
                audio.
              </p>
              <p>
                On the Apple Music dashboard, public album cover artwork, store links, and 30-second preview metadata
                for the displayed top artists, tracks, and albums are fetched directly by your browser from
                Apple&apos;s public iTunes Lookup endpoint (<code className="font-mono text-zinc-200">itunes.apple.com/lookup</code>{" "}
                and <code className="font-mono text-zinc-200">mzstatic.com</code>) with{" "}
                <code className="font-mono text-zinc-200">no-referrer</code> and without credentials. Optional 30-second
                audio previews are streamed directly from Apple&apos;s preview host (
                <code className="font-mono text-zinc-200">audio-ssl.itunes.apple.com</code>) only after you click Play.
                Playback Stats does not proxy, cache, download, or store any audio.
              </p>
              <p>
                <strong>Optional Creator/Artist Circle, Public Avatars &amp; Shareable Links:</strong> After local
                parsing finishes, the YouTube and Spotify Circle Studio may request public creator/artist avatars and
                handles (cached without user identifiers) and proxy trusted public avatar images so your browser can
                export clean PNG graphics. If you opt in to anonymous global percentile benchmarks, only numeric summary
                scores (such as late-night percentage or streak length—never channel names, track titles, or raw files)
                are aggregated into histogram buckets. Only when you explicitly click{" "}
                <em>Publish Shareable Link</em> do we store the redacted summary you chose to share (with any hidden
                channels/artists removed) for 30 days to power your public link and dynamic preview card; you can delete
                a published link immediately at any time.
              </p>
              <p>
                <strong>Optional AI Roast &amp; Recap Plus Pass:</strong> Your YouTube, YouTube Music, Spotify, TikTok,
                and Apple Music files always stay local in your browser. When your dashboard generates the AI Roast preview or when you run a full AI
                diagnosis, Playback Stats sends only a small anonymized summary (your top 12 creator/artist names, top 8
                repeat titles, and aggregate counters—never your raw history file or full timeline) solely to generate
                the commentary in real time without storing it.
              </p>
              <p>
                If you choose to purchase the optional Recap Plus 30-Day Pass, payment processing is handled by our
                payment provider, and we retain only your email address and order status so we can send your receipt,
                verify your pass, and let you restore access on another browser or device using a one-time verification
                code. We never send marketing emails to this address and never link it to your viewing or listening
                history. While you complete checkout, your current dashboard view may stay temporarily saved inside
                your browser so it restores automatically when you return.
              </p>
            </section>

            <section className="space-y-4">
              <h2 className="text-2xl font-bold">Data Security</h2>
              <p>
                Since your data never leaves your device, the security of your data depends on your own device&apos;s
                security. We recommend:
              </p>
              <ul className="list-disc pl-6 space-y-2">
                <li>Using up-to-date browsers with strong security features</li>
                <li>Ensuring your device has proper security measures in place</li>
                <li>Closing the browser tab when you&apos;re done using our service</li>
              </ul>
            </section>

            <section className="space-y-4">
              <h2 className="text-2xl font-bold">Your Data Rights</h2>
              <p>
                Because Playback Stats does not require user accounts and processes your history export files
                entirely in your browser, you can clear local session data at any time by closing the tab or clearing
                your browser storage.
              </p>
              <p>
                If you purchased a Recap Plus Pass, you have the right to:
              </p>
              <ul className="list-disc pl-6 space-y-2">
                <li>
                  <strong>Access:</strong> Request a copy of the email address and order metadata we hold for your pass.
                </li>
                <li>
                  <strong>Correction:</strong> Ask us to update an incorrect email address associated with an active
                  order so you can restore your pass.
                </li>
                <li>
                  <strong>Deletion &amp; Withdrawal of Consent:</strong> Request deletion of your email address and
                  associated pass restoration records (note that deleting pass records disables email-based pass
                  restoration, and certain payment records may still be retained by our payment provider as required by
                  tax or accounting law).
                </li>
                <li>
                  <strong>Opt Out of Optional AI Requests:</strong> Avoid using the optional AI Roast feature if you
                  prefer not to send aggregate top-creator summaries for commentary generation.
                </li>
              </ul>
              <p>
                To exercise any of these rights, email{" "}
                <a
                  href="mailto:support@playbackstats.com"
                  className="font-medium text-white underline decoration-white/30 underline-offset-4 hover:decoration-white"
                >
                  support@playbackstats.com
                </a>{" "}
                from the email address used at checkout (or include your order reference). We will verify ownership and
                respond within 30 days.
              </p>
            </section>

            <section className="space-y-4">
              <h2 className="text-2xl font-bold">Changes to This Privacy Policy</h2>
              <p>
                We may update our Privacy Policy from time to time. We will notify you of any changes by posting the
                new Privacy Policy on this page. You are advised to review this Privacy Policy periodically for any
                changes.
              </p>
            </section>

            <section className="space-y-4">
              <h2 className="text-2xl font-bold">Contact Us</h2>
              <p>
                If you have any questions about this Privacy Policy, please contact us at:{" "}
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

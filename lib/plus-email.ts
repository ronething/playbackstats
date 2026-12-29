import type { SendEmailBindingLike } from "@/lib/cloudflare-env"
import { RECAP_PLUS_DURATION_SECONDS, RECAP_PLUS_PRICE_LABEL } from "@/lib/recap-plus-config"

const SENDER = {
  name: "Playback Stats",
  email: "support@playbackstats.com",
} as const

function formatExpiryDate(epochSeconds: number | null): string {
  const targetMs = epochSeconds ? epochSeconds * 1000 : Date.now() + RECAP_PLUS_DURATION_SECONDS * 1000
  return new Intl.DateTimeFormat("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
    timeZone: "UTC",
  }).format(new Date(targetMs))
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
}

export async function sendPassReceiptEmail(
  emailBinding: SendEmailBindingLike | null,
  input: {
    to: string
    orderNo: string
    expiresAt: number | null
  },
): Promise<boolean> {
  if (!emailBinding || !input.to) return false
  const validUntil = formatExpiryDate(input.expiresAt)
  const safeOrder = escapeHtml(input.orderNo)
  const safeEmail = escapeHtml(input.to)

  const text = [
    "Thanks for unlocking Playback Stats Recap Plus!",
    "",
    `Pass: Recap Plus 30-Day Pass (${RECAP_PLUS_PRICE_LABEL} one-time, no auto-renewal)`,
    `Order Reference: ${input.orderNo}`,
    `Valid Until: ${validUntil}`,
    `Registered Email: ${input.to}`,
    "",
    "What is unlocked across all Playback Stats analyzers (YouTube, YouTube Music, Spotify, TikTok & Apple Music):",
    "- Full 4-chapter AI Diagnosis in 3 tones (Savage, Therapist, Awards Hype; fair-use limits apply)",
    "- 3 animated 9:16 Story Recap video templates (Editorial, Receipt Roll, Neon Kinetic)",
    "- Thermal Receipt share card + watermark-free PNG exports",
    "- Dual cleaned CSV exports (Full History + Summary Rankings)",
    "",
    "Using another browser or device?",
    "Open https://playbackstats.com (or /spotify, /youtube-music, /tiktok, /apple-music, /netflix), click Recap Plus -> Restore Pass, enter this email address, and we will email you a 6-digit code to activate your pass immediately.",
    "",
    "Questions? Reply to support@playbackstats.com.",
  ].join("\n")

  const html = `<!doctype html>
<html lang="en">
<body style="margin:0;padding:24px;background:#09090b;color:#f4f4f5;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;">
  <div style="max-width:560px;margin:0 auto;background:#111114;border:1px solid #27272a;border-radius:16px;padding:28px;">
    <p style="margin:0 0 8px;font-size:12px;letter-spacing:0.14em;text-transform:uppercase;color:#fcd34d;font-weight:700;">Playback Stats · Recap Plus</p>
    <h1 style="margin:0 0 12px;font-size:22px;line-height:1.3;color:#ffffff;">Your 30-Day Recap Plus Pass is active</h1>
    <p style="margin:0 0 20px;font-size:14px;line-height:1.6;color:#a1a1aa;">
      One-time payment (${RECAP_PLUS_PRICE_LABEL}, no auto-renewal). Works across YouTube, YouTube Music, Spotify, TikTok, and Apple Music exports.
    </p>
    <div style="background:#18181b;border:1px solid #27272a;border-radius:12px;padding:16px;margin-bottom:20px;font-size:13px;line-height:1.8;">
      <div><span style="color:#a1a1aa;">Order reference:</span> <strong style="color:#ffffff;font-family:ui-monospace,monospace;">${safeOrder}</strong></div>
      <div><span style="color:#a1a1aa;">Valid until:</span> <strong style="color:#ffffff;">${validUntil}</strong></div>
      <div><span style="color:#a1a1aa;">Pass email:</span> <strong style="color:#ffffff;">${safeEmail}</strong></div>
    </div>
    <p style="margin:0 0 8px;font-size:13px;font-weight:600;color:#ffffff;">Included in your pass:</p>
    <ul style="margin:0 0 20px;padding-left:18px;font-size:13px;line-height:1.7;color:#d4d4d8;">
      <li>Full 4-chapter AI diagnosis in 3 tones (Savage, Therapist, Awards Hype)</li>
      <li>3 animated 9:16 Story Recap video templates</li>
      <li>Thermal Receipt share card + watermark-free PNG exports</li>
      <li>Dual cleaned CSV exports (Full History + Summary Rankings)</li>
    </ul>
    <div style="background:#1c1917;border:1px solid #44403c;border-radius:12px;padding:14px;margin-bottom:20px;">
      <p style="margin:0;font-size:13px;line-height:1.6;color:#e7e5e4;">
        <strong style="color:#fcd34d;">Restore on any device:</strong> Open <strong>playbackstats.com</strong>, click <strong>Recap Plus → Restore Pass</strong>, and enter <strong>${safeEmail}</strong> to receive a 6-digit verification code.
      </p>
    </div>
    <p style="margin:0;font-size:12px;color:#71717a;">
      Your history export files stay 100% local in your browser. Need help? Reply to support@playbackstats.com.
    </p>
  </div>
</body>
</html>`

  await emailBinding.send({
    from: SENDER,
    to: input.to,
    replyTo: SENDER,
    subject: "Your Playback Stats Recap Plus Pass (Receipt & Restore Info)",
    text,
    html,
  })
  return true
}

export async function sendRestoreCodeEmail(
  emailBinding: SendEmailBindingLike | null,
  input: {
    to: string
    code: string
  },
): Promise<boolean> {
  if (!emailBinding || !input.to) return false
  const safeCode = escapeHtml(input.code)

  const text = [
    `Your Playback Stats verification code is: ${input.code}`,
    "",
    "Enter this 6-digit code directly inside the Recap Plus modal on playbackstats.com to unlock your pass without leaving your dashboard.",
    "This code expires in 15 minutes.",
    "",
    "If you did not request this code, you can safely ignore this email.",
  ].join("\n")

  const html = `<!doctype html>
<html lang="en">
<body style="margin:0;padding:24px;background:#09090b;color:#f4f4f5;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;">
  <div style="max-width:480px;margin:0 auto;background:#111114;border:1px solid #27272a;border-radius:16px;padding:28px;">
    <p style="margin:0 0 8px;font-size:12px;letter-spacing:0.14em;text-transform:uppercase;color:#fcd34d;font-weight:700;">Playback Stats · Restore Pass</p>
    <h1 style="margin:0 0 12px;font-size:20px;line-height:1.3;color:#ffffff;">Your 6-digit verification code</h1>
    <p style="margin:0 0 20px;font-size:14px;line-height:1.6;color:#a1a1aa;">
      Enter this code in the Recap Plus window on playbackstats.com to restore your pass right where you are:
    </p>
    <div style="background:#18181b;border:1px solid #3f3f46;border-radius:12px;padding:18px;text-align:center;margin-bottom:20px;">
      <span style="font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:32px;font-weight:700;letter-spacing:0.28em;color:#ffffff;">${safeCode}</span>
    </div>
    <p style="margin:0;font-size:12px;line-height:1.6;color:#71717a;">
      Expires in 15 minutes. If you didn&apos;t request this, you can safely ignore this email.
    </p>
  </div>
</body>
</html>`

  await emailBinding.send({
    from: SENDER,
    to: input.to,
    replyTo: SENDER,
    subject: `${input.code} — Restore your Playback Stats Recap Plus Pass`,
    text,
    html,
  })
  return true
}

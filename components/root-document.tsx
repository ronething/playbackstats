import type { Metadata, Viewport } from "next"
import Script from "next/script"

import AttributionCapture from "@/components/attribution-capture"
import RouteAnnouncerGuard from "@/components/route-announcer-guard"
import { getLandingContent, type Locale } from "@/lib/i18n"

export const ROOT_VIEWPORT: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#09090b",
  colorScheme: "dark",
}

export const ROOT_METADATA: Metadata = {
  metadataBase: new URL("https://playbackstats.com"),
  authors: [{ name: "Playback Stats" }],
  generator: "Next.js",
  manifest: "/site.webmanifest",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "Playback Stats",
  },
  icons: {
    apple: [{ url: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
  },
  openGraph: {
    images: [{ url: "/og-youtube.jpg", width: 1200, height: 630, alt: "Playback Stats" }],
  },
  twitter: {
    images: ["/og-youtube.jpg"],
  },
}

interface RootDocumentProps {
  locale: Locale
  children: React.ReactNode
}

const isProduction = process.env.NODE_ENV === "production"

export default function RootDocument({ locale, children }: RootDocumentProps) {
  const content = getLandingContent(locale)

  return (
    <html lang={locale}>
      <head>
        {isProduction && (
          <>
            <script
              dangerouslySetInnerHTML={{
                __html: `if(location.hostname!=="playbackstats.com"&&!location.hostname.endsWith(".playbackstats.com")){window.__RYBBIT_OPTOUT__=true;}`,
              }}
            />
            <Script
              id="rybbit-analytics"
              data-site-id="a53780efe09d"
              src="https://r.analytic.app/api/script.js?siteId=a53780efe09d"
              strategy="afterInteractive"
            />
          </>
        )}
      </head>
      <body>
        <AttributionCapture />
        <RouteAnnouncerGuard />
        <a
          href="#main-content"
          className="fixed left-4 top-4 z-[60] -translate-y-24 rounded-lg bg-white px-4 py-2 text-sm font-semibold text-zinc-950 shadow-xl transition-transform focus:translate-y-0"
        >
          {content.nav.skipToContent}
        </a>
        {children}
      </body>
    </html>
  )
}

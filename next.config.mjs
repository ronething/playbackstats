const deploymentId =
  process.env.NEXT_DEPLOYMENT_ID?.trim() ||
  process.env.GITHUB_SHA?.trim().slice(0, 12) ||
  undefined

/** @type {import('next').NextConfig} */
const nextConfig = {
  ...(deploymentId ? { deploymentId } : {}),
  images: {
    unoptimized: true,
  },
  async redirects() {
    return [
      {
        source: "/pricing",
        destination: "/#pricing",
        permanent: true,
      },
      {
        source: "/:locale(de|fr|es|ja)/pricing",
        destination: "/:locale#pricing",
        permanent: true,
      },
    ]
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        ],
      },
      {
        // Prevent CDN/proxy/browser caches from serving stale HTML or RSC payloads across deploys
        // while leaving hashed /_next/static/* and public media cache headers untouched.
        // Also emit x-nextjs-deployment-id on page/RSC responses so OpenNext Cloudflare's
        // cacheInterceptor preserves same-deploy SPA soft navigation & prefetching with Next 16.
        source:
          "/((?!_next/static|_next/image|api/|promo/|share-art/|.*\\.(?:jpg|jpeg|png|webp|svg|ico|xml|txt|webmanifest|mp4|srt)$).*)",
        headers: [
          { key: "Cache-Control", value: "public, max-age=0, must-revalidate" },
          ...(deploymentId ? [{ key: "x-nextjs-deployment-id", value: deploymentId }] : []),
        ],
      },
    ]
  },
}

export default nextConfig

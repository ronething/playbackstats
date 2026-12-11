# Playback Stats

A privacy-first web app for exploring your YouTube watch history and Spotify listening history. Your history files are parsed and analyzed locally in your browser and are never uploaded.

[YouTube analyzer](https://playbackstats.com/) · [Spotify analyzer](https://playbackstats.com/spotify) · [Watch demo](https://www.youtube.com/watch?v=niJqWQ71XRM) · [Privacy policy](https://playbackstats.com/privacy)

## Features

- **YouTube analyzer**: Viewing trends, year/period filters, top channels, repeat videos, viewing clock, streaks, and editorial monthly recaps
- **Spotify analyzer**: Listening time vs. qualified plays, top artists and tracks, trends, weekday heatmaps, and playback habits
- **Flexible local imports**:
  - YouTube: Google Takeout `.zip` (including large archives via Web Worker streaming), `watch-history.json`, and `watch-history.html` (including localized Takeout filenames)
  - Spotify: Direct `.zip` import (no unzipping), multiple `.json` files, or folder upload for both Standard and Extended Streaming History
- **Interactive sample previews**: Explore sample YouTube and Spotify dashboards before exporting your own data
- **Shareable recaps & guides**: Interactive Story Recap playback, free base DNA Poster card export, plus built-in export and troubleshooting guides
- **Optional AI Roast & Recap Plus**: Free 2-line AI Roast teaser preview, plus an optional one-time Recap Plus unlock (30-day access across YouTube and Spotify, no subscription) for full 3-tone AI diagnosis, watermark-free Poster, Ticket, Cover, and Thermal Receipt cards, Top-Videos Collage and custom photo backdrops, Top 100 rankings with instant search, 3 animated 9:16 Story Recap videos, cleaned CSV exports, and email OTP pass restore
- **Multilingual support**: Localized YouTube and Spotify analyzers, plus core YouTube guides, in English, German, French, Spanish, and Japanese

## Privacy

History exports are parsed locally in your browser and are never uploaded, with no YouTube or Spotify login required. AI Roast sends only a short aggregate summary (never raw history files), and optional Recap Plus stores only your email and order status. See the [privacy policy](https://playbackstats.com/privacy) for details.

## Preview

### YouTube

![Playback Stats YouTube dashboard](images/readme-youtube.jpg)

### Spotify

![Playback Stats Spotify dashboard](images/readme-spotify.jpg)

## Run locally

Requires **Node.js 22+** and **pnpm**.

```bash
git clone https://github.com/ronething/playbackstats.git
cd playbackstats
pnpm install
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000), try the interactive sample preview, or import a supported history export. Core local analysis requires no environment variables.

### Useful scripts

```bash
pnpm test        # Run unit tests
pnpm typecheck   # TypeScript type checking
pnpm lint        # ESLint
pnpm build       # Production Next.js build
pnpm cf:build    # Build Cloudflare Worker bundle via OpenNext
pnpm cf:preview  # Preview Cloudflare Worker locally
```

## Tech stack

Next.js 16, React 19, TypeScript, Tailwind CSS, Radix UI, Recharts, Zod, `fflate` (with Web Workers for client-side archive parsing), and Cloudflare Workers via `@opennextjs/cloudflare` (plus D1 and Email Sending for optional Recap Plus features).

## License

MIT — see [LICENSE](./LICENSE).

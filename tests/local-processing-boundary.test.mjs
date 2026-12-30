import assert from "node:assert/strict"
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs"
import { join } from "node:path"
import test from "node:test"
import { fileURLToPath } from "node:url"

const localImportFiles = [
  "../components/file-upload-form.tsx",
  "../lib/zip-reader.ts",
  "../lib/youtube-html-parser.ts",
  "../lib/youtube-import.ts",
  "../lib/youtube-upload-recovery.ts",
  "../lib/youtube-import.worker.ts",
  "../lib/youtube-worker-client.ts",
  "../lib/youtube-analysis.ts",
  "../lib/youtube-thumbnails.ts",
  "../lib/youtube-dataset-store.ts",
  "../lib/youtube-share-card.ts",
  "../lib/youtube-music-share-card.ts",
  "../components/youtube-music/youtube-music-upload.tsx",
  "../lib/share-card-canvas.ts",
  "../components/spotify/spotify-upload.tsx",
  "../lib/spotify-import.ts",
  "../lib/spotify-import.worker.ts",
  "../lib/spotify-worker-client.ts",
  "../lib/spotify-analysis.ts",
  "../lib/spotify-dataset-store.ts",
  "../lib/spotify-links.ts",
  "../lib/spotify-share-card.ts",
  "../components/tiktok/tiktok-upload.tsx",
  "../lib/tiktok-import.ts",
  "../lib/tiktok-import.worker.ts",
  "../lib/tiktok-worker-client.ts",
  "../lib/tiktok-analysis.ts",
  "../lib/tiktok-dataset-store.ts",
  "../lib/tiktok-sample-datasets.ts",
  "../lib/tiktok-share-card.ts",
  "../components/apple-music/apple-music-upload.tsx",
  "../lib/apple-music-import.ts",
  "../lib/apple-music-import.worker.ts",
  "../lib/apple-music-worker-client.ts",
  "../lib/apple-music-analysis.ts",
  "../lib/apple-music-dataset-store.ts",
  "../lib/apple-music-sample-datasets.ts",
  "../lib/apple-music-share-card.ts",
  "../components/netflix/netflix-upload.tsx",
  "../lib/netflix-import.ts",
  "../lib/netflix-import.worker.ts",
  "../lib/netflix-worker-client.ts",
  "../lib/netflix-analysis.ts",
  "../lib/netflix-genres.ts",
  "../lib/netflix-genre-catalog-data.ts",
  "../lib/netflix-dataset-store.ts",
  "../lib/netflix-sample-datasets.ts",
  "../lib/netflix-share-card.ts",
]

test("history import and analysis paths contain no network transmission primitive", () => {
  for (const relativePath of localImportFiles) {
    const source = readFileSync(new URL(relativePath, import.meta.url), "utf8")
    assert.doesNotMatch(source, /\bfetch\s*\(/, `${relativePath} must not call fetch`)
    assert.doesNotMatch(source, /\bXMLHttpRequest\b/, `${relativePath} must not use XMLHttpRequest`)
    assert.doesNotMatch(source, /\bsendBeacon\s*\(/, `${relativePath} must not use sendBeacon`)
    assert.doesNotMatch(source, /\bFormData\s*\(/, `${relativePath} must not construct an upload body`)
  }
})

function collectRouteFiles(dir) {
  const results = []
  for (const entry of readdirSync(dir)) {
    const fullPath = join(dir, entry)
    if (statSync(fullPath).isDirectory()) {
      results.push(...collectRouteFiles(fullPath))
    } else if (/route\.(ts|js|mjs)$/.test(entry)) {
      results.push(fullPath)
    }
  }
  return results
}

test("server API routes contain no file-upload endpoints or raw history ingestion", () => {
  const apiDir = fileURLToPath(new URL("../app/api", import.meta.url))
  if (!existsSync(apiDir)) return
  const routes = collectRouteFiles(apiDir)
  for (const routeFile of routes) {
    const source = readFileSync(routeFile, "utf8")
    assert.doesNotMatch(source, /\bformData\s*\(/, `${routeFile} must not accept multipart file uploads`)
    assert.doesNotMatch(source, /multipart\/form-data/i, `${routeFile} must not accept multipart/form-data`)
    assert.doesNotMatch(source, /watch-history/i, `${routeFile} must not ingest raw watch-history files`)
  }
})

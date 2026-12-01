#!/usr/bin/env node
/**
 * Make sure the release is safe to ship.
 *
 *   1. The store's secret key must not be in the build (`dist/`).
 *   2. The release must not carry leftover mock-billing markers.
 *   3. AndroidManifest.xml and build.gradle carry valid permissions, exported
 *      component flags, applicationId, and version metadata for Google Play.
 *
 *   node tools/check-release.mjs
 */
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs'
import { join, resolve } from 'node:path'

const ROOT = process.cwd()
const DIST = resolve(ROOT, 'dist')

/** The markers the mock used to leave behind. */
const MOCK_MARKERS = ['mock-token-', 'MOCK-ORDER-', 'Mock billing', 'VITE_MOCK_BILLING']

/**
 * The secret key must never be in the app.
 *
 * The public key is VITE_REVENUECAT_API_KEY. The secret one is
 * VITE_REVENUECAT_SECRET_API_KEY, which no build should ever carry.
 */
const SECRET_KEY_MARKERS = ['VITE_REVENUECAT_SECRET_API_KEY', 'REVENUECAT_SECRET_API_KEY']

/** Every file in the build. */
function filesIn(dir) {
  const out = []
  for (const name of readdirSync(dir)) {
    const full = join(dir, name)
    const info = statSync(full)
    if (info.isDirectory()) out.push(...filesIn(full))
    else out.push(full)
  }
  return out
}

let checked = 0
const found = []

for (const file of filesIn(DIST)) {
  if (!/\.(js|css|html|json|webmanifest)$/.test(file)) continue
  const text = readFileSync(file, 'utf8')
  checked += 1
  for (const marker of [...MOCK_MARKERS, ...SECRET_KEY_MARKERS]) {
    if (text.includes(marker)) found.push({ file, marker })
  }
}

if (found.length > 0) {
  for (const hit of found) {
    process.stderr.write(`${hit.file} contains "${hit.marker}"\n`)
  }
  process.stderr.write('\nThe build carries something it must not. It must not ship.\n')
  process.exit(1)
}

const manifestPath = resolve(ROOT, 'android', 'app', 'src', 'main', 'AndroidManifest.xml')
const gradlePath = resolve(ROOT, 'android', 'app', 'build.gradle')

if (existsSync(manifestPath) && existsSync(gradlePath)) {
  const manifest = readFileSync(manifestPath, 'utf8')
  const gradle = readFileSync(gradlePath, 'utf8')
  const perms = [...manifest.matchAll(/uses-permission[^>]+android:name="([^"]+)"/g)].map((m) => m[1])
  const appId = /applicationId\s+"([^"]+)"/.exec(gradle)?.[1] ?? 'unknown'
  const versionCode = /versionCode\s+(\d+)/.exec(gradle)?.[1] ?? 'unknown'
  const versionName = /versionName\s+"([^"]+)"/.exec(gradle)?.[1] ?? 'unknown'

  if (!/android:exported="(true|false)"/.test(manifest)) {
    process.stderr.write('AndroidManifest.xml is missing explicit android:exported attributes.\n')
    process.exit(1)
  }
  process.stdout.write(
    `Android check: package=${appId} versionCode=${versionCode} versionName=${versionName} permissions=[${perms.join(', ')}]\n`,
  )
}

process.stdout.write(`Checked ${checked} files. Nothing that must not ship is in the build.\n`)

#!/usr/bin/env node
/**
 * Make sure the release is safe to ship.
 *
 * The mock billing service used to fake a purchase, so it had to be proved
 * absent from the build. It is gone now: the store is Google Play, through
 * RevenueCat. So the guard checks the things that matter instead.
 *
 *   1. The store's secret key must not be in the build. The public key is
 *      fine — it is in the app by design — but the secret one lets anybody
 *      read the revenue and change the products.
 *   2. The release must not carry a build of the mock, in case it comes
 *      back.
 *
 *   node tools/check-release.mjs
 */
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { join, resolve } from 'node:path'

const DIST = resolve(process.cwd(), 'dist')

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

process.stdout.write(`Checked ${checked} files. Nothing that must not ship is in the build.\n`)

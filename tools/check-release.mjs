#!/usr/bin/env node
/**
 * Make sure the mock is not in a release.
 *
 * The mock billing service fakes a purchase. It must never reach a customer,
 * so the built output is scanned for its markers and the build fails if any
 * of them is there.
 *
 *   node tools/check-release.mjs
 */
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { join, resolve } from 'node:path'

const DIST = resolve(process.cwd(), 'dist')

/** The markers the mock leaves behind. */
const MARKERS = ['mock-token-', 'MOCK-ORDER-', 'Mock billing', 'VITE_MOCK_BILLING']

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
  for (const marker of MARKERS) {
    if (text.includes(marker)) found.push({ file, marker })
  }
}

if (found.length > 0) {
  for (const hit of found) {
    process.stderr.write(`${hit.file} contains "${hit.marker}"\n`)
  }
  process.stderr.write('\nThe mock billing service is in the build. It must not ship.\n')
  process.exit(1)
}

process.stdout.write(`Checked ${checked} files. The mock is not in the build.\n`)

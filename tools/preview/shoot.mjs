/**
 * Take the pictures of the render.
 *
 * The dev server has to be up:
 *
 *   npm run dev
 *   node tools/preview/shoot.mjs
 *
 * The pictures land in e2e/screenshots, which is where the end-to-end suite
 * keeps its own, so nothing is thrown away.
 */
import { chromium } from '@playwright/test'
import { mkdirSync } from 'node:fs'
import { resolve } from 'node:path'

const OUT = resolve(process.cwd(), 'e2e', 'screenshots')
mkdirSync(OUT, { recursive: true })

const URL = process.env.PREVIEW_URL ?? 'http://localhost:5173/tools/preview/index.html'

// The full Chromium build, because the headless shell has no PDF viewer and
// the layout sheet has to be looked at as well as the canvas work.
const browser = await chromium.launch({ channel: 'chromium' })
const page = await browser.newPage({ viewport: { width: 1400, height: 1000 } })

page.on('console', (message) => console.log('[page]', message.type(), message.text()))
page.on('pageerror', (error) => console.log('[error]', error.message))

await page.goto(URL, { waitUntil: 'load' })
await page.waitForSelector('body[data-ready="true"]', { timeout: 120000 })
await page.waitForTimeout(4000)

await page.screenshot({ path: resolve(OUT, 'render-preview.png'), fullPage: true })

// One picture of each section, so they can be looked at on their own.
const headings = await page.$$('h2')
for (let i = 0; i < headings.length; i++) {
  const title = (await headings[i].innerText()).trim().replace(/[^a-z0-9]+/gi, '-').toLowerCase()
  const section = await headings[i].evaluateHandle((node) => node.nextElementSibling)
  const element = section.asElement()
  if (!element) continue
  await element.screenshot({ path: resolve(OUT, `render-${i}-${title}.png`) })
  console.log('wrote', `render-${i}-${title}.png`)
}

await browser.close()
console.log('done')

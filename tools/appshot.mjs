/**
 * Take the pictures of the app.
 *
 * The build has to be there and the preview server up:
 *
 *   npm run build
 *   npm run preview
 *   node tools/appshot.mjs
 *
 * The pictures land in e2e/screenshots, where the end-to-end suite keeps its
 * own, so nothing is thrown away.
 */
import { chromium } from '@playwright/test'
import { mkdirSync } from 'node:fs'
import { resolve } from 'node:path'

const OUT = resolve(process.cwd(), 'e2e', 'screenshots')
mkdirSync(OUT, { recursive: true })

const URL = process.env.APP_URL ?? 'http://127.0.0.1:4173'

const browser = await chromium.launch({ channel: 'chromium' })
const page = await browser.newPage({ viewport: { width: 1280, height: 1000 } })

page.on('console', (message) => {
  if (message.type() === 'error') console.log('[page error]', message.text())
})
page.on('pageerror', (error) => console.log('[error]', error.message))

async function shot(name) {
  await page.screenshot({ path: resolve(OUT, `app-${name}.png`), fullPage: true })
  console.log('wrote', `app-${name}.png`)
}

await page.goto(`${URL}/#/calculator`, { waitUntil: 'load' })
await page.waitForSelector('[data-testid="stat-tiles"]', { timeout: 60000 })
await page.waitForTimeout(1200)
await shot('01-calculator')

// The layout, with the floor and the room.
await page.click('[data-testid="nav-layout"]')
await page.waitForSelector('[data-testid="tile-canvas"]', { timeout: 30000 })
await page.waitForTimeout(1500)
await shot('02-layout')

await page.click('[data-testid="nav-materials"]')
await page.waitForTimeout(800)
await shot('03-materials')

await page.click('[data-testid="nav-whatif"]')
await page.waitForTimeout(800)
await shot('04-whatif')

await page.click('[data-testid="nav-studio"]')
await page.waitForTimeout(800)
await shot('05-studio')

await page.click('[data-testid="nav-advisor"]')
await page.waitForTimeout(800)
await shot('06-advisor')

await page.click('[data-testid="nav-projects"]')
await page.waitForTimeout(600)
await shot('07-projects')

await page.click('[data-testid="nav-account"]')
await page.waitForTimeout(600)
await shot('08-account')

// The narrow screen, because the app has to work on a phone.
const phone = await browser.newPage({ viewport: { width: 390, height: 844 } })
await phone.goto(`${URL}/#/calculator`, { waitUntil: 'load' })
await phone.waitForSelector('[data-testid="toggle-results"]', { timeout: 60000 })
await phone.waitForTimeout(1200)
await phone.screenshot({ path: resolve(OUT, 'app-07-phone.png'), fullPage: true })
console.log('wrote app-07-phone.png')

// On a phone the results are behind a button, so they are opened.
await phone.click('[data-testid="toggle-results"]')
await phone.waitForTimeout(1000)
await phone.screenshot({ path: resolve(OUT, 'app-08-phone-results.png'), fullPage: true })
console.log('wrote app-08-phone-results.png')

await browser.close()
console.log('done')

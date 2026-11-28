/**
 * Check the camera on a real photo.
 *
 * A picture of a tiled wall is made here, fed to the app's file input, and
 * the count the phone came up with is read back off the screen. It is the
 * only way to know the counting works in the browser and not just in a test.
 *
 *   npm run dev
 *   node tools/cameracheck.mjs
 */
import { chromium } from '@playwright/test'
import { mkdirSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'

const URL = process.env.APP_URL ?? 'http://localhost:5173'
const OUT = resolve(process.cwd(), 'e2e', 'screenshots')
mkdirSync(OUT, { recursive: true })

const browser = await chromium.launch({ channel: 'chromium' })
const page = await browser.newPage({ viewport: { width: 1280, height: 1000 } })
page.on('pageerror', (error) => console.log('[error]', error.message))

// A wall of tiles: light faces with dark grout lines down them.
await page.setContent('<canvas id="c" width="640" height="480"></canvas>')
const dataUrl = await page.evaluate(() => {
  const canvas = document.getElementById('c')
  const ctx = canvas.getContext('2d')
  const spacing = 64
  for (let x = 0; x < canvas.width; x += spacing) {
    ctx.fillStyle = '#4a4640'
    ctx.fillRect(x, 0, 3, canvas.height)
  }
  ctx.fillStyle = '#ded9cd'
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  for (let x = 0; x < canvas.width; x += spacing) {
    ctx.fillStyle = '#4a4640'
    ctx.fillRect(x, 0, 3, canvas.height)
  }
  // A row of joints across, so the count is not just noise.
  ctx.fillStyle = '#cfc9bb'
  for (let y = 0; y < canvas.height; y += spacing) {
    ctx.fillRect(0, y, canvas.width, 3)
  }
  return canvas.toDataURL('image/png')
})
await browser.close()

const file = resolve(process.cwd(), 'e2e', 'screenshots', 'tiled-wall.png')
writeFileSync(file, Buffer.from(dataUrl.split(',')[1], 'base64'))
console.log('wrote', file, '- 9 tiles across')

const browser2 = await chromium.launch({ channel: 'chromium' })
const page2 = await browser2.newPage({ viewport: { width: 1280, height: 1200 } })
page2.on('pageerror', (error) => console.log('[error]', error.message))
page2.on('console', (m) => {
  if (m.type() === 'error') console.log('[page]', m.text().slice(0, 200))
})

await page2.goto(`${URL}/#/camera`, { waitUntil: 'load' })
// The input is hidden, so it is waited for as attached rather than visible.
await page2.waitForSelector('[data-testid="camera-photo-input"]', {
  state: 'attached',
  timeout: 60000,
})
await page2.setInputFiles('[data-testid="camera-photo-input"]', file)
await page2.waitForTimeout(1500)

const body = await page2.evaluate(() => document.body.innerText)
const count = body.match(/can see (\d+) joints/)
console.log(count ? `the phone found ${count[1]} joints` : 'the phone found nothing')

await page2.screenshot({ path: resolve(OUT, 'app-09-camera.png'), fullPage: true })
console.log('wrote app-09-camera.png')

await browser2.close()

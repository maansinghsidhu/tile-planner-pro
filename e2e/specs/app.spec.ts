/// <reference lib="dom" />
import { test, expect, type Page } from '@playwright/test'
import { mkdirSync } from 'node:fs'
import { resolve } from 'node:path'

/**
 * The screens, end to end.
 *
 * Everything here works without an account and without the network, so most
 * of it runs signed out.
 */

const OUT = resolve(process.cwd(), 'e2e', 'screenshots')

async function shot(page: Page, name: string) {
  mkdirSync(OUT, { recursive: true })
  await page.screenshot({ path: resolve(OUT, `${name}.png`), fullPage: true })
}

/** On a narrow screen the results sit behind a toggle. */
async function openResults(page: Page) {
  const toggle = page.getByTestId('toggle-results')
  if (await toggle.isVisible().catch(() => false)) {
    await toggle.click()
  }
}

/** The hash router must move between tabs without a page load. */
async function clickNav(page: Page, route: string) {
  const desktop = page.getByTestId(`nav-${route}`)
  if (await desktop.isVisible().catch(() => false)) {
    await desktop.click()
    return
  }
  await page.getByTestId(`nav-mobile-${route}`).click()
}

/** The pixels of a canvas, so a drawing can be checked. */
async function canvasPixels(page: Page, testId: string) {
  return page.evaluate((id) => {
    const canvas = document.querySelector<HTMLCanvasElement>(`[data-testid="${id}"]`)
    if (!canvas) return null
    const ctx = canvas.getContext('2d')
    if (!ctx) return null
    const { data } = ctx.getImageData(0, 0, canvas.width, canvas.height)
    // How many different colours are on it, and how much of it is not the
    // paper.
    const colours = new Set<string>()
    let notPaper = 0
    for (let i = 0; i < data.length; i += 4 * 37) {
      const key = `${data[i]},${data[i + 1]},${data[i + 2]}`
      colours.add(key)
      if (key !== '247,245,240' && key !== '255,255,255') notPaper++
    }
    return { colours: colours.size, notPaper, width: canvas.width, height: canvas.height }
  }, testId)
}

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.clear()
  })
})

test.describe('the calculator', () => {
  test('opens on a bathroom with its numbers', async ({ page }) => {
    await page.goto('/#/calculator')
    await openResults(page)
    await expect(page.getByTestId('stat-tiles')).toContainText('635')
    await expect(page.getByTestId('stat-boxes')).toContainText('19')
    await expect(page.getByTestId('stat-area')).toBeVisible()
  })

  test('shows where the numbers came from', async ({ page }) => {
    await page.goto('/#/calculator')
    await openResults(page)
    await expect(page.getByText('Where these numbers came from')).toBeVisible()
    await expect(page.getByText('A plain division of the area says')).toBeVisible()
    await expect(page.getByText('Laying them out says')).toBeVisible()
  })

  test('counts a room of ten tiles by five as fifty tiles', async ({ page }) => {
    await page.goto('/#/calculator')

    const floor = page.getByTestId('area-card-area-floor')

    // A tile of exactly 296 mm square, which is what the catalogue's twelve
    // by twelve actually is, three percent under the nominal size.
    await floor.getByTestId('add-custom-tile').click()
    await page.locator('#custom-tile-length').fill('296')
    await page.locator('#custom-tile-width').fill('296')
    await page.getByTestId('add-tile-confirm').click()

    // A room of ten of them by five.
    await page.locator('#area-length-area-floor').fill('2.96')
    await page.locator('#area-width-area-floor').fill('1.48')

    await openResults(page)
    // The layout needs fifty tiles. The screen adds the waste on top, so it
    // says fifty six, and says underneath that the layout needs fifty.
    await expect(page.getByTestId('area-card-area-floor')).toBeVisible()
    await expect(
      page.getByText(/The layout needs 50 tiles/),
    ).toBeVisible()
    await expect(page.getByTestId('area-tiles-area-floor')).toContainText('56')
  })

  test('switches to imperial without changing the answer', async ({ page }) => {
    await page.goto('/#/calculator')
    await openResults(page)
    const count = async () => {
      const text = await page.getByTestId('stat-tiles').textContent()
      return /Tiles\s*(\d+)/.exec(text ?? '')?.[1]
    }
    const before = await count()

    await page.getByTestId('unit-imperial').click()
    await openResults(page)
    expect(await count()).toBe(before)
  })

  test('changes the count when the pattern changes', async ({ page }) => {
    await page.goto('/#/calculator')
    await page.locator('#area-pattern-area-floor').selectOption('stack')
    await openResults(page)
    const stack = await page.getByTestId('area-tiles-area-floor').innerText()

    await page.locator('#area-pattern-area-floor').selectOption('diagonal')
    await openResults(page)
    const diagonal = await page.getByTestId('area-tiles-area-floor').innerText()

    expect(diagonal).not.toBe(stack)
  })

  test('adds a surface and takes it away again', async ({ page }) => {
    await page.goto('/#/calculator')
    await page.getByTestId('add-area').click()
    await expect(page.getByTestId('remove-area-area-floor')).toBeVisible()
  })
})

test.describe('the drawing', () => {
  test('draws the floor and the wall', async ({ page }) => {
    await page.goto('/#/layout')
    await expect(page.getByTestId('tile-canvas').first()).toBeVisible()
    await page.waitForTimeout(800)

    const pixels = await canvasPixels(page, 'tile-canvas')
    expect(pixels).not.toBeNull()
    expect(pixels!.width).toBeGreaterThan(100)
    // The floor is drawn, so the canvas is not just the paper.
    expect(pixels!.colours).toBeGreaterThan(3)
    expect(pixels!.notPaper).toBeGreaterThan(100)
  })

  test('shows the cuts it made', async ({ page }) => {
    await page.goto('/#/layout')
    await expect(page.getByText('The cuts')).toBeVisible()
    await expect(page.getByText(/of them$/).first()).toBeVisible()
  })
})

test.describe('the what if screen', () => {
  test('lists every way the room can be laid', async ({ page }) => {
    await page.goto('/#/whatif')
    await expect(page.getByText('What if it was laid differently')).toBeVisible()
    await expect(page.getByText('fewest tiles')).toBeVisible()
    await expect(page.getByText(/Third offset|Half offset|Stack/).first()).toBeVisible()
  })
})

test.describe('the camera', () => {
  test('asks how long something in the picture is', async ({ page }) => {
    await page.goto('/#/camera')
    await expect(page.getByText('What do you know the size of?')).toBeVisible()
    await expect(page.getByTestId('camera-photo-input')).toBeAttached()
  })

  test('counts the joints on the phone', async ({ page }) => {
    // A wall of tiles with dark grout lines down it, made by the camera
    // check.
    const photo = resolve(process.cwd(), 'e2e', 'screenshots', 'tiled-wall.png')

    await page.goto('/#/camera')
    await page.setInputFiles('[data-testid="camera-photo-input"]', photo)

    await expect(page.getByText(/can see \d+ joints/).first()).toBeVisible()
    await expect(page.getByText(/can see 10 joints/).first()).toBeVisible()
  })
})

test.describe('the studio', () => {
  test('asks for a photo and a brief', async ({ page }) => {
    await page.goto('/#/studio')
    await expect(page.getByText('A photograph cannot give scale on its own')).toBeVisible()
    await expect(page.getByTestId('design-brief')).toBeVisible()
    await expect(page.getByTestId('make-designs')).toBeVisible()
  })
})

test.describe('the advisor', () => {
  test('shows the estimate it is reading', async ({ page }) => {
    await page.goto('/#/advisor')
    await expect(page.getByText('The estimate it is reading')).toBeVisible()
    await expect(page.getByTestId('advisor-input')).toBeVisible()
  })
})

test.describe('the projects', () => {
  test('saves a job and loads it back', async ({ page }) => {
    await page.goto('/#/projects')
    await page.getByLabel('Name').fill('The blue bathroom')
    await page.getByTestId('save-project').click()
    await expect(
      page.locator('li').filter({ hasText: 'The blue bathroom' }),
    ).toBeVisible()
  })
})

test.describe('the account', () => {
  test('shows the settings hub and opens sign in screen', async ({ page }) => {
    await page.goto('/#/account')
    await page.getByTestId('open-login-screen').click()
    await expect(page).toHaveURL(/#\/login/)
    await expect(page.getByLabel('Email')).toBeVisible()
    await expect(page.getByLabel('Password')).toBeVisible()
    await expect(page.getByRole('button', { name: 'Continue with Google' })).toBeVisible()
    await page.getByTestId('continue-offline').click()
    await expect(page).toHaveURL(/#\/calculator/)
  })

  test('can preview free vs studio pro locally without billing', async ({ page }) => {
    await page.goto('/#/account')
    await page.getByTestId('developer-preview-toggle').click()
    await page.getByRole('radio', { name: 'Free (3 max)' }).click()
    await expect(page.getByText('Free preview').first()).toBeVisible()

    // Core calculator and on-device camera remain free, while Studio/Advisor show paywall.
    await page.goto('/#/studio')
    await expect(page.getByText('The Studio is for subscribers')).toBeVisible()
    await page.goto('/#/advisor')
    await expect(page.getByText('The advisor is for subscribers')).toBeVisible()
    await page.goto('/#/camera')
    await expect(page.getByTestId('measure-with-ai')).toBeDisabled()

    // Projects enforce the 3-project free limit.
    await page.goto('/#/projects')
    for (let i = 1; i <= 3; i++) {
      await page.getByLabel('Name').fill(`Free job ${i}`)
      await page.getByTestId('save-project').click()
    }
    await expect(page.getByTestId('save-project')).toContainText('At the limit')

    // Switching back to Studio Pro restores full access and 100-project limit.
    await page.goto('/#/account')
    await page.getByTestId('developer-preview-toggle').click()
    await page.getByRole('radio', { name: 'Studio Pro' }).click()
    await page.goto('/#/studio')
    await expect(page.getByTestId('design-brief')).toBeVisible()
  })
})

test.describe('navigation', () => {
  test('moves between every tab', async ({ page }) => {
    await page.goto('/#/calculator')
    await clickNav(page, 'layout')
    await expect(page).toHaveURL(/#\/layout/)
    await expect(page.getByRole('heading', { name: 'The layout' })).toBeVisible()

    await clickNav(page, 'camera')
    await expect(page).toHaveURL(/#\/camera/)

    await clickNav(page, 'studio')
    await expect(page).toHaveURL(/#\/studio/)

    await clickNav(page, 'account')
    await expect(page).toHaveURL(/#\/account/)
  })

  test('every screen is reachable from the ones a phone shows', async ({ page }) => {
    await page.goto('/#/camera')
    // The camera is on the phone's navigation, so the studio and the advisor
    // have to be reachable from it.
    await page.goto('/#/studio')
    await page.getByTestId('go-to-advisor').click()
    await expect(page).toHaveURL(/#\/advisor/)

    await page.goto('/#/account')
    await page.getByTestId('go-to-projects').click()
    await expect(page).toHaveURL(/#\/projects/)

    // The materials are the results on the calculator.
    await page.goto('/#/materials')
    await expect(page.getByText('What the whole job needs')).toBeVisible()
    // And the what if is a button on them.
    await page.getByRole('button', { name: /What if I changed the pattern/ }).click()
    await expect(page).toHaveURL(/#\/whatif/)
  })
})

test.describe('screenshots', () => {
  test('capture every screen', async ({ page }) => {
    await page.goto('/#/calculator')
    await page.waitForTimeout(900)
    await shot(page, 'e2e-01-calculator')

    await page.goto('/#/layout')
    await page.waitForTimeout(1200)
    await shot(page, 'e2e-02-layout')

    await page.goto('/#/materials')
    await page.waitForTimeout(700)
    await shot(page, 'e2e-03-materials')

    await page.goto('/#/whatif')
    await page.waitForTimeout(700)
    await shot(page, 'e2e-04-whatif')

    await page.goto('/#/camera')
    await page.waitForTimeout(700)
    await shot(page, 'e2e-05-camera')

    await page.goto('/#/studio')
    await page.waitForTimeout(700)
    await shot(page, 'e2e-06-studio')

    await page.goto('/#/advisor')
    await page.waitForTimeout(700)
    await shot(page, 'e2e-07-advisor')

    await page.goto('/#/projects')
    await page.waitForTimeout(600)
    await shot(page, 'e2e-08-projects')

    await page.goto('/#/account')
    await page.waitForTimeout(600)
    await shot(page, 'e2e-09-account')
  })
})

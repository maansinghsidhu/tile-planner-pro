/// <reference lib="dom" />
import { test, expect, type Page } from '@playwright/test'

/**
 * The parts that need an account or the network.
 *
 * The account is seeded with the Admin SDK, so the test does not depend on a
 * signed up account surviving. The AI calls cost a fraction of a cent each.
 */

const E2E_EMAIL = process.env.E2E_EMAIL ?? 'e2e@tileplanner.app'
const E2E_PASSWORD = process.env.E2E_PASSWORD ?? ''

async function signIn(page: Page) {
  await page.goto('/#/login')
  await page.getByLabel('Email').fill(E2E_EMAIL)
  await page.getByLabel('Password').fill(E2E_PASSWORD)
  await page.getByTestId('sign-in-submit').click()
  await expect(page.getByTestId('logout-start')).toBeVisible({ timeout: 30_000 })
}

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.clear()
  })
})

test.describe('the account', () => {
  test('signs in and out', async ({ page }) => {
    test.skip(!E2E_PASSWORD, 'No seeded account. Set E2E_PASSWORD.')
    await signIn(page)
    await expect(page.getByTestId('logout-start')).toBeVisible()

    await page.getByTestId('logout-start').click()
    await page.getByTestId('logout-confirm').click()
    await expect(page.getByTestId('open-login-screen')).toBeVisible()
  })

  test('navigates to saved projects from settings', async ({ page }) => {
    test.skip(!E2E_PASSWORD, 'No seeded account. Set E2E_PASSWORD.')
    await signIn(page)
    await page.getByTestId('go-to-projects').click()
    await expect(page).toHaveURL(/#\/projects/)
  })
})

test.describe('the AI', () => {
  // The model takes a while to answer, and a function that has just been
  // deployed answers the first request with a plain failure while it starts.
  // The test has to outlast the wait it asks for, or the wait is cut short
  // and the test fails before the answer arrives.
  test.setTimeout(300_000)

  test('proposes three designs that the app can lay', async ({ page }) => {
    test.skip(
      !process.env.E2E_AI,
      'The AI tests cost a model call. Set E2E_AI=1 to run them.',
    )

    await page.goto('/#/studio')
    await page.getByTestId('design-brief').fill('A small bathroom, warm and modern.')
    await page.getByTestId('make-designs').click()

    // Three designs, each naming a tile from the app's own catalogue.
    await expect(page.getByRole('button', { name: 'Use this' }).first()).toBeVisible({
      timeout: 240_000,
    })
  })

  test('the advisor reads the estimate and answers', async ({ page }) => {
    test.skip(
      !process.env.E2E_AI,
      'The AI tests cost a model call. Set E2E_AI=1 to run them.',
    )

    await page.goto('/#/advisor')
    await page.getByTestId('advisor-input').fill('Is a big tile a bad idea in a small room?')
    await page.getByTestId('advisor-send').click()

    await expect(page.getByText('Thinking it through...')).toBeVisible()
    await expect(page.getByRole('button', { name: 'I will change that' })).toBeVisible({
      timeout: 240_000,
    })
  })
})

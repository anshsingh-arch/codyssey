import { expect, test } from '@playwright/test'
import type { Page } from '@playwright/test'

async function enterCampus(page: Page) {
  await page.goto('/campus')
  const viewport = page.getByRole('region', { name: 'Campus viewport' })
  await expect(viewport.locator('[data-render-status="ready"]')).toBeVisible({ timeout: 25000 })
  const confirmAvatar = page.getByRole('button', { name: /Enter Virtual World as/i })
  try {
    await confirmAvatar.waitFor({ state: 'visible', timeout: 10000 })
    await confirmAvatar.click()
  } catch {
    // Avatar already chosen in persisted state.
  }
}

test('starts on campus, opens and closes map preserving perspective, and toggles first/third-person view', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await enterCampus(page)

  const initialView = page.locator('[data-perspective="third"]')
  await expect(initialView).toBeVisible()
  const canvas = initialView.locator('canvas')
  await expect(canvas).toHaveAttribute('data-player', /,/)

  // Open & close map via M / Escape
  await page.keyboard.press('m')
  await expect(page.getByRole('dialog')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(initialView).toBeVisible()

  // Toggle to eye-level first-person perspective via V
  await page.keyboard.press('v')
  await expect(page.locator('[data-perspective="first"]')).toBeVisible()
})

test('renders 3D campus cleanly on mobile portrait with touch controls and zero overflow', async ({ browser }) => {
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
    reducedMotion: 'reduce',
  })
  try {
    const page = await context.newPage()
    await enterCampus(page)
    const canvas = page.locator('[data-perspective] canvas').first()
    await expect(canvas).toBeVisible()
    await expect(canvas).toHaveAttribute('data-look', /,/)
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
  } finally {
    await context.close()
  }
})

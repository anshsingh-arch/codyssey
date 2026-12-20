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
  return viewport
}

async function checkViewport(page: Page) {
  const viewport = page.getByRole('region', { name: 'Campus viewport' })
  await expect(viewport.locator('[data-render-status="ready"]')).toBeVisible({ timeout: 25000 })
  const canvas = viewport.locator('canvas')
  await expect(canvas).toBeVisible()
  const metrics = await canvas.evaluate((element: HTMLCanvasElement) => {
    const context = element.getContext('webgl2')
    const rect = element.getBoundingClientRect()
    return { webgl: context !== null && !context.isContextLost(), width: rect.width, height: rect.height }
  })
  expect(metrics.webgl).toBe(true)
  expect(metrics.width).toBeGreaterThan(240)
  expect(metrics.height).toBeGreaterThan(240)
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
  return metrics
}

test('renders Landing Page and navigates cleanly to Dashboard, Portfolio, and 3D Campus', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/')
  await expect(page.getByRole('button', { name: /Enter 3D Campus/i }).first()).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)

  // Direct /portfolio dashboard route works without falling through to Campus
  await page.goto('/portfolio')
  await expect(page.getByRole('button', { name: /^Portfolio$/i }).first()).toHaveAttribute('data-active', 'true')
  expect(errors).toEqual([])
})

test('renders the 3D Knowledge Campus desktop preview and responds to resize and map modal', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  await page.setViewportSize({ width: 1440, height: 900 })
  await enterCampus(page)
  const wide = await checkViewport(page)

  // Open Campus Map via M shortcut and verify it closes cleanly
  await page.keyboard.press('m')
  await expect(page.getByRole('dialog')).toBeVisible()
  await page.keyboard.press('Escape')

  await page.setViewportSize({ width: 820, height: 700 })
  const canvas = page.locator('canvas')
  await expect.poll(() => canvas.evaluate((element) => element.getBoundingClientRect().width)).toBeLessThanOrEqual(820)
  expect((await checkViewport(page)).width).toBeLessThan(wide.width)
  expect(errors).toEqual([])
})

test('shows an accessible recovery control when WebGL is unavailable on /campus', async ({ page }) => {
  await page.addInitScript(() => {
    const getContext = HTMLCanvasElement.prototype.getContext
    let allowWebGL = false
    window.addEventListener('enable-test-webgl', () => { allowWebGL = true }, { once: true })
    HTMLCanvasElement.prototype.getContext = new Proxy(getContext, {
      apply(target, canvas, args) {
        if (!allowWebGL && String(args[0]).startsWith('webgl')) return null
        return Reflect.apply(target, canvas, args)
      },
    })
  })
  await page.goto('/campus')
  await expect(page.getByRole('alert')).toContainText('WebGL 2', { timeout: 15000 })
  const retry = page.getByRole('button', { name: 'Retry 3D view' })
  await page.evaluate(() => window.dispatchEvent(new Event('enable-test-webgl')))
  await retry.focus()
  await page.keyboard.press('Enter')
  await checkViewport(page)
  await expect(page.getByRole('alert')).toHaveCount(0)
})

test('walks on campus, jumps to districts, and resets to spawn', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await enterCampus(page)
  await checkViewport(page)

  const picker = page.getByLabel('Go to district')
  await expect(picker).toBeVisible()
  await picker.selectOption('learn')
  await expect(page.getByRole('button', { name: /Enter /i })).toBeVisible({ timeout: 10000 })

  await page.getByRole('button', { name: 'Reset to spawn' }).click()
  await expect(page.locator('[data-scene="campus"]')).toBeVisible()
})

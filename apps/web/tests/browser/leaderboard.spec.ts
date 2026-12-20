import { expect, test } from '@playwright/test'
import path from 'node:path'

const shotDir = process.env.LB_SHOT_DIR

test.describe('Dashboard Leaderboard', () => {
  test('renders 3D podium, weekly/overall top performers, and Top-3 gap comparison on desktop and mobile', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto('/leaderboard')

    await expect(page.getByRole('heading', { name: 'Leaderboard' })).toBeVisible()
    await expect(page.getByRole('tab', { name: 'This week' })).toHaveAttribute('aria-selected', 'true')
    await expect(page.getByText('Weekly top performer')).toBeVisible()
    await expect(page.getByText('Overall top performer')).toBeVisible()
    await expect(page.getByRole('heading', { name: '3D performance podium' })).toBeVisible()
    await expect(page.getByRole('heading', { name: 'Your gap to top 3' })).toBeVisible()
    await expect(page.getByRole('heading', { name: 'Weekwise top performers' })).toBeVisible()

    // Wait briefly for 3D prism entrance morph to settle
    await page.waitForTimeout(700)

    // Verify 3D canvas rendered actual non-transparent graphics
    const paintedPixels = await page.locator('.lb-canvas').evaluate((el) => {
      const canvas = el as HTMLCanvasElement
      const ctx = canvas.getContext('2d')
      if (!ctx || canvas.width === 0 || canvas.height === 0) return 0
      const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data
      let nonZero = 0
      for (let i = 3; i < data.length; i += 40) {
        if ((data[i] ?? 0) > 10) nonZero++
      }
      return nonZero
    })
    expect(paintedPixels).toBeGreaterThan(200)

    // Assert zero horizontal overflow at desktop
    const desktopOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    )
    expect(desktopOverflow).toBeLessThanOrEqual(1)

    if (shotDir) {
      await page.screenshot({ path: path.join(shotDir, 'lb-desktop-weekly.png'), fullPage: true })
    }

    // Switch to Overall view and spotlight #1 in 3D comparison
    await page.getByRole('tab', { name: 'Overall' }).click()
    await expect(page.getByRole('tab', { name: 'Overall' })).toHaveAttribute('aria-selected', 'true')
    await page.getByRole('button', { name: /#1.*Maya Lin/i }).first().click()
    await page.evaluate(() => window.scrollTo(0, 0))
    await page.waitForTimeout(550)

    if (shotDir) {
      await page.screenshot({ path: path.join(shotDir, 'lb-desktop-overall.png'), fullPage: true })
    }

    // Test Front Compare 3D camera mode + past week inspection
    await page.getByRole('button', { name: 'Front compare' }).click()
    await page.getByRole('button', { name: /Last week/i }).click()
    await expect(page.getByRole('status').filter({ hasText: /Viewing archived standings/i })).toBeVisible()
    await page.evaluate(() => window.scrollTo(0, 0))
    await page.waitForTimeout(550)

    if (shotDir) {
      await page.screenshot({ path: path.join(shotDir, 'lb-desktop-front-archived.png'), fullPage: true })
    }

    // Return to current week & verify mobile 390x844 responsive layout with zero horizontal overflow
    await page.getByRole('button', { name: 'Return to this week' }).click()
    await page.setViewportSize({ width: 390, height: 844 })
    await page.waitForTimeout(500)

    const mobileOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    )
    expect(mobileOverflow).toBeLessThanOrEqual(1)

    if (shotDir) {
      await page.screenshot({ path: path.join(shotDir, 'lb-mobile-weekly.png'), fullPage: true })
    }
  })
})

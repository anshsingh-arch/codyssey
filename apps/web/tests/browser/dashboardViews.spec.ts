import { expect, test } from '@playwright/test'
import fs from 'node:fs'
import path from 'node:path'

const shotDir = process.env.DASH_SHOT_DIR

async function countPaintedCanvasPixels(page: import('@playwright/test').Page, selector: string) {
  return page.locator(selector).first().evaluate((el) => {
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
}

async function scrollThroughPage(page: import('@playwright/test').Page) {
  const maxH = await page.evaluate(() => document.documentElement.scrollHeight)
  for (let y = 0; y <= maxH; y += 450) {
    await page.evaluate((pos) => window.scrollTo(0, pos), y)
    await page.waitForTimeout(160)
  }
  await page.waitForTimeout(650)
  await page.evaluate(() => window.scrollTo(0, 0))
  await page.waitForTimeout(180)
}

test.describe('Dashboard Analytics, Reports, PDF Export & Rankings', () => {
  test('renders Analytics 3D comparison, Reports 3D seal + PDF download, and reference Rankings feed', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 })

    // 1. Leaderboard Rankings Reference Feed
    await page.goto('/leaderboard')
    await expect(page.getByRole('heading', { name: 'Rankings' })).toBeVisible()
    await scrollThroughPage(page)
    await expect(page.locator('.lb-rank-row-card').first()).toBeVisible()
    if (shotDir) {
      await page.screenshot({ path: path.join(shotDir, 'dash-leaderboard-rankings.png'), fullPage: true })
    }

    // 2. Analytics Section (3D Bars + 3D Crystal + Benchmark Switching)
    await page.goto('/analytics')
    await expect(page.getByRole('heading', { name: 'Analytics' })).toBeVisible()
    await expect(page.getByRole('heading', { name: '3D performance matrix' })).toBeVisible()
    await expect(page.getByRole('heading', { name: 'Benchmark comparison' })).toBeVisible()
    await scrollThroughPage(page)

    const barsPixels = await countPaintedCanvasPixels(page, '.lb-canvas')
    expect(barsPixels).toBeGreaterThan(200)

    const analyticsOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    )
    expect(analyticsOverflow).toBeLessThanOrEqual(1)

    if (shotDir) {
      await page.screenshot({ path: path.join(shotDir, 'dash-analytics-bars.png'), fullPage: true })
    }

    // Switch benchmark to Top 3 and 3D visual to 3D Crystal
    await page.getByRole('tab', { name: 'Top 3' }).click()
    await page.getByRole('button', { name: '3D Crystal' }).click()
    await page.waitForTimeout(650)

    const crystalPixels = await countPaintedCanvasPixels(page, '.lb-canvas')
    expect(crystalPixels).toBeGreaterThan(200)
    await page.evaluate(() => window.scrollTo(0, 0))
    if (shotDir) {
      await page.screenshot({ path: path.join(shotDir, 'dash-analytics-crystal.png'), fullPage: true })
    }

    // 3. Reports Section (3D Mastery Seal + Official Codyssey Report Card Preview + Real PDF Download)
    await page.goto('/reports')
    await expect(page.getByRole('heading', { name: 'Reports & Report Card' })).toBeVisible()
    await expect(page.getByRole('heading', { name: '3D mastery seal' })).toBeVisible()
    await expect(page.getByRole('heading', { name: 'Official Codyssey report card preview' })).toBeVisible()
    await scrollThroughPage(page)

    const sealPixels = await countPaintedCanvasPixels(page, '.lb-canvas')
    expect(sealPixels).toBeGreaterThan(200)

    const reportsOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    )
    expect(reportsOverflow).toBeLessThanOrEqual(1)

    if (shotDir) {
      await page.screenshot({ path: path.join(shotDir, 'dash-reports-desktop.png'), fullPage: true })
    }

    // Verify real binary PDF report card download
    const [download] = await Promise.all([
      page.waitForEvent('download'),
      page.getByRole('button', { name: 'Download PDF' }).first().click(),
    ])
    expect(download.suggestedFilename()).toMatch(/^Codyssey-Report-Card-.*\.pdf$/)
    const downloadedPath = await download.path()
    expect(downloadedPath).toBeTruthy()
    if (downloadedPath) {
      const buf = fs.readFileSync(downloadedPath)
      expect(buf.byteLength).toBeGreaterThan(2500)
      expect(buf.subarray(0, 8).toString('latin1')).toBe('%PDF-1.4')
    }

    // 4. Mobile 390x844 responsive check on Reports (scrolled through to inspect full card)
    await page.setViewportSize({ width: 390, height: 844 })
    await scrollThroughPage(page)
    const mobileReportsOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    )
    expect(mobileReportsOverflow).toBeLessThanOrEqual(1)
    if (shotDir) {
      await page.screenshot({ path: path.join(shotDir, 'dash-reports-mobile.png'), fullPage: true })
    }
  })

  test('shows Your learning skyline 3D canvas above the fold on /dashboard before scrolling', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 720 })
    await page.goto('/dashboard')
    await expect(page.getByRole('heading', { name: 'Your learning skyline' })).toBeVisible()
    await page.waitForTimeout(750)

    const scrollY = await page.evaluate(() => window.scrollY)
    expect(scrollY).toBe(0)

    if (shotDir) {
      await page.screenshot({ path: path.join(shotDir, 'dash-overview-above-fold-1280x720.png') })
    }

    const stageBox = await page.locator('.dash-skyline-stage').boundingBox()
    expect(stageBox).not.toBeNull()
    expect(stageBox!.y).toBeGreaterThan(180)
    expect(stageBox!.y + stageBox!.height).toBeLessThanOrEqual(720)

    const skylinePixels = await countPaintedCanvasPixels(page, '.dash-skyline-canvas')
    expect(skylinePixels).toBeGreaterThan(200)
  })
})

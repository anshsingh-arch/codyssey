import { expect, test } from '@playwright/test'
import fs from 'node:fs'
import path from 'node:path'

const shotDir = process.env.DASH_SHOT_DIR

test.describe('Dashboard Courses Studio, Overview Redesign & Mobile Polish', () => {
  test('generates custom AI YouTube course, renders handwritten notes PDF, transcript, and quiz', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 })

    // 1. Open Dashboard Overview and inspect redesigned clean layout
    await page.goto('/dashboard')
    await expect(page.getByRole('heading', { name: 'Your learning skyline' })).toBeVisible()
    await expect(page.getByRole('button', { name: /Courses/i })).toBeVisible()
    const maxH = await page.evaluate(() => document.documentElement.scrollHeight)
    for (let y = 0; y <= maxH; y += 450) {
      await page.evaluate((pos) => window.scrollTo(0, pos), y)
      await page.waitForTimeout(160)
    }
    await page.waitForTimeout(600)
    await page.evaluate(() => window.scrollTo(0, 0))
    await page.waitForTimeout(200)
    await expect(page.getByRole('heading', { name: 'Performance Pulse' })).toBeVisible()

    const ovOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    )
    expect(ovOverflow).toBeLessThanOrEqual(1)

    if (shotDir) {
      await page.screenshot({ path: path.join(shotDir, 'dash-overview-full-1440.png'), fullPage: true })
    }

    // 2. Navigate via sidebar "Courses" item
    await page.getByRole('button', { name: /^Courses/i }).first().click()
    await expect(page.getByRole('heading', { name: 'AI Course Studio' })).toBeVisible()
    await expect(page.getByRole('heading', { name: 'Design Your Personalised Course' })).toBeVisible()

    // Pick React Hooks topic, Hindi (Prioritised), Intermediate, and generate
    await page.getByRole('button', { name: 'React Hooks' }).click()
    await page.getByRole('radio', { name: 'Intermediate' }).click()
    await page.getByRole('button', { name: 'Generate My Course' }).click()

    await expect(page.getByRole('heading', { name: 'Personalised Learning Modules' })).toBeVisible()
    await expect(page.getByText(/Viewer Signal:/i).first()).toBeVisible()
    await page.waitForTimeout(450)

    if (shotDir) {
      await page.screenshot({ path: path.join(shotDir, 'dash-courses-builder-modules.png'), fullPage: true })
    }

    // Verify Replace Video swaps to another video
    const firstTitleBefore = await page.locator('.cs-video-title').first().innerText()
    await page.getByRole('button', { name: /Replace Video/i }).first().click()
    await page.waitForTimeout(250)
    const firstTitleAfter = await page.locator('.cs-video-title').first().innerText()
    expect(firstTitleAfter).not.toBe(firstTitleBefore)

    // 3. Enter Lesson Studio (Split-screen YouTube + Handwritten Notes + Transcript + Quiz)
    await page.getByRole('button', { name: /Enter Lesson/i }).first().click()
    await expect(page.locator('.cs-player-iframe')).toBeVisible()
    await expect(page.locator('.cs-hand-title')).toBeVisible()
    await page.waitForTimeout(450)

    // Toggle Highlight mode & highlight first note card
    await page.getByRole('button', { name: 'Highlight' }).click()
    await page.locator('.cs-note-card').first().click()
    await expect(page.locator('.cs-note-card').first()).toHaveAttribute('data-highlighted', 'true')

    if (shotDir) {
      await page.screenshot({ path: path.join(shotDir, 'dash-courses-lesson-notes.png'), fullPage: true })
    }

    // Download Handwritten Notes PDF and verify real %PDF-1.4 payload
    const [pdfDownload] = await Promise.all([
      page.waitForEvent('download'),
      page.getByRole('button', { name: 'PDF', exact: true }).click(),
    ])
    expect(pdfDownload.suggestedFilename()).toMatch(/^Codyssey-Notes-.*\.pdf$/)
    const pdfPath = await pdfDownload.path()
    expect(pdfPath).toBeTruthy()
    if (pdfPath) {
      const buf = fs.readFileSync(pdfPath)
      expect(buf.byteLength).toBeGreaterThan(2000)
      expect(buf.subarray(0, 8).toString('latin1')).toBe('%PDF-1.4')
    }

    // Switch to Transcript tab & click a cue
    await page.getByRole('tab', { name: 'Transcript' }).click()
    await expect(page.locator('.cs-cue-row').first()).toBeVisible()
    await page.locator('.cs-cue-row').nth(2).locator('.cs-ts-jump-btn').click()
    if (shotDir) {
      await page.screenshot({ path: path.join(shotDir, 'dash-courses-transcript.png'), fullPage: true })
    }

    // Switch to Understanding Check & submit answers
    await page.getByRole('tab', { name: 'Understanding Check' }).click()
    const cards = page.locator('.cs-quiz-card')
    const count = await cards.count()
    expect(count).toBeGreaterThanOrEqual(3)
    for (let i = 0; i < count; i++) {
      await cards.nth(i).locator('.cs-quiz-opt').first().click()
    }
    await page.getByRole('button', { name: 'Submit Answers' }).click()
    await expect(page.locator('.cs-quiz-result')).toBeVisible()

    // Mark lesson completed
    await page.getByRole('button', { name: /Mark as Completed/i }).click()
    await expect(page.getByRole('button', { name: /Completed/i })).toBeVisible()

    // 4. Mobile 390x844 responsive verification (0px horizontal overflow)
    await page.setViewportSize({ width: 390, height: 844 })
    await page.waitForTimeout(300)
    const mobileOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    )
    expect(mobileOverflow).toBeLessThanOrEqual(1)
    if (shotDir) {
      await page.screenshot({ path: path.join(shotDir, 'dash-courses-mobile.png'), fullPage: true })
    }
  })
})

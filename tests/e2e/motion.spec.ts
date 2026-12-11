import { demo, expect, readout, test } from './helpers'

test.describe('intro sequence', () => {
  test('never shows to a reader who asked for less motion, and says it is done at once', async ({ page }) => {
    await expect(readout(page, 'intro-sequence')).toHaveText('played 1 · done 1')
    await expect(demo(page, 'intro-sequence').locator('.er-intro')).toHaveCount(0)
    await demo(page, 'intro-sequence').getByRole('button', { name: 'Play again' }).click()
    await expect(readout(page, 'intro-sequence')).toHaveText('played 2 · done 2')
  })

  test('plays its pictures, can be skipped with a key or the button, and uncovers the page', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    const card = demo(page, 'intro-sequence')
    const intro = card.locator('.er-intro')
    await card.getByRole('button', { name: 'Play again' }).click()
    await expect(intro).toBeVisible()
    // The pictures go by too fast to be content: none of them is announced.
    await expect(intro.getByRole('img')).toHaveCount(0)
    await expect(intro.locator('.er-intro-image').first()).toHaveAttribute('data-state', /current|past/)
    await page.keyboard.press('Escape')
    await expect(intro).toHaveCount(0)
    await expect(readout(page, 'intro-sequence')).toHaveText('played 2 · done 2')

    await card.getByRole('button', { name: 'Play again' }).click()
    await card.getByRole('button', { name: 'Skip intro' }).click()
    await expect(intro).toHaveCount(0)
    await expect(readout(page, 'intro-sequence')).toHaveText('played 3 · done 3')

    // Left alone, it runs to the end: six pictures, the finale, then it lifts away.
    await card.getByText('Shrink', { exact: true }).click()
    await expect(intro).toHaveAttribute('data-phase', 'finale', { timeout: 4000 })
    await expect(intro).toHaveCount(0, { timeout: 4000 })
    await expect(readout(page, 'intro-sequence')).toHaveText('played 3 · done 4')
    await expect(card.getByText('Photography and art direction')).toBeVisible()

    // Row: the pictures line up side by side, in order, then it fades.
    await card.getByText('Row', { exact: true }).click()
    await expect(intro).toHaveAttribute('data-lined', '', { timeout: 4000 })
    await page.waitForTimeout(1200)
    const lefts = await intro.locator('.er-intro-image').evaluateAll((pictures) => pictures.map((picture) => picture.getBoundingClientRect().left))
    expect(lefts).toEqual([...lefts].sort((a, b) => a - b))
    await expect(intro).toHaveCount(0, { timeout: 4000 })
    await expect(readout(page, 'intro-sequence')).toHaveText('played 3 · done 5')
  })
})

test.describe('scatter text', () => {
  test('reads as one piece of text, with the letters hidden from screen readers', async ({ page }) => {
    const text = demo(page, 'scatter-text').locator('.er-scatter-text')
    await expect(text.locator('.er-scatter-text-label')).toHaveText('Quiet things, made well')
    await expect(text.locator('.er-scatter-text-char')).toHaveCount(20)
    await expect(text.locator('[aria-hidden="true"]')).toContainText('Quiet')
  })

  test('scatters and gathers, and stays put for a reader who asked for less motion', async ({ page }) => {
    const card = demo(page, 'scatter-text')
    const first = card.locator('.er-scatter-text-char').first()
    await expect(readout(page, 'scatter-text')).toHaveText('gathered')
    await card.getByRole('button', { name: 'Scatter' }).click()
    await expect(readout(page, 'scatter-text')).toHaveText('scattered')
    await expect(first).toHaveCSS('transform', 'none')

    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await card.getByRole('button', { name: 'Gather' }).click()
    await expect(readout(page, 'scatter-text')).toHaveText('gathered', { timeout: 4000 })
    await expect(first).toHaveCSS('transform', 'none')
    await card.getByRole('button', { name: 'Scatter' }).click()
    await expect(readout(page, 'scatter-text')).toHaveText('scattered', { timeout: 4000 })
    await expect(first).not.toHaveCSS('transform', 'none')
    // Strewn over the page, letters do not catch clicks meant for what is under them.
    await expect(first).toHaveCSS('pointer-events', 'none')
  })

  test('follows a value from 0 to 1 when tied to one', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    const card = demo(page, 'scatter-text')
    const first = card.locator('.er-scatter-text-char').first()
    await card.getByText('Drag', { exact: true }).click()
    await expect(card.locator('.er-scatter-text')).toHaveAttribute('data-motion', 'linked')
    // At 0 every letter is in place: an identity transform.
    await expect(first).toHaveCSS('transform', 'matrix(1, 0, 0, 1, 0, 0)')
    await card.getByRole('slider', { name: 'Scatter' }).fill('100')
    await expect(first).not.toHaveCSS('transform', 'matrix(1, 0, 0, 1, 0, 0)')
  })
})

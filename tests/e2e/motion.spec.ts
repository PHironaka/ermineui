import { demo, expect, readout, test } from './helpers'

test.describe('intro sequence', () => {
  test('shows a reader who asked for less motion how it ends, at once', async ({ page }) => {
    const intro = demo(page, 'intro-sequence').locator('.er-intro')
    await expect(readout(page, 'intro-sequence')).toHaveText('played 1 · done 1')
    await expect(intro).toHaveAttribute('data-phase', 'rest')
    await expect(intro).toHaveAttribute('data-lined', '')
    await expect(intro.locator('.er-scatter-text')).toHaveAttribute('data-state', 'gathered')
    await expect(intro.getByRole('button', { name: 'Skip intro' })).toHaveCount(0)
  })

  test('plays its pictures with the name at the edges, can be skipped, and ends in a row with the name in the middle', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    const card = demo(page, 'intro-sequence')
    const intro = card.locator('.er-intro')
    const name = intro.locator('.er-scatter-text')
    await card.getByRole('button', { name: 'Play again' }).click()
    await expect(intro).toBeVisible()
    // The pictures go by too fast to be content: none of them is announced.
    await expect(intro.getByRole('img')).toHaveCount(0)
    await expect(intro.locator('.er-intro-image').first()).toHaveAttribute('data-state', /current|past/)
    await expect(name).toHaveAttribute('data-state', 'scattered')
    // The name stays out of sight until the last two seconds.
    await expect(name).toHaveAttribute('data-hidden', '')
    // A key skips straight to the end, which stays.
    await page.keyboard.press('Escape')
    await expect(intro).toHaveAttribute('data-phase', 'rest')
    await expect(name).toHaveAttribute('data-state', 'gathered')
    await expect(name).not.toHaveAttribute('data-hidden', '')
    await expect(readout(page, 'intro-sequence')).toHaveText('played 2 · done 2')

    await card.getByRole('button', { name: 'Play again' }).click()
    await card.getByRole('button', { name: 'Skip intro' }).click()
    await expect(intro).toHaveAttribute('data-phase', 'rest')
    await expect(readout(page, 'intro-sequence')).toHaveText('played 3 · done 3')

    // Left alone: the name waits at the edges until the pictures have lined up in a row, in order, and then it all stays.
    await card.getByText('Scatter', { exact: true }).click()
    await expect(intro).toHaveAttribute('data-lined', '', { timeout: 4000 })
    await expect(name).toHaveAttribute('data-state', 'scattered')
    await expect(intro).toHaveAttribute('data-phase', 'rest', { timeout: 5000 })
    await expect(name).toHaveAttribute('data-state', 'gathered')
    await expect(readout(page, 'intro-sequence')).toHaveText('played 3 · done 4')
    await page.waitForTimeout(1200)
    const lefts = await intro.locator('.er-intro-image').evaluateAll((pictures) => pictures.map((picture) => picture.getBoundingClientRect().left))
    expect(lefts).toEqual([...lefts].sort((a, b) => a - b))
    await expect(intro).toBeVisible()
    await expect(intro.getByRole('button', { name: 'Skip intro' })).toHaveCount(0)

    // Single: the others fade, leaving the last picture alone, and the name comes in over it.
    await card.getByText('Single', { exact: true }).click()
    await expect(intro).toHaveAttribute('data-phase', 'rest', { timeout: 5000 })
    await expect(name).toHaveAttribute('data-state', 'gathered')
    await expect(intro.locator('.er-intro-image').first()).toHaveCSS('opacity', '0')
    await expect(intro.locator('.er-intro-image[data-last]')).toHaveCSS('opacity', '1')
    // The words stop either side of the picture, not over it.
    await page.waitForTimeout(1100)
    const picture = (await intro.locator('.er-intro-image[data-last]').boundingBox())!
    const [first, last] = await name.locator('.er-scatter-text-word').evaluateAll((words) => words.map((word) => word.getBoundingClientRect().toJSON()))
    expect(first.right).toBeLessThanOrEqual(picture.x)
    expect(last.left).toBeGreaterThanOrEqual(picture.x + picture.width)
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

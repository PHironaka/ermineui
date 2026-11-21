import { demo, expect, test } from './helpers'

test.describe('webgl hero and shader canvas', () => {
  test('draws each preset with WebGL, sized to the device pixels', async ({ page }) => {
    const card = demo(page, 'webgl-hero')
    const canvas = card.locator('canvas')
    await canvas.scrollIntoViewIfNeeded()
    await expect(card.locator('.er-shader-canvas')).not.toHaveAttribute('data-state', 'fallback')
    // Decoration only: hidden from screen readers.
    await expect(canvas).toHaveAttribute('aria-hidden', 'true')
    const size = await canvas.evaluate((el: HTMLCanvasElement) => ({
      width: el.width,
      expected: Math.round(el.clientWidth * Math.min(devicePixelRatio, 2)),
    }))
    expect(size.width).toBe(size.expected)

    const shots: Buffer[] = []
    for (const name of ['Aurora', 'Contours', 'Dots']) {
      await card.getByRole('radio', { name }).click()
      await expect(card.locator('.er-shader-canvas')).not.toHaveAttribute('data-state', 'fallback')
      shots.push(await canvas.screenshot())
    }
    // Three different pictures: each shader compiled and drew something of its own.
    expect(shots[0]!.equals(shots[1]!)).toBe(false)
    expect(shots[1]!.equals(shots[2]!)).toBe(false)
  })

  test('holds still for reduced motion until the reader presses play, then can be paused', async ({ page }) => {
    const card = demo(page, 'webgl-hero')
    const play = card.getByRole('button', { name: 'Play background animation' })
    await play.scrollIntoViewIfNeeded()
    await expect(play).toBeVisible()
    await play.click()
    const pause = card.getByRole('button', { name: 'Pause background animation' })
    await expect(pause).toBeVisible()
    await pause.click()
    await expect(play).toBeVisible()
  })

  test('the title is the section heading', async ({ page }) => {
    const card = demo(page, 'webgl-hero')
    await expect(card.getByRole('region', { name: 'Made for the way light moves' })).toBeVisible()
  })
})

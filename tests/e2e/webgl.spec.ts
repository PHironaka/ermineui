import { demo, expect, readout, test } from './helpers'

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
    for (const name of ['Aurora', 'Contours', 'Dots', 'Knot']) {
      await card.getByRole('radio', { name }).click()
      await expect(card.locator('.er-shader-canvas')).not.toHaveAttribute('data-state', 'fallback')
      shots.push(await canvas.screenshot())
    }
    // Three different pictures: each shader compiled and drew something of its own.
    expect(shots[0]!.equals(shots[1]!)).toBe(false)
    expect(shots[1]!.equals(shots[2]!)).toBe(false)
    expect(shots[2]!.equals(shots[3]!)).toBe(false)
    // Back from the 3D scene to a flat shader: the depth test it turned on must not hide the new picture.
    await card.getByRole('radio', { name: 'Dots' }).click()
    expect((await canvas.screenshot()).equals(shots[2]!)).toBe(true)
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

test.describe('shader canvas', () => {
  test('draws a fragment shader and a 3D scene, each labelled as a picture', async ({ page }) => {
    const card = demo(page, 'shader-canvas')
    const ripples = card.getByRole('img', { name: 'Rings rippling out from the pointer' })
    const knot = card.getByRole('img', { name: 'A torus knot turning slowly' })
    await ripples.scrollIntoViewIfNeeded()
    await expect(ripples).toBeVisible()
    await expect(knot).toBeVisible()
    await expect(readout(page, 'shader-canvas')).toHaveText(/ripples: WebGL [12] · knot: WebGL [12]/)
    expect((await ripples.screenshot()).equals(await knot.screenshot())).toBe(false)
  })

  test('holds still under reduced motion, and moves when Play is chosen', async ({ page }) => {
    const card = demo(page, 'shader-canvas')
    const knot = card.getByRole('img', { name: 'A torus knot turning slowly' })
    await knot.scrollIntoViewIfNeeded()
    await expect(readout(page, 'shader-canvas')).toContainText('knot: WebGL')
    const still = await knot.screenshot()
    await page.waitForTimeout(300)
    expect((await knot.screenshot()).equals(still)).toBe(true)
    await card.getByRole('radio', { name: 'Play' }).click()
    await expect.poll(async () => (await knot.screenshot()).equals(still)).toBe(false)
  })
})

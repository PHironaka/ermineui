import type { Locator, Page } from '@playwright/test'
import { demo, expect, test } from './helpers'

const cell = (page: Page, name: string) => demo(page, 'layout').locator(`[data-cell="${name}"]`)
const box = async (locator: Locator) => (await locator.boundingBox())!
/** Where the 12 guide columns are drawn: the width of one and the gap between them. */
async function columns(page: Page) {
  const guides = demo(page, 'layout').locator('.layout-column')
  const [first, second] = [await box(guides.nth(0)), await box(guides.nth(1))]
  return { left: first.x, column: first.width, gap: second.x - first.x - first.width }
}
const width = (page: Page) => demo(page, 'layout').getByRole('radiogroup', { name: 'Grid width' })

test.describe('layout', () => {
  test('stacks everything full width in a narrow grid', async ({ page }) => {
    await width(page).getByRole('radio', { name: 'Phone' }).check()
    const grid = await box(demo(page, 'layout').locator('.layout-spans'))
    // Even with the wide gutter of a wide screen, the narrow grid's columns keep some width.
    expect((await columns(page)).column).toBeGreaterThan(10)
    const main = await box(cell(page, 'main'))
    const aside = await box(cell(page, 'aside'))
    // Spans given only from md up are full width below it.
    expect(Math.abs(main.width - grid.width)).toBeLessThan(1)
    expect(aside.y).toBeGreaterThan(main.y + main.height)
    // { base: 6 } is half the row, so two cards sit side by side.
    const [first, second] = [await box(cell(page, 'card-1')), await box(cell(page, 'card-2'))]
    expect(Math.abs(first.y - second.y)).toBeLessThan(1)
    expect(first.width).toBeLessThan(grid.width / 2)
  })

  test('goes to 8 + 4 and offsets by column once the grid is wider than 48rem', async ({ page }) => {
    await width(page).getByRole('radio', { name: 'Tablet' }).check()
    await expect.poll(async () => (await box(cell(page, 'aside'))).y).toBeLessThan((await box(cell(page, 'main'))).y + 1)
    const [main, aside] = [await box(cell(page, 'main')), await box(cell(page, 'aside'))]
    const { left, column, gap } = await columns(page)
    // 8 columns and 7 gaps beside 4 columns and 3 gaps.
    expect(Math.abs(main.width - (8 * column + 7 * gap))).toBeLessThan(1)
    expect(Math.abs(aside.width - (4 * column + 3 * gap))).toBeLessThan(1)
    // Starting at column 4 means three columns and three gaps in from the edge.
    const offset = await box(cell(page, 'offset'))
    expect(Math.abs(offset.x - left - 3 * (column + gap))).toBeLessThan(1)
    expect(Math.abs(offset.width - (6 * column + 5 * gap))).toBeLessThan(1)
  })

  test('spaces columns by the gutter, and follows the density of --er-space-unit', async ({ page }) => {
    const grid = demo(page, 'layout').locator('.layout-spans')
    const gutter = await grid.evaluate((element) => {
      const probe = document.createElement('div')
      probe.style.width = 'var(--er-gutter)'
      element.append(probe)
      const width = probe.getBoundingClientRect().width
      probe.remove()
      return width
    })
    // A wide grid has the full gutter between its columns.
    expect((await columns(page)).gap).toBeCloseTo(gutter, 0)

    const stack = demo(page, 'layout').locator('.layout-frame-inner')
    const rowGap = () => stack.evaluate((element) => parseFloat(getComputedStyle(element).rowGap))
    await page.evaluate(() => document.documentElement.style.setProperty('--er-space-unit', '0.25rem'))
    expect(await rowGap()).toBe(32) // --er-space-8 is 8 units
    await page.evaluate(() => document.documentElement.style.setProperty('--er-space-unit', '0.5rem'))
    expect(await rowGap()).toBe(64)
  })

  test('fits as many index cards in a row as the minimum width allows', async ({ page }) => {
    const items = demo(page, 'layout').getByRole('list').getByRole('listitem')
    await expect(items).toHaveCount(6)
    const list = demo(page, 'layout').getByRole('list')
    const { width, gap } = await list.evaluate((element) => ({ width: element.clientWidth, gap: parseFloat(getComputedStyle(element).columnGap) }))
    const tops = await items.evaluateAll((elements) => elements.map((element) => Math.round(element.getBoundingClientRect().top)))
    const perRow = tops.filter((top) => top === tops[0]).length
    // As many 15rem columns as fit, with the gutter between them.
    expect(perRow).toBe(Math.min(6, Math.max(1, Math.floor((width + gap) / (240 + gap)))))
    expect((await box(items.nth(0))).width).toBeGreaterThanOrEqual(240 - 1)
    await expect(items.nth(0).getByRole('img', { name: 'Quiet rooms, Interior studio' })).toBeVisible()
  })

  test('keeps the container to its size and centres it', async ({ page }) => {
    const container = demo(page, 'layout').locator('.er-container')
    const measured = await container.evaluate((element) => {
      const style = getComputedStyle(element)
      const own = element.getBoundingClientRect()
      const parent = element.parentElement!.getBoundingClientRect()
      return { maxWidth: parseFloat(style.maxWidth), margin: parseFloat(style.paddingLeft), left: own.left - parent.left, right: parent.right - own.right }
    })
    // lg is 72rem of content plus the page margin on either side, centred in what holds it.
    expect(measured.maxWidth).toBeCloseTo(72 * 16 + 2 * measured.margin, 0)
    expect(Math.abs(measured.left - measured.right)).toBeLessThan(1)
  })
})

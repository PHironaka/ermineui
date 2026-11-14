import { demo, expect, readout, test } from './helpers'

test.describe('relative time', () => {
  test('says how long ago or how far ahead, with the full date in the markup', async ({ page }) => {
    const items = demo(page, 'relative-time').getByRole('listitem')
    await expect(items.nth(0).locator('time')).toHaveText('now')
    await expect(items.nth(1).locator('time')).toHaveText('3 minutes ago')
    await expect(items.nth(2).locator('time')).toHaveText('yesterday')
    await expect(items.nth(3).locator('time')).toHaveText('in 5 days')
    // Past a year it shows the date itself.
    await expect(items.nth(4).locator('time')).toHaveText(/^[A-Z][a-z]{2} \d{1,2}, \d{4}$/)
    await expect(items.nth(5).locator('time')).toHaveText('3 min. ago')
    await expect(items.nth(1).locator('time')).toHaveAttribute('datetime', /^\d{4}-\d{2}-\d{2}T/)
    await expect(items.nth(1).locator('time')).toHaveAttribute('title', /\d{4}/)
  })

  test('keeps itself up to date', async ({ page }) => {
    await page.clock.install()
    await page.goto('/')
    const time = demo(page, 'relative-time').getByRole('listitem').first().locator('time')
    await expect(time).toHaveText('now')
    await page.clock.runFor(60_000)
    await expect(time).toHaveText('1 minute ago')
    await page.clock.runFor(2 * 60_000)
    await expect(time).toHaveText('3 minutes ago')
  })
})

test.describe('show more', () => {
  test('cuts long text to its lines and shows the rest on request', async ({ page }) => {
    const card = demo(page, 'show-more')
    const button = card.getByRole('button', { name: 'Show more' })
    const text = card.locator('.er-show-more-content').first()
    const closed = (await text.boundingBox())!.height
    await expect(button).toHaveAttribute('aria-expanded', 'false')
    await button.click()
    await expect(card.getByRole('button', { name: 'Show less' })).toHaveAttribute('aria-expanded', 'true')
    await expect(readout(page, 'show-more')).toHaveText('open: true')
    expect((await text.boundingBox())!.height).toBeGreaterThan(closed * 1.4)
  })

  test('cuts other content to a height, and gives no button when everything fits', async ({ page }) => {
    const card = demo(page, 'show-more')
    await expect(card.getByRole('listitem').last()).not.toBeInViewport()
    await card.getByRole('button', { name: 'Show all ingredients' }).click()
    await expect(card.getByRole('button', { name: 'Show fewer' })).toBeVisible()
    await card.getByRole('listitem').last().scrollIntoViewIfNeeded()
    await expect(card.getByRole('listitem').last()).toBeInViewport()
    await expect(card.locator('.er-show-more').last().getByRole('button')).toHaveCount(0)
  })
})

test.describe('cookie consent', () => {
  test('asks once; rejecting turns everything optional off and is remembered', async ({ page }) => {
    const card = demo(page, 'cookie-consent')
    const banner = card.getByRole('region', { name: 'Cookies' })
    await expect(banner).toBeVisible()
    await banner.getByRole('button', { name: 'Reject all' }).click()
    await expect(banner).toHaveCount(0)
    await expect(readout(page, 'cookie-consent')).toHaveText('necessary on · analytics off · marketing off')
    await page.reload()
    await expect(demo(page, 'cookie-consent').getByRole('region', { name: 'Cookies' })).toHaveCount(0)
    await expect(readout(page, 'cookie-consent')).toHaveText('necessary on · analytics off · marketing off')
  })

  test('preferences save a choice per kind, and open again from a settings link', async ({ page }) => {
    const card = demo(page, 'cookie-consent')
    await card.getByRole('region', { name: 'Cookies' }).getByRole('button', { name: 'Choose' }).click()
    const dialog = page.getByRole('dialog', { name: 'Cookie preferences' })
    await expect(dialog.getByRole('switch', { name: 'Necessary' })).toBeChecked()
    await expect(dialog.getByRole('switch', { name: 'Necessary' })).toBeDisabled()
    await expect(dialog.getByRole('switch', { name: 'Analytics' })).not.toBeChecked()
    await expect(dialog.getByRole('switch', { name: 'Analytics' })).toHaveAccessibleDescription(/Count visits/)
    await dialog.getByRole('switch', { name: 'Analytics' }).check()
    await dialog.getByRole('button', { name: 'Save choices' }).click()
    await expect(dialog).toHaveCount(0)
    await expect(readout(page, 'cookie-consent')).toHaveText('necessary on · analytics on · marketing off')
    await expect(card.getByRole('region', { name: 'Cookies' })).toHaveCount(0)

    await card.getByRole('button', { name: 'Cookie settings' }).click()
    await expect(dialog.getByRole('switch', { name: 'Analytics' })).toBeChecked()
    await dialog.getByRole('button', { name: 'Accept all' }).click()
    await expect(readout(page, 'cookie-consent')).toHaveText('necessary on · analytics on · marketing on')

    await card.getByRole('button', { name: 'Ask again' }).click()
    await expect(card.getByRole('region', { name: 'Cookies' })).toBeVisible()
  })
})

test.describe('activity calendar', () => {
  test('shows a year of days by weekday, with month labels and a total', async ({ page }) => {
    const card = demo(page, 'activity-calendar')
    const grid = card.getByRole('grid', { name: 'Commits in the year to 14 November 2026' })
    await expect(grid.getByRole('row')).toHaveCount(7)
    await expect(grid.locator('[data-date]')).toHaveCount(371)
    await expect(card.locator('.er-activity-months span').first()).toHaveText('Nov')
    await expect(card.locator('.er-activity-summary')).toHaveText(/^\d+ commits in the last year$/)
  })

  test('arrow keys move a day or a week and read each day out; Enter picks it', async ({ page }) => {
    const grid = demo(page, 'activity-calendar').getByRole('grid')
    const last = grid.locator('[data-date="2026-11-14"]')
    await expect(last).toHaveAttribute('tabindex', '0')
    await expect(grid.locator('[tabindex="0"]')).toHaveCount(1)
    await last.focus()
    await expect(last).toHaveAccessibleName(/^Saturday, November 14, 2026: (\d+ commits?|0 commits)$/)
    await page.keyboard.press('ArrowLeft')
    await expect(grid.locator('[data-date="2026-11-07"]')).toBeFocused()
    await page.keyboard.press('ArrowUp')
    await expect(grid.locator('[data-date="2026-11-06"]')).toBeFocused()
    // Nothing after the last day: the focus stays.
    await page.keyboard.press('ArrowRight')
    await page.keyboard.press('ArrowRight')
    await expect(grid.locator('[data-date="2026-11-13"]')).toBeFocused()
    await page.keyboard.press('Home')
    await expect(grid.locator('[data-date="2025-11-14"]')).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(readout(page, 'activity-calendar')).toHaveText(/^picked: 2025-11-14: \d+$/)
  })
})

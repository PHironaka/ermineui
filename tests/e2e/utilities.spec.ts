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

test.describe('password gate', () => {
  test('keeps the content out until the right password, then remembers it for the tab', async ({ page }) => {
    const card = demo(page, 'password-gate')
    const form = card.getByRole('form', { name: 'Studio notes' })
    const input = form.getByLabel('Password', { exact: true })
    await expect(card.getByText('Kiln firing moved')).toHaveCount(0)

    await form.getByRole('button', { name: 'Unlock' }).click()
    await expect(form.getByRole('alert')).toHaveText('Enter the password.')

    await input.fill('wrong')
    await input.press('Enter')
    await expect(form.getByRole('alert')).toHaveText('That password is not right.')
    await expect(input).toHaveAttribute('aria-invalid', 'true')
    await expect(readout(page, 'password-gate')).toHaveText('wrong password × 1')

    await input.fill('ermine')
    await input.press('Enter')
    await expect(card.getByText('Kiln firing moved')).toBeVisible()
    await expect(form).toHaveCount(0)
    await expect(card.locator('.er-password-gate-content')).toBeFocused()
    await expect(readout(page, 'password-gate')).toHaveText('unlocked')

    await page.reload()
    await expect(demo(page, 'password-gate').getByText('Kiln firing moved')).toBeVisible()

    await demo(page, 'password-gate').getByRole('button', { name: 'Lock again' }).click()
    await expect(demo(page, 'password-gate').getByRole('form', { name: 'Studio notes' })).toBeVisible()
    await page.reload()
    await expect(demo(page, 'password-gate').getByText('Kiln firing moved')).toHaveCount(0)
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

test.describe('slot picker', () => {
  test('starts on the first day with times; arrow keys change day; a time is chosen and sent with the form', async ({ page }) => {
    const card = demo(page, 'slot-picker')
    const days = card.getByRole('group', { name: 'Day' })
    const monday = days.getByRole('radio', { name: 'Monday, November 16, 5 times' })
    await expect(monday).toBeChecked()
    await expect(days.getByRole('radio', { name: 'Saturday, November 21, full' })).toBeDisabled()

    const times = card.getByRole('group', { name: 'Times on Monday, November 16' })
    await expect(times.getByRole('radio')).toHaveCount(5)
    await times.getByRole('radio', { name: '10:00 AM to 10:30 AM' }).check()
    await expect(readout(page, 'slot-picker')).toHaveText('slot: 2026-11-16T10:00')
    await expect(card.locator('input[name="slot"]:checked')).toHaveValue('2026-11-16T10:00')

    await monday.focus()
    await page.keyboard.press('ArrowRight')
    const tuesday = days.getByRole('radio', { name: /^Tuesday, November 17/ })
    await expect(tuesday).toBeChecked()
    await expect(tuesday).toBeFocused()
    await expect(card.getByRole('group', { name: 'Times on Tuesday, November 17' })).toBeVisible()
    // The slot chosen on Monday stays chosen until another time is picked.
    await expect(readout(page, 'slot-picker')).toHaveText('slot: 2026-11-16T10:00')
    await expect(card.getByText('Times are in New York time (EST).')).toBeVisible()
  })
})

test.describe('before / after', () => {
  test('the divider is a slider: keys move it and the picture is cut where it sits', async ({ page }) => {
    const card = demo(page, 'before-after')
    const slider = card.getByRole('slider', { name: 'Divider between before and after' })
    await expect(slider).toHaveAttribute('aria-valuetext', '50% Before, 50% After')
    await expect(card.getByRole('img', { name: /flat greys/ })).toBeAttached()
    await slider.focus()
    await page.keyboard.press('ArrowLeft')
    await page.keyboard.press('ArrowLeft')
    await expect(readout(page, 'before-after')).toHaveText('divider: 48%')
    await page.keyboard.press('End')
    await expect(readout(page, 'before-after')).toHaveText('divider: 100%')
    await expect(card.locator('.er-before-after-before')).toHaveCSS('clip-path', 'inset(0px 0% 0px 0px)')

    // Pressing a point on the picture moves the divider there.
    const box = (await card.locator('.er-before-after').boundingBox())!
    await page.mouse.click(box.x + box.width * 0.25, box.y + box.height / 2)
    await expect(readout(page, 'before-after')).toHaveText(/divider: 2[3-7]%/)
  })
})

test.describe('transfer list', () => {
  test('ticked items move across, all can move at once, filters narrow a side, and a disabled item stays', async ({ page }) => {
    const card = demo(page, 'transfer-list')
    const hidden = card.getByRole('group', { name: /Hidden columns/ })
    const shown = card.getByRole('group', { name: /Shown columns/ })
    await expect(shown.getByRole('checkbox')).toHaveCount(3)
    const add = card.getByRole('button', { name: 'Move ticked to Shown columns' })
    await expect(add).toBeDisabled()

    await hidden.getByRole('checkbox', { name: 'Branch' }).check()
    await hidden.getByRole('checkbox', { name: 'Author' }).check()
    await add.click()
    await expect(readout(page, 'transfer-list')).toHaveText('shown: name, status, created, branch, author')
    await expect(card.getByRole('status')).toHaveText('2 items moved to Shown columns.')
    await expect(card.locator('input[name="columns"]')).toHaveCount(5)

    await hidden.getByRole('searchbox', { name: 'Filter Hidden columns' }).fill('re')
    await expect(hidden.getByRole('checkbox')).toHaveCount(1)
    await card.getByRole('button', { name: 'Move all to Shown columns' }).click()
    await expect(readout(page, 'transfer-list')).toHaveText('shown: name, status, created, branch, author, region')

    await card.getByRole('button', { name: 'Move all to Hidden columns' }).click()
    await expect(readout(page, 'transfer-list')).toHaveText('shown: none')
    await hidden.getByRole('searchbox').fill('')
    await expect(hidden.getByRole('checkbox', { name: 'Deployment ID' })).toBeDisabled()
  })
})

test.describe('keyboard shortcuts', () => {
  test('? opens the list from the page but not from a text field, keys are spelled out, and the list can be searched', async ({ page }) => {
    const card = demo(page, 'keyboard-shortcuts')
    const dialog = page.getByRole('dialog', { name: 'Keyboard shortcuts' })

    await page.locator('#transfer-list').getByRole('searchbox').first().focus()
    await page.keyboard.type('?')
    await expect(dialog).toBeHidden()

    await card.getByRole('button', { name: 'Keyboard shortcuts' }).focus()
    await page.keyboard.press('Shift+?')
    await expect(dialog).toBeVisible()
    const row = dialog.getByRole('term').filter({ hasText: 'Deploy the current branch' }).locator('xpath=..')
    // Spoken names are in the page for screen readers; the keycaps show symbols or short names.
    await expect(row.getByRole('definition')).toContainText(/(Command|Control) plus.*Shift plus.*D/)

    await dialog.getByRole('searchbox', { name: 'Search shortcuts' }).fill('deploy')
    await expect(dialog.getByRole('term')).toHaveText(['Deploy the current branch', 'Next deployment', 'Previous deployment'])
    await dialog.getByRole('searchbox').fill('zzz')
    await expect(dialog.getByRole('status')).toHaveText('No shortcut matches “zzz”.')
    await page.keyboard.press('Escape')
    await expect(dialog).toBeHidden()
  })
})

test.describe('grid overlay', () => {
  test('Mod+G shows and hides the grid from anywhere, even a text field, and the switch does the same', async ({ page }) => {
    const card = demo(page, 'grid-overlay')
    const overlay = page.locator('.er-grid-overlay')
    const status = page.locator('.er-grid-overlay-sr')
    await expect(overlay).toHaveCount(0)
    // Mod is whatever the page takes the system to be (Playwright's Chromium says Windows even on a Mac).
    const nav = await page.evaluate(() => (navigator as Navigator & { userAgentData?: { platform?: string } }).userAgentData?.platform ?? navigator.platform)
    const mod = /mac|iphone|ipad/i.test(nav) ? 'Meta' : 'Control'

    await page.locator('#transfer-list').getByRole('searchbox').first().focus()
    await page.keyboard.press(`${mod}+g`)
    await expect(overlay).toBeVisible()
    await expect(overlay.locator('.er-grid-overlay-column')).toHaveCount(12)
    await expect(readout(page, 'grid-overlay')).toHaveText('grid: shown')
    await expect(status).toHaveText('Layout grid shown, 12 columns')
    await expect(overlay).toContainText(/12 columns · (⌘G|Ctrl\+G) to hide/)
    // It lies over the page without taking clicks.
    await expect(overlay).toHaveCSS('pointer-events', 'none')

    await card.getByRole('radio', { name: '4 columns' }).click()
    await expect(overlay.locator('.er-grid-overlay-column')).toHaveCount(4)
    await card.getByRole('switch', { name: 'Baseline rows every 8px' }).click()
    await expect(overlay).toHaveAttribute('data-baseline', '')

    await page.keyboard.press(`${mod}+g`)
    await expect(overlay).toHaveCount(0)
    await expect(status).toHaveText('Layout grid hidden')
    await expect(card.getByRole('switch', { name: 'Show the layout grid' })).not.toBeChecked()
    await card.getByRole('switch', { name: 'Show the layout grid' }).click()
    await expect(overlay).toBeVisible()
  })
})

test.describe('site preview', () => {
  test('draws a page at 1440×900, scaled down to a 16:10 card, and keeps it inert until asked', async ({ page }) => {
    const card = demo(page, 'site-preview')
    const hero = card.locator('.er-site-preview').nth(0)
    await hero.scrollIntoViewIfNeeded()
    const box = (await hero.boundingBox())!
    expect(box.height).toBeCloseTo((box.width * 10) / 16, 0)

    // The frame covers the card exactly: 1440 wide, scaled to the card's width.
    const frame = card.locator('iframe[title="Hero block, live"]')
    const frameBox = (await frame.boundingBox())!
    expect(frameBox.width).toBeCloseTo(box.width, 0)
    expect(frameBox.y).toBeCloseTo(box.y, 0)
    await expect(page.frameLocator('iframe[title="Hero block, live"]').getByRole('heading').first()).toBeVisible()
    await expect(frame).toHaveAttribute('inert', '')

    await card.getByRole('switch', { name: 'Let the live pages take clicks and scrolling' }).check()
    await expect(frame).not.toHaveAttribute('inert')
  })

  test('crops a taller page or a screenshot from the middle when anchored to the centre', async ({ page }) => {
    const card = demo(page, 'site-preview')
    const preview = card.locator('.er-site-preview').nth(1)
    await preview.scrollIntoViewIfNeeded()
    const box = (await preview.boundingBox())!
    const frameBox = (await card.locator('iframe[title="Pricing page block, live"]').boundingBox())!
    // 1440×1200 is taller than 16:10, so it overhangs the card equally above and below.
    expect(frameBox.height).toBeGreaterThan(box.height)
    expect(box.y - frameBox.y).toBeCloseTo(frameBox.y + frameBox.height - (box.y + box.height), 0)

    await expect(card.getByRole('img', { name: /^Screenshot of a studio site/ })).toHaveCSS('object-position', '50% 0%')
    await expect(card.getByRole('img', { name: /cropped from the middle/ })).toHaveCSS('object-position', '50% 50%')
  })
})

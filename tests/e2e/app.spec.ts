import { demo, expect, readout, test } from './helpers'

test.describe('app bar', () => {
  test('has a heading, a back button and room for actions', async ({ page }) => {
    const card = demo(page, 'app-bar')
    const bar = card.locator('.er-app-bar')
    await expect(bar.getByRole('heading', { name: 'Orders' })).toBeVisible()
    await bar.getByRole('button', { name: 'Back' }).click()
    await expect(readout(page, 'app-bar')).toHaveText('back')
    await bar.getByRole('button', { name: 'Search orders' }).click()
    await expect(readout(page, 'app-bar')).toHaveText('search')
  })
})

test.describe('fab', () => {
  test('opens a stack of actions, takes focus into it, and closes on Escape or a choice', async ({ page }) => {
    const card = demo(page, 'app-bar')
    const fab = card.getByRole('button', { name: 'New', exact: true })
    await expect(fab).toHaveAttribute('aria-expanded', 'false')
    await fab.click()
    await expect(fab).toHaveAttribute('aria-expanded', 'true')
    const actions = card.getByRole('group', { name: 'New' })
    await expect(actions.getByRole('button', { name: 'New order' })).toBeFocused()

    await page.keyboard.press('Escape')
    await expect(actions).toBeHidden()
    await expect(fab).toBeFocused()

    await fab.click()
    await actions.getByRole('button', { name: 'New customer' }).click()
    await expect(actions).toBeHidden()
    await expect(readout(page, 'app-bar')).toHaveText('new customer')
  })
})

test.describe('action sheet', () => {
  test('is a dialog named after what it acts on; choosing closes it', async ({ page }) => {
    const card = demo(page, 'action-sheet')
    const trigger = card.getByRole('button', { name: 'Item options' })
    await trigger.click()
    const sheet = page.getByRole('dialog', { name: 'Wool throw' })
    await expect(sheet).toBeVisible()
    await expect(sheet).toContainText('Moss / 130 × 180 cm')
    await expect(sheet.getByRole('button')).toHaveText(['Save for later', 'Share', 'Remove from cart', 'Cancel'])

    await sheet.getByRole('button', { name: 'Cancel' }).click()
    await expect(sheet).toBeHidden()
    await expect(card.locator('[data-readout="action-sheet"]')).toHaveText('nothing chosen')

    await trigger.click()
    await sheet.getByRole('button', { name: 'Remove from cart' }).click()
    await expect(sheet).toBeHidden()
    await expect(card.locator('[data-readout="action-sheet"]')).toHaveText('removed')
  })
})

test.describe('swipe actions', () => {
  test('tabbing onto a hidden button uncovers it, and tabbing away covers it again', async ({ page }) => {
    const card = demo(page, 'action-sheet')
    const row = card.locator('.er-swipe-actions').first()
    await expect(row).toHaveAttribute('data-state', 'closed')
    await row.getByRole('button', { name: /^Archive/ }).focus()
    await expect(row).toHaveAttribute('data-state', 'open')
    await card.getByRole('button', { name: 'Item options' }).focus()
    await expect(row).toHaveAttribute('data-state', 'closed')

    await row.getByRole('button', { name: /^Archive/ }).focus()
    await page.keyboard.press('Enter')
    await expect(readout(page, 'action-sheet')).toHaveText('archived Your order has shipped')
    await expect(card.locator('.er-swipe-actions')).toHaveCount(2)
  })
})

test.describe('pull to refresh', () => {
  test('the button refreshes for anyone not using a finger, and says when it is done', async ({ page }) => {
    const card = demo(page, 'pull-to-refresh')
    await card.getByRole('button', { name: 'Refresh' }).click()
    await expect(card.locator('.er-pull-to-refresh')).toHaveAttribute('data-state', 'refreshing')
    await expect(card.locator('.er-pull-to-refresh-status')).toHaveText('Refreshing…')
    await expect(card.locator('.feed-top .readout')).toHaveText('refreshed 1 times')
    await expect(card.locator('.er-pull-to-refresh-status')).toHaveText('Updated.')
    await expect(card.locator('.er-pull-to-refresh')).toHaveAttribute('data-state', 'idle')
  })
})

test.describe('infinite scroll', () => {
  test('loads the next rows when its end is scrolled to, and says when there are no more', async ({ page }) => {
    const card = demo(page, 'pull-to-refresh')
    await card.scrollIntoViewIfNeeded()
    await expect(readout(page, 'pull-to-refresh')).toHaveText('8 rows loaded')
    const feed = card.locator('.feed')
    // To the end, again and again, as someone reading down the list would.
    for (const rows of [16, 24]) {
      await feed.evaluate((el) => (el.scrollTop = el.scrollHeight))
      await expect(readout(page, 'pull-to-refresh')).toHaveText(`${rows} rows loaded`)
    }
    await feed.evaluate((el) => (el.scrollTop = el.scrollHeight))
    await expect(card.locator('.er-infinite-scroll-status')).toHaveText('You have reached the end.')
  })
})

test.describe('install prompt', () => {
  test('explains itself, and goes away on “Not now”', async ({ page }) => {
    const card = demo(page, 'install-prompt')
    const prompt = card.getByRole('region', { name: 'Install Ermine' })
    await expect(prompt).toContainText('Opens straight to your orders, and works offline.')
    await expect(prompt.getByRole('button', { name: 'Install' })).toBeVisible()
    await prompt.getByRole('button', { name: 'Not now' }).click()
    await expect(prompt).toBeHidden()
    await expect(card.locator('.readout').first()).toHaveText('install: not now')
  })
})

test.describe('update prompt', () => {
  test('is empty until there is an update, then offers to reload', async ({ page }) => {
    const card = demo(page, 'install-prompt')
    const prompt = card.locator('.er-update-prompt')
    await expect(prompt).toBeEmpty()
    await card.getByRole('button', { name: 'Pretend a new version shipped' }).click()
    await expect(prompt).toContainText('A new version is available.')
    await prompt.getByRole('button', { name: 'Later' }).click()
    await expect(prompt).toBeEmpty()
    await expect(readout(page, 'install-prompt')).toHaveText('update: put off')

    await card.getByRole('button', { name: 'Pretend a new version shipped' }).click()
    await prompt.getByRole('button', { name: 'Reload' }).click()
    await expect(readout(page, 'install-prompt')).toHaveText('update: reloading into the new version')
  })
})

test.describe('theme picker', () => {
  test('lays a base and an accent over the page, and shows the command that does the same in a project', async ({ page }) => {
    const variable = (name: string) => page.evaluate((name) => getComputedStyle(document.documentElement).getPropertyValue(name).trim(), name)
    const neutralPrimary = await variable('--er-primary')

    await page.getByRole('button', { name: 'Theme', exact: true }).click()
    const accent = page.getByRole('radiogroup', { name: 'Accent colour' })
    await expect(accent.getByRole('radio', { name: 'Mono (no accent)' })).toBeChecked()
    await accent.getByRole('radio', { name: 'Blue' }).check()
    await page.getByRole('radiogroup', { name: 'Base colours' }).getByRole('radio', { name: 'Slate' }).check()

    expect(await variable('--er-primary')).not.toBe(neutralPrimary)
    expect(await variable('--er-background')).toContain('264.7')
    await expect(page.locator('.colour-theme-command')).toHaveText('npx ermineui theme slate blue')

    await accent.getByRole('radio', { name: 'Mono (no accent)' }).check()
    await page.getByRole('radiogroup', { name: 'Base colours' }).getByRole('radio', { name: 'Neutral' }).check()
    expect(await variable('--er-primary')).toBe(neutralPrimary)
    await expect(page.locator('.colour-theme-command')).toHaveText('npx ermineui theme neutral')
  })

  test('lays a style over the page, alongside the colours', async ({ page }) => {
    const variable = (name: string) => page.evaluate((name) => getComputedStyle(document.documentElement).getPropertyValue(name).trim(), name)
    const button = page.getByRole('button', { name: 'Theme', exact: true })
    const height = async () => (await button.boundingBox())!.height

    expect(await height()).toBe(36)
    await page.getByRole('button', { name: 'Theme', exact: true }).click()
    const style = page.getByRole('radiogroup', { name: 'Style' })
    await expect(style.getByRole('radio', { name: 'Default' })).toBeChecked()
    await style.getByRole('radio', { name: 'Soft' }).check()
    // Firefox holds the style back until its fonts' @import has loaded, so wait for it.
    await expect.poll(() => variable('--er-radius-control')).toBe('999px')
    expect(await height()).toBe(30)
    await expect(page.locator('.colour-theme-command')).toHaveText('npx ermineui theme soft neutral')

    await style.getByRole('radio', { name: 'Default' }).check()
    await expect.poll(height).toBe(36)
    await expect(page.locator('.colour-theme-command')).toHaveText('npx ermineui theme neutral')
  })
})

test.describe('theme toggle', () => {
  test('themes its target, keeps every toggle on the same key in step, and remembers the choice', async ({ page }) => {
    const card = demo(page, 'theme-toggle')
    const preview = page.locator('#theme-preview')
    const button = card.getByRole('button', { name: 'Dark preview' })
    const choices = card.getByRole('radiogroup', { name: 'Preview theme', exact: true })
    await expect(choices.getByRole('radio', { name: 'System' })).toBeChecked()
    await expect(preview).not.toHaveAttribute('data-theme')

    await choices.getByRole('radio', { name: 'Dark' }).check()
    await expect(preview).toHaveAttribute('data-theme', 'dark')
    await expect(button).toHaveAttribute('aria-pressed', 'true')
    await expect(card.getByRole('radiogroup', { name: 'Preview theme, icons' }).getByRole('radio', { name: 'Dark' })).toBeChecked()
    await expect(readout(page, 'theme-toggle')).toHaveText('choice: dark · showing: dark')
    // Only the panel changes; the page keeps its own theme.
    await expect(page.locator('html')).not.toHaveAttribute('data-theme', 'dark')

    await button.click()
    await expect(preview).toHaveAttribute('data-theme', 'light')
    await expect(choices.getByRole('radio', { name: 'Light' })).toBeChecked()

    await page.reload()
    await expect(page.locator('#theme-preview')).toHaveAttribute('data-theme', 'light')
    await expect(readout(page, 'theme-toggle')).toHaveText('choice: light · showing: light')

    await page.locator('#theme-toggle').getByRole('radiogroup', { name: 'Preview theme', exact: true }).getByRole('radio', { name: 'System' }).check()
    await expect(page.locator('#theme-preview')).not.toHaveAttribute('data-theme')
    expect(await page.evaluate(() => localStorage.getItem('ermine-playground-preview'))).toBeNull()
  })

  test('"system" follows the operating system as it changes', async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'dark' })
    await expect(readout(page, 'theme-toggle')).toHaveText('choice: system · showing: dark')
    await expect(demo(page, 'theme-toggle').getByRole('button', { name: 'Dark preview' })).toHaveAttribute('aria-pressed', 'true')
    await page.emulateMedia({ colorScheme: 'light' })
    await expect(readout(page, 'theme-toggle')).toHaveText('choice: system · showing: light')
  })
})

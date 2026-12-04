import { demo, expect, readout, test } from './helpers'

test.describe('verify email block', () => {
  test('offers the inbox, waits before sending again, and takes the code from the email', async ({ page }) => {
    const card = demo(page, 'verify-email')
    await expect(card.getByText('a••••••@gmail.com')).toBeVisible()
    const inbox = card.getByRole('link', { name: 'Open Gmail (opens in a new tab)' })
    await expect(inbox).toHaveAttribute('href', /^https:\/\/mail\.google\.com\//)
    await expect(inbox).toHaveAttribute('target', '_blank')

    await card.getByRole('button', { name: 'send it again' }).click()
    await expect(readout(page, 'verify-email')).toHaveText('resent')
    await expect(card.getByRole('button', { name: /^send it again in \d+ s$/ })).toBeDisabled()
    await expect(card.getByText('Sent again to a••••••@gmail.com.')).toBeVisible()

    await card.getByRole('textbox', { name: 'Character 1 of 6' }).click()
    await page.keyboard.type('111111')
    await expect(card.getByText('That code is not right, or has expired.')).toBeVisible()
    await card.getByRole('textbox', { name: 'Character 1 of 6' }).click()
    await page.keyboard.type('246810')
    await expect(card.getByText('Email confirmed')).toBeVisible()
    await expect(readout(page, 'verify-email')).toHaveText('verified by code')
    await expect(card.getByRole('link', { name: 'Continue' })).toBeVisible()
  })
})

test.describe('magic link block', () => {
  test('checks the address, shows a server error, then confirms and lets the reader start again', async ({ page }) => {
    const card = demo(page, 'magic-link')
    const email = card.getByRole('textbox', { name: 'Email' })
    const send = card.getByRole('button', { name: 'Email me a sign-in link' })
    await send.click()
    await expect(email).toHaveAccessibleDescription('Enter your email address.')
    await email.fill('ada@blocked.example')
    await send.click()
    await expect(card.getByText('Too many sign-in links were asked for.')).toBeVisible()

    await email.fill('ada@outlook.com')
    await card.getByRole('button', { name: 'Email me a sign-in link' }).click()
    await expect(card.getByText('Check your email')).toBeVisible()
    await expect(card.getByRole('status').first()).toContainText('We sent a sign-in link to ada@outlook.com. It works for 15 minutes, once.')
    await expect(readout(page, 'magic-link')).toHaveText('link sent to ada@outlook.com')
    await expect(card.getByRole('link', { name: /^Open Outlook/ })).toBeVisible()
    await expect(card.getByRole('button', { name: /^Send a new link in \d+ s$/ })).toBeDisabled()

    await card.getByRole('textbox', { name: 'Character 1 of 6' }).click()
    await page.keyboard.type('123456')
    await expect(readout(page, 'magic-link')).toHaveText('code 123456')

    await card.getByRole('button', { name: 'Use a different email' }).click()
    await expect(card.getByRole('textbox', { name: 'Email' })).toBeFocused()
  })
})

test.describe('invoice block', () => {
  test('adds up the lines, and keeps its buttons off paper', async ({ page }) => {
    const card = demo(page, 'invoice')
    await expect(card.getByRole('heading', { name: 'Invoice INV-2026-0142' })).toBeVisible()
    await expect(card.getByRole('table', { name: 'Items on invoice INV-2026-0142' }).getByRole('row')).toHaveCount(5)
    const totals = card.locator('.er-invoice-totals')
    await expect(totals.getByText('$9,546.55')).toBeVisible()
    await expect(totals.locator('.er-invoice-total').last()).toHaveText(/Balance due\s*\$7,546\.55/)

    await page.evaluate(() => {
      window.print = () => document.body.setAttribute('data-printed', '')
    })
    await card.getByRole('button', { name: 'Print' }).click()
    await expect(page.locator('body')).toHaveAttribute('data-printed', '')
    await card.getByRole('button', { name: 'Pay $7,546.55' }).click()
    await expect(readout(page, 'invoice')).toHaveText('pay')

    await card.getByRole('radio', { name: 'Paid' }).check()
    await expect(card.getByRole('button', { name: /^Pay/ })).toHaveCount(0)
    await expect(card.locator('.er-invoice-status')).toHaveText('Paid')

    await page.emulateMedia({ media: 'print' })
    await expect(card.getByRole('button', { name: 'Print' })).toBeHidden()
  })
})

test.describe('blog index block', () => {
  test('leads with the featured post, pages through the rest and filters by category', async ({ page }) => {
    const card = demo(page, 'blog-index')
    await expect(card.locator('[data-featured]').getByRole('link', { name: 'How we made rollbacks take one second' })).toBeVisible()
    const status = card.getByRole('status')
    await expect(status).toHaveText('9 posts, page 1 of 2')
    const list = card.getByRole('list', { name: 'Posts' })
    await expect(list.getByRole('listitem')).toHaveCount(4)

    await card.getByRole('navigation', { name: 'Blog pages' }).getByRole('button', { name: /2/ }).click()
    await expect(status).toHaveText('9 posts, page 2 of 2')
    await expect(list).toBeFocused()
    await expect(card.locator('[data-featured]')).toHaveCount(0)

    await card.getByRole('radio', { name: 'Customers' }).click()
    await expect(status).toHaveText('2 posts in Customers')
    await expect(card.getByRole('list', { name: 'Customers posts' }).getByRole('listitem')).toHaveCount(2)
  })
})

test.describe('careers block', () => {
  test('filters the roles by team, workplace and words', async ({ page }) => {
    const card = demo(page, 'careers')
    const count = card.locator('.er-careers-count')
    await expect(count).toHaveText('6 open roles')
    await card.getByRole('combobox', { name: 'Team' }).click()
    await page.getByRole('option', { name: 'Design' }).click()
    await expect(count).toHaveText('2 open roles')
    await card.getByRole('combobox', { name: 'Workplace' }).click()
    await page.getByRole('option', { name: 'Remote' }).click()
    await expect(count).toHaveText('1 open role')
    await card.getByRole('combobox', { name: 'Team' }).click()
    await page.getByRole('option', { name: 'All teams' }).click()
    await card.getByRole('searchbox', { name: 'Search roles' }).or(card.getByRole('textbox', { name: 'Search roles' })).fill('rust')
    await expect(count).toHaveText('0 open roles')
    await card.getByRole('button', { name: 'Clear filters' }).click()
    await expect(count).toHaveText('6 open roles')
  })

  test('a role opens with its form, which is checked, sent, and then thanks the applicant', async ({ page }) => {
    const card = demo(page, 'careers')
    await card.getByRole('link', { name: 'Senior Frontend Engineer' }).click()
    await expect(card.getByRole('heading', { name: 'Senior Frontend Engineer' })).toBeFocused()
    await expect(readout(page, 'careers')).toHaveText('nothing yet')

    const send = card.getByRole('button', { name: 'Send application' })
    await send.click()
    await expect(card.getByRole('textbox', { name: 'Full name' })).toBeFocused()
    await expect(card.getByRole('textbox', { name: 'Full name' })).toHaveAccessibleDescription('Enter your name.')
    await expect(card.getByText('Add your CV or résumé.')).toBeVisible()
    await expect(card.getByText('Tick this box so we can keep your application.')).toBeVisible()

    await card.getByRole('textbox', { name: 'Full name' }).fill('Ada Brennan')
    await card.getByRole('textbox', { name: 'Email' }).fill('ada@taken.example')
    await card.getByRole('textbox', { name: 'Portfolio, LinkedIn or GitHub' }).fill('github.com/ada')
    await card.getByLabel('CV or résumé').setInputFiles({ name: 'ada-cv.pdf', mimeType: 'application/pdf', buffer: Buffer.from('%PDF-1.4') })
    await card.getByRole('checkbox', { name: /Keep my details/ }).check()
    await send.click()
    await expect(card.getByRole('textbox', { name: 'Portfolio, LinkedIn or GitHub' })).toHaveAccessibleDescription(/starting with https/)
    await card.getByRole('textbox', { name: 'Portfolio, LinkedIn or GitHub' }).fill('https://github.com/ada')
    await send.click()
    await expect(card.getByText('You have already applied for this role with that address.')).toBeVisible()

    await card.getByRole('textbox', { name: 'Email' }).fill('ada@example.com')
    await send.click()
    await expect(card.getByText('Thanks, Ada.')).toBeVisible()
    await expect(readout(page, 'careers')).toHaveText('senior-frontend: Ada Brennan <ada@example.com> with ada-cv.pdf')

    await card.getByRole('button', { name: 'All roles' }).click()
    await expect(card.getByRole('link', { name: 'Senior Frontend Engineer' })).toBeFocused()
  })
})

test.describe('file manager block', () => {
  test('opens folders from the table, the tree and the breadcrumb', async ({ page }) => {
    const card = demo(page, 'file-manager')
    const table = card.getByRole('table', { name: 'Contents of All files' })
    await expect(table.getByRole('row')).toHaveCount(6)
    await table.getByRole('button', { name: 'Clients', exact: true }).click()
    await expect(readout(page, 'file-manager')).toContainText('folder: f-clients')
    await card.getByRole('table', { name: 'Contents of Clients' }).getByRole('button', { name: 'Fernhill Coffee', exact: true }).click()
    const breadcrumb = card.getByRole('navigation', { name: 'Location in Files' })
    await expect(breadcrumb.locator('[aria-current="page"]')).toHaveText('Fernhill Coffee')
    // Files sort with their numbers in order: v3 before v10.
    await expect(card.getByRole('table', { name: 'Contents of Fernhill Coffee' }).locator('.er-file-manager-open')).toHaveText([
      'Estimate.xlsx',
      'Moodboard.png',
      'Project brief v3.docx',
      'Project brief v10.docx',
    ])
    await card.getByRole('treeitem', { name: 'Finance' }).click()
    await expect(readout(page, 'file-manager')).toContainText('folder: f-finance')
    await breadcrumb.getByRole('button', { name: 'All files' }).click()
    await expect(readout(page, 'file-manager')).toContainText('folder: top')
  })

  test('makes, renames, moves, uploads and deletes', async ({ page }) => {
    const card = demo(page, 'file-manager')
    const out = readout(page, 'file-manager')

    await card.getByRole('button', { name: 'New folder' }).click()
    const naming = page.getByRole('dialog', { name: 'New folder' })
    const name = naming.getByRole('textbox', { name: 'Name' })
    await expect(name).toHaveValue('Untitled folder')
    await name.fill('brand')
    await naming.getByRole('button', { name: 'Make folder' }).click()
    await expect(name).toHaveAccessibleDescription('There is already something called “brand” here.')
    await name.fill('Archive')
    await naming.getByRole('button', { name: 'Make folder' }).click()
    await expect(out).toHaveText('made Archive · folder: top')
    await expect(card.getByRole('treeitem', { name: 'Archive' })).toBeVisible()

    await card.getByRole('button', { name: 'Actions for Read me first.md' }).click()
    await page.getByRole('menuitem', { name: 'Rename…' }).click()
    const rename = page.getByRole('dialog', { name: 'Rename “Read me first.md”' })
    await rename.getByRole('textbox', { name: 'Name' }).fill('README.md')
    await rename.getByRole('button', { name: 'Rename' }).click()
    await expect(out).toHaveText('renamed Read me first.md to README.md · folder: top')

    await card.getByRole('button', { name: 'Actions for Showreel.mp4' }).click()
    await page.getByRole('menuitem', { name: 'Move to…' }).click()
    const moving = page.getByRole('dialog', { name: 'Move “Showreel.mp4”' })
    await moving.getByRole('treeitem', { name: 'Brand' }).click()
    await moving.getByRole('button', { name: 'Move here' }).click()
    await expect(out).toHaveText('moved demo to f-brand · folder: top')
    await expect(card.getByRole('button', { name: 'Showreel.mp4', exact: true })).toHaveCount(0)

    await card.getByLabel('Upload to All files').setInputFiles({ name: 'notes.txt', mimeType: 'text/plain', buffer: Buffer.from('hello') })
    await expect(out).toHaveText('uploaded notes.txt · folder: top')
    await expect(card.getByRole('button', { name: 'notes.txt', exact: true })).toBeVisible()

    await card.getByRole('button', { name: 'Actions for Finance' }).click()
    await page.getByRole('menuitem', { name: 'Delete…' }).click()
    const confirm = page.getByRole('alertdialog', { name: 'Delete “Finance”?' })
    await expect(confirm).toContainText('This also deletes the 2 items inside.')
    await confirm.getByRole('button', { name: 'Delete' }).click()
    await expect(out).toHaveText('deleted 3 · folder: top')
    await expect(card.getByRole('treeitem', { name: 'Finance' })).toHaveCount(0)
  })

  test('moves several ticked rows at once', async ({ page }) => {
    const card = demo(page, 'file-manager')
    await card.getByRole('checkbox', { name: 'Select row readme' }).check()
    await card.getByRole('checkbox', { name: 'Select row demo' }).check()
    await card.getByRole('group', { name: 'Actions for the selected rows' }).getByRole('button', { name: 'Move to…' }).click()
    const moving = page.getByRole('dialog', { name: 'Move 2 items' })
    // A folder cannot be moved into itself, so the picker only offers the others.
    await moving.getByRole('treeitem', { name: 'Finance' }).click()
    await moving.getByRole('button', { name: 'Move here' }).click()
    await expect(readout(page, 'file-manager')).toHaveText('moved readme, demo to f-finance · folder: top')
  })
})

test.describe('audit log block', () => {
  test('searches, filters by level, opens an event and exports what is shown', async ({ page }) => {
    const card = demo(page, 'audit-log')
    const status = card.locator('.er-audit-log-status')
    await expect(status).toHaveText('160 events')
    await card.getByRole('searchbox', { name: 'Search events' }).or(card.getByRole('textbox', { name: 'Search events' })).fill('revoked')
    await expect(status).toHaveText('12 of 160 events')
    await card.getByRole('searchbox', { name: 'Search events' }).or(card.getByRole('textbox', { name: 'Search events' })).fill('')

    await card.getByRole('button', { name: 'Level' }).click()
    await page.getByRole('menuitemcheckbox', { name: /Critical/ }).click()
    await page.keyboard.press('Escape')
    await expect(status).toHaveText('13 of 160 events')

    const list = card.getByRole('list', { name: 'Events, newest first' })
    await list.getByRole('button', { name: /failed to sign in/ }).first().click()
    const sheet = page.getByRole('dialog', { name: /failed to sign in \(wrong code\)/ })
    await expect(sheet).toBeVisible()
    await expect(sheet.getByText('auth.sign_in_failed', { exact: true })).toBeVisible()
    await expect(sheet.getByRole('group', { name: 'Raw event' })).toBeVisible()
    await page.keyboard.press('Escape')

    const download = page.waitForEvent('download')
    await card.getByRole('button', { name: 'Export CSV' }).click()
    expect((await download).suggestedFilename()).toMatch(/^audit-log-\d{4}-\d{2}-\d{2}\.csv$/)
    await expect(readout(page, 'audit-log')).toHaveText('exported 13')
  })

  test('shows the changes an event made', async ({ page }) => {
    const card = demo(page, 'audit-log')
    await card.getByRole('searchbox', { name: 'Search events' }).or(card.getByRole('textbox', { name: 'Search events' })).fill('Business plan')
    await card.getByRole('list', { name: 'Events, newest first' }).getByRole('button').first().click()
    const changes = page.getByRole('dialog').getByRole('table')
    await expect(changes.getByRole('row', { name: /plan/ })).toContainText('Team')
    await expect(changes.getByRole('row', { name: /seats/ })).toContainText('10')
  })
})

test.describe('gallery block', () => {
  test('opens a site larger, steps with the arrow keys and hands focus back to the one on show', async ({ page }) => {
    const card = demo(page, 'gallery')
    await card.getByRole('button', { name: 'View Quiet Rooms larger' }).click()
    const dialog = page.getByRole('dialog', { name: 'Quiet Rooms' })
    await expect(dialog).toContainText('1 of 8')
    await expect(dialog.getByRole('link', { name: /Visit site/ })).toHaveAttribute('href', 'https://example.com/quiet-rooms')
    await page.keyboard.press('ArrowRight')
    await expect(page.getByRole('dialog', { name: 'Fernhill Coffee' })).toContainText('2 of 8')
    await page.keyboard.press('Escape')
    await expect(card.getByRole('button', { name: 'View Fernhill Coffee larger' })).toBeFocused()
  })

  test('filters by tag and changes how many cards sit in a row', async ({ page }) => {
    const card = demo(page, 'gallery')
    await card.getByRole('radio', { name: 'Dark' }).click()
    await expect(card.locator('.er-gallery-count')).toHaveText('2 sites tagged Dark')
    await card.getByRole('radio', { name: '4' }).check()
    await expect(card.locator('.er-gallery-grid')).toHaveAttribute('data-columns', '4')
  })
})

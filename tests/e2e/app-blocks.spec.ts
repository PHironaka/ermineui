import { demo, expect, readout, test } from './helpers'

test.describe('team members block', () => {
  test('an invite is checked, added to the pending list, and can be resent or cancelled', async ({ page }) => {
    const card = demo(page, 'team-members')
    const email = card.getByRole('textbox', { name: 'Email address' })
    const send = card.getByRole('button', { name: 'Send invite', exact: true })

    await send.click()
    await expect(email).toHaveAccessibleDescription(/Enter an email address/)
    await email.fill('cyrus@northwind.example')
    await send.click()
    await expect(email).toHaveAccessibleDescription(/already on the team/)

    await email.fill('kit@northwind.example')
    await card.getByRole('combobox', { name: 'Role', exact: true }).click()
    await page.getByRole('option', { name: 'Viewer' }).click()
    await send.click()
    await expect(readout(page, 'team-members')).toHaveText('invited kit@northwind.example as viewer')
    await expect(card.getByRole('status')).toHaveText('Invite sent to kit@northwind.example.')
    await expect(email).toHaveValue('')
    const pending = card.getByRole('list', { name: /Pending invites/ })
    await expect(pending.getByRole('listitem')).toHaveCount(2)

    await pending.getByRole('button', { name: 'Resend invite to gus@northwind.example' }).click()
    await expect(readout(page, 'team-members')).toHaveText('resent to gus@northwind.example')
    await pending.getByRole('button', { name: 'Cancel invite to gus@northwind.example' }).click()
    await expect(pending.getByRole('listitem')).toHaveCount(1)
  })

  test('roles change in place, the owner and you are fixed, and removing asks first', async ({ page }) => {
    const card = demo(page, 'team-members')
    const members = card.getByRole('list', { name: /^Members/ })
    await expect(members.getByRole('listitem')).toHaveCount(5)
    // The owner (who is also the viewer here) has no role picker and no remove button.
    await expect(card.getByRole('button', { name: 'Remove Ada Brennan' })).toHaveCount(0)
    await expect(card.getByRole('combobox', { name: 'Role for Ada Brennan' })).toHaveCount(0)

    await card.getByRole('combobox', { name: 'Role for Jonah Pike' }).click()
    await page.getByRole('option', { name: 'Admin' }).click()
    await expect(readout(page, 'team-members')).toHaveText('u4 → admin')
    await expect(card.getByRole('status')).toHaveText('Jonah Pike is now an Admin.')

    const remove = card.getByRole('button', { name: 'Remove Lena Sørensen' })
    await remove.click()
    const dialog = page.getByRole('alertdialog', { name: 'Remove Lena Sørensen?' })
    await expect(dialog).toBeVisible()
    await dialog.getByRole('button', { name: 'Cancel' }).click()
    await expect(remove).toBeFocused()
    await expect(members.getByRole('listitem')).toHaveCount(5)

    await remove.click()
    await page.getByRole('alertdialog').getByRole('button', { name: 'Remove member' }).click()
    await expect(members.getByRole('listitem')).toHaveCount(4)
    await expect(readout(page, 'team-members')).toHaveText('removed u5')
  })
})

test.describe('billing block', () => {
  test('shows the plan, usage and invoices; cancelling asks first, keeps focus, and can be undone', async ({ page }) => {
    const card = demo(page, 'billing')
    await expect(card.getByText('Renews on Dec 1, 2026.')).toBeVisible()
    await expect(card.getByRole('meter', { name: /Storage/ })).toHaveAttribute('aria-valuenow', '62.4')
    await expect(card.getByText('62.4 of 100 GB')).toBeVisible()
    const invoices = card.getByRole('table', { name: 'Invoices' })
    await expect(invoices.getByRole('row')).toHaveCount(5)
    await expect(invoices.getByRole('link', { name: 'Download invoice INV-2026-011, Nov 1, 2026' })).toBeVisible()

    await card.getByRole('button', { name: 'Change plan' }).click()
    await expect(readout(page, 'billing')).toHaveText('change plan · cancelled: false')

    const cancel = card.getByRole('button', { name: 'Cancel plan' })
    await cancel.click()
    const dialog = page.getByRole('alertdialog', { name: 'Cancel the Team plan?' })
    await dialog.getByRole('button', { name: 'Keep plan' }).click()
    await expect(readout(page, 'billing')).toHaveText('change plan · cancelled: false')

    await cancel.click()
    await dialog.getByRole('button', { name: 'Cancel plan' }).click()
    await expect(readout(page, 'billing')).toHaveText('cancelled · cancelled: true')
    await expect(card.getByText('Ends on Dec 1, 2026. Nothing more will be charged.')).toBeVisible()
    await expect(card.getByRole('status')).toHaveText('Your plan is cancelled. It stays active until Dec 1, 2026.')
    const keep = card.getByRole('button', { name: 'Keep my plan' })
    await expect(keep).toBeFocused()

    await keep.click()
    await expect(readout(page, 'billing')).toHaveText('resumed · cancelled: false')
    await expect(card.getByText('Renews on Dec 1, 2026.')).toBeVisible()
  })
})

test.describe('api keys block', () => {
  test('a new key needs a name, shows its secret once with focus on it, and joins the list', async ({ page }) => {
    const card = demo(page, 'api-keys')
    const name = card.getByRole('textbox', { name: 'Key name' })
    const table = card.getByRole('table', { name: 'Your keys' })
    await expect(table.getByRole('row')).toHaveCount(4)
    await expect(table.getByRole('row', { name: /Old CI runner/ })).toContainText('Never')

    await card.getByRole('button', { name: 'Create key' }).click()
    await expect(name).toHaveAccessibleDescription(/Give the key a name/)
    await name.fill('Preview builds')
    await card.getByRole('combobox', { name: 'Access' }).click()
    await page.getByRole('option', { name: 'Read only' }).click()
    await card.getByRole('combobox', { name: 'Expires after' }).click()
    await page.getByRole('option', { name: 'Never' }).click()
    await card.getByRole('button', { name: 'Create key' }).click()

    await expect(readout(page, 'api-keys')).toHaveText('created Preview builds (read, never)')
    const secretHeading = card.getByRole('heading', { name: 'Copy your new key now' })
    await expect(secretHeading).toBeFocused()
    await expect(card.getByRole('textbox', { name: 'Secret for Preview builds' })).toHaveValue('nw_live_demo1x8Kq2mVt9LrW4ZpYc7Hs3')
    await expect(card.getByRole('button', { name: 'Copy key' })).toBeVisible()
    await expect(table.getByRole('row')).toHaveCount(5)
    await expect(table.getByRole('row', { name: /Preview builds/ })).toContainText('nw_live_…7Hs3')

    await card.getByRole('button', { name: 'Done' }).click()
    await expect(card.getByRole('textbox', { name: /Secret for/ })).toHaveCount(0)
    await expect(name).toBeFocused()
    await expect(name).toHaveValue('')
  })

  test('revoking asks first, then takes the key off the list', async ({ page }) => {
    const card = demo(page, 'api-keys')
    const table = card.getByRole('table', { name: 'Your keys' })
    await card.getByRole('button', { name: 'Revoke Old CI runner' }).click()
    await page.getByRole('alertdialog', { name: 'Revoke Old CI runner?' }).getByRole('button', { name: 'Revoke key' }).click()
    await expect(table.getByRole('row')).toHaveCount(3)
    await expect(card.getByRole('status')).toHaveText('Old CI runner was revoked.')
    await expect(readout(page, 'api-keys')).toHaveText('revoked k3')
    await expect(card.getByRole('textbox', { name: 'Key name' })).toBeFocused()
  })
})

test.describe('two-step sign-in block', () => {
  test('a wrong code clears the boxes with a message; the right one signs in as soon as it is typed', async ({ page }) => {
    const card = demo(page, 'two-factor')
    const first = card.getByRole('textbox', { name: 'Character 1 of 6' })
    await expect(card.getByText('We texted a 6-digit code to •••• 0142.')).toBeVisible()
    await first.click()
    await page.keyboard.type('111111')
    await expect(card.getByText('That code did not work. Check the newest one and try again.')).toBeVisible()
    await expect(first).toHaveValue('')
    await expect(first).toBeFocused()
    await expect(first).toHaveAttribute('aria-invalid', 'true')

    await card.getByRole('checkbox', { name: 'Trust this device for 30 days' }).check()
    await first.click()
    await page.keyboard.type('123456')
    await expect(readout(page, 'two-factor')).toHaveText('signed in with a code, device trusted')
  })

  test('a new code can be asked for after a wait, and a recovery code works instead', async ({ page }) => {
    const card = demo(page, 'two-factor')
    await card.getByRole('button', { name: 'Send a new code' }).click()
    await expect(readout(page, 'two-factor')).toHaveText('resent')
    await expect(card.getByRole('button', { name: /Send a new code in \d+ s/ })).toBeDisabled()
    await expect(card.getByText('A new code is on its way to •••• 0142.')).toBeVisible()

    await card.getByRole('button', { name: 'Use a recovery code instead' }).click()
    const field = card.getByRole('textbox', { name: 'Recovery code' })
    await expect(field).toBeFocused()
    await card.getByRole('button', { name: 'Verify' }).click()
    await expect(field).toHaveAccessibleDescription('Enter a recovery code.')
    await field.fill('wxyz-0000')
    await card.getByRole('button', { name: 'Verify' }).click()
    await expect(card.getByText('That recovery code is not right, or has been used.')).toBeVisible()
    await field.fill('ABCD-EFGH')
    await card.getByRole('button', { name: 'Verify' }).click()
    await expect(readout(page, 'two-factor')).toHaveText('signed in with a recovery code')

    await card.getByRole('button', { name: 'Use a code we send you instead' }).click()
    await expect(card.getByRole('textbox', { name: 'Character 1 of 6' })).toBeFocused()
  })
})

test.describe('calendar app block', () => {
  const iso = (date: Date) => new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate())).toISOString().slice(0, 10)
  const addDays = (date: string, days: number) => new Date(new Date(date).getTime() + days * 86_400_000).toISOString().slice(0, 10)
  const longDate = (date: string) => new Intl.DateTimeFormat('en-US', { dateStyle: 'full', timeZone: 'UTC' }).format(new Date(date))
  const today = iso(new Date())
  const monday = addDays(today, -((new Date(today).getUTCDay() + 6) % 7))

  test('starts on this week; calendars hide their events; an event opens its details', async ({ page }) => {
    const card = demo(page, 'calendar-app')
    await expect(card.getByRole('button', { name: 'Week', exact: true })).toHaveAttribute('aria-pressed', 'true')
    const mondayColumn = card.getByRole('list', { name: longDate(monday), exact: true })
    await expect(mondayColumn.getByRole('button', { name: 'Stand-up, 9:30 AM to 9:45 AM' })).toBeVisible()

    const dentist = card.getByRole('button', { name: /^Dentist/ })
    await expect(dentist).toBeVisible()
    await card.getByRole('checkbox', { name: 'Personal' }).uncheck()
    await expect(dentist).toHaveCount(0)
    await card.getByRole('checkbox', { name: 'Personal' }).check()
    await expect(dentist).toBeVisible()

    const review = mondayColumn.getByRole('button', { name: /^Design review/ })
    await review.click()
    const details = page.getByRole('dialog', { name: 'Design review' })
    await expect(details).toHaveAccessibleDescription(`${longDate(monday)}, 11:00 AM to 12:00 PM`)
    await expect(details.getByText('Room 3')).toBeVisible()
    await details.getByRole('button', { name: 'Edit' }).click()
    await expect(details).toBeHidden()
    await expect(readout(page, 'calendar-app')).toHaveText('edit c2')
    await expect(review).toBeFocused()

    await card.getByRole('button', { name: 'New event' }).click()
    await expect(readout(page, 'calendar-app')).toHaveText(`new event on ${today}`)
  })

  test('the small month jumps the week, and a day pressed in the month view opens its week', async ({ page }) => {
    const card = demo(page, 'calendar-app')
    const side = card.getByRole('complementary', { name: 'Calendars and dates' })
    const later = addDays(monday, 7)
    const title = card.locator('.er-event-calendar-title')
    const before = await title.textContent()
    // The day may sit in the next month; move the small month along if so.
    if (later.slice(0, 7) !== today.slice(0, 7)) await side.getByRole('button', { name: /Next month/ }).click()
    await side.getByRole('button', { name: longDate(later), exact: true }).click()
    await expect(title).not.toHaveText(before!)
    await expect(card.getByRole('list', { name: longDate(later), exact: true })).toBeVisible()

    await card.getByRole('button', { name: 'Month', exact: true }).click()
    await card.getByRole('table').getByRole('button', { name: longDate(monday), exact: true }).click()
    await expect(card.getByRole('button', { name: 'Week', exact: true })).toHaveAttribute('aria-pressed', 'true')
    await expect(card.getByRole('list', { name: longDate(monday), exact: true })).toBeVisible()
  })
})

test.describe('status page block', () => {
  test('the banner follows the worst service, and each service sums up its ninety days', async ({ page }) => {
    const card = demo(page, 'status-page')
    await expect(card.locator('.er-status-page-banner')).toHaveText('Some systems are running slowly')
    const services = card.getByRole('list').first()
    const api = services.getByRole('listitem').filter({ hasText: 'API' }).first()
    await expect(api.getByRole('img')).toHaveAccessibleName('Last 90 days: 99.95% uptime, 2 days with issues')
    await expect(api.locator('.er-status-page-bar')).toHaveCount(90)
    await api.getByText('2 days with issues').click()
    await expect(api.getByText('Nov 2, 2026: Degraded performance, 38 min')).toBeVisible()
    await expect(card.getByRole('img', { name: /^Last 90 days: 100\.00% uptime, no days/ })).toBeVisible()
    await expect(services.getByRole('listitem').filter({ hasText: 'Builds' }).first()).toContainText('Degraded performance')
  })

  test('incidents list their updates newest first, with times', async ({ page }) => {
    const card = demo(page, 'status-page')
    const incident = card.getByRole('article', { name: 'Builds are slow to start' })
    await expect(incident).toContainText('Affected: Builds')
    await expect(incident.getByRole('listitem').first()).toContainText('Monitoring')
    await expect(incident.getByRole('listitem').first().locator('time')).toHaveText(/^Nov 14, 2026(,| at) 3:40\sPM UTC$/)
    await card.getByRole('button', { name: 'Get updates' }).click()
    await expect(readout(page, 'status-page')).toHaveText('subscribe')
  })
})

test.describe('marketing sections', () => {
  test('the logo cloud lists its logos under its line, linked where given', async ({ page }) => {
    const card = demo(page, 'logo-cloud')
    const list = card.getByRole('list', { name: 'Trusted by teams at' })
    await expect(list.getByRole('listitem')).toHaveCount(6)
    await expect(list.getByRole('link', { name: 'Contoso' })).toHaveAttribute('href', '#')
  })

  test('the stats band pairs each number with what it counts, and shows the final number with reduced motion', async ({ page }) => {
    const card = demo(page, 'stats-band')
    await expect(card.getByRole('heading', { name: 'Built to keep up', level: 3 })).toBeVisible()
    const uptime = card.locator('.er-stats-band-item').first()
    await expect(uptime.locator('dt')).toHaveText('Uptime over the last year')
    await expect(uptime.locator('dd')).toContainText('99.99%')
    await expect(card.locator('.er-stats-band-item').nth(1).locator('dd')).toContainText('42M')
  })

  test('the call to action names its band by its heading, and leaves out a button set to null', async ({ page }) => {
    const card = demo(page, 'call-to-action')
    const bands = card.getByRole('region')
    await expect(bands).toHaveCount(2)
    const first = card.getByRole('region', { name: 'Ship your next release with confidence' })
    await expect(first.getByRole('link')).toHaveText(['Start free', 'Talk to sales'])
    await expect(card.getByRole('region', { name: 'Questions before you start?' }).getByRole('link')).toHaveText(['Book a call'])
  })

  test('the team grid gives each person a heading below the title, with initials and links', async ({ page }) => {
    const card = demo(page, 'team-grid')
    await expect(card.getByRole('heading', { level: 4 })).toHaveCount(4)
    await expect(card.getByRole('heading', { name: 'Cyrus Adeyemi', level: 4 })).toBeVisible()
    await expect(card.getByText('Co-founder, CTO')).toBeVisible()
    await expect(card.getByRole('link', { name: 'Cyrus Adeyemi: GitHub' })).toBeVisible()
  })
})

test.describe('maintenance block', () => {
  test('says when it should be over, counts down, and offers a retry and the status page', async ({ page }) => {
    const card = demo(page, 'maintenance')
    await expect(card.getByRole('heading', { name: 'Down for planned maintenance', level: 3 })).toBeVisible()
    await expect(card.getByText(/^Expected back by \w{3},? \d{1,2}:\d{2}\s[AP]M UTC$/)).toBeVisible()
    await expect(card.getByRole('timer', { name: /^Time until we are back/ })).toBeVisible()
    await expect(card.getByRole('link', { name: 'Follow progress on the status page' })).toHaveAttribute('href', '#status-page')
    await card.getByRole('button', { name: 'Check again' }).click()
    await expect(readout(page, 'maintenance')).toHaveText('retry')
  })

  test('once the expected end passes, it says so and asks to retry', async ({ page }) => {
    await page.clock.install()
    await page.reload()
    const card = demo(page, 'maintenance')
    await expect(card.getByRole('timer')).toBeVisible()
    // Jumps past the end; the countdown's next tick finds the time is up.
    await page.clock.fastForward(2 * 3_600_000 + 6 * 60_000)
    await expect(card.getByText('This is taking longer than planned. Thanks for bearing with us.')).toHaveRole('status')
    await expect(readout(page, 'maintenance')).toHaveText('retry')
  })
})

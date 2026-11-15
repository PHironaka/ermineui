import { demo, expect, readout, test } from './helpers'

test.describe('product detail block', () => {
  test('starts on the first choices that can be bought, and hands over what was chosen', async ({ page }) => {
    const card = demo(page, 'product-detail')
    await expect(card.getByRole('heading', { name: 'Stoneware mug', level: 3 })).toBeVisible()
    await expect(card.locator('.er-product-detail-price')).toContainText('Now $24.00')
    await expect(card.locator('.er-product-detail-price')).toContainText('Only 4 left')
    await expect(card.getByRole('radiogroup', { name: 'Colour' }).getByRole('radio', { name: 'Sand' })).toBeChecked()

    await card.getByRole('radiogroup', { name: 'Colour' }).getByRole('radio', { name: 'Ink' }).check()
    await expect(card.locator('.er-product-detail-label').first()).toHaveText('Colour: Ink')
    await card.getByRole('radiogroup', { name: 'Size' }).getByRole('radio', { name: '350 ml' }).check()
    const quantity = card.getByRole('group', { name: 'Quantity of Stoneware mug' })
    await quantity.getByRole('button', { name: 'Increase quantity' }).click()
    await card.getByRole('button', { name: 'Add to cart' }).click()
    await expect(readout(page, 'product-detail')).toContainText('added 2 × mug (ink, 350)')

    // No more can be asked for than are left.
    await quantity.getByRole('button', { name: 'Increase quantity' }).click()
    await quantity.getByRole('button', { name: 'Increase quantity' }).click()
    await expect(quantity.getByRole('button', { name: 'Increase quantity' })).toBeDisabled()

    await card.getByRole('button', { name: 'Save Stoneware mug for later' }).click()
    await expect(readout(page, 'product-detail')).toContainText('saved: true')
  })

  test('the rating summary filters the reviews, and the review count links to them', async ({ page }) => {
    const card = demo(page, 'product-detail')
    const reviews = card.getByRole('region', { name: 'Reviews', exact: true })
    await expect(reviews.locator('.er-review')).toHaveCount(3)
    await reviews.getByRole('button', { name: /4 stars/ }).click()
    await expect(reviews.locator('.er-review')).toHaveCount(1)
    await expect(reviews.locator('.er-review')).toContainText('Lovely, a little small')
    await reviews.getByRole('button', { name: /2 stars/ }).click()
    await expect(reviews).toContainText('No written reviews with 2 stars yet.')

    await expect(card.getByRole('link', { name: /128 reviews/ })).toHaveAttribute('href', `#${await reviews.getAttribute('id')}`)
    await expect(card.locator('.er-description-list')).toContainText('Portugal')
  })
})

test.describe('product listing block', () => {
  test('filters, sorts and pages through the products', async ({ page }) => {
    const card = demo(page, 'product-listing')
    const names = card.locator('.er-product-card-title')
    await expect(card.getByRole('status').filter({ hasText: 'products' })).toHaveText('10 products')
    await expect(names).toHaveCount(6)

    await card.getByRole('navigation', { name: 'Pagination' }).getByRole('button', { name: /2/ }).first().click()
    await expect(names).toHaveCount(4)
    await expect(card.getByRole('heading', { name: 'All products' })).toBeFocused()

    await card.getByRole('button', { name: /Brand/ }).click()
    await page.getByRole('menuitemcheckbox', { name: /Lumen Works/ }).click()
    await page.keyboard.press('Escape')
    await expect(card.getByRole('status').filter({ hasText: 'product' })).toHaveText('3 products')
    // A new set of products starts from its first page, which is now the only one.
    await expect(names).toHaveText(['Desk lamp', 'Pendant light', 'Beeswax candles'])
    await expect(card.getByRole('navigation', { name: 'Pagination' })).toHaveCount(0)

    await card.getByRole('combobox', { name: 'Sort by' }).click()
    await page.getByRole('option', { name: 'Price: low to high' }).click()
    await expect(names).toHaveText(['Beeswax candles', 'Desk lamp', 'Pendant light'])
  })

  test('filters that match nothing can be cleared, and products can be saved and added', async ({ page }) => {
    const card = demo(page, 'product-listing')
    await card.getByRole('button', { name: /Brand/ }).click()
    await page.getByRole('menuitemcheckbox', { name: /Lumen Works/ }).click()
    await page.keyboard.press('Escape')
    await card.getByRole('button', { name: /Category/ }).click()
    await page.getByRole('menuitemcheckbox', { name: /Kitchen/ }).click()
    await page.keyboard.press('Escape')
    await expect(card).toContainText('Nothing matches those filters')
    await card.getByRole('button', { name: 'Clear filters' }).click()
    await expect(card.locator('.er-product-card-title')).toHaveCount(6)

    await card.getByRole('button', { name: 'Save Wool throw for later' }).click()
    await card.getByRole('button', { name: 'Add Wool throw to cart' }).click()
    await expect(readout(page, 'product-listing')).toHaveText('added Wool throw · saved: 1')
  })
})

test.describe('order confirmation block', () => {
  test('gives the order number, where it is going and what it came to', async ({ page }) => {
    const card = demo(page, 'order-confirmation')
    await expect(card.getByRole('heading', { name: 'Thank you for your order' })).toBeVisible()
    await expect(card.locator('.er-order-confirmation-lead')).toHaveText('Order ER-10482 is confirmed. A receipt is on its way to maya@example.com.')
    await expect(card.getByRole('link', { name: 'Track your order' })).toHaveAttribute('href', '#order-history')
    await expect(card.getByRole('list', { name: 'Order progress' }).getByRole('listitem').first()).toHaveAttribute('aria-current', 'step')
    await expect(card.locator('.er-order-confirmation-address')).toContainText('18 Alder Row')
    // 48 + 96 − 14.40 + 10.37, with free shipping.
    await expect(card.locator('.er-order-summary-total')).toContainText('$139.97')
    await expect(card.locator('.er-cart-line-item')).toHaveCount(2)
    await expect(card.locator('.er-cart-line-item').first().getByRole('spinbutton')).toHaveCount(0)
  })
})

test.describe('order history block', () => {
  test('lists orders with their status, and filters by whether they are finished', async ({ page }) => {
    const card = demo(page, 'order-history')
    const orders = card.locator('.er-order-history-order')
    await expect(orders).toHaveCount(4)
    await expect(orders.first()).toContainText('Oct 12, 2026 · 3 items · $139.97')
    await expect(orders.first().locator('.er-status')).toHaveText('Processing')
    await expect(orders.first().getByRole('list', { name: 'Progress of order ER-10482' })).toBeVisible()

    await card.getByRole('radiogroup', { name: 'Show orders' }).getByRole('radio', { name: 'On the way' }).check()
    await expect(orders).toHaveCount(2)
    await expect(orders.nth(1).getByRole('link', { name: 'Track order ER-10317' })).toHaveAttribute('href', '#track-ER-10317')

    await card.getByRole('radiogroup', { name: 'Show orders' }).getByRole('radio', { name: 'Finished' }).check()
    await expect(orders).toHaveCount(2)
    await expect(orders.first().getByRole('list')).toHaveCount(1)
    await orders.first().getByRole('button', { name: 'Buy order ER-09951 again' }).click()
    await expect(readout(page, 'order-history')).toHaveText('buy again ER-09951')
    await orders.last().getByRole('button', { name: 'View order ER-09604' }).click()
    await expect(readout(page, 'order-history')).toHaveText('view ER-09604')
  })
})

test.describe('sign up block', () => {
  test('checks every field, including the terms, before it sends anything', async ({ page }) => {
    const card = demo(page, 'sign-up')
    await card.getByRole('button', { name: 'Create account' }).click()
    await expect(card.getByRole('alert').filter({ hasText: /./ })).toHaveText(['Enter your name.', 'Enter your email address.', 'Choose a password.', 'Tick the box to agree before continuing.'])
    await expect(readout(page, 'sign-up')).toHaveText('not sent')

    await card.getByLabel('Name').fill('Maya Robinson')
    await card.getByLabel('Email').fill('maya@example.com')
    await card.locator('input[name="password"]').fill('short')
    await card.getByRole('button', { name: 'Create account' }).click()
    await expect(card.getByRole('alert').filter({ hasText: /./ })).toHaveText(['Use at least 8 characters.', 'Tick the box to agree before continuing.'])

    await card.locator('input[name="password"]').fill('xK9#mQ2$vL')
    await expect(card.locator('.er-password-strength').getByRole('status')).toContainText('Strong')
    await card.getByRole('checkbox', { name: /I agree/ }).check()
    await card.getByRole('button', { name: 'Create account' }).click()
    await expect(readout(page, 'sign-up')).toHaveText('account made for Maya Robinson')
  })

  test('shows what the server said', async ({ page }) => {
    const card = demo(page, 'sign-up')
    await card.getByLabel('Name').fill('Maya')
    await card.getByLabel('Email').fill('maya@taken.example')
    await card.locator('input[name="password"]').fill('xK9#mQ2$vL')
    await card.getByRole('checkbox', { name: /I agree/ }).check()
    await card.getByRole('button', { name: 'Create account' }).click()
    await expect(card.locator('.er-alert')).toHaveText('There is already an account with that email.')
  })
})

test.describe('forgot password block', () => {
  test('checks the address, confirms without saying whether it has an account, and lets you try another', async ({ page }) => {
    const card = demo(page, 'forgot-password')
    await card.getByRole('button', { name: 'Send reset link' }).click()
    await expect(card.getByRole('alert').filter({ hasText: /./ })).toHaveText('Enter your email address.')
    await card.getByLabel('Email').fill('maya@example.com')
    await card.getByRole('button', { name: 'Send reset link' }).click()

    await expect(card.locator('.er-card-title')).toHaveText('Check your inbox')
    await expect(card.getByRole('status')).toContainText('If there is an account for maya@example.com')
    await expect(card.getByRole('textbox')).toHaveCount(0)

    await card.getByRole('button', { name: 'Use a different email' }).click()
    await expect(card.getByLabel('Email')).toBeFocused()
    await expect(card.getByLabel('Email')).toHaveValue('maya@example.com')
    await expect(card.getByRole('link', { name: 'Back to sign in' })).toHaveAttribute('href', '#sign-in')
  })
})

test.describe('not found block', () => {
  test('says what happened, offers a search and the way home', async ({ page }) => {
    const card = demo(page, 'not-found')
    await expect(card.getByRole('heading', { name: 'Page not found' })).toBeVisible()
    await expect(card.locator('.er-not-found-code')).toHaveAttribute('aria-hidden', 'true')
    await expect(card.getByRole('link', { name: 'Back to home' })).toHaveAttribute('href', '#button')
    const search = card.getByRole('search')
    await search.getByRole('button', { name: 'Search' }).click()
    await expect(readout(page, 'not-found')).toHaveText('nothing searched')
    await search.getByRole('searchbox', { name: 'Search the site' }).fill('mugs')
    await page.keyboard.press('Enter')
    await expect(readout(page, 'not-found')).toHaveText('searched for mugs')
  })
})

test.describe('media and text block', () => {
  test('each layout has its heading, picture and actions', async ({ page }) => {
    const card = demo(page, 'media-text')
    const split = card.getByRole('region', { name: 'Fired twice, built for every day' })
    await expect(split.getByRole('img', { name: 'Hills under a low sun' })).toBeVisible()
    await expect(split.getByRole('link', { name: 'Shop the collection' })).toHaveAttribute('href', '#product-listing')
    await expect(split.getByText('Free delivery on orders over $50.')).toBeVisible()

    // Slot copy replaces the body, and an empty note or a null action is left out.
    const studio = card.getByRole('region', { name: 'Small batches, one kiln' })
    await expect(studio.locator('.er-media-text-body p')).toHaveCount(2)
    await expect(studio.locator('.er-media-text-note')).toHaveCount(0)
    await expect(studio.getByRole('link')).toHaveCount(1)

    await expect(card.getByRole('region', { name: 'The autumn glazes are here' })).toHaveAttribute('data-layout', 'stacked')
    const columns = card.getByRole('region', { name: 'Not sure what they would pick?' })
    await expect(columns).toHaveAttribute('data-layout', 'columns')
    await expect(columns.getByRole('link', { name: 'Check a balance' })).toBeVisible()
  })
})

test.describe('hero block', () => {
  test('each layout keeps its heading and actions, links on the rule and buttons elsewhere', async ({ page }) => {
    const card = demo(page, 'hero')
    const hero = card.getByRole('region', { name: 'Field Studio' })
    await expect(hero).toHaveAttribute('data-layout', 'rule')
    await expect(hero.getByRole('heading', { name: 'Field Studio', level: 3 })).toBeVisible()
    await expect(hero.getByRole('link', { name: 'Schedule a conversation' })).toHaveClass(/er-hero-link/)
    await expect(hero.getByRole('navigation', { name: 'Field Studio' }).getByRole('link')).toHaveCount(4)

    await card.getByRole('radio', { name: 'Centre' }).check()
    const centred = card.getByRole('region', { name: 'Rooms that hold the light' })
    await expect(centred).toHaveAttribute('data-layout', 'center')
    await expect(centred.getByRole('link', { name: 'Schedule a conversation' })).toHaveClass(/er-button/)
    await expect(centred.getByRole('link', { name: 'See the work' })).toHaveAttribute('href', '#product-listing')
  })

  test('a background video waits for the button when motion is reduced, and the button pauses it again', async ({ page }) => {
    const card = demo(page, 'hero')
    await expect(card.locator('video')).toHaveCount(0)
    await card.getByRole('radio', { name: 'Video' }).check()
    const video = card.locator('video')
    await expect(video).toHaveAttribute('aria-hidden', 'true')
    // Firefox has no playsInline property, so the attribute is what is checked.
    await expect(video).toHaveAttribute('playsinline', '')
    expect(await video.evaluate((v: HTMLVideoElement) => v.muted && v.loop && v.paused)).toBe(true)

    // The tests run with reduced motion, so the video is still until asked.
    await card.getByRole('button', { name: 'Play background video' }).click()
    const pause = card.getByRole('button', { name: 'Pause background video' })
    await expect(pause).toBeVisible()
    await pause.click()
    await expect(card.getByRole('button', { name: 'Play background video' })).toBeVisible()
  })
})

test.describe('site header block', () => {
  test('on a wide screen the links sit in the bar, with panels of further links and the current page marked', async ({ page }) => {
    const card = demo(page, 'site-header')
    const nav = card.getByRole('navigation', { name: 'Northwind', exact: true })
    await expect(nav.getByRole('link', { name: 'Pricing' })).toHaveAttribute('aria-current', 'page')
    await expect(nav.getByRole('link', { name: 'Customers' })).not.toHaveAttribute('aria-current', 'page')

    const product = nav.getByRole('button', { name: 'Product' })
    await expect(product).toHaveAttribute('aria-expanded', 'false')
    await product.click()
    await expect(product).toHaveAttribute('aria-expanded', 'true')
    await expect(nav.getByRole('link', { name: /Analytics/ })).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(product).toHaveAttribute('aria-expanded', 'false')

    // Hidden elements drop out of role queries, so the menu button is looked for in the wide header's frame.
    const wide = card.locator('.site-header-frame').first()
    await expect(wide.getByRole('link', { name: 'Start free' })).toBeVisible()
    await expect(wide.locator('.er-site-header-burger')).toBeHidden()
  })

  test('when narrow, a menu button opens every link in a panel, which closes when one is chosen', async ({ page }) => {
    const card = demo(page, 'site-header')
    await expect(card.getByRole('navigation', { name: 'Northwind, narrow' })).toBeHidden()
    const menu = card.getByRole('button', { name: 'Menu' })
    await expect(menu).toHaveAttribute('aria-expanded', 'false')
    await menu.click()

    const sheet = page.getByRole('dialog', { name: 'Northwind' })
    await expect(sheet).toBeVisible()
    const links = sheet.getByRole('navigation', { name: 'Northwind, narrow' }).getByRole('link')
    await expect(links).toHaveText(['Deployments', 'Analytics', 'Edge storage', 'Documentation', 'Changelog', 'Pricing', 'Customers'])
    await expect(sheet.getByRole('link', { name: 'Sign in' })).toBeVisible()

    await sheet.getByRole('link', { name: 'Changelog' }).click()
    await expect(sheet).toBeHidden()
    await expect(page).toHaveURL(/#changelog$/)
  })
})

test.describe('site footer block', () => {
  test('groups links in columns under headings, with the copyright and legal links below', async ({ page }) => {
    const card = demo(page, 'site-footer')
    const nav = card.getByRole('navigation', { name: 'Footer' })
    await expect(nav.getByRole('heading', { level: 3 })).toHaveText(['Product', 'Resources', 'Company'])
    await expect(nav.getByRole('list', { name: 'Resources' }).getByRole('link')).toHaveText(['Documentation', 'Changelog', 'Status'])
    await expect(nav.getByRole('link', { name: 'Pricing' })).toHaveAttribute('href', '#pricing')

    await expect(card.getByText('© 2026 Northwind')).toBeVisible()
    await expect(card.getByRole('list', { name: 'Legal' }).getByRole('link')).toHaveText(['Privacy', 'Terms'])
    await expect(card.getByRole('list', { name: 'Elsewhere' }).getByRole('link')).toHaveText(['GitHub', 'Mastodon', 'RSS'])
  })
})

test.describe('feature grid block', () => {
  test('lists each feature under the section heading, with links where given', async ({ page }) => {
    const card = demo(page, 'feature-grid')
    const main = card.getByRole('region', { name: 'Everything a small team needs to ship' })
    await expect(main.getByRole('heading', { level: 4 })).toHaveCount(6)
    await expect(main.getByRole('listitem').first()).toContainText('Push to deploy')
    await expect(main.getByRole('link', { name: 'See pricing' })).toBeVisible()

    const two = card.getByRole('region', { name: 'Two ways to start' })
    await expect(two.getByRole('heading', { level: 4 }).getByRole('link')).toHaveText(['Import a repository', 'Start from a template'])
  })
})

test.describe('testimonials block', () => {
  test('shows each quote with who said it, and features the first on request', async ({ page }) => {
    const card = demo(page, 'testimonials')
    const section = card.getByRole('region', { name: 'Teams that stopped worrying about servers' })
    await expect(section.getByRole('listitem')).toHaveCount(4)
    await expect(section.getByRole('figure').first()).toContainText('Imani Okafor')
    await expect(section.getByRole('figure').first()).toContainText('Lead developer, Ferngrove Studio')

    await card.getByRole('radio', { name: 'Featured' }).check()
    await expect(section).toHaveAttribute('data-layout', 'featured')
    await expect(section.getByRole('listitem')).toHaveCount(3)
    await expect(section.getByRole('figure')).toHaveCount(4)
  })
})

test.describe('faq block', () => {
  test('opens one answer at a time, under question headings', async ({ page }) => {
    const card = demo(page, 'faq')
    const section = card.getByRole('region', { name: 'Questions, answered' })
    await expect(section.getByRole('heading', { level: 4 })).toHaveCount(5)
    const free = section.getByRole('button', { name: 'Is there a free plan?' })
    const cancel = section.getByRole('button', { name: 'Can I cancel at any time?' })
    await expect(free).toHaveAttribute('aria-expanded', 'false')

    await free.click()
    await expect(free).toHaveAttribute('aria-expanded', 'true')
    await expect(section.getByText(/No card is needed to start/)).toBeVisible()
    await cancel.click()
    await expect(free).toHaveAttribute('aria-expanded', 'false')
    await expect(cancel).toHaveAttribute('aria-expanded', 'true')
    await expect(section.getByRole('link', { name: 'Write to us' })).toHaveAttribute('href', '#contact')
  })
})

test.describe('pricing page block', () => {
  test('the billing switch changes the plans and the comparison together, and a plan can be chosen', async ({ page }) => {
    const card = demo(page, 'pricing-page')
    await expect(card.getByRole('heading', { name: 'Pay for what the team uses', level: 3 })).toBeVisible()
    const table = card.getByRole('table', { name: 'Plans compared' })
    await expect(table.getByRole('columnheader', { name: 'Team $24 / month' })).toBeVisible()

    await card.getByRole('radio', { name: /Yearly/ }).check()
    await expect(table.getByRole('columnheader', { name: 'Team $20 / month' })).toBeVisible()
    await expect(table.getByRole('rowheader', { name: /Single sign-on/ })).toBeVisible()

    await card.getByRole('button', { name: 'Try Team free for 14 days' }).click()
    await expect(readout(page, 'pricing-page')).toHaveText('chose Team, yearly')

    const question = card.getByRole('button', { name: 'What counts as a member?' })
    await question.click()
    await expect(card.getByText(/People who only open preview links/)).toBeVisible()
  })
})

test.describe('newsletter block', () => {
  test('checks the address, shows the server error, then confirms in place', async ({ page }) => {
    const card = demo(page, 'newsletter')
    const band = card.getByRole('region', { name: 'Get the monthly letter' })
    const field = band.getByRole('textbox', { name: 'Email' })

    await band.getByRole('button', { name: 'Subscribe' }).click()
    await expect(field).toHaveAccessibleDescription(/Enter your email address/)

    await field.fill('taken@example.com')
    await band.getByRole('button', { name: 'Subscribe' }).click()
    await expect(field).toHaveAccessibleDescription(/already on the list/)

    await field.fill('ada@example.com')
    await band.getByRole('button', { name: 'Subscribe' }).click()
    const done = card.getByRole('region', { name: 'Nearly there' })
    await expect(done.getByRole('status')).toContainText('sent a link to confirm')
    await done.getByRole('button', { name: 'Use a different address' }).click()
    await expect(band.getByRole('textbox', { name: 'Email' })).toBeFocused()
  })
})

test.describe('contact form block', () => {
  test('checks every field, sends, and thanks the reader in place', async ({ page }) => {
    const card = demo(page, 'contact-form')
    const section = card.getByRole('region', { name: 'Get in touch' })
    await expect(section.getByRole('link', { name: 'hello@northwind.example' })).toHaveAttribute('href', 'mailto:hello@northwind.example')

    await section.getByRole('button', { name: 'Send message' }).click()
    await expect(section.getByRole('textbox', { name: 'Name' })).toHaveAccessibleDescription('Enter your name.')
    await expect(section.getByRole('combobox', { name: 'Topic' })).toHaveAccessibleDescription('Choose what this is about.')

    await section.getByRole('textbox', { name: 'Name' }).fill('Ada Lovelace')
    await section.getByRole('textbox', { name: 'Email' }).fill('ada@example.com')
    await section.getByRole('combobox', { name: 'Topic' }).click()
    await page.getByRole('option', { name: 'Billing' }).click()
    await section.getByRole('textbox', { name: 'Message' }).fill('Short')
    await section.getByRole('button', { name: 'Send message' }).click()
    await expect(section.getByRole('textbox', { name: 'Message' })).toHaveAccessibleDescription('Write at least 10 characters.')

    await section.getByRole('textbox', { name: 'Message' }).fill('Can I pay by invoice each quarter?')
    await section.getByRole('button', { name: 'Send message' }).click()
    await expect(section.getByRole('status')).toContainText('Your message is with us')
    await expect(readout(page, 'contact-form')).toHaveText('sent: Billing from Ada Lovelace')
    await section.getByRole('button', { name: 'Send another message' }).click()
    await expect(section.getByRole('textbox', { name: 'Message' })).toBeFocused()
    await expect(section.getByRole('textbox', { name: 'Name' })).toHaveValue('Ada Lovelace')
  })
})

test.describe('inbox block', () => {
  test('opens a message beside the list, marks it read, searches, and archives to the next one', async ({ page }) => {
    const card = demo(page, 'inbox')
    const inbox = card.getByRole('region', { name: 'Inbox', exact: true })
    await expect(inbox.getByText('2 unread')).toBeVisible()
    await expect(inbox.getByText('No message open')).toBeVisible()

    await inbox.getByRole('button', { name: /^Unread, Imani Okafor/ }).click()
    await expect(inbox.getByRole('button', { name: /^Imani Okafor/ })).toHaveAttribute('aria-current', 'true')
    await expect(inbox.getByRole('article', { name: 'Preview for the spring launch' })).toContainText('leave a comment on the preview')
    await expect(inbox.getByText('1 unread')).toBeVisible()
    await expect(inbox.getByRole('button', { name: /^Imani Okafor/ })).toBeVisible()
    await expect(readout(page, 'inbox')).toHaveText('opened Preview for the spring launch')

    await inbox.getByRole('button', { name: 'Archive' }).click()
    await expect(readout(page, 'inbox')).toHaveText('archived Preview for the spring launch')
    await expect(inbox.getByRole('status')).toHaveText('Archived “Preview for the spring launch”.')
    const next = inbox.getByRole('article', { name: 'Your receipt for November' })
    await expect(next).toBeVisible()
    await expect(next.getByRole('heading')).toBeFocused()

    await inbox.getByRole('searchbox', { name: 'Search mail' }).fill('rollback')
    await expect(inbox.getByRole('list').first().getByRole('button')).toHaveText([/Hana Sato/])
    await inbox.getByRole('searchbox', { name: 'Search mail' }).fill('zzz')
    await expect(inbox.getByText('No messages match.')).toBeVisible()
  })

  test('when narrow, the list and the message take turns, and focus follows', async ({ page }) => {
    const card = demo(page, 'inbox')
    const inbox = card.getByRole('region', { name: 'Inbox, narrow' })
    await expect(inbox.getByRole('separator')).toHaveCount(0)
    await inbox.getByRole('button', { name: /Tomás Reyes/ }).click()
    const message = inbox.getByRole('article', { name: 'Re: moving the shop over' })
    await expect(message.getByRole('heading')).toBeFocused()
    await expect(inbox.getByRole('button', { name: /Tomás Reyes/ })).toHaveCount(0)

    await message.getByRole('button', { name: 'Inbox' }).click()
    await expect(inbox.getByRole('button', { name: /Tomás Reyes/ })).toBeFocused()
  })
})

test.describe('chat app block', () => {
  test('opens a conversation, clears its unread count, and sends a message that is then delivered', async ({ page }) => {
    const card = demo(page, 'chat-app')
    const imani = card.getByRole('button', { name: /Imani Okafor.*2 unread/ })
    await imani.click()
    await expect(card.getByRole('button', { name: /Imani Okafor/ })).not.toContainText('unread')
    await expect(card.getByRole('heading', { name: 'Imani Okafor', level: 4 })).toBeVisible()

    const thread = card.getByRole('log', { name: 'Conversation with Imani Okafor' })
    await expect(thread.getByRole('listitem')).toHaveCount(4)
    const box = card.getByRole('textbox', { name: 'Message to Imani Okafor' })
    await expect(box).toBeFocused()
    await box.fill('Looks fixed, thank you!')
    await page.keyboard.press('Enter')
    await expect(thread.getByRole('listitem')).toHaveCount(5)
    await expect(thread.getByRole('listitem').last()).toContainText('Looks fixed, thank you!')
    await expect(thread.getByRole('listitem').last()).toContainText('Sent')
    await expect(card.getByRole('button', { name: /Imani Okafor/ })).toContainText('You: Looks fixed')

    await card.getByRole('button', { name: /Launch team/ }).click()
    await expect(card.getByRole('log', { name: 'Conversation with Launch team' })).toContainText('Hana Sato')
  })
})

test.describe('onboarding block', () => {
  test('checks each step before moving on, moves focus to each step, and sums up at the end', async ({ page }) => {
    const card = demo(page, 'onboarding')
    const steps = card.getByRole('list', { name: 'Setup progress' })
    await expect(steps.getByRole('listitem').nth(0)).toHaveAttribute('aria-current', 'step')

    await card.getByRole('button', { name: 'Continue' }).click()
    const name = card.getByRole('textbox', { name: 'Your name' })
    await expect(name).toHaveAccessibleDescription('Enter your name.')
    await expect(name).toBeFocused()
    await name.fill('Ada Lovelace')
    await card.getByRole('combobox', { name: 'What do you do?' }).click()
    await page.getByRole('option', { name: 'Founder' }).click()
    await card.getByRole('button', { name: 'Continue' }).click()

    await expect(card.getByRole('heading', { name: 'Tell us about your team', level: 3 })).toBeFocused()
    await card.getByRole('textbox', { name: 'Team name' }).fill('Analytical Engines')
    await card.getByRole('button', { name: 'Continue' }).click()
    await expect(card.getByRole('radiogroup', { name: /How many people/ })).toHaveAccessibleDescription('Choose how many people will use it.')
    await card.getByRole('radio', { name: '2 to 10 people' }).check()
    await card.getByRole('button', { name: 'Continue' }).click()

    await expect(card.getByRole('heading', { name: 'What would you like to do first?' })).toBeFocused()
    await card.getByRole('button', { name: 'Continue' }).click()
    await expect(card.getByText('Choose at least one, so we know where to start you.')).toBeVisible()
    await card.getByRole('checkbox', { name: /See who visits/ }).check()
    await card.getByRole('checkbox', { name: /Store files/ }).check()
    await card.getByRole('button', { name: 'Continue' }).click()

    await expect(card.getByRole('heading', { name: 'You are all set' })).toBeFocused()
    await expect(card.getByRole('definition')).toHaveText(['Ada Lovelace', 'Founder', 'Analytical Engines, 2 to 10 people', 'See who visits, Store files', 'Yes'])

    // A finished step can be pressed to go back to it, with its answers kept.
    await steps.getByRole('button', { name: /Your team/ }).click()
    await expect(card.getByRole('textbox', { name: 'Team name' })).toHaveValue('Analytical Engines')
    await card.getByRole('button', { name: 'Continue' }).click()
    await card.getByRole('button', { name: 'Continue' }).click()
    await card.getByRole('button', { name: 'Go to Northwind' }).click()
    await expect(readout(page, 'onboarding')).toHaveText('done: Ada Lovelace, 2-10, analytics + storage')
  })
})

test.describe('profile block', () => {
  test('shows who they are, follows with a count that moves, and switches tabs', async ({ page }) => {
    const card = demo(page, 'profile')
    const profile = card.getByRole('article', { name: 'Imani Okafor' })
    await expect(profile.getByRole('heading', { name: 'Imani Okafor', level: 3 })).toBeVisible()
    await expect(profile.getByRole('link', { name: 'ferngrove.example' })).toHaveAttribute('href', 'https://ferngrove.example')
    await expect(profile.getByRole('definition').nth(1)).toHaveText('1.3K')

    const follow = profile.getByRole('button', { name: 'Follow' })
    await expect(follow).toHaveAttribute('aria-pressed', 'false')
    await follow.click()
    await expect(profile.getByRole('button', { name: 'Following' })).toHaveAttribute('aria-pressed', 'true')
    await expect(readout(page, 'profile')).toHaveText('following')

    await expect(profile.getByRole('heading', { name: /contributions in the last year/, level: 4 })).toBeVisible()
    await expect(profile.getByRole('grid', { name: 'Contributions in the last year' })).toBeVisible()
    await expect(profile.getByRole('link', { name: /kiln-shop/ })).toBeVisible()

    await profile.getByRole('tab', { name: 'Projects' }).click()
    await expect(profile.getByRole('heading', { name: 'All projects', level: 4 })).toBeVisible()
    await expect(profile.getByRole('tabpanel').getByRole('link')).toHaveText(['kiln-shop', 'quiet-analytics', 'plan-viewer', 'redirect-check'])
  })
})

test.describe('docs layout block', () => {
  test('marks the page in the side links and breadcrumb, lists its headings, and links the pages either side', async ({ page }) => {
    const card = demo(page, 'docs-layout')
    const nav = card.getByRole('navigation', { name: 'Documentation' })
    await expect(nav.getByRole('link', { name: 'Deploy a site' })).toHaveAttribute('aria-current', 'page')
    await expect(nav.getByRole('list', { name: 'Guides' }).getByRole('link')).toHaveCount(3)
    await expect(card.getByRole('navigation', { name: 'Docs breadcrumb' })).toContainText('Getting started')

    const article = card.getByRole('article', { name: 'Deploy a site' })
    await expect(article.getByRole('heading', { name: 'Deploy a site', level: 3 })).toBeVisible()
    await expect(article.getByRole('heading', { name: 'From your computer', level: 4 })).toBeVisible()
    await expect(article.getByRole('heading', { name: 'Choosing a folder', level: 5 })).toBeVisible()
    const toc = card.getByRole('navigation', { name: 'On this docs page' })
    await expect(toc.getByRole('link')).toHaveText(['From your computer', 'Choosing a folder', 'From a Git repository', 'Build settings', 'Rolling back'])
    await toc.getByRole('link', { name: 'Rolling back' }).click()
    await expect(article.getByRole('heading', { name: 'Rolling back' })).toBeInViewport()
    await expect(toc.getByRole('link', { name: 'Rolling back' })).toHaveAttribute('aria-current', 'location')

    const pager = card.getByRole('navigation', { name: 'Previous and next page' })
    await expect(pager.getByRole('link')).toHaveText([/Previous\s*Install the CLI/, /Next\s*Custom domains/])
  })
})

test.describe('blog post block', () => {
  test('fills the space it is given, up to its reading width', async ({ page }) => {
    const article = demo(page, 'blog-post').locator('.er-blog-post')
    const space = (await article.locator('xpath=..').boundingBox())!.width
    const width = (await article.boundingBox())!.width
    // 46rem at 16px, or all of a narrower space.
    expect(width).toBeGreaterThanOrEqual(Math.min(space, 736) - 1)
  })

  test('shows the byline with the date and reading time, the post, and what to read next', async ({ page }) => {
    await page.clock.setFixedTime(new Date('2026-11-14T12:00:00Z'))
    await page.reload()
    const card = demo(page, 'blog-post')
    const post = card.getByRole('article', { name: 'How we made rollbacks take one second' })
    await expect(post.getByRole('link', { name: 'Engineering' })).toBeVisible()
    await expect(post.locator('.er-blog-post-when')).toHaveText(/November 3, 2026 · 1 min read/)
    await expect(post.getByRole('img', { name: /A line climbing/ })).toBeVisible()
    await expect(post.getByRole('heading', { name: 'Moving a pointer', level: 4 })).toBeVisible()
    await expect(post.getByRole('list', { name: 'Tags' }).getByRole('link')).toHaveText(['Deploys', 'Infrastructure'])
    await expect(post.getByRole('button', { name: 'Share this post' })).toBeVisible()
    await expect(post.getByRole('heading', { name: 'Hana Sato', level: 4 })).toBeVisible()
    await expect(post.getByRole('region', { name: 'Read next' }).getByRole('link')).toHaveCount(2)
  })
})

test.describe('changelog block', () => {
  test('lists releases newest first with each change marked, and filters by kind', async ({ page }) => {
    const card = demo(page, 'changelog')
    const log = card.getByRole('region', { name: 'Changelog' })
    await expect(log.getByRole('heading', { level: 4 })).toHaveText(['4.2.0', '4.1.3', '4.1.0'])
    await expect(log.locator('#v4-2-0')).toContainText('3 November 2026')
    await expect(log.locator('#v4-2-0').getByRole('listitem').first()).toHaveText(/^New:\s*Roll back to any earlier deploy/)

    await card.getByRole('radio', { name: 'Fixed' }).check()
    await expect(log.getByRole('heading', { level: 4 })).toHaveText(['4.2.0', '4.1.3'])
    await expect(log.locator('[data-kind]')).toHaveCount(3)
    await card.getByRole('radio', { name: 'Improved' }).check()
    await expect(log.getByRole('heading', { level: 4 })).toHaveText(['4.2.0', '4.1.0'])
  })
})

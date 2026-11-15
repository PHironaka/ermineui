import { demo, expect, readout, test } from './helpers'

// Components that had no demo of their own until the website began showing one on every page.

test.describe('address form and payment card', () => {
  test('the address form says what is missing, then passes once filled', async ({ page }) => {
    const card = demo(page, 'address-form')
    await card.getByRole('button', { name: 'Save address' }).click()
    await expect(readout(page, 'address-form')).toHaveText('address: something is missing')
    await expect(card.getByText('Enter your town or city.')).toBeVisible()
  })

  test('the card input checks the number', async ({ page }) => {
    const card = demo(page, 'payment-card-input')
    await card.getByRole('button', { name: 'Pay' }).click()
    await expect(readout(page, 'payment-card-input')).toHaveText('card: check the card')
    await expect(card.getByText('Enter the card number.')).toBeVisible()
  })
})

test.describe('promo code', () => {
  test('an unknown code is turned down; a good one shows as applied and can be removed', async ({ page }) => {
    const card = demo(page, 'promo-code')
    const field = card.getByRole('textbox', { name: 'Discount code' })
    await field.fill('NOPE')
    await card.getByRole('button', { name: 'Apply' }).click()
    await expect(field).toHaveAccessibleDescription('NOPE is not a code we know, or it has expired.')
    await field.fill('save10')
    await card.getByRole('button', { name: 'Apply' }).click()
    await expect(readout(page, 'promo-code')).toHaveText('applied: SAVE10')
    await card.getByRole('button', { name: 'Remove discount code SAVE10' }).click()
    await expect(readout(page, 'promo-code')).toHaveText('applied: none')
  })
})

test.describe('product extras', () => {
  test('stock says how many are left, and the rating breakdown filters by stars', async ({ page }) => {
    const stock = demo(page, 'stock-indicator')
    await expect(stock.getByText('In stock')).toBeVisible()
    await expect(stock.getByText('Only 3 left')).toBeVisible()
    await expect(stock.getByText('Out of stock')).toBeVisible()

    const ratings = demo(page, 'rating-breakdown')
    await ratings.getByRole('button', { name: /^5 stars/ }).click()
    await expect(readout(page, 'rating-breakdown')).toHaveText('showing: 5 stars')
  })

  test('a review shows its title, author and text', async ({ page }) => {
    const card = demo(page, 'review')
    await expect(card.getByRole('heading', { name: 'Holds heat for ages', level: 3 })).toBeVisible()
    await expect(card).toContainText('Lena S.')
    await expect(card).toContainText('The mug keeps coffee hot')
  })
})

test.describe('banner, bottom nav, countdown, description list, status', () => {
  test('a banner closes, and comes back with the button', async ({ page }) => {
    const card = demo(page, 'banner')
    await expect(card.getByText('Scheduled maintenance on Sunday')).toBeVisible()
    await card.getByRole('button', { name: /Dismiss|Close/ }).click()
    await expect(card.getByText('Scheduled maintenance on Sunday')).toBeHidden()
    await card.getByRole('button', { name: 'Show the banner again' }).click()
    await expect(card.getByText('Scheduled maintenance on Sunday')).toBeVisible()
  })

  test('the bottom nav marks the current tab and counts the cart', async ({ page }) => {
    const nav = demo(page, 'bottom-nav').getByRole('navigation', { name: 'App sections' })
    await expect(nav.getByRole('link', { name: /^Home/ })).toHaveAttribute('aria-current', 'page')
    await nav.getByRole('link', { name: /^Cart/ }).click()
    await expect(nav.getByRole('link', { name: /^Cart/ })).toHaveAttribute('aria-current', 'page')
    await expect(nav.getByRole('link', { name: /^Cart/ })).toContainText('2')
  })

  test('the countdown, description list and status are drawn', async ({ page }) => {
    await expect(demo(page, 'countdown').getByRole('timer', { name: /^Time until the sale starts/ })).toBeVisible()
    const list = demo(page, 'description-list')
    await expect(list.getByRole('term').first()).toHaveText('Project')
    await expect(list.getByRole('definition').first()).toHaveText('northwind-storefront')
    await expect(demo(page, 'status')).toContainText('Building')
  })
})

test.describe('lightbox', () => {
  test('a thumbnail opens its picture; the arrows move on; Escape closes and returns focus', async ({ page }) => {
    const card = demo(page, 'lightbox')
    const thumb = card.getByRole('button', { name: 'Open Sand dunes at sunset' })
    await thumb.click()
    const viewer = page.getByRole('dialog', { name: 'Trip photos' })
    await expect(viewer.getByRole('img', { name: 'Sand dunes at sunset' })).toBeVisible()
    await expect(viewer.getByRole('status')).toContainText('2 of 3')
    await viewer.getByRole('button', { name: 'Next picture' }).click()
    await expect(viewer.getByRole('status')).toContainText('A mountain ridge at dusk')
    await page.keyboard.press('Escape')
    await expect(viewer).toBeHidden()
    await expect(thumb).toBeFocused()
  })
})

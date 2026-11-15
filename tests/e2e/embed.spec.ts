import { expect, test } from './helpers'

// The website shows each demo on its component's page, from /playground/?embed=<name>.
test.describe('embedded demo', () => {
  test('draws only the named demo, without the page around it, and says how tall it is', async ({ page }) => {
    const heights: number[] = []
    await page.exposeFunction('reportHeight', (height: number) => heights.push(height))
    await page.addInitScript(() => {
      // Standing in for the website: the frame's parent is the page itself here.
      window.addEventListener('message', (event) => {
        if (event.data?.type === 'ermine-embed-height') (window as unknown as { reportHeight: (h: number) => void }).reportHeight(event.data.height)
      })
    })
    await page.goto('/?embed=tree')
    await expect(page.locator('section.demo')).toHaveCount(1)
    await expect(page.locator('#tree').getByRole('tree', { name: 'Project files' })).toBeVisible()
    await expect(page.locator('.topbar')).toHaveCount(0)
    await expect(page.getByRole('heading', { name: 'Tree' })).toHaveCount(0)
    await expect(page.locator('#tree .readout').first()).toBeHidden()
    await expect.poll(() => heights.at(-1) ?? 0).toBeGreaterThan(100)
  })

  test('takes the colour theme from the address, and from a message sent later', async ({ page }) => {
    await page.goto('/?embed=button&accent=blue')
    const themeCss = page.locator('style[data-colour-theme]')
    const read = () => themeCss.evaluate((el) => el.textContent ?? '')
    await expect.poll(read).toContain('--er-primary')
    const withBlue = await read()
    await page.evaluate(() => window.postMessage({ type: 'ermine-theme', base: 'neutral', accent: 'mono' }, location.origin))
    await expect.poll(read).not.toBe(withBlue)
    expect((await read()).length).toBeLessThan(withBlue.length)
  })
})

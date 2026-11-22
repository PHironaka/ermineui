import AxeBuilder from '@axe-core/playwright'
import { expect, test } from './helpers'

// axe checks what can be checked by machine: names, roles, ARIA usage, colour contrast and the like.
// It is a floor, not a verdict — it cannot tell whether a screen reader user can actually get the job done.

const summarize = (violations: Awaited<ReturnType<AxeBuilder['analyze']>>['violations']) =>
  violations.map((violation) => `${violation.id} (${violation.nodes.length}): ${violation.help}\n    ${violation.nodes.slice(0, 3).map((node) => node.target.join(' ')).join('\n    ')}`)

// One engine is enough: axe reads the page's structure and computed colours, which do not differ by browser,
// and a full scan of a page this size takes minutes in Firefox and WebKit.
test.skip(({ browserName }) => browserName !== 'chromium', 'the axe scan runs in Chromium only')

for (const scheme of ['light', 'dark'] as const) {
  test.describe(`${scheme} theme`, () => {
    test.use({ colorScheme: scheme })

    test('the whole page passes axe', async ({ page }) => {
      // The whole playground takes about 15 seconds to scan alone, and twice that beside another worker.
      test.setTimeout(90_000)
      const results = await new AxeBuilder({ page }).analyze()
      expect(summarize(results.violations)).toEqual([])
    })

    test('open overlays pass axe', async ({ page }) => {
      const problems: string[] = []
      const scan = async (name: string, selector: string) => {
        const results = await new AxeBuilder({ page }).include(selector).analyze()
        problems.push(...summarize(results.violations).map((line) => `${name}: ${line}`))
      }

      await page.locator('#dialog').getByRole('button', { name: 'Invite a teammate' }).click()
      await scan('dialog', '.er-dialog-content')
      await page.keyboard.press('Escape')

      await page.locator('#dropdown-menu').getByRole('button', { name: 'View options' }).click()
      await scan('dropdown menu', '.er-menu')
      await page.keyboard.press('Escape')

      await page.locator('#select').getByRole('combobox', { name: 'Region' }).click()
      await scan('select', '.er-select-content[data-state="open"]')
      await page.keyboard.press('Escape')

      await page.locator('#date-picker').getByRole('button', { name: 'Launch date' }).click()
      await scan('date picker', '.er-date-picker-content')
      await page.keyboard.press('Escape')

      await page.locator('#event-calendar').getByRole('button', { name: 'Week', exact: true }).click()
      await scan('event calendar week', '#event-calendar')

      await page.locator('#combobox').getByRole('combobox', { name: 'Assign to' }).click()
      await page.locator('.er-combobox-content[data-state="open"] [role="option"]').first().waitFor()
      await scan('remote combobox', '.er-combobox-content[data-state="open"]')
      await page.keyboard.press('Escape')

      await page.locator('#date-range-picker').getByRole('button', { name: 'Report period' }).click()
      await scan('date range picker', '.er-date-range-picker-content')
      await page.keyboard.press('Escape')

      await page.keyboard.press('ControlOrMeta+k')
      await scan('command palette', '.er-command')
      await page.keyboard.press('Escape')

      await page.locator('#alert-dialog').getByRole('button', { name: 'Delete project' }).click()
      await scan('alert dialog', '.er-alert-dialog')
      await page.keyboard.press('Escape')

      await page.locator('#time-picker').getByRole('button', { name: /Brand colour/ }).click()
      await scan('colour picker', '.er-color-picker-content')
      await page.keyboard.press('Escape')

      await page.locator('#toast').getByRole('button', { name: 'Error' }).click()
      await scan('toast', '[data-er-layer-ignore]')

      expect(problems).toEqual([])
    })

    // The colour themes' variables are contrast-checked in tests/unit/themes.test.ts; this checks them as drawn,
    // where colours are also mixed and layered. One pairing per scheme keeps the scan time down.
    test('the whole page passes axe with colour themes applied', async ({ page }) => {
      test.setTimeout(90_000)
      const [base, accent] = scheme === 'light' ? ['Stone', 'Orange'] : ['Slate', 'Violet']
      await page.getByRole('button', { name: 'Theme', exact: true }).click()
      await page.getByRole('radio', { name: base }).check()
      await page.getByRole('radio', { name: accent }).check()
      await page.keyboard.press('Escape')
      const results = await new AxeBuilder({ page }).analyze()
      expect(summarize(results.violations)).toEqual([])
    })
  })
}

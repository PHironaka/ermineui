import { demo, expect, readout, test } from './helpers'

test.describe('recurrence picker', () => {
  test('builds a rule from weekdays, months and an end, says it in words and writes the RRULE', async ({ page }) => {
    const card = demo(page, 'recurrence-picker')
    const out = readout(page, 'recurrence-picker')
    await expect(out).toHaveText('FREQ=WEEKLY;BYDAY=TU')
    await expect(card.getByText('Every week on Tuesday', { exact: true })).toBeVisible()

    await card.getByRole('button', { name: 'Thursday' }).click()
    await expect(out).toHaveText('FREQ=WEEKLY;BYDAY=TU,TH')
    await expect(card.getByText('Every week on Tuesday and Thursday')).toBeVisible()
    // The last day ticked cannot be unticked: a weekly rule needs one.
    await card.getByRole('button', { name: 'Thursday' }).click()
    await card.getByRole('button', { name: 'Tuesday' }).click()
    await expect(out).toHaveText('FREQ=WEEKLY;BYDAY=TU')

    await card.getByRole('combobox', { name: 'Unit' }).click()
    await page.getByRole('option', { name: 'month' }).click()
    await card.getByRole('radio', { name: 'On the second Tuesday' }).check()
    await expect(out).toHaveText('FREQ=MONTHLY;BYDAY=2TU')

    await card.getByRole('spinbutton', { name: 'Repeats every' }).fill('2')
    await card.getByRole('radio', { name: 'After' }).check()
    await card.getByRole('spinbutton', { name: 'After times' }).fill('3')
    await expect(out).toHaveText('FREQ=MONTHLY;INTERVAL=2;BYDAY=2TU;COUNT=3')
    await expect(card.getByText('Every 2 months on the second Tuesday, 3 times')).toBeVisible()
    await expect(card.getByRole('list', { name: 'Next dates' }).getByRole('listitem')).toHaveText(['Tue, Dec 8, 2026', 'Tue, Feb 9, 2027', 'Tue, Apr 13, 2027'])
  })
})

test.describe('time zone select', () => {
  test('finds a zone by city or offset and shows its offset', async ({ page }) => {
    const field = demo(page, 'timezone-select').getByRole('combobox', { name: 'Meeting time zone' })
    await field.click()
    await field.fill('kolkata')
    await page.getByRole('option', { name: /^Kolkata, Asia, GMT\+5:30/ }).click()
    await expect(readout(page, 'timezone-select')).toHaveText('Asia/Kolkata')
    await expect(field).toHaveValue('Asia/Kolkata (GMT+5:30)')

    await field.fill('GMT-5)')
    await expect(page.getByRole('option', { name: /^New York, America, GMT-5/ })).toBeVisible()
    await expect(page.getByRole('option', { name: /^Paris/ })).toBeHidden()
  })
})

test.describe('log viewer', () => {
  test('follows new lines until scrolled up, then offers to jump to them', async ({ page }) => {
    const card = demo(page, 'log-viewer')
    const status = card.locator('.er-log-viewer-status')
    await expect(status).toHaveText('2,000 lines, following')
    await card.getByRole('button', { name: 'Add 5 lines' }).click()
    await expect(status).toHaveText('2,005 lines, following')

    await card.getByRole('region', { name: 'Build log' }).evaluate((element) => element.scrollTo({ top: 0 }))
    await expect(status).toHaveText('2,005 lines')
    await expect(card.getByRole('button', { name: 'Follow' })).toHaveAttribute('aria-pressed', 'false')
    await card.getByRole('button', { name: 'Add 5 lines' }).click()
    await card.getByRole('button', { name: '5 new lines' }).click()
    await expect(status).toHaveText('2,010 lines, following')
  })

  test('steps through search matches and filters by level', async ({ page }) => {
    const card = demo(page, 'log-viewer')
    const status = card.locator('.er-log-viewer-status')
    const search = card.getByRole('searchbox', { name: 'Search Build log' }).or(card.getByRole('textbox', { name: 'Search Build log' }))
    await search.fill('timed out')
    await expect(status).toHaveText('2,000 lines, match 1 of 21')
    await search.press('Enter')
    await expect(status).toHaveText('2,000 lines, match 2 of 21')
    await search.press('Shift+Enter')
    await search.press('Shift+Enter')
    await expect(status).toHaveText('2,000 lines, match 21 of 21')
    await expect(card.locator('.er-log-viewer-row[data-current] mark')).toHaveText('timed out')

    await search.fill('')
    await card.getByRole('radio', { name: 'Errors' }).click()
    await expect(status).toContainText('21 lines of 2,000')
    await card.getByRole('radio', { name: 'Warnings' }).click()
    await expect(status).toContainText('69 lines of 2,000')
  })
})

test.describe('barcode scanner', () => {
  test('a typed number is checked before it is used', async ({ page }) => {
    const card = demo(page, 'barcode-scanner')
    const field = card.getByRole('textbox', { name: 'Or type the code' })
    await field.fill('4006381333932')
    await card.getByRole('button', { name: 'Use code' }).click()
    await expect(field).toHaveAccessibleDescription(/last digit does not match/)
    await field.fill('4006381333931')
    await card.getByRole('button', { name: 'Use code' }).click()
    await expect(readout(page, 'barcode-scanner')).toHaveText('typed: 4006381333931 (typed)')
  })

  test('reads a code from the camera, then stops it', async ({ page }) => {
    // A pretend camera (a canvas) and a pretend detector, which finds a code on the third look.
    await page.addInitScript(() => {
      let looks = 0
      ;(window as unknown as { BarcodeDetector: unknown }).BarcodeDetector = class {
        static getSupportedFormats = async () => ['qr_code', 'ean_13']
        async detect() {
          looks++
          return looks >= 3 ? [{ rawValue: 'https://ermine.example/item/42', format: 'qr_code' }] : []
        }
      }
      const canvas = document.createElement('canvas')
      canvas.width = 64
      canvas.height = 48
      const context = canvas.getContext('2d')!
      setInterval(() => {
        context.fillStyle = `hsl(${Date.now() % 360} 50% 50%)`
        context.fillRect(0, 0, 64, 48)
      }, 50)
      Object.defineProperty(navigator, 'mediaDevices', { value: { getUserMedia: async () => canvas.captureStream(20) }, configurable: true })
    })
    await page.reload()
    const card = demo(page, 'barcode-scanner')
    await card.getByRole('button', { name: 'Start camera' }).click()
    await expect(readout(page, 'barcode-scanner')).toHaveText('camera: https://ermine.example/item/42 (qr_code)')
    await expect(card.getByRole('status')).toHaveText('Found https://ermine.example/item/42')
    await expect(card.getByRole('button', { name: 'Scan another' })).toBeVisible()
    await expect(card.locator('video')).toBeHidden()
  })
})

test.describe('voice recorder', () => {
  test('records, pauses, plays back, hands over the recording and deletes it', async ({ page }) => {
    // A pretend microphone and recorder that hands back a tenth of a second of silence as WAV, so every browser can play it.
    await page.addInitScript(() => {
      const wav = () => {
        const samples = 800
        const buffer = new ArrayBuffer(44 + samples * 2)
        const view = new DataView(buffer)
        const text = (offset: number, value: string) => [...value].forEach((char, index) => view.setUint8(offset + index, char.charCodeAt(0)))
        text(0, 'RIFF')
        view.setUint32(4, 36 + samples * 2, true)
        text(8, 'WAVEfmt ')
        view.setUint32(16, 16, true)
        view.setUint16(20, 1, true)
        view.setUint16(22, 1, true)
        view.setUint32(24, 8000, true)
        view.setUint32(28, 16000, true)
        view.setUint16(32, 2, true)
        view.setUint16(34, 16, true)
        text(36, 'data')
        view.setUint32(40, samples * 2, true)
        return new Blob([buffer], { type: 'audio/wav' })
      }
      class FakeRecorder {
        static isTypeSupported = () => false
        state = 'inactive'
        mimeType = 'audio/wav'
        ondataavailable: ((event: { data: Blob }) => void) | null = null
        onstop: (() => void) | null = null
        start() {
          this.state = 'recording'
        }
        pause() {
          this.state = 'paused'
        }
        resume() {
          this.state = 'recording'
        }
        stop() {
          this.state = 'inactive'
          this.ondataavailable?.({ data: wav() })
          this.onstop?.()
        }
      }
      ;(window as unknown as { MediaRecorder: unknown }).MediaRecorder = FakeRecorder
      Object.defineProperty(navigator, 'mediaDevices', { value: { getUserMedia: async () => new MediaStream() }, configurable: true })
    })
    await page.reload()
    const card = demo(page, 'voice-recorder')
    await card.getByRole('button', { name: 'Record' }).click()
    await expect(card.getByRole('status')).toHaveText('Recording')
    await card.getByRole('button', { name: 'Pause recording' }).click()
    await expect(card.getByRole('status')).toHaveText(/^Paused at \d+ seconds?$/)
    await card.getByRole('button', { name: 'Resume recording' }).click()
    await page.waitForTimeout(1100)
    await card.getByRole('button', { name: 'Stop recording' }).click()
    await expect(card.getByRole('status')).toHaveText(/^Recorded 1 second$/)
    await expect(card.getByRole('button', { name: 'Play recording' })).toBeVisible()

    await card.getByRole('button', { name: 'Send' }).click()
    await expect(readout(page, 'voice-recorder')).toHaveText('saved 0:01 as audio/wav')
    await card.getByRole('button', { name: 'Delete' }).click()
    await expect(readout(page, 'voice-recorder')).toHaveText('deleted')
    await expect(card.getByRole('button', { name: 'Record' })).toBeVisible()
  })

  test('where recording is impossible, offers to choose a file', async ({ page }) => {
    await page.addInitScript(() => {
      delete (window as unknown as { MediaRecorder?: unknown }).MediaRecorder
    })
    await page.reload()
    const card = demo(page, 'voice-recorder')
    await expect(card.getByText('This browser cannot record here.')).toBeVisible()
    await expect(card.getByLabel('Choose a recording')).toBeAttached()
  })
})

test.describe('gantt', () => {
  test('the keyboard moves a task and changes its length, and an early start is flagged', async ({ page }) => {
    const card = demo(page, 'gantt')
    const bar = card.getByRole('button', { name: /^Visual design, Dec 9 to Dec 16, 8 days, 10% done$/ })
    await bar.focus()
    await page.keyboard.press('ArrowRight')
    await expect(readout(page, 'gantt')).toHaveText('design: 2026-12-10 → 2026-12-17')
    await page.keyboard.press('Shift+ArrowRight')
    await expect(readout(page, 'gantt')).toHaveText('design: 2026-12-10 → 2026-12-18')
    await expect(card.getByRole('status')).toHaveText('Visual design: Dec 10 to Dec 18')
    await page.keyboard.press('ArrowLeft')
    await page.keyboard.press('ArrowLeft')
    await expect(card.getByRole('button', { name: /^Visual design, Dec 8 to Dec 16, .*starts before Sketches ends$/ })).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(readout(page, 'gantt')).toHaveText('opened design')
  })

  test('dragging a bar moves it by whole days, and its end changes its length', async ({ page }) => {
    const card = demo(page, 'gantt')
    const bar = card.getByRole('button', { name: /^Write content,/ })
    await bar.scrollIntoViewIfNeeded()
    const box = (await bar.boundingBox())!
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
    await page.mouse.down()
    await page.mouse.move(box.x + box.width / 2 + 40, box.y + box.height / 2, { steps: 4 })
    await page.mouse.move(box.x + box.width / 2 + 72, box.y + box.height / 2, { steps: 4 })
    await page.mouse.up()
    await expect(readout(page, 'gantt')).toHaveText('content: 2026-12-12 → 2026-12-20')

    const end = bar.locator('[data-handle="end"]')
    await end.scrollIntoViewIfNeeded()
    const grip = (await end.boundingBox())!
    await page.mouse.move(grip.x + grip.width / 2, grip.y + grip.height / 2)
    await page.mouse.down()
    await page.mouse.move(grip.x + grip.width / 2 - 36, grip.y + grip.height / 2, { steps: 4 })
    await page.mouse.up()
    await expect(readout(page, 'gantt')).toHaveText('content: 2026-12-12 → 2026-12-19')
  })

  test('zooms out to weeks and months', async ({ page }) => {
    const card = demo(page, 'gantt')
    await card.getByRole('radio', { name: 'Weeks' }).check()
    await expect(card.locator('.er-gantt')).toHaveAttribute('data-zoom', 'week')
    await card.getByRole('radio', { name: 'Months' }).check()
    await expect(card.locator('.er-gantt')).toHaveAttribute('data-zoom', 'month')
    await expect(card.getByRole('button', { name: /^Launch, milestone on Dec 31/ })).toBeVisible()
  })
})

test.describe('confetti', () => {
  test('does nothing for readers who ask for less motion, and clears itself away otherwise', async ({ page }) => {
    const card = demo(page, 'confetti')
    await card.getByRole('button', { name: 'Celebrate' }).click()
    await expect(readout(page, 'confetti')).toHaveText('fired 1 · done 1')
    await expect(page.locator('canvas.er-confetti-canvas')).toHaveCount(0)

    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await card.getByRole('button', { name: 'Celebrate' }).click()
    await expect(page.locator('canvas.er-confetti-canvas')).toHaveCount(1)
    await expect(page.locator('canvas.er-confetti-canvas')).toHaveAttribute('aria-hidden', 'true')
    await expect(readout(page, 'confetti')).toHaveText('fired 2 · done 2', { timeout: 6000 })
    await expect(page.locator('canvas.er-confetti-canvas')).toHaveCount(0)
  })
})

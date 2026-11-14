import assert from 'node:assert/strict'
import { test } from 'node:test'
import { themeScript } from '../../registry/ui/theme-toggle/theme.ts'

/** Runs the head script against a stand-in document and storage. */
function run(script: string, saved: string | null | Error) {
  const attributes: Record<string, string> = {}
  const classes = new Set<string>()
  const documentElement = { setAttribute: (name: string, value: string) => (attributes[name] = value), classList: { add: (name: string) => classes.add(name) } }
  const localStorage = {
    getItem: () => {
      if (saved instanceof Error) throw saved
      return saved
    },
  }
  new Function('localStorage', 'document', script)(localStorage, { documentElement })
  return { attributes, classes: [...classes] }
}

test('the head script applies a saved theme before paint', () => {
  assert.deepEqual(run(themeScript(), 'dark').attributes, { 'data-theme': 'dark' })
  assert.deepEqual(run(themeScript({ attribute: 'class' }), 'light').classes, ['light'])
})

test('the head script leaves the page alone with nothing saved, junk saved, or storage blocked', () => {
  assert.deepEqual(run(themeScript(), null).attributes, {})
  assert.deepEqual(run(themeScript(), '"><script>').attributes, {})
  assert.deepEqual(run(themeScript(), new Error('SecurityError')).attributes, {})
})

test('the head script reads the key it is given, safely quoted', () => {
  assert.match(themeScript({ storageKey: "it's" }), /getItem\("it's"\)/)
})

test('a key cannot close the script tag it is written into', () => {
  const script = themeScript({ storageKey: '</script><script>alert(1)//' })
  assert.doesNotMatch(script, /<\/script>/i)
  assert.deepEqual(run(script, 'dark').attributes, { 'data-theme': 'dark' })
})

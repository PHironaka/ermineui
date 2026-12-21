import assert from 'node:assert/strict'
import { test } from 'node:test'
import { formatHotkey, isTyping, matchesHotkey, parseHotkey } from '../../registry/ui/hotkey/hotkey.ts'

const press = (key: string, extra: Partial<{ code: string; metaKey: boolean; ctrlKey: boolean; altKey: boolean; shiftKey: boolean }> = {}) => ({
  key,
  code: extra.code ?? '',
  metaKey: false,
  ctrlKey: false,
  altKey: false,
  shiftKey: false,
  ...extra,
})

test('Mod is ⌘ on Apple systems and Ctrl elsewhere', () => {
  assert.deepEqual(parseHotkey('Mod+G', true), { key: 'G', meta: true, ctrl: false, alt: false, shift: false })
  assert.deepEqual(parseHotkey(['Mod', 'G'], false), { key: 'G', meta: false, ctrl: true, alt: false, shift: false })
  assert.equal(matchesHotkey(press('g', { metaKey: true }), 'Mod+G', true), true)
  assert.equal(matchesHotkey(press('g', { ctrlKey: true }), 'Mod+G', true), false)
  assert.equal(matchesHotkey(press('g', { ctrlKey: true }), 'Mod+G', false), true)
})

test('modifiers must match exactly, letters match either case', () => {
  assert.equal(matchesHotkey(press('g'), 'Mod+G', true), false)
  assert.equal(matchesHotkey(press('G', { metaKey: true, shiftKey: true }), 'Mod+G', true), false)
  assert.equal(matchesHotkey(press('G', { metaKey: true, shiftKey: true }), 'Mod+Shift+G', true), true)
  assert.equal(matchesHotkey(press('g', { metaKey: true, altKey: true }), 'Mod+G', true), false)
})

test('a symbol that needs Shift matches without naming Shift', () => {
  assert.equal(matchesHotkey(press('?', { shiftKey: true }), '?', true), true)
  assert.equal(matchesHotkey(press('/'), '?', true), false)
  assert.equal(matchesHotkey(press('+', { ctrlKey: true, shiftKey: true }), 'Mod++', false), true)
})

test('falls back to key position when the layout types another character', () => {
  // Alt+G on a Mac types ©; a Russian layout types п.
  assert.equal(matchesHotkey(press('©', { altKey: true, code: 'KeyG' }), 'Alt+G', true), true)
  assert.equal(matchesHotkey(press('п', { ctrlKey: true, code: 'KeyG' }), 'Mod+G', false), true)
  assert.equal(matchesHotkey(press('¡', { altKey: true, code: 'Digit1' }), 'Alt+1', true), true)
})

test('named keys need their Shift state to match', () => {
  assert.equal(matchesHotkey(press('ArrowUp', { altKey: true }), 'Alt+ArrowUp', false), true)
  assert.equal(matchesHotkey(press('ArrowUp', { altKey: true, shiftKey: true }), 'Alt+ArrowUp', false), false)
})

test('writes a key command the way each system does', () => {
  assert.equal(formatHotkey('Mod+G', true), '⌘G')
  assert.equal(formatHotkey('Mod+G', false), 'Ctrl+G')
  assert.equal(formatHotkey('Mod+Shift+K', true), '⇧⌘K')
  assert.equal(formatHotkey('Alt+ArrowUp', false), 'Alt+Up')
})

test('knows when the keyboard is typing into a field', () => {
  assert.equal(isTyping({ tagName: 'INPUT', isContentEditable: false } as unknown as EventTarget), true)
  assert.equal(isTyping({ tagName: 'DIV', isContentEditable: true } as unknown as EventTarget), true)
  assert.equal(isTyping({ tagName: 'BUTTON', isContentEditable: false } as unknown as EventTarget), false)
  assert.equal(isTyping(null), false)
})

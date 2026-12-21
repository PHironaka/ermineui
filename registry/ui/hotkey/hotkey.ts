import { onBeforeUnmount, onMounted, toValue, type MaybeRefOrGetter } from 'vue'

/**
 * A key command, as KeyboardEvent key names joined by "+" ("Mod+G", "Shift+?", "Alt+ArrowUp")
 * or as an array (['Mod', 'G']). `Mod` is ⌘ on Apple systems and Ctrl elsewhere.
 */
export type Hotkey = string | string[]

export interface ParsedHotkey {
  key: string
  meta: boolean
  ctrl: boolean
  alt: boolean
  shift: boolean
}

const modifiers = new Set(['mod', 'meta', 'cmd', 'command', 'control', 'ctrl', 'alt', 'option', 'shift'])

/** Splits a key command into its key and modifiers. `apple` decides what `Mod` means. */
export function parseHotkey(hotkey: Hotkey, apple: boolean): ParsedHotkey {
  // "Mod++" means Mod and the plus key, so a "+" at the end is the key, not a joiner.
  const parts = Array.isArray(hotkey) ? hotkey : hotkey.split(/\+(?=.)/)
  const parsed: ParsedHotkey = { key: '', meta: false, ctrl: false, alt: false, shift: false }
  for (const part of parts) {
    const name = part.trim() || part
    const lower = name.toLowerCase()
    if (!modifiers.has(lower)) parsed.key = name
    else if (lower === 'mod') parsed[apple ? 'meta' : 'ctrl'] = true
    else if (lower === 'meta' || lower === 'cmd' || lower === 'command') parsed.meta = true
    else if (lower === 'control' || lower === 'ctrl') parsed.ctrl = true
    else if (lower === 'alt' || lower === 'option') parsed.alt = true
    else parsed.shift = true
  }
  return parsed
}

type KeyEvent = Pick<KeyboardEvent, 'key' | 'code' | 'metaKey' | 'ctrlKey' | 'altKey' | 'shiftKey'>

/** Whether a keydown is this key command. Letters match whatever the case, and by position on layouts that don't type Latin letters. */
export function matchesHotkey(event: KeyEvent, hotkey: Hotkey, apple: boolean): boolean {
  const want = parseHotkey(hotkey, apple)
  if (!want.key || event.metaKey !== want.meta || event.ctrlKey !== want.ctrl || event.altKey !== want.alt) return false
  const letter = /^[a-z0-9]$/i.test(want.key)
  // A symbol such as ? already needs Shift on most layouts, so Shift is only checked when the command names it or the key is a letter or digit.
  if ((want.shift || letter || want.key.length > 1) && event.shiftKey !== want.shift) return false
  if (event.key.toLowerCase() === want.key.toLowerCase()) return true
  // With Alt on a Mac, or a non-Latin layout, `key` is another character: fall back to the key's position.
  if (letter) return event.code === (/\d/.test(want.key) ? `Digit${want.key}` : `Key${want.key.toUpperCase()}`)
  return false
}

/** Whether the keyboard is typing into a field, where a plain key should type rather than trigger a command. */
export function isTyping(target: EventTarget | null): boolean {
  const element = target as HTMLElement | null
  return !!element && (element.isContentEditable || /^(input|textarea|select)$/i.test(element.tagName ?? ''))
}

/** Whether the reader is on a Mac, iPhone or iPad. Call it in the browser only. */
export function isApple(): boolean {
  const nav = navigator as Navigator & { userAgentData?: { platform?: string } }
  return /mac|iphone|ipad|ipod/i.test(nav.userAgentData?.platform ?? nav.platform ?? '')
}

/** How a key command is written for the reader's system: "⌘G" on a Mac, "Ctrl+G" elsewhere. */
export function formatHotkey(hotkey: Hotkey, apple: boolean): string {
  const want = parseHotkey(hotkey, apple)
  const key = want.key.length === 1 ? want.key.toUpperCase() : want.key.replace(/^Arrow/, '')
  if (apple) return `${want.ctrl ? '⌃' : ''}${want.alt ? '⌥' : ''}${want.shift ? '⇧' : ''}${want.meta ? '⌘' : ''}${key}`
  return [want.ctrl && 'Ctrl', want.alt && 'Alt', want.shift && 'Shift', want.meta && 'Win', key].filter(Boolean).join('+')
}

export interface UseHotkeyOptions {
  /**
   * Also fire while typing in a field. By default a command with Ctrl, ⌘ or Alt fires anywhere
   * and one without (a plain "?" or "g") is left to the field.
   */
  inFields?: boolean
  /** Turn the command off without removing it. */
  enabled?: MaybeRefOrGetter<boolean>
}

/**
 * Runs `handler` when the key command is pressed anywhere on the page, and stops the browser's own
 * use of it (⌘G is "find next"). Listens from mount to unmount.
 */
export function useHotkey(hotkey: MaybeRefOrGetter<Hotkey | false>, handler: (event: KeyboardEvent) => void, options: UseHotkeyOptions = {}) {
  let apple = false
  function onKeydown(event: KeyboardEvent) {
    const command = toValue(hotkey)
    if (!command || event.defaultPrevented || event.repeat || toValue(options.enabled) === false) return
    if (!matchesHotkey(event, command, apple)) return
    const parsed = parseHotkey(command, apple)
    const chord = parsed.meta || parsed.ctrl || parsed.alt
    if (!(options.inFields ?? chord) && isTyping(event.target)) return
    event.preventDefault()
    handler(event)
  }
  onMounted(() => {
    apple = isApple()
    document.addEventListener('keydown', onKeydown)
  })
  onBeforeUnmount(() => document.removeEventListener('keydown', onKeydown))
}

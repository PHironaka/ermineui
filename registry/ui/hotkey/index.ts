/** Hotkey — runs a function when a key command such as ⌘G is pressed anywhere on the page (useHotkey), with Mod meaning ⌘ on a Mac and Ctrl elsewhere, plus helpers to match and write key commands. */
export { useHotkey, matchesHotkey, parseHotkey, formatHotkey, isTyping, isApple } from './hotkey'
export type { Hotkey, ParsedHotkey, UseHotkeyOptions } from './hotkey'

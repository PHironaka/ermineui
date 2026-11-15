export interface Shortcut {
  /** What it does: "Open the command palette". */
  label: string
  /**
   * The keys pressed together, as KeyboardEvent key names: ['Mod', 'K'], ['Shift', '?'], ['ArrowUp'].
   * `Mod` is ⌘ on Apple systems and Ctrl elsewhere.
   */
  keys: string[]
}

export interface ShortcutGroup {
  title: string
  shortcuts: Shortcut[]
}

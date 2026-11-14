import { computed, getCurrentInstance, getCurrentScope, onMounted, onScopeDispose, ref, type Ref } from 'vue'

export type ThemeChoice = 'light' | 'dark' | 'system'

export interface ThemeOptions {
  /** Where the choice is remembered in localStorage. Default "ermine-theme". */
  storageKey?: string
  /** How the theme is marked: data-theme="dark" (the default) or class="dark". ermine.css reads both. */
  attribute?: 'data-theme' | 'class'
  /** The element to theme. Default <html>; any element themes just what is inside it. */
  target?: () => HTMLElement | null | undefined
}

interface ThemeState {
  choice: Ref<ThemeChoice>
  systemDark: Ref<boolean>
  users: number
  stop?: () => void
}

// One state per storage key, so every toggle on the page that shares a key stays in step.
const states = new Map<string, ThemeState>()

function read(key: string): ThemeChoice {
  try {
    const saved = localStorage.getItem(key)
    return saved === 'light' || saved === 'dark' ? saved : 'system'
  } catch {
    // Storage can be blocked (private windows, strict settings); the system theme still works.
    return 'system'
  }
}

function write(key: string, choice: ThemeChoice) {
  try {
    if (choice === 'system') localStorage.removeItem(key)
    else localStorage.setItem(key, choice)
  } catch {
    // Not remembered, but still applied for this visit.
  }
}

function apply(el: HTMLElement | null | undefined, attribute: 'data-theme' | 'class', choice: ThemeChoice) {
  if (!el) return
  if (attribute === 'class') {
    el.classList.remove('light', 'dark')
    if (choice !== 'system') el.classList.add(choice)
  } else if (choice === 'system') el.removeAttribute('data-theme')
  else el.setAttribute('data-theme', choice)
}

/**
 * The reader's light, dark or system choice: applied to the page, remembered between visits,
 * and kept in step across tabs. Safe to call during server rendering; it starts on "system" and
 * reads the saved choice once mounted in the browser.
 */
export function useTheme(options: ThemeOptions = {}) {
  const key = options.storageKey ?? 'ermine-theme'
  const attribute = options.attribute ?? 'data-theme'
  const target = options.target ?? (() => (typeof document === 'undefined' ? null : document.documentElement))

  let state = states.get(key)
  if (!state) {
    state = { choice: ref('system'), systemDark: ref(false), users: 0 }
    states.set(key, state)
  }
  const shared = state

  let joined = false
  function start() {
    joined = true
    if (shared.users++ > 0) return
    shared.choice.value = read(key)
    const query = window.matchMedia('(prefers-color-scheme: dark)')
    shared.systemDark.value = query.matches
    const onSystem = (event: MediaQueryListEvent) => (shared.systemDark.value = event.matches)
    // Another tab changed the choice.
    const onStorage = (event: StorageEvent) => {
      if (event.key !== key) return
      shared.choice.value = read(key)
      apply(target(), attribute, shared.choice.value)
    }
    query.addEventListener('change', onSystem)
    window.addEventListener('storage', onStorage)
    shared.stop = () => {
      query.removeEventListener('change', onSystem)
      window.removeEventListener('storage', onStorage)
    }
    apply(target(), attribute, shared.choice.value)
  }
  // Inside a component, wait until mounted, so the server's HTML and the first render in the browser agree.
  if (typeof window !== 'undefined') {
    if (getCurrentInstance()) onMounted(start)
    else start()
  }

  if (getCurrentScope()) onScopeDispose(() => {
    if (!joined) return
    if (--shared.users === 0) {
      shared.stop?.()
      states.delete(key)
    }
  })

  const choice = computed<ThemeChoice>({
    get: () => shared.choice.value,
    set: (next) => {
      shared.choice.value = next
      write(key, next)
      apply(target(), attribute, next)
    },
  })

  /** The theme actually showing: the choice, or the system's when the choice is "system". */
  const resolved = computed<'light' | 'dark'>(() =>
    shared.choice.value === 'system' ? (shared.systemDark.value ? 'dark' : 'light') : shared.choice.value,
  )

  return { choice, resolved }
}

/**
 * A one-line script for the page <head>, which applies the saved theme before the page is
 * painted, so a dark-theme reader never sees a flash of light. Use it with server rendering:
 * in Nuxt, `useHead({ script: [{ innerHTML: themeScript() }] })`.
 */
export function themeScript(options: Pick<ThemeOptions, 'storageKey' | 'attribute'> = {}): string {
  // Escaped so a key with </script> in it cannot end the script tag early.
  const key = JSON.stringify(options.storageKey ?? 'ermine-theme').replace(/</g, '\\u003c')
  const set = options.attribute === 'class' ? 'e.classList.add(t)' : "e.setAttribute('data-theme',t)"
  return `try{var t=localStorage.getItem(${key}),e=document.documentElement;if(t==='light'||t==='dark')${set}}catch(_){}`
}

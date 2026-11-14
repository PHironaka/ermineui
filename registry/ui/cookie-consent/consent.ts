import { computed, getCurrentInstance, onMounted, ref, type Ref } from 'vue'

export interface ConsentCategory {
  /** Short and stable: what your code checks, e.g. "analytics". */
  id: string
  label: string
  /** What turning it on allows, in a sentence. */
  description?: string
  /** Always on and cannot be turned off, e.g. the cookies that keep someone signed in. */
  required?: boolean
}

export interface ConsentRecord {
  /** The version of your policy the choice was made under. A new version asks again. */
  version: string
  /** When the choice was made, as an ISO 8601 date and time. */
  given: string
  choices: Record<string, boolean>
}

export interface ConsentOptions {
  /** Where the choice is kept in localStorage. Default "ermine-consent". */
  storageKey?: string
  /** Change this when what you use cookies for changes, to ask everyone again. Default "1". */
  version?: string
}

interface ConsentState {
  record: Ref<ConsentRecord | null>
  /** False until read in the browser, so nothing shows on the server or before hydration. */
  ready: Ref<boolean>
  preferencesOpen: Ref<boolean>
}

const states = new Map<string, ConsentState>()

/** The saved choice, or null if there is none, it was made under another version, or storage is blocked. */
export function readConsent(storageKey: string, version: string): ConsentRecord | null {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey) ?? 'null') as ConsentRecord | null
    if (!saved || saved.version !== version || typeof saved.choices !== 'object' || saved.choices === null) return null
    return saved
  } catch {
    return null
  }
}

/**
 * The visitor's cookie choices, shared by every caller with the same key: check them before
 * loading a script, and open the preferences again from a "Cookie settings" link in the footer.
 */
export function useConsent(options: ConsentOptions = {}) {
  const key = options.storageKey ?? 'ermine-consent'
  const version = options.version ?? '1'
  let state = states.get(key)
  if (!state) {
    state = { record: ref(null), ready: ref(false), preferencesOpen: ref(false) }
    states.set(key, state)
  }
  const shared = state

  function load() {
    if (shared.ready.value) return
    shared.record.value = readConsent(key, version)
    shared.ready.value = true
  }
  if (typeof window !== 'undefined') {
    if (getCurrentInstance()) onMounted(load)
    else load()
  }

  function save(choices: Record<string, boolean>) {
    const record: ConsentRecord = { version, given: new Date().toISOString(), choices: { ...choices } }
    shared.record.value = record
    try {
      localStorage.setItem(key, JSON.stringify(record))
    } catch {
      // Kept for this visit only.
    }
    return record
  }

  /** Forget the choice, so the banner asks again. */
  function reset() {
    shared.record.value = null
    try {
      localStorage.removeItem(key)
    } catch {
      // Nothing was stored.
    }
  }

  return {
    record: computed(() => shared.record.value),
    /** True once the visitor has chosen, under this version. */
    decided: computed(() => shared.record.value !== null),
    ready: computed(() => shared.ready.value),
    /** Whether a category is allowed. False until the visitor has said yes to it. */
    allowed: (id: string) => shared.record.value?.choices[id] === true,
    save,
    reset,
    preferencesOpen: shared.preferencesOpen,
    openPreferences: () => (shared.preferencesOpen.value = true),
  }
}

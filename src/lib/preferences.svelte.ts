import {
  DEFAULT_PREFERENCES,
  getAllPreferences,
  setPreference,
  type Preferences,
} from './db-preferences'

let value = $state<Preferences>(DEFAULT_PREFERENCES)
let loading: Promise<void> | null = null

/** Reactive copy of the Dexie preferences. Call `load()` once at startup. */
export const prefs = {
  get value(): Preferences {
    return value
  },
  async load(): Promise<void> {
    loading = (async () => {
      value = await getAllPreferences()
    })()
    await loading
  },
  async set<K extends keyof Preferences>(key: K, next: Preferences[K]): Promise<void> {
    // A change made while the first load is still running must not be overwritten by it
    await loading
    await setPreference(key, next)
    value = { ...value, [key]: next }
  },
}

import {
  DEFAULT_PREFERENCES,
  getAllPreferences,
  setPreference,
  type Preferences,
} from './db-preferences'

let value = $state<Preferences>(DEFAULT_PREFERENCES)

/** Reactive copy of the Dexie preferences. Call `load()` once at startup. */
export const prefs = {
  get value(): Preferences {
    return value
  },
  async load(): Promise<void> {
    value = await getAllPreferences()
  },
  async set<K extends keyof Preferences>(key: K, next: Preferences[K]): Promise<void> {
    await setPreference(key, next)
    value = { ...value, [key]: next }
  },
}

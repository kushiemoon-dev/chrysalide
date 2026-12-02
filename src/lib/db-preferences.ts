/**
 * Preferences stored in Dexie (key/value). Theme, language, notifications,
 * auto-validation and cost tracking stay in localStorage.
 */

import { db } from './db-schema'
import { STORAGE_KEYS } from './notifications'

export type PageKey =
  | 'medications'
  | 'journal'
  | 'bloodtests'
  | 'appointments'
  | 'practitioners'
  | 'objectives'
  | 'progress'
  | 'resources'

export interface Preferences {
  savedResources: string[]
  lastBackupAt: string | null
  discreetReminders: boolean
  hidePhotosOnOpen: boolean
  hiddenPages: PageKey[]
}

export const DEFAULT_PREFERENCES: Preferences = {
  savedResources: [],
  lastBackupAt: null,
  discreetReminders: false,
  hidePhotosOnOpen: false,
  hiddenPages: [],
}

/** v2 stored "Évolution module off" in localStorage: it maps to hiding Progress. */
function legacyHiddenPages(): PageKey[] {
  return localStorage.getItem(STORAGE_KEYS.evolutionModuleEnabled) === 'false' ? ['progress'] : []
}

export async function getPreference<K extends keyof Preferences>(key: K): Promise<Preferences[K]> {
  const record = await db.preferences.get(key)
  if (record) return record.value as Preferences[K]
  if (key === 'hiddenPages') return legacyHiddenPages() as Preferences[K]
  return DEFAULT_PREFERENCES[key]
}

export async function setPreference<K extends keyof Preferences>(
  key: K,
  value: Preferences[K]
): Promise<void> {
  await db.preferences.put({ key, value })
}

export async function getAllPreferences(): Promise<Preferences> {
  const [savedResources, lastBackupAt, discreetReminders, hidePhotosOnOpen, hiddenPages] =
    await Promise.all([
      getPreference('savedResources'),
      getPreference('lastBackupAt'),
      getPreference('discreetReminders'),
      getPreference('hidePhotosOnOpen'),
      getPreference('hiddenPages'),
    ])
  return { savedResources, lastBackupAt, discreetReminders, hidePhotosOnOpen, hiddenPages }
}

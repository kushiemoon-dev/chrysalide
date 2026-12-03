import type { Page } from '@playwright/test'

/**
 * Skip the onboarding flow by marking it as complete in localStorage
 * before the page loads.
 */
export async function skipOnboarding(page: Page) {
  await page.addInitScript(() => {
    localStorage.setItem(
      'chrysalide-onboarding',
      JSON.stringify({ completed: true, currentStep: 3 })
    )
  })
}

/**
 * Delete the IndexedDB database before the app loads so tests start
 * from a known empty state (prevents data leaking between test runs).
 */
export async function resetDatabase(page: Page) {
  await page.addInitScript(() => {
    indexedDB.deleteDatabase('ChrysalideDB')
  })
}

/**
 * Add a record straight into an IndexedDB store of the app database. Waits for
 * the app to create the database first (Dexie multiplies its version by 10).
 */
export async function seedRecord(page: Page, store: string, value: Record<string, unknown>) {
  await page.evaluate(
    async ([name, record]) => {
      const ready = async () => {
        const all = await indexedDB.databases()
        return all.some((d) => d.name === 'ChrysalideDB' && (d.version ?? 0) >= 90)
      }
      for (let i = 0; i < 100 && !(await ready()); i++) {
        await new Promise((r) => setTimeout(r, 50))
      }
      const db = await new Promise<IDBDatabase>((resolve, reject) => {
        const open = indexedDB.open('ChrysalideDB')
        open.onerror = () => reject(open.error)
        open.onsuccess = () => resolve(open.result)
      })
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction(name as string, 'readwrite')
        tx.objectStore(name as string).put(record)
        tx.oncomplete = () => resolve()
        tx.onerror = () => reject(tx.error)
      })
      db.close()
    },
    [store, value] as const
  )
}

/** Write a Dexie preference (table `preferences`, key/value). */
export async function setPreferenceRaw(page: Page, key: string, value: unknown) {
  await seedRecord(page, 'preferences', { key, value })
}

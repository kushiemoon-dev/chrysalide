import { exportAllData, markBackupDone } from './db-export-import'
import { prefs } from './preferences.svelte'

/** Save a backup file through the browser, then remember the day it was made. */
export async function downloadBackup(includePhotos: boolean): Promise<void> {
  const data = await exportAllData({ includePhotos })
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `chrysalide-backup-${new Date().toISOString().split('T')[0]}.json`
  link.click()
  URL.revokeObjectURL(url)
  await markBackupDone()
  await prefs.load()
}

import { differenceInCalendarDays } from 'date-fns'
import { db } from '../db-schema'
import { i18n } from '../i18n.svelte'

const STALE_AFTER_DAYS = 30

/** Blue while the last backup is recent, pink after 30 days or when there never was one. */
export function backupBanner(
  lastBackupAt: string | null,
  now: Date
): { tone: 'b' | 'p'; days: number | null } {
  if (!lastBackupAt) return { tone: 'p', days: null }
  const last = new Date(lastBackupAt)
  if (Number.isNaN(last.getTime())) return { tone: 'p', days: null }
  const days = Math.max(0, differenceInCalendarDays(now, last))
  return { tone: days > STALE_AFTER_DAYS ? 'p' : 'b', days }
}

/** How many rows each business table holds. */
export async function dataInventory(): Promise<Record<string, number>> {
  const tables = {
    medications: db.medications,
    medicationLogs: db.medicationLogs,
    bloodTests: db.bloodTests,
    appointments: db.appointments,
    journalEntries: db.journalEntries,
    objectives: db.objectives,
    practitioners: db.practitioners,
    physicalProgress: db.physicalProgress,
  }
  const entries = await Promise.all(
    Object.entries(tables).map(async ([name, table]) => [name, await table.count()] as const)
  )
  return Object.fromEntries(entries)
}

/** The sensitive zone opens once the word of the current language is typed, exactly. */
export function canErase(typed: string): boolean {
  return typed.trim() === i18n.t('sett.danger.word')
}

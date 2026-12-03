import { db } from './db-schema'
import { setPreference } from './db-preferences'
import type {
  BloodTest,
  Objective,
  ObjectiveStatus,
  PhysicalProgress,
  PreferenceRecord,
  LegacyAct,
  LegacyActTodo,
} from './types'

export interface ExportOptions {
  includePhotos?: boolean
}

type BackupBody = Omit<Awaited<ReturnType<typeof readTables>>, 'preferences'>

export interface ExportData extends BackupBody {
  preferences: PreferenceRecord[]
  /** Only present in backups made before v6 */
  acts?: LegacyAct[]
  actTodos?: LegacyActTodo[]
  exportedAt: string
  version: number
}

/** A backup file: `preferences` is missing before v6 */
export type ImportableData = Omit<ExportData, 'preferences'> & { preferences?: PreferenceRecord[] }

const withoutPhotos = {
  bloodTest: (bt: BloodTest): BloodTest => ({ ...bt, documentPhoto: undefined }),
  progress: (pp: PhysicalProgress): PhysicalProgress => ({ ...pp, photos: [] }),
}

// Export/Import for backup
export async function exportAllData(options: ExportOptions = {}): Promise<ExportData> {
  const { includePhotos = true } = options
  const tables = await readTables()
  return {
    ...tables,
    bloodTests: includePhotos ? tables.bloodTests : tables.bloodTests.map(withoutPhotos.bloodTest),
    physicalProgress: includePhotos
      ? tables.physicalProgress
      : tables.physicalProgress.map(withoutPhotos.progress),
    exportedAt: new Date().toISOString(),
    version: 6,
  }
}

async function readTables() {
  return {
    medications: await db.medications.toArray(),
    medicationLogs: await db.medicationLogs.toArray(),
    bloodTests: await db.bloodTests.toArray(),
    physicalProgress: await db.physicalProgress.toArray(),
    appointments: await db.appointments.toArray(),
    reminders: await db.reminders.toArray(),
    userProfile: await db.userProfile.toArray(),
    // v0.2.0 tables
    journalEntries: await db.journalEntries.filter((e) => !e.isPrivate).toArray(),
    objectives: await db.objectives.toArray(),
    milestones: await db.milestones.toArray(),
    treatmentChanges: await db.treatmentChanges.toArray(),
    // v0.2.1+ tables
    practitioners: await db.practitioners.toArray(),
    // v9 table
    preferences: await db.preferences.toArray(),
  }
}

function deserializeDates<T>(records: T[], dateFields: (keyof T)[]): T[] {
  return records.map((record) => {
    const result = { ...record }
    for (const field of dateFields) {
      if (result[field] && typeof result[field] === 'string') {
        result[field] = new Date(result[field] as string) as T[keyof T]
      }
    }
    return result
  })
}

const BACKUP_TABLES = [
  'medications',
  'medicationLogs',
  'bloodTests',
  'physicalProgress',
  'appointments',
  'reminders',
  'userProfile',
  'journalEntries',
  'objectives',
  'milestones',
  'treatmentChanges',
  'practitioners',
  'preferences',
  'acts',
  'actTodos',
]

/** A backup is a plain object with a numeric version, and lists wherever it has tables. */
function assertIsBackup(data: unknown): asserts data is ImportableData {
  const record = data as Record<string, unknown> | null
  if (!record || typeof record !== 'object' || Array.isArray(record)) {
    throw new Error('Not a backup file')
  }
  if (typeof record.version !== 'number') throw new Error('Not a backup file: no version')
  for (const table of BACKUP_TABLES) {
    if (record[table] !== undefined && !Array.isArray(record[table])) {
      throw new Error(`Not a backup file: ${table} is not a list`)
    }
  }
}

export async function importAllData(data: ImportableData) {
  assertIsBackup(data)
  await db.transaction(
    'rw',
    [
      db.medications,
      db.medicationLogs,
      db.bloodTests,
      db.physicalProgress,
      db.appointments,
      db.reminders,
      db.userProfile,
      db.journalEntries,
      db.objectives,
      db.milestones,
      db.treatmentChanges,
      db.practitioners,
      db.preferences,
    ],
    async () => {
      // Clear existing data
      await db.medications.clear()
      await db.medicationLogs.clear()
      await db.bloodTests.clear()
      await db.physicalProgress.clear()
      await db.appointments.clear()
      await db.reminders.clear()
      await db.userProfile.clear()
      await db.journalEntries.clear()
      await db.objectives.clear()
      await db.milestones.clear()
      await db.treatmentChanges.clear()
      await db.practitioners.clear()
      await db.preferences.clear()

      // Import data with date deserialization
      // JSON.stringify converts Date objects to ISO strings; we must convert them back
      // so that Dexie indexed queries (e.g. .between()) work correctly.
      if (data.medications?.length)
        await db.medications.bulkAdd(
          deserializeDates(data.medications, ['startDate', 'endDate', 'createdAt', 'updatedAt'])
        )
      if (data.medicationLogs?.length)
        await db.medicationLogs.bulkAdd(deserializeDates(data.medicationLogs, ['timestamp']))
      if (data.bloodTests?.length)
        await db.bloodTests.bulkAdd(deserializeDates(data.bloodTests, ['date', 'createdAt']))
      if (data.physicalProgress?.length)
        await db.physicalProgress.bulkAdd(
          deserializeDates(data.physicalProgress, ['date', 'createdAt'])
        )
      if (data.appointments?.length)
        await db.appointments.bulkAdd(deserializeDates(data.appointments, ['date', 'createdAt']))
      if (data.reminders?.length)
        await db.reminders.bulkAdd(deserializeDates(data.reminders, ['lastTriggered', 'createdAt']))
      if (data.userProfile?.length)
        await db.userProfile.bulkAdd(
          deserializeDates(data.userProfile, ['transitionStartDate', 'createdAt', 'updatedAt'])
        )
      // v0.2.0+ tables
      if (data.journalEntries?.length)
        await db.journalEntries.bulkAdd(
          deserializeDates(data.journalEntries, ['date', 'createdAt', 'updatedAt'])
        )
      if (data.objectives?.length)
        await db.objectives.bulkAdd(
          deserializeDates(data.objectives, [
            'targetDate',
            'completedDate',
            'createdAt',
            'updatedAt',
          ])
        )
      if (data.milestones?.length)
        await db.milestones.bulkAdd(
          deserializeDates(data.milestones, ['date', 'achievedDate', 'createdAt'])
        )
      if (data.treatmentChanges?.length)
        await db.treatmentChanges.bulkAdd(
          deserializeDates(data.treatmentChanges, ['date', 'createdAt'])
        )
      // v0.2.1+ tables
      if (data.practitioners?.length)
        await db.practitioners.bulkAdd(
          deserializeDates(data.practitioners, ['lastUsed', 'createdAt'])
        )
      // v9 table
      if (data.preferences?.length) await db.preferences.bulkAdd(data.preferences)

      // Backward compat: backups made before v6 carry `acts`; fold them into
      // objectives (no `acts` table exists any more)
      if (data.acts?.length) {
        const STATUS_MAP: Record<string, string> = {
          planning: 'not_started',
          in_progress: 'in_progress',
          done: 'completed',
          cancelled: 'cancelled',
        }
        const existingTitles = new Set(
          (await db.objectives.toArray()).map((o: Objective) => o.title)
        )
        for (const act of data.acts) {
          // Avoid duplicates if the backup has already been merged
          if (existingTitles.has(act.title)) continue
          await db.objectives.add({
            title: act.title,
            category: 'medical',
            actCategory: act.category,
            status: (STATUS_MAP[act.status] ?? 'not_started') as ObjectiveStatus,
            information: act.information,
            notes: act.notes,
            envisagedPractitionerIds: act.envisagedPractitionerIds ?? [],
            chosenPractitionerIds: act.chosenPractitionerIds ?? [],
            source: 'act',
            progress: 0,
            createdAt: act.createdAt ? new Date(act.createdAt) : new Date(),
            updatedAt: act.updatedAt ? new Date(act.updatedAt) : new Date(),
          })
        }
      }
    }
  )
}

/** Remember when the last backup was made (file export or QR shown). */
export async function markBackupDone(now: Date = new Date()): Promise<void> {
  await setPreference('lastBackupAt', now.toISOString())
}

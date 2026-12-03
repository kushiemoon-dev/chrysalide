import 'fake-indexeddb/auto'
import { describe, it, expect } from 'vitest'
import Dexie from 'dexie'

// A real v8 database, opened afterwards by the real schema module (not a copy of it).
const V8 = {
  medications: '++id, name, type, isActive, startDate',
  medicationLogs: '++id, medicationId, timestamp, taken, applicationZone',
  bloodTests: '++id, date, practitionerId',
  physicalProgress: '++id, date',
  appointments: '++id, date, type, practitionerId, actId, objectiveId',
  reminders: '++id, type, enabled',
  userProfile: '++id',
  journalEntries: '++id, date, mood, *tags',
  objectives: '++id, category, status, targetDate, actCategory, source',
  milestones: '++id, objectiveId, achieved, order',
  treatmentChanges: '++id, medicationId, date, changeType',
  practitioners: '++id, name, specialty, lastUsed, usageCount',
  acts: '++id, category, status, createdAt',
  actTodos: '++id, actId, done, order',
}

describe('mise à jour d’une vraie base v8 par le schéma réel', () => {
  it('garde les données, retire acts et actTodos, ajoute preferences', async () => {
    const old = new Dexie('ChrysalideDB')
    old.version(8).stores(V8)
    await old.open()
    await old.table('medications').add({
      name: 'Estradiol',
      type: 'patch',
      isActive: true,
      startDate: new Date('2024-01-01'),
    })
    await old.table('journalEntries').add({ date: new Date('2024-02-01'), mood: 4, tags: ['joie'] })
    await old.table('acts').add({ title: 'FFS', category: 'ffs', status: 'planning' })
    old.close()

    const { db } = await import('./db-schema')
    await db.open()

    const names = db.tables.map((t) => t.name)
    expect(names).toContain('preferences')
    expect(names).not.toContain('acts')
    expect(names).not.toContain('actTodos')
    expect(await db.medications.count()).toBe(1)
    expect((await db.journalEntries.toArray())[0]).toMatchObject({ mood: 4, tags: ['joie'] })
    db.close()
  })
})

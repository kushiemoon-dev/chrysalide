import 'fake-indexeddb/auto'
import { describe, it, expect } from 'vitest'
import { db } from './db'

describe('Schéma Dexie', () => {
  it('ouvre la base au dernier numéro de version et expose toutes les tables attendues', async () => {
    await db.open()

    expect(db.name).toBe('ChrysalideDB')
    expect(db.verno).toBe(9)
    expect(db.tables.map((t) => t.name).sort()).toEqual(
      [
        'appointments',
        'bloodTests',
        'journalEntries',
        'medicationLogs',
        'medications',
        'milestones',
        'objectives',
        'physicalProgress',
        'practitioners',
        'preferences',
        'reminders',
        'treatmentChanges',
        'userProfile',
      ].sort()
    )
  })
})

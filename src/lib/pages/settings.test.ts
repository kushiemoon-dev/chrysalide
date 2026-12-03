import 'fake-indexeddb/auto'
import { describe, it, expect, beforeEach } from 'vitest'
import { backupBanner, dataInventory, canErase } from './settings'
import { db } from '../db-schema'
import { i18n } from '../i18n.svelte'

const now = new Date(2026, 11, 2, 12)

describe('backupBanner', () => {
  it('is pink and has no day count when there never was a backup', () => {
    expect(backupBanner(null, now)).toEqual({ tone: 'p', days: null })
  })
  it('is pink past 30 days and says how many', () => {
    const since = new Date(2026, 9, 20, 12).toISOString()
    expect(backupBanner(since, now)).toEqual({ tone: 'p', days: 43 })
  })
  it('is blue within 30 days, including exactly 30', () => {
    expect(backupBanner(new Date(2026, 10, 22, 12).toISOString(), now)).toEqual({
      tone: 'b',
      days: 10,
    })
    expect(backupBanner(new Date(2026, 10, 2, 12).toISOString(), now)).toEqual({
      tone: 'b',
      days: 30,
    })
  })
  it('treats a date in the future or a broken one as a fresh backup or none', () => {
    expect(backupBanner(new Date(2027, 0, 1).toISOString(), now).days).toBe(0)
    expect(backupBanner('not a date', now)).toEqual({ tone: 'p', days: null })
  })
})

describe('canErase', () => {
  beforeEach(() => i18n.setLocale('fr'))
  it('wants the exact word of the language', () => {
    expect(canErase('effacer')).toBe(false)
    expect(canErase('EFFACER')).toBe(true)
    expect(canErase(' EFFACER ')).toBe(true)
    expect(canErase('')).toBe(false)
  })
  it('follows the language', () => {
    i18n.setLocale('en')
    expect(canErase('EFFACER')).toBe(false)
    expect(canErase('DELETE')).toBe(true)
  })
})

describe('dataInventory', () => {
  it('counts the rows of each business table', async () => {
    await db.medications.clear()
    await db.appointments.clear()
    await db.medications.add({
      name: 'A',
      type: 'estrogen',
      dosage: 1,
      unit: 'mg',
      frequency: '1x/jour',
      method: 'pill',
      startDate: new Date(),
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    })
    const inventory = await dataInventory()
    expect(inventory.medications).toBe(1)
    expect(inventory.appointments).toBe(0)
    expect(Object.keys(inventory)).toEqual(
      expect.arrayContaining([
        'bloodTests',
        'journalEntries',
        'objectives',
        'practitioners',
        'physicalProgress',
      ])
    )
  })
})

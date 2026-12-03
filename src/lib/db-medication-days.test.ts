import 'fake-indexeddb/auto'
import { describe, it, expect, beforeEach } from 'vitest'
import { db } from './db-schema'
import { addMedication } from './db-medications'
import { setDoseTaken, validateMonth } from './db-medication-days'
import type { Medication } from './types'

const base: Omit<Medication, 'id' | 'createdAt' | 'updatedAt'> = {
  name: 'Estradiol',
  type: 'estrogen',
  dosage: 2,
  unit: 'mg',
  frequency: '1x/jour',
  method: 'pill',
  startDate: new Date(2026, 10, 1),
  isActive: true,
  stock: 10,
}

async function seed(overrides: Partial<Medication> = {}) {
  const id = (await addMedication({ ...base, ...overrides })) as number
  return (await db.medications.get(id)) as Medication
}

beforeEach(async () => {
  await db.medications.clear()
  await db.medicationLogs.clear()
})

describe('setDoseTaken', () => {
  it('creates a taken log for a dose that has none', async () => {
    const med = await seed()
    await setDoseTaken(med, new Date(2026, 10, 5), '09:00', 0, true)
    const logs = await db.medicationLogs.toArray()
    expect(logs).toHaveLength(1)
    expect(logs[0]).toMatchObject({ medicationId: med.id, taken: true, scheduledTime: '09:00' })
  })

  it('flips an existing log instead of adding a second one', async () => {
    const med = await seed()
    const day = new Date(2026, 10, 5)
    await setDoseTaken(med, day, '09:00', 0, true)
    await setDoseTaken(med, day, '09:00', 0, false)
    const logs = await db.medicationLogs.toArray()
    expect(logs).toHaveLength(1)
    expect(logs[0]?.taken).toBe(false)
  })
})

describe('validateMonth', () => {
  it('logs every due dose up to today and reports how many', async () => {
    const med = await seed()
    const added = await validateMonth(med, new Date(2026, 10, 1), new Date(2026, 10, 10, 12))
    expect(added).toBe(10)
    expect(await db.medicationLogs.count()).toBe(10)
  })

  it('does not duplicate doses already taken, and completes untaken ones', async () => {
    const med = await seed()
    await setDoseTaken(med, new Date(2026, 10, 2), '09:00', 0, true)
    await setDoseTaken(med, new Date(2026, 10, 3), '09:00', 0, false)
    const added = await validateMonth(med, new Date(2026, 10, 1), new Date(2026, 10, 4, 12))
    expect(added).toBe(3) // days 1, 3 (flipped) and 4
    expect(await db.medicationLogs.count()).toBe(4)
  })

  it('does nothing for a stopped treatment', async () => {
    const med = await seed({ isActive: false })
    expect(await validateMonth(med, new Date(2026, 10, 1), new Date(2026, 10, 10))).toBe(0)
  })

  it('never logs a day after today', async () => {
    const med = await seed()
    await validateMonth(med, new Date(2026, 10, 1), new Date(2026, 10, 3, 8))
    const days = (await db.medicationLogs.toArray()).map((l) => new Date(l.timestamp).getDate())
    expect(Math.max(...days)).toBe(3)
  })
})

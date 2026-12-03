import { describe, it, expect } from 'vitest'
import { dosesForDay, weekStrip, statusSentence, zonesFor, type DoseSlot } from './today'
import type { Medication, MedicationLog } from '../types'

const base = {
  type: 'estrogen',
  dosage: 1,
  unit: 'mg',
  method: 'pill',
  isActive: true,
  createdAt: new Date(2026, 0, 1),
  updatedAt: new Date(2026, 0, 1),
  startDate: new Date(2026, 0, 1),
} as const

function med(overrides: Partial<Medication>): Medication {
  return { ...base, id: 1, name: 'M', frequency: '1x/jour', ...overrides } as Medication
}

const wed = new Date(2026, 11, 2, 10, 0) // Wednesday 2 December 2026

describe('dosesForDay', () => {
  it('gives one slot for a simple pill and two for an advanced gel', () => {
    const meds = [
      med({ id: 1, name: 'Pill' }),
      med({
        id: 2,
        name: 'Gel',
        method: 'gel',
        schedulingMode: 'advanced',
        scheduledTimes: ['08:00', '20:00'],
      }),
    ]
    expect(dosesForDay(meds, [], wed)).toHaveLength(3)
  })

  it('leaves drafts out', () => {
    expect(dosesForDay([med({ draft: true })], [], wed)).toEqual([])
  })

  it('fills takenAt of the right slot from a taken log', () => {
    const gel = med({
      id: 2,
      method: 'gel',
      schedulingMode: 'advanced',
      scheduledTimes: ['08:00', '20:00'],
    })
    const log: MedicationLog = {
      id: 7,
      medicationId: 2,
      taken: true,
      timestamp: new Date(2026, 11, 2, 8, 12),
      doseIndex: 0,
    }
    const slots = dosesForDay([gel], [log], wed)
    expect(slots[0]).toMatchObject({ time: '08:00', logId: 7, takenAt: log.timestamp })
    expect(slots[1]?.takenAt).toBeUndefined()
  })

  it('ignores logs from other days and untaken logs', () => {
    const logs: MedicationLog[] = [
      { id: 1, medicationId: 1, taken: true, timestamp: new Date(2026, 11, 1, 9) },
      { id: 2, medicationId: 1, taken: false, timestamp: new Date(2026, 11, 2, 9) },
    ]
    expect(dosesForDay([med({})], logs, wed)[0]?.takenAt).toBeUndefined()
  })

  it('skips a medication not due that day', () => {
    const weekly = med({ frequency: '1x/semaine', startDate: new Date(2026, 11, 1) })
    expect(dosesForDay([weekly], [], wed)).toEqual([])
  })
})

describe('weekStrip', () => {
  it('gives seven days, Monday first, with today flagged', () => {
    const strip = weekStrip([med({})], [], wed)
    expect(strip).toHaveLength(7)
    expect(strip[0]?.date.getDay()).toBe(1)
    expect(strip.filter((d) => d.isToday)).toHaveLength(1)
    expect(strip[2]?.isToday).toBe(true)
    expect(strip[6]?.date.getDay()).toBe(0)
  })

  it('counts done against due per day', () => {
    const logs: MedicationLog[] = [
      { id: 1, medicationId: 1, taken: true, timestamp: new Date(2026, 11, 1, 9) },
    ]
    const strip = weekStrip([med({})], logs, wed)
    expect(strip[1]).toMatchObject({ done: 1, due: 1 })
    expect(strip[0]).toMatchObject({ done: 0, due: 1 })
  })
})

describe('statusSentence', () => {
  const slot = (taken: boolean): DoseSlot => ({
    medicationId: 1,
    takenAt: taken ? new Date() : undefined,
  })

  it('gives three different keys', () => {
    const none = statusSentence([])
    const some = statusSentence([slot(true), slot(false)])
    const all = statusSentence([slot(true), slot(true)])
    expect(new Set([none.key, some.key, all.key]).size).toBe(3)
    expect(some.params).toEqual({ done: 1, total: 2 })
  })
})

describe('zonesFor', () => {
  it('gives the six injection zones', () => {
    expect(zonesFor('injection')?.order).toHaveLength(6)
  })
  it('gives gel and patch zones', () => {
    expect(zonesFor('gel')?.order.length).toBeGreaterThan(0)
    expect(zonesFor('patch')?.order.length).toBeGreaterThan(0)
  })
  it('gives null for a pill', () => {
    expect(zonesFor('pill')).toBeNull()
  })
})

import { describe, it, expect } from 'vitest'
import { comparePair, measurementDeltas, treatmentDuration, measurementRows } from './progress'
import type { PhysicalProgress } from '../types'

const entry = (
  id: number,
  date: Date,
  extra: Partial<PhysicalProgress> = {}
): PhysicalProgress => ({
  id,
  date,
  createdAt: date,
  ...extra,
})

const now = new Date(2026, 11, 2)

describe('comparePair', () => {
  const entries = [
    entry(1, new Date(2025, 0, 10), { photos: ['a'] }),
    entry(2, new Date(2025, 11, 20), { photos: ['b'] }),
    entry(3, new Date(2026, 8, 20), { photos: ['c'] }),
    entry(4, new Date(2026, 10, 25), { photos: ['d'] }),
  ]

  it('over three months takes the entry closest to three months ago, and the last', () => {
    const { before, after } = comparePair(entries, '3m', now)
    expect(before?.id).toBe(3)
    expect(after?.id).toBe(4)
  })

  it('over a year takes the closest to one year ago', () => {
    expect(comparePair(entries, '1y', now).before?.id).toBe(2)
  })

  it('since the beginning takes the first entry', () => {
    expect(comparePair(entries, 'all', now).before?.id).toBe(1)
  })

  it('never pairs an entry with itself', () => {
    const only = [entry(1, new Date(2026, 10, 1))]
    expect(comparePair(only, 'all', now)).toEqual({ before: undefined, after: only[0] })
    expect(comparePair([], 'all', now)).toEqual({ before: undefined, after: undefined })
  })

  it('works whatever the order of the entries', () => {
    const shuffled = [entries[3]!, entries[0]!, entries[2]!, entries[1]!]
    expect(comparePair(shuffled, 'all', now).after?.id).toBe(4)
  })
})

describe('measurementDeltas', () => {
  it('keeps only measures present on both sides', () => {
    expect(
      measurementDeltas({ weight: 70, waist: 80, chest: 90 }, { weight: 68.5, waist: 82, hips: 95 })
    ).toEqual({ weight: -1.5, waist: 2 })
  })
  it('gives nothing when one side is missing', () => {
    expect(measurementDeltas(undefined, { weight: 60 })).toEqual({})
    expect(measurementDeltas({ weight: 60 }, undefined)).toEqual({})
  })
})

describe('treatmentDuration', () => {
  it('splits months into years and months', () => {
    expect(treatmentDuration(new Date(2025, 2, 2), now)).toEqual({ years: 1, months: 9 })
  })
  it('gives zero years under twelve months', () => {
    expect(treatmentDuration(new Date(2026, 5, 2), now)).toEqual({ years: 0, months: 6 })
  })
  it('is null without a start date or with one in the future', () => {
    expect(treatmentDuration(undefined, now)).toBeNull()
    expect(treatmentDuration(new Date(2027, 0, 1), now)).toBeNull()
  })
})

describe('measurementRows', () => {
  it('lists each measure present, oldest to latest, with the change since the first value', () => {
    const rows = measurementRows([
      entry(2, new Date(2026, 5, 1), { measurements: { weight: 66 } }),
      entry(1, new Date(2026, 0, 1), { measurements: { weight: 70, waist: 80 } }),
    ])
    expect(rows.map((r) => r.key)).toEqual(['weight', 'waist'])
    expect(rows[0]).toMatchObject({ key: 'weight', last: 66, delta: -4 })
    expect(rows[0]?.points.map((p) => p.y)).toEqual([70, 66])
    expect(rows[1]).toMatchObject({ key: 'waist', last: 80, delta: 0 })
  })
})

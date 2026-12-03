import { describe, it, expect } from 'vitest'
import { format } from 'date-fns'
import {
  treatmentTimeline,
  monthGrid,
  stockLabel,
  nextZoneSentence,
  timelineTickFormat,
} from './medications'
import type { Medication, MedicationLog, TreatmentChange } from '../types'

function med(overrides: Partial<Medication> = {}): Medication {
  return {
    id: 1,
    name: 'Estradiol',
    type: 'estrogen',
    dosage: 2,
    unit: 'mg',
    frequency: '1x/jour',
    method: 'pill',
    startDate: new Date(2026, 0, 1),
    isActive: true,
    createdAt: new Date(2026, 0, 1),
    updatedAt: new Date(2026, 0, 1),
    ...overrides,
  }
}

const change = (
  type: TreatmentChange['changeType'],
  date: Date,
  medicationId = 1
): TreatmentChange => ({
  medicationId,
  medicationName: 'Estradiol',
  changeType: type,
  date,
  createdAt: date,
})

const now = new Date(2026, 11, 2)

describe('treatmentTimeline', () => {
  it('marks a stopped treatment, with end equal to endDate', () => {
    const end = new Date(2026, 5, 1)
    const [bar] = treatmentTimeline([med({ isActive: false, endDate: end })], [], now)
    expect(bar).toMatchObject({ stopped: true, end })
  })

  it('uses the stop change as end when there is no endDate', () => {
    const stop = new Date(2026, 6, 1)
    const [bar] = treatmentTimeline([med({ isActive: false })], [change('stopped', stop)], now)
    expect(bar).toMatchObject({ stopped: true, end: stop })
  })

  it('keeps an active treatment open-ended', () => {
    const [bar] = treatmentTimeline([med()], [], now)
    expect(bar).toMatchObject({ stopped: false, end: null })
  })

  it('lists dose changes of that treatment only', () => {
    const d = new Date(2026, 3, 1)
    const [bar] = treatmentTimeline(
      [med()],
      [
        change('dosage_change', d),
        change('dosage_change', new Date(2026, 4, 1), 2),
        change('stopped', d),
      ],
      now
    )
    expect(bar?.doseChanges).toEqual([d])
  })

  it('sorts by start date', () => {
    const bars = treatmentTimeline(
      [
        med({ id: 1, startDate: new Date(2026, 5, 1) }),
        med({ id: 2, startDate: new Date(2026, 1, 1) }),
      ],
      [],
      now
    )
    expect(bars.map((b) => b.medicationId)).toEqual([2, 1])
  })
})

describe('monthGrid', () => {
  const december = new Date(2026, 11, 1)
  const log = (day: number, taken = true): MedicationLog => ({
    id: day,
    medicationId: 1,
    taken,
    timestamp: new Date(2026, 11, day, 9),
  })

  it('has one cell per day of the month', () => {
    expect(monthGrid(med(), [], december, now)).toHaveLength(31)
  })

  it('marks taken, missed and future days', () => {
    const grid = monthGrid(med(), [log(1)], december, now)
    expect(grid[0]?.state).toBe('taken')
    expect(grid[1]?.state).toBe('future') // 2 December is today: not missed yet
    expect(grid[10]?.state).toBe('future')
  })

  it('marks a due, past day without a log as missed', () => {
    const grid = monthGrid(med(), [], december, new Date(2026, 11, 10))
    expect(grid[2]?.state).toBe('missed')
  })

  it('does not count an untaken log as taken', () => {
    const grid = monthGrid(med(), [log(3, false)], december, new Date(2026, 11, 10))
    expect(grid[2]?.state).toBe('missed')
  })

  it('marks a day the treatment is not due as none', () => {
    const everyOther = med({ frequency: '1x/semaine', startDate: new Date(2026, 11, 1) })
    const grid = monthGrid(everyOther, [], december, new Date(2026, 11, 20))
    expect(grid[1]?.state).toBe('none')
    expect(grid[7]?.state).toBe('missed') // 8 December, one week after the start
  })

  it('marks days before the start as none', () => {
    const grid = monthGrid(
      med({ startDate: new Date(2026, 11, 5) }),
      [],
      december,
      new Date(2026, 11, 10)
    )
    expect(grid[0]?.state).toBe('none')
  })
})

describe('stockLabel', () => {
  it('is low under the alert', () => {
    expect(stockLabel(med({ stock: 3, stockAlert: 5 })).kind).toBe('low')
  })
  it('is ok above the alert, with days left', () => {
    expect(stockLabel(med({ stock: 30, stockAlert: 5 }))).toEqual({ kind: 'ok', days: 30 })
  })
  it('is none without tracked stock', () => {
    expect(stockLabel(med())).toEqual({ kind: 'none', days: null })
  })
  it('is stopped for an inactive treatment', () => {
    expect(stockLabel(med({ isActive: false, stock: 3 })).kind).toBe('stopped')
  })
})

describe('nextZoneSentence', () => {
  const order = ['a', 'b', 'c'] as never[]
  it('starts at the first zone without history', () => {
    expect(nextZoneSentence(order)).toEqual({ today: 'a', next: 'b' })
  })
  it('loops over the order', () => {
    expect(nextZoneSentence(order, 'c' as never)).toEqual({ today: 'a', next: 'b' })
    expect(nextZoneSentence(order, 'b' as never)).toEqual({ today: 'c', next: 'a' })
  })
})

describe('timelineTickFormat', () => {
  const day = 86_400_000
  it('donne le jour et le mois quand la période tient dans l’année', () => {
    expect(timelineTickFormat(30 * day)).toBe('d MMM')
    expect(timelineTickFormat(200 * day)).toBe('d MMM')
  })
  it('donne le mois et l’année quand la période dépasse un an', () => {
    expect(timelineTickFormat(400 * day)).toBe('MMM yyyy')
  })
  it('deux repères voisins ne portent jamais la même étiquette', () => {
    for (const days of [10, 30, 120, 364, 366, 900]) {
      const span = days * day
      const start = new Date(2026, 0, 3).getTime()
      const labels = [0, 0.25, 0.5, 0.75].map((f) =>
        format(new Date(start + span * f), timelineTickFormat(span))
      )
      expect(new Set(labels).size).toBe(4)
    }
  })
})

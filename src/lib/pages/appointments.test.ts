import { describe, it, expect } from 'vitest'
import { yearDots, splitUpcomingPast, rebookDraft, groupByMonth } from './appointments'
import type { Appointment } from '../types'

const appt = (overrides: Partial<Appointment> = {}): Appointment => ({
  id: 1,
  date: new Date(2026, 11, 10),
  type: 'endocrinologist',
  createdAt: new Date(2026, 0, 1),
  ...overrides,
})

const now = new Date(2026, 5, 15, 10, 0)

describe('yearDots', () => {
  it('gives twelve months', () => {
    expect(yearDots([], 2026, now)).toHaveLength(12)
  })

  it('counts upcoming and past per month, for that year only', () => {
    const dots = yearDots(
      [
        appt({ date: new Date(2026, 0, 5) }),
        appt({ date: new Date(2026, 0, 20) }),
        appt({ date: new Date(2026, 8, 3) }),
        appt({ date: new Date(2025, 8, 3) }),
      ],
      2026,
      now
    )
    expect(dots[0]).toEqual({ month: 0, upcoming: 0, past: 2 })
    expect(dots[8]).toEqual({ month: 8, upcoming: 1, past: 0 })
    expect(dots[3]).toEqual({ month: 3, upcoming: 0, past: 0 })
  })

  it('counts an appointment today at 23:00 as upcoming at 10:00', () => {
    const dots = yearDots([appt({ date: new Date(2026, 5, 15), time: '23:00' })], 2026, now)
    expect(dots[5]).toMatchObject({ upcoming: 1, past: 0 })
  })
})

describe('splitUpcomingPast', () => {
  it('respects the time of day', () => {
    const { upcoming, past } = splitUpcomingPast(
      [
        appt({ id: 1, date: new Date(2026, 5, 15), time: '23:00' }),
        appt({ id: 2, date: new Date(2026, 5, 15), time: '08:00' }),
      ],
      now
    )
    expect(upcoming.map((a) => a.id)).toEqual([1])
    expect(past.map((a) => a.id)).toEqual([2])
  })

  it('sorts upcoming soonest first and past latest first, same day by time', () => {
    const { upcoming, past } = splitUpcomingPast(
      [
        appt({ id: 1, date: new Date(2026, 6, 1) }),
        appt({ id: 2, date: new Date(2026, 5, 20) }),
        appt({ id: 3, date: new Date(2026, 4, 1), time: '09:00' }),
        appt({ id: 4, date: new Date(2026, 4, 1), time: '16:00' }),
        appt({ id: 5, date: new Date(2026, 2, 1) }),
      ],
      now
    )
    expect(upcoming.map((a) => a.id)).toEqual([2, 1])
    expect(past.map((a) => a.id)).toEqual([4, 3, 5])
  })
})

describe('groupByMonth', () => {
  it('keeps order and starts a group at each new month', () => {
    const groups = groupByMonth([
      appt({ id: 1, date: new Date(2026, 4, 20) }),
      appt({ id: 2, date: new Date(2026, 4, 2) }),
      appt({ id: 3, date: new Date(2026, 2, 9) }),
    ])
    expect(groups.map((g) => g.items.map((a) => a.id))).toEqual([[1, 2], [3]])
    expect(groups[0]?.month).toEqual(new Date(2026, 4, 1))
  })
})

describe('rebookDraft', () => {
  it('keeps type, practitioner, place and cost, nothing else', () => {
    const draft = rebookDraft(
      appt({
        practitionerId: 4,
        doctor: 'Dr X',
        location: 'Cabinet',
        cost: 25,
        notes: 'secret',
        prepNotes: [{ text: 'a', done: true }],
        reminderMinutes: 60,
        objectiveId: 2,
        time: '10:00',
      })
    )
    expect(draft).toEqual({
      type: 'endocrinologist',
      practitionerId: 4,
      doctor: 'Dr X',
      location: 'Cabinet',
      cost: 25,
    })
    expect(draft).not.toHaveProperty('date')
    expect(draft).not.toHaveProperty('notes')
    expect(draft).not.toHaveProperty('prepNotes')
  })
})

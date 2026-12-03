import { describe, it, expect } from 'vitest'
import { teamBubbles, practitionerCard, appointmentsTogether, matchesSearch } from './practitioners'
import type { Appointment, Practitioner } from '../types'

const practitioner = (overrides: Partial<Practitioner> = {}): Practitioner => ({
  id: 1,
  name: 'Dr Marie Curie',
  specialty: 'endocrinologist',
  lastUsed: new Date(2026, 0, 1),
  usageCount: 0,
  createdAt: new Date(2026, 0, 1),
  ...overrides,
})

describe('teamBubbles', () => {
  it('takes the initials of the name, ignoring the title', () => {
    const [bubble] = teamBubbles([practitioner()], new Map())
    expect(bubble?.initials).toBe('MC')
  })

  it('copes with a single word and with extra spaces', () => {
    const bubbles = teamBubbles(
      [practitioner({ id: 1, name: 'Labo' }), practitioner({ id: 2, name: '  Jean   Dupont ' })],
      new Map()
    )
    expect(bubbles.map((b) => b.initials)).toEqual(['L', 'JD'])
  })

  it('alternates the tint', () => {
    const bubbles = teamBubbles(
      [practitioner({ id: 1 }), practitioner({ id: 2 }), practitioner({ id: 3 })],
      new Map()
    )
    expect(bubbles.map((b) => b.tint)).toEqual(['b', 'p', 'b'])
  })

  it('grows with the number of appointments, within bounds', () => {
    const bubbles = teamBubbles(
      [practitioner({ id: 1 }), practitioner({ id: 2 }), practitioner({ id: 3 })],
      new Map([
        [2, 3],
        [3, 40],
      ])
    )
    const [none, some, lots] = bubbles.map((b) => b.size)
    expect(some!).toBeGreaterThan(none!)
    expect(lots!).toBeGreaterThanOrEqual(some!)
    expect(lots!).toBeLessThanOrEqual(120)
    expect(none!).toBeGreaterThanOrEqual(56)
  })

  it('skips a practitioner with no id', () => {
    expect(teamBubbles([practitioner({ id: undefined })], new Map())).toEqual([])
  })
})

describe('practitionerCard', () => {
  it('has name, specialty, phone and address, one per line', () => {
    const text = practitionerCard(
      practitioner({ phone: '01 23 45 67 89', location: '3 rue du Port, Caen' }),
      'Endocrinologue'
    )
    expect(text.split('\n')).toEqual([
      'Dr Marie Curie',
      'Endocrinologue',
      '01 23 45 67 89',
      '3 rue du Port, Caen',
    ])
  })

  it('leaves out absent fields without blank lines, and adds email and website', () => {
    const text = practitionerCard(
      practitioner({ email: 'a@b.fr', website: 'https://b.fr' }),
      'Endocrinologue'
    )
    expect(text).toBe('Dr Marie Curie\nEndocrinologue\na@b.fr\nhttps://b.fr')
    expect(text).not.toMatch(/\n\n/)
  })
})

describe('appointmentsTogether', () => {
  const now = new Date(2026, 5, 15, 10)
  const appt = (id: number, date: Date, extra: Partial<Appointment> = {}): Appointment => ({
    id,
    date,
    type: 'endocrinologist',
    practitionerId: 1,
    createdAt: date,
    ...extra,
  })

  it('counts, finds last and next, and sums the costs', () => {
    const result = appointmentsTogether(
      [
        appt(1, new Date(2026, 1, 1), { cost: 25 }),
        appt(2, new Date(2026, 4, 1), { cost: 30.5 }),
        appt(3, new Date(2026, 7, 1)),
        appt(4, new Date(2026, 9, 1), { cost: 10 }),
        appt(5, new Date(2026, 4, 1), { practitionerId: 2, cost: 999 }),
      ],
      1,
      now
    )
    expect(result.count).toBe(4)
    expect(result.last?.id).toBe(2)
    expect(result.next?.id).toBe(3)
    expect(result.cost).toBe(65.5)
  })

  it('has no last or next when there is none', () => {
    expect(appointmentsTogether([], 1, now)).toEqual({
      count: 0,
      last: undefined,
      next: undefined,
      cost: 0,
    })
  })
})

describe('matchesSearch', () => {
  it('ignores case and accents, looks at name and place', () => {
    const p = practitioner({ name: 'Dr Élise Noël', location: 'Cabinet du Port' })
    expect(matchesSearch(p, 'elise')).toBe(true)
    expect(matchesSearch(p, 'port')).toBe(true)
    expect(matchesSearch(p, 'xyz')).toBe(false)
    expect(matchesSearch(p, '')).toBe(true)
  })
})

import { describe, it, expect } from 'vitest'
import {
  moodSeries,
  chartMarkers,
  oneYearAgo,
  entryTitle,
  emptyDraft,
  entryToDraft,
  draftToFields,
  canKeep,
} from './journal'
import type { Appointment, JournalEntry, TreatmentChange } from '../types'

const entry = (overrides: Partial<JournalEntry> = {}): JournalEntry => ({
  id: 1,
  date: new Date(2026, 11, 1),
  tags: [],
  createdAt: new Date(2026, 11, 1),
  updatedAt: new Date(2026, 11, 1),
  ...overrides,
})

const end = new Date(2026, 11, 30, 12)

describe('moodSeries', () => {
  it('ignores entries without a mood', () => {
    expect(moodSeries([entry({ content: 'texte' })], end)).toEqual([])
  })

  it('keeps one point per day, averaging the moods of that day', () => {
    const points = moodSeries(
      [
        entry({ id: 1, mood: 2, date: new Date(2026, 11, 5, 8) }),
        entry({ id: 2, mood: 4, date: new Date(2026, 11, 5, 20) }),
        entry({ id: 3, mood: 5, date: new Date(2026, 11, 6) }),
      ],
      end
    )
    expect(points.map((p) => p.y)).toEqual([3, 5])
  })

  it('stays inside the window and includes private entries', () => {
    const points = moodSeries(
      [
        entry({ id: 1, mood: 3, date: new Date(2026, 9, 1) }), // too old
        entry({ id: 2, mood: 4, date: new Date(2026, 11, 20), isPrivate: true }),
      ],
      end
    )
    expect(points).toHaveLength(1)
    expect(points[0]?.y).toBe(4)
  })

  it('honours a custom number of days', () => {
    const entries = [entry({ mood: 3, date: new Date(2026, 11, 1) })]
    expect(moodSeries(entries, end, 7)).toEqual([])
    expect(moodSeries(entries, end, 60)).toHaveLength(1)
  })
})

describe('chartMarkers', () => {
  const appt = (date: Date): Appointment => ({
    id: 1,
    date,
    type: 'endocrinologist',
    createdAt: date,
  })
  const change = (date: Date): TreatmentChange => ({
    medicationId: 1,
    medicationName: 'Estradiol',
    changeType: 'dosage_change',
    date,
    createdAt: date,
  })
  const from = new Date(2026, 11, 1)
  const to = new Date(2026, 11, 31)

  it('keeps appointments and treatment changes inside the range, sorted', () => {
    const markers = chartMarkers(
      [appt(new Date(2026, 11, 20)), appt(new Date(2026, 5, 1))],
      [change(new Date(2026, 11, 10))],
      from,
      to
    )
    expect(markers.map((m) => m.x.getDate())).toEqual([10, 20])
    expect(markers[1]?.label).toBe('endocrinologist')
  })

  it('translates labels through the given function', () => {
    const [marker] = chartMarkers([appt(new Date(2026, 11, 20))], [], from, to, (k) => `<${k}>`)
    expect(marker?.label).toBe('<appointments.types.endocrinologist>')
  })
})

describe('oneYearAgo', () => {
  const today = new Date(2026, 11, 2)

  it('finds the entry of the same day last year', () => {
    const found = entry({ id: 7, content: 'Il y a un an', date: new Date(2025, 11, 2) })
    expect(oneYearAgo([entry({ content: 'x' }), found], today)).toBe(found)
  })

  it('accepts three days either side, takes the closest', () => {
    const near = entry({ id: 1, content: 'a', date: new Date(2025, 11, 3) })
    const far = entry({ id: 2, content: 'b', date: new Date(2025, 11, 5) })
    expect(oneYearAgo([far, near], today)).toBe(near)
    expect(oneYearAgo([entry({ content: 'c', date: new Date(2025, 11, 7) })], today)).toBeNull()
  })

  it('ignores private entries and entries with no text', () => {
    const entries = [
      entry({ id: 1, content: 'privé', date: new Date(2025, 11, 2), isPrivate: true }),
      entry({ id: 2, mood: 3, date: new Date(2025, 11, 2) }),
    ]
    expect(oneYearAgo(entries, today)).toBeNull()
  })
})

describe('entryTitle', () => {
  it('gives the text when there is one', () => {
    expect(entryTitle(entry({ content: 'Bonjour', mood: 4 }))).toEqual({
      kind: 'text',
      text: 'Bonjour',
    })
  })
  it('gives the mood for a mood-only entry', () => {
    expect(entryTitle(entry({ mood: 4 }))).toEqual({ kind: 'mood', mood: 4 })
    expect(entryTitle(entry({ content: '', mood: 2 }))).toEqual({ kind: 'mood', mood: 2 })
  })
})

describe('entryTitle, entrée vide', () => {
  it('rend « empty » quand il n’y a ni texte ni humeur', () => {
    expect(entryTitle(entry({ tags: ['fatigue'] }))).toEqual({ kind: 'empty' })
  })
})

describe('drafts', () => {
  it('starts empty on the given day', () => {
    const draft = emptyDraft(new Date(2026, 11, 2))
    expect(draft).toMatchObject({
      content: '',
      tags: [],
      effects: '',
      day: '2026-12-02',
      isPrivate: false,
    })
    expect(draft.mood).toBeUndefined()
  })

  it('cannot be kept without a mood or some text', () => {
    const draft = emptyDraft(new Date(2026, 11, 2))
    expect(canKeep(draft)).toBe(false)
    expect(canKeep({ ...draft, content: '   ' })).toBe(false)
    expect(canKeep({ ...draft, mood: 3 })).toBe(true)
    expect(canKeep({ ...draft, content: 'un mot' })).toBe(true)
  })

  it('round-trips an entry, splitting side effects on commas', () => {
    const e = entry({
      content: 'texte',
      mood: 4,
      energyLevel: 2,
      sleepQuality: 5,
      tags: ['amis'],
      sideEffects: ['fatigue', 'nausées'],
      isPrivate: true,
    })
    const draft = entryToDraft(e)
    expect(draft.effects).toBe('fatigue, nausées')
    const fields = draftToFields({ ...draft, effects: ' fatigue ,, nausées , ' })
    expect(fields).toMatchObject({
      content: 'texte',
      mood: 4,
      energyLevel: 2,
      sleepQuality: 5,
      tags: ['amis'],
      sideEffects: ['fatigue', 'nausées'],
      isPrivate: true,
    })
    expect(fields.date).toEqual(new Date(2026, 11, 1))
  })

  it('leaves out empty content and empty side effects', () => {
    const fields = draftToFields({ ...emptyDraft(new Date(2026, 11, 2)), mood: 3 })
    expect(fields.content).toBeUndefined()
    expect(fields.sideEffects).toBeUndefined()
  })
})

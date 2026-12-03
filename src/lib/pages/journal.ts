import { startOfDay, subDays, differenceInCalendarDays } from 'date-fns'
import { getAppointmentDateTime } from '../utils'
import { toDateInput, fromDateInput } from '../date-input'
import type { Point } from '../charts/scale'
import type { Appointment, JournalEntry, MoodLevel, TreatmentChange } from '../types'

/** One point per day: the average mood of that day's entries, private ones included (local view). */
export function moodSeries(entries: JournalEntry[], end: Date, days = 30): Point[] {
  const from = startOfDay(subDays(end, days)).getTime()
  const perDay = new Map<number, number[]>()
  for (const e of entries) {
    if (!e.mood) continue
    const day = startOfDay(new Date(e.date))
    if (day.getTime() < from || day.getTime() > end.getTime()) continue
    perDay.set(day.getTime(), [...(perDay.get(day.getTime()) ?? []), e.mood])
  }
  return [...perDay.entries()]
    .sort(([a], [b]) => a - b)
    .map(([time, moods]) => ({
      x: new Date(time),
      y: moods.reduce((s, m) => s + m, 0) / moods.length,
    }))
}

/** Appointments and treatment changes inside the range, as dotted chart markers. */
export function chartMarkers(
  appts: Appointment[],
  changes: TreatmentChange[],
  from: Date,
  to: Date,
  t: (path: string) => string = (path) => path.split('.').pop() ?? path
): { x: Date; label: string }[] {
  const inRange = (d: Date) => d >= from && d <= to
  return [
    ...appts
      .map((a) => ({ x: getAppointmentDateTime(a), label: t(`appointments.types.${a.type}`) }))
      .filter((m) => inRange(m.x)),
    ...changes
      .map((c) => ({
        x: new Date(c.date),
        label: `${c.medicationName}, ${t(`objectives.changeTypes.${c.changeType}`)}`,
      }))
      .filter((m) => inRange(m.x)),
  ].sort((a, b) => a.x.getTime() - b.x.getTime())
}

/** The written, non-private entry closest to today's date a year ago, within three days. */
export function oneYearAgo(entries: JournalEntry[], today: Date): JournalEntry | null {
  const target = new Date(today.getFullYear() - 1, today.getMonth(), today.getDate())
  let best: { entry: JournalEntry; gap: number } | null = null
  for (const e of entries) {
    if (e.isPrivate || !e.content) continue
    const gap = Math.abs(differenceInCalendarDays(new Date(e.date), target))
    if (gap <= 3 && (!best || gap < best.gap)) best = { entry: e, gap }
  }
  return best?.entry ?? null
}

export function entryTitle(e: JournalEntry): {
  kind: 'text' | 'mood' | 'empty'
  text?: string
  mood?: MoodLevel
} {
  if (e.content) return { kind: 'text', text: e.content }
  if (e.mood === undefined) return { kind: 'empty' }
  return { kind: 'mood', mood: e.mood }
}

/** What the composer and the edit panel hold while typing. Dates are `yyyy-mm-dd`, side effects one comma list. */
export interface EntryDraft {
  mood?: MoodLevel
  content: string
  energy?: MoodLevel
  sleep?: MoodLevel
  tags: string[]
  effects: string
  day: string
  isPrivate: boolean
}

export function emptyDraft(day: Date): EntryDraft {
  return { content: '', tags: [], effects: '', day: toDateInput(day), isPrivate: false }
}

export function entryToDraft(e: JournalEntry): EntryDraft {
  return {
    mood: e.mood,
    content: e.content ?? '',
    energy: e.energyLevel,
    sleep: e.sleepQuality,
    tags: [...e.tags],
    effects: (e.sideEffects ?? []).join(', '),
    day: toDateInput(new Date(e.date)),
    isPrivate: e.isPrivate ?? false,
  }
}

/** A mood alone is enough; so is a few words. */
export function canKeep(d: EntryDraft): boolean {
  return d.mood !== undefined || d.content.trim() !== ''
}

export function draftToFields(d: EntryDraft): Omit<JournalEntry, 'id' | 'createdAt' | 'updatedAt'> {
  const effects = d.effects
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)
  const content = d.content.trim()
  return {
    date: fromDateInput(d.day),
    ...(content ? { content } : {}),
    ...(d.mood !== undefined ? { mood: d.mood } : {}),
    ...(d.energy !== undefined ? { energyLevel: d.energy } : {}),
    ...(d.sleep !== undefined ? { sleepQuality: d.sleep } : {}),
    tags: [...d.tags],
    ...(effects.length > 0 ? { sideEffects: effects } : {}),
    isPrivate: d.isPrivate,
  }
}

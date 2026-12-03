import { getAppointmentDateTime, fuzzySearch } from '../utils'
import type { Appointment, Practitioner } from '../types'

const TITLES = new Set(['dr', 'dr.', 'docteur', 'pr', 'pr.', 'professeur', 'mme', 'm.', 'mx'])
const MIN = 56
const MAX = 120

/** Initials of the first and last word of the name, ignoring a title. */
function initialsOf(name: string): string {
  const words = name
    .split(/\s+/)
    .filter(Boolean)
    .filter((w, i, all) => !(i === 0 && all.length > 1 && TITLES.has(w.toLowerCase())))
  const letters = [words[0], words.length > 1 ? words[words.length - 1] : undefined]
  return letters
    .filter((w): w is string => Boolean(w))
    .map((w) => w[0]!.toUpperCase())
    .join('')
}

/** One bubble per practitioner, bigger with more appointments, tints alternating blue and pink. */
export function teamBubbles(
  practitioners: Practitioner[],
  counts: Map<number, number>
): { id: number; initials: string; size: number; tint: 'b' | 'p' }[] {
  return practitioners
    .filter((p): p is Practitioner & { id: number } => p.id !== undefined)
    .map((p, index) => {
      const count = counts.get(p.id) ?? 0
      return {
        id: p.id,
        initials: initialsOf(p.name),
        size: Math.min(MAX, MIN + Math.round(Math.sqrt(count) * 12)),
        tint: index % 2 === 0 ? ('b' as const) : ('p' as const),
      }
    })
}

/** Plain text for the clipboard: only the lines that have something in them. */
export function practitionerCard(p: Practitioner, specialtyLabel: string): string {
  return [p.name, specialtyLabel, p.phone, p.location, p.email, p.website]
    .filter((line): line is string => Boolean(line && line.trim()))
    .join('\n')
}

export function appointmentsTogether(
  appts: Appointment[],
  practitionerId: number,
  now: Date
): { count: number; last?: Appointment; next?: Appointment; cost: number } {
  const mine = appts
    .filter((a) => a.practitionerId === practitionerId)
    .sort((a, b) => getAppointmentDateTime(a).getTime() - getAppointmentDateTime(b).getTime())
  const past = mine.filter((a) => getAppointmentDateTime(a) < now)
  const upcoming = mine.filter((a) => getAppointmentDateTime(a) >= now)
  const cost = Math.round(mine.reduce((sum, a) => sum + (a.cost ?? 0), 0) * 100) / 100
  return { count: mine.length, last: past[past.length - 1], next: upcoming[0], cost }
}

export function matchesSearch(p: Practitioner, query: string): boolean {
  const q = query.trim()
  return q === '' || fuzzySearch(p.name, q) || fuzzySearch(p.location ?? '', q)
}

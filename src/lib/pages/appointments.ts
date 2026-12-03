import { getAppointmentDateTime } from '../utils'
import type { Appointment } from '../types'

const at = (a: Appointment) => getAppointmentDateTime(a).getTime()

/** One entry per month of `year`: how many appointments are still to come and how many are done. */
export function yearDots(
  appts: Appointment[],
  year: number,
  now: Date
): { month: number; upcoming: number; past: number }[] {
  const dots = Array.from({ length: 12 }, (_, month) => ({ month, upcoming: 0, past: 0 }))
  for (const a of appts) {
    const date = new Date(a.date)
    if (date.getFullYear() !== year) continue
    const dot = dots[date.getMonth()]!
    if (at(a) >= now.getTime()) dot.upcoming += 1
    else dot.past += 1
  }
  return dots
}

/** Upcoming: soonest first. Past: latest first. The time of day counts. */
export function splitUpcomingPast(
  appts: Appointment[],
  now: Date
): { upcoming: Appointment[]; past: Appointment[] } {
  const upcoming = appts.filter((a) => at(a) >= now.getTime()).sort((a, b) => at(a) - at(b))
  const past = appts.filter((a) => at(a) < now.getTime()).sort((a, b) => at(b) - at(a))
  return { upcoming, past }
}

/** Consecutive appointments of the same month, in the order given. */
export function groupByMonth(appts: Appointment[]): { month: Date; items: Appointment[] }[] {
  const groups: { month: Date; items: Appointment[] }[] = []
  for (const a of appts) {
    const d = new Date(a.date)
    const last = groups[groups.length - 1]
    if (
      last &&
      last.month.getFullYear() === d.getFullYear() &&
      last.month.getMonth() === d.getMonth()
    )
      last.items.push(a)
    else groups.push({ month: new Date(d.getFullYear(), d.getMonth(), 1), items: [a] })
  }
  return groups
}

/** What "Reprendre rendez-vous" pre-fills: who, where, what kind, cost. Never the date or notes. */
export function rebookDraft(a: Appointment): Partial<Appointment> {
  return {
    type: a.type,
    ...(a.practitionerId !== undefined ? { practitionerId: a.practitionerId } : {}),
    ...(a.doctor ? { doctor: a.doctor } : {}),
    ...(a.location ? { location: a.location } : {}),
    ...(a.cost !== undefined ? { cost: a.cost } : {}),
  }
}

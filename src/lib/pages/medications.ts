import { shouldTakeMedicationOnDate, estimateStockDaysRemaining } from '../notifications'
import { getNextApplicationZone } from '../utils'
import type { ApplicationZone, Medication, MedicationLog, TreatmentChange } from '../types'

/** Axis labels: day and month on a span within a year, month and year beyond (else ticks repeat). */
export function timelineTickFormat(spanMs: number): string {
  return spanMs > 365 * 86_400_000 ? 'MMM yyyy' : 'd MMM'
}

export interface TimelineBar {
  medicationId: number
  name: string
  start: Date
  end: Date | null
  stopped: boolean
  doseChanges: Date[]
}

/** One bar per treatment since its start. A stopped one ends at endDate, else at its stop change. */
export function treatmentTimeline(
  meds: Medication[],
  changes: TreatmentChange[],
  now: Date
): TimelineBar[] {
  return meds
    .filter((m): m is Medication & { id: number } => m.id !== undefined)
    .map((m) => {
      const own = changes.filter((c) => c.medicationId === m.id)
      const stop = own
        .filter((c) => c.changeType === 'stopped')
        .map((c) => new Date(c.date))
        .sort((a, b) => b.getTime() - a.getTime())[0]
      const endDate = m.endDate ? new Date(m.endDate) : null
      const stopped = !m.isActive || (endDate !== null && endDate < now)
      return {
        medicationId: m.id,
        name: m.name,
        start: new Date(m.startDate),
        end: endDate ?? (stopped ? (stop ?? null) : null),
        stopped,
        doseChanges: own
          .filter((c) => c.changeType === 'dosage_change')
          .map((c) => new Date(c.date))
          .sort((a, b) => a.getTime() - b.getTime()),
      }
    })
    .sort((a, b) => a.start.getTime() - b.start.getTime())
}

export type DayState = 'taken' | 'missed' | 'none' | 'future'

const sameDay = (a: Date, b: Date) =>
  a.getFullYear() === b.getFullYear() &&
  a.getMonth() === b.getMonth() &&
  a.getDate() === b.getDate()

/** Every day of `month`: taken, missed (due, past, no taken log), none (not due) or future. */
export function monthGrid(
  med: Medication,
  logs: MedicationLog[],
  month: Date,
  now: Date = new Date()
): { date: Date; state: DayState }[] {
  const count = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate()
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  return Array.from({ length: count }, (_, i) => {
    const date = new Date(month.getFullYear(), month.getMonth(), i + 1)
    const taken = logs.some(
      (l) => l.medicationId === med.id && l.taken && sameDay(new Date(l.timestamp), date)
    )
    let state: DayState
    if (taken) state = 'taken'
    else if (!shouldTakeMedicationOnDate(med, date)) state = 'none'
    else state = date >= todayStart ? 'future' : 'missed'
    return { date, state }
  })
}

export function stockLabel(med: Medication): {
  kind: 'ok' | 'low' | 'stopped' | 'none'
  days: number | null
} {
  if (!med.isActive) return { kind: 'stopped', days: null }
  if (med.stock === undefined) return { kind: 'none', days: null }
  const days = estimateStockDaysRemaining(med)
  const low = med.stockAlert !== undefined && med.stock <= med.stockAlert
  return { kind: low ? 'low' : 'ok', days }
}

/** The zone for today (the one after the last used) and the one after that. */
export function nextZoneSentence(
  order: ApplicationZone[],
  last?: ApplicationZone
): { today: ApplicationZone; next: ApplicationZone } {
  const today = getNextApplicationZone(order, last)
  return { today, next: getNextApplicationZone(order, today) }
}

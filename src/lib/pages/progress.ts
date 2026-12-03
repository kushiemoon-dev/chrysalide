import { differenceInCalendarMonths } from 'date-fns'
import { MEASUREMENT_KEYS } from '../components/progress/measurements'
import type { Point } from '../charts/scale'
import type { Measurements, PhysicalProgress } from '../types'

export type Period = '3m' | '1y' | 'all'

const time = (e: PhysicalProgress) => new Date(e.date).getTime()

/** Before and after for the comparator: the last entry, and the one closest to the period start. */
export function comparePair(
  entries: PhysicalProgress[],
  period: Period,
  now: Date
): { before?: PhysicalProgress; after?: PhysicalProgress } {
  const sorted = [...entries].sort((a, b) => time(a) - time(b))
  const after = sorted[sorted.length - 1]
  const rest = sorted.slice(0, -1)
  if (!after || rest.length === 0) return { before: undefined, after }
  if (period === 'all') return { before: rest[0], after }

  const target = new Date(now)
  if (period === '3m') target.setMonth(target.getMonth() - 3)
  else target.setFullYear(target.getFullYear() - 1)
  const before = rest.reduce((best, e) =>
    Math.abs(time(e) - target.getTime()) < Math.abs(time(best) - target.getTime()) ? e : best
  )
  return { before, after }
}

/** Change per measure, only for those recorded on both sides. */
export function measurementDeltas(
  before?: Measurements,
  after?: Measurements
): Partial<Record<keyof Measurements, number>> {
  const deltas: Partial<Record<keyof Measurements, number>> = {}
  if (!before || !after) return deltas
  for (const key of MEASUREMENT_KEYS) {
    const a = before[key]
    const b = after[key]
    if (a !== undefined && b !== undefined) deltas[key] = Math.round((b - a) * 100) / 100
  }
  return deltas
}

export function treatmentDuration(
  start: Date | undefined,
  now: Date
): { years: number; months: number } | null {
  if (!start) return null
  const total = differenceInCalendarMonths(now, new Date(start))
  if (total < 0) return null
  return { years: Math.floor(total / 12), months: total % 12 }
}

/** One row per measure ever recorded: its points oldest first, the latest value and the change since the first. */
export function measurementRows(
  entries: PhysicalProgress[]
): { key: keyof Measurements; points: Point[]; last: number; delta: number }[] {
  const sorted = [...entries].sort((a, b) => time(a) - time(b))
  return MEASUREMENT_KEYS.flatMap((key) => {
    const points = sorted.flatMap((e) => {
      const y = e.measurements?.[key]
      return y === undefined ? [] : [{ x: new Date(e.date), y }]
    })
    if (points.length === 0) return []
    const last = points[points.length - 1]!.y
    return [{ key, points, last, delta: Math.round((last - points[0]!.y) * 100) / 100 }]
  })
}

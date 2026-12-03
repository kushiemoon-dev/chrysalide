import { REFERENCE_RANGES } from '../constants'
import type { RangeContext } from '../profile'
import type { BloodMarker } from '../types'

export type Reading = 'in' | 'above' | 'below'

export interface Band {
  min: number
  max: number
}

/** Where a value stands against its target. Bounds count as in range. */
export function readValue(value: number, range: Band | null): Reading | null {
  if (!range) return null
  if (value > range.max) return 'above'
  if (value < range.min) return 'below'
  return 'in'
}

/** The target for a marker in a context, from REFERENCE_RANGES only. */
export function rangeFor(marker: BloodMarker, context: RangeContext): Band | null {
  if (!context) return null
  const found = REFERENCE_RANGES.find((r) => r.marker === marker && r.context === context)
  return found ? { min: found.min, max: found.max } : null
}

export function summarizeReadings(
  results: { marker: BloodMarker; value: number }[],
  context: RangeContext
): {
  inRange: number
  total: number
  watch: { marker: BloodMarker; reading: Reading }[]
} {
  let inRange = 0
  let total = 0
  const watch: { marker: BloodMarker; reading: Reading }[] = []
  for (const { marker, value } of results) {
    const reading = readValue(value, rangeFor(marker, context))
    if (!reading) continue
    total += 1
    if (reading === 'in') inRange += 1
    else watch.push({ marker, reading })
  }
  return { inRange, total, watch }
}

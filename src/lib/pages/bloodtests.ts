import { REFERENCE_RANGES, convertToCanonicalUnit } from '../constants'
import { readValue, summarizeReadings, type Reading } from '../charts/range'
import type { Point } from '../charts/scale'
import type { FieldErrors } from '../components/kit/form-errors'
import type { RangeContext } from '../profile'
import type { BloodMarker, BloodTest } from '../types'

/** The target of a marker for a path, with its unit. No path, no target. */
export function rangeFor(
  marker: BloodMarker,
  context: RangeContext
): { min: number; max: number; unit: string } | null {
  if (!context) return null
  const found = REFERENCE_RANGES.find((r) => r.marker === marker && r.context === context)
  return found ? { min: found.min, max: found.max, unit: found.unit } : null
}

/** Every value of one marker, oldest first. */
export function markerHistory(tests: BloodTest[], marker: BloodMarker): Point[] {
  return tests
    .flatMap((t) => {
      const result = t.results.find((r) => r.marker === marker)
      return result ? [{ x: new Date(t.date), y: result.value }] : []
    })
    .sort((a, b) => a.x.getTime() - b.x.getTime())
}

/** Error keys per field. `results` fails until at least one line holds a number. */
export function validateBloodTest(input: {
  date?: string
  results: { marker: BloodMarker; value: string }[]
}): FieldErrors {
  const errors: FieldErrors = {}
  if (!input.date) errors.date = 'bloods.errors.date'
  const hasNumber = input.results.some((r) => {
    const text = String(r.value ?? '').trim()
    return text !== '' && Number.isFinite(Number(text))
  })
  if (!hasNumber) errors.results = 'bloods.errors.results'
  return errors
}

/** Reading of a value being typed, in the unit chosen on the line. */
export function liveReading(
  marker: BloodMarker,
  raw: string,
  unit: string,
  context: RangeContext
): Reading | null {
  const text = String(raw ?? '').trim()
  if (text === '' || !Number.isFinite(Number(text))) return null
  const range = rangeFor(marker, context)
  return readValue(convertToCanonicalUnit(marker, Number(text), unit), range)
}

/** "3 of 4 in target, watch: prolactin". Null when nothing in the test has a target. */
export function verdictOf(
  test: BloodTest,
  context: RangeContext
): ReturnType<typeof summarizeReadings> | null {
  const summary = summarizeReadings(test.results, context)
  return summary.total === 0 ? null : summary
}

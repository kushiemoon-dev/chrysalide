import type { FieldErrors } from '../components/kit/form-errors'
import type { AdministrationMethod, Medication, SchedulingMode } from '../types'

export interface MedicationInput {
  name: string
  dosage: string
  frequency: string
  method: AdministrationMethod
  startDate: string
  endDate?: string
  schedulingMode: SchedulingMode
  scheduledTimes: string[]
  stock: string
  stockAlert: string
  boxSize: string
}

// Number inputs bind numbers, not strings, once something is typed
const text = (value: unknown) => String(value ?? '').trim()
const positive = (value: unknown) => text(value) !== '' && Number(value) > 0
const nonNegative = (value: unknown) => text(value) === '' || Number(value) >= 0

/** Field name to i18n key of the error shown under that field. Empty when valid. */
export function validateMedication(input: MedicationInput): FieldErrors {
  const errors: FieldErrors = {}
  if (!input.name.trim()) errors.name = 'meds.errors.name'
  if (!positive(input.dosage)) errors.dosage = 'meds.errors.dosage'
  if (!input.startDate) errors.startDate = 'meds.errors.startDate'
  if (input.endDate && input.startDate && input.endDate < input.startDate)
    errors.endDate = 'meds.errors.endDate'
  if (
    input.schedulingMode === 'advanced' &&
    (input.scheduledTimes.length === 0 || input.scheduledTimes.some((t) => !t))
  )
    errors.scheduledTimes = 'meds.errors.times'
  if (!nonNegative(input.stock)) errors.stock = 'meds.errors.number'
  if (!nonNegative(input.stockAlert)) errors.stockAlert = 'meds.errors.number'
  if (text(input.boxSize) !== '' && !positive(input.boxSize)) errors.boxSize = 'meds.errors.number'
  return errors
}

/** A draft leaves the draft state once it has a dose, a frequency, a method and a start date. */
export function isDraftComplete(m: Partial<Medication>): boolean {
  return Boolean(m.dosage && m.dosage > 0 && m.frequency && m.method && m.startDate)
}

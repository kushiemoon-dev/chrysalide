import type { Measurements } from '#lib/types.ts'

export const MEASUREMENT_KEYS = [
  'weight',
  'height',
  'chest',
  'underbust',
  'waist',
  'hips',
  'shoulders',
] as const satisfies readonly (keyof Measurements)[]

export const MEASUREMENT_UNITS: Record<keyof Measurements, string> = {
  weight: 'kg',
  height: 'cm',
  chest: 'cm',
  underbust: 'cm',
  waist: 'cm',
  hips: 'cm',
  shoulders: 'cm',
}

export const MEASUREMENT_LABEL_KEY: Record<keyof Measurements, string> = {
  weight: 'progress.measurements.weight',
  height: 'progress.measurements.height',
  chest: 'progress.measurements.chest',
  underbust: 'progress.measurements.underChest',
  waist: 'progress.waistLabel',
  hips: 'progress.measurements.hips',
  shoulders: 'progress.measurements.shoulders',
}

export const MEASUREMENT_FIELD_KEY: Record<keyof Measurements, string> = {
  weight: 'progress.new.weightField',
  height: 'progress.new.heightField',
  chest: 'progress.new.chestField',
  underbust: 'progress.new.underChestField',
  waist: 'progress.new.waistField',
  hips: 'progress.new.hipsField',
  shoulders: 'progress.new.shouldersField',
}

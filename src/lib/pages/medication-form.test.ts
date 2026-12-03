import { describe, it, expect } from 'vitest'
import { validateMedication, isDraftComplete, type MedicationInput } from './medication-form'

const valid: MedicationInput = {
  name: 'Estradiol',
  dosage: '2',
  frequency: '1x/jour',
  method: 'pill',
  startDate: '2026-12-01',
  schedulingMode: 'simple',
  scheduledTimes: ['09:00'],
  stock: '',
  stockAlert: '',
  boxSize: '',
}

describe('validateMedication', () => {
  it('accepts a complete form', () => {
    expect(validateMedication(valid)).toEqual({})
  })

  it('asks for a name', () => {
    expect(validateMedication({ ...valid, name: '  ' })).toHaveProperty('name')
  })

  it('refuses a missing, zero or negative dose', () => {
    for (const dosage of ['', '0', '-1', 'abc']) {
      expect(validateMedication({ ...valid, dosage }), dosage).toHaveProperty('dosage')
    }
  })

  it('asks for a start date', () => {
    expect(validateMedication({ ...valid, startDate: '' })).toHaveProperty('startDate')
  })

  it('refuses an end date before the start date', () => {
    expect(validateMedication({ ...valid, endDate: '2026-11-01' })).toHaveProperty('endDate')
    expect(validateMedication({ ...valid, endDate: '2026-12-01' })).toEqual({})
  })

  it('needs a time in advanced mode, and no empty time', () => {
    const advanced = { ...valid, schedulingMode: 'advanced' as const }
    expect(validateMedication({ ...advanced, scheduledTimes: [] })).toHaveProperty('scheduledTimes')
    expect(validateMedication({ ...advanced, scheduledTimes: [''] })).toHaveProperty(
      'scheduledTimes'
    )
    expect(validateMedication({ ...advanced, scheduledTimes: ['08:00', '20:00'] })).toEqual({})
  })

  it('ignores times in simple mode', () => {
    expect(validateMedication({ ...valid, scheduledTimes: [] })).toEqual({})
  })

  it('refuses a negative stock, alert or box size, accepts empty and zero stock', () => {
    expect(validateMedication({ ...valid, stock: '-2' })).toHaveProperty('stock')
    expect(validateMedication({ ...valid, stockAlert: 'x' })).toHaveProperty('stockAlert')
    expect(validateMedication({ ...valid, boxSize: '0' })).toHaveProperty('boxSize')
    expect(validateMedication({ ...valid, stock: '0' })).toEqual({})
  })
})

describe('number inputs', () => {
  it('copes with the numbers a bound <input type="number"> yields', () => {
    const typed = { ...valid, dosage: 2, stock: 10, stockAlert: 0, boxSize: 30 } as unknown
    expect(validateMedication(typed as MedicationInput)).toEqual({})
    const bad = { ...valid, dosage: 0 } as unknown
    expect(validateMedication(bad as MedicationInput)).toHaveProperty('dosage')
  })
})

describe('isDraftComplete', () => {
  const full = { dosage: 2, frequency: '1x/jour', method: 'pill' as const, startDate: new Date() }
  it('is true with dose, frequency, method and start date', () => {
    expect(isDraftComplete(full)).toBe(true)
  })
  it('is false when any of the four is missing or empty', () => {
    expect(isDraftComplete({ ...full, frequency: '' })).toBe(false)
    expect(isDraftComplete({ ...full, dosage: 0 })).toBe(false)
    expect(isDraftComplete({ ...full, method: undefined })).toBe(false)
    expect(isDraftComplete({ ...full, startDate: undefined })).toBe(false)
  })
})

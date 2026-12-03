import { describe, it, expect } from 'vitest'
import { markerHistory, rangeFor, validateBloodTest, liveReading, verdictOf } from './bloodtests'
import { REFERENCE_RANGES } from '../constants'
import type { BloodTest } from '../types'

const test = (date: Date, results: BloodTest['results'], id = 1): BloodTest => ({
  id,
  date,
  results,
  createdAt: date,
})

describe('rangeFor', () => {
  it('is null without a context', () => {
    expect(rangeFor('estradiol', null)).toBeNull()
  })
  it('gives the REFERENCE_RANGES entry with its unit', () => {
    const range = REFERENCE_RANGES.find(
      (r) => r.marker === 'estradiol' && r.context === 'feminizing'
    )!
    expect(rangeFor('estradiol', 'feminizing')).toEqual({
      min: range.min,
      max: range.max,
      unit: range.unit,
    })
  })
  it('is null for a marker with no target in that context', () => {
    expect(rangeFor('shbg', 'feminizing')).toBeNull()
  })
})

describe('markerHistory', () => {
  it('sorts by date and keeps only tests that have the marker', () => {
    const points = markerHistory(
      [
        test(new Date(2026, 5, 1), [{ marker: 'estradiol', value: 120, unit: 'pg/mL' }], 1),
        test(new Date(2026, 1, 1), [{ marker: 'estradiol', value: 80, unit: 'pg/mL' }], 2),
        test(new Date(2026, 3, 1), [{ marker: 'lh', value: 3, unit: 'UI/L' }], 3),
      ],
      'estradiol'
    )
    expect(points.map((p) => p.y)).toEqual([80, 120])
    expect(points[0]?.x).toEqual(new Date(2026, 1, 1))
  })
})

describe('validateBloodTest', () => {
  it('asks for a date and at least one result', () => {
    expect(validateBloodTest({ results: [] })).toEqual({
      date: 'bloods.errors.date',
      results: 'bloods.errors.results',
    })
  })
  it('ignores empty and non-numeric result lines', () => {
    const errors = validateBloodTest({
      date: '2026-12-01',
      results: [
        { marker: 'estradiol', value: '' },
        { marker: 'lh', value: 'abc' },
      ],
    })
    expect(errors).toEqual({ results: 'bloods.errors.results' })
  })
  it('accepts a date and one number', () => {
    expect(
      validateBloodTest({ date: '2026-12-01', results: [{ marker: 'estradiol', value: '142' }] })
    ).toEqual({})
  })
})

describe('liveReading', () => {
  it('reads a value against the target of the path', () => {
    expect(liveReading('estradiol', '142', 'pg/mL', 'feminizing')).toBe('in')
    expect(liveReading('estradiol', '250', 'pg/mL', 'feminizing')).toBe('above')
    expect(liveReading('estradiol', '50', 'pg/mL', 'feminizing')).toBe('below')
  })
  it('converts the unit first', () => {
    // 142 pg/mL is about 521 pmol/L
    expect(liveReading('estradiol', '521', 'pmol/L', 'feminizing')).toBe('in')
  })
  it('is null with no value, an invalid value or no context', () => {
    expect(liveReading('estradiol', '', 'pg/mL', 'feminizing')).toBeNull()
    expect(liveReading('estradiol', 'abc', 'pg/mL', 'feminizing')).toBeNull()
    expect(liveReading('estradiol', '142', 'pg/mL', null)).toBeNull()
  })
})

describe('verdictOf', () => {
  const bt = test(new Date(2026, 11, 1), [
    { marker: 'estradiol', value: 142, unit: 'pg/mL' },
    { marker: 'testosterone', value: 0.3, unit: 'ng/mL' },
    { marker: 'prolactin', value: 40, unit: 'µg/L' },
    { marker: 'shbg', value: 50, unit: 'nmol/L' },
  ])
  it('counts the results in target and lists those to watch', () => {
    const verdict = verdictOf(bt, 'feminizing')
    expect(verdict).toEqual({
      inRange: 2,
      total: 3,
      watch: [{ marker: 'prolactin', reading: 'above' }],
    })
  })
  it('is null without a context, since nothing can be read', () => {
    expect(verdictOf(bt, null)).toBeNull()
  })
  it('is null when no result has a target', () => {
    expect(
      verdictOf(test(new Date(), [{ marker: 'shbg', value: 50, unit: 'nmol/L' }]), 'feminizing')
    ).toBeNull()
  })
})

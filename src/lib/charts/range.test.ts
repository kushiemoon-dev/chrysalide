import { describe, it, expect } from 'vitest'
import { REFERENCE_RANGES } from '../constants'
import { readValue, summarizeReadings, rangeFor } from './range'

describe('readValue', () => {
  const range = { min: 1, max: 10 }

  it('classe dans la cible, au-dessus et en dessous', () => {
    expect(readValue(5, range)).toBe('in')
    expect(readValue(11, range)).toBe('above')
    expect(readValue(0, range)).toBe('below')
  })

  it('inclut les bornes dans la cible', () => {
    expect(readValue(1, range)).toBe('in')
    expect(readValue(10, range)).toBe('in')
  })

  it('rend null sans cible', () => {
    expect(readValue(5, null)).toBeNull()
  })
})

describe('rangeFor', () => {
  it('lit la cible dans REFERENCE_RANGES', () => {
    const e2 = REFERENCE_RANGES.find((r) => r.marker === 'estradiol' && r.context === 'feminizing')!
    expect(rangeFor('estradiol', 'feminizing')).toEqual({ min: e2.min, max: e2.max })
  })

  it('rend null sans contexte ou sans cible pour ce marqueur', () => {
    expect(rangeFor('estradiol', null)).toBeNull()
    expect(rangeFor('lh', 'feminizing')).toBeNull()
  })
})

describe('summarizeReadings', () => {
  const prolactin = REFERENCE_RANGES.find(
    (r) => r.marker === 'prolactin' && r.context === 'feminizing'
  )!
  const results = [
    { marker: 'estradiol' as const, value: 150 },
    { marker: 'testosterone' as const, value: 0.3 },
    { marker: 'alt' as const, value: 20 },
    { marker: 'prolactin' as const, value: prolactin.max + 5 },
  ]

  it('compte les valeurs dans la cible et signale celles à surveiller', () => {
    expect(summarizeReadings(results, 'feminizing')).toEqual({
      inRange: 3,
      total: 4,
      watch: [{ marker: 'prolactin', reading: 'above' }],
    })
  })

  it('ignore les marqueurs sans cible dans ce contexte', () => {
    const withLh = [...results, { marker: 'lh' as const, value: 3 }]
    expect(summarizeReadings(withLh, 'feminizing').total).toBe(4)
  })

  it('ne lit rien sans contexte de cible', () => {
    expect(summarizeReadings(results, null)).toEqual({ inRange: 0, total: 0, watch: [] })
  })
})

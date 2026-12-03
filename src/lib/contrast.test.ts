import { readFileSync } from 'node:fs'
import { describe, it, expect } from 'vitest'
import { contrastRatio, readTokens } from './contrast'

const css = readFileSync('src/app.css', 'utf-8')

describe('contrastRatio', () => {
  it('vaut 21 entre noir et blanc', () => {
    expect(contrastRatio('#000000', '#ffffff')).toBeCloseTo(21, 2)
  })

  it('vaut 1 entre deux couleurs identiques', () => {
    expect(contrastRatio('#ffffff', '#ffffff')).toBeCloseTo(1, 2)
  })
})

describe('readTokens', () => {
  it('lit les jetons du bloc demandé seulement', () => {
    const sample = ":root { --a: #111111; }\n:root[data-theme='dark'] { --a: #eeeeee; }"
    expect(readTokens(sample, ':root')).toEqual({ a: '#111111' })
    expect(readTokens(sample, ":root[data-theme='dark']")).toEqual({ a: '#eeeeee' })
  })
})

const TEXT_PAIRS: [string, string][] = [
  ['ink', 'bg'],
  ['ink', 'surface'],
  ['muted', 'surface'],
  ['muted', 'bg'],
  ['accent-ink', 'accent'],
  ['accent', 'surface'],
  ['alert', 'surface'],
  ['ok', 'surface'],
  ['watch', 'surface'],
  ['ink', 'tint-b'],
  ['ink', 'tint-p'],
]

describe.each([':root', ":root[data-theme='dark']"] as const)(
  'contrastes du thème %s',
  (selector) => {
    const tokens = readTokens(css, selector)

    it.each(TEXT_PAIRS)('%s sur %s atteint 4,5 (AA)', (fg, bg) => {
      expect(contrastRatio(tokens[fg]!, tokens[bg]!)).toBeGreaterThanOrEqual(4.5)
    })

    it('chart sur surface atteint 3 (élément graphique)', () => {
      expect(contrastRatio(tokens['chart']!, tokens['surface']!)).toBeGreaterThanOrEqual(3)
    })
  }
)

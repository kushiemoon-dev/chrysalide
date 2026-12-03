import { describe, it, expect } from 'vitest'
import fr from './fr.json'
import en from './en.json'
import de from './de.json'

const locales = { fr, en, de } as Record<string, unknown>

function lookup(tree: unknown, path: string): unknown {
  return path
    .split('.')
    .reduce<unknown>((node, key) => (node as Record<string, unknown>)?.[key], tree)
}

// Keys built at run time (`medications.edit.status${...}`, `meds.day${...}`):
// a dead-key sweep cannot see them, so each must be pinned here.
const DYNAMIC_KEYS = [
  'medications.edit.statusActive',
  'medications.edit.statusStopped',
  'meds.dayTaken',
  'meds.dayMissed',
  'meds.dayNone',
  'meds.dayFuture',
]

describe('clés construites à l’exécution', () => {
  for (const [code, tree] of Object.entries(locales)) {
    it(`existent en ${code}`, () => {
      for (const key of DYNAMIC_KEYS) expect(lookup(tree, key), key).toBeTypeOf('string')
    })
  }
})

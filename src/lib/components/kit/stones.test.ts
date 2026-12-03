import { describe, it, expect } from 'vitest'
import { stoneStates } from './stones'

describe('stoneStates', () => {
  it('marque la première étape non faite comme prochaine', () => {
    expect(stoneStates([true, false, false])).toEqual(['done', 'next', 'todo'])
  })

  it("n'a pas de prochaine étape quand tout est fait", () => {
    expect(stoneStates([true, true])).toEqual(['done', 'done'])
  })

  it('une étape faite après un trou reste faite', () => {
    expect(stoneStates([false, true, false])).toEqual(['next', 'done', 'todo'])
  })

  it('rend une liste vide pour aucune étape', () => {
    expect(stoneStates([])).toEqual([])
  })
})

import { describe, it, expect } from 'vitest'
import { linearScale, yDomain, linePath } from './scale'

describe('linearScale', () => {
  it('projette une valeur du domaine vers la plage', () => {
    expect(linearScale([0, 10], [0, 100])(5)).toBe(50)
  })

  it("accepte une plage inversée (l'axe y d'un SVG)", () => {
    expect(linearScale([0, 10], [100, 0])(2)).toBe(80)
  })

  it('rend le milieu de la plage quand le domaine est un point', () => {
    expect(linearScale([5, 5], [0, 100])(5)).toBe(50)
  })
})

describe('yDomain', () => {
  it('englobe les valeurs et la bande de cible', () => {
    const [min, max] = yDomain([10, 20], { min: 0, max: 15 })
    expect(min).toBeLessThanOrEqual(0)
    expect(max).toBeGreaterThanOrEqual(20)
  })

  it('reste resserré sur les valeurs sans bande', () => {
    const [min, max] = yDomain([10, 20])
    expect(min).toBeGreaterThan(5)
    expect(max).toBeLessThan(25)
  })

  it("donne une hauteur à une série d'une seule valeur", () => {
    const [min, max] = yDomain([7])
    expect(max).toBeGreaterThan(min)
  })
})

describe('linePath', () => {
  const identity = (v: number) => v

  it('commence par M et relie les points par L', () => {
    const path = linePath(
      [
        { x: new Date(1), y: 2 },
        { x: new Date(3), y: 4 },
      ],
      identity,
      identity
    )
    expect(path).toBe('M1 2 L3 4')
  })

  it('rend une chaîne vide sans point', () => {
    expect(linePath([], identity, identity)).toBe('')
  })
})

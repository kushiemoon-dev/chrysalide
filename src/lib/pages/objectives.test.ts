import { describe, it, expect } from 'vitest'
import { splitObjectives, nextStep, isCompletion, filterByCategory } from './objectives'
import type { Milestone, Objective } from '../types'

const objective = (overrides: Partial<Objective> = {}): Objective => ({
  id: 1,
  title: 'T',
  category: 'medical',
  status: 'in_progress',
  createdAt: new Date(2026, 0, 1),
  updatedAt: new Date(2026, 0, 1),
  ...overrides,
})

const step = (order: number, achieved: boolean, id = order + 1): Milestone => ({
  id,
  objectiveId: 1,
  title: `Étape ${order}`,
  achieved,
  order,
  createdAt: new Date(2026, 0, 1),
})

describe('splitObjectives', () => {
  it('puts completed objectives apart, in the order given', () => {
    const { active, done } = splitObjectives([
      objective({ id: 1 }),
      objective({ id: 2, status: 'completed' }),
      objective({ id: 3, status: 'paused' }),
      objective({ id: 4, status: 'cancelled' }),
      objective({ id: 5, status: 'not_started' }),
    ])
    expect(active.map((o) => o.id)).toEqual([1, 3, 4, 5])
    expect(done.map((o) => o.id)).toEqual([2])
  })
})

describe('filterByCategory', () => {
  it('keeps everything for "all" and one category otherwise', () => {
    const list = [objective({ id: 1 }), objective({ id: 2, category: 'social' })]
    expect(filterByCategory(list, 'all')).toHaveLength(2)
    expect(filterByCategory(list, 'social').map((o) => o.id)).toEqual([2])
  })
})

describe('nextStep', () => {
  it('gives the first undone step by order, whatever the array order', () => {
    const steps = [step(2, false), step(0, true), step(1, false)]
    expect(nextStep(steps)?.order).toBe(1)
  })
  it('is null when everything is done or there is no step', () => {
    expect(nextStep([step(0, true), step(1, true)])).toBeNull()
    expect(nextStep([])).toBeNull()
  })
})

describe('isCompletion', () => {
  const before = [step(0, true), step(1, false)]
  it('is true only when this change makes every step done', () => {
    expect(isCompletion(before, [step(0, true), step(1, true)])).toBe(true)
  })
  it('is false while a step is still open', () => {
    expect(isCompletion([step(0, false), step(1, false)], [step(0, true), step(1, false)])).toBe(
      false
    )
  })
  it('is false when all were already done, and with no steps', () => {
    expect(isCompletion([step(0, true)], [step(0, true)])).toBe(false)
    expect(isCompletion([], [])).toBe(false)
  })
  it('is false when a step is added to a finished list', () => {
    expect(isCompletion([step(0, true)], [step(0, true), step(1, false)])).toBe(false)
  })
})

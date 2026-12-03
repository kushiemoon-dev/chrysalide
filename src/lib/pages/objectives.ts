import type { Milestone, Objective, ObjectiveCategory } from '../types'

/** Done = completed. Paused, cancelled and not started stay with the ones in progress. */
export function splitObjectives(all: Objective[]): { active: Objective[]; done: Objective[] } {
  return {
    active: all.filter((o) => o.status !== 'completed'),
    done: all.filter((o) => o.status === 'completed'),
  }
}

export function filterByCategory(
  list: Objective[],
  category: ObjectiveCategory | 'all'
): Objective[] {
  return category === 'all' ? list : list.filter((o) => o.category === category)
}

/** The first step still to do, by order. */
export function nextStep(milestones: Milestone[]): Milestone | null {
  const open = milestones.filter((m) => !m.achieved).sort((a, b) => a.order - b.order)
  return open[0] ?? null
}

/** True when this change ticked the last open step: there were open ones, now none. */
export function isCompletion(before: Milestone[], after: Milestone[]): boolean {
  return (
    before.length > 0 &&
    before.some((m) => !m.achieved) &&
    after.length > 0 &&
    after.every((m) => m.achieved)
  )
}

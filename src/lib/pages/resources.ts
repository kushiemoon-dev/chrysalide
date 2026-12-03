import { fuzzySearch } from '../utils'
import type { FaqItem, Resource, ResourceCategory } from '../resources-data'
import type { Objective, ObjectiveCategory } from '../types'

export type { FaqItem } from '../resources-data'

/** One search over resources and the FAQ. Accents and case are ignored; an empty query keeps everything. */
export function searchAll(
  query: string,
  resources: Resource[],
  faq: FaqItem[]
): { resources: Resource[]; faq: FaqItem[] } {
  const q = query.trim()
  if (q === '') return { resources, faq }
  return {
    resources: resources.filter(
      (r) =>
        fuzzySearch(r.name, q) ||
        fuzzySearch(r.description, q) ||
        r.tags.some((t) => fuzzySearch(t, q))
    ),
    faq: faq.filter((f) => f.tags.some((t) => fuzzySearch(t, q))),
  }
}

/** A new list: the id out if it was in, in if it was not. */
export function toggleSaved(saved: readonly string[], id: string): string[] {
  return saved.includes(id) ? saved.filter((s) => s !== id) : [...saved, id]
}

const RESOURCE_CATEGORIES: Record<ObjectiveCategory, ResourceCategory[]> = {
  medical: ['medical'],
  administrative: ['legal'],
  social: ['community'],
  physical: ['information'],
  mental: ['support'],
}

/** Resources that fit the goals still being worked on, each once. */
export function suggestionsFor(objectives: Objective[], resources: Resource[]): Resource[] {
  const wanted = new Set(
    objectives
      .filter((o) => o.status !== 'completed' && o.status !== 'cancelled')
      .flatMap((o) => RESOURCE_CATEGORIES[o.category])
  )
  return resources.filter((r) => wanted.has(r.category))
}

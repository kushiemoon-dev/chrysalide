import { describe, it, expect } from 'vitest'
import { searchAll, suggestionsFor, toggleSaved, type FaqItem } from './resources'
import { resources } from '../resources-data'
import type { Objective } from '../types'

const faq: FaqItem[] = [
  {
    id: 'app-backup',
    category: 'app',
    tags: ['sauvegarde', 'export', 'Comment sauvegarder mes données ?'],
  },
  { id: 'med-ranges', category: 'medical', tags: ['cibles', 'hormones'] },
]

describe('searchAll', () => {
  it('finds Administrans from "prenom", accent ignored', () => {
    const found = searchAll('prenom', resources, faq)
    expect(found.resources.map((r) => r.id)).toContain('administrans')
  })

  it('returns everything for an empty query', () => {
    const found = searchAll('  ', resources, faq)
    expect(found.resources).toHaveLength(resources.length)
    expect(found.faq).toHaveLength(faq.length)
  })

  it('filters resources and the FAQ together', () => {
    const found = searchAll('sauvegarde', resources, faq)
    expect(found.faq.map((f) => f.id)).toEqual(['app-backup'])
  })

  it('finds nothing for a word that matches nothing', () => {
    const found = searchAll('zzzqqq', resources, faq)
    expect(found.resources).toEqual([])
    expect(found.faq).toEqual([])
  })
})

describe('toggleSaved', () => {
  it('adds then removes without touching the given list', () => {
    const start = Object.freeze(['a']) as string[]
    const added = toggleSaved(start, 'b')
    expect(added).toEqual(['a', 'b'])
    expect(toggleSaved(added, 'a')).toEqual(['b'])
    expect(start).toEqual(['a'])
  })
})

describe('suggestionsFor', () => {
  const objective = (
    category: Objective['category'],
    status: Objective['status'] = 'in_progress'
  ) =>
    ({
      id: 1,
      title: 'T',
      category,
      status,
      createdAt: new Date(),
      updatedAt: new Date(),
    }) as Objective

  it('maps an administrative goal to legal resources', () => {
    const found = suggestionsFor([objective('administrative')], resources)
    expect(found.length).toBeGreaterThan(0)
    expect(found.every((r) => r.category === 'legal')).toBe(true)
  })

  it('ignores finished goals and gives nothing without goals', () => {
    expect(suggestionsFor([objective('administrative', 'completed')], resources)).toEqual([])
    expect(suggestionsFor([], resources)).toEqual([])
  })

  it('has no duplicates when two goals share a category', () => {
    const found = suggestionsFor([objective('mental'), objective('mental')], resources)
    expect(new Set(found.map((r) => r.id)).size).toBe(found.length)
  })
})

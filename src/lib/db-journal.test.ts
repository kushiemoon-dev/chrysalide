import 'fake-indexeddb/auto'
import { describe, it, expect, beforeEach } from 'vitest'
import {
  db,
  getJournalEntries,
  getJournalEntry,
  getJournalEntriesByDateRange,
  getJournalEntriesByTag,
  searchJournalEntries,
  upsertQuickMood,
  addJournalEntry,
  updateJournalEntry,
  deleteJournalEntry,
  getJournalStats,
} from './db'
import type { JournalEntry } from './types'

const baseEntry: Omit<JournalEntry, 'id' | 'createdAt' | 'updatedAt'> = {
  date: new Date('2024-01-01'),
  content: 'Journée calme',
  tags: ['mood'],
}

beforeEach(async () => {
  await db.journalEntries.clear()
})

describe('Journal entries CRUD', () => {
  it('addJournalEntry crée une entrée avec createdAt/updatedAt', async () => {
    const id = await addJournalEntry(baseEntry)
    const entry = await getJournalEntry(id as number)
    expect(entry?.content).toBe('Journée calme')
    expect(entry?.createdAt).toBeInstanceOf(Date)
  })

  it('getJournalEntries trie par date décroissante et respecte la limite', async () => {
    await addJournalEntry({ ...baseEntry, date: new Date('2024-01-01') })
    await addJournalEntry({ ...baseEntry, date: new Date('2024-03-01') })
    await addJournalEntry({ ...baseEntry, date: new Date('2024-02-01') })

    const entries = await getJournalEntries(2)
    expect(entries).toHaveLength(2)
    expect(entries[0]!.date.toISOString()).toBe(new Date('2024-03-01').toISOString())
  })

  it('getJournalEntriesByDateRange filtre par intervalle inclusif', async () => {
    await addJournalEntry({ ...baseEntry, date: new Date('2024-01-01') })
    await addJournalEntry({ ...baseEntry, date: new Date('2024-02-01') })
    await addJournalEntry({ ...baseEntry, date: new Date('2024-03-01') })

    const entries = await getJournalEntriesByDateRange(
      new Date('2024-01-15'),
      new Date('2024-02-15')
    )
    expect(entries).toHaveLength(1)
    expect(entries[0]!.date.toISOString()).toBe(new Date('2024-02-01').toISOString())
  })

  it('getJournalEntriesByTag filtre par tag', async () => {
    await addJournalEntry(baseEntry)
    await addJournalEntry({ ...baseEntry, tags: ['sleep'] })

    const entries = await getJournalEntriesByTag('mood')
    expect(entries).toHaveLength(1)
  })

  it('searchJournalEntries trouve par contenu ou par tag (fuzzy)', async () => {
    await addJournalEntry({ ...baseEntry, content: 'Effets secondaires légers' })
    await addJournalEntry({ ...baseEntry, content: 'Rien à signaler', tags: ['energie'] })

    const byContent = await searchJournalEntries('effets')
    expect(byContent).toHaveLength(1)

    const byTag = await searchJournalEntries('energie')
    expect(byTag).toHaveLength(1)
  })

  it('searchJournalEntries ne plante pas sur une entrée sans content', async () => {
    const { content: _content, ...withoutContent } = baseEntry
    await addJournalEntry({ ...withoutContent, mood: 4 })

    expect(await searchJournalEntries('x')).toEqual([])
  })

  it('updateJournalEntry met à jour les champs et updatedAt', async () => {
    const id = await addJournalEntry(baseEntry)
    await updateJournalEntry(id as number, { content: 'Modifié' })
    const entry = await getJournalEntry(id as number)
    expect(entry?.content).toBe('Modifié')
  })

  it('deleteJournalEntry supprime l’entrée', async () => {
    const id = await addJournalEntry(baseEntry)
    await deleteJournalEntry(id as number)
    expect(await getJournalEntry(id as number)).toBeUndefined()
  })
})

describe('getJournalStats', () => {
  it('calcule le total, la moyenne d’humeur et la fréquence des tags', async () => {
    const now = new Date()
    await addJournalEntry({ ...baseEntry, date: now, mood: 4, tags: ['mood', 'sleep'] })
    await addJournalEntry({ ...baseEntry, date: now, mood: 2, tags: ['mood'] })

    const stats = await getJournalStats(30)
    expect(stats.totalEntries).toBe(2)
    expect(stats.averageMood).toBe(3)
    expect(stats.tagFrequency.mood).toBe(2)
    expect(stats.tagFrequency.sleep).toBe(1)
  })

  it('averageMood est null si aucune entrée n’a de mood', async () => {
    const now = new Date()
    await addJournalEntry({ ...baseEntry, date: now })

    const stats = await getJournalStats(30)
    expect(stats.averageMood).toBeNull()
  })
})

describe('upsertQuickMood', () => {
  it('met à jour la même entrée rapide le même jour', async () => {
    const first = await upsertQuickMood(3)
    const second = await upsertQuickMood(5)

    expect(second).toBe(first)
    const entries = await getJournalEntries()
    expect(entries).toHaveLength(1)
    expect(entries[0]!.mood).toBe(5)
  })

  it('fusionne une deuxième humeur avec l’entrée rapide au lieu de l’écraser', async () => {
    const day = new Date()
    await upsertQuickMood(2, day, { energyLevel: 1, tags: ['fatigue'], sideEffects: ['nausée'] })
    const id = await upsertQuickMood(4, day, { tags: ['joie'], sideEffects: [] })

    const entry = (await getJournalEntry(id))!
    expect(entry.mood).toBe(4)
    expect(entry.energyLevel).toBe(1)
    expect([...entry.tags].sort()).toEqual(['fatigue', 'joie'])
    expect(entry.sideEffects).toEqual(['nausée'])
  })

  it('laisse intacte une entrée écrite du jour et crée une entrée rapide à part', async () => {
    const writtenId = (await addJournalEntry({ ...baseEntry, content: 'texte', mood: 2 })) as number

    const quickId = await upsertQuickMood(5)

    expect(quickId).not.toBe(writtenId)
    const written = await getJournalEntry(writtenId)
    expect(written).toMatchObject({ content: 'texte', mood: 2 })
    expect((await getJournalEntry(quickId))!.mood).toBe(5)
  })

  it('ne prend jamais une entrée privée comme entrée rapide', async () => {
    const privateId = (await addJournalEntry({
      ...baseEntry,
      content: '',
      mood: 1,
      isPrivate: true,
    })) as number

    const quickId = await upsertQuickMood(4)

    expect(quickId).not.toBe(privateId)
    expect((await getJournalEntry(privateId))!.mood).toBe(1)
  })

  it("ignore les entrées d'un autre jour", async () => {
    const yesterday = new Date()
    yesterday.setDate(yesterday.getDate() - 1)
    await upsertQuickMood(2, yesterday)

    await upsertQuickMood(4)

    expect(await getJournalEntries()).toHaveLength(2)
  })
})

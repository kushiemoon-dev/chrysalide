import 'fake-indexeddb/auto'
import { describe, it, expect, beforeEach } from 'vitest'
import {
  db,
  exportAllData,
  importAllData,
  addJournalEntry,
  getPreference,
  setPreference,
  markBackupDone,
} from './db'

beforeEach(async () => {
  await Promise.all([
    db.medications.clear(),
    db.medicationLogs.clear(),
    db.bloodTests.clear(),
    db.physicalProgress.clear(),
    db.appointments.clear(),
    db.reminders.clear(),
    db.userProfile.clear(),
    db.journalEntries.clear(),
    db.objectives.clear(),
    db.milestones.clear(),
    db.treatmentChanges.clear(),
    db.practitioners.clear(),
    db.preferences.clear(),
  ])
})

describe('exportAllData', () => {
  it('exporte toutes les tables et exclut les entrées de journal privées', async () => {
    await addJournalEntry({ date: new Date(), content: 'Public', tags: [] })
    await addJournalEntry({ date: new Date(), content: 'Privé', tags: [], isPrivate: true })
    await db.medications.add({
      name: 'Estradiol',
      type: 'estrogen',
      dosage: 2,
      unit: 'mg',
      frequency: '1x/jour',
      method: 'pill',
      startDate: new Date(),
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    })

    const data = await exportAllData()

    expect(data.journalEntries).toHaveLength(1)
    expect(data.journalEntries[0]!.content).toBe('Public')
    expect(data.medications).toHaveLength(1)
    expect(data.version).toBe(6)
    expect(typeof data.exportedAt).toBe('string')
  })
})

describe('importAllData, fichier qui n’est pas une sauvegarde', () => {
  it.each([
    ['un objet vide', {}],
    ['un tableau', []],
    ['un package.json', { name: 'app', version: '1.0.0', dependencies: {} }],
    ['des tables qui ne sont pas des listes', { version: 5, medications: 'x' }],
  ])('refuse %s sans rien effacer', async (_label, bad) => {
    await db.medications.clear()
    await db.medications.add({
      name: 'Estradiol',
      type: 'estrogen',
      dosage: 2,
      unit: 'mg',
      frequency: '1x/jour',
      method: 'pill',
      startDate: new Date('2024-01-01'),
      isActive: true,
      createdAt: new Date('2024-01-01'),
      updatedAt: new Date('2024-01-01'),
    })

    await expect(importAllData(bad as never)).rejects.toThrow()

    expect(await db.medications.count()).toBe(1)
  })
})

describe('importAllData', () => {
  it('vide les tables puis réimporte les données en désérialisant les dates (round-trip JSON)', async () => {
    await db.medications.add({
      name: 'Estradiol',
      type: 'estrogen',
      dosage: 2,
      unit: 'mg',
      frequency: '1x/jour',
      method: 'pill',
      startDate: new Date('2024-01-01'),
      isActive: true,
      createdAt: new Date('2024-01-01'),
      updatedAt: new Date('2024-01-01'),
    })
    const exported = await exportAllData()

    // Simulate a backup persisted as JSON (Date -> string) then reloaded
    const roundTripped = JSON.parse(JSON.stringify(exported)) as typeof exported

    await db.medications.clear()
    // Add pre-existing data that must be cleared by the import
    await db.bloodTests.add({ date: new Date(), results: [], createdAt: new Date() })

    await importAllData(roundTripped)

    const meds = await db.medications.toArray()
    expect(meds).toHaveLength(1)
    expect(meds[0]!.startDate).toBeInstanceOf(Date)
    expect(meds[0]!.startDate.toISOString()).toBe(new Date('2024-01-01').toISOString())
    expect(await db.bloodTests.count()).toBe(0)
  })

  it('replie en objectives les acts d’un backup v7 pur (sans entrée objectives correspondante)', async () => {
    const exported = await exportAllData()
    const roundTripped = JSON.parse(
      JSON.stringify({
        ...exported,
        acts: [
          {
            id: 1,
            title: 'FFS',
            category: 'ffs',
            status: 'planning',
            envisagedPractitionerIds: [],
            chosenPractitionerIds: [],
            createdAt: new Date('2024-01-01'),
            updatedAt: new Date('2024-01-01'),
          },
        ],
      })
    ) as typeof exported

    await importAllData(roundTripped)

    const objectives = await db.objectives.toArray()
    const ffsObjective = objectives.find((o) => o.title === 'FFS' && o.source === 'act')
    expect(ffsObjective).toBeDefined()
  })

  it('n’ajoute pas de doublon si le backup contient déjà l’objective fusionnée pour cet act', async () => {
    const exported = await exportAllData()
    const backup: typeof exported = {
      ...exported,
      objectives: [
        {
          id: 1,
          title: 'FFS',
          category: 'medical',
          status: 'not_started',
          source: 'act',
          envisagedPractitionerIds: [],
          chosenPractitionerIds: [],
          createdAt: new Date('2024-01-01'),
          updatedAt: new Date('2024-01-01'),
        },
      ],
      acts: [
        {
          id: 1,
          title: 'FFS',
          category: 'ffs',
          status: 'planning',
          information: undefined,
          notes: undefined,
          envisagedPractitionerIds: [],
          chosenPractitionerIds: [],
          createdAt: new Date('2024-01-01'),
          updatedAt: new Date('2024-01-01'),
        },
      ],
    }
    const roundTripped = JSON.parse(JSON.stringify(backup)) as typeof exported

    await importAllData(roundTripped)

    const objectives = await db.objectives.toArray()
    expect(objectives.filter((o) => o.title === 'FFS')).toHaveLength(1)
  })

  it('exporte la table preferences et plus acts ni actTodos', async () => {
    await setPreference('savedResources', ['wiki-trans'])
    const data = await exportAllData()
    expect(data.preferences).toEqual([{ key: 'savedResources', value: ['wiki-trans'] }])
    expect(data).not.toHaveProperty('acts')
    expect(data).not.toHaveProperty('actTodos')
  })

  it('réimporte preferences dans la même transaction', async () => {
    await setPreference('savedResources', ['wiki-trans'])
    const exported = await exportAllData()
    const roundTripped = JSON.parse(JSON.stringify(exported)) as typeof exported
    await db.preferences.clear()

    await importAllData(roundTripped)

    expect(await getPreference('savedResources')).toEqual(['wiki-trans'])
  })

  it('importe une sauvegarde version 5 avec acts et sans preferences', async () => {
    const exported = await exportAllData()
    const { preferences: _unused, ...withoutPreferences } = exported
    const v5 = JSON.parse(
      JSON.stringify({
        ...withoutPreferences,
        version: 5,
        acts: [
          {
            id: 1,
            title: 'FFS',
            category: 'ffs',
            status: 'planning',
            envisagedPractitionerIds: [],
            chosenPractitionerIds: [],
            createdAt: new Date('2024-01-01'),
            updatedAt: new Date('2024-01-01'),
          },
        ],
      })
    )

    await importAllData(v5)

    const objectives = await db.objectives.toArray()
    expect(objectives.filter((o) => o.title === 'FFS' && o.source === 'act')).toHaveLength(1)
    expect(await db.preferences.count()).toBe(0)
  })

  it('importe une entrée de journal sans contenu', async () => {
    const exported = await exportAllData()
    const date = new Date('2024-05-01')
    const backup = JSON.parse(
      JSON.stringify({
        ...exported,
        journalEntries: [{ id: 1, mood: 4, tags: [], date, createdAt: date, updatedAt: date }],
      })
    ) as typeof exported

    await importAllData(backup)

    const entries = await db.journalEntries.toArray()
    expect(entries).toHaveLength(1)
    expect(entries[0]!.mood).toBe(4)
  })
})

describe('exportAllData sans les photos', () => {
  it('vide photos et documentPhoto sans modifier la base', async () => {
    await db.physicalProgress.add({
      date: new Date(),
      photos: ['data:image/png;base64,AAA'],
      createdAt: new Date(),
    })
    await db.bloodTests.add({
      date: new Date(),
      results: [],
      documentPhoto: 'data:image/png;base64,BBB',
      createdAt: new Date(),
    })

    const data = await exportAllData({ includePhotos: false })

    expect(data.physicalProgress[0]!.photos).toEqual([])
    expect(data.bloodTests[0]!.documentPhoto).toBeUndefined()
    expect((await db.physicalProgress.toArray())[0]!.photos).toHaveLength(1)
    expect((await db.bloodTests.toArray())[0]!.documentPhoto).toBe('data:image/png;base64,BBB')
  })
})

describe('markBackupDone', () => {
  it('enregistre la date', async () => {
    await markBackupDone(new Date('2026-12-02T10:00:00.000Z'))
    expect(await getPreference('lastBackupAt')).toBe('2026-12-02T10:00:00.000Z')
  })
})

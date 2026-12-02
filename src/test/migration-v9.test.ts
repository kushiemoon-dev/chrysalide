import { describe, it, expect } from 'vitest'
import Dexie, { type Table } from 'dexie'
import { IDBFactory, IDBKeyRange } from 'fake-indexeddb'

const V8_STORES = {
  medications: '++id, name, type, isActive, startDate',
  appointments: '++id, date, type, practitionerId, actId, objectiveId',
  objectives: '++id, category, status, targetDate, actCategory, source',
  acts: '++id, category, status, createdAt',
  actTodos: '++id, actId, done, order',
}

const V9_STORES = {
  ...V8_STORES,
  appointments: '++id, date, type, practitionerId, objectiveId',
  acts: null,
  actTodos: null,
  preferences: 'key',
}

interface Rec {
  id?: number
  [key: string]: unknown
}

class TestDBV8 extends Dexie {
  medications!: Table<Rec>
  appointments!: Table<Rec>
  objectives!: Table<Rec>
  acts!: Table<Rec>
  actTodos!: Table<Rec>
}

async function seedV8AndUpgradeToV9() {
  const dbName = 'test-migration-v9-' + Date.now() + '-' + Math.floor(Math.random() * 10000)
  const indexedDB = new IDBFactory()

  const dbV8 = new TestDBV8(dbName, { indexedDB, IDBKeyRange })
  dbV8.version(8).stores(V8_STORES)
  await dbV8.open()
  const medication = {
    id: 1,
    name: 'Estradiol',
    type: 'patch',
    isActive: 1,
    startDate: new Date('2024-01-01'),
  }
  const objective = {
    id: 1,
    title: 'FFS',
    category: 'medical',
    status: 'not_started',
    source: 'act',
  }
  const appointment = { id: 1, date: new Date('2024-03-01'), type: 'surgeon', objectiveId: 1 }
  await dbV8.medications.add(medication)
  await dbV8.objectives.add(objective)
  await dbV8.appointments.add(appointment)
  await dbV8.acts.add({ id: 1, title: 'FFS', category: 'ffs', status: 'planning' })
  dbV8.close()

  const dbV9 = new Dexie(dbName, { indexedDB, IDBKeyRange })
  dbV9.version(8).stores(V8_STORES)
  dbV9.version(9).stores(V9_STORES)
  await dbV9.open()
  return { dbV9, medication, objective, appointment }
}

describe('Migration Dexie v8 vers v9', () => {
  it('supprime acts et actTodos et ajoute preferences', async () => {
    const { dbV9 } = await seedV8AndUpgradeToV9()
    const names = dbV9.tables.map((t) => t.name)
    expect(names).not.toContain('acts')
    expect(names).not.toContain('actTodos')
    expect(names).toContain('preferences')
    dbV9.close()
  })

  it('garde objectifs, rendez-vous et médicaments intacts', async () => {
    const { dbV9, medication, objective, appointment } = await seedV8AndUpgradeToV9()
    expect(await dbV9.table('medications').toArray()).toEqual([medication])
    expect(await dbV9.table('objectives').toArray()).toEqual([objective])
    expect(await dbV9.table('appointments').toArray()).toEqual([appointment])
    dbV9.close()
  })
})

import 'fake-indexeddb/auto'
import { describe, it, expect, beforeEach } from 'vitest'
import { db } from './db-schema'
import { getAllPreferences, getPreference, setPreference } from './db-preferences'

const V2_EVOLUTION_KEY = 'chrysalide_evolution_module_enabled'

beforeEach(async () => {
  await db.preferences.clear()
  localStorage.clear()
})

describe('Préférences', () => {
  it("rend la valeur par défaut quand rien n'est stocké", async () => {
    expect(await getPreference('discreetReminders')).toBe(false)
  })

  it('relit ce qui a été écrit', async () => {
    await setPreference('savedResources', ['wiki-trans'])
    expect(await getPreference('savedResources')).toEqual(['wiki-trans'])
  })

  it('reprend le module Évolution désactivé en v2', async () => {
    localStorage.setItem(V2_EVOLUTION_KEY, 'false')
    expect((await getAllPreferences()).hiddenPages).toEqual(['progress'])
  })

  it('ignore la clé v2 dès que hiddenPages existe', async () => {
    await setPreference('hiddenPages', [])
    localStorage.setItem(V2_EVOLUTION_KEY, 'false')
    expect((await getAllPreferences()).hiddenPages).toEqual([])
  })
})

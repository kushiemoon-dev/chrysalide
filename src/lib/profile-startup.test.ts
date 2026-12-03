import 'fake-indexeddb/auto'
import { describe, it, expect } from 'vitest'
import { db } from './db-schema'
import { syncLegacyProfile, getStartupProfile, markStartupDone } from './profile'

describe('profil lu pendant le démarrage', () => {
  it('attend le rattrapage du profil v2 avant de répondre', async () => {
    await db.userProfile.clear()
    localStorage.setItem(
      'chrysalide-onboarding',
      JSON.stringify({ completed: false, currentStep: 0, profile: { transitionType: 'mtf' } })
    )

    // A page asks for the profile before the shell has copied the v2 one.
    const early = getStartupProfile()
    await syncLegacyProfile()
    markStartupDone()

    expect((await early)?.targetGender).toBe('feminizing')
  })
})

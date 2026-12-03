import 'fake-indexeddb/auto'
import { describe, it, expect, beforeEach } from 'vitest'
import { db } from './db-schema'
import { getUserProfile, saveUserProfile } from './db-user-profile'
import {
  parcoursToTargetGender,
  legacyTransitionToTargetGender,
  syncLegacyProfile,
  rangeContextFor,
} from './profile'

const ONBOARDING_KEY = 'chrysalide-onboarding'

beforeEach(async () => {
  await db.userProfile.clear()
  localStorage.clear()
})

describe('parcoursToTargetGender', () => {
  it('rend undefined pour « pas encore décidé »', () => {
    expect(parcoursToTargetGender('undecided')).toBeUndefined()
  })

  it('recopie les trois autres parcours', () => {
    expect(parcoursToTargetGender('feminizing')).toBe('feminizing')
    expect(parcoursToTargetGender('masculinizing')).toBe('masculinizing')
    expect(parcoursToTargetGender('non-binary')).toBe('non-binary')
  })
})

describe('legacyTransitionToTargetGender', () => {
  it('convertit les valeurs de la v2', () => {
    expect(legacyTransitionToTargetGender('mtf')).toBe('feminizing')
    expect(legacyTransitionToTargetGender('ftm')).toBe('masculinizing')
    expect(legacyTransitionToTargetGender('non-binary')).toBe('non-binary')
  })

  it('rend undefined pour le reste', () => {
    expect(legacyTransitionToTargetGender('other')).toBeUndefined()
    expect(legacyTransitionToTargetGender('prefer-not-say')).toBeUndefined()
    expect(legacyTransitionToTargetGender(undefined)).toBeUndefined()
  })
})

describe('syncLegacyProfile', () => {
  it('recopie le profil v2 quand la base est vide', async () => {
    localStorage.setItem(
      ONBOARDING_KEY,
      JSON.stringify({
        completed: true,
        currentStep: 3,
        profile: { pronouns: 'elle', transitionType: 'mtf', startDate: '2024-03-01' },
      })
    )

    await syncLegacyProfile()

    const profile = await getUserProfile()
    expect(profile?.pronouns).toBe('elle')
    expect(profile?.targetGender).toBe('feminizing')
    const start = profile?.transitionStartDate
    expect([start?.getFullYear(), start?.getMonth(), start?.getDate()]).toEqual([2024, 2, 1])
  })

  it('ne touche pas un profil existant', async () => {
    await saveUserProfile({ pronouns: 'iel', targetGender: 'non-binary' })
    localStorage.setItem(
      ONBOARDING_KEY,
      JSON.stringify({
        completed: true,
        currentStep: 3,
        profile: { pronouns: 'elle', transitionType: 'mtf' },
      })
    )

    await syncLegacyProfile()

    const profile = await getUserProfile()
    expect(profile?.pronouns).toBe('iel')
    expect(profile?.targetGender).toBe('non-binary')
  })
})

describe('rangeContextFor', () => {
  it('donne un contexte aux deux parcours médicaux', () => {
    expect(rangeContextFor('feminizing')).toBe('feminizing')
    expect(rangeContextFor('masculinizing')).toBe('masculinizing')
  })

  it('rend null sans cible ou en non binaire', () => {
    expect(rangeContextFor(undefined)).toBeNull()
    expect(rangeContextFor('non-binary')).toBeNull()
  })
})

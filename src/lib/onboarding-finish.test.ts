import 'fake-indexeddb/auto'
import { describe, it, expect, beforeEach } from 'vitest'
import { db } from './db-schema'
import { finishOnboarding } from './onboarding-finish'
import { getUserProfile } from './db-user-profile'
import { getPreference } from './db-preferences'
import { isOnboardingComplete } from './onboarding'
import { dosesForDay } from './pages/today'
import { getMedications } from './db-medications'

beforeEach(async () => {
  localStorage.clear()
  await db.userProfile.clear()
  await db.medications.clear()
  await db.preferences.clear()
})

describe('finishOnboarding', () => {
  it('writes the profile without a target for "undecided"', async () => {
    await finishOnboarding({ firstName: 'Nova', parcours: 'undecided', hiddenPages: [] })
    const profile = await getUserProfile()
    expect(profile?.firstName).toBe('Nova')
    expect(profile?.targetGender).toBeUndefined()
  })

  it('maps the other paths to the profile target and keeps the start date', async () => {
    const startDate = new Date(2025, 2, 1)
    await finishOnboarding({ parcours: 'masculinizing', startDate, hiddenPages: [] })
    const profile = await getUserProfile()
    expect(profile?.targetGender).toBe('masculinizing')
    expect(profile?.transitionStartDate).toEqual(startDate)
  })

  it('stores the hidden pages and marks the onboarding done', async () => {
    await finishOnboarding({ hiddenPages: ['journal', 'progress'] })
    expect(await getPreference('hiddenPages')).toEqual(['journal', 'progress'])
    expect(isOnboardingComplete()).toBe(true)
  })

  it('creates a draft medication that has no dose slot', async () => {
    await finishOnboarding({ medicationName: 'Estradiol gel', hiddenPages: [] })
    const [med] = await getMedications()
    expect(med).toMatchObject({ name: 'Estradiol gel', draft: true, isActive: true })
    expect(dosesForDay([med!], [], new Date())).toEqual([])
  })

  it('adds no medication without a name, and writes no profile when nothing was given', async () => {
    await finishOnboarding({ medicationName: '   ', hiddenPages: [] })
    expect(await getMedications()).toEqual([])
    expect(await getUserProfile()).toBeNull()
  })
})

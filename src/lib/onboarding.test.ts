import { describe, it, expect, beforeEach } from 'vitest'
import {
  getOnboardingState,
  saveOnboardingState,
  completeOnboarding,
  resetOnboarding,
  isOnboardingComplete,
  ONBOARDING_STEPS,
} from './onboarding'

beforeEach(() => {
  localStorage.clear()
})

describe('getOnboardingState', () => {
  it('retourne le state par défaut si localStorage est vide', () => {
    const state = getOnboardingState()
    expect(state.completed).toBe(false)
    expect(state.currentStep).toBe(0)
  })

  it('relit un state précédemment sauvegardé', () => {
    localStorage.setItem(
      'chrysalide-onboarding',
      JSON.stringify({ completed: true, currentStep: 3 })
    )
    const state = getOnboardingState()
    expect(state.completed).toBe(true)
    expect(state.currentStep).toBe(3)
  })

  it('retourne le state par défaut si le JSON est invalide', () => {
    localStorage.setItem('chrysalide-onboarding', 'not-json')
    const state = getOnboardingState()
    expect(state.completed).toBe(false)
  })
})

describe('saveOnboardingState', () => {
  it('persiste le state dans localStorage', () => {
    saveOnboardingState({ completed: true, currentStep: 2 })
    const raw = localStorage.getItem('chrysalide-onboarding')
    expect(raw).not.toBeNull()
    const parsed = JSON.parse(raw!)
    expect(parsed.completed).toBe(true)
    expect(parsed.currentStep).toBe(2)
  })

  it('sauvegarde le profil optionnel', () => {
    saveOnboardingState({
      completed: false,
      currentStep: 1,
      profile: { pronouns: 'iel', transitionType: 'non-binary' },
    })
    const state = getOnboardingState()
    expect(state.profile?.pronouns).toBe('iel')
    expect(state.profile?.transitionType).toBe('non-binary')
  })
})

describe('completeOnboarding', () => {
  it('marque le state comme complété', () => {
    saveOnboardingState({ completed: false, currentStep: 2 })
    completeOnboarding()
    expect(getOnboardingState().completed).toBe(true)
    expect(getOnboardingState().currentStep).toBe(2) // preserves the rest
  })
})

describe('resetOnboarding', () => {
  it('supprime le state de localStorage', () => {
    saveOnboardingState({ completed: true, currentStep: 3 })
    resetOnboarding()
    expect(localStorage.getItem('chrysalide-onboarding')).toBeNull()
  })

  it('après reset, getOnboardingState retourne le défaut', () => {
    saveOnboardingState({ completed: true, currentStep: 3 })
    resetOnboarding()
    expect(getOnboardingState().completed).toBe(false)
  })
})

describe('isOnboardingComplete', () => {
  it('retourne false par défaut', () => {
    expect(isOnboardingComplete()).toBe(false)
  })

  it('retourne true après completeOnboarding', () => {
    completeOnboarding()
    expect(isOnboardingComplete()).toBe(true)
  })

  it('retourne false après reset', () => {
    completeOnboarding()
    resetOnboarding()
    expect(isOnboardingComplete()).toBe(false)
  })
})

describe('ONBOARDING_STEPS', () => {
  it('has the six steps in order', () => {
    expect(ONBOARDING_STEPS.map((s) => s.id)).toEqual([
      'welcome',
      'name',
      'path',
      'pages',
      'medication',
      'summary',
    ])
  })

  it('lets every step be skipped except the choice of pages', () => {
    const fixed = ONBOARDING_STEPS.filter((s) => !s.skippable).map((s) => s.id)
    expect(fixed).toEqual(['pages'])
  })
})

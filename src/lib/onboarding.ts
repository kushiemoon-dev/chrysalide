// ═══════════════════════════════════════════════════════════════════════════
// ONBOARDING STATE
// ═══════════════════════════════════════════════════════════════════════════

const ONBOARDING_KEY = 'chrysalide-onboarding'

export interface OnboardingState {
  completed: boolean
  currentStep: number
  profile?: {
    pronouns?: string
    transitionType?: 'mtf' | 'ftm' | 'non-binary' | 'other' | 'prefer-not-say'
    startDate?: string
  }
}

const DEFAULT_STATE: OnboardingState = {
  completed: false,
  currentStep: 0,
}

export function getOnboardingState(): OnboardingState {
  if (typeof window === 'undefined') {
    return DEFAULT_STATE
  }

  try {
    const stored = localStorage.getItem(ONBOARDING_KEY)
    if (stored) {
      return JSON.parse(stored)
    }
  } catch {
    // Invalid JSON
  }

  return DEFAULT_STATE
}

export function saveOnboardingState(state: OnboardingState): void {
  if (typeof window === 'undefined') {
    return
  }

  localStorage.setItem(ONBOARDING_KEY, JSON.stringify(state))
}

export function completeOnboarding(): void {
  const state = getOnboardingState()
  saveOnboardingState({ ...state, completed: true })
}

export function resetOnboarding(): void {
  if (typeof window === 'undefined') {
    return
  }

  localStorage.removeItem(ONBOARDING_KEY)
}

export function isOnboardingComplete(): boolean {
  return getOnboardingState().completed
}

// ═══════════════════════════════════════════════════════════════════════════
// ONBOARDING STEPS
// ═══════════════════════════════════════════════════════════════════════════

export interface OnboardingStep {
  id: 'welcome' | 'name' | 'path' | 'pages' | 'medication' | 'summary'
  /** Everything can be skipped except the choice of pages, which builds the menu. */
  skippable: boolean
}

export const ONBOARDING_STEPS: OnboardingStep[] = [
  { id: 'welcome', skippable: true },
  { id: 'name', skippable: true },
  { id: 'path', skippable: true },
  { id: 'pages', skippable: false },
  { id: 'medication', skippable: true },
  { id: 'summary', skippable: true },
]

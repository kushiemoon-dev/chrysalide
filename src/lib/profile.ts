/**
 * Transition path (parcours) to profile and reference-range context.
 */

import { getOnboardingState, type OnboardingState } from './onboarding'
import { getUserProfile, saveUserProfile } from './db-user-profile'
import { fromDateInput } from './date-input'
import type { UserProfile } from './types'

export type Parcours = 'feminizing' | 'masculinizing' | 'non-binary' | 'undecided'

export type RangeContext = 'feminizing' | 'masculinizing' | null

type TargetGender = UserProfile['targetGender']

export function parcoursToTargetGender(p: Parcours): TargetGender {
  return p === 'undecided' ? undefined : p
}

const LEGACY_TRANSITION_MAP: Record<string, TargetGender> = {
  mtf: 'feminizing',
  ftm: 'masculinizing',
  'non-binary': 'non-binary',
}

/** v2 stored the path as `transitionType` in localStorage, never in the database. */
export function legacyTransitionToTargetGender(t?: string): TargetGender {
  return t ? LEGACY_TRANSITION_MAP[t] : undefined
}

let markDone: () => void = () => {}
const startupDone = new Promise<void>((resolve) => (markDone = resolve))

/** The shell calls this once its startup work (v2 profile catch-up included) is over. */
export function markStartupDone(): void {
  markDone()
}

/** Pages read the profile through this so they never see it before the v2 catch-up. */
export async function getStartupProfile(): Promise<UserProfile | null> {
  await startupDone
  return getUserProfile()
}

/** Copy the v2 localStorage profile into the database when the database has none. */
export async function syncLegacyProfile(): Promise<void> {
  if (await getUserProfile()) return
  const legacy: NonNullable<OnboardingState['profile']> | undefined = getOnboardingState().profile
  if (!legacy) return

  const targetGender = legacyTransitionToTargetGender(legacy.transitionType)
  const start = legacy.startDate ? fromDateInput(legacy.startDate) : undefined
  const transitionStartDate = start && !Number.isNaN(start.getTime()) ? start : undefined
  if (!legacy.pronouns && !targetGender && !transitionStartDate) return

  await saveUserProfile({
    ...(legacy.pronouns ? { pronouns: legacy.pronouns } : {}),
    ...(targetGender ? { targetGender } : {}),
    ...(transitionStartDate ? { transitionStartDate } : {}),
  })
}

/** Only the two medical paths have reference ranges; anything else has no context. */
export function rangeContextFor(targetGender: TargetGender): RangeContext {
  return targetGender === 'feminizing' || targetGender === 'masculinizing' ? targetGender : null
}

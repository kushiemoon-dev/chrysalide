import { addMedication } from './db-medications'
import { saveUserProfile } from './db-user-profile'
import { setPreference, type PageKey } from './db-preferences'
import { completeOnboarding } from './onboarding'
import { parcoursToTargetGender, type Parcours } from './profile'

export interface OnboardingInput {
  firstName?: string
  pronouns?: string
  parcours?: Parcours
  startDate?: Date
  hiddenPages: PageKey[]
  medicationName?: string
}

/**
 * Write what the first steps gathered, then mark them done. "Undecided" leaves the target
 * empty. A first treatment is only a name: a draft, with no reminder until it is completed.
 */
export async function finishOnboarding(input: OnboardingInput): Promise<void> {
  const firstName = input.firstName?.trim()
  const pronouns = input.pronouns?.trim()
  const targetGender = input.parcours ? parcoursToTargetGender(input.parcours) : undefined

  if (firstName || pronouns || targetGender || input.startDate) {
    await saveUserProfile({
      ...(firstName ? { firstName } : {}),
      ...(pronouns ? { pronouns } : {}),
      ...(targetGender ? { targetGender } : {}),
      ...(input.startDate ? { transitionStartDate: input.startDate } : {}),
    })
  }

  await setPreference('hiddenPages', input.hiddenPages)

  const name = input.medicationName?.trim()
  if (name) {
    await addMedication({
      name,
      type: 'other',
      dosage: 0,
      unit: 'mg',
      frequency: '1x/jour',
      method: 'pill',
      startDate: new Date(),
      isActive: true,
      draft: true,
    })
  }

  completeOnboarding()
}

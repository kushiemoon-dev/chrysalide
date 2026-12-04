import 'fake-indexeddb/auto'
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor } from '@testing-library/svelte'
import { i18n } from '#lib/i18n.svelte.ts'
import TodayPage from './+page.svelte'

const { getBloodTests } = vi.hoisted(() => ({ getBloodTests: vi.fn() }))

vi.mock('#lib/db.ts', async (importOriginal) => ({
  ...(await importOriginal<typeof import('#lib/db.ts')>()),
  getMedications: vi.fn().mockResolvedValue([]),
  getMedicationLogsBetween: vi.fn().mockResolvedValue([]),
  getBloodTests,
  getUpcomingAppointments: vi.fn().mockResolvedValue([]),
  getJournalEntries: vi.fn().mockResolvedValue([]),
  getGelApplicationHistory: vi.fn().mockResolvedValue([]),
}))
vi.mock('#lib/profile.ts', async (importOriginal) => ({
  ...(await importOriginal<typeof import('#lib/profile.ts')>()),
  getStartupProfile: vi.fn().mockResolvedValue(undefined),
}))
vi.mock('#lib/auto-validation-catchup.ts', () => ({
  runAutoValidationCatchUp: vi.fn().mockResolvedValue(0),
}))

describe('Aujourd’hui, accès aux prises de sang', () => {
  beforeEach(() => {
    i18n.setLocale('fr')
    getBloodTests.mockReset()
  })

  it('renvoie vers /bloodtests quand il y a déjà un bilan', async () => {
    getBloodTests.mockResolvedValue([
      { id: 1, date: new Date(), results: [], createdAt: new Date() },
    ])
    render(TodayPage, {})

    const link = await waitFor(() =>
      screen.getByRole('link', { name: 'Voir toutes les prises de sang' })
    )
    expect(link).toHaveAttribute('href', '/bloodtests')
  })
})

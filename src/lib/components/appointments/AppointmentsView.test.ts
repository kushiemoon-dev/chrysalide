import 'fake-indexeddb/auto'
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor } from '@testing-library/svelte'
import { i18n } from '#lib/i18n.svelte.ts'
import AppointmentsView from './AppointmentsView.svelte'

const { getTotalAppointmentsCost } = vi.hoisted(() => ({
  getTotalAppointmentsCost: vi.fn(),
}))

vi.mock('#lib/db.ts', async (importOriginal) => ({
  ...(await importOriginal<typeof import('#lib/db.ts')>()),
  getAppointments: vi.fn().mockResolvedValue([]),
  getTotalAppointmentsCost,
}))
vi.mock('#lib/notifications.ts', () => ({
  getModulePreferences: () => ({ evolutionEnabled: true, costTrackingEnabled: true }),
}))
vi.mock('$app/navigation', () => ({ goto: vi.fn() }))
vi.mock('$app/state', () => ({ page: { url: new URL('http://localhost/appointments') } }))

const year = new Date().getFullYear()

describe('AppointmentsView, coût à charge', () => {
  beforeEach(() => {
    i18n.setLocale('fr')
    getTotalAppointmentsCost.mockReset()
  })

  it("affiche le total de l'année et le total depuis le début côte à côte", async () => {
    getTotalAppointmentsCost.mockResolvedValue({
      total: 1234.5,
      thisYear: 80,
      thisMonth: 0,
      byType: {},
    })
    render(AppointmentsView, {})

    await waitFor(() => expect(screen.getByText(`en ${year}`)).toBeInTheDocument())
    expect(screen.getByText(/80,00/)).toBeInTheDocument()
    expect(screen.getByText('depuis le début')).toBeInTheDocument()
    expect(screen.getByText(/1\s?234,50/)).toBeInTheDocument()
  })

  it("garde le total visible quand rien n'a été payé cette année", async () => {
    getTotalAppointmentsCost.mockResolvedValue({
      total: 300,
      thisYear: 0,
      thisMonth: 0,
      byType: {},
    })
    render(AppointmentsView, {})

    await waitFor(() => expect(screen.getByText('depuis le début')).toBeInTheDocument())
    expect(screen.getByText(/300,00/)).toBeInTheDocument()
  })
})

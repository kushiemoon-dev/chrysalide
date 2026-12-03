import { describe, it, expect, beforeEach } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/svelte'
import { i18n } from '#lib/i18n.svelte.ts'
import LineChart from './LineChart.svelte'

const points = [
  { x: new Date('2025-01-01'), y: 120 },
  { x: new Date('2025-02-01'), y: 140 },
  { x: new Date('2025-03-01'), y: 160 },
]

describe('LineChart', () => {
  beforeEach(() => i18n.setLocale('fr'))

  it('donne une ligne de tableau par point', () => {
    render(LineChart, { points, unit: 'pg/mL', label: 'Estradiol', tableCaption: 'Valeurs' })
    const table = screen.getByRole('table')
    expect(table.querySelectorAll('tbody tr')).toHaveLength(3)
  })

  it('expose la courbe comme un curseur nommé, navigable au clavier', () => {
    render(LineChart, { points, unit: 'pg/mL', label: 'Estradiol', tableCaption: 'Valeurs' })
    expect(screen.getByRole('slider', { name: 'Estradiol' })).toBeInTheDocument()
  })

  it('les flèches du clavier parcourent les points et Échap referme la bulle', async () => {
    render(LineChart, { points, unit: 'pg/mL', label: 'Estradiol', tableCaption: 'Valeurs' })
    const chart = screen.getByRole('slider', { name: 'Estradiol' })

    await fireEvent.keyDown(chart, { key: 'ArrowRight' })
    expect(chart).toHaveAttribute('aria-valuetext', expect.stringContaining('120 pg/mL'))
    await fireEvent.keyDown(chart, { key: 'ArrowRight' })
    expect(chart).toHaveAttribute('aria-valuetext', expect.stringContaining('140 pg/mL'))
    await fireEvent.keyDown(chart, { key: 'Escape' })
    expect(chart).toHaveAttribute('aria-valuetext', 'Estradiol')
  })
})

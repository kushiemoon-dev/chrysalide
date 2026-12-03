import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/svelte'
import { i18n } from '#lib/i18n.svelte.ts'
import Checklist from './Checklist.svelte'

const items = Object.freeze([
  Object.freeze({ text: 'Carte vitale', done: true }),
  Object.freeze({ text: 'Ordonnance', done: false }),
])

function setup(onchange = vi.fn()) {
  render(Checklist, {
    items: items as { text: string; done: boolean }[],
    onchange,
    addLabel: 'Ajouter une ligne',
  })
  return onchange
}

describe('Checklist', () => {
  beforeEach(() => i18n.setLocale('fr'))

  it('affiche le compteur « 1 sur 2 »', () => {
    setup()
    expect(screen.getByText('1 sur 2')).toBeInTheDocument()
  })

  it('ajoute une ligne avec Entrée, sans toucher à la liste reçue', async () => {
    const onchange = setup()
    const field = screen.getByLabelText('Ajouter une ligne')
    await fireEvent.input(field, { target: { value: 'Mutuelle' } })
    await fireEvent.keyDown(field, { key: 'Enter' })

    expect(onchange).toHaveBeenCalledTimes(1)
    expect(onchange.mock.calls[0]![0]).toEqual([...items, { text: 'Mutuelle', done: false }])
    expect(items).toHaveLength(2)
  })

  it('rend de nouveaux objets, jamais ceux reçus (un proxy $state ne se clone pas en IndexedDB)', async () => {
    const onchange = setup()
    const field = screen.getByLabelText('Ajouter une ligne')
    await fireEvent.input(field, { target: { value: 'Mutuelle' } })
    await fireEvent.keyDown(field, { key: 'Enter' })
    const emitted = onchange.mock.calls[0]![0] as object[]
    for (const item of emitted) expect(items).not.toContain(item)
  })

  it('montre un bouton de retrait par ligne seulement si onremove est donné', async () => {
    const onremove = vi.fn()
    render(Checklist, {
      items: items as { text: string; done: boolean }[],
      onchange: vi.fn(),
      addLabel: 'Ajouter une ligne',
      onremove,
    })
    await fireEvent.click(screen.getByRole('button', { name: /Retirer\s*: Ordonnance/ }))
    expect(onremove).toHaveBeenCalledWith(1)
  })

  it('refuse une ligne vide ou faite d’espaces', async () => {
    const onchange = setup()
    const field = screen.getByLabelText('Ajouter une ligne')
    await fireEvent.keyDown(field, { key: 'Enter' })
    await fireEvent.input(field, { target: { value: '   ' } })
    await fireEvent.keyDown(field, { key: 'Enter' })
    expect(onchange).not.toHaveBeenCalled()
  })

  it('coche une ligne en rendant une nouvelle liste', async () => {
    const onchange = setup()
    await fireEvent.click(screen.getByLabelText('Ordonnance'))

    expect(onchange).toHaveBeenCalledTimes(1)
    const next = onchange.mock.calls[0]![0] as { text: string; done: boolean }[]
    expect(next).toEqual([
      { text: 'Carte vitale', done: true },
      { text: 'Ordonnance', done: true },
    ])
    expect(next).not.toBe(items)
    expect(items[1]!.done).toBe(false)
  })

  describe('édition d’une ligne', () => {
    function setupEdit(onedit = vi.fn()) {
      render(Checklist, {
        items: [
          { text: 'Carte vitale', done: true },
          { text: 'Ordonnance', done: false, date: '2027-01-15' },
        ],
        onchange: vi.fn(),
        onedit,
        addLabel: 'Ajouter une ligne',
      })
      return onedit
    }

    it('sans onedit, pas de bouton Modifier', () => {
      setup()
      expect(screen.queryByRole('button', { name: /Modifier/ })).toBeNull()
    })

    it('affiche la date prévue d’une ligne', () => {
      setupEdit()
      expect(screen.getByText(/prévu le/)).toBeInTheDocument()
    })

    it('enregistre le nouveau texte et la nouvelle date', async () => {
      const onedit = setupEdit()
      await fireEvent.click(screen.getByRole('button', { name: 'Modifier : Ordonnance' }))
      await fireEvent.input(screen.getByLabelText('Texte de l’étape'), {
        target: { value: 'Ordonnance renouvelée' },
      })
      await fireEvent.input(screen.getByLabelText('Date prévue'), {
        target: { value: '2027-02-01' },
      })
      await fireEvent.click(screen.getByRole('button', { name: 'Enregistrer' }))

      expect(onedit).toHaveBeenCalledWith(1, { text: 'Ordonnance renouvelée', date: '2027-02-01' })
    })

    it('Échap annule sans rien enregistrer', async () => {
      const onedit = setupEdit()
      await fireEvent.click(screen.getByRole('button', { name: 'Modifier : Carte vitale' }))
      await fireEvent.keyDown(screen.getByLabelText('Texte de l’étape'), { key: 'Escape' })

      expect(onedit).not.toHaveBeenCalled()
      expect(screen.queryByLabelText('Texte de l’étape')).toBeNull()
    })

    it('refuse un texte vide', async () => {
      const onedit = setupEdit()
      await fireEvent.click(screen.getByRole('button', { name: 'Modifier : Carte vitale' }))
      await fireEvent.input(screen.getByLabelText('Texte de l’étape'), { target: { value: '  ' } })
      await fireEvent.click(screen.getByRole('button', { name: 'Enregistrer' }))

      expect(onedit).not.toHaveBeenCalled()
    })
  })
})

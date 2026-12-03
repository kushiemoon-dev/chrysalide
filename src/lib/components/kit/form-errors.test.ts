import { describe, it, expect, beforeEach } from 'vitest'
import { focusFirstError } from './form-errors'

function buildForm(): HTMLFormElement {
  document.body.innerHTML = `
    <form>
      <input name="date" />
      <input name="lab" />
      <input name="value" />
    </form>`
  return document.querySelector('form')!
}

describe('focusFirstError', () => {
  beforeEach(() => {
    document.body.innerHTML = ''
  })

  it("met le focus sur le premier champ en erreur, dans l'ordre du formulaire", () => {
    const form = buildForm()
    focusFirstError(form, { value: 'Obligatoire', date: 'Choisis une date.' })
    expect(document.activeElement).toBe(form.elements.namedItem('date'))
  })

  it('ne fait rien quand aucune erreur ne correspond à un champ', () => {
    const form = buildForm()
    focusFirstError(form, { inconnu: 'x' })
    expect(document.activeElement).toBe(document.body)
  })

  it('ne fait rien sans erreur', () => {
    const form = buildForm()
    focusFirstError(form, {})
    expect(document.activeElement).toBe(document.body)
  })
})

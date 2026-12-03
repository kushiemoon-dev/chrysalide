import { describe, it, expect, vi } from 'vitest'
import { render } from '@testing-library/svelte'
import { createRawSnippet } from 'svelte'
import FormPanel from './FormPanel.svelte'

const body = createRawSnippet(() => ({ render: () => '<span>champs</span>' }))

describe('FormPanel', () => {
  it('chaque panneau relie son titre à son propre id, même quand deux sont montés', () => {
    const props = { open: false, onclose: vi.fn(), onsubmit: vi.fn(), children: body }
    const a = render(FormPanel, { ...props, title: 'Premier' })
    const b = render(FormPanel, { ...props, title: 'Second' })

    const dialogs = [a, b].map(
      (view) => view.container.querySelector('dialog') as HTMLDialogElement
    )
    const ids = dialogs.map((d) => d.getAttribute('aria-labelledby'))

    expect(ids[0]).not.toBe(ids[1])
    for (const [i, d] of dialogs.entries()) {
      const heading = d.querySelector('h2')!
      expect(heading.id).toBe(ids[i])
      expect(document.querySelectorAll(`[id="${heading.id}"]`)).toHaveLength(1)
    }
  })
})

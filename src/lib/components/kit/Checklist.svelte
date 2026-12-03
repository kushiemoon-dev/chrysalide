<script lang="ts">
  import { i18n } from '#lib/i18n.svelte.ts'

  type Item = { text: string; done: boolean; date?: string }

  let {
    items,
    onchange,
    addLabel,
    onremove,
    onedit,
  }: {
    items: readonly Item[]
    onchange: (items: Item[]) => void
    addLabel: string
    /** When given, every line gets a button that asks to remove it. */
    onremove?: (index: number) => void
    /** When given, every line gets a button that edits its text and planned date. */
    onedit?: (index: number, value: { text: string; date: string }) => void
  } = $props()

  let draft = $state('')
  let editing = $state<number | null>(null)
  let editText = $state('')
  let editDate = $state('')

  function startEdit(index: number) {
    editing = index
    editText = items[index]?.text ?? ''
    editDate = items[index]?.date ?? ''
  }

  function saveEdit() {
    const text = editText.trim()
    if (editing === null || !text) return
    onedit?.(editing, { text, date: editDate })
    editing = null
  }

  function editKey(event: KeyboardEvent) {
    if (event.key === 'Escape') editing = null
    if (event.key === 'Enter') {
      event.preventDefault()
      saveEdit()
    }
  }

  function dueLabel(date: string): string {
    return i18n.tf('kit.checklist.due', {
      date: new Date(`${date}T12:00:00`).toLocaleDateString(i18n.locale, {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      }),
    })
  }

  let doneCount = $derived(items.filter((item) => item.done).length)

  function toggle(index: number, done: boolean) {
    onchange(items.map((item, i) => ({ text: item.text, done: i === index ? done : item.done })))
  }

  function add(event: KeyboardEvent) {
    if (event.key !== 'Enter') return
    event.preventDefault()
    const text = draft.trim()
    if (!text) return
    onchange([...items.map(({ text: t, done }) => ({ text: t, done })), { text, done: false }])
    draft = ''
  }
</script>

<div class="checklist">
  <p class="count">
    {i18n
      .t('kit.checklist.count')
      .replace('{done}', String(doneCount))
      .replace('{total}', String(items.length))}
  </p>
  <ul>
    {#each items as item, index (index)}
      <li>
        {#if editing === index}
          <div class="edit">
            <input
              type="text"
              aria-label={i18n.t('kit.checklist.editText')}
              autocomplete="off"
              bind:value={editText}
              onkeydown={editKey}
            />
            <input
              type="date"
              aria-label={i18n.t('kit.checklist.editDate')}
              bind:value={editDate}
              onkeydown={editKey}
            />
            <button type="button" onclick={saveEdit}>{i18n.t('kit.checklist.save')}</button>
            <button type="button" onclick={() => (editing = null)}
              >{i18n.t('kit.checklist.cancel')}</button
            >
          </div>
        {:else}
          <label>
            <input
              type="checkbox"
              checked={item.done}
              onchange={(event) => toggle(index, event.currentTarget.checked)}
            />
            <span class:done={item.done}>{item.text}</span>
            {#if item.date}<small>{dueLabel(item.date)}</small>{/if}
          </label>
          {#if onedit}
            <button type="button" class="remove" onclick={() => startEdit(index)}>
              <span aria-hidden="true">✎</span>
              <span class="sr">{i18n.t('kit.checklist.edit')} : {item.text}</span>
            </button>
          {/if}
        {/if}
        {#if onremove}
          <button type="button" class="remove" onclick={() => onremove(index)}>
            <span aria-hidden="true">×</span>
            <span class="sr">{i18n.t('kit.checklist.remove')}: {item.text}</span>
          </button>
        {/if}
      </li>
    {/each}
  </ul>
  <input
    class="add"
    type="text"
    aria-label={addLabel}
    placeholder={addLabel}
    autocomplete="off"
    bind:value={draft}
    onkeydown={add}
  />
</div>

<style>
  .count {
    margin: 0 0 6px;
    color: var(--muted);
    font-size: 14px;
    font-weight: 700;
  }
  ul {
    margin: 0;
    padding: 0;
    list-style: none;
  }
  li {
    display: flex;
    align-items: center;
    gap: 6px;
  }
  label {
    flex: 1;
    min-width: 0;
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 6px 0;
    font-size: 15px;
    cursor: pointer;
  }
  label input {
    flex: none;
    width: 22px;
    height: 22px;
    margin: 0;
    accent-color: var(--accent);
  }
  span.done {
    color: var(--muted);
    text-decoration: line-through;
  }
  small {
    color: var(--muted);
    font-size: 13px;
  }
  .edit {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    padding: 6px 0;
  }
  .edit input {
    min-width: 0;
    flex: 1 1 160px;
    padding: 8px 10px;
    border: 1px solid var(--line);
    border-radius: 10px;
    background: var(--surface);
    color: inherit;
    font: inherit;
  }
  .edit button {
    padding: 8px 14px;
    border: 1px solid var(--line);
    border-radius: 999px;
    background: none;
    color: inherit;
    font: inherit;
    font-weight: 700;
    cursor: pointer;
  }
  .remove {
    flex: none;
    width: 36px;
    height: 36px;
    border: 0;
    border-radius: 50%;
    background: none;
    color: var(--muted);
    font-size: 20px;
    cursor: pointer;
  }
  .remove:hover {
    background: var(--bg);
  }
  .remove:focus-visible {
    outline: 3px solid var(--accent);
    outline-offset: 2px;
  }
  .sr {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
  }
  .add {
    width: 100%;
    margin-top: 6px;
    padding: 10px 14px;
    border: 1.5px solid var(--line);
    border-radius: var(--radius-field);
    background: var(--bg);
    color: var(--ink);
    font: inherit;
  }
  input:focus-visible {
    outline: 3px solid var(--accent);
    outline-offset: 2px;
  }
</style>

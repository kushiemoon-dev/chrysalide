<script lang="ts">
  import type { Snippet } from 'svelte'
  import { i18n } from '#lib/i18n.svelte.ts'

  let {
    open,
    title,
    onclose,
    onsubmit,
    submitLabel,
    children,
  }: {
    open: boolean
    title: string
    onclose: () => void
    onsubmit: (event: SubmitEvent) => void
    submitLabel?: string
    children: Snippet
  } = $props()

  const titleId = $props.id()
  let dialog = $state<HTMLDialogElement>()

  $effect(() => {
    if (!dialog) return
    if (open && !dialog.open) dialog.showModal()
    if (!open && dialog.open) dialog.close()
  })

  function handleSubmit(event: SubmitEvent) {
    event.preventDefault()
    onsubmit(event)
  }
</script>

<dialog bind:this={dialog} aria-labelledby={titleId} {onclose}>
  <form novalidate onsubmit={handleSubmit}>
    <h2 id={titleId}>{title}</h2>
    <div class="fields">{@render children()}</div>
    <div class="actions">
      <button type="button" class="ghost" onclick={onclose}>{i18n.t('kit.form.cancel')}</button>
      <button type="submit" class="primary">{submitLabel ?? i18n.t('kit.form.save')}</button>
    </div>
  </form>
</dialog>

<style>
  dialog {
    width: min(480px, 100%);
    max-width: none;
    height: 100%;
    max-height: none;
    margin: 0 0 0 auto;
    padding: 0;
    border: 0;
    border-radius: 28px 0 0 28px;
    background: var(--surface);
    color: var(--ink);
  }
  dialog[open] {
    animation: sheet 0.35s var(--ease);
  }
  dialog::backdrop {
    background: rgb(15 22 32 / 45%);
  }
  form {
    display: flex;
    flex-direction: column;
    gap: 16px;
    min-height: 100%;
    padding: 28px;
  }
  h2 {
    margin: 0;
    font-family: var(--font-display);
    font-weight: 700;
    font-size: 30px;
    line-height: 1.05;
  }
  .fields {
    display: flex;
    flex-direction: column;
    gap: 16px;
  }
  .fields :global(label) {
    display: block;
    font-weight: 700;
    font-size: 14.5px;
  }
  .fields :global(label em) {
    font-style: normal;
    font-weight: 400;
    color: var(--muted);
  }
  .fields :global(input),
  .fields :global(select),
  .fields :global(textarea) {
    display: block;
    width: 100%;
    margin-top: 6px;
    padding: 12px 14px;
    border-radius: var(--radius-field);
    border: 1.5px solid var(--line);
    background: var(--bg);
    color: var(--ink);
    font: inherit;
    font-size: 16px;
  }
  .fields :global(textarea) {
    resize: vertical;
    min-height: 84px;
  }
  .fields :global([aria-invalid='true']) {
    border-color: var(--alert);
  }
  .fields :global(.error) {
    margin: 5px 0 0;
    color: var(--alert);
    font-size: 14px;
    font-weight: 700;
  }
  .actions {
    display: flex;
    gap: 10px;
    margin-top: auto;
    padding-top: 10px;
  }
  button {
    flex: 1;
    padding: 12px 20px;
    border-radius: 999px;
    font: inherit;
    font-weight: 700;
    cursor: pointer;
    transition: transform 0.15s;
  }
  button:active {
    transform: scale(0.94);
  }
  .primary {
    border: 0;
    background: var(--accent);
    color: var(--accent-ink);
  }
  .ghost {
    border: 1.5px solid var(--line);
    background: none;
    color: var(--ink);
  }
  button:focus-visible,
  .fields :global(:is(input, select, textarea):focus-visible) {
    outline: 3px solid var(--accent);
    outline-offset: 2px;
  }
  @keyframes sheet {
    from {
      transform: translateX(60px);
      opacity: 0;
    }
  }
  @keyframes sheet-up {
    from {
      transform: translateY(60px);
      opacity: 0;
    }
  }
  @media (max-width: 860px) {
    dialog {
      width: 100%;
      height: 92%;
      margin: auto 0 0;
      border-radius: 28px 28px 0 0;
    }
    dialog[open] {
      animation-name: sheet-up;
    }
    form {
      padding: 22px 18px;
    }
  }
</style>

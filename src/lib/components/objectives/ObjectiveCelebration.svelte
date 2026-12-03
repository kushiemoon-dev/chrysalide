<script lang="ts">
  import { i18n } from '#lib/i18n.svelte.ts'
  import Blahaj from '#lib/components/kit/Blahaj.svelte'
  import Confetti from '#lib/components/kit/Confetti.svelte'

  let { title, onclose }: { title: string; onclose: () => void } = $props()

  let dialog = $state<HTMLDialogElement>()

  $effect(() => {
    if (dialog && !dialog.open) dialog.showModal()
  })
</script>

<Confetti fire={true} />
<dialog bind:this={dialog} aria-labelledby="celebration-title" {onclose}>
  <Blahaj percent={100} label={i18n.t('goals.celebrationDone')} />
  <h2 id="celebration-title">{title}</h2>
  <p>{i18n.t('objectives.detail.celebrationDesc')}</p>
  <button type="button" onclick={() => dialog?.close()}
    >{i18n.t('objectives.celebration.continue')}</button
  >
</dialog>

<style>
  dialog {
    width: min(380px, calc(100% - 32px));
    padding: 28px;
    border: 0;
    border-radius: 28px;
    background: var(--surface);
    color: var(--ink);
    text-align: center;
  }
  dialog::backdrop {
    background: rgb(15 22 32 / 45%);
  }
  h2 {
    margin: 14px 0 6px;
    font-family: var(--font-display);
    font-size: 28px;
  }
  p {
    margin: 0 0 18px;
    color: var(--muted);
  }
  button {
    min-height: 44px;
    padding: 0 24px;
    border: 0;
    border-radius: 99px;
    background: var(--accent);
    color: var(--accent-ink);
    font: inherit;
    font-weight: 700;
    cursor: pointer;
  }
  button:focus-visible {
    outline: 3px solid var(--accent);
    outline-offset: 3px;
  }
</style>

<script lang="ts">
  import { i18n } from '#lib/i18n.svelte.ts'
  import { canErase } from '#lib/pages/settings.ts'
  import { resetOnboarding } from '#lib/onboarding.ts'

  let typed = $state('')

  function erase() {
    if (!canErase(typed)) return
    indexedDB.deleteDatabase('ChrysalideDB')
    // The v2 profile lives here too: left behind, it would be copied back on the next start
    resetOnboarding()
    window.location.reload()
  }
</script>

<p>{i18n.t('sett.danger.desc')}</p>
<label>
  {i18n.tf('sett.danger.type', { word: i18n.t('sett.danger.word') })}
  <input aria-label={i18n.t('sett.danger.typeLabel')} autocomplete="off" bind:value={typed} />
</label>
<button type="button" disabled={!canErase(typed)} onclick={erase}
  >{i18n.t('sett.danger.erase')}</button
>

<style>
  p {
    margin: 0 0 14px;
  }
  label {
    display: block;
    max-width: 320px;
    font-weight: 700;
    font-size: 14.5px;
  }
  input {
    display: block;
    width: 100%;
    margin-top: 6px;
    padding: 12px 14px;
    border: 1.5px solid var(--line);
    border-radius: var(--radius-field);
    background: var(--bg);
    color: var(--ink);
    font: inherit;
  }
  button {
    min-height: 44px;
    margin-top: 14px;
    padding: 0 22px;
    border: 1.5px solid var(--alert);
    border-radius: 99px;
    background: none;
    color: var(--alert);
    font: inherit;
    font-weight: 700;
    cursor: pointer;
  }
  button:disabled {
    opacity: 0.45;
    cursor: not-allowed;
  }
  input:focus-visible,
  button:focus-visible {
    outline: 3px solid var(--accent);
    outline-offset: 2px;
  }
</style>

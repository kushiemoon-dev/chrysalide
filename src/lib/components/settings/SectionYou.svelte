<script lang="ts">
  import { i18n } from '#lib/i18n.svelte.ts'
  import { saveUserProfile } from '#lib/db.ts'
  import { parcoursToTargetGender, getStartupProfile, type Parcours } from '#lib/profile.ts'
  import { toDateInput, fromDateInput } from '#lib/date-input.ts'
  import { showToast } from '#lib/components/kit/toast.svelte.ts'

  const PATHS: { value: Parcours; key: string }[] = [
    { value: 'feminizing', key: 'feminizing' },
    { value: 'masculinizing', key: 'masculinizing' },
    { value: 'non-binary', key: 'nonBinary' },
    { value: 'undecided', key: 'undecided' },
  ]

  let firstName = $state('')
  let pronouns = $state('')
  let start = $state('')
  let path = $state<Parcours>('undecided')
  let loaded = $state(false)

  $effect(() => {
    void getStartupProfile().then((p) => {
      firstName = p?.firstName ?? ''
      pronouns = p?.pronouns ?? ''
      start = p?.transitionStartDate ? toDateInput(new Date(p.transitionStartDate)) : ''
      path = p?.targetGender ?? 'undecided'
      loaded = true
    })
  })

  async function save(event: SubmitEvent) {
    event.preventDefault()
    await saveUserProfile({
      firstName: firstName.trim() || undefined,
      pronouns: pronouns.trim() || undefined,
      transitionStartDate: start ? fromDateInput(start) : undefined,
      targetGender: parcoursToTargetGender(path),
    })
    showToast(i18n.t('sett.you.saved'))
  }
</script>

{#if loaded}
  <form onsubmit={save}>
    <label>{i18n.t('sett.you.firstName')}<input bind:value={firstName} autocomplete="off" /></label>
    <label>{i18n.t('sett.you.pronouns')}<input bind:value={pronouns} autocomplete="off" /></label>
    <label>{i18n.t('sett.you.start')}<input type="date" bind:value={start} /></label>
    <fieldset>
      <legend>{i18n.t('sett.you.path')}</legend>
      {#each PATHS as option (option.value)}
        <label class="radio">
          <input type="radio" name="path" value={option.value} bind:group={path} />
          {i18n.t(`sett.you.${option.key}`)}
        </label>
      {/each}
      <p class="hint">{i18n.t('sett.you.pathHint')}</p>
    </fieldset>
    <button type="submit">{i18n.t('sett.you.save')}</button>
  </form>
{/if}

<style>
  form {
    display: grid;
    gap: 16px;
    max-width: 480px;
  }
  label {
    display: block;
    font-weight: 700;
    font-size: 14.5px;
  }
  input:not([type]),
  input[type='date'] {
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
  fieldset {
    display: grid;
    gap: 6px;
    margin: 0;
    padding: 0;
    border: 0;
  }
  legend {
    margin-bottom: 6px;
    padding: 0;
    font-weight: 700;
    font-size: 14.5px;
  }
  .radio {
    display: flex;
    align-items: center;
    gap: 10px;
    min-height: 44px;
    padding: 0 14px;
    border: 1.5px solid var(--line);
    border-radius: 14px;
    font-weight: 400;
    font-size: 16px;
  }
  .radio input {
    width: 20px;
    height: 20px;
    accent-color: var(--accent);
  }
  .radio:has(input:checked) {
    border-color: var(--accent);
    background: var(--tint-p);
  }
  .hint {
    margin: 4px 0 0;
    color: var(--muted);
    font-size: 14px;
  }
  button {
    justify-self: start;
    min-height: 44px;
    padding: 0 22px;
    border: 0;
    border-radius: 99px;
    background: var(--accent);
    color: var(--accent-ink);
    font: inherit;
    font-weight: 700;
    cursor: pointer;
  }
  input:focus-visible,
  button:focus-visible {
    outline: 3px solid var(--accent);
    outline-offset: 2px;
  }
</style>

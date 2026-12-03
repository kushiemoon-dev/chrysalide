<script lang="ts">
  import { goto } from '$app/navigation'
  import { i18n } from '#lib/i18n.svelte.ts'
  import { theme } from '#lib/theme.svelte.ts'
  import { prefs } from '#lib/preferences.svelte.ts'
  import { importAllData } from '#lib/db.ts'
  import { ONBOARDING_STEPS, completeOnboarding, isOnboardingComplete } from '#lib/onboarding.ts'
  import { finishOnboarding } from '#lib/onboarding-finish.ts'
  import { fromDateInput } from '#lib/date-input.ts'
  import type { Parcours } from '#lib/profile.ts'
  import type { PageKey } from '#lib/db-preferences.ts'
  import StonePath from '#lib/components/kit/StonePath.svelte'
  import Blahaj from '#lib/components/kit/Blahaj.svelte'
  import Confetti from '#lib/components/kit/Confetti.svelte'
  import Switch from '#lib/components/kit/Switch.svelte'
  import QRImportDialog from '#lib/components/settings/QRImportDialog.svelte'

  const PAGES: PageKey[] = [
    'medications',
    'journal',
    'bloodtests',
    'appointments',
    'practitioners',
    'objectives',
    'progress',
    'resources',
  ]
  const PATHS: { value: Parcours; key: string }[] = [
    { value: 'feminizing', key: 'feminizing' },
    { value: 'masculinizing', key: 'masculinizing' },
    { value: 'non-binary', key: 'nonBinary' },
    { value: 'undecided', key: 'undecided' },
  ]

  let index = $state(0)
  let firstName = $state('')
  let pronouns = $state('')
  let parcours = $state<Parcours>('undecided')
  let startDate = $state('')
  let shown = $state<Record<PageKey, boolean>>(
    Object.fromEntries(PAGES.map((p) => [p, true])) as Record<PageKey, boolean>
  )
  let medicationName = $state('')
  let importOpen = $state(false)
  let importError = $state(false)
  let qrOpen = $state(false)
  let fileInput = $state<HTMLInputElement>()
  let finishing = $state(false)
  let celebrate = $state(false)

  const step = $derived(ONBOARDING_STEPS[index]!)
  const last = ONBOARDING_STEPS.length - 1
  const percent = $derived(Math.round((index / last) * 100))
  const hiddenPages = $derived(PAGES.filter((p) => !shown[p]))
  const stones = $derived(
    ONBOARDING_STEPS.map((s, i) => ({ label: i18n.t(`onb.${s.id}.title`), done: i < index }))
  )

  // Already done (or a returning visit): nothing to ask, go to Today
  $effect(() => {
    if (isOnboardingComplete()) void goto('/', { replaceState: true })
  })

  function clearStep() {
    if (step.id === 'name') {
      firstName = ''
      pronouns = ''
    } else if (step.id === 'path') {
      parcours = 'undecided'
      startDate = ''
    } else if (step.id === 'medication') {
      medicationName = ''
    }
  }

  function skip() {
    if (index === 0) return void leave()
    clearStep()
    index += 1
  }

  async function leave() {
    completeOnboarding()
    await goto('/')
  }

  async function open() {
    if (finishing) return
    finishing = true
    await finishOnboarding({
      firstName,
      pronouns,
      parcours,
      startDate: startDate ? fromDateInput(startDate) : undefined,
      hiddenPages,
      medicationName,
    })
    // The menu reads the page choice from the preferences loaded at startup
    await prefs.load()
    celebrate = true
    const calm =
      theme.config.reducedMotion || matchMedia('(prefers-reduced-motion: reduce)').matches
    setTimeout(() => void goto('/'), calm ? 0 : 1400)
  }

  async function importFile(event: Event & { currentTarget: HTMLInputElement }) {
    const file = event.currentTarget.files?.[0]
    if (!file) return
    importError = false
    try {
      await importAllData(JSON.parse(await file.text()))
      completeOnboarding()
      window.location.assign('/')
    } catch {
      importError = true
    }
  }
</script>

<div class="flow">
  <header>
    <StonePath steps={stones} />
    <p class="count">{i18n.tf('onb.stepOf', { n: index + 1, total: ONBOARDING_STEPS.length })}</p>
  </header>

  <div class="body">
    <section aria-labelledby="onb-title">
      <h1 id="onb-title">{i18n.t(`onb.${step.id}.title`)}</h1>

      {#if step.id === 'welcome'}
        <p class="lead">{i18n.t('onb.welcome.lead')}</p>
        <ul class="promises">
          <li>{i18n.t('onb.welcome.p1')}</li>
          <li>{i18n.t('onb.welcome.p2')}</li>
          <li>{i18n.t('onb.welcome.p3')}</li>
        </ul>
        <button
          type="button"
          class="link"
          onclick={() => (importOpen = !importOpen)}
          aria-expanded={importOpen}
        >
          {i18n.t('onb.welcome.haveBackup')}
        </button>
        {#if importOpen}
          <div class="import">
            <button type="button" class="ghost" onclick={() => fileInput?.click()}
              >{i18n.t('onb.welcome.chooseFile')}</button
            >
            <button type="button" class="ghost" onclick={() => (qrOpen = true)}
              >{i18n.t('onb.welcome.scanQr')}</button
            >
            <input
              bind:this={fileInput}
              type="file"
              accept="application/json,.json"
              hidden
              onchange={importFile}
            />
            {#if importError}<p class="error" role="alert">
                {i18n.t('onb.welcome.importError')}
              </p>{/if}
          </div>
        {/if}
      {:else if step.id === 'name'}
        <p class="hint">{i18n.t('onb.name.hint')}</p>
        <label
          >{i18n.t('onb.name.firstName')}<input bind:value={firstName} autocomplete="off" /></label
        >
        <label
          >{i18n.t('onb.name.pronouns')}<input bind:value={pronouns} autocomplete="off" /></label
        >
      {:else if step.id === 'path'}
        <fieldset>
          <legend class="sr">{i18n.t('onb.path.title')}</legend>
          {#each PATHS as option (option.value)}
            <label class="radio">
              <input type="radio" name="path" value={option.value} bind:group={parcours} />
              {i18n.t(`onb.path.${option.key}`)}
            </label>
          {/each}
        </fieldset>
        <p class="hint">{i18n.t('onb.path.hint')}</p>
        <label>{i18n.t('onb.path.start')}<input type="date" bind:value={startDate} /></label>
      {:else if step.id === 'pages'}
        <p class="hint">{i18n.t('onb.pages.hint')}</p>
        <div class="pages">
          {#each PAGES as page (page)}
            <Switch
              checked={shown[page]}
              label={i18n.t(`nav.${page}`)}
              onchange={(value) => (shown = { ...shown, [page]: value })}
            />
          {/each}
        </div>
      {:else if step.id === 'medication'}
        <p class="hint">{i18n.t('onb.medication.hint')}</p>
        <label
          >{i18n.t('onb.medication.name')}<input
            bind:value={medicationName}
            autocomplete="off"
          /></label
        >
      {:else}
        <dl class="recap">
          <dt>{i18n.t('onb.summary.name')}</dt>
          <dd>{firstName.trim() || i18n.t('onb.summary.none')}</dd>
          <dt>{i18n.t('onb.summary.path')}</dt>
          <dd>{i18n.t(`onb.path.${PATHS.find((p) => p.value === parcours)!.key}`)}</dd>
          <dt>{i18n.t('onb.summary.pages')}</dt>
          <dd>{PAGES.length - hiddenPages.length} / {PAGES.length}</dd>
          <dt>{i18n.t('onb.summary.medication')}</dt>
          <dd>{medicationName.trim() || i18n.t('onb.summary.none')}</dd>
        </dl>
      {/if}

      <div class="actions">
        {#if index > 0}
          <button type="button" class="ghost" onclick={() => (index -= 1)}
            >{i18n.t('onb.back')}</button
          >
        {/if}
        {#if index < last}
          <button type="button" class="primary" onclick={() => (index += 1)}
            >{i18n.t('onb.next')}</button
          >
        {:else}
          <button type="button" class="primary" disabled={finishing} onclick={open}>
            {finishing ? i18n.t('onb.opening') : i18n.t('onb.open')}
          </button>
        {/if}
        {#if step.skippable && index < last}
          <button type="button" class="link" onclick={skip}>{i18n.t('onb.skip')}</button>
        {/if}
      </div>
    </section>

    <div class="shark">
      <Blahaj {percent} label={i18n.tf('onb.blahaj', { percent })} />
    </div>
  </div>
</div>

<Confetti fire={celebrate} />
<QRImportDialog
  bind:open={qrOpen}
  oncomplete={() => void leave().then(() => window.location.reload())}
/>

<style>
  .flow {
    display: grid;
    gap: 28px;
    min-height: 100vh;
    padding: 28px clamp(18px, 5vw, 60px);
    max-width: 1100px;
    margin: 0 auto;
    align-content: start;
  }
  header {
    display: grid;
    gap: 6px;
  }
  .count {
    margin: 0;
    color: var(--muted);
    font-size: 14px;
    font-weight: 700;
  }
  .body {
    display: grid;
    grid-template-columns: minmax(0, 1fr) 220px;
    gap: 50px;
    align-items: center;
  }
  h1 {
    margin: 0 0 14px;
    font-family: var(--font-display);
    font-size: clamp(34px, 5vw, 58px);
    line-height: 0.98;
    letter-spacing: -0.03em;
  }
  .lead {
    max-width: 30em;
    margin: 0 0 20px;
    color: var(--muted);
    font-size: clamp(17px, 1.9vw, 20px);
  }
  .promises {
    margin: 0 0 20px;
    padding: 0;
    list-style: none;
    display: grid;
    gap: 8px;
  }
  .promises li {
    padding: 12px 16px;
    border-radius: 16px;
    background: var(--surface);
  }
  .hint {
    max-width: 34em;
    margin: 0 0 16px;
    color: var(--muted);
  }
  label {
    display: block;
    max-width: 420px;
    margin-bottom: 14px;
    font-weight: 700;
    font-size: 14.5px;
  }
  input:not([type='radio']):not([type='checkbox']) {
    display: block;
    width: 100%;
    margin-top: 6px;
    padding: 12px 14px;
    border: 1.5px solid var(--line);
    border-radius: var(--radius-field);
    background: var(--surface);
    color: var(--ink);
    font: inherit;
  }
  fieldset {
    display: grid;
    gap: 8px;
    max-width: 460px;
    margin: 0 0 12px;
    padding: 0;
    border: 0;
  }
  .radio {
    display: flex;
    align-items: center;
    gap: 10px;
    min-height: 48px;
    margin: 0;
    padding: 0 16px;
    border: 1.5px solid var(--line);
    border-radius: 16px;
    background: var(--surface);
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
  .pages {
    display: grid;
    gap: 6px;
    max-width: 460px;
  }
  .recap {
    display: grid;
    grid-template-columns: max-content 1fr;
    gap: 8px 20px;
    margin: 0 0 8px;
  }
  .recap dt {
    color: var(--muted);
    font-weight: 700;
  }
  .recap dd {
    margin: 0;
  }
  .actions {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 10px;
    margin-top: 22px;
  }
  .primary,
  .ghost {
    min-height: 48px;
    padding: 0 24px;
    border-radius: 99px;
    font: inherit;
    font-weight: 700;
    cursor: pointer;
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
  .link {
    padding: 0 6px;
    border: 0;
    background: none;
    color: var(--muted);
    font: inherit;
    font-weight: 700;
    text-decoration: underline;
    cursor: pointer;
  }
  .import {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    margin-top: 12px;
  }
  .error {
    width: 100%;
    margin: 0;
    color: var(--alert);
    font-weight: 700;
  }
  .sr {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
  }
  button:focus-visible,
  input:focus-visible {
    outline: 3px solid var(--accent);
    outline-offset: 3px;
  }
  @media (max-width: 860px) {
    .body {
      grid-template-columns: minmax(0, 1fr);
      gap: 20px;
    }
    .shark {
      order: -1;
      max-width: 160px;
    }
  }
</style>

<script lang="ts">
  import { i18n } from '#lib/i18n.svelte.ts'
  import Checklist from '#lib/components/kit/Checklist.svelte'
  import type { FieldErrors } from '#lib/components/kit/form-errors.ts'
  import type { ActCategory, ObjectiveCategory, ObjectiveStatus } from '#lib/types.ts'

  const CATEGORIES: ObjectiveCategory[] = [
    'medical',
    'administrative',
    'social',
    'physical',
    'mental',
  ]
  const STATUSES: ObjectiveStatus[] = [
    'not_started',
    'in_progress',
    'completed',
    'paused',
    'cancelled',
  ]
  const ACT_CATEGORIES: ActCategory[] = [
    'ffs',
    'vaginoplasty',
    'hrt',
    'orchiectomy',
    'breast_augmentation',
    'voice',
    'hair_removal',
    'civil_status',
    'other',
  ]

  let {
    title = $bindable(),
    description = $bindable(),
    category = $bindable(),
    status = $bindable(),
    targetDate = $bindable(),
    notes = $bindable(),
    actCategory = $bindable(),
    information = $bindable(),
    startSteps = $bindable(),
    editing,
    errors,
  }: {
    title: string
    description: string
    category: ObjectiveCategory
    status: ObjectiveStatus
    targetDate: string
    notes: string
    actCategory: ActCategory | ''
    information: string
    startSteps: { text: string; done: boolean }[]
    /** Editing hides the starting steps: they live in the detail. */
    editing: boolean
    errors: FieldErrors
  } = $props()
</script>

<div>
  <label for="goal-title">{i18n.t('goals.titleLabel')}</label>
  <input
    id="goal-title"
    name="title"
    bind:value={title}
    placeholder={i18n.t('objectives.edit.titlePlaceholder')}
    aria-invalid={Boolean(errors.title)}
    aria-describedby={errors.title ? 'err-title' : undefined}
  />
  {#if errors.title}<p class="error" id="err-title">{i18n.t(errors.title)}</p>{/if}
</div>

<div>
  <label for="goal-description">{i18n.t('goals.descriptionLabel')}</label>
  <textarea id="goal-description" bind:value={description}></textarea>
</div>

<div class="pair">
  <div>
    <label for="goal-category">{i18n.t('goals.categoryLabel')}</label>
    <select id="goal-category" bind:value={category}>
      {#each CATEGORIES as key (key)}
        <option value={key}>{i18n.t(`objectives.categories.${key}`)}</option>
      {/each}
    </select>
  </div>
  <div>
    <label for="goal-status">{i18n.t('goals.statusLabel')}</label>
    <select id="goal-status" bind:value={status}>
      {#each STATUSES as key (key)}
        <option value={key}>{i18n.t(`objectives.detail.statuses.${key}`)}</option>
      {/each}
    </select>
  </div>
</div>

<div>
  <label for="goal-target">{i18n.t('goals.targetLabel')}</label>
  <input id="goal-target" type="date" bind:value={targetDate} />
  {#if targetDate}
    <button type="button" class="link" onclick={() => (targetDate = '')}
      >{i18n.t('goals.removeDate')}</button
    >
  {/if}
</div>

{#if category === 'medical'}
  <div>
    <label for="goal-act">{i18n.t('objectives.act.categoryLabel')}</label>
    <select id="goal-act" bind:value={actCategory}>
      <option value="">{i18n.t('objectives.act.noCategory')}</option>
      {#each ACT_CATEGORIES as key (key)}
        <option value={key}>{i18n.t(`objectives.actCategories.${key}`)}</option>
      {/each}
    </select>
  </div>
  <div>
    <label for="goal-info">{i18n.t('goals.infoTitle')}</label>
    <textarea
      id="goal-info"
      bind:value={information}
      placeholder={i18n.t('objectives.act.informationPlaceholder')}
    ></textarea>
  </div>
{/if}

{#if !editing}
  <div>
    <p class="label">{i18n.t('goals.stepsAtStart')}</p>
    <Checklist
      items={startSteps}
      onchange={(items) => (startSteps = items)}
      onremove={(index) => (startSteps = startSteps.filter((_, i) => i !== index))}
      addLabel={i18n.t('goals.stepAdd')}
    />
  </div>
{/if}

<div>
  <label for="goal-notes">{i18n.t('goals.notesTitle')}</label>
  <textarea
    id="goal-notes"
    bind:value={notes}
    placeholder={i18n.t('objectives.edit.notesPlaceholder')}
  ></textarea>
</div>

<style>
  .pair {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 12px;
  }
  .label {
    margin: 0 0 6px;
    font-weight: 700;
    font-size: 14.5px;
  }
  .link {
    margin-top: 6px;
    padding: 0;
    border: 0;
    background: none;
    color: var(--muted);
    font: inherit;
    text-decoration: underline;
    cursor: pointer;
  }
</style>

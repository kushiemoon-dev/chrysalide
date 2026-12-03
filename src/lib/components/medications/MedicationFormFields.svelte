<script lang="ts">
  import { i18n } from '#lib/i18n.svelte.ts'
  import {
    MEDICATION_TYPES,
    ADMINISTRATION_METHODS,
    DOSAGE_UNITS,
    STOCK_UNITS,
    PILL_ROUTES,
    INJECTION_ROUTES,
    getFrequenciesForMethod,
  } from '#lib/constants.ts'
  import Switch from '#lib/components/kit/Switch.svelte'
  import type { FieldErrors } from '#lib/components/kit/form-errors.ts'
  import type {
    MedicationType,
    AdministrationMethod,
    SchedulingMode,
    PillAdministrationRoute,
    InjectionAdministrationRoute,
  } from '#lib/types.ts'

  let {
    name = $bindable(),
    type = $bindable(),
    dosage = $bindable(),
    unit = $bindable(),
    method = $bindable(),
    frequency = $bindable(),
    startDate = $bindable(),
    pillRoute = $bindable(),
    injectionRoute = $bindable(),
    schedulingMode = $bindable(),
    scheduledTimes = $bindable(),
    stock = $bindable(),
    stockUnit = $bindable(),
    stockAlert = $bindable(),
    boxSize = $bindable(),
    endDate = $bindable(),
    isActive = $bindable(),
    notes = $bindable(),
    editing,
    errors,
  }: {
    name: string
    type: MedicationType
    dosage: string
    unit: string
    method: AdministrationMethod
    frequency: string
    startDate: string
    pillRoute: PillAdministrationRoute | undefined
    injectionRoute: InjectionAdministrationRoute | undefined
    schedulingMode: SchedulingMode
    scheduledTimes: string[]
    stock: string
    stockUnit: string
    stockAlert: string
    boxSize: string
    endDate: string
    isActive: boolean
    notes: string
    /** The edit panel also shows the end date, the active switch and the notes. */
    editing: boolean
    errors: FieldErrors
  } = $props()

  function changeMethod(next: AdministrationMethod) {
    method = next
    const valid = getFrequenciesForMethod(next)
    if (!valid.includes(frequency)) frequency = valid[0]!
  }

  const setTime = (index: number, value: string) =>
    (scheduledTimes = scheduledTimes.map((t, i) => (i === index ? value : t)))
  const removeTime = (index: number) =>
    (scheduledTimes = scheduledTimes.filter((_, i) => i !== index))
</script>

{#snippet error(field: string)}
  {#if errors[field]}<p class="error" id={`err-${field}`}>{i18n.t(errors[field])}</p>{/if}
{/snippet}

<div>
  <label for="med-name">{i18n.t('medications.form.medicationName')}</label>
  <input
    id="med-name"
    name="name"
    bind:value={name}
    placeholder={i18n.t('medications.new.namePlaceholder')}
    aria-invalid={Boolean(errors.name)}
    aria-describedby={errors.name ? 'err-name' : undefined}
  />
  {@render error('name')}
</div>

<div>
  <label for="med-type">{i18n.t('medications.form.type')}</label>
  <select id="med-type" bind:value={type}>
    {#each Object.keys(MEDICATION_TYPES) as key (key)}
      <option value={key}>{i18n.t(`medications.types.${key}`)}</option>
    {/each}
  </select>
</div>

<div class="pair">
  <div>
    <label for="med-dosage">{i18n.t('medications.form.dosage')}</label>
    <input
      id="med-dosage"
      name="dosage"
      type="number"
      step="0.1"
      bind:value={dosage}
      placeholder="2"
      aria-invalid={Boolean(errors.dosage)}
      aria-describedby={errors.dosage ? 'err-dosage' : undefined}
    />
    {@render error('dosage')}
  </div>
  <div>
    <label for="med-unit">{i18n.t('medications.form.unit')}</label>
    <select id="med-unit" bind:value={unit}>
      {#each DOSAGE_UNITS as u (u)}<option value={u}>{u}</option>{/each}
    </select>
  </div>
</div>

<div>
  <label for="med-method">{i18n.t('medications.form.method')}</label>
  <select
    id="med-method"
    value={method}
    onchange={(e) => changeMethod(e.currentTarget.value as AdministrationMethod)}
  >
    {#each Object.keys(ADMINISTRATION_METHODS) as key (key)}
      <option value={key}>{i18n.t(`medications.methods.${key}`)}</option>
    {/each}
  </select>
</div>

{#if method === 'pill'}
  <div>
    <label for="med-pill-route">{i18n.t('medications.form.pillRoute')}</label>
    <select
      id="med-pill-route"
      value={pillRoute ?? ''}
      onchange={(e) =>
        (pillRoute = (e.currentTarget.value as PillAdministrationRoute) || undefined)}
    >
      <option value="">{i18n.t('medications.form.selectPlaceholder')}</option>
      {#each Object.keys(PILL_ROUTES) as key (key)}
        <option value={key}>{i18n.t(`medications.pillRoutes.${key}`)}</option>
      {/each}
    </select>
  </div>
{/if}

{#if method === 'injection'}
  <div>
    <label for="med-injection-route">{i18n.t('medications.form.injectionRoute')}</label>
    <select
      id="med-injection-route"
      value={injectionRoute ?? ''}
      onchange={(e) =>
        (injectionRoute = (e.currentTarget.value as InjectionAdministrationRoute) || undefined)}
    >
      <option value="">{i18n.t('medications.form.selectPlaceholder')}</option>
      {#each Object.keys(INJECTION_ROUTES) as key (key)}
        <option value={key}>{i18n.t(`medications.injectionRoutes.${key}`)}</option>
      {/each}
    </select>
  </div>
{/if}

<div>
  <label for="med-frequency">{i18n.t('medications.form.frequency')}</label>
  <select id="med-frequency" bind:value={frequency}>
    {#each getFrequenciesForMethod(method) as f (f)}
      <option value={f}>{i18n.t(`medications.frequencies.${f}`)}</option>
    {/each}
  </select>
</div>

<div class="pair">
  <div>
    <label for="med-start">{i18n.t('medications.form.startDate')}</label>
    <input
      id="med-start"
      name="startDate"
      type="date"
      bind:value={startDate}
      aria-invalid={Boolean(errors.startDate)}
      aria-describedby={errors.startDate ? 'err-startDate' : undefined}
    />
    {@render error('startDate')}
  </div>
  {#if editing}
    <div>
      <label for="med-end">{i18n.t('medications.form.endDate')}</label>
      <input
        id="med-end"
        name="endDate"
        type="date"
        bind:value={endDate}
        aria-invalid={Boolean(errors.endDate)}
        aria-describedby={errors.endDate ? 'err-endDate' : undefined}
      />
      {@render error('endDate')}
    </div>
  {/if}
</div>

{#if editing}
  <Switch
    checked={isActive}
    label={i18n.t('medications.form.activeLabel')}
    description={i18n.t('medications.form.activeDescription')}
    onchange={(value) => (isActive = value)}
  />
{/if}

<Switch
  checked={schedulingMode === 'advanced'}
  label={i18n.t('medications.new.advancedMode')}
  description={i18n.t('medications.new.advancedModeDescription')}
  onchange={(value) => (schedulingMode = value ? 'advanced' : 'simple')}
/>

{#if schedulingMode === 'advanced'}
  <div class="times">
    <p class="hint">{i18n.t('medications.new.advancedModeHint')}</p>
    {#each scheduledTimes as time, index (index)}
      <div class="time-row">
        <input
          type="time"
          name={index === 0 ? 'scheduledTimes' : undefined}
          aria-label={`${i18n.t('meds.logTime')} ${index + 1}`}
          value={time}
          aria-invalid={Boolean(errors.scheduledTimes) && !time}
          oninput={(e) => setTime(index, e.currentTarget.value)}
        />
        {#if scheduledTimes.length > 1}
          <button type="button" class="ghost" onclick={() => removeTime(index)}>
            {i18n.t('common.delete')}
          </button>
        {/if}
      </div>
    {/each}
    {@render error('scheduledTimes')}
    <button
      type="button"
      class="ghost"
      onclick={() => (scheduledTimes = [...scheduledTimes, '12:00'])}
    >
      {i18n.t('medications.new.addTime')}
    </button>
  </div>
{/if}

<div class="pair">
  <div>
    <label for="med-stock">{i18n.t('medications.form.stock')}</label>
    <input
      id="med-stock"
      name="stock"
      type="number"
      step="0.1"
      bind:value={stock}
      placeholder="30"
      aria-invalid={Boolean(errors.stock)}
      aria-describedby={errors.stock ? 'err-stock' : undefined}
    />
    {@render error('stock')}
  </div>
  <div>
    <label for="med-stock-unit">{i18n.t('medications.form.stockUnit')}</label>
    <select id="med-stock-unit" bind:value={stockUnit}>
      <option value="">{i18n.t('medications.form.selectPlaceholder')}</option>
      {#each STOCK_UNITS as u (u)}
        <option value={u}>{i18n.t(`medications.stockUnits.${u}`)}</option>
      {/each}
    </select>
  </div>
</div>

<div class="pair">
  <div>
    <label for="med-alert">{i18n.t('medications.form.lowStockAlert')}</label>
    <input
      id="med-alert"
      name="stockAlert"
      type="number"
      step="0.1"
      bind:value={stockAlert}
      placeholder="7"
      aria-invalid={Boolean(errors.stockAlert)}
      aria-describedby={errors.stockAlert ? 'err-stockAlert' : undefined}
    />
    {@render error('stockAlert')}
  </div>
  <div>
    <label for="med-box">{i18n.t('meds.boxSizeOptional')}</label>
    <input
      id="med-box"
      name="boxSize"
      type="number"
      bind:value={boxSize}
      aria-invalid={Boolean(errors.boxSize)}
      aria-describedby={errors.boxSize ? 'err-boxSize' : undefined}
    />
    {@render error('boxSize')}
  </div>
</div>

{#if editing}
  <div>
    <label for="med-notes">{i18n.t('medications.form.notesTitle')}</label>
    <textarea
      id="med-notes"
      bind:value={notes}
      placeholder={i18n.t('medications.form.notesPlaceholder')}
    ></textarea>
  </div>
{/if}

<style>
  .pair {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 12px;
  }
  .times {
    display: grid;
    gap: 8px;
  }
  .hint {
    margin: 0;
    color: var(--muted);
    font-size: 14.5px;
  }
  .time-row {
    display: flex;
    align-items: center;
    gap: 8px;
  }
  .time-row input {
    margin-top: 0;
  }
  .ghost {
    align-self: start;
    min-height: 40px;
    padding: 0 16px;
    border: 1.5px solid var(--line);
    border-radius: 99px;
    background: none;
    color: var(--ink);
    font: inherit;
    font-weight: 700;
    cursor: pointer;
  }
</style>

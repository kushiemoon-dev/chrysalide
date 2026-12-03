<script lang="ts">
  import { i18n } from '#lib/i18n.svelte.ts'
  import { addMedication, getMedication, updateMedication, recordTreatmentChange } from '#lib/db.ts'
  import { COMMON_MEDICATIONS } from '#lib/constants.ts'
  import { toDateInput, fromDateInput } from '#lib/date-input.ts'
  import { parseOptionalNumberInput } from '#lib/utils.ts'
  import { validateMedication, isDraftComplete } from '#lib/pages/medication-form.ts'
  import { focusFirstError, type FieldErrors } from '#lib/components/kit/form-errors.ts'
  import { showToast } from '#lib/components/kit/toast.svelte.ts'
  import FormPanel from '#lib/components/kit/FormPanel.svelte'
  import MedicationFormFields from './MedicationFormFields.svelte'
  import type {
    Medication,
    MedicationType,
    AdministrationMethod,
    SchedulingMode,
    PillAdministrationRoute,
    InjectionAdministrationRoute,
  } from '#lib/types.ts'

  let {
    open,
    med,
    onclose,
    onsaved,
  }: {
    open: boolean
    /** The treatment being edited; absent for a new one. */
    med?: Medication
    onclose: () => void
    onsaved: (id: number) => void
  } = $props()

  let name = $state('')
  let type = $state<MedicationType>('estrogen')
  let dosage = $state('')
  let unit = $state('mg')
  let frequency = $state('1x/jour')
  let method = $state<AdministrationMethod>('pill')
  let startDate = $state(toDateInput(new Date()))
  let endDate = $state('')
  let stock = $state('')
  let stockUnit = $state('')
  let stockAlert = $state('')
  let boxSize = $state('')
  let notes = $state('')
  let isActive = $state(true)
  let schedulingMode = $state<SchedulingMode>('simple')
  let scheduledTimes = $state<string[]>(['09:00'])
  let pillRoute = $state<PillAdministrationRoute | undefined>()
  let injectionRoute = $state<InjectionAdministrationRoute | undefined>()
  let errors = $state<FieldErrors>({})
  let saving = $state(false)
  let panel = $state<HTMLElement>()

  // Fill the fields each time the panel opens, from the treatment or from defaults
  $effect(() => {
    if (!open) return
    errors = {}
    name = med?.name ?? ''
    type = med?.type ?? 'estrogen'
    dosage = med?.dosage?.toString() ?? ''
    unit = med?.unit ?? 'mg'
    frequency = med?.frequency ?? '1x/jour'
    method = med?.method ?? 'pill'
    startDate = toDateInput(med ? new Date(med.startDate) : new Date())
    endDate = med?.endDate ? toDateInput(new Date(med.endDate)) : ''
    stock = med?.stock?.toString() ?? ''
    stockUnit = med?.stockUnit ?? ''
    stockAlert = med?.stockAlert?.toString() ?? ''
    boxSize = med?.boxSize?.toString() ?? ''
    notes = med?.notes ?? ''
    isActive = med?.isActive ?? true
    schedulingMode = med?.schedulingMode ?? 'simple'
    scheduledTimes = med?.scheduledTimes ?? ['09:00']
    pillRoute = med?.pillRoute
    injectionRoute = med?.injectionRoute
  })

  function pickCommon(event: Event & { currentTarget: HTMLSelectElement }) {
    const found = COMMON_MEDICATIONS.find((m) => m.name === event.currentTarget.value)
    if (!found) return
    name = found.name
    type = found.type
    dosage = found.defaultDosage.toString()
    unit = found.defaultUnit
    method = found.method
    frequency = found.frequency
  }

  async function recordChanges(before: Medication, nextDosage: number) {
    if (before.dosage !== nextDosage || before.unit !== unit)
      await recordTreatmentChange(
        before,
        'dosage_change',
        `${before.dosage}${before.unit}`,
        `${nextDosage}${unit}`
      )
    if (before.method !== method)
      await recordTreatmentChange(
        before,
        'method_change',
        i18n.t(`medications.methods.${before.method}`),
        i18n.t(`medications.methods.${method}`)
      )
    if (before.frequency !== frequency)
      await recordTreatmentChange(before, 'frequency_change', before.frequency, frequency)
    if (before.isActive !== isActive)
      await recordTreatmentChange(
        before,
        isActive ? 'resumed' : 'stopped',
        i18n.t(`medications.edit.status${before.isActive ? 'Active' : 'Stopped'}`),
        i18n.t(`medications.edit.status${isActive ? 'Active' : 'Stopped'}`)
      )
  }

  async function save() {
    errors = validateMedication({
      name,
      dosage,
      frequency,
      method,
      startDate,
      endDate: med ? endDate : undefined,
      schedulingMode,
      scheduledTimes,
      stock,
      stockAlert,
      boxSize,
    })
    if (Object.keys(errors).length > 0) {
      const form = panel?.closest('form')
      if (form) focusFirstError(form, errors)
      return
    }

    saving = true
    try {
      const nextDosage = parseFloat(dosage)
      const fields = {
        name: name.trim(),
        type,
        dosage: nextDosage,
        unit,
        frequency,
        method,
        startDate: fromDateInput(startDate),
        stock: parseOptionalNumberInput(stock),
        stockUnit: stockUnit || undefined,
        stockAlert: parseOptionalNumberInput(stockAlert),
        boxSize: parseOptionalNumberInput(boxSize),
        schedulingMode,
        scheduledTimes: schedulingMode === 'advanced' ? [...scheduledTimes] : undefined,
        pillRoute: method === 'pill' ? pillRoute : undefined,
        injectionRoute: method === 'injection' ? injectionRoute : undefined,
      }

      if (med?.id !== undefined) {
        const before = (await getMedication(med.id)) ?? med
        await recordChanges(before, nextDosage)
        await updateMedication(med.id, {
          ...fields,
          endDate: endDate ? fromDateInput(endDate) : undefined,
          notes: notes || undefined,
          isActive,
          ...(before.draft && isDraftComplete(fields) ? { draft: false } : {}),
        })
        showToast(i18n.t('meds.saved'))
        onsaved(med.id)
      } else {
        const id = (await addMedication({ ...fields, isActive: true })) as number
        const created = await getMedication(id)
        if (created)
          await recordTreatmentChange(
            created,
            'started',
            undefined,
            `${dosage}${unit} ${frequency}`
          )
        showToast(i18n.t('meds.saved'))
        onsaved(id)
      }
    } finally {
      saving = false
    }
  }
</script>

<FormPanel
  {open}
  title={i18n.t(med ? 'meds.panelEdit' : 'meds.panelNew')}
  {onclose}
  onsubmit={save}
  submitLabel={saving ? i18n.t('common.saving') : undefined}
>
  <span bind:this={panel} hidden></span>
  {#if !med}
    <div>
      <label for="med-common">{i18n.t('meds.fromCommon')}</label>
      <select id="med-common" onchange={pickCommon}>
        <option value="">{i18n.t('medications.new.commonPlaceholder')}</option>
        {#each COMMON_MEDICATIONS as common (common.name)}
          <option value={common.name}>{common.name}</option>
        {/each}
      </select>
    </div>
  {/if}
  <MedicationFormFields
    bind:name
    bind:type
    bind:dosage
    bind:unit
    bind:method
    bind:frequency
    bind:startDate
    bind:pillRoute
    bind:injectionRoute
    bind:schedulingMode
    bind:scheduledTimes
    bind:stock
    bind:stockUnit
    bind:stockAlert
    bind:boxSize
    bind:endDate
    bind:isActive
    bind:notes
    editing={med !== undefined}
    {errors}
  />
</FormPanel>

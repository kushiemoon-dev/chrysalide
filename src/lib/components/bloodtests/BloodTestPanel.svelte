<script lang="ts">
  import { i18n } from '#lib/i18n.svelte.ts'
  import { addBloodTest, updateBloodTest } from '#lib/db.ts'
  import { BLOOD_MARKERS, convertToCanonicalUnit } from '#lib/constants.ts'
  import { toDateInput, fromDateInput } from '#lib/date-input.ts'
  import { validateBloodTest } from '#lib/pages/bloodtests.ts'
  import { focusFirstError, type FieldErrors } from '#lib/components/kit/form-errors.ts'
  import { showToast } from '#lib/components/kit/toast.svelte.ts'
  import FormPanel from '#lib/components/kit/FormPanel.svelte'
  import BloodTestFormFields, {
    EMPTY_MARKER_VALUES,
    DEFAULT_MARKER_UNITS,
  } from './BloodTestFormFields.svelte'
  import type { RangeContext } from '#lib/profile.ts'
  import type { BloodMarker, BloodTest, BloodTestResult } from '#lib/types.ts'

  let {
    open,
    test,
    context,
    onclose,
    onsaved,
  }: {
    open: boolean
    test?: BloodTest
    context: RangeContext
    onclose: () => void
    onsaved: (id: number) => void
  } = $props()

  let date = $state(toDateInput(new Date()))
  let lab = $state('')
  let practitionerId = $state<number | undefined>()
  let notes = $state('')
  let photo = $state<string | undefined>()
  let markerValues = $state<Record<BloodMarker, string>>({ ...EMPTY_MARKER_VALUES })
  let markerUnits = $state<Record<BloodMarker, string>>({ ...DEFAULT_MARKER_UNITS })
  let errors = $state<FieldErrors>({})
  let marker = $state<HTMLElement>()

  $effect(() => {
    if (!open) return
    errors = {}
    date = toDateInput(test ? new Date(test.date) : new Date())
    lab = test?.lab ?? ''
    practitionerId = test?.practitionerId
    notes = test?.notes ?? ''
    photo = test?.documentPhoto
    markerUnits = { ...DEFAULT_MARKER_UNITS }
    // Build, then assign once: writing into the state this effect also reads would loop
    const values = { ...EMPTY_MARKER_VALUES }
    for (const r of test?.results ?? []) values[r.marker] = String(r.value)
    markerValues = values
  })

  async function save() {
    const lines = (Object.keys(markerValues) as BloodMarker[]).map((m) => ({
      marker: m,
      value: markerValues[m],
    }))
    errors = validateBloodTest({ date, results: lines })
    if (Object.keys(errors).length > 0) {
      const form = marker?.closest('form')
      if (form) focusFirstError(form, errors)
      return
    }

    const results: BloodTestResult[] = lines
      .filter((l) => l.value.trim() !== '' && Number.isFinite(Number(l.value)))
      .map((l) => ({
        marker: l.marker,
        value: convertToCanonicalUnit(l.marker, Number(l.value), markerUnits[l.marker]),
        unit: BLOOD_MARKERS[l.marker].unit,
      }))
    const fields = {
      date: fromDateInput(date),
      lab: lab || undefined,
      practitionerId,
      results,
      notes: notes || undefined,
      documentPhoto: photo,
    }
    let id: number
    if (test?.id !== undefined) {
      await updateBloodTest(test.id, fields)
      id = test.id
    } else {
      id = (await addBloodTest(fields)) as number
    }
    showToast(i18n.t('bloods.saved'))
    onsaved(id)
  }
</script>

<FormPanel
  {open}
  title={i18n.t(test ? 'bloods.panelEdit' : 'bloods.panelNew')}
  {onclose}
  onsubmit={save}
>
  <span bind:this={marker} hidden></span>
  <BloodTestFormFields
    bind:date
    bind:lab
    bind:practitionerId
    bind:notes
    bind:photo
    bind:markerValues
    bind:markerUnits
    {context}
    {errors}
  />
</FormPanel>

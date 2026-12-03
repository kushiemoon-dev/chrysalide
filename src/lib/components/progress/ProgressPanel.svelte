<script lang="ts">
  import { i18n } from '#lib/i18n.svelte.ts'
  import { addPhysicalProgress, updatePhysicalProgress } from '#lib/db.ts'
  import { toDateInput, fromDateInput } from '#lib/date-input.ts'
  import { focusFirstError, type FieldErrors } from '#lib/components/kit/form-errors.ts'
  import { showToast } from '#lib/components/kit/toast.svelte.ts'
  import FormPanel from '#lib/components/kit/FormPanel.svelte'
  import ProgressFormFields from './ProgressFormFields.svelte'
  import { MEASUREMENT_KEYS } from './measurements'
  import type { Measurements, PhysicalProgress } from '#lib/types.ts'

  let {
    entry,
    onclose,
    onsaved,
  }: { entry?: PhysicalProgress; onclose: () => void; onsaved: (id: number) => void } = $props()

  const blank = () =>
    Object.fromEntries(MEASUREMENT_KEYS.map((k) => [k, ''])) as Record<keyof Measurements, string>

  let date = $state(toDateInput(new Date()))
  let photos = $state<string[]>([])
  let measures = $state<Record<keyof Measurements, string>>(blank())
  let tags = $state<string[]>([])
  let notes = $state('')
  let errors = $state<FieldErrors>({})
  let marker = $state<HTMLElement>()

  $effect(() => {
    errors = {}
    date = toDateInput(entry ? new Date(entry.date) : new Date())
    photos = [...(entry?.photos ?? [])]
    const next = blank()
    for (const key of MEASUREMENT_KEYS) {
      const value = entry?.measurements?.[key]
      if (value !== undefined) next[key] = String(value)
    }
    measures = next
    tags = [...(entry?.tags ?? [])]
    notes = entry?.notes ?? ''
  })

  const asNumber = (raw: unknown) => {
    const text = String(raw ?? '').trim()
    return text !== '' && Number.isFinite(Number(text)) ? Number(text) : undefined
  }

  async function save() {
    const measurements: Measurements = {}
    for (const key of MEASUREMENT_KEYS) {
      const value = asNumber(measures[key])
      if (value !== undefined) measurements[key] = value
    }
    errors = {}
    if (!date) errors.date = 'prog.errors.date'
    else if (photos.length === 0 && Object.keys(measurements).length === 0 && !notes.trim())
      errors.empty = 'prog.errors.empty'
    if (Object.keys(errors).length > 0) {
      const form = marker?.closest('form')
      if (form) focusFirstError(form, errors)
      return
    }
    const fields = {
      date: fromDateInput(date),
      measurements: Object.keys(measurements).length > 0 ? measurements : undefined,
      photos: photos.length > 0 ? [...photos] : undefined,
      notes: notes.trim() || undefined,
      tags: tags.length > 0 ? [...tags] : undefined,
    }
    let id: number
    if (entry?.id !== undefined) {
      await updatePhysicalProgress(entry.id, fields)
      id = entry.id
    } else {
      id = (await addPhysicalProgress(fields)) as number
    }
    showToast(i18n.t('prog.saved'))
    onsaved(id)
  }
</script>

<FormPanel
  open={true}
  title={i18n.t(entry ? 'prog.panelEdit' : 'prog.panelNew')}
  {onclose}
  onsubmit={save}
>
  <span bind:this={marker} hidden></span>
  <ProgressFormFields bind:date bind:photos bind:measures bind:tags bind:notes {errors} />
</FormPanel>

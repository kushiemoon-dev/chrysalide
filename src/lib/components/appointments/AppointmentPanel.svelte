<script lang="ts">
  import { i18n } from '#lib/i18n.svelte.ts'
  import {
    addAppointment,
    updateAppointment,
    getAppointment,
    getPractitioner,
    getObjectives,
    findOrCreatePractitioner,
    incrementPractitionerUsage,
  } from '#lib/db.ts'
  import { toDateInput, fromDateInput } from '#lib/date-input.ts'
  import { rebookDraft } from '#lib/pages/appointments.ts'
  import { focusFirstError, type FieldErrors } from '#lib/components/kit/form-errors.ts'
  import { showToast } from '#lib/components/kit/toast.svelte.ts'
  import FormPanel from '#lib/components/kit/FormPanel.svelte'
  import AppointmentFormFields from './AppointmentFormFields.svelte'
  import type { Appointment, AppointmentType, Objective } from '#lib/types.ts'

  let {
    open,
    appointment,
    rebookFrom,
    forPractitioner,
    onclose,
    onsaved,
  }: {
    open: boolean
    appointment?: Appointment
    /** Pre-fill a new appointment from a past one (who, where, what kind, cost). */
    rebookFrom?: number
    /** Pre-fill a new appointment with a practitioner from the team. */
    forPractitioner?: number
    onclose: () => void
    onsaved: (id: number) => void
  } = $props()

  let objectives = $state<Objective[]>([])
  let date = $state(toDateInput(new Date()))
  let time = $state('')
  let type = $state<AppointmentType>('general')
  let doctor = $state('')
  let practitionerId = $state<number | undefined>()
  let location = $state('')
  let notes = $state('')
  let cost = $state('')
  let reminderMinutes = $state('')
  let objectiveId = $state('')
  let errors = $state<FieldErrors>({})
  let marker = $state<HTMLElement>()

  function fill(a: Partial<Appointment> | undefined) {
    date = a?.date ? toDateInput(new Date(a.date)) : toDateInput(new Date())
    time = a?.time ?? ''
    type = a?.type ?? 'general'
    doctor = a?.doctor ?? ''
    practitionerId = a?.practitionerId
    location = a?.location ?? ''
    notes = a?.notes ?? ''
    cost = a?.cost?.toString() ?? ''
    reminderMinutes = a?.reminderMinutes?.toString() ?? ''
    objectiveId = a?.objectiveId?.toString() ?? ''
  }

  $effect(() => {
    if (!open) return
    errors = {}
    void getObjectives().then((all) => (objectives = all))
    if (appointment) fill(appointment)
    else if (rebookFrom !== undefined)
      void getAppointment(rebookFrom).then((past) => fill(past ? rebookDraft(past) : undefined))
    else if (forPractitioner !== undefined)
      void getPractitioner(forPractitioner).then((p) =>
        fill(
          p
            ? { type: p.specialty, doctor: p.name, practitionerId: p.id, location: p.location }
            : undefined
        )
      )
    else fill(undefined)
  })

  async function save() {
    errors = date ? {} : { date: 'appts.errors.date' }
    if (Object.keys(errors).length > 0) {
      const form = marker?.closest('form')
      if (form) focusFirstError(form, errors)
      return
    }
    try {
      let finalPractitionerId = practitionerId
      if (doctor && !practitionerId)
        finalPractitionerId = await findOrCreatePractitioner(doctor, type)
      else if (practitionerId) await incrementPractitionerUsage(practitionerId)

      const fields = {
        date: fromDateInput(date),
        time: time || undefined,
        type,
        doctor: doctor || undefined,
        practitionerId: finalPractitionerId,
        location: location || undefined,
        notes: notes || undefined,
        cost: cost ? parseFloat(cost) : undefined,
        reminderMinutes: reminderMinutes ? parseInt(reminderMinutes) : undefined,
        objectiveId: objectiveId ? parseInt(objectiveId) : undefined,
      }
      let id: number
      if (appointment?.id !== undefined) {
        await updateAppointment(appointment.id, fields)
        id = appointment.id
      } else {
        id = (await addAppointment(fields)) as number
      }
      showToast(i18n.t('appts.saved'))
      onsaved(id)
    } catch (error) {
      console.error('[Appointments] save failed:', error)
      showToast(i18n.t('appts.saveError'))
    }
  }
</script>

<FormPanel
  {open}
  title={i18n.t(appointment ? 'appts.panelEdit' : 'appts.panelNew')}
  {onclose}
  onsubmit={save}
>
  <span bind:this={marker} hidden></span>
  <AppointmentFormFields
    bind:date
    bind:time
    bind:type
    bind:doctor
    bind:practitionerId
    bind:location
    bind:notes
    bind:cost
    bind:reminderMinutes
    bind:objectiveId
    {objectives}
    {errors}
  />
</FormPanel>

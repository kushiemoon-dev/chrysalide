<script lang="ts">
  import { i18n } from '#lib/i18n.svelte.ts'
  import { APPOINTMENT_TYPES, REMINDER_TIMES } from '#lib/constants.ts'
  import { getModulePreferences } from '#lib/notifications.ts'
  import type { FieldErrors } from '#lib/components/kit/form-errors.ts'
  import type { AppointmentType, Objective } from '#lib/types.ts'
  import PractitionerInput from '#lib/components/practitioners/PractitionerInput.svelte'

  const TYPES = Object.keys(APPOINTMENT_TYPES) as AppointmentType[]
  const costTrackingEnabled = getModulePreferences().costTrackingEnabled

  let {
    date = $bindable(),
    time = $bindable(),
    type = $bindable(),
    doctor = $bindable(),
    practitionerId = $bindable(),
    location = $bindable(),
    notes = $bindable(),
    cost = $bindable(),
    reminderMinutes = $bindable(),
    objectiveId = $bindable(),
    objectives,
    errors,
  }: {
    date: string
    time: string
    type: AppointmentType
    doctor: string
    practitionerId: number | undefined
    location: string
    notes: string
    cost: string
    reminderMinutes: string
    objectiveId: string
    objectives: Objective[]
    errors: FieldErrors
  } = $props()
</script>

<div>
  <label for="apt-type">{i18n.t('appointments.form.typeLabel')}</label>
  <select id="apt-type" bind:value={type}>
    {#each TYPES as t (t)}
      <option value={t}>{i18n.t('appointments.types.' + t)}</option>
    {/each}
  </select>
</div>

<div>
  <label for="doctor">{i18n.t('appointments.form.practitionerLabel')}</label>
  <PractitionerInput
    id="doctor"
    bind:value={doctor}
    bind:practitionerId
    specialty={type}
    placeholder={i18n.t('appointments.form.practitionerPlaceholder')}
    onSelect={(practitioner) => {
      if (practitioner.location && !location) location = practitioner.location
    }}
  />
</div>

<div>
  <label for="location">{i18n.t('appointments.form.locationLabel')}</label>
  <input
    id="location"
    type="text"
    bind:value={location}
    placeholder={i18n.t('appointments.form.locationPlaceholder')}
  />
</div>

<div class="pair">
  <div>
    <label for="date">{i18n.t('appointments.form.dateLabel')}</label>
    <input
      id="date"
      name="date"
      type="date"
      bind:value={date}
      aria-invalid={Boolean(errors.date)}
      aria-describedby={errors.date ? 'err-date' : undefined}
    />
    {#if errors.date}<p class="error" id="err-date">{i18n.t(errors.date)}</p>{/if}
  </div>
  <div>
    <label for="time">{i18n.t('appointments.form.timeLabel')}</label>
    <input id="time" type="time" bind:value={time} />
  </div>
</div>

<div class="pair">
  <div>
    <label for="reminder">{i18n.t('appointments.form.reminderTitle')}</label>
    <select id="reminder" bind:value={reminderMinutes}>
      <option value="">{i18n.t('appointments.form.noReminder')}</option>
      {#each REMINDER_TIMES as r (r.value)}
        <option value={String(r.value)}>{i18n.t('appointments.reminderTimes.' + r.value)}</option>
      {/each}
    </select>
  </div>
  {#if costTrackingEnabled}
    <div>
      <label for="cost">{i18n.t('appointments.form.costLabel')}</label>
      <input
        id="cost"
        type="number"
        step="0.01"
        min="0"
        bind:value={cost}
        placeholder={i18n.t('appointments.form.costPlaceholder')}
      />
    </div>
  {/if}
</div>

<div>
  <label for="objective">{i18n.t('appointments.form.linkedObjective')}</label>
  <select id="objective" bind:value={objectiveId}>
    <option value="">{i18n.t('appointments.form.noLinkedObjective')}</option>
    {#each objectives as objective (objective.id)}
      <option value={String(objective.id)}>{objective.title}</option>
    {/each}
  </select>
</div>

<div>
  <label for="notes">{i18n.t('appointments.form.notesLabel')}</label>
  <textarea id="notes" bind:value={notes} placeholder={i18n.t('appointments.form.notesPlaceholder')}
  ></textarea>
</div>

<style>
  .pair {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 12px;
  }
</style>

<script lang="ts">
  import { format } from 'date-fns'
  import { goto } from '$app/navigation'
  import { i18n, getDateLocale } from '#lib/i18n.svelte.ts'
  import {
    getAppointmentWithPractitioner,
    getObjective,
    updateAppointment,
    deleteAppointment,
  } from '#lib/db.ts'
  import { isAppointmentPast, formatCurrency } from '#lib/utils.ts'
  import { getModulePreferences } from '#lib/notifications.ts'
  import Checklist from '#lib/components/kit/Checklist.svelte'
  import { showToast } from '#lib/components/kit/toast.svelte.ts'
  import type { Appointment, Objective, Practitioner, PrepItem } from '#lib/types.ts'

  let { appointment, onchange }: { appointment: Appointment; onchange: () => void } = $props()

  const locale = () => getDateLocale(i18n.locale)
  const costTracking = getModulePreferences().costTrackingEnabled

  let practitioner = $state<Practitioner | null>(null)
  let objective = $state<Objective | undefined>()
  let notes = $state('')
  let past = $derived(isAppointmentPast(appointment))
  let place = $derived(appointment.location ?? practitioner?.location)
  let who = $derived(appointment.doctor ?? practitioner?.name)

  $effect(() => {
    notes = appointment.notes ?? ''
    const id = appointment.id
    if (id === undefined) return
    void getAppointmentWithPractitioner(id).then(
      (found) => (practitioner = found?.practitioner ?? null)
    )
    void (appointment.objectiveId !== undefined
      ? getObjective(appointment.objectiveId).then((o) => (objective = o))
      : Promise.resolve((objective = undefined)))
  })

  async function setPrep(items: PrepItem[]) {
    if (appointment.id === undefined) return
    await updateAppointment(appointment.id, { prepNotes: items })
    onchange()
  }

  async function saveNotes() {
    if (appointment.id === undefined) return
    await updateAppointment(appointment.id, { notes: notes.trim() || undefined })
    showToast(i18n.t('appts.pastSaved'))
    onchange()
  }

  async function cancel() {
    if (appointment.id === undefined || !confirm(i18n.t('appts.cancelConfirm'))) return
    await deleteAppointment(appointment.id)
    showToast(i18n.t('appts.cancelled'))
    await goto('/appointments')
    onchange()
  }

  const directions = (text: string) =>
    `https://www.openstreetmap.org/search?query=${encodeURIComponent(text)}`
</script>

<p class="sub">{i18n.t(`appointments.types.${appointment.type}`)}</p>
<h2 class="title">
  {format(new Date(appointment.date), 'EEEE d MMMM', { locale: locale() })}
  {#if appointment.time}<span class="time">, {appointment.time}</span>{/if}
</h2>
{#if past}<p class="sub">{i18n.t('appointments.detail.pastBadge')}</p>{/if}

<div class="acts">
  {#if past}
    <a class="primary" href={`/appointments/new?from=${appointment.id}`}>{i18n.t('appts.rebook')}</a
    >
  {/if}
  <a class="ghost" href={`/appointments/${appointment.id}/edit`}>{i18n.t('appts.edit')}</a>
</div>

{#if who || place}
  <section>
    <h3>{i18n.t('appts.whoWhere')}</h3>
    {#if who}<p><b>{who}</b></p>{/if}
    {#if place}<p>{place}</p>{/if}
    <p class="links">
      {#if place}
        <a href={directions(place)} target="_blank" rel="noopener noreferrer"
          >{i18n.t('appts.directions')}</a
        >
      {/if}
      {#if practitioner?.phone}
        <a href={`tel:${practitioner.phone}`}>{i18n.t('appts.call')}</a>
      {/if}
      {#if practitioner?.id}
        <a href={`/practitioners/${practitioner.id}`}>{i18n.t('appts.practitionerPage')}</a>
      {/if}
    </p>
  </section>
{/if}

{#if past}
  <section>
    <h3>{i18n.t('appts.pastTitle')}</h3>
    <textarea
      aria-label={i18n.t('appts.pastTitle')}
      placeholder={i18n.t('appts.pastPlaceholder')}
      bind:value={notes}
    ></textarea>
    <button type="button" class="ghost" onclick={saveNotes}>{i18n.t('appts.pastSave')}</button>
  </section>
{:else}
  <section>
    <h3>{i18n.t('appts.prepTitle')}</h3>
    <Checklist
      items={appointment.prepNotes ?? []}
      onchange={setPrep}
      addLabel={i18n.t('appts.prepAdd')}
    />
  </section>
  {#if appointment.notes}
    <section>
      <h3>{i18n.t('appointments.detail.notesTitle')}</h3>
      <p>{appointment.notes}</p>
    </section>
  {/if}
  <section>
    <h3>{i18n.t('appts.reminderTitle')}</h3>
    <p>
      {appointment.reminderMinutes
        ? i18n.t(`appointments.reminderTimes.${appointment.reminderMinutes}`)
        : i18n.t('appts.noReminder')}
    </p>
  </section>
{/if}

{#if objective}
  <section>
    <h3>{i18n.t('appts.objectiveTitle')}</h3>
    <p><a href={`/objectives/${objective.id}`}>{objective.title}</a></p>
  </section>
{/if}

{#if costTracking && appointment.cost}
  <section>
    <h3>{i18n.t('appts.costDetail')}</h3>
    <p>{formatCurrency(appointment.cost, i18n.locale)}</p>
  </section>
{/if}

{#if !past}
  <button type="button" class="danger" onclick={cancel}>{i18n.t('appts.cancel')}</button>
{/if}

<style>
  .sub {
    margin: 0;
    color: var(--muted);
    font-size: 15px;
  }
  .title {
    margin: 2px 0 0;
    font-family: var(--font-display);
    font-size: 32px;
    line-height: 1.05;
    letter-spacing: -0.02em;
  }
  .time {
    color: var(--muted);
  }
  .acts {
    display: flex;
    flex-wrap: wrap;
    gap: 10px;
    margin: 16px 0 6px;
  }
  section {
    margin-top: 24px;
  }
  h3 {
    margin: 0 0 8px;
    font-family: var(--font-body);
    font-size: 14.5px;
    color: var(--muted);
  }
  p {
    margin: 0 0 4px;
  }
  .links {
    display: flex;
    flex-wrap: wrap;
    gap: 14px;
    margin-top: 8px;
  }
  .links a,
  section p a {
    color: var(--ink);
    font-weight: 700;
  }
  textarea {
    display: block;
    width: 100%;
    min-height: 110px;
    margin-bottom: 10px;
    padding: 12px 14px;
    border: 1.5px solid var(--line);
    border-radius: var(--radius-field);
    background: var(--bg);
    color: var(--ink);
    font: inherit;
    resize: vertical;
  }
  .primary,
  .ghost,
  .danger {
    display: inline-flex;
    align-items: center;
    min-height: 44px;
    padding: 0 20px;
    border-radius: 99px;
    font: inherit;
    font-weight: 700;
    text-decoration: none;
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
  .danger {
    margin-top: 28px;
    border: 1.5px solid var(--alert);
    background: none;
    color: var(--alert);
  }
  a:focus-visible,
  button:focus-visible,
  textarea:focus-visible {
    outline: 3px solid var(--accent);
    outline-offset: 2px;
  }
</style>

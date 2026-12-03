<script lang="ts">
  import { format } from 'date-fns'
  import { goto } from '$app/navigation'
  import { i18n, getDateLocale } from '#lib/i18n.svelte.ts'
  import { getAppointments, updatePractitioner, deletePractitioner } from '#lib/db.ts'
  import { appointmentsTogether, practitionerCard } from '#lib/pages/practitioners.ts'
  import { formatCurrency } from '#lib/utils.ts'
  import { getModulePreferences } from '#lib/notifications.ts'
  import Switch from '#lib/components/kit/Switch.svelte'
  import { showToast } from '#lib/components/kit/toast.svelte.ts'
  import type { Appointment, Practitioner } from '#lib/types.ts'

  let { practitioner, onchange }: { practitioner: Practitioner; onchange: () => void } = $props()

  const locale = () => getDateLocale(i18n.locale)
  const costTracking = getModulePreferences().costTrackingEnabled
  let appts = $state<Appointment[]>([])
  let together = $derived(
    practitioner.id === undefined ? null : appointmentsTogether(appts, practitioner.id, new Date())
  )
  const day = (a: Appointment) => format(new Date(a.date), 'd MMMM yyyy', { locale: locale() })
  const specialty = $derived(i18n.t(`appointments.types.${practitioner.specialty}`))

  $effect(() => {
    void getAppointments(1000).then((all) => (appts = all))
  })

  async function copy() {
    try {
      await navigator.clipboard.writeText(practitionerCard(practitioner, specialty))
      showToast(i18n.t('team.copied'))
    } catch {
      showToast(i18n.t('team.copyFailed'))
    }
  }

  async function setFriendly(value: boolean) {
    if (practitioner.id === undefined) return
    await updatePractitioner(practitioner.id, { isTransFriendly: value })
    onchange()
  }

  async function remove() {
    if (practitioner.id === undefined) return
    if (!confirm(i18n.tf('team.deleteConfirm', { name: practitioner.name }))) return
    await deletePractitioner(practitioner.id)
    showToast(i18n.t('team.deleted'))
    await goto('/practitioners')
    onchange()
  }

  const directions = (text: string) =>
    `https://www.openstreetmap.org/search?query=${encodeURIComponent(text)}`
</script>

<p class="sub">{specialty}</p>
<h2 class="title">{practitioner.name}</h2>

<div class="acts">
  <a class="primary" href={`/appointments/new?practitioner=${practitioner.id}`}
    >{i18n.t('team.bookIt')}</a
  >
  {#if practitioner.phone}<a class="ghost" href={`tel:${practitioner.phone}`}
      >{i18n.t('team.call')}</a
    >{/if}
  {#if practitioner.location}
    <a
      class="ghost"
      href={directions(practitioner.location)}
      target="_blank"
      rel="noopener noreferrer"
    >
      {i18n.t('team.directions')}
    </a>
  {/if}
  <button type="button" class="ghost" onclick={copy}>{i18n.t('team.copy')}</button>
</div>

<section>
  <h3>{i18n.t('team.togetherTitle')}</h3>
  {#if together && together.count > 0}
    <p>{i18n.tf('team.togetherCount', { count: together.count })}</p>
    {#if together.last}<p>{i18n.tf('team.togetherLast', { date: day(together.last) })}</p>{/if}
    {#if together.next}<p>{i18n.tf('team.togetherNext', { date: day(together.next) })}</p>{/if}
    {#if costTracking && together.cost > 0}
      <p>{i18n.tf('team.togetherCost', { amount: formatCurrency(together.cost, i18n.locale) })}</p>
    {/if}
  {:else}
    <p class="sub">{i18n.t('team.togetherNone')}</p>
  {/if}
</section>

{#if practitioner.phone || practitioner.location || practitioner.email || practitioner.website}
  <section>
    <h3>{i18n.t('team.contactTitle')}</h3>
    {#if practitioner.phone}<p>
        <a href={`tel:${practitioner.phone}`}>{practitioner.phone}</a>
      </p>{/if}
    {#if practitioner.location}<p>{practitioner.location}</p>{/if}
    {#if practitioner.email}<p>
        <a href={`mailto:${practitioner.email}`}>{practitioner.email}</a>
      </p>{/if}
    {#if practitioner.website}<p>{practitioner.website}</p>{/if}
  </section>
{/if}

<section>
  <h3>{i18n.t('team.notesTitle')}</h3>
  <p class={practitioner.notes ? '' : 'sub'}>{practitioner.notes || i18n.t('team.noNotes')}</p>
</section>

<section>
  <Switch
    checked={practitioner.isTransFriendly ?? false}
    label={i18n.t('team.friendly')}
    onchange={setFriendly}
  />
</section>

<div class="foot">
  <a class="ghost" href={`/practitioners/${practitioner.id}/edit`}>{i18n.t('team.edit')}</a>
  <button type="button" class="danger" onclick={remove}>{i18n.t('team.delete')}</button>
</div>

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
  .acts,
  .foot {
    display: flex;
    flex-wrap: wrap;
    gap: 10px;
    margin: 16px 0 6px;
  }
  .foot {
    margin-top: 28px;
  }
  section {
    margin-top: 22px;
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
  p a {
    color: var(--ink);
    font-weight: 700;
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
    border: 1.5px solid var(--alert);
    background: none;
    color: var(--alert);
  }
  a:focus-visible,
  button:focus-visible {
    outline: 3px solid var(--accent);
    outline-offset: 2px;
  }
</style>

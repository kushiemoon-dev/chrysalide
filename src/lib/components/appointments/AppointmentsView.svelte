<script lang="ts">
  import { onMount } from 'svelte'
  import { page } from '$app/state'
  import { goto } from '$app/navigation'
  import { i18n } from '#lib/i18n.svelte.ts'
  import { getAppointments, getTotalAppointmentsCost } from '#lib/db.ts'
  import { getModulePreferences } from '#lib/notifications.ts'
  import { formatCurrency } from '#lib/utils.ts'
  import { yearDots, splitUpcomingPast } from '#lib/pages/appointments.ts'
  import PageHeader from '#lib/components/kit/PageHeader.svelte'
  import Block from '#lib/components/kit/Block.svelte'
  import ListDetail from '#lib/components/kit/ListDetail.svelte'
  import FilterChips from '#lib/components/kit/FilterChips.svelte'
  import YearRibbon from './YearRibbon.svelte'
  import AppointmentList from './AppointmentList.svelte'
  import AppointmentDetail from './AppointmentDetail.svelte'
  import AppointmentPanel from './AppointmentPanel.svelte'
  import type { Appointment } from '#lib/types.ts'

  let { selectedId, panel }: { selectedId?: number; panel?: 'new' | 'edit' } = $props()

  const now = new Date()
  const costTracking = getModulePreferences().costTrackingEnabled

  let all = $state<Appointment[]>([])
  let yearCost = $state(0)
  let totalCost = $state(0)
  let loaded = $state(false)
  let year = $state(now.getFullYear())
  let month = $state<number | null>(null)
  let tab = $state<'upcoming' | 'past'>('upcoming')

  let selected = $derived(all.find((a) => a.id === selectedId))
  let split = $derived(splitUpcomingPast(all, now))
  let inMonth = (list: Appointment[]) =>
    month === null
      ? list
      : list.filter((a) => {
          const d = new Date(a.date)
          return d.getFullYear() === year && d.getMonth() === month
        })
  let upcoming = $derived(inMonth(split.upcoming))
  let past = $derived(inMonth(split.past))
  let shown = $derived(tab === 'upcoming' ? upcoming : past)
  let dots = $derived(yearDots(all, year, now))
  let rebookFrom = $derived(Number(page.url.searchParams.get('from')) || undefined)
  let forPractitioner = $derived(Number(page.url.searchParams.get('practitioner')) || undefined)
  let panelOpen = $derived(panel === 'new' || (panel === 'edit' && selected !== undefined))

  async function load() {
    const [list, cost] = await Promise.all([getAppointments(1000), getTotalAppointmentsCost()])
    all = list
    yearCost = cost.thisYear
    totalCost = cost.total
    loaded = true
    if (selectedId !== undefined && !list.some((a) => a.id === selectedId))
      await goto('/appointments', { replaceState: true })
  }

  onMount(() => void load())

  // Opening an appointment shows the tab it belongs to
  $effect(() => {
    if (selected) tab = split.upcoming.some((a) => a.id === selected!.id) ? 'upcoming' : 'past'
  })

  const closePanel = () => goto(selectedId ? `/appointments/${selectedId}` : '/appointments')
  async function saved(id: number) {
    await load()
    await goto(`/appointments/${id}`)
  }
</script>

<PageHeader title={i18n.t('appts.title')}>
  {#snippet action()}
    <a class="add" href="/appointments/new">{i18n.t('appts.add')}</a>
  {/snippet}
</PageHeader>

{#if loaded}
  <div class="stack">
    <div class="top" class:single={!(costTracking && totalCost > 0)}>
      <Block>
        <YearRibbon
          {year}
          {dots}
          {month}
          onyear={(delta) => ((year += delta), (month = null))}
          onmonth={(m) => (month = m)}
        />
      </Block>
      {#if costTracking && totalCost > 0}
        <Block title={i18n.t('appts.costTitle')}>
          <div class="amounts">
            <div>
              <p class="big">{formatCurrency(yearCost, i18n.locale)}</p>
              <p class="sub">{i18n.tf('appts.costYear', { year: now.getFullYear() })}</p>
            </div>
            <div>
              <p class="big">{formatCurrency(totalCost, i18n.locale)}</p>
              <p class="sub">{i18n.t('appts.costTotal')}</p>
            </div>
          </div>
          <p class="sub">
            {i18n.t('appointments.list.blahajBeforeAmount')}
            {i18n.t('appointments.list.blahajAfterAmount')}
          </p>
        </Block>
      {/if}
    </div>

    <ListDetail hasSelection={selected !== undefined} backHref="/appointments">
      {#snippet list()}
        <div class="tabs">
          <FilterChips
            options={[
              { value: 'upcoming', label: `${i18n.t('appts.tabUpcoming')} (${upcoming.length})` },
              { value: 'past', label: `${i18n.t('appts.tabPast')} (${past.length})` },
            ]}
            value={tab}
            onchange={(v) => (tab = v as 'upcoming' | 'past')}
          />
        </div>
        {#if shown.length === 0}
          <p class="empty">
            {month !== null
              ? i18n.t('appts.noneInMonth')
              : tab === 'upcoming'
                ? i18n.t('appts.noneUpcoming')
                : i18n.t('appts.nonePast')}
          </p>
          {#if tab === 'upcoming' && month === null}
            <p class="empty">{i18n.t('appts.emptyHint')}</p>
            <a class="add inline" href="/appointments/new">{i18n.t('appts.add')}</a>
          {/if}
        {:else}
          <AppointmentList items={shown} selectedId={selected?.id} grouped={tab === 'past'} {now} />
        {/if}
      {/snippet}
      {#snippet detail()}
        {#if selected}
          {#key selected.id}
            <AppointmentDetail appointment={selected} onchange={load} />
          {/key}
        {:else}
          <p class="empty">{i18n.t('appts.pickOne')}</p>
        {/if}
      {/snippet}
    </ListDetail>
  </div>
{/if}

<AppointmentPanel
  open={panelOpen}
  appointment={panel === 'edit' ? selected : undefined}
  rebookFrom={panel === 'new' ? rebookFrom : undefined}
  forPractitioner={panel === 'new' ? forPractitioner : undefined}
  onclose={closePanel}
  onsaved={saved}
/>

<style>
  .stack {
    display: grid;
    gap: 16px;
    max-width: 1260px;
  }
  .top {
    display: grid;
    grid-template-columns: minmax(0, 2fr) minmax(0, 1fr);
    gap: 16px;
  }
  .top.single {
    grid-template-columns: minmax(0, 1fr);
  }
  .amounts {
    display: flex;
    flex-wrap: wrap;
    gap: 8px 32px;
  }
  .add {
    display: inline-flex;
    align-items: center;
    min-height: 44px;
    padding: 0 20px;
    border-radius: 99px;
    background: var(--accent);
    color: var(--accent-ink);
    font-weight: 700;
    text-decoration: none;
  }
  .add.inline {
    margin: 4px 14px 14px;
  }
  .tabs {
    padding: 8px 8px 4px;
  }
  .big {
    margin: 0;
    font-family: var(--font-display);
    font-size: 34px;
    font-weight: 700;
    letter-spacing: -0.02em;
  }
  .sub,
  .empty {
    margin: 6px 0 0;
    color: var(--muted);
    font-size: 15px;
  }
  .empty {
    padding: 4px 14px;
  }
  .add:focus-visible {
    outline: 3px solid var(--accent);
    outline-offset: 3px;
  }
  @media (max-width: 860px) {
    .top {
      grid-template-columns: minmax(0, 1fr);
    }
  }
</style>

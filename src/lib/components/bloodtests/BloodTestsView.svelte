<script lang="ts">
  import { onMount } from 'svelte'
  import { page } from '$app/state'
  import { goto } from '$app/navigation'
  import { format } from 'date-fns'
  import { i18n, getDateLocale } from '#lib/i18n.svelte.ts'
  import { getBloodTests, getUserProfile, getUpcomingAppointments } from '#lib/db.ts'
  import { BLOOD_MARKERS } from '#lib/constants.ts'
  import { rangeContextFor, type RangeContext } from '#lib/profile.ts'
  import { verdictOf } from '#lib/pages/bloodtests.ts'
  import PageHeader from '#lib/components/kit/PageHeader.svelte'
  import Block from '#lib/components/kit/Block.svelte'
  import ListDetail from '#lib/components/kit/ListDetail.svelte'
  import MarkerList from './MarkerList.svelte'
  import MarkerDetail from './MarkerDetail.svelte'
  import BilanDetail from './BilanDetail.svelte'
  import BloodTestPanel from './BloodTestPanel.svelte'
  import type { Appointment, BloodMarker, BloodTest } from '#lib/types.ts'

  let { selectedId, panel }: { selectedId?: number; panel?: 'new' | 'edit' } = $props()

  const locale = () => getDateLocale(i18n.locale)
  let tests = $state<BloodTest[]>([])
  let context = $state<RangeContext>(null)
  let firstName = $state<string | undefined>()
  let nextAppt = $state<Appointment | undefined>()
  let loaded = $state(false)

  let marker = $derived.by<BloodMarker | null>(() => {
    const m = page.url.searchParams.get('marker')
    return m && m in BLOOD_MARKERS ? (m as BloodMarker) : null
  })
  let selectedTest = $derived(tests.find((t) => t.id === selectedId))
  let last = $derived(tests[0])
  let verdict = $derived(last ? verdictOf(last, context) : null)
  let hasSelection = $derived(selectedTest !== undefined || marker !== null)
  let panelOpen = $derived(panel === 'new' || (panel === 'edit' && selectedTest !== undefined))

  async function load() {
    const [list, profile, upcoming] = await Promise.all([
      getBloodTests(500),
      getUserProfile(),
      getUpcomingAppointments(),
    ])
    tests = list
    context = rangeContextFor(profile?.targetGender)
    firstName = profile?.firstName
    nextAppt = upcoming.find((a) => a.type === 'bloodtest' || a.type === 'laboratoire')
    loaded = true
    if (selectedId !== undefined && !list.some((t) => t.id === selectedId))
      await goto('/bloodtests', { replaceState: true })
  }

  onMount(() => void load())

  const closePanel = () => goto(selectedId ? `/bloodtests/${selectedId}` : '/bloodtests')
  async function saved(id: number) {
    await load()
    await goto(`/bloodtests/${id}`)
  }
  const watchList = $derived(
    verdict?.watch
      .map(
        (w) =>
          `${i18n.t(`bloodtests.markers.${w.marker}`).toLowerCase()} (${i18n.t(w.reading === 'above' ? 'bloods.above' : 'bloods.below')})`
      )
      .join(', ') ?? ''
  )
</script>

<PageHeader title={i18n.t('bloods.title')}>
  {#snippet action()}
    <a class="add" href="/bloodtests/new">{i18n.t('bloods.add')}</a>
  {/snippet}
</PageHeader>

{#if loaded}
  <div class="stack">
    <div class="top" class:single={!last}>
      <Block
        flag
        title={last
          ? i18n.tf('bloods.verdictTitle', {
              date: format(new Date(last.date), 'd MMMM yyyy', { locale: locale() }),
            })
          : i18n.t('bloods.title')}
      >
        {#if !last}
          <p class="big">{i18n.t('bloods.noTestYet')}</p>
          <p class="sub">{i18n.t('bloods.noTestHint')}</p>
        {:else if verdict}
          <p class="big">
            {i18n.tf('bloods.verdict', { inRange: verdict.inRange, total: verdict.total })}
          </p>
          {#if verdict.watch.length > 0}<p class="sub">
              {i18n.tf('bloods.watch', { list: watchList })}
            </p>{/if}
        {:else if !context}
          <p class="sub">{i18n.t('bloods.verdictNoPath')}</p>
        {:else}
          <p class="sub">{i18n.t('bloods.verdictNone')}</p>
        {/if}
      </Block>
      {#if last}
        <Block title={i18n.t('bloods.nextTitle')}>
          {#if nextAppt}
            <a class="big link" href={`/appointments/${nextAppt.id}`}>
              {format(new Date(nextAppt.date), 'EEEE d', { locale: locale() })}
            </a>
            <p class="sub">{[nextAppt.location, nextAppt.time].filter(Boolean).join(', ')}</p>
          {:else}
            <p class="sub">{i18n.t('bloods.nextNone')}</p>
            <a class="add inline" href="/appointments/new">{i18n.t('bloods.nextAdd')}</a>
          {/if}
        </Block>
      {/if}
    </div>

    {#if tests.length > 0}
      <ListDetail {hasSelection} backHref="/bloodtests">
        {#snippet list()}
          <MarkerList {tests} {context} selected={marker} />
          <div class="tests">
            <h3>{i18n.t('bloods.testsTitle')}</h3>
            <ul>
              {#each tests as t (t.id)}
                <li>
                  <a href={`/bloodtests/${t.id}`} aria-current={t.id === selectedTest?.id}>
                    {format(new Date(t.date), 'd MMMM yyyy', { locale: locale() })}
                  </a>
                </li>
              {/each}
            </ul>
          </div>
        {/snippet}
        {#snippet detail()}
          {#if selectedTest}
            {#key selectedTest.id}
              <BilanDetail test={selectedTest} {context} onchange={load} />
            {/key}
          {:else if marker}
            {#key marker}
              <MarkerDetail {marker} {tests} {context} userName={firstName} />
            {/key}
          {:else}
            <p class="sub">{i18n.t('bloods.pickOne')}</p>
          {/if}
        {/snippet}
      </ListDetail>
    {/if}
  </div>
{/if}

{#if panelOpen}
  <BloodTestPanel
    open={panelOpen}
    test={panel === 'edit' ? selectedTest : undefined}
    {context}
    onclose={closePanel}
    onsaved={saved}
  />
{/if}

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
    margin-top: 10px;
  }
  .big {
    margin: 0;
    font-family: var(--font-display);
    font-size: 28px;
    font-weight: 700;
    letter-spacing: -0.02em;
  }
  .link {
    display: block;
    color: inherit;
    text-decoration: none;
  }
  .sub {
    margin: 6px 0 0;
    color: var(--muted);
    font-size: 15px;
  }
  .tests {
    padding: 8px 14px 14px;
    border-top: 1.5px solid var(--line);
    margin-top: 8px;
  }
  .tests h3 {
    margin: 10px 0 6px;
    font-family: var(--font-body);
    font-size: 14px;
    color: var(--muted);
  }
  .tests ul {
    margin: 0;
    padding: 0;
    list-style: none;
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
  }
  .tests a {
    display: inline-block;
    padding: 6px 12px;
    border: 1.5px solid var(--line);
    border-radius: 99px;
    color: var(--ink);
    font-size: 14px;
    font-weight: 700;
    text-decoration: none;
  }
  .tests a[aria-current='true'] {
    border-color: var(--ink);
  }
  a:focus-visible {
    outline: 3px solid var(--accent);
    outline-offset: 2px;
  }
  @media (max-width: 860px) {
    .top {
      grid-template-columns: minmax(0, 1fr);
    }
  }
</style>

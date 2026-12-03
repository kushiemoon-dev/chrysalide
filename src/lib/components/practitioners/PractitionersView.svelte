<script lang="ts">
  import { onMount } from 'svelte'
  import { goto } from '$app/navigation'
  import { i18n } from '#lib/i18n.svelte.ts'
  import { getPractitioners, countAppointmentsForAllPractitioners } from '#lib/db.ts'
  import { teamBubbles, matchesSearch } from '#lib/pages/practitioners.ts'
  import PageHeader from '#lib/components/kit/PageHeader.svelte'
  import Block from '#lib/components/kit/Block.svelte'
  import ListDetail from '#lib/components/kit/ListDetail.svelte'
  import FilterChips from '#lib/components/kit/FilterChips.svelte'
  import TeamBubbles from './TeamBubbles.svelte'
  import PractitionerList from './PractitionerList.svelte'
  import PractitionerDetail from './PractitionerDetail.svelte'
  import PractitionerPanel from './PractitionerPanel.svelte'
  import type { AppointmentType, Practitioner } from '#lib/types.ts'

  let { selectedId, panel }: { selectedId?: number; panel?: 'new' | 'edit' } = $props()

  let all = $state<Practitioner[]>([])
  let counts = $state(new Map<number, number>())
  let loaded = $state(false)
  let query = $state('')
  let specialty = $state<'all' | AppointmentType>('all')

  let selected = $derived(all.find((p) => p.id === selectedId))
  let shown = $derived(
    all.filter((p) => (specialty === 'all' || p.specialty === specialty) && matchesSearch(p, query))
  )
  let bubbles = $derived(teamBubbles(all, counts))
  let specialties = $derived([...new Set(all.map((p) => p.specialty))])

  async function load() {
    const [list, count] = await Promise.all([
      getPractitioners(),
      countAppointmentsForAllPractitioners(),
    ])
    all = list
    counts = count
    loaded = true
    if (selectedId !== undefined && !list.some((p) => p.id === selectedId))
      await goto('/practitioners', { replaceState: true })
  }

  onMount(() => void load())

  const closePanel = () => goto(selectedId ? `/practitioners/${selectedId}` : '/practitioners')
  async function saved(id: number) {
    await load()
    await goto(`/practitioners/${id}`)
  }
</script>

<PageHeader title={i18n.t('team.title')}>
  {#snippet action()}
    <a class="add" href="/practitioners/new">{i18n.t('team.add')}</a>
  {/snippet}
</PageHeader>

{#if loaded}
  <div class="stack">
    {#if all.length === 0}
      <Block flag>
        <p class="empty">{i18n.t('team.empty')}</p>
        <p class="hint">{i18n.t('team.emptyHint')}</p>
        <a class="add" href="/practitioners/new">{i18n.t('team.add')}</a>
      </Block>
    {:else}
      <Block title={i18n.t('team.bubblesTitle')}>
        <TeamBubbles {bubbles} practitioners={all} selectedId={selected?.id} />
      </Block>
      <ListDetail hasSelection={selected !== undefined} backHref="/practitioners">
        {#snippet list()}
          <div class="filters">
            <input
              type="search"
              aria-label={i18n.t('team.searchLabel')}
              placeholder={i18n.t('team.searchPlaceholder')}
              bind:value={query}
            />
            <FilterChips
              options={[
                { value: 'all', label: i18n.t('practitioners.list.allTypes') },
                ...specialties.map((s) => ({ value: s, label: i18n.t(`appointments.types.${s}`) })),
              ]}
              value={specialty}
              onchange={(value) => (specialty = value as 'all' | AppointmentType)}
            />
          </div>
          {#if shown.length === 0}
            <p class="hint pad">{i18n.t('team.noResults')}</p>
          {:else}
            <PractitionerList items={shown} selectedId={selected?.id} {counts} />
          {/if}
        {/snippet}
        {#snippet detail()}
          {#if selected}
            {#key selected.id}
              <PractitionerDetail practitioner={selected} onchange={load} />
            {/key}
          {:else}
            <p class="hint">{i18n.t('team.pickOne')}</p>
          {/if}
        {/snippet}
      </ListDetail>
    {/if}
  </div>
{/if}

{#if panel === 'new'}
  <PractitionerPanel onclose={closePanel} onsaved={saved} />
{:else if panel === 'edit' && selected}
  {#key selected.id}
    <PractitionerPanel practitioner={selected} onclose={closePanel} onsaved={saved} />
  {/key}
{/if}

<style>
  .stack {
    display: grid;
    gap: 16px;
    max-width: 1260px;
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
  .add:focus-visible {
    outline: 3px solid var(--accent);
    outline-offset: 3px;
  }
  .empty {
    margin: 0;
    font-family: var(--font-display);
    font-size: 24px;
    font-weight: 700;
  }
  .hint {
    margin: 6px 0 14px;
    color: var(--muted);
  }
  .hint.pad {
    padding: 4px 14px;
  }
  .filters {
    display: grid;
    gap: 8px;
    padding: 8px;
  }
  input {
    width: 100%;
    padding: 11px 14px;
    border: 1.5px solid var(--line);
    border-radius: var(--radius-field);
    background: var(--bg);
    color: var(--ink);
    font: inherit;
  }
  input:focus-visible {
    outline: 3px solid var(--accent);
    outline-offset: 2px;
  }
</style>

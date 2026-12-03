<script lang="ts">
  import { onMount } from 'svelte'
  import { goto } from '$app/navigation'
  import { i18n } from '#lib/i18n.svelte.ts'
  import { getObjectives, getMilestones } from '#lib/db.ts'
  import { splitObjectives, filterByCategory } from '#lib/pages/objectives.ts'
  import PageHeader from '#lib/components/kit/PageHeader.svelte'
  import Block from '#lib/components/kit/Block.svelte'
  import ListDetail from '#lib/components/kit/ListDetail.svelte'
  import FilterChips from '#lib/components/kit/FilterChips.svelte'
  import StonePath from '#lib/components/kit/StonePath.svelte'
  import ObjectiveList from './ObjectiveList.svelte'
  import ObjectiveDetail from './ObjectiveDetail.svelte'
  import ObjectivePanel from './ObjectivePanel.svelte'
  import ObjectiveCelebration from './ObjectiveCelebration.svelte'
  import type { Milestone, Objective, ObjectiveCategory } from '#lib/types.ts'

  let { selectedId, panel }: { selectedId?: number; panel?: 'new' | 'edit' } = $props()

  const CATEGORIES: ObjectiveCategory[] = [
    'medical',
    'administrative',
    'social',
    'physical',
    'mental',
  ]
  let all = $state<Objective[]>([])
  let steps = $state(new Map<number, Milestone[]>())
  let loaded = $state(false)
  let category = $state<ObjectiveCategory | 'all'>('all')
  let celebrating = $state(false)

  let selected = $derived(all.find((o) => o.id === selectedId))
  let parts = $derived(splitObjectives(filterByCategory(all, category)))
  let running = $derived(
    splitObjectives(all).active.filter(
      (o) => o.status === 'in_progress' || o.status === 'not_started'
    )
  )

  async function load() {
    const list = await getObjectives()
    const lists = await Promise.all(list.map((o) => getMilestones(o.id as number)))
    all = list
    steps = new Map(list.map((o, i) => [o.id as number, lists[i] ?? []]))
    loaded = true
    if (selectedId !== undefined && !list.some((o) => o.id === selectedId))
      await goto('/objectives', { replaceState: true })
  }

  onMount(() => void load())

  const closePanel = () => goto(selectedId ? `/objectives/${selectedId}` : '/objectives')
  async function saved(id: number) {
    await load()
    await goto(`/objectives/${id}`)
  }
</script>

<PageHeader title={i18n.t('goals.title')}>
  {#snippet action()}
    <a class="add" href="/objectives/new">{i18n.t('goals.add')}</a>
  {/snippet}
</PageHeader>

{#if loaded}
  <div class="stack">
    {#if all.length === 0}
      <Block flag>
        <p class="empty">{i18n.t('goals.noActive')}</p>
        <p class="hint">{i18n.t('goals.emptyHint')}</p>
        <a class="add" href="/objectives/new">{i18n.t('goals.add')}</a>
      </Block>
    {:else}
      <Block title={i18n.t('goals.whereTitle')}>
        {#if running.length === 0}
          <p class="hint">{i18n.t('goals.noActive')}</p>
        {:else}
          <ul class="where">
            {#each running as o (o.id)}
              <li>
                <a href={`/objectives/${o.id}`}>{o.title}</a>
                {#if (steps.get(o.id as number) ?? []).length > 0}
                  <StonePath
                    steps={(steps.get(o.id as number) ?? []).map((m) => ({
                      label: m.title,
                      done: m.achieved,
                    }))}
                  />
                {/if}
              </li>
            {/each}
          </ul>
        {/if}
      </Block>

      <ListDetail hasSelection={selected !== undefined} backHref="/objectives">
        {#snippet list()}
          <div class="chips">
            <FilterChips
              options={[
                { value: 'all', label: i18n.t('goals.filterAll') },
                ...CATEGORIES.map((c) => ({
                  value: c,
                  label: i18n.t(`objectives.categories.${c}`),
                })),
              ]}
              value={category}
              onchange={(v) => (category = v as ObjectiveCategory | 'all')}
            />
          </div>
          {#if parts.active.length > 0}
            <ObjectiveList items={parts.active} {steps} selectedId={selected?.id} />
          {:else}
            <p class="hint pad">{i18n.t('goals.noActive')}</p>
          {/if}
          {#if parts.done.length > 0}
            <h3 class="done-title">{i18n.t('goals.doneTitle')}</h3>
            <ObjectiveList items={parts.done} {steps} selectedId={selected?.id} />
          {/if}
        {/snippet}
        {#snippet detail()}
          {#if selected}
            {#key selected.id}
              <ObjectiveDetail
                objective={selected}
                milestones={steps.get(selected.id as number) ?? []}
                oncomplete={() => (celebrating = true)}
                onchange={load}
              />
            {/key}
          {:else}
            <p class="hint">{i18n.t('goals.pickOne')}</p>
          {/if}
        {/snippet}
      </ListDetail>
    {/if}
  </div>
{/if}

{#if panel === 'new'}
  <ObjectivePanel onclose={closePanel} onsaved={saved} />
{:else if panel === 'edit' && selected}
  {#key selected.id}
    <ObjectivePanel objective={selected} onclose={closePanel} onsaved={saved} />
  {/key}
{/if}

{#if celebrating}
  <ObjectiveCelebration
    title={i18n.t('goals.celebrationDone')}
    onclose={() => (celebrating = false)}
  />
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
  .where {
    margin: 0;
    padding: 0;
    list-style: none;
    display: grid;
    gap: 14px;
  }
  .where li {
    display: grid;
    gap: 6px;
  }
  .where a {
    color: var(--ink);
    font-family: var(--font-display);
    font-weight: 700;
    text-decoration: none;
  }
  .chips {
    padding: 8px 8px 4px;
  }
  .done-title {
    margin: 16px 14px 4px;
    font-family: var(--font-body);
    font-size: 14px;
    color: var(--muted);
  }
  a:focus-visible {
    outline: 3px solid var(--accent);
    outline-offset: 3px;
  }
</style>

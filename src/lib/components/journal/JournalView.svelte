<script lang="ts">
  import { onMount } from 'svelte'
  import { format } from 'date-fns'
  import { goto } from '$app/navigation'
  import { i18n, getDateLocale } from '#lib/i18n.svelte.ts'
  import {
    getJournalEntries,
    getJournalStats,
    searchJournalEntries,
    getAppointments,
    getTreatmentChanges,
  } from '#lib/db.ts'
  import { moodSeries, chartMarkers, oneYearAgo } from '#lib/pages/journal.ts'
  import PageHeader from '#lib/components/kit/PageHeader.svelte'
  import Block from '#lib/components/kit/Block.svelte'
  import LineChart from '#lib/components/kit/LineChart.svelte'
  import FilterChips from '#lib/components/kit/FilterChips.svelte'
  import EntryComposer from './EntryComposer.svelte'
  import EntryFeed from './EntryFeed.svelte'
  import EntryPanel from './EntryPanel.svelte'
  import type { Appointment, JournalEntry, TreatmentChange } from '#lib/types.ts'

  let { selectedId }: { selectedId?: number } = $props()

  const now = new Date()
  let entries = $state<JournalEntry[]>([])
  let appts = $state<Appointment[]>([])
  let changes = $state<TreatmentChange[]>([])
  let stats = $state<Awaited<ReturnType<typeof getJournalStats>> | null>(null)
  let query = $state('')
  let tag = $state('')
  let loaded = $state(false)

  let selected = $derived(entries.find((e) => e.id === selectedId))
  let points = $derived(moodSeries(entries, now))
  let from = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 30)
  let markers = $derived(chartMarkers(appts, changes, from, now, i18n.t))
  let memory = $derived(oneYearAgo(entries, now))
  let topTags = $derived(
    stats
      ? Object.entries(stats.tagFrequency)
          .sort((a, b) => b[1] - a[1])
          .slice(0, 5)
          .map(([name]) => name)
      : []
  )
  let shown = $derived(tag ? entries.filter((e) => e.tags.includes(tag)) : entries)

  async function load() {
    const [list, s, a, c] = await Promise.all([
      query ? searchJournalEntries(query, 200) : getJournalEntries(200),
      getJournalStats(30),
      getAppointments(500),
      getTreatmentChanges(),
    ])
    entries = [...list].sort((x, y) => new Date(y.date).getTime() - new Date(x.date).getTime())
    stats = s
    appts = a
    changes = c
    loaded = true
    if (selectedId !== undefined && !list.some((e) => e.id === selectedId))
      await goto('/journal', { replaceState: true })
  }

  onMount(() => void load())

  async function saved() {
    await load()
    if (selectedId !== undefined) await goto('/journal')
  }
</script>

<PageHeader title={i18n.t('jrnl.title')} />

<div class="grid">
  <div class="main">
    <Block flag>
      <EntryComposer onsaved={load} />
    </Block>
    <Block title={i18n.t('jrnl.feedTitle')}>
      {#if !loaded}
        <p class="sub">…</p>
      {:else if shown.length === 0}
        <p class="sub">{query || tag ? i18n.t('jrnl.noResults') : i18n.t('jrnl.empty')}</p>
        {#if !query && !tag}<p class="sub">{i18n.t('jrnl.emptyHint')}</p>{/if}
      {:else}
        <EntryFeed entries={shown} />
      {/if}
    </Block>
  </div>

  <div class="side">
    <Block title={i18n.t('jrnl.chartTitle')}>
      {#if points.length >= 2}
        <LineChart
          {points}
          {markers}
          unit={i18n.t('jrnl.chartUnit')}
          label={i18n.t('jrnl.chartLabel')}
          tableCaption={i18n.t('jrnl.chartCaption')}
        />
      {:else}
        <p class="sub">{i18n.t('jrnl.chartEmpty')}</p>
      {/if}
      {#if stats}
        <p class="sub">
          {stats.averageMood !== null
            ? i18n.tf('jrnl.stats', {
                mood: stats.averageMood.toFixed(1),
                perWeek: stats.entriesPerWeek.toFixed(1),
              })
            : i18n.tf('jrnl.statsNone', { perWeek: stats.entriesPerWeek.toFixed(1) })}
        </p>
      {/if}
    </Block>

    {#if memory}
      <Block
        title={i18n.tf('jrnl.memoryTitle', {
          date: format(new Date(memory.date), 'd MMMM yyyy', {
            locale: getDateLocale(i18n.locale),
          }),
        })}
      >
        <p class="quote">« {memory.content} »</p>
      </Block>
    {/if}

    <Block title={i18n.t('jrnl.searchTitle')}>
      <input
        type="search"
        aria-label={i18n.t('jrnl.searchLabel')}
        placeholder={i18n.t('jrnl.searchPlaceholder')}
        bind:value={query}
        oninput={() => {
          tag = ''
          void load()
        }}
      />
      {#if topTags.length > 0}
        <div class="chips">
          <FilterChips
            options={[
              { value: '', label: i18n.t('jrnl.all') },
              ...topTags.map((name) => ({ value: name, label: name })),
            ]}
            value={tag}
            onchange={(v) => (tag = v)}
          />
        </div>
      {/if}
    </Block>
  </div>
</div>

{#if selected}
  <EntryPanel entry={selected} onclose={() => goto('/journal')} onsaved={saved} />
{/if}

<style>
  .grid {
    display: grid;
    grid-template-columns: minmax(0, 1.5fr) minmax(0, 1fr);
    gap: 16px;
    max-width: 1260px;
    align-items: start;
  }
  .main,
  .side {
    display: grid;
    gap: 16px;
  }
  .sub {
    margin: 8px 0 0;
    color: var(--muted);
    font-size: 15px;
  }
  .quote {
    margin: 0;
    font-style: italic;
  }
  input {
    display: block;
    width: 100%;
    margin-bottom: 12px;
    padding: 12px 14px;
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
  @media (max-width: 1100px) {
    .grid {
      grid-template-columns: minmax(0, 1fr);
    }
  }
</style>

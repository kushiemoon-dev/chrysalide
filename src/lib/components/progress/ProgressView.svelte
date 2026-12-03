<script lang="ts">
  import { onMount } from 'svelte'
  import { page } from '$app/state'
  import { goto } from '$app/navigation'
  import { format } from 'date-fns'
  import { i18n, getDateLocale } from '#lib/i18n.svelte.ts'
  import { getPhysicalProgress } from '#lib/db.ts'
  import { getStartupProfile } from '#lib/profile.ts'
  import { prefs } from '#lib/preferences.svelte.ts'
  import { treatmentDuration, measurementRows } from '#lib/pages/progress.ts'
  import PageHeader from '#lib/components/kit/PageHeader.svelte'
  import Block from '#lib/components/kit/Block.svelte'
  import ListDetail from '#lib/components/kit/ListDetail.svelte'
  import BeforeAfter from './BeforeAfter.svelte'
  import MeasureList from './MeasureList.svelte'
  import MeasureDetail from './MeasureDetail.svelte'
  import EntryCard from './EntryCard.svelte'
  import ProgressPanel from './ProgressPanel.svelte'
  import { MEASUREMENT_KEYS } from './measurements'
  import type { Measurements, PhysicalProgress } from '#lib/types.ts'

  let { selectedId, panel }: { selectedId?: number; panel?: 'new' } = $props()

  const now = new Date()
  let entries = $state<PhysicalProgress[]>([])
  let start = $state<Date | undefined>()
  let loaded = $state(false)
  let editing = $state(false)

  let measure = $derived.by<keyof Measurements | null>(() => {
    const m = page.url.searchParams.get('measure')
    return m && (MEASUREMENT_KEYS as readonly string[]).includes(m)
      ? (m as keyof Measurements)
      : null
  })
  let selected = $derived(entries.find((e) => e.id === selectedId))
  let rows = $derived(measurementRows(entries))
  let duration = $derived(treatmentDuration(start, now))
  let gallery = $derived(entries.filter((e) => e.photos?.length))
  let sorted = $derived(
    [...entries].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
  )
  let eyebrow = $derived.by(() => {
    if (!duration) return undefined
    const { years, months } = duration
    if (years === 0) return i18n.tf('prog.monthsOnly', { months })
    if (years === 1)
      return months ? i18n.tf('prog.oneYearMonths', { months }) : i18n.t('prog.oneYear')
    return months
      ? i18n.tf('prog.yearsMonths', { years, months })
      : i18n.tf('prog.years', { years })
  })
  const locale = () => getDateLocale(i18n.locale)

  async function load() {
    const [list, profile] = await Promise.all([getPhysicalProgress(1000), getStartupProfile()])
    entries = list
    start = profile?.transitionStartDate ? new Date(profile.transitionStartDate) : undefined
    loaded = true
    if (selectedId !== undefined && !list.some((e) => e.id === selectedId))
      await goto('/progress', { replaceState: true })
  }

  onMount(() => void load())

  const closePanel = () => {
    editing = false
    return goto(selectedId ? `/progress/${selectedId}` : '/progress')
  }
  async function saved(id: number) {
    editing = false
    await load()
    await goto(`/progress/${id}`)
  }
</script>

<PageHeader {eyebrow} title={i18n.t('prog.title')}>
  {#snippet action()}
    <a class="add" href="/progress/new">{i18n.t('prog.add')}</a>
  {/snippet}
</PageHeader>

{#if loaded}
  <div class="stack">
    {#if entries.length === 0}
      <Block flag>
        <p class="empty">{i18n.t('prog.empty')}</p>
        <p class="hint">{i18n.t('prog.emptyHint')}</p>
        <a class="add" href="/progress/new">{i18n.t('prog.add')}</a>
      </Block>
    {:else}
      <Block flag title={i18n.t('prog.compareTitle')}>
        <BeforeAfter {entries} {now} />
      </Block>

      <ListDetail hasSelection={selected !== undefined || measure !== null} backHref="/progress">
        {#snippet list()}
          {#if rows.length > 0}
            <MeasureList {rows} selected={measure} />
          {:else}
            <p class="hint pad">{i18n.t('prog.noMeasures')}</p>
          {/if}
          <div class="tests">
            <h3>{i18n.t('prog.entriesTitle')}</h3>
            <ul>
              {#each sorted as e (e.id)}
                <li>
                  <a href={`/progress/${e.id}`} aria-current={e.id === selected?.id}>
                    {format(new Date(e.date), 'd MMMM yyyy', { locale: locale() })}
                  </a>
                </li>
              {/each}
            </ul>
          </div>
        {/snippet}
        {#snippet detail()}
          {#if selected}
            {#key selected.id}
              <EntryCard entry={selected} onedit={() => (editing = true)} onchange={load} />
            {/key}
          {:else if measure}
            {#key measure}
              <MeasureDetail {measure} {entries} />
            {/key}
          {:else}
            <p class="hint">{i18n.t('prog.pickOne')}</p>
          {/if}
        {/snippet}
      </ListDetail>

      <Block title={i18n.t('prog.galleryTitle')}>
        {#if gallery.length === 0 || prefs.value.hidePhotosOnOpen}
          <p class="hint">
            {gallery.length === 0 ? i18n.t('prog.noGallery') : i18n.t('prog.hidden')}
          </p>
        {:else}
          <ul class="gallery">
            {#each gallery as e (e.id)}
              {#each e.photos ?? [] as photo, i (i)}
                <li>
                  <a href={`/progress/${e.id}`}>
                    <img
                      src={photo}
                      alt={i18n.tf('prog.photoAlt', {
                        date: format(new Date(e.date), 'd MMM yyyy', { locale: locale() }),
                      })}
                    />
                  </a>
                </li>
              {/each}
            {/each}
          </ul>
        {/if}
      </Block>
    {/if}
  </div>
{/if}

{#if panel === 'new'}
  <ProgressPanel onclose={closePanel} onsaved={saved} />
{:else if editing && selected}
  {#key selected.id}
    <ProgressPanel entry={selected} onclose={closePanel} onsaved={saved} />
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
  .gallery {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(110px, 1fr));
    gap: 8px;
    margin: 0;
    padding: 0;
    list-style: none;
  }
  .gallery img {
    width: 100%;
    aspect-ratio: 1;
    object-fit: cover;
    border-radius: 14px;
  }
  a:focus-visible {
    outline: 3px solid var(--accent);
    outline-offset: 3px;
  }
</style>

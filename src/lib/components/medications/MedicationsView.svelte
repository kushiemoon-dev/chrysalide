<script lang="ts">
  import { onMount } from 'svelte'
  import { goto } from '$app/navigation'
  import { i18n } from '#lib/i18n.svelte.ts'
  import { getMedications, getTreatmentChanges } from '#lib/db.ts'
  import { runAutoValidationCatchUp } from '#lib/auto-validation-catchup.ts'
  import { treatmentTimeline } from '#lib/pages/medications.ts'
  import PageHeader from '#lib/components/kit/PageHeader.svelte'
  import Block from '#lib/components/kit/Block.svelte'
  import ListDetail from '#lib/components/kit/ListDetail.svelte'
  import TreatmentTimeline from './TreatmentTimeline.svelte'
  import MedicationList from './MedicationList.svelte'
  import MedicationDetail from './MedicationDetail.svelte'
  import MedicationPanel from './MedicationPanel.svelte'
  import type { Medication, TreatmentChange } from '#lib/types.ts'

  let { selectedId, panel }: { selectedId?: number; panel?: 'new' | 'edit' } = $props()

  let meds = $state<Medication[]>([])
  let changes = $state<TreatmentChange[]>([])
  let loaded = $state(false)
  const now = new Date()

  let selected = $derived(meds.find((m) => m.id === selectedId))
  let bars = $derived(treatmentTimeline(meds, changes, now))

  let panelOpen = $derived(panel === 'new' || (panel === 'edit' && selected !== undefined))
  const closePanel = () => goto(selectedId ? `/medications/${selectedId}` : '/medications')

  async function saved(id: number) {
    await load()
    await goto(`/medications/${id}`)
  }

  async function load() {
    const [all, allChanges] = await Promise.all([getMedications(false), getTreatmentChanges()])
    meds = all
    changes = allChanges
    loaded = true
    if (selectedId !== undefined && !all.some((m) => m.id === selectedId)) {
      await goto('/medications', { replaceState: true })
    }
  }

  onMount(() => {
    void load().then(async () => {
      if ((await runAutoValidationCatchUp()) > 0) await load()
    })
    const onVisible = () => {
      if (document.visibilityState === 'visible') void runAutoValidationCatchUp()
    }
    document.addEventListener('visibilitychange', onVisible)
    return () => document.removeEventListener('visibilitychange', onVisible)
  })
</script>

<PageHeader title={i18n.t('meds.title')}>
  {#snippet action()}
    <a class="add" href="/medications/new">{i18n.t('meds.add')}</a>
  {/snippet}
</PageHeader>

{#if loaded}
  {#if meds.length === 0}
    <Block flag>
      <p class="empty">{i18n.t('meds.empty')}</p>
      <p class="hint">{i18n.t('meds.emptyHint')}</p>
      <a class="add" href="/medications/new">{i18n.t('meds.add')}</a>
    </Block>
  {:else}
    <div class="stack">
      <Block title={i18n.t('meds.timelineTitle')}>
        <TreatmentTimeline {bars} selectedId={selected?.id} {now} />
      </Block>
      <ListDetail hasSelection={selected !== undefined} backHref="/medications">
        {#snippet list()}
          <MedicationList {meds} selectedId={selected?.id} />
        {/snippet}
        {#snippet detail()}
          {#if selected}
            {#key selected.id}
              <MedicationDetail med={selected} onchange={load} />
            {/key}
          {:else}
            <p class="hint">{i18n.t('meds.pickOne')}</p>
          {/if}
        {/snippet}
      </ListDetail>
    </div>
  {/if}
{/if}

<MedicationPanel
  open={panelOpen}
  med={panel === 'edit' ? selected : undefined}
  onclose={closePanel}
  onsaved={saved}
/>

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
</style>

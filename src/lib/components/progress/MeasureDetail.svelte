<script lang="ts">
  import { i18n } from '#lib/i18n.svelte.ts'
  import LineChart from '#lib/components/kit/LineChart.svelte'
  import { measurementRows } from '#lib/pages/progress.ts'
  import { MEASUREMENT_LABEL_KEY, MEASUREMENT_UNITS } from './measurements'
  import type { Measurements, PhysicalProgress } from '#lib/types.ts'

  let { measure, entries }: { measure: keyof Measurements; entries: PhysicalProgress[] } = $props()

  let row = $derived(measurementRows(entries).find((r) => r.key === measure))
  let label = $derived(i18n.t(MEASUREMENT_LABEL_KEY[measure]))
  let notes = $derived(
    entries
      .filter((e) => e.notes && e.measurements?.[measure] !== undefined)
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
  )
</script>

<h2 class="title">{label}</h2>
{#if row}
  <p class="big">{row.last} {MEASUREMENT_UNITS[measure]}</p>
  {#if row.points.length >= 2}
    <LineChart
      points={row.points}
      unit={MEASUREMENT_UNITS[measure]}
      {label}
      tableCaption={i18n.tf('prog.tableCaption', { measure: label })}
    />
    <p class="sub">{i18n.t('prog.zoomNote')}</p>
  {/if}
  {#if notes.length > 0}
    <h3>{i18n.t('prog.notes')}</h3>
    <ul>
      {#each notes as e (e.id)}
        <li><a href={`/progress/${e.id}`}>{e.notes}</a></li>
      {/each}
    </ul>
  {/if}
{:else}
  <p class="sub">{i18n.t('prog.noMeasures')}</p>
{/if}

<style>
  .title {
    margin: 0;
    font-family: var(--font-display);
    font-size: 30px;
    letter-spacing: -0.02em;
  }
  .big {
    margin: 8px 0 12px;
    font-family: var(--font-display);
    font-size: 34px;
    font-weight: 700;
  }
  .sub {
    margin: 8px 0 0;
    color: var(--muted);
    font-size: 14.5px;
  }
  h3 {
    margin: 18px 0 6px;
    font-family: var(--font-body);
    font-size: 14.5px;
    color: var(--muted);
  }
  ul {
    margin: 0;
    padding: 0;
    list-style: none;
    display: grid;
    gap: 6px;
  }
  a {
    color: var(--ink);
  }
</style>

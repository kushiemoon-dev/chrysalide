<script lang="ts">
  import { i18n } from '#lib/i18n.svelte.ts'
  import { BLOOD_MARKERS, getReferenceRangeSource } from '#lib/constants.ts'
  import { markerHistory, rangeFor } from '#lib/pages/bloodtests.ts'
  import { readValue } from '#lib/charts/range.ts'
  import { getTreatmentChanges } from '#lib/db.ts'
  import LineChart from '#lib/components/kit/LineChart.svelte'
  import RangeReading from '#lib/components/kit/RangeReading.svelte'
  import ExportButton from '#lib/components/ui/ExportButton.svelte'
  import type { RangeContext } from '#lib/profile.ts'
  import type { BloodMarker, BloodTest, TreatmentChange } from '#lib/types.ts'

  let {
    marker,
    tests,
    context,
    userName,
  }: { marker: BloodMarker; tests: BloodTest[]; context: RangeContext; userName?: string } =
    $props()

  let changes = $state<TreatmentChange[]>([])
  let chartRef = $state<HTMLDivElement>()

  let points = $derived(markerHistory(tests, marker))
  let last = $derived(points[points.length - 1])
  let range = $derived(rangeFor(marker, context))
  let reading = $derived(last ? readValue(last.y, range) : null)
  let label = $derived(i18n.t(`bloodtests.markers.${marker}`))
  let source = $derived(context ? getReferenceRangeSource(marker, context) : undefined)
  let markers = $derived(
    points.length >= 2
      ? changes
          .filter((c) => new Date(c.date) >= points[0]!.x && new Date(c.date) <= last!.x)
          .map((c) => ({
            x: new Date(c.date),
            label: i18n.tf('bloods.changeMarker', {
              name: c.medicationName,
              type: i18n.t(`objectives.changeTypes.${c.changeType}`),
            }),
          }))
      : []
  )

  $effect(() => {
    void getTreatmentChanges().then((all) => (changes = all))
  })
</script>

<h2 class="title">{label}</h2>
{#if last}
  <p class="big">{last.y} {BLOOD_MARKERS[marker].unit}</p>
  {#if reading}<RangeReading {reading} />{/if}
{/if}
<p class="sub">
  {#if range}
    {i18n.tf('bloods.target', { min: range.min, max: range.max, unit: range.unit })}
  {:else if !context}
    {i18n.t('bloods.noTargetPath')}
  {:else}
    {i18n.t('bloods.noTarget')}
  {/if}
</p>

{#if points.length >= 2}
  <section>
    <div class="export">
      <ExportButton
        {chartRef}
        title={label}
        data={last
          ? [
              {
                marker,
                label,
                value: last.y,
                unit: BLOOD_MARKERS[marker].unit,
                targetMin: range?.min,
                targetMax: range?.max,
                status: reading === 'above' ? 'high' : reading === 'below' ? 'low' : 'normal',
              },
            ]
          : []}
        {userName}
      />
    </div>
    <div bind:this={chartRef}>
      <LineChart
        {points}
        band={range ?? undefined}
        {markers}
        unit={BLOOD_MARKERS[marker].unit}
        {label}
        tableCaption={i18n.tf('bloods.chartCaption', { marker: label })}
      />
    </div>
  </section>
{/if}

{#if range}
  <section>
    <details>
      <summary>{i18n.t('bloods.sourceTitle')}</summary>
      <p>{source ? i18n.tf('bloods.sourceCited', { source }) : i18n.t('bloods.sourceNone')}</p>
    </details>
  </section>
{/if}

<style>
  .title {
    margin: 0;
    font-family: var(--font-display);
    font-size: 30px;
    letter-spacing: -0.02em;
  }
  .big {
    margin: 8px 0 4px;
    font-family: var(--font-display);
    font-size: 34px;
    font-weight: 700;
  }
  .sub {
    margin: 6px 0 0;
    color: var(--muted);
    font-size: 15px;
  }
  section {
    margin-top: 22px;
  }
  .export {
    display: flex;
    justify-content: flex-end;
    margin-bottom: 8px;
  }
  summary {
    cursor: pointer;
    font-weight: 700;
  }
  summary:focus-visible {
    outline: 3px solid var(--accent);
    outline-offset: 2px;
  }
  details p {
    margin: 8px 0 0;
    color: var(--muted);
  }
</style>

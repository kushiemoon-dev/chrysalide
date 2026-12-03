<script lang="ts">
  import { i18n } from '#lib/i18n.svelte.ts'
  import { BLOOD_MARKERS } from '#lib/constants.ts'
  import { markerHistory, rangeFor } from '#lib/pages/bloodtests.ts'
  import { readValue } from '#lib/charts/range.ts'
  import Sparkline from '#lib/components/kit/Sparkline.svelte'
  import RangeReading from '#lib/components/kit/RangeReading.svelte'
  import type { RangeContext } from '#lib/profile.ts'
  import type { BloodMarker, BloodTest } from '#lib/types.ts'

  let {
    tests,
    context,
    selected,
  }: { tests: BloodTest[]; context: RangeContext; selected?: BloodMarker | null } = $props()

  // Only markers that have at least one value
  let rows = $derived(
    (Object.keys(BLOOD_MARKERS) as BloodMarker[])
      .map((marker) => ({ marker, points: markerHistory(tests, marker) }))
      .filter((row) => row.points.length > 0)
  )
</script>

<ul>
  {#each rows as { marker, points } (marker)}
    {@const last = points[points.length - 1]!}
    {@const range = rangeFor(marker, context)}
    {@const reading = readValue(last.y, range)}
    <li>
      <a href={`/bloodtests?marker=${marker}`} aria-current={selected === marker}>
        <span class="what">
          <b>{i18n.t(`bloodtests.markers.${marker}`)}</b>
          <small>{last.y} {BLOOD_MARKERS[marker].unit}</small>
        </span>
        {#if points.length >= 2}
          <Sparkline {points} band={range ?? undefined} />
        {/if}
        <span class="reading"
          >{#if reading}<RangeReading {reading} />{/if}</span
        >
      </a>
    </li>
  {/each}
</ul>

<style>
  ul {
    margin: 0;
    padding: 0;
    list-style: none;
    display: grid;
    gap: 2px;
  }
  a {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto minmax(0, 150px);
    align-items: center;
    gap: 12px;
    padding: 12px 14px;
    border-radius: 16px;
    color: inherit;
    text-decoration: none;
  }
  a[aria-current='true'] {
    background: var(--tint-b);
  }
  a:hover {
    background: var(--bg);
  }
  a:focus-visible {
    outline: 3px solid var(--accent);
    outline-offset: -3px;
  }
  b {
    display: block;
    font-family: var(--font-display);
    font-size: 16.5px;
  }
  small {
    color: var(--muted);
    font-size: 14px;
  }
  .reading {
    font-size: 13px;
  }
  @media (max-width: 520px) {
    a {
      grid-template-columns: minmax(0, 1fr) auto;
    }
    .reading {
      grid-column: 1 / -1;
    }
  }
</style>

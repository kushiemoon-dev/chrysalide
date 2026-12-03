<script lang="ts">
  import { format } from 'date-fns'
  import { goto } from '$app/navigation'
  import { i18n, getDateLocale } from '#lib/i18n.svelte.ts'
  import { BLOOD_MARKERS } from '#lib/constants.ts'
  import { rangeFor } from '#lib/pages/bloodtests.ts'
  import { readValue } from '#lib/charts/range.ts'
  import { deleteBloodTest } from '#lib/db.ts'
  import { showToast } from '#lib/components/kit/toast.svelte.ts'
  import RangeReading from '#lib/components/kit/RangeReading.svelte'
  import type { RangeContext } from '#lib/profile.ts'
  import type { BloodTest } from '#lib/types.ts'

  let {
    test,
    context,
    onchange,
  }: { test: BloodTest; context: RangeContext; onchange: () => void } = $props()

  async function remove() {
    if (test.id === undefined || !confirm(i18n.t('bloods.deleteConfirm'))) return
    await deleteBloodTest(test.id)
    showToast(i18n.t('bloods.deleted'))
    await goto('/bloodtests')
    onchange()
  }
</script>

<h2 class="title">
  {i18n.tf('bloods.testOf', {
    date: format(new Date(test.date), 'd MMMM yyyy', { locale: getDateLocale(i18n.locale) }),
  })}
</h2>
{#if test.lab}<p class="sub">{i18n.t('bloods.lab')}&nbsp;: {test.lab}</p>{/if}

<div class="acts">
  <a class="ghost" href={`/bloodtests/${test.id}/edit`}>{i18n.t('bloods.edit')}</a>
</div>

<section>
  <h3>{i18n.t('bloods.resultsTitle')}</h3>
  <ul class="results">
    {#each test.results as result (result.marker)}
      {@const reading = readValue(result.value, rangeFor(result.marker, context))}
      <li>
        <a href={`/bloodtests?marker=${result.marker}`}
          >{i18n.t(`bloodtests.markers.${result.marker}`)}</a
        >
        <span>{result.value} {BLOOD_MARKERS[result.marker].unit}</span>
        {#if reading}<RangeReading {reading} />{/if}
      </li>
    {/each}
  </ul>
</section>

{#if test.notes}
  <section>
    <h3>{i18n.t('bloods.notes')}</h3>
    <p>{test.notes}</p>
  </section>
{/if}

{#if test.documentPhoto}
  <section>
    <h3>{i18n.t('bloods.photo')}</h3>
    <img src={test.documentPhoto} alt={i18n.t('bloods.photoAlt')} />
  </section>
{/if}

<button type="button" class="danger" onclick={remove}>{i18n.t('bloods.delete')}</button>

<style>
  .title {
    margin: 0;
    font-family: var(--font-display);
    font-size: 30px;
    letter-spacing: -0.02em;
  }
  .sub {
    margin: 4px 0 0;
    color: var(--muted);
  }
  .acts {
    margin: 16px 0 0;
  }
  section {
    margin-top: 22px;
  }
  h3 {
    margin: 0 0 8px;
    font-family: var(--font-body);
    font-size: 14.5px;
    color: var(--muted);
  }
  p {
    margin: 0;
  }
  .results {
    margin: 0;
    padding: 0;
    list-style: none;
    display: grid;
    gap: 8px;
  }
  .results li {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto minmax(0, auto);
    align-items: center;
    gap: 12px;
    padding: 10px 14px;
    border-radius: 14px;
    background: var(--bg);
  }
  .results a {
    color: var(--ink);
    font-weight: 700;
  }
  img {
    max-width: 100%;
    border-radius: 14px;
  }
  .ghost,
  .danger {
    display: inline-flex;
    align-items: center;
    min-height: 44px;
    padding: 0 20px;
    border-radius: 99px;
    font: inherit;
    font-weight: 700;
    text-decoration: none;
    cursor: pointer;
  }
  .ghost {
    border: 1.5px solid var(--line);
    background: none;
    color: var(--ink);
  }
  .danger {
    margin-top: 28px;
    border: 1.5px solid var(--alert);
    background: none;
    color: var(--alert);
  }
  a:focus-visible,
  button:focus-visible {
    outline: 3px solid var(--accent);
    outline-offset: 2px;
  }
</style>

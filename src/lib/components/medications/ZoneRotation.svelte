<script lang="ts">
  import { i18n } from '#lib/i18n.svelte.ts'
  import { zoneLabel } from '#lib/zone-labels.ts'
  import { nextZoneSentence } from '#lib/pages/medications.ts'
  import type { ApplicationZone } from '#lib/types.ts'

  let {
    order,
    last,
    lastDate,
  }: { order: ApplicationZone[]; last?: ApplicationZone; lastDate?: Date } = $props()

  // A dose already logged today keeps its zone as today's; the rotation moves on from there
  let sentence = $derived.by(() => {
    const next = nextZoneSentence(order, last)
    if (last && lastDate && lastDate.toDateString() === new Date().toDateString())
      return { today: last, next: next.today }
    return next
  })
</script>

<div class="zones">
  <ul>
    {#each order as zone (zone)}
      <li class:today={zone === sentence.today} class:next={zone === sentence.next}>
        {zoneLabel(zone)}
        {#if zone === sentence.today}<span class="sr">, {i18n.t('today.zoneSuggested')}</span>{/if}
      </li>
    {/each}
  </ul>
  <div>
    <p><b>{i18n.tf('meds.zoneToday', { zone: zoneLabel(sentence.today) })}</b></p>
    <p class="sub">{i18n.tf('meds.zoneNext', { zone: zoneLabel(sentence.next) })}</p>
    <p class="sub">{i18n.t('meds.zoneRotate')}</p>
  </div>
</div>

<style>
  .zones {
    display: flex;
    gap: 22px;
    align-items: center;
    flex-wrap: wrap;
  }
  ul {
    margin: 0;
    padding: 0;
    list-style: none;
    display: grid;
    gap: 6px;
    flex: 1 1 200px;
  }
  li {
    padding: 10px 14px;
    border-radius: 14px;
    border: 1.5px solid var(--line);
    color: var(--muted);
    font-weight: 700;
  }
  li.today {
    background: var(--tint-b);
    border-color: var(--blue);
    color: var(--ink);
  }
  li.next {
    background: var(--tint-p);
    border-color: var(--pink);
    color: var(--ink);
  }
  p {
    margin: 0;
  }
  b {
    font-family: var(--font-display);
    font-size: 20px;
  }
  .sub {
    margin-top: 4px;
    color: var(--muted);
    font-size: 14.5px;
  }
  .sr {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
  }
</style>

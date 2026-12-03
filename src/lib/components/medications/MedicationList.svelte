<script lang="ts">
  import { i18n } from '#lib/i18n.svelte.ts'
  import { stockLabel } from '#lib/pages/medications.ts'
  import type { Medication } from '#lib/types.ts'

  let { meds, selectedId }: { meds: Medication[]; selectedId?: number } = $props()
</script>

<ul>
  {#each meds as med (med.id)}
    {@const stock = stockLabel(med)}
    <li>
      <a href={`/medications/${med.id}`} aria-current={med.id === selectedId}>
        <span class="name">
          <b>{med.name}</b>
          <small
            >{med.dosage} {med.unit}, {i18n.t(`medications.frequencies.${med.frequency}`)}</small
          >
        </span>
        {#if med.draft}
          <span class="tag warn">{i18n.t('meds.draft')}</span>
        {:else if stock.kind === 'stopped'}
          <span class="tag">{i18n.t('meds.stopped')}</span>
        {:else if stock.kind === 'low'}
          <span class="tag warn">{i18n.t('meds.stockLowTag')}</span>
        {:else if stock.kind === 'ok' && stock.days !== null}
          <span class="tag">{i18n.tf('meds.stockDays', { days: stock.days })}</span>
        {/if}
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
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    padding: 14px;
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
  .name {
    min-width: 0;
  }
  b {
    display: block;
    font-family: var(--font-display);
    font-size: 17px;
  }
  small {
    color: var(--muted);
    font-size: 14px;
  }
  .tag {
    flex: none;
    padding: 4px 12px;
    border-radius: 99px;
    background: var(--bg);
    font-size: 13px;
    font-weight: 700;
    color: var(--muted);
  }
  .tag.warn {
    background: var(--tint-p);
    color: var(--ink);
  }
</style>

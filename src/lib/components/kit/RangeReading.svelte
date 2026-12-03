<script lang="ts">
  import { i18n } from '#lib/i18n.svelte.ts'
  import type { Reading } from '#lib/charts/range.ts'

  let { reading }: { reading: Reading } = $props()
</script>

<span class="reading {reading}">
  <svg viewBox="0 0 14 14" width="14" height="14" aria-hidden="true">
    {#if reading === 'in'}
      <circle cx="7" cy="7" r="6" />
    {:else if reading === 'above'}
      <path d="M7 1.5 13 12.5H1Z" />
    {:else}
      <path d="M7 12.5 1 1.5h12Z" />
    {/if}
  </svg>
  {i18n.t(`kit.reading.${reading}`)}
</span>

<style>
  .reading {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    font-size: 14px;
    font-weight: 700;
  }
  .in {
    color: var(--ok);
  }
  .above,
  .below {
    color: var(--watch);
  }
  svg {
    fill: currentColor;
  }
</style>

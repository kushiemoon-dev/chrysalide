<script lang="ts">
  import type { Band } from '#lib/charts/range.ts'

  let { value, band }: { value: number; band: Band } = $props()

  // The scale reaches half a band width past each end so out-of-range values stay visible
  let pad = $derived((band.max - band.min) / 2)
  let lo = $derived(Math.min(band.min - pad, value))
  let hi = $derived(Math.max(band.max + pad, value))
  let pct = (n: number) => `${((n - lo) / (hi - lo)) * 100}%`
</script>

<div class="gauge" aria-hidden="true">
  <span class="zone" style:left={pct(band.min)} style:right={`calc(100% - ${pct(band.max)})`}
  ></span>
  <span class="dot" style:left={pct(value)}></span>
</div>

<style>
  .gauge {
    position: relative;
    height: 14px;
    margin: 12px 7px;
    border-radius: 99px;
    background: var(--line);
  }
  .zone {
    position: absolute;
    inset-block: 0;
    border-radius: 99px;
    background: var(--tint-b);
    outline: 2px solid var(--blue);
    outline-offset: -2px;
  }
  .dot {
    position: absolute;
    top: 50%;
    width: 18px;
    height: 18px;
    border-radius: 50%;
    background: var(--ink);
    border: 3px solid var(--surface);
    transform: translate(-50%, -50%);
  }
</style>

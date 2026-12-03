<script lang="ts">
  import { linearScale, linePath, yDomain, type Point } from '#lib/charts/scale.ts'

  let { points, band }: { points: Point[]; band?: { min: number; max: number } } = $props()

  const W = 96
  const H = 34
  const PAD = 4

  let sorted = $derived([...points].sort((a, b) => a.x.getTime() - b.x.getTime()))
  let times = $derived(sorted.map((p) => p.x.getTime()))
  let sx = $derived(linearScale([Math.min(...times), Math.max(...times)], [PAD, W - PAD]))
  let sy = $derived(
    linearScale(
      yDomain(
        sorted.map((p) => p.y),
        band
      ),
      [H - PAD, PAD]
    )
  )
  let last = $derived(sorted[sorted.length - 1])
</script>

<svg viewBox="0 0 {W} {H}" width={W} height={H} aria-hidden="true">
  {#if band}
    <rect
      class="band"
      x="0"
      y={sy(band.max)}
      width={W}
      height={Math.max(0, sy(band.min) - sy(band.max))}
    />
  {/if}
  <path class="line" d={linePath(sorted, sx, sy)} />
  {#if last}<circle class="dot" cx={sx(last.x.getTime())} cy={sy(last.y)} r="3.5" />{/if}
</svg>

<style>
  svg {
    display: block;
    flex: none;
  }
  .band {
    fill: var(--tint-b);
  }
  .line {
    fill: none;
    stroke: var(--chart);
    stroke-width: 2;
    stroke-linecap: round;
    stroke-linejoin: round;
  }
  .dot {
    fill: var(--chart);
    stroke: var(--surface);
    stroke-width: 1.5;
  }
</style>

<script lang="ts">
  import { i18n } from '#lib/i18n.svelte.ts'
  import { linearScale, linePath, yDomain, type Point } from '#lib/charts/scale.ts'

  let {
    points,
    band,
    markers = [],
    unit,
    label,
    tableCaption,
  }: {
    points: Point[]
    band?: { min: number; max: number }
    markers?: { x: Date; label: string }[]
    unit: string
    label: string
    tableCaption: string
  } = $props()

  const W = 640
  const H = 220
  const PAD = { left: 48, right: 18, top: 22, bottom: 30 }

  let active = $state<number | null>(null)

  let sorted = $derived([...points].sort((a, b) => a.x.getTime() - b.x.getTime()))
  let times = $derived(sorted.map((p) => p.x.getTime()))
  let domainX = $derived<[number, number]>([Math.min(...times), Math.max(...times)])
  let domainY = $derived(
    yDomain(
      sorted.map((p) => p.y),
      band
    )
  )
  let sx = $derived(linearScale(domainX, [PAD.left, W - PAD.right]))
  let sy = $derived(linearScale(domainY, [H - PAD.bottom, PAD.top]))
  let path = $derived(linePath(sorted, sx, sy))
  let formatDate = $derived(
    new Intl.DateTimeFormat(i18n.locale, { day: 'numeric', month: 'short', year: 'numeric' })
  )
  let formatShort = $derived(
    new Intl.DateTimeFormat(i18n.locale, { month: 'short', year: '2-digit' })
  )
  let current = $derived(active === null ? null : sorted[active])

  function text(point: Point): string {
    return `${formatDate.format(point.x)}, ${point.y} ${unit}`
  }

  function onkeydown(event: KeyboardEvent) {
    if (sorted.length === 0) return
    const last = sorted.length - 1
    if (event.key === 'ArrowRight') active = active === null ? 0 : Math.min(last, active + 1)
    else if (event.key === 'ArrowLeft') active = active === null ? last : Math.max(0, active - 1)
    else if (event.key === 'Escape') active = null
    else return
    event.preventDefault()
  }

  let chartEl = $state<HTMLElement>()

  // A tap on a touch screen has no hover: it picks the point, and the bubble stays until a tap elsewhere
  $effect(() => {
    const close = (event: PointerEvent) => {
      if (chartEl && !chartEl.contains(event.target as Node)) active = null
    }
    document.addEventListener('pointerdown', close)
    return () => document.removeEventListener('pointerdown', close)
  })

  function pick(event: PointerEvent) {
    const box = (event.currentTarget as HTMLElement).getBoundingClientRect()
    const x = ((event.clientX - box.left) / box.width) * W
    let best = 0
    sorted.forEach((p, i) => {
      if (Math.abs(sx(p.x.getTime()) - x) < Math.abs(sx(sorted[best]!.x.getTime()) - x)) best = i
    })
    active = best
  }
</script>

<figure>
  <div
    class="chart"
    role="slider"
    tabindex="0"
    aria-label={label}
    aria-valuemin={0}
    aria-valuemax={Math.max(0, sorted.length - 1)}
    aria-valuenow={active ?? 0}
    aria-valuetext={current ? text(current) : label}
    {onkeydown}
    bind:this={chartEl}
    onpointermove={pick}
    onpointerdown={pick}
    onpointerleave={(event) => {
      if (event.pointerType !== 'touch') active = null
    }}
    onblur={() => (active = null)}
  >
    <svg viewBox="0 0 {W} {H}" aria-hidden="true">
      {#if band}
        <rect
          class="band"
          x={PAD.left}
          y={sy(band.max)}
          width={W - PAD.left - PAD.right}
          height={Math.max(0, sy(band.min) - sy(band.max))}
        />
      {/if}
      {#each markers as marker (marker.label + marker.x.getTime())}
        <line
          class="marker"
          x1={sx(marker.x.getTime())}
          x2={sx(marker.x.getTime())}
          y1={PAD.top}
          y2={H - PAD.bottom}
        />
        <text class="marker-label" x={sx(marker.x.getTime()) + 4} y={PAD.top - 6}
          >{marker.label}</text
        >
      {/each}
      <text class="tick" x={PAD.left - 8} y={sy(domainY[1]) + 4} text-anchor="end"
        >{Math.round(domainY[1])}</text
      >
      <text class="tick" x={PAD.left - 8} y={sy(domainY[0]) + 4} text-anchor="end"
        >{Math.round(domainY[0])}</text
      >
      {#if sorted.length > 0}
        <text class="tick" x={PAD.left} y={H - 8}>{formatShort.format(sorted[0]!.x)}</text>
        <text class="tick" x={W - PAD.right} y={H - 8} text-anchor="end"
          >{formatShort.format(sorted[sorted.length - 1]!.x)}</text
        >
      {/if}
      <path class="line" d={path} />
      {#each sorted as point, i (i)}
        <circle class="dot" cx={sx(point.x.getTime())} cy={sy(point.y)} r="4" />
      {/each}
      {#if current}
        <line
          class="reticle"
          x1={sx(current.x.getTime())}
          x2={sx(current.x.getTime())}
          y1={PAD.top}
          y2={H - PAD.bottom}
        />
        <circle class="dot on" cx={sx(current.x.getTime())} cy={sy(current.y)} r="6" />
      {/if}
    </svg>
    {#if current}
      <div
        class="bubble"
        style="left: {(sx(current.x.getTime()) / W) * 100}%; top: {(sy(current.y) / H) * 100}%"
      >
        <b>{current.y} {unit}</b>
        <span>{formatDate.format(current.x)}</span>
      </div>
    {/if}
  </div>

  <table>
    <caption>{tableCaption}</caption>
    <thead>
      <tr>
        <th scope="col">{i18n.t('kit.chart.date')}</th>
        <th scope="col">{i18n.t('kit.chart.value')}</th>
      </tr>
    </thead>
    <tbody>
      {#each sorted as point, i (i)}
        <tr>
          <td>{formatDate.format(point.x)}</td>
          <td class="num">{point.y} {unit}</td>
        </tr>
      {/each}
    </tbody>
  </table>
</figure>

<style>
  figure {
    margin: 0;
  }
  .chart {
    position: relative;
    border-radius: var(--radius-field);
    touch-action: pan-y;
  }
  .chart:focus-visible {
    outline: 3px solid var(--accent);
    outline-offset: 2px;
  }
  svg {
    display: block;
    width: 100%;
    height: auto;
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
    stroke-width: 2;
  }
  .dot.on {
    stroke: var(--ink);
  }
  .marker {
    stroke: var(--muted);
    stroke-width: 1;
    stroke-dasharray: 3 4;
  }
  .reticle {
    stroke: var(--ink);
    stroke-width: 1;
  }
  .tick,
  .marker-label {
    fill: var(--muted);
    font-size: 11px;
    font-family: var(--font-body);
  }
  .bubble {
    position: absolute;
    translate: -50% calc(-100% - 12px);
    padding: 6px 10px;
    border-radius: 12px;
    background: var(--ink);
    color: var(--bg);
    font-size: 13px;
    white-space: nowrap;
    pointer-events: none;
  }
  .bubble b,
  .bubble span {
    display: block;
  }
  .bubble span {
    opacity: 0.8;
    font-size: 12px;
  }
  table {
    width: 100%;
    margin-top: 12px;
    border-collapse: collapse;
    font-size: 14px;
  }
  caption {
    padding-bottom: 4px;
    text-align: left;
    font-weight: 700;
    color: var(--muted);
  }
  th,
  td {
    padding: 6px 0;
    border-top: 1.5px solid var(--line);
    text-align: left;
  }
  .num {
    font-variant-numeric: tabular-nums;
  }
</style>

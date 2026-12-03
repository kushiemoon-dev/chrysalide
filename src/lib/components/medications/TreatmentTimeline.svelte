<script lang="ts">
  import { format } from 'date-fns'
  import { i18n, getDateLocale } from '#lib/i18n.svelte.ts'
  import { timelineTickFormat, type TimelineBar } from '#lib/pages/medications.ts'

  let { bars, selectedId, now }: { bars: TimelineBar[]; selectedId?: number; now: Date } = $props()

  let first = $derived(bars.reduce((min, b) => Math.min(min, b.start.getTime()), now.getTime()))
  let span = $derived(Math.max(1, now.getTime() - first))
  let pct = (d: Date) => Math.min(100, Math.max(0, ((d.getTime() - first) / span) * 100))
  let ticks = $derived([0, 0.25, 0.5, 0.75].map((f) => new Date(first + span * f)).concat(now))
  const locale = () => getDateLocale(i18n.locale)
</script>

<div class="timeline">
  {#each bars as bar (bar.medicationId)}
    {@const left = pct(bar.start)}
    {@const right = bar.end ? pct(bar.end) : 100}
    <a
      class="row"
      href={`/medications/${bar.medicationId}`}
      aria-current={bar.medicationId === selectedId}
      aria-label={i18n.tf('meds.timelineOpen', { name: bar.name })}
    >
      <b>{bar.name}</b>
      <span class="track">
        <i
          class:off={bar.stopped}
          style:left={`${left}%`}
          style:width={`${Math.max(1.5, right - left)}%`}
        ></i>
        {#each bar.doseChanges as change (change.getTime())}
          <u style:left={`${pct(change)}%`} title={i18n.t('meds.doseChange')}></u>
        {/each}
      </span>
    </a>
  {/each}
  <div class="axis" aria-hidden="true">
    {#each ticks as tick, i (i)}
      <span>
        {i === ticks.length - 1
          ? i18n.t('meds.timelineNow')
          : format(tick, timelineTickFormat(span), { locale: locale() })}
      </span>
    {/each}
  </div>
</div>

<style>
  .timeline {
    display: grid;
    gap: 2px;
  }
  .row {
    display: grid;
    grid-template-columns: minmax(80px, 150px) minmax(0, 1fr);
    gap: 12px;
    align-items: center;
    padding: 6px 0;
    color: inherit;
    text-decoration: none;
  }
  .row b {
    font-family: var(--font-display);
    font-size: 16px;
    color: var(--muted);
    overflow-wrap: break-word;
  }
  .row[aria-current='true'] b {
    color: var(--ink);
  }
  .track {
    position: relative;
    height: 22px;
    border-radius: 99px;
    background: var(--bg);
  }
  i {
    position: absolute;
    inset-block: 0;
    border-radius: 99px;
    background: var(--grad-flag);
    opacity: 0.5;
    transition: opacity 0.25s;
  }
  i.off {
    background: var(--muted);
  }
  .row[aria-current='true'] i {
    opacity: 1;
  }
  u {
    position: absolute;
    top: -4px;
    bottom: -4px;
    width: 3px;
    margin-left: -1px;
    border-radius: 3px;
    background: var(--ink);
  }
  .axis {
    display: flex;
    justify-content: space-between;
    margin-left: 162px;
    padding-top: 6px;
    font-size: 12.5px;
    font-weight: 700;
    color: var(--muted);
  }
  .row:focus-visible {
    outline: 3px solid var(--accent);
    outline-offset: 2px;
    border-radius: 12px;
  }
  @media (max-width: 860px) {
    .row b {
      font-size: 15px;
    }
    .row {
      grid-template-columns: 116px minmax(0, 1fr);
    }
    .axis {
      margin-left: 128px;
    }
    .axis span:nth-child(even):not(:last-child) {
      display: none;
    }
  }
</style>

<script lang="ts">
  import { i18n } from '#lib/i18n.svelte.ts'
  import Sparkline from '#lib/components/kit/Sparkline.svelte'
  import { MEASUREMENT_LABEL_KEY, MEASUREMENT_UNITS } from './measurements'
  import type { measurementRows } from '#lib/pages/progress.ts'
  import type { Measurements } from '#lib/types.ts'

  let {
    rows,
    selected,
  }: { rows: ReturnType<typeof measurementRows>; selected?: keyof Measurements | null } = $props()

  const signed = (n: number) => (n > 0 ? `+${n}` : String(n))
</script>

<ul>
  {#each rows as row (row.key)}
    <li>
      <a href={`/progress?measure=${row.key}`} aria-current={selected === row.key}>
        <span class="what">
          <b>{i18n.t(MEASUREMENT_LABEL_KEY[row.key])}</b>
          <small>{row.last} {MEASUREMENT_UNITS[row.key]}</small>
        </span>
        {#if row.points.length >= 2}<Sparkline points={row.points} />{/if}
        <span class="delta">
          {#if row.points.length >= 2}{signed(row.delta)}
            {MEASUREMENT_UNITS[row.key]}
            {i18n.t('prog.sinceStart')}{/if}
        </span>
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
  small,
  .delta {
    color: var(--muted);
    font-size: 13.5px;
  }
  @media (max-width: 520px) {
    a {
      grid-template-columns: minmax(0, 1fr) auto;
    }
    .delta {
      grid-column: 1 / -1;
    }
  }
</style>

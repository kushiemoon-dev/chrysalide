<script lang="ts">
  import { format } from 'date-fns'
  import { i18n, getDateLocale } from '#lib/i18n.svelte.ts'

  let {
    year,
    dots,
    month,
    onyear,
    onmonth,
  }: {
    year: number
    dots: { month: number; upcoming: number; past: number }[]
    month: number | null
    onyear: (delta: number) => void
    onmonth: (month: number | null) => void
  } = $props()

  const locale = () => getDateLocale(i18n.locale)
  const name = (m: number, style: string) =>
    format(new Date(year, m, 1), style, { locale: locale() })
</script>

<div class="head">
  <h2>{i18n.tf('appts.yearTitle', { year })}</h2>
  <div class="nav">
    <button type="button" onclick={() => onyear(-1)} aria-label={i18n.t('appts.prevYear')}>‹</button
    >
    <button type="button" onclick={() => onyear(1)} aria-label={i18n.t('appts.nextYear')}>›</button>
    {#if month !== null}
      <button type="button" class="text" onclick={() => onmonth(null)}
        >{i18n.t('appts.clearMonth')}</button
      >
    {/if}
  </div>
</div>
<ol class="ribbon">
  {#each dots as dot (dot.month)}
    <li>
      <button
        type="button"
        aria-pressed={month === dot.month}
        aria-label={i18n.tf('appts.monthDots', {
          month: name(dot.month, 'MMMM'),
          upcoming: dot.upcoming,
          past: dot.past,
        })}
        onclick={() => onmonth(month === dot.month ? null : dot.month)}
      >
        <span class="m">{name(dot.month, 'MMM')}</span>
        <span class="dots" aria-hidden="true">
          {#each Array.from({ length: Math.min(dot.upcoming, 4) }, (_, i) => i) as i (`u${i}`)}<i
              class="up"
            ></i>{/each}
          {#each Array.from({ length: Math.min(dot.past, 4) }, (_, i) => i) as i (`p${i}`)}<i
              class="past"
            ></i>{/each}
        </span>
      </button>
    </li>
  {/each}
</ol>

<style>
  .head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
  }
  h2 {
    margin: 0 0 8px;
    font-family: var(--font-body);
    font-size: 14.5px;
    color: var(--muted);
  }
  .nav {
    display: flex;
    gap: 6px;
  }
  .nav button {
    min-height: 40px;
    min-width: 40px;
    padding: 0 12px;
    border: 1.5px solid var(--line);
    border-radius: 99px;
    background: none;
    color: var(--ink);
    font: inherit;
    font-weight: 700;
    cursor: pointer;
  }
  .nav .text {
    text-decoration: underline;
    border-color: transparent;
  }
  .ribbon {
    display: grid;
    grid-template-columns: repeat(12, minmax(0, 1fr));
    gap: 4px;
    margin: 0;
    padding: 0;
    list-style: none;
  }
  .ribbon button {
    display: grid;
    gap: 6px;
    justify-items: center;
    width: 100%;
    min-height: 56px;
    padding: 8px 2px;
    border: 1.5px solid transparent;
    border-radius: 14px;
    background: var(--bg);
    color: var(--ink);
    font: inherit;
    cursor: pointer;
  }
  .ribbon button[aria-pressed='true'] {
    border-color: var(--ink);
  }
  .m {
    font-size: 12.5px;
    font-weight: 700;
    color: var(--muted);
  }
  .dots {
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    gap: 3px;
    min-height: 8px;
  }
  i {
    width: 8px;
    height: 8px;
    border-radius: 50%;
  }
  .up {
    background: var(--accent);
  }
  .past {
    background: var(--muted);
    opacity: 0.55;
  }
  button:focus-visible {
    outline: 3px solid var(--accent);
    outline-offset: 2px;
  }
  @media (max-width: 860px) {
    .ribbon {
      grid-template-columns: repeat(6, minmax(0, 1fr));
    }
  }
</style>

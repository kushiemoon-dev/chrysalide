<script lang="ts">
  import { format } from 'date-fns'
  import { i18n, getDateLocale } from '#lib/i18n.svelte.ts'
  import { getRelativeDayLabel } from '#lib/appointment-labels.ts'
  import { groupByMonth } from '#lib/pages/appointments.ts'
  import type { Appointment } from '#lib/types.ts'

  let {
    items,
    selectedId,
    grouped = false,
    now,
  }: { items: Appointment[]; selectedId?: number; grouped?: boolean; now: Date } = $props()

  const locale = () => getDateLocale(i18n.locale)
  let groups = $derived(grouped ? groupByMonth(items) : [{ month: null, items }])

  function relative(date: Date): string {
    const label = getRelativeDayLabel(new Date(date), now)
    return label.key === 'inDays'
      ? i18n.tf('appointments.list.inDays', { days: label.days })
      : i18n.t(`appointments.list.${label.key}`)
  }
</script>

{#each groups as group, g (g)}
  {#if group.month}
    <h3 class="month-heading">{format(group.month, 'MMMM yyyy', { locale: locale() })}</h3>
  {/if}
  <ul>
    {#each group.items as a (a.id)}
      <li>
        <a href={`/appointments/${a.id}`} aria-current={a.id === selectedId}>
          <span class="date">
            <b>{format(new Date(a.date), 'd', { locale: locale() })}</b>
            <small>{format(new Date(a.date), 'MMM', { locale: locale() })}</small>
          </span>
          <span class="what">
            <b class="apt-type">{i18n.t(`appointments.types.${a.type}`)}</b>
            <small class="appointment-who"
              >{a.doctor ?? ''}{a.doctor && a.time ? ', ' : ''}{a.time ?? ''}</small
            >
          </span>
          <span class="tag">{relative(a.date)}</span>
        </a>
      </li>
    {/each}
  </ul>
{/each}

<style>
  ul {
    margin: 0;
    padding: 0;
    list-style: none;
    display: grid;
    gap: 2px;
  }
  .month-heading {
    margin: 12px 14px 4px;
    font-family: var(--font-body);
    font-size: 14px;
    color: var(--muted);
  }
  a {
    display: grid;
    grid-template-columns: 44px minmax(0, 1fr) auto;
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
  .date {
    display: grid;
    justify-items: center;
    line-height: 1.1;
  }
  .date b {
    font-family: var(--font-display);
    font-size: 22px;
  }
  small {
    color: var(--muted);
    font-size: 13.5px;
  }
  .what b {
    display: block;
    font-family: var(--font-display);
    font-size: 16.5px;
  }
  .tag {
    padding: 4px 12px;
    border-radius: 99px;
    background: var(--bg);
    font-size: 13px;
    font-weight: 700;
    color: var(--muted);
  }
</style>

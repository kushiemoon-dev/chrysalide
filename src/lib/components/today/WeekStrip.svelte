<script lang="ts">
  import { format } from 'date-fns'
  import { i18n, getDateLocale } from '#lib/i18n.svelte.ts'

  let { days }: { days: { date: Date; done: number; due: number; isToday: boolean }[] } = $props()
</script>

<ol class="week" aria-label={i18n.t('today.weekLabel')}>
  {#each days as day (day.date.getTime())}
    <li class:today={day.isToday}>
      <span class="name">{format(day.date, 'EEE', { locale: getDateLocale(i18n.locale) })}</span>
      <span class="num" aria-hidden="true">{format(day.date, 'd')}</span>
      <span class="bar" aria-hidden="true">
        <i style:width={day.due > 0 ? `${Math.min(1, day.done / day.due) * 100}%` : '0%'}></i>
      </span>
      <span class="sr">
        {i18n.tf('today.weekDay', {
          day: format(day.date, 'EEEE', { locale: getDateLocale(i18n.locale) }),
          done: day.done,
          due: day.due,
        })}
      </span>
    </li>
  {/each}
</ol>

<style>
  .week {
    display: grid;
    grid-template-columns: repeat(7, minmax(0, 1fr));
    gap: 6px;
    margin: 0 0 18px;
    padding: 0;
    list-style: none;
  }
  li {
    position: relative;
    display: grid;
    justify-items: center;
    gap: 4px;
    padding: 8px 4px;
    border-radius: 14px;
    border: 1.5px solid var(--line);
    font-size: 13px;
    font-weight: 700;
  }
  li.today {
    background: var(--ink);
    border-color: var(--ink);
    color: var(--bg);
  }
  .num {
    font-family: var(--font-display);
    font-size: 20px;
  }
  .bar {
    width: 100%;
    height: 5px;
    border-radius: 99px;
    background: var(--line);
    overflow: hidden;
  }
  .bar i {
    display: block;
    height: 100%;
    background: var(--grad-flag);
  }
  .sr {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
  }
</style>

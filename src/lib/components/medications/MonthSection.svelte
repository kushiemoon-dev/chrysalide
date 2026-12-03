<script lang="ts">
  import { format, addMonths, startOfMonth, isSameDay } from 'date-fns'
  import { i18n, getDateLocale } from '#lib/i18n.svelte.ts'
  import {
    getMedicationLogsBetween,
    setDoseTaken,
    validateMonth,
    deleteMedicationLog,
  } from '#lib/db.ts'
  import { getMedicationReminderTimes, shouldTakeMedicationOnDate } from '#lib/notifications.ts'
  import { monthGrid } from '#lib/pages/medications.ts'
  import { showToast } from '#lib/components/kit/toast.svelte.ts'
  import { zoneLabel } from '#lib/zone-labels.ts'
  import type { Medication, MedicationLog } from '#lib/types.ts'

  let { med, onchange }: { med: Medication; onchange: () => void } = $props()

  let month = $state(startOfMonth(new Date()))
  let logs = $state<MedicationLog[]>([])
  let selected = $state<Date | undefined>()

  const locale = () => getDateLocale(i18n.locale)
  let grid = $derived(monthGrid(med, logs, month))
  let offset = $derived((month.getDay() + 6) % 7)
  let due = $derived(grid.filter((d) => d.state === 'taken' || d.state === 'missed').length)
  let done = $derived(grid.filter((d) => d.state === 'taken').length)
  let hasMissed = $derived(grid.some((d) => d.state === 'missed'))
  let weekdays = $derived(
    Array.from({ length: 7 }, (_, i) =>
      format(new Date(2026, 11, 7 + i), 'EEEEE', { locale: locale() })
    )
  )

  async function load() {
    const all = await getMedicationLogsBetween(month, addMonths(month, 1))
    logs = all.filter((l) => l.medicationId === med.id)
  }

  $effect(() => {
    void med.id
    void month
    void load()
  })

  function move(delta: number) {
    month = addMonths(month, delta)
    selected = undefined
  }

  let dayLogs = $derived(
    selected ? logs.filter((l) => isSameDay(new Date(l.timestamp), selected!)) : []
  )
  let dayTimes = $derived(
    selected && med.isActive && shouldTakeMedicationOnDate(med, selected) && selected <= new Date()
      ? getMedicationReminderTimes(med)
      : []
  )

  async function toggle(time: string, index: number, taken: boolean) {
    if (!selected) return
    await setDoseTaken(med, selected, time, index, taken)
    await load()
    onchange()
  }

  async function removeLog(id: number | undefined) {
    if (id === undefined || !confirm(i18n.t('medications.detail.deleteLogConfirm'))) return
    await deleteMedicationLog(id)
    await load()
    onchange()
  }

  async function validate() {
    const label = format(month, 'MMMM yyyy', { locale: locale() })
    if (!confirm(i18n.tf('meds.validateConfirm', { month: label }))) return
    const count = await validateMonth(med, month)
    showToast(i18n.tf('meds.validated', { count }))
    await load()
    onchange()
  }
</script>

<div class="head">
  <h2>{i18n.tf('meds.monthTitle', { month: format(month, 'MMMM yyyy', { locale: locale() }) })}</h2>
  <div class="nav">
    <button type="button" onclick={() => move(-1)} aria-label={i18n.t('meds.prevMonth')}>‹</button>
    <button type="button" onclick={() => move(1)} aria-label={i18n.t('meds.nextMonth')}>›</button>
  </div>
</div>

<div class="cal">
  {#each weekdays as day, i (i)}<span class="wk" aria-hidden="true">{day}</span>{/each}
  {#each Array.from({ length: offset }, (_, i) => i) as pad (pad)}<span aria-hidden="true"
    ></span>{/each}
  {#each grid as cell (cell.date.getDate())}
    <button
      type="button"
      class={cell.state}
      class:sel={selected && isSameDay(selected, cell.date)}
      aria-pressed={selected ? isSameDay(selected, cell.date) : false}
      onclick={() => (selected = cell.date)}
    >
      {cell.date.getDate()}
      <span class="sr"
        >, {i18n.t(`meds.day${cell.state[0]!.toUpperCase()}${cell.state.slice(1)}`)}</span
      >
    </button>
  {/each}
</div>
<p class="sub">
  {i18n.tf('meds.monthSummary', { done, due })}
  {#if hasMissed}{i18n.t('meds.monthMissed')}{/if}
</p>

{#if selected}
  <div class="day">
    <h3>{format(selected, 'EEEE d MMMM', { locale: locale() })}</h3>
    {#each dayTimes as time, index (time)}
      {@const log = dayLogs.find((l) => l.scheduledTime === time)}
      <label class="check">
        <input
          type="checkbox"
          checked={log?.taken ?? false}
          onchange={(e) => toggle(time, index, e.currentTarget.checked)}
        />
        {i18n.tf('meds.doseToggle', { time })}
      </label>
    {/each}
    {#each dayLogs as log (log.id)}
      <p class="log">
        {format(new Date(log.timestamp), 'HH:mm')}
        {#if log.applicationZone}, {zoneLabel(log.applicationZone)}{/if}
        <button type="button" class="link" onclick={() => removeLog(log.id)}
          >{i18n.t('meds.logDelete')}</button
        >
      </p>
    {/each}
  </div>
{/if}

{#if med.isActive}
  <button type="button" class="ghost" onclick={validate}>{i18n.t('meds.validateMonth')}</button>
{/if}

<style>
  .head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
  }
  h2 {
    margin: 0 0 8px;
    font-size: 14.5px;
    color: var(--muted);
  }
  .nav button,
  .ghost,
  .link {
    min-height: 40px;
    padding: 0 14px;
    border: 1.5px solid var(--line);
    border-radius: 99px;
    background: none;
    color: var(--ink);
    font: inherit;
    font-weight: 700;
    cursor: pointer;
  }
  .nav {
    display: flex;
    gap: 6px;
  }
  .link {
    margin-left: 8px;
    min-height: 32px;
    border: 0;
    text-decoration: underline;
    color: var(--muted);
  }
  .cal {
    display: grid;
    grid-template-columns: repeat(7, minmax(0, 1fr));
    gap: 5px;
    max-width: 340px;
    margin-bottom: 10px;
  }
  .wk {
    text-align: center;
    color: var(--muted);
    font-size: 12px;
    font-weight: 700;
  }
  .cal button {
    aspect-ratio: 1;
    display: grid;
    place-items: center;
    padding: 0;
    border: 2px solid transparent;
    border-radius: 50%;
    background: none;
    font: inherit;
    font-weight: 700;
    font-size: 13px;
    color: var(--ink);
    cursor: pointer;
  }
  .cal .taken {
    background: var(--grad-flag);
    color: #14202e;
  }
  .cal .missed {
    border: 2px dashed var(--muted);
    color: var(--muted);
  }
  .cal .none,
  .cal .future {
    color: var(--muted);
  }
  .cal .none {
    opacity: 0.5;
  }
  .cal button.sel {
    outline: 3px solid var(--accent);
    outline-offset: 1px;
  }
  .cal button:focus-visible {
    outline: 3px solid var(--accent);
    outline-offset: 2px;
  }
  .sub {
    margin: 0 0 10px;
    color: var(--muted);
    font-size: 14.5px;
  }
  .day {
    display: grid;
    gap: 8px;
    margin: 12px 0;
    padding: 14px;
    border-radius: 16px;
    background: var(--bg);
  }
  h3 {
    margin: 0;
    font-family: var(--font-display);
    font-size: 17px;
  }
  .check {
    display: flex;
    align-items: center;
    gap: 10px;
    min-height: 40px;
    font-weight: 700;
  }
  .check input {
    width: 22px;
    height: 22px;
    accent-color: var(--accent);
  }
  .log {
    margin: 0;
    color: var(--muted);
    font-size: 14.5px;
  }
  .sr {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
  }
</style>

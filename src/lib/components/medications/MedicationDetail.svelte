<script lang="ts">
  import { format } from 'date-fns'
  import { goto } from '$app/navigation'
  import { i18n, getDateLocale } from '#lib/i18n.svelte.ts'
  import {
    deleteMedication,
    getMedicationLogs,
    getGelApplicationHistory,
    getTreatmentChanges,
    restockMedication,
  } from '#lib/db.ts'
  import { estimateStockDaysRemaining, getMedicationReminderTimes } from '#lib/notifications.ts'
  import { stockLabel } from '#lib/pages/medications.ts'
  import { zonesFor } from '#lib/pages/today.ts'
  import { showToast } from '#lib/components/kit/toast.svelte.ts'
  import ZoneRotation from './ZoneRotation.svelte'
  import MonthSection from './MonthSection.svelte'
  import LogDoseDialog from './LogDoseDialog.svelte'
  import type { Medication, MedicationLog, TreatmentChange } from '#lib/types.ts'

  let { med, onchange }: { med: Medication; onchange: () => void } = $props()

  const locale = () => getDateLocale(i18n.locale)
  let changes = $state<TreatmentChange[]>([])
  let noted = $state<MedicationLog[]>([])
  let lastZoneLog = $state<MedicationLog | undefined>()
  let logOpen = $state(false)
  let askBox = $state(false)
  let boxSize = $state('')

  let zones = $derived(zonesFor(med.method))
  let stock = $derived(stockLabel(med))
  let days = $derived(estimateStockDaysRemaining(med))
  let times = $derived(getMedicationReminderTimes(med))
  let method = $derived(
    i18n.t(`medications.methods.${med.method}`) +
      (med.method === 'pill' && med.pillRoute
        ? ` (${i18n.t(`medications.pillRoutes.${med.pillRoute}`)})`
        : med.method === 'injection' && med.injectionRoute
          ? ` (${i18n.t(`medications.injectionRoutes.${med.injectionRoute}`)})`
          : '')
  )

  async function load() {
    if (med.id === undefined) return
    const [c, logs, zoneLogs] = await Promise.all([
      getTreatmentChanges(med.id),
      getMedicationLogs(med.id, 100),
      getGelApplicationHistory(med.id, 1),
    ])
    changes = [...c].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
    noted = logs.filter((l) => l.sideEffects)
    lastZoneLog = zoneLogs[0]
  }

  $effect(() => {
    void med.id
    void load()
  })

  function refresh() {
    void load()
    onchange()
  }

  async function restock(size?: number) {
    if (med.id === undefined) return
    if (!size && !med.boxSize) {
      askBox = true
      return
    }
    await restockMedication(med.id, size)
    askBox = false
    boxSize = ''
    showToast(i18n.t('meds.restocked'))
    onchange()
  }

  async function remove() {
    if (med.id === undefined || !confirm(i18n.t('medications.detail.deleteConfirm'))) return
    await deleteMedication(med.id)
    showToast(i18n.t('meds.deleted'))
    await goto('/medications')
    onchange()
  }

  const describe = (c: TreatmentChange) =>
    c.oldValue && c.newValue ? `${c.oldValue} → ${c.newValue}` : (c.newValue ?? c.oldValue ?? '')
</script>

<p class="sub">
  {i18n.tf('meds.since', {
    date: format(new Date(med.startDate), 'd MMMM yyyy', { locale: locale() }),
  })}
</p>
<h2 class="title">{med.name}</h2>
<p class="sub big">{med.dosage} {med.unit}, {method}</p>

<div class="acts">
  {#if med.isActive}
    <button type="button" class="primary" onclick={() => (logOpen = true)}
      >{i18n.t('meds.logDose')}</button
    >
  {/if}
  <a class="ghost" href={`/medications/${med.id}/edit`}>{i18n.t('meds.edit')}</a>
</div>

{#if zones && med.isActive}
  <section>
    <h3>{i18n.t('meds.zonesTitle')}</h3>
    <ZoneRotation
      order={zones.order}
      last={lastZoneLog?.applicationZone}
      lastDate={lastZoneLog ? new Date(lastZoneLog.timestamp) : undefined}
    />
  </section>
{:else}
  <section>
    <h3>{i18n.t('meds.rhythmTitle')}</h3>
    <p>
      {i18n.t(`medications.frequencies.${med.frequency}`)}. {i18n.tf('meds.rhythmTimes', {
        times: times.join(', '),
      })}
    </p>
  </section>
{/if}

{#if med.isActive}
  <section>
    <h3>{i18n.t('meds.stockTitle')}</h3>
    <div class="rowact">
      <p>
        {#if med.stock === undefined}
          {i18n.t('meds.stockUntracked')}
        {:else}
          {i18n.tf('meds.stockCount', { stock: med.stock, unit: med.stockUnit ?? '' })}
          {#if days !== null}{i18n.tf('meds.stockLeft', { days })}{/if}
          {#if stock.kind === 'low'}<strong>{i18n.t('meds.stockLowHint')}</strong>{/if}
        {/if}
      </p>
      {#if med.stock !== undefined}
        <button type="button" class="ghost small" onclick={() => restock()}
          >{i18n.t('meds.restock')}</button
        >
      {/if}
    </div>
    {#if askBox}
      <form
        class="box"
        onsubmit={(e) => {
          e.preventDefault()
          const size = Number(boxSize)
          if (size > 0) void restock(size)
        }}
      >
        <label
          >{i18n.t('meds.boxSize')}<input
            type="number"
            min="1"
            name="boxSize"
            bind:value={boxSize}
          /></label
        >
        <button type="submit" class="primary small">{i18n.t('meds.boxSizeSave')}</button>
      </form>
    {/if}
  </section>
{/if}

<section>
  <MonthSection {med} onchange={refresh} />
</section>

<section>
  <h3>{i18n.t('meds.historyTitle')}</h3>
  {#if changes.length === 0}
    <p class="sub">{i18n.t('meds.noHistory')}</p>
  {:else}
    <ul class="story">
      {#each changes as change (change.id)}
        <li>
          <b>{i18n.t(`objectives.changeTypes.${change.changeType}`)}</b>
          <span
            >{[format(new Date(change.date), 'd MMMM yyyy', { locale: locale() }), describe(change)]
              .filter(Boolean)
              .join(', ')}</span
          >
        </li>
      {/each}
    </ul>
  {/if}
</section>

<section>
  <h3>{i18n.t('meds.notedTitle')}</h3>
  {#if noted.length === 0}
    <p class="sub">{i18n.t('meds.noNoted')}</p>
  {:else}
    <ul class="hist">
      {#each noted as log (log.id)}
        <li>
          {log.sideEffects}
          <span>{format(new Date(log.timestamp), 'd MMMM yyyy', { locale: locale() })}</span>
        </li>
      {/each}
    </ul>
  {/if}
</section>

<button type="button" class="danger" onclick={remove}>{i18n.t('meds.delete')}</button>

<LogDoseDialog {med} open={logOpen} onclose={() => (logOpen = false)} onsaved={refresh} />

<style>
  .sub {
    margin: 0;
    color: var(--muted);
    font-size: 15px;
  }
  .sub.big {
    font-size: 17px;
  }
  .title {
    margin: 2px 0 0;
    font-family: var(--font-display);
    font-size: 32px;
    line-height: 1.05;
    letter-spacing: -0.02em;
  }
  .acts,
  .rowact {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
  }
  .acts {
    justify-content: flex-start;
    margin: 16px 0 6px;
  }
  section {
    margin-top: 24px;
  }
  h3 {
    margin: 0 0 8px;
    font-family: var(--font-body);
    font-size: 14.5px;
    color: var(--muted);
  }
  p {
    margin: 0;
  }
  .primary,
  .ghost,
  .danger {
    display: inline-flex;
    align-items: center;
    min-height: 44px;
    padding: 0 20px;
    border-radius: 99px;
    font: inherit;
    font-weight: 700;
    text-decoration: none;
    cursor: pointer;
  }
  .primary {
    border: 0;
    background: var(--accent);
    color: var(--accent-ink);
  }
  .ghost {
    border: 1.5px solid var(--line);
    background: none;
    color: var(--ink);
  }
  .danger {
    margin-top: 28px;
    border: 1.5px solid var(--alert);
    background: none;
    color: var(--alert);
  }
  .small {
    min-height: 38px;
    padding: 0 16px;
    font-size: 14px;
  }
  .box {
    display: flex;
    align-items: flex-end;
    gap: 10px;
    margin-top: 12px;
  }
  .box label {
    flex: 1;
    font-weight: 700;
    font-size: 14.5px;
  }
  .box input {
    display: block;
    width: 100%;
    margin-top: 6px;
    padding: 10px 12px;
    border: 1.5px solid var(--line);
    border-radius: var(--radius-field);
    background: var(--bg);
    color: var(--ink);
    font: inherit;
  }
  .story {
    margin: 0;
    padding: 0 0 0 18px;
    list-style: none;
    border-left: 3px solid var(--line);
    display: grid;
    gap: 14px;
  }
  .story li {
    position: relative;
  }
  .story li::before {
    content: '';
    position: absolute;
    left: -27px;
    top: 5px;
    width: 13px;
    height: 13px;
    border-radius: 50%;
    background: var(--surface);
    border: 3px solid var(--ink);
  }
  .story b,
  .hist span {
    display: block;
  }
  .story span,
  .hist span {
    color: var(--muted);
    font-size: 15px;
  }
  .hist {
    margin: 0;
    padding: 0;
    list-style: none;
    display: grid;
    gap: 10px;
  }
  :global(a):focus-visible,
  button:focus-visible {
    outline: 3px solid var(--accent);
    outline-offset: 2px;
  }
</style>

<script lang="ts">
  import { toDateInput } from '#lib/date-input.ts'
  import { i18n } from '#lib/i18n.svelte.ts'
  import FormPanel from '#lib/components/kit/FormPanel.svelte'
  import { zoneLabel } from '#lib/zone-labels.ts'
  import { zonesFor } from '#lib/pages/today.ts'
  import { getNextApplicationZone } from '#lib/utils.ts'
  import { addMedicationLog, getGelApplicationHistory } from '#lib/db.ts'
  import { showToast } from '#lib/components/kit/toast.svelte.ts'
  import { format } from 'date-fns'
  import type { ApplicationZone, Medication } from '#lib/types.ts'

  let {
    med,
    open,
    onclose,
    onsaved,
  }: { med: Medication; open: boolean; onclose: () => void; onsaved: () => void } = $props()

  let day = $state(toDateInput(new Date()))
  let time = $state(format(new Date(), 'HH:mm'))
  let note = $state('')
  let remarked = $state('')
  let zone = $state<ApplicationZone | undefined>()
  let zones = $derived(zonesFor(med.method))

  $effect(() => {
    if (!open) return
    day = toDateInput(new Date())
    time = format(new Date(), 'HH:mm')
    note = ''
    remarked = ''
    const list = zonesFor(med.method)
    if (!list || med.id === undefined) {
      zone = undefined
      return
    }
    void getGelApplicationHistory(med.id, 1).then((history) => {
      zone = getNextApplicationZone(list.order, history[0]?.applicationZone)
    })
  })

  async function save() {
    if (med.id === undefined || !day || !time) return
    await addMedicationLog({
      medicationId: med.id,
      timestamp: new Date(`${day}T${time}`),
      taken: true,
      ...(note ? { notes: note } : {}),
      ...(remarked ? { sideEffects: remarked } : {}),
      ...(zone ? { applicationZone: zone } : {}),
    })
    showToast(i18n.t('meds.logSaved'))
    onsaved()
    onclose()
  }
</script>

<FormPanel
  {open}
  title={i18n.t('meds.logTitle')}
  submitLabel={i18n.t('meds.logSave')}
  {onclose}
  onsubmit={save}
>
  <label>{i18n.t('meds.logDate')}<input type="date" name="day" bind:value={day} required /></label>
  <label>{i18n.t('meds.logTime')}<input type="time" name="time" bind:value={time} required /></label
  >
  {#if zones}
    <label>
      {i18n.t('today.zoneTitle')}
      <select name="zone" bind:value={zone}>
        {#each zones.order as option (option)}
          <option value={option}>{zoneLabel(option)}</option>
        {/each}
      </select>
    </label>
  {/if}
  <label>{i18n.t('meds.logNote')}<textarea name="note" bind:value={note}></textarea></label>
  <label
    >{i18n.t('meds.logRemarked')}<textarea name="remarked" bind:value={remarked}></textarea></label
  >
</FormPanel>

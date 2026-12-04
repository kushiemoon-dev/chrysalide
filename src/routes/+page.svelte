<script lang="ts">
  import { onMount } from 'svelte'
  import { format, addDays } from 'date-fns'
  import { i18n, getDateLocale } from '#lib/i18n.svelte.ts'
  import PageHeader from '#lib/components/kit/PageHeader.svelte'
  import Block from '#lib/components/kit/Block.svelte'
  import FormPanel from '#lib/components/kit/FormPanel.svelte'
  import RangeReading from '#lib/components/kit/RangeReading.svelte'
  import WeekStrip from '#lib/components/today/WeekStrip.svelte'
  import BandGauge from '#lib/components/today/BandGauge.svelte'
  import { showToast } from '#lib/components/kit/toast.svelte.ts'
  import { MOOD_LEVELS } from '#lib/components/journal/mood-config.ts'
  import {
    getMedications,
    getMedicationLogsBetween,
    getBloodTests,
    getUpcomingAppointments,
    getJournalEntries,
    getGelApplicationHistory,
    addMedicationLog,
    undoMedicationLog,
    upsertQuickMood,
  } from '#lib/db.ts'
  import { estimateStockDaysRemaining } from '#lib/notifications.ts'
  import { runAutoValidationCatchUp } from '#lib/auto-validation-catchup.ts'
  import { getNextApplicationZone } from '#lib/utils.ts'
  import { zoneLabel } from '#lib/zone-labels.ts'
  import { rangeContextFor, getStartupProfile } from '#lib/profile.ts'
  import { rangeFor, readValue } from '#lib/charts/range.ts'
  import {
    dosesForDay,
    weekStrip,
    statusSentence,
    zonesFor,
    type DoseSlot,
  } from '#lib/pages/today.ts'
  import type {
    Medication,
    MedicationLog,
    Appointment,
    JournalEntry,
    BloodTest,
    BloodMarker,
    ApplicationZone,
    MoodLevel,
  } from '#lib/types.ts'

  const seoTitle = 'Chrysalide : suivi HRT privé pour personnes trans'
  const seoDescription =
    'Suivi médical personnel pour personnes trans : hormones, bilans sanguins, rendez-vous, progression physique. 100% local, sans compte, aucune donnée envoyée à un serveur.'
  const seoUrl = 'https://chrysalide.kushie.dev/'
  const seoImage = 'https://chrysalide.kushie.dev/og-banner.png'

  let loaded = $state(false)
  let firstName = $state<string | undefined>()
  let meds = $state<Medication[]>([])
  let weekLogs = $state<MedicationLog[]>([])
  let bloodTest = $state<BloodTest | undefined>()
  let context = $state<'feminizing' | 'masculinizing' | null>(null)
  let appointment = $state<Appointment | undefined>()
  let entry = $state<JournalEntry | undefined>()
  let lastZones = $state<Record<number, ApplicationZone | undefined>>({})

  const today = new Date()
  let slots = $derived(dosesForDay(meds, weekLogs, today))
  let week = $derived(weekStrip(meds, weekLogs, today))
  let status = $derived(statusSentence(slots))
  let medById = $derived(new Map(meds.map((m) => [m.id, m])))

  // Primary hormone of the path: estradiol or testosterone. No path, no target.
  let primaryMarker = $derived<BloodMarker | null>(
    context === 'feminizing' ? 'estradiol' : context === 'masculinizing' ? 'testosterone' : null
  )
  let primary = $derived(bloodTest?.results.find((r) => r.marker === primaryMarker))
  let band = $derived(primaryMarker ? rangeFor(primaryMarker, context) : null)
  let reading = $derived(primary ? readValue(primary.value, band) : null)

  let stock = $derived.by(() => {
    const tracked = meds
      .filter((m) => m.stock !== undefined && !m.draft)
      .map((m) => ({ med: m, days: estimateStockDaysRemaining(m) }))
      .filter((s): s is { med: Medication; days: number } => s.days !== null)
      .sort((a, b) => a.days - b.days)
    return tracked[0]
  })

  async function load() {
    const monday = new Date(
      today.getFullYear(),
      today.getMonth(),
      today.getDate() - ((today.getDay() + 6) % 7)
    )
    const [profile, activeMeds, logs, tests, appointments, entries] = await Promise.all([
      getStartupProfile(),
      getMedications(true),
      getMedicationLogsBetween(monday, addDays(monday, 7)),
      getBloodTests(1),
      getUpcomingAppointments(),
      getJournalEntries(20),
    ])
    firstName = profile?.firstName
    context = rangeContextFor(profile?.targetGender)
    meds = activeMeds
    weekLogs = logs
    bloodTest = tests[0]
    appointment = appointments[0]
    entry = entries.find((e) => !e.isPrivate && e.content)

    const zoned = activeMeds.filter((m) => m.id !== undefined && zonesFor(m.method))
    const history = await Promise.all(zoned.map((m) => getGelApplicationHistory(m.id as number, 1)))
    lastZones = Object.fromEntries(
      zoned.map((m, i) => [m.id as number, history[i]?.[0]?.applicationZone])
    )
    loaded = true
  }

  const doseText = (m: Medication) => `${m.dosage} ${m.unit}`

  // --- logging a dose ---
  let zoneSlot = $state<DoseSlot | undefined>()
  let chosenZone = $state<ApplicationZone | undefined>()
  let zoneMed = $derived(zoneSlot ? medById.get(zoneSlot.medicationId) : undefined)
  let zoneList = $derived(zoneMed ? zonesFor(zoneMed.method) : null)

  function suggestedZone(med: Medication): ApplicationZone | undefined {
    const list = zonesFor(med.method)
    if (!list || med.id === undefined) return undefined
    return getNextApplicationZone(list.order, lastZones[med.id])
  }

  async function record(slot: DoseSlot, zone?: ApplicationZone) {
    await addMedicationLog({
      medicationId: slot.medicationId,
      timestamp: new Date(),
      taken: true,
      scheduledTime: slot.time,
      doseIndex: slot.doseIndex,
      ...(zone ? { applicationZone: zone } : {}),
    })
    showToast(i18n.t('today.logged'))
    await load()
  }

  function markDone(slot: DoseSlot) {
    const med = medById.get(slot.medicationId)
    if (med && zonesFor(med.method)) {
      zoneSlot = slot
      chosenZone = suggestedZone(med)
      return
    }
    void record(slot)
  }

  async function saveZone() {
    const slot = zoneSlot
    if (!slot) return
    zoneSlot = undefined
    await record(slot, chosenZone)
  }

  async function undo(slot: DoseSlot) {
    if (slot.logId === undefined) return
    await undoMedicationLog(slot.logId)
    showToast(i18n.t('today.undone'))
    await load()
  }

  async function setMood(mood: MoodLevel) {
    await upsertQuickMood(mood)
    showToast(i18n.t('today.moodSaved'))
  }

  async function catchUpThenReload() {
    try {
      if ((await runAutoValidationCatchUp()) > 0) await load()
    } catch (error) {
      console.error('[AutoValidation] catch-up failed:', error)
    }
  }

  onMount(() => {
    void load().then(catchUpThenReload)
    const onVisible = () => {
      if (document.visibilityState === 'visible') void catchUpThenReload()
    }
    document.addEventListener('visibilitychange', onVisible)
    return () => document.removeEventListener('visibilitychange', onVisible)
  })

  const dateFns = () => ({ locale: getDateLocale(i18n.locale) })
</script>

<svelte:head>
  <title>{seoTitle}</title>
  <meta name="description" content={seoDescription} />
  <link rel="canonical" href={seoUrl} />
  <meta property="og:type" content="website" />
  <meta property="og:url" content={seoUrl} />
  <meta property="og:title" content={seoTitle} />
  <meta property="og:description" content={seoDescription} />
  <meta property="og:image" content={seoImage} />
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content={seoTitle} />
  <meta name="twitter:description" content={seoDescription} />
  <meta name="twitter:image" content={seoImage} />
</svelte:head>

<PageHeader
  eyebrow={firstName ? `${i18n.t('nav.today')}, ${firstName}` : i18n.t('nav.today')}
  title={format(today, 'EEEE d MMMM', dateFns())}
/>
{#if loaded}
  <p class="status">{i18n.tf(status.key, status.params)}</p>

  <div class="grid">
    <div class="hero">
      <Block flag title={i18n.t('today.dosesTitle')}>
        <WeekStrip days={week} />
        {#if meds.length === 0}
          <p class="empty">{i18n.t('today.noMedsText')}</p>
          <a class="cta" href="/medications/new">{i18n.t('today.addMed')}</a>
        {:else}
          <ul class="doses">
            {#each slots as slot (`${slot.medicationId}-${slot.doseIndex}`)}
              {@const med = medById.get(slot.medicationId)}
              {#if med}
                <li class="dose">
                  <div>
                    <h3><a href={`/medications/${med.id}`}>{med.name}</a></h3>
                    <p>
                      {doseText(med)}{slot.time ? `, ${slot.time}` : ''}
                      {#if !slot.takenAt && zonesFor(med.method)}
                        <br />{i18n.t('today.zoneSuggested')}&nbsp;: {zoneLabel(
                          suggestedZone(med) ?? zonesFor(med.method)!.order[0]!
                        )}
                      {/if}
                    </p>
                  </div>
                  {#if slot.takenAt}
                    <span class="done">
                      <svg viewBox="0 0 12 12" width="14" height="14" aria-hidden="true"
                        ><path d="m2.5 6.2 2.4 2.4 4.6-5" /></svg
                      >
                      {i18n.tf('today.doneAt', { time: format(slot.takenAt, 'HH:mm') })}
                    </span>
                    <button type="button" class="ghost" onclick={() => undo(slot)}
                      >{i18n.t('today.undo')}</button
                    >
                  {:else}
                    <button type="button" class="primary" onclick={() => markDone(slot)}
                      >{i18n.t('today.markDone')}</button
                    >
                  {/if}
                </li>
              {/if}
            {/each}
          </ul>
        {/if}
      </Block>
    </div>

    <Block title={i18n.t('today.lastBlood')}>
      {#if bloodTest}
        {#if primary && primaryMarker}
          <p class="big">
            {i18n.t(`bloodtests.markers.${primaryMarker}`)}
            {primary.value}
            {primary.unit}
          </p>
          {#if band}
            <BandGauge value={primary.value} {band} />
            <p class="sub">
              {i18n.tf('today.target', { min: band.min, max: band.max, unit: primary.unit })}
            </p>
          {/if}
          {#if reading}<RangeReading {reading} />{/if}
        {:else}
          <p class="big">{i18n.tf('today.bloodCount', { count: bloodTest.results.length })}</p>
        {/if}
        <p class="sub">
          {i18n.tf('today.bloodDate', {
            date: format(new Date(bloodTest.date), 'd MMMM', dateFns()),
          })}
        </p>
        <a class="more" href="/bloodtests">{i18n.t('today.allBlood')}</a>
      {:else}
        <p class="empty">{i18n.t('today.noBlood')}</p>
        <a class="cta" href="/bloodtests/new">{i18n.t('today.addBlood')}</a>
      {/if}
    </Block>

    <Block title={i18n.t('today.nextAppt')}>
      {#if appointment}
        <a class="big link" href={`/appointments/${appointment.id}`}>
          {format(new Date(appointment.date), 'EEEE d', dateFns())}
        </a>
        <p class="sub">
          {appointment.doctor || i18n.t('appointments.types.' + appointment.type)}{appointment.time
            ? `, ${appointment.time}`
            : ''}
        </p>
      {:else}
        <p class="empty">{i18n.t('dashboard.noAppts')}</p>
        <a class="cta" href="/appointments/new">{i18n.t('dashboard.addAppt')}</a>
      {/if}
    </Block>

    <Block title={i18n.t('today.stock')}>
      {#if stock}
        <a class="big link" href={`/medications/${stock.med.id}`}
          >{i18n.tf('today.stockDays', { days: stock.days })}</a
        >
        <p class="sub">
          {i18n.tf('today.stockRestock', {
            name: stock.med.name,
            date: format(addDays(today, stock.days), 'd MMMM', dateFns()),
          })}
        </p>
      {:else}
        <p class="empty">{i18n.t('today.stockNone')}</p>
      {/if}
    </Block>

    <Block title={i18n.t('today.mood')}>
      <div class="moods">
        {#each MOOD_LEVELS as level (level)}
          <button type="button" onclick={() => setMood(level)}
            >{i18n.t(`journal.moods.${level}`)}</button
          >
        {/each}
      </div>
      {#if entry}
        <p class="sub">{i18n.t('today.lastEntry')}</p>
        <a class="quote" href={`/journal/${entry.id}`}>« {entry.content} »</a>
      {/if}
    </Block>
  </div>

  <FormPanel
    open={zoneSlot !== undefined}
    title={i18n.t('today.zoneTitle')}
    submitLabel={i18n.t('today.zoneSubmit')}
    onclose={() => (zoneSlot = undefined)}
    onsubmit={saveZone}
  >
    {#if zoneList}
      <fieldset aria-label={i18n.t('today.zoneTitle')}>
        {#each zoneList.order as zone (zone)}
          <label class="zone">
            <input type="radio" name="zone" value={zone} bind:group={chosenZone} />
            {zoneLabel(zone)}
          </label>
        {/each}
      </fieldset>
    {/if}
  </FormPanel>
{/if}

<style>
  .status {
    margin: -8px 0 20px;
    font-size: 18px;
    color: var(--muted);
  }
  .grid {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 16px;
    max-width: 1260px;
  }
  .hero {
    grid-column: 1 / -1;
  }
  .grid > :global(*) {
    animation: rise 0.5s var(--ease) both;
  }
  .grid > :global(*:nth-child(2)) {
    animation-delay: 60ms;
  }
  .grid > :global(*:nth-child(3)) {
    animation-delay: 120ms;
  }
  .grid > :global(*:nth-child(4)) {
    animation-delay: 180ms;
  }
  .grid > :global(*:nth-child(5)) {
    animation-delay: 240ms;
  }
  @keyframes rise {
    from {
      opacity: 0;
      transform: translateY(8px);
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .grid > :global(*) {
      animation: none;
    }
  }
  :global(.reduce-motion) .grid > :global(*) {
    animation: none;
  }
  .doses {
    margin: 0;
    padding: 0;
    list-style: none;
    display: grid;
    gap: 10px;
  }
  .dose {
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 12px 14px;
    border-radius: 18px;
    background: var(--bg);
  }
  .dose > div {
    flex: 1;
    min-width: 0;
  }
  h3 {
    margin: 0;
    font-family: var(--font-display);
    font-size: 18px;
  }
  h3 a {
    color: inherit;
    text-decoration: none;
  }
  .dose p {
    margin: 2px 0 0;
    color: var(--muted);
    font-size: 14.5px;
  }
  .done {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    font-weight: 700;
    color: var(--ok);
  }
  .done svg {
    fill: none;
    stroke: currentColor;
    stroke-width: 2;
    stroke-linecap: round;
    stroke-linejoin: round;
  }
  .more {
    display: inline-flex;
    align-items: center;
    min-height: 44px;
    color: var(--ink);
    font-weight: 700;
  }
  button,
  .cta {
    min-height: 44px;
    padding: 0 18px;
    border-radius: 99px;
    font: inherit;
    font-weight: 700;
    cursor: pointer;
  }
  .primary,
  .cta {
    display: inline-flex;
    align-items: center;
    border: 0;
    background: var(--accent);
    color: var(--accent-ink);
    text-decoration: none;
  }
  .ghost {
    border: 1.5px solid var(--line);
    background: none;
    color: var(--ink);
  }
  button:focus-visible,
  a:focus-visible {
    outline: 3px solid var(--accent);
    outline-offset: 2px;
  }
  .big {
    margin: 0;
    font-family: var(--font-display);
    font-weight: 700;
    font-size: 26px;
    letter-spacing: -0.02em;
  }
  .link {
    display: block;
    color: inherit;
    text-decoration: none;
  }
  .sub,
  .empty {
    margin: 6px 0 0;
    color: var(--muted);
    font-size: 15px;
  }
  .empty + .cta {
    margin-top: 10px;
  }
  .moods {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
  }
  .moods button {
    min-height: 40px;
    border: 1.5px solid var(--line);
    background: none;
    color: var(--ink);
    padding: 0 14px;
  }
  .moods button:hover {
    background: var(--tint-p);
  }
  .quote {
    display: block;
    margin-top: 4px;
    color: var(--ink);
    text-decoration: none;
    font-style: italic;
  }
  fieldset {
    border: 0;
    margin: 0;
    padding: 0;
    display: grid;
    gap: 8px;
  }
  .zone {
    display: flex;
    align-items: center;
    gap: 10px;
    min-height: 44px;
    padding: 0 14px;
    border: 1.5px solid var(--line);
    border-radius: 14px;
  }
  .zone:has(input:checked) {
    border-color: var(--accent);
    background: var(--tint-p);
  }
  @media (max-width: 860px) {
    .grid {
      grid-template-columns: minmax(0, 1fr);
    }
    .dose {
      flex-wrap: wrap;
    }
  }
</style>

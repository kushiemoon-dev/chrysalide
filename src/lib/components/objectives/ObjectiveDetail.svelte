<script lang="ts">
  import { format } from 'date-fns'
  import { goto } from '$app/navigation'
  import { i18n, getDateLocale } from '#lib/i18n.svelte.ts'
  import {
    updateObjective,
    deleteObjective,
    addMilestone,
    deleteMilestone,
    toggleMilestone,
    updateMilestone,
    recalculateObjectiveProgress,
    getAppointmentsByObjective,
    getPractitioners,
  } from '#lib/db.ts'
  import { nextStep, isCompletion } from '#lib/pages/objectives.ts'
  import { toDateInput, fromDateInput } from '#lib/date-input.ts'
  import Blahaj from '#lib/components/kit/Blahaj.svelte'
  import StonePath from '#lib/components/kit/StonePath.svelte'
  import Checklist from '#lib/components/kit/Checklist.svelte'
  import { showToast } from '#lib/components/kit/toast.svelte.ts'
  import type {
    Appointment,
    Milestone,
    Objective,
    ObjectiveStatus,
    Practitioner,
  } from '#lib/types.ts'

  let {
    objective,
    milestones,
    oncomplete,
    onchange,
  }: {
    objective: Objective
    milestones: Milestone[]
    oncomplete: () => void
    onchange: () => void
  } = $props()

  const locale = () => getDateLocale(i18n.locale)
  const STATUSES: ObjectiveStatus[] = [
    'not_started',
    'in_progress',
    'completed',
    'paused',
    'cancelled',
  ]
  let appts = $state<Appointment[]>([])
  let team = $state<Practitioner[]>([])

  let ordered = $derived([...milestones].sort((a, b) => a.order - b.order))
  let next = $derived(nextStep(ordered))
  let done = $derived(ordered.filter((m) => m.achieved).length)
  let percent = $derived(
    ordered.length > 0 ? Math.round((done / ordered.length) * 100) : (objective.progress ?? 0)
  )
  const nameOf = (id: number) => team.find((p) => p.id === id)?.name ?? `#${id}`

  $effect(() => {
    if (objective.id === undefined) return
    void getAppointmentsByObjective(objective.id).then((list) => (appts = list))
    void getPractitioners().then((list) => (team = list))
  })

  async function setStatus(status: ObjectiveStatus) {
    if (objective.id === undefined) return
    await updateObjective(objective.id, {
      status,
      completedDate: status === 'completed' ? new Date() : undefined,
      ...(status === 'completed' ? { progress: 100 } : {}),
    })
    if (status === 'completed') oncomplete()
    else if (status === 'paused') showToast(i18n.t('goals.paused'))
    onchange()
  }

  async function changeSteps(items: { text: string; done: boolean }[]) {
    if (objective.id === undefined) return
    const before = ordered
    if (items.length > before.length) {
      const added = items[items.length - 1]!
      await addMilestone({
        objectiveId: objective.id,
        title: added.text,
        achieved: false,
        order: before.reduce((max, m) => Math.max(max, m.order), -1) + 1,
      })
      await recalculateObjectiveProgress(objective.id)
      onchange()
      return
    }
    const index = items.findIndex((item, i) => item.done !== before[i]?.achieved)
    const target = before[index]
    if (!target?.id) return
    await toggleMilestone(target.id, items[index]!.done)
    const after = before.map((m, i) => (i === index ? { ...m, achieved: items[index]!.done } : m))
    await recalculateObjectiveProgress(objective.id)
    if (isCompletion(before, after) && objective.status !== 'completed') {
      await updateObjective(objective.id, {
        status: 'completed',
        completedDate: new Date(),
        progress: 100,
      })
      oncomplete()
    }
    onchange()
  }

  async function editStep(index: number, value: { text: string; date: string }) {
    const target = ordered[index]
    if (!target?.id) return
    await updateMilestone(target.id, {
      title: value.text,
      date: value.date ? fromDateInput(value.date) : undefined,
    })
    onchange()
  }

  async function removeStep(index: number) {
    const target = ordered[index]
    if (!target?.id || objective.id === undefined) return
    await deleteMilestone(target.id)
    await recalculateObjectiveProgress(objective.id)
    onchange()
  }

  async function remove() {
    if (objective.id === undefined || !confirm(i18n.t('goals.deleteConfirm'))) return
    await deleteObjective(objective.id)
    showToast(i18n.t('goals.deleted'))
    await goto('/objectives')
    onchange()
  }
</script>

<p class="sub">
  {i18n.t(`objectives.categories.${objective.category}`)}
  {#if objective.targetDate}
    , {i18n.tf('goals.dueOn', {
      date: format(new Date(objective.targetDate), 'd MMMM yyyy', { locale: locale() }),
    })}
  {/if}
</p>
<h2 class="title">{objective.title}</h2>
{#if objective.description}<p class="sub">{objective.description}</p>{/if}

<div class="hero">
  <Blahaj {percent} label={i18n.tf('goals.progressLabel', { percent })} />
  <div>
    <p class="percent">{i18n.tf('goals.progressLabel', { percent })}</p>
    {#if ordered.length > 0}
      <p class="sub">{i18n.tf('goals.stepsCount', { done, total: ordered.length })}</p>
    {/if}
  </div>
</div>

{#if ordered.length > 0}
  <StonePath size="lg" steps={ordered.map((m) => ({ label: m.title, done: m.achieved }))} />
{/if}

<section>
  <h3>{i18n.t('goals.nextStep')}</h3>
  <p class="next">
    {next
      ? next.title
      : ordered.length > 0
        ? i18n.t('goals.allStepsDone')
        : i18n.t('goals.noSteps')}
  </p>
</section>

<section>
  <h3>{i18n.t('goals.stepsTitle')}</h3>
  <Checklist
    items={ordered.map((m) => ({
      text: m.title,
      done: m.achieved,
      date: m.date ? toDateInput(new Date(m.date)) : undefined,
    }))}
    onchange={changeSteps}
    onremove={removeStep}
    onedit={editStep}
    addLabel={i18n.t('goals.stepAdd')}
  />
</section>

<div class="acts">
  <label class="status">
    {i18n.t('goals.statusLabel')}
    <select
      value={objective.status}
      onchange={(e) => setStatus(e.currentTarget.value as ObjectiveStatus)}
    >
      {#each STATUSES as s (s)}
        <option value={s}>{i18n.t(`objectives.detail.statuses.${s}`)}</option>
      {/each}
    </select>
  </label>
  {#if objective.status === 'paused'}
    <button type="button" class="ghost" onclick={() => setStatus('in_progress')}
      >{i18n.t('goals.resume')}</button
    >
  {:else if objective.status !== 'completed' && objective.status !== 'cancelled'}
    <button type="button" class="ghost" onclick={() => setStatus('paused')}
      >{i18n.t('goals.pause')}</button
    >
  {/if}
  <a class="ghost" href={`/objectives/${objective.id}/edit`}>{i18n.t('goals.edit')}</a>
</div>

{#if objective.information}
  <section>
    <h3>{i18n.t('goals.infoTitle')}</h3>
    <p>{objective.information}</p>
  </section>
{/if}

{#if (objective.envisagedPractitionerIds?.length ?? 0) > 0 || (objective.chosenPractitionerIds?.length ?? 0) > 0}
  <section>
    <h3>{i18n.t('goals.withWhom')}</h3>
    {#if objective.envisagedPractitionerIds?.length}
      <p class="sub">{i18n.t('objectives.act.envisagedPractitioners')}</p>
      {#each objective.envisagedPractitionerIds as id (id)}
        <p><a href={`/practitioners/${id}`}>{nameOf(id)}</a></p>
      {/each}
    {/if}
    {#if objective.chosenPractitionerIds?.length}
      <p class="sub">{i18n.t('objectives.act.chosenPractitioners')}</p>
      {#each objective.chosenPractitionerIds as id (id)}
        <p><a href={`/practitioners/${id}`}>{nameOf(id)}</a></p>
      {/each}
    {/if}
  </section>
{/if}

{#if appts.length > 0}
  <section>
    <h3>{i18n.t('goals.linkedAppts')}</h3>
    <ul class="appts">
      {#each appts as a (a.id)}
        <li>
          <a href={`/appointments/${a.id}`}>
            {format(new Date(a.date), 'd MMM yyyy', { locale: locale() })}{a.time
              ? `, ${a.time}`
              : ''}
          </a>
          <span class="appointment-who">{a.doctor ?? i18n.t(`appointments.types.${a.type}`)}</span>
        </li>
      {/each}
    </ul>
  </section>
{/if}

{#if objective.notes}
  <section>
    <h3>{i18n.t('goals.notesTitle')}</h3>
    <p>{objective.notes}</p>
  </section>
{/if}

<button type="button" class="danger" onclick={remove}>{i18n.t('goals.delete')}</button>

<style>
  .sub {
    margin: 0;
    color: var(--muted);
    font-size: 15px;
  }
  .title {
    margin: 2px 0 8px;
    font-family: var(--font-display);
    font-size: 30px;
    line-height: 1.05;
    letter-spacing: -0.02em;
  }
  .hero {
    display: flex;
    align-items: center;
    gap: 18px;
    margin: 18px 0;
  }
  .hero :global(.shark) {
    width: 140px;
    flex: none;
  }
  .percent {
    margin: 0;
    font-family: var(--font-display);
    font-size: 22px;
    font-weight: 700;
  }
  section {
    margin-top: 22px;
  }
  h3 {
    margin: 0 0 8px;
    font-family: var(--font-body);
    font-size: 14.5px;
    color: var(--muted);
  }
  p {
    margin: 0 0 4px;
  }
  .next {
    font-family: var(--font-display);
    font-size: 22px;
    font-weight: 700;
  }
  .acts {
    display: flex;
    flex-wrap: wrap;
    align-items: flex-end;
    gap: 10px;
    margin-top: 22px;
  }
  .status {
    display: grid;
    gap: 4px;
    font-size: 14px;
    font-weight: 700;
  }
  select {
    min-height: 44px;
    padding: 0 12px;
    border: 1.5px solid var(--line);
    border-radius: var(--radius-field);
    background: var(--bg);
    color: var(--ink);
    font: inherit;
  }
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
  .appts {
    margin: 0;
    padding: 0;
    list-style: none;
    display: grid;
    gap: 6px;
  }
  .appts li {
    display: flex;
    justify-content: space-between;
    gap: 12px;
  }
  p a,
  .appts a {
    color: var(--ink);
    font-weight: 700;
  }
  a:focus-visible,
  button:focus-visible,
  select:focus-visible {
    outline: 3px solid var(--accent);
    outline-offset: 2px;
  }
</style>

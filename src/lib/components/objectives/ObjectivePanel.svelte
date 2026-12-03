<script lang="ts">
  import { i18n } from '#lib/i18n.svelte.ts'
  import { addObjective, addMilestone, updateObjective } from '#lib/db.ts'
  import { getStartupProfile } from '#lib/profile.ts'
  import { toDateInput, fromDateInput } from '#lib/date-input.ts'
  import { getTemplatesForContext, type ObjectiveTemplate } from '#lib/objective-templates.ts'
  import { focusFirstError, type FieldErrors } from '#lib/components/kit/form-errors.ts'
  import { showToast } from '#lib/components/kit/toast.svelte.ts'
  import FormPanel from '#lib/components/kit/FormPanel.svelte'
  import ObjectiveFormFields from './ObjectiveFormFields.svelte'
  import type {
    ActCategory,
    Objective,
    ObjectiveCategory,
    ObjectiveStatus,
    UserProfile,
  } from '#lib/types.ts'

  let {
    objective,
    onclose,
    onsaved,
  }: { objective?: Objective; onclose: () => void; onsaved: (id: number) => void } = $props()

  let tab = $state<'template' | 'custom'>('template')
  let profile = $state<UserProfile | null>(null)
  let title = $state('')
  let description = $state('')
  let category = $state<ObjectiveCategory>('medical')
  let status = $state<ObjectiveStatus>('not_started')
  let targetDate = $state('')
  let notes = $state('')
  let actCategory = $state<ActCategory | ''>('')
  let information = $state('')
  let startSteps = $state<{ text: string; done: boolean }[]>([])
  let errors = $state<FieldErrors>({})
  let marker = $state<HTMLElement>()

  let templates = $derived(
    getTemplatesForContext(
      (profile?.targetGender ?? undefined) as 'feminizing' | 'masculinizing' | 'non-binary'
    )
  )
  const groups = $derived(
    (['feminizing', 'masculinizing', 'common'] as const)
      .map((context) => ({ context, items: templates.filter((t) => t.context === context) }))
      .filter((g) => g.items.length > 0)
  )
  const groupKey = {
    feminizing: 'feminizingPath',
    masculinizing: 'masculinizingPath',
    common: 'commonPath',
  }

  $effect(() => {
    errors = {}
    title = objective?.title ?? ''
    description = objective?.description ?? ''
    category = objective?.category ?? 'medical'
    status = objective?.status ?? 'not_started'
    targetDate = objective?.targetDate ? toDateInput(new Date(objective.targetDate)) : ''
    notes = objective?.notes ?? ''
    actCategory = objective?.actCategory ?? ''
    information = objective?.information ?? ''
    startSteps = []
    tab = objective ? 'custom' : 'template'
    void getStartupProfile().then((p) => (profile = p ?? null))
  })

  function applyTemplate(template: ObjectiveTemplate) {
    title = i18n.t(`objectives.templates.${template.id}.title`)
    description = i18n.t(`objectives.templates.${template.id}.description`)
    category = template.category
    status = 'not_started'
    startSteps = (i18n.raw<string[]>(`objectives.templates.${template.id}.milestones`) ?? []).map(
      (text) => ({ text, done: false })
    )
    tab = 'custom'
  }

  async function save() {
    errors = title.trim() ? {} : { title: 'goals.errors.title' }
    if (Object.keys(errors).length > 0) {
      const form = marker?.closest('form')
      if (form) focusFirstError(form, errors)
      return
    }
    const fields = {
      title: title.trim(),
      description: description.trim() || undefined,
      category,
      status,
      targetDate: targetDate ? fromDateInput(targetDate) : undefined,
      notes: notes.trim() || undefined,
      actCategory: category === 'medical' && actCategory ? actCategory : undefined,
      information: category === 'medical' ? information.trim() || undefined : undefined,
    }
    let id: number
    if (objective?.id !== undefined) {
      await updateObjective(objective.id, {
        ...fields,
        ...(status === 'completed' && objective.status !== 'completed'
          ? { completedDate: new Date(), progress: 100 }
          : {}),
      })
      id = objective.id
    } else {
      id = (await addObjective({ ...fields, progress: 0, source: 'objective' })) as number
      for (const [order, step] of startSteps.entries())
        await addMilestone({ objectiveId: id, title: step.text, achieved: false, order })
    }
    showToast(i18n.t('goals.saved'))
    onsaved(id)
  }
</script>

<FormPanel
  open={true}
  title={i18n.t(objective ? 'goals.panelEdit' : 'goals.panelNew')}
  {onclose}
  onsubmit={save}
>
  <span bind:this={marker} hidden></span>
  {#if !objective}
    <div class="tabs" role="group" aria-label={i18n.t('goals.panelNew')}>
      <button type="button" aria-pressed={tab === 'template'} onclick={() => (tab = 'template')}>
        {i18n.t('goals.templatesTitle')}
      </button>
      <button type="button" aria-pressed={tab === 'custom'} onclick={() => (tab = 'custom')}>
        {i18n.t('goals.customTitle')}
      </button>
    </div>
  {/if}

  {#if tab === 'template' && !objective}
    <p class="hint">{i18n.t('objectives.newObjective.templateHint')}</p>
    {#each groups as group (group.context)}
      <section>
        <h3>{i18n.t(`objectives.newObjective.${groupKey[group.context]}`)}</h3>
        <ul>
          {#each group.items as template (template.id)}
            <li>
              <button type="button" onclick={() => applyTemplate(template)}>
                <b>{i18n.t(`objectives.templates.${template.id}.title`)}</b>
                <small>
                  {i18n.tf('objectives.newObjective.stepsCount', {
                    count:
                      i18n.raw<string[]>(`objectives.templates.${template.id}.milestones`)
                        ?.length ?? 0,
                  })}{template.estimatedDuration ? `, ${template.estimatedDuration}` : ''}
                </small>
              </button>
            </li>
          {/each}
        </ul>
      </section>
    {/each}
  {:else}
    <ObjectiveFormFields
      bind:title
      bind:description
      bind:category
      bind:status
      bind:targetDate
      bind:notes
      bind:actCategory
      bind:information
      bind:startSteps
      editing={objective !== undefined}
      {errors}
    />
  {/if}
</FormPanel>

<style>
  .tabs {
    display: flex;
    gap: 6px;
  }
  .tabs button {
    flex: 1;
    min-height: 44px;
    border: 1.5px solid var(--line);
    border-radius: 99px;
    background: none;
    color: var(--muted);
    font: inherit;
    font-weight: 700;
    cursor: pointer;
  }
  .tabs button[aria-pressed='true'] {
    border-color: var(--ink);
    background: var(--ink);
    color: var(--bg);
  }
  .hint {
    margin: 0;
    color: var(--muted);
  }
  h3 {
    margin: 0 0 8px;
    font-family: var(--font-body);
    font-size: 14.5px;
    color: var(--muted);
  }
  ul {
    margin: 0;
    padding: 0;
    list-style: none;
    display: grid;
    gap: 8px;
  }
  li button {
    display: block;
    width: 100%;
    padding: 12px 14px;
    border: 1.5px solid var(--line);
    border-radius: 16px;
    background: none;
    color: var(--ink);
    font: inherit;
    text-align: left;
    cursor: pointer;
  }
  li button:hover {
    background: var(--bg);
  }
  li b {
    display: block;
    font-family: var(--font-display);
  }
  li small {
    color: var(--muted);
  }
  button:focus-visible {
    outline: 3px solid var(--accent);
    outline-offset: 2px;
  }
</style>

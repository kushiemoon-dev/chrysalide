<script lang="ts">
  import { i18n } from '#lib/i18n.svelte.ts'
  import { updateJournalEntry, deleteJournalEntry } from '#lib/db.ts'
  import { showToast } from '#lib/components/kit/toast.svelte.ts'
  import FormPanel from '#lib/components/kit/FormPanel.svelte'
  import { entryToDraft, draftToFields, canKeep, emptyDraft } from '#lib/pages/journal.ts'
  import EntryFields from './EntryFields.svelte'
  import type { JournalEntry } from '#lib/types.ts'

  let {
    entry,
    onclose,
    onsaved,
  }: { entry?: JournalEntry; onclose: () => void; onsaved: () => void } = $props()

  let draft = $state(emptyDraft(new Date()))

  $effect(() => {
    if (entry) draft = entryToDraft(entry)
  })

  async function save() {
    if (entry?.id === undefined || !canKeep(draft)) return
    const f = draftToFields(draft)
    // Explicit undefined so a cleared field is cleared, not left as it was
    await updateJournalEntry(entry.id, {
      date: f.date,
      content: f.content,
      mood: f.mood,
      energyLevel: f.energyLevel,
      sleepQuality: f.sleepQuality,
      tags: f.tags,
      sideEffects: f.sideEffects,
      isPrivate: f.isPrivate,
    })
    showToast(i18n.t('jrnl.updated'))
    onsaved()
  }

  async function remove() {
    if (entry?.id === undefined || !confirm(i18n.t('jrnl.deleteConfirm'))) return
    await deleteJournalEntry(entry.id)
    showToast(i18n.t('jrnl.deleted'))
    onsaved()
  }
</script>

<FormPanel open={entry !== undefined} title={i18n.t('jrnl.panelEdit')} {onclose} onsubmit={save}>
  <EntryFields bind:draft expanded={true} />
  <button type="button" class="danger" onclick={remove}>{i18n.t('jrnl.delete')}</button>
</FormPanel>

<style>
  .danger {
    align-self: start;
    min-height: 44px;
    padding: 0 20px;
    border: 1.5px solid var(--alert);
    border-radius: 99px;
    background: none;
    color: var(--alert);
    font: inherit;
    font-weight: 700;
    cursor: pointer;
  }
</style>

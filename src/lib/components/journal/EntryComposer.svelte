<script lang="ts">
  import { i18n } from '#lib/i18n.svelte.ts'
  import { addJournalEntry, updateJournalEntry, upsertQuickMood } from '#lib/db.ts'
  import { showToast } from '#lib/components/kit/toast.svelte.ts'
  import { emptyDraft, draftToFields, canKeep } from '#lib/pages/journal.ts'
  import EntryFields from './EntryFields.svelte'

  let { onsaved }: { onsaved: () => void } = $props()

  let draft = $state(emptyDraft(new Date()))
  let saving = $state(false)

  async function keep() {
    if (!canKeep(draft) || saving) return
    saving = true
    try {
      const fields = draftToFields(draft)
      // A mood with nothing written goes to the day's quick entry, never a second one (D4)
      if (!fields.content && !fields.isPrivate && fields.mood !== undefined) {
        const id = await upsertQuickMood(fields.mood, fields.date)
        await updateJournalEntry(id, {
          energyLevel: fields.energyLevel,
          sleepQuality: fields.sleepQuality,
          tags: fields.tags,
          sideEffects: fields.sideEffects,
        })
      } else {
        await addJournalEntry(fields)
      }
      draft = emptyDraft(new Date())
      showToast(i18n.t('jrnl.kept'))
      onsaved()
    } finally {
      saving = false
    }
  }
</script>

<form
  onsubmit={(e) => {
    e.preventDefault()
    void keep()
  }}
>
  <h2>{i18n.t('jrnl.composerTitle')}</h2>
  <EntryFields bind:draft expanded={draft.mood !== undefined || draft.content !== ''} />
  {#if draft.mood !== undefined || draft.content.trim() !== ''}
    <button type="submit" class="keep" disabled={saving}>{i18n.t('jrnl.keep')}</button>
  {/if}
</form>

<style>
  h2 {
    margin: 0 0 12px;
    font-family: var(--font-display);
    font-size: 22px;
  }
  .keep {
    min-height: 44px;
    margin-top: 16px;
    padding: 0 22px;
    border: 0;
    border-radius: 99px;
    background: var(--accent);
    color: var(--accent-ink);
    font: inherit;
    font-weight: 700;
    cursor: pointer;
  }
  .keep:focus-visible {
    outline: 3px solid var(--accent);
    outline-offset: 3px;
  }
</style>

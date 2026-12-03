<script lang="ts">
  import { i18n } from '#lib/i18n.svelte.ts'
  import { toDateInput } from '#lib/date-input.ts'
  import Switch from '#lib/components/kit/Switch.svelte'
  import LevelPicker from './LevelPicker.svelte'
  import TagInput from './TagInput.svelte'
  import { MOOD_LEVELS } from './mood-config'
  import type { EntryDraft } from '#lib/pages/journal.ts'

  let { draft = $bindable(), expanded }: { draft: EntryDraft; expanded: boolean } = $props()

  const today = toDateInput(new Date())
</script>

<div class="moods" role="group" aria-label={i18n.t('jrnl.composerTitle')}>
  {#each MOOD_LEVELS as level (level)}
    <button
      type="button"
      aria-pressed={draft.mood === level}
      onclick={() => (draft.mood = draft.mood === level ? undefined : level)}
    >
      {i18n.t(`journal.moods.${level}`)}
    </button>
  {/each}
</div>

{#if expanded}
  <div class="more">
    <div>
      <label for="entry-content">{i18n.t('jrnl.contentLabel')}</label>
      <textarea
        id="entry-content"
        bind:value={draft.content}
        placeholder={i18n.t('jrnl.contentPlaceholder')}
      ></textarea>
    </div>
    <div class="levels">
      <LevelPicker bind:value={draft.energy} label={i18n.t('jrnl.energy')} />
      <LevelPicker bind:value={draft.sleep} label={i18n.t('jrnl.sleep')} />
    </div>
    <div>
      <p class="label">{i18n.t('jrnl.tagsTitle')}</p>
      <TagInput bind:value={draft.tags} placeholder={i18n.t('journal.new.addTags')} />
    </div>
    <div>
      <label for="entry-effects">{i18n.t('jrnl.effects')}</label>
      <input
        id="entry-effects"
        bind:value={draft.effects}
        placeholder={i18n.t('jrnl.effectsHint')}
      />
    </div>
    <div>
      <label for="entry-day">{i18n.t('jrnl.day')}</label>
      <input id="entry-day" type="date" max={today} bind:value={draft.day} />
    </div>
    <Switch
      checked={draft.isPrivate}
      label={i18n.t('jrnl.private')}
      onchange={(value) => (draft.isPrivate = value)}
    />
  </div>
{/if}

<style>
  .moods {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
  }
  .moods button {
    min-height: 44px;
    padding: 0 16px;
    border: 1.5px solid var(--line);
    border-radius: 99px;
    background: none;
    color: var(--ink);
    font: inherit;
    font-weight: 700;
    cursor: pointer;
  }
  .moods button[aria-pressed='true'] {
    border-color: var(--ink);
    background: var(--ink);
    color: var(--bg);
  }
  .more {
    display: grid;
    gap: 16px;
    margin-top: 16px;
  }
  .levels {
    display: flex;
    flex-wrap: wrap;
    gap: 20px 32px;
  }
  label,
  .label {
    display: block;
    margin: 0 0 6px;
    font-weight: 700;
    font-size: 14.5px;
  }
  textarea,
  input {
    display: block;
    width: 100%;
    padding: 12px 14px;
    border: 1.5px solid var(--line);
    border-radius: var(--radius-field);
    background: var(--bg);
    color: var(--ink);
    font: inherit;
  }
  textarea {
    min-height: 110px;
    resize: vertical;
  }
  button:focus-visible,
  textarea:focus-visible,
  input:focus-visible {
    outline: 3px solid var(--accent);
    outline-offset: 2px;
  }
</style>

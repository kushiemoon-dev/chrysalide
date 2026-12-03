<script lang="ts">
  import { format } from 'date-fns'
  import { i18n, getDateLocale } from '#lib/i18n.svelte.ts'
  import { entryTitle } from '#lib/pages/journal.ts'
  import TagBadge from './TagBadge.svelte'
  import type { JournalEntry } from '#lib/types.ts'

  let { entries }: { entries: JournalEntry[] } = $props()
</script>

<ul>
  {#each entries as entry (entry.id)}
    {@const title = entryTitle(entry)}
    <li>
      <div class="meta">
        <time
          >{format(new Date(entry.date), 'EEEE d MMMM', {
            locale: getDateLocale(i18n.locale),
          })}</time
        >
        {#if entry.mood && title.kind === 'text'}
          <span class="mood">{i18n.t(`journal.moods.${entry.mood}`)}</span>
        {/if}
        {#if entry.isPrivate}<span class="mood">{i18n.t('jrnl.privateBadge')}</span>{/if}
      </div>
      {#if title.kind === 'mood'}
        <p class="mood-only">
          {i18n.tf('jrnl.moodOnly', { mood: i18n.t(`journal.moods.${title.mood}`) })}
        </p>
      {:else if title.kind === 'text'}
        <p class="text">{title.text}</p>
      {/if}
      {#if entry.tags.length > 0}
        <p class="tags">
          {#each entry.tags as tag (tag)}<TagBadge {tag} />{/each}
        </p>
      {/if}
      {#if entry.sideEffects?.length}
        <p class="effects">{entry.sideEffects.join(', ')}</p>
      {/if}
      <a class="edit" href={`/journal/${entry.id}`}>{i18n.t('jrnl.edit')}</a>
    </li>
  {/each}
</ul>

<style>
  ul {
    margin: 0;
    padding: 0;
    list-style: none;
  }
  li {
    padding: 16px 0;
    border-top: 1.5px solid var(--line);
  }
  li:first-child {
    border-top: 0;
  }
  .meta {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px 12px;
    color: var(--muted);
    font-size: 14px;
    font-weight: 700;
  }
  .mood {
    padding: 2px 10px;
    border-radius: 99px;
    background: var(--tint-p);
    color: var(--ink);
    font-size: 13px;
  }
  p {
    margin: 6px 0 0;
  }
  .text {
    white-space: pre-wrap;
    overflow-wrap: anywhere;
  }
  .mood-only {
    font-family: var(--font-display);
    font-size: 18px;
    font-weight: 700;
  }
  .tags {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
  }
  .effects {
    color: var(--muted);
    font-size: 14.5px;
  }
  .edit {
    display: inline-block;
    margin-top: 8px;
    color: var(--ink);
    font-weight: 700;
  }
  .edit:focus-visible {
    outline: 3px solid var(--accent);
    outline-offset: 2px;
  }
</style>

<script lang="ts">
  import { format } from 'date-fns'
  import { goto } from '$app/navigation'
  import { i18n, getDateLocale } from '#lib/i18n.svelte.ts'
  import { deletePhysicalProgress } from '#lib/db.ts'
  import { prefs } from '#lib/preferences.svelte.ts'
  import { showToast } from '#lib/components/kit/toast.svelte.ts'
  import { MEASUREMENT_KEYS, MEASUREMENT_LABEL_KEY, MEASUREMENT_UNITS } from './measurements'
  import type { PhysicalProgress } from '#lib/types.ts'

  let {
    entry,
    onedit,
    onchange,
  }: { entry: PhysicalProgress; onedit: () => void; onchange: () => void } = $props()

  const date = $derived(
    format(new Date(entry.date), 'd MMMM yyyy', { locale: getDateLocale(i18n.locale) })
  )
  const hidden = $derived(prefs.value.hidePhotosOnOpen)
  const present = $derived(MEASUREMENT_KEYS.filter((k) => entry.measurements?.[k] !== undefined))

  async function remove() {
    if (entry.id === undefined || !confirm(i18n.t('progress.detail.deleteConfirm'))) return
    await deletePhysicalProgress(entry.id)
    showToast(i18n.t('prog.deleted'))
    await goto('/progress')
    onchange()
  }
</script>

<h2 class="title">{i18n.tf('prog.entryOf', { date })}</h2>
<div class="acts">
  <button type="button" class="ghost" onclick={onedit}>{i18n.t('prog.edit')}</button>
</div>

{#if entry.photos?.length}
  <section class="photos">
    {#each entry.photos as photo, i (i)}
      {#if hidden}
        <p class="flat">{i18n.t('prog.hidden')}</p>
      {:else}
        <img src={photo} alt={i18n.tf('prog.photoAlt', { date })} />
      {/if}
    {/each}
  </section>
{/if}

{#if present.length > 0}
  <section>
    <h3>{i18n.t('progress.detail.measurements')}</h3>
    <ul class="values">
      {#each present as key (key)}
        <li>
          <span>{i18n.t(MEASUREMENT_LABEL_KEY[key])}</span>
          <b>{entry.measurements?.[key]} {MEASUREMENT_UNITS[key]}</b>
        </li>
      {/each}
    </ul>
  </section>
{/if}

{#if entry.tags?.length}
  <section>
    <h3>{i18n.t('prog.tags')}</h3>
    <p>{entry.tags.join(', ')}</p>
  </section>
{/if}

{#if entry.notes}
  <section>
    <h3>{i18n.t('prog.notes')}</h3>
    <p>{entry.notes}</p>
  </section>
{/if}

<button type="button" class="danger" onclick={remove}>{i18n.t('prog.delete')}</button>

<style>
  .title {
    margin: 0;
    font-family: var(--font-display);
    font-size: 28px;
    letter-spacing: -0.02em;
  }
  .acts {
    margin: 14px 0 0;
  }
  section {
    margin-top: 20px;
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
  .photos {
    display: grid;
    gap: 10px;
  }
  img {
    width: 100%;
    border-radius: 16px;
  }
  .flat {
    display: grid;
    place-items: center;
    min-height: 120px;
    border-radius: 16px;
    background: var(--bg);
    color: var(--muted);
    font-weight: 700;
  }
  .values {
    margin: 0;
    padding: 0;
    list-style: none;
    display: grid;
    gap: 6px;
  }
  .values li {
    display: flex;
    justify-content: space-between;
    padding: 8px 14px;
    border-radius: 12px;
    background: var(--bg);
  }
  .ghost,
  .danger {
    min-height: 44px;
    padding: 0 20px;
    border-radius: 99px;
    font: inherit;
    font-weight: 700;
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
  button:focus-visible {
    outline: 3px solid var(--accent);
    outline-offset: 2px;
  }
</style>

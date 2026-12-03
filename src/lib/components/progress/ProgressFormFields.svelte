<script lang="ts">
  import { i18n } from '#lib/i18n.svelte.ts'
  import { downscaleDataUrl } from '#lib/image.ts'
  import { MEASUREMENT_KEYS, MEASUREMENT_FIELD_KEY, MEASUREMENT_UNITS } from './measurements'
  import type { FieldErrors } from '#lib/components/kit/form-errors.ts'
  import type { Measurements } from '#lib/types.ts'

  const SUGGESTED = ['face', 'body', 'chest', 'hair', 'skin', 'energy', 'mood'] as const

  let {
    date = $bindable(),
    photos = $bindable(),
    measures = $bindable(),
    tags = $bindable(),
    notes = $bindable(),
    errors,
  }: {
    date: string
    photos: string[]
    measures: Record<keyof Measurements, string>
    tags: string[]
    notes: string
    errors: FieldErrors
  } = $props()

  let customTag = $state('')
  let suggested = $derived(SUGGESTED.map((key) => i18n.t(`progress.suggestedTags.${key}`)))
  let custom = $derived(tags.filter((t) => !suggested.includes(t)))

  const readFile = (file: File) =>
    new Promise<string>((resolve, reject) => {
      const reader = new FileReader()
      reader.onload = () => resolve(reader.result as string)
      reader.onerror = reject
      reader.readAsDataURL(file)
    })

  async function addPhotos(event: Event & { currentTarget: HTMLInputElement }) {
    // currentTarget is gone after the first await, so keep the input itself
    const input = event.currentTarget
    const files = Array.from(input.files ?? []).filter((f) => f.type.startsWith('image/'))
    const added: string[] = []
    // Photos are shrunk to 300 px wide at the moment they are added, never afterwards
    for (const file of files) added.push(await downscaleDataUrl(await readFile(file), 300))
    photos = [...photos, ...added]
    input.value = ''
  }

  const toggleTag = (tag: string) =>
    (tags = tags.includes(tag) ? tags.filter((t) => t !== tag) : [...tags, tag])

  function addCustom(event: KeyboardEvent) {
    if (event.key !== 'Enter') return
    event.preventDefault()
    const tag = customTag.trim().toLowerCase()
    if (tag && !tags.includes(tag)) tags = [...tags, tag]
    customTag = ''
  }
</script>

<div>
  <label for="pg-date">{i18n.t('prog.date')}</label>
  <input
    id="pg-date"
    name="date"
    type="date"
    bind:value={date}
    aria-invalid={Boolean(errors.date)}
    aria-describedby={errors.date ? 'err-date' : undefined}
  />
  {#if errors.date}<p class="error" id="err-date">{i18n.t(errors.date)}</p>{/if}
</div>

<div>
  <label for="pg-photos">{i18n.t('prog.addPhotos')}</label>
  <input id="pg-photos" type="file" accept="image/*" multiple onchange={addPhotos} />
  <p class="hint">{i18n.t('prog.photosLocal')}</p>
  {#if photos.length > 0}
    <ul class="thumbs">
      {#each photos as photo, i (i)}
        <li>
          <img src={photo} alt={i18n.tf('prog.photoAlt', { date })} />
          <button type="button" onclick={() => (photos = photos.filter((_, j) => j !== i))}>
            {i18n.t('prog.removePhoto')}
          </button>
        </li>
      {/each}
    </ul>
  {/if}
</div>

<div class="grid">
  {#each MEASUREMENT_KEYS as key, index (key)}
    <div>
      <label for={`pg-${key}`}
        >{i18n.t(MEASUREMENT_FIELD_KEY[key])} ({MEASUREMENT_UNITS[key]})</label
      >
      <input
        id={`pg-${key}`}
        name={index === 0 ? 'empty' : undefined}
        type="number"
        step="0.1"
        min="0"
        bind:value={measures[key]}
      />
    </div>
  {/each}
</div>
{#if errors.empty}<p class="error" role="alert">{i18n.t(errors.empty)}</p>{/if}

<div>
  <p class="label">{i18n.t('prog.tags')}</p>
  <div class="chips">
    {#each suggested as tag (tag)}
      <button type="button" aria-pressed={tags.includes(tag)} onclick={() => toggleTag(tag)}
        >{tag}</button
      >
    {/each}
    {#each custom as tag (tag)}
      <button type="button" aria-pressed={true} onclick={() => toggleTag(tag)}>{tag}</button>
    {/each}
  </div>
  <input
    aria-label={i18n.t('prog.customTag')}
    placeholder={i18n.t('prog.customTag')}
    bind:value={customTag}
    onkeydown={addCustom}
  />
</div>

<div>
  <label for="pg-notes">{i18n.t('prog.notes')}</label>
  <textarea id="pg-notes" bind:value={notes} placeholder={i18n.t('progress.new.notesPlaceholder')}
  ></textarea>
</div>

<style>
  .grid {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 12px;
  }
  .hint {
    margin: 6px 0 0;
    color: var(--muted);
    font-size: 14px;
  }
  .label {
    margin: 0 0 6px;
    font-weight: 700;
    font-size: 14.5px;
  }
  .thumbs {
    display: flex;
    flex-wrap: wrap;
    gap: 10px;
    margin: 10px 0 0;
    padding: 0;
    list-style: none;
  }
  .thumbs li {
    display: grid;
    gap: 4px;
    justify-items: start;
  }
  .thumbs img {
    width: 96px;
    border-radius: 12px;
  }
  .thumbs button {
    padding: 0;
    border: 0;
    background: none;
    color: var(--muted);
    font: inherit;
    font-size: 13.5px;
    text-decoration: underline;
    cursor: pointer;
  }
  .chips {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    margin-bottom: 8px;
  }
  .chips button {
    padding: 6px 13px;
    border: 1.5px solid var(--line);
    border-radius: 99px;
    background: none;
    color: var(--muted);
    font: inherit;
    font-weight: 700;
    font-size: 14px;
    cursor: pointer;
  }
  .chips button[aria-pressed='true'] {
    border-color: var(--ink);
    background: var(--ink);
    color: var(--bg);
  }
  button:focus-visible {
    outline: 3px solid var(--accent);
    outline-offset: 2px;
  }
</style>

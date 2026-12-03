<script lang="ts">
  import { format } from 'date-fns'
  import { i18n, getDateLocale } from '#lib/i18n.svelte.ts'
  import { prefs } from '#lib/preferences.svelte.ts'
  import { comparePair, measurementDeltas, type Period } from '#lib/pages/progress.ts'
  import { MEASUREMENT_LABEL_KEY, MEASUREMENT_UNITS } from './measurements'
  import FilterChips from '#lib/components/kit/FilterChips.svelte'
  import type { Measurements, PhysicalProgress } from '#lib/types.ts'

  let { entries, now }: { entries: PhysicalProgress[]; now: Date } = $props()

  let period = $state<Period>('3m')
  let position = $state(50)
  // Follows the stored preference until the person flips the box themselves
  let hidden = $state(false)
  let touched = false
  $effect(() => {
    if (!touched) hidden = prefs.value.hidePhotosOnOpen
  })

  let pair = $derived(comparePair(entries, period, now))
  let deltas = $derived(measurementDeltas(pair.before?.measurements, pair.after?.measurements))
  let deltaKeys = $derived(Object.keys(deltas) as (keyof Measurements)[])
  const photoOf = (e?: PhysicalProgress) => e?.photos?.[0]
  const day = (e?: PhysicalProgress) =>
    e ? format(new Date(e.date), 'd MMM yyyy', { locale: getDateLocale(i18n.locale) }) : ''
  const signed = (n: number) => (n > 0 ? `+${n}` : String(n))
</script>

<div class="head">
  <FilterChips
    options={[
      { value: '3m', label: i18n.t('prog.p3m') },
      { value: '1y', label: i18n.t('prog.p1y') },
      { value: 'all', label: i18n.t('prog.pAll') },
    ]}
    value={period}
    onchange={(v) => (period = v as Period)}
  />
  <label class="hide">
    <input
      type="checkbox"
      checked={hidden}
      onchange={(e) => {
        touched = true
        hidden = e.currentTarget.checked
      }}
    />
    {i18n.t('prog.hidePhotos')}
  </label>
</div>

{#if !pair.before || !pair.after}
  <p class="sub">{i18n.t('prog.needTwo')}</p>
{:else}
  <div class="stage" style:--cut={`${position}%`}>
    <div class="layer after">
      {#if photoOf(pair.after) && !hidden}
        <img src={photoOf(pair.after)} alt={i18n.tf('prog.photoAlt', { date: day(pair.after) })} />
      {:else}
        <p class="flat">
          {hidden && photoOf(pair.after) ? i18n.t('prog.hidden') : i18n.t('prog.noPhoto')}
        </p>
      {/if}
    </div>
    <div class="layer before">
      {#if photoOf(pair.before) && !hidden}
        <img
          src={photoOf(pair.before)}
          alt={i18n.tf('prog.photoAlt', { date: day(pair.before) })}
        />
      {:else}
        <p class="flat">
          {hidden && photoOf(pair.before) ? i18n.t('prog.hidden') : i18n.t('prog.noPhoto')}
        </p>
      {/if}
    </div>
    <span class="tag left">{i18n.t('prog.before')}, {day(pair.before)}</span>
    <span class="tag right">{i18n.t('prog.after')}, {day(pair.after)}</span>
    <span class="handle" aria-hidden="true"></span>
    <input
      type="range"
      min="0"
      max="100"
      step="1"
      aria-label={i18n.t('prog.slider')}
      bind:value={position}
    />
  </div>

  {#if !photoOf(pair.before) && !photoOf(pair.after)}
    <a class="add" href="/progress/new">{i18n.t('prog.addPhoto')}</a>
  {/if}

  <h3>{i18n.t('prog.deltasTitle')}</h3>
  {#if deltaKeys.length === 0}
    <p class="sub">{i18n.t('prog.noDeltas')}</p>
  {:else}
    <ul class="deltas">
      {#each deltaKeys as key (key)}
        <li>
          <span>{i18n.t(MEASUREMENT_LABEL_KEY[key])}</span>
          <b>{signed(deltas[key]!)} {MEASUREMENT_UNITS[key]}</b>
        </li>
      {/each}
    </ul>
  {/if}
{/if}
<p class="sub">{i18n.t('prog.photosLocal')}</p>

<style>
  .head {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    margin-bottom: 14px;
  }
  .hide {
    display: flex;
    align-items: center;
    gap: 8px;
    font-weight: 700;
    font-size: 14.5px;
  }
  .hide input {
    width: 20px;
    height: 20px;
    accent-color: var(--accent);
  }
  .stage {
    position: relative;
    aspect-ratio: 4 / 3;
    max-height: 420px;
    border-radius: 20px;
    overflow: hidden;
    background: var(--bg);
  }
  .layer {
    position: absolute;
    inset: 0;
  }
  .layer.before {
    clip-path: inset(0 calc(100% - var(--cut)) 0 0);
  }
  img {
    width: 100%;
    height: 100%;
    object-fit: cover;
  }
  .flat {
    display: grid;
    place-items: center;
    height: 100%;
    margin: 0;
    background: repeating-linear-gradient(
      135deg,
      var(--bg),
      var(--bg) 14px,
      var(--tint-b) 14px,
      var(--tint-b) 28px
    );
    color: var(--muted);
    font-weight: 700;
    text-align: center;
    box-sizing: border-box;
    padding-inline: 12px;
  }
  /* Centre the text in the half that shows, not across the whole picture */
  .before .flat {
    padding-right: calc(100% - var(--cut) + 12px);
  }
  .after .flat {
    padding-left: calc(var(--cut) + 12px);
  }
  .tag {
    position: absolute;
    top: 10px;
    padding: 4px 12px;
    border-radius: 99px;
    background: var(--surface);
    color: var(--ink);
    font-size: 13px;
    font-weight: 700;
  }
  .tag.left {
    left: 10px;
  }
  .tag.right {
    right: 10px;
  }
  .handle {
    position: absolute;
    top: 0;
    bottom: 0;
    left: var(--cut);
    width: 4px;
    margin-left: -2px;
    background: var(--surface);
    box-shadow: 0 0 0 1px var(--line);
    pointer-events: none;
  }
  input[type='range'] {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    margin: 0;
    opacity: 0;
    cursor: ew-resize;
  }
  .stage:has(input:focus-visible) {
    outline: 3px solid var(--accent);
    outline-offset: 3px;
  }
  h3 {
    margin: 16px 0 6px;
    font-family: var(--font-body);
    font-size: 14.5px;
    color: var(--muted);
  }
  .sub {
    margin: 10px 0 0;
    color: var(--muted);
    font-size: 14.5px;
  }
  .deltas {
    margin: 0;
    padding: 0;
    list-style: none;
    display: grid;
    gap: 6px;
  }
  .deltas li {
    display: flex;
    justify-content: space-between;
    padding: 8px 14px;
    border-radius: 12px;
    background: var(--bg);
  }
  .add {
    display: inline-flex;
    align-items: center;
    min-height: 44px;
    margin-top: 12px;
    padding: 0 20px;
    border-radius: 99px;
    background: var(--accent);
    color: var(--accent-ink);
    font-weight: 700;
    text-decoration: none;
  }
  input:focus-visible,
  a:focus-visible {
    outline: 3px solid var(--accent);
    outline-offset: 3px;
  }
</style>

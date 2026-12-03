<script module lang="ts">
  import { BLOOD_MARKERS as _BLOOD_MARKERS } from '#lib/constants.ts'
  import type { BloodMarker as _BloodMarker } from '#lib/types.ts'

  const _MARKERS = Object.keys(_BLOOD_MARKERS) as _BloodMarker[]

  export const EMPTY_MARKER_VALUES: Record<_BloodMarker, string> = Object.fromEntries(
    _MARKERS.map((m) => [m, ''])
  ) as Record<_BloodMarker, string>

  export const DEFAULT_MARKER_UNITS: Record<_BloodMarker, string> = Object.fromEntries(
    _MARKERS.map((m) => [m, _BLOOD_MARKERS[m].unit])
  ) as Record<_BloodMarker, string>
</script>

<script lang="ts">
  import { i18n } from '#lib/i18n.svelte.ts'
  import { BLOOD_MARKERS, getMarkerUnitOptions, getReferenceRangeSource } from '#lib/constants.ts'
  import { liveReading, rangeFor } from '#lib/pages/bloodtests.ts'
  import RangeReading from '#lib/components/kit/RangeReading.svelte'
  import PractitionerInput from '#lib/components/practitioners/PractitionerInput.svelte'
  import type { FieldErrors } from '#lib/components/kit/form-errors.ts'
  import type { RangeContext } from '#lib/profile.ts'
  import type { BloodMarker } from '#lib/types.ts'

  const GROUPS: { key: string; markers: BloodMarker[] }[] = [
    {
      key: 'hormones',
      markers: [
        'estradiol',
        'testosterone',
        'lh',
        'fsh',
        'prolactin',
        'shbg',
        'dheas',
        'progesterone',
      ],
    },
    { key: 'blood', markers: ['hematocrit', 'hemoglobin'] },
    { key: 'organs', markers: ['alt', 'ast', 'creatinine', 'potassium'] },
  ]

  let {
    date = $bindable(),
    lab = $bindable(),
    practitionerId = $bindable(),
    notes = $bindable(),
    markerValues = $bindable(),
    markerUnits = $bindable(),
    photo = $bindable(),
    context,
    errors,
  }: {
    date: string
    lab: string
    practitionerId: number | undefined
    notes: string
    markerValues: Record<BloodMarker, string>
    markerUnits: Record<BloodMarker, string>
    photo: string | undefined
    context: RangeContext
    errors: FieldErrors
  } = $props()

  const firstMarker = GROUPS[0]!.markers[0]!

  function toBase64(file: File): Promise<string> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader()
      reader.onload = () => resolve(reader.result as string)
      reader.onerror = reject
      reader.readAsDataURL(file)
    })
  }

  async function pickPhoto(event: Event & { currentTarget: HTMLInputElement }) {
    const file = event.currentTarget.files?.[0]
    if (file?.type.startsWith('image/')) photo = await toBase64(file)
  }
</script>

<div class="pair">
  <div>
    <label for="bt-date">{i18n.t('bloods.date')}</label>
    <input
      id="bt-date"
      name="date"
      type="date"
      bind:value={date}
      aria-invalid={Boolean(errors.date)}
      aria-describedby={errors.date ? 'err-date' : undefined}
    />
    {#if errors.date}<p class="error" id="err-date">{i18n.t(errors.date)}</p>{/if}
  </div>
  <div>
    <label for="bt-lab">{i18n.t('bloods.labField')}</label>
    <PractitionerInput
      id="bt-lab"
      bind:value={lab}
      bind:practitionerId
      specialty="laboratoire"
      placeholder={i18n.t('bloodtests.new.labOptional')}
    />
  </div>
</div>

{#if errors.results}<p class="error" role="alert">{i18n.t(errors.results)}</p>{/if}

{#each GROUPS as group (group.key)}
  <fieldset>
    <legend>{i18n.t(`bloods.group.${group.key}`)}</legend>
    {#each group.markers as marker (marker)}
      {@const options = getMarkerUnitOptions(marker)}
      {@const reading = liveReading(marker, markerValues[marker], markerUnits[marker], context)}
      {@const range = rangeFor(marker, context)}
      {@const source = context ? getReferenceRangeSource(marker, context) : undefined}
      <div class="line">
        <label for={`bt-${marker}`}>
          {i18n.t(`bloodtests.markers.${marker}`)}
          {#if options.length === 1}<em>({BLOOD_MARKERS[marker].unit})</em>{/if}
        </label>
        <div class="value">
          <input
            id={`bt-${marker}`}
            name={marker === firstMarker ? 'results' : undefined}
            type="number"
            step="0.01"
            value={markerValues[marker]}
            oninput={(e) => (markerValues = { ...markerValues, [marker]: e.currentTarget.value })}
            placeholder="…"
          />
          {#if options.length > 1}
            <select
              aria-label={i18n.tf('bloods.unitFor', {
                marker: i18n.t(`bloodtests.markers.${marker}`),
              })}
              value={markerUnits[marker]}
              onchange={(e) => (markerUnits = { ...markerUnits, [marker]: e.currentTarget.value })}
            >
              {#each options as unit (unit)}<option value={unit}>{unit}</option>{/each}
            </select>
          {/if}
        </div>
        <p class="live" aria-live="polite">
          {#if reading}<RangeReading {reading} />{/if}
          {#if range && markerValues[marker] === ''}
            <small
              >{i18n.tf('bloods.target', {
                min: range.min,
                max: range.max,
                unit: range.unit,
              })}</small
            >
          {/if}
          {#if source}<small>{i18n.tf('bloods.sourceCited', { source })}</small>{/if}
        </p>
      </div>
    {/each}
  </fieldset>
{/each}

<div>
  <label for="bt-photo">{i18n.t('bloods.attach')}</label>
  <input id="bt-photo" type="file" accept="image/*" onchange={pickPhoto} />
  {#if photo}
    <img src={photo} alt={i18n.t('bloods.photoAlt')} />
    <button type="button" class="ghost" onclick={() => (photo = undefined)}>
      {i18n.t('bloods.removePhoto')}
    </button>
  {/if}
</div>

<div>
  <label for="bt-notes">{i18n.t('bloods.notesField')}</label>
  <textarea id="bt-notes" bind:value={notes}></textarea>
</div>

<style>
  .pair {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 12px;
  }
  fieldset {
    display: grid;
    gap: 14px;
    margin: 0;
    padding: 0;
    border: 0;
  }
  legend {
    padding: 0;
    margin-bottom: 8px;
    font-family: var(--font-display);
    font-size: 18px;
    font-weight: 700;
  }
  .value {
    display: flex;
    gap: 8px;
  }
  .value input {
    flex: 1;
  }
  .value select {
    width: auto;
    margin-top: 6px;
  }
  .live {
    min-height: 0;
    margin: 4px 0 0;
    display: flex;
    flex-wrap: wrap;
    gap: 4px 12px;
    font-size: 14px;
  }
  small {
    color: var(--muted);
  }
  img {
    display: block;
    max-width: 100%;
    margin: 10px 0;
    border-radius: 14px;
  }
  .ghost {
    min-height: 40px;
    padding: 0 16px;
    border: 1.5px solid var(--line);
    border-radius: 99px;
    background: none;
    color: var(--ink);
    font: inherit;
    font-weight: 700;
    cursor: pointer;
  }
</style>

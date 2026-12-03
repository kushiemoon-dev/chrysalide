<script lang="ts">
  import { i18n } from '#lib/i18n.svelte.ts'
  import { APPOINTMENT_TYPES } from '#lib/constants.ts'
  import Switch from '#lib/components/kit/Switch.svelte'
  import type { FieldErrors } from '#lib/components/kit/form-errors.ts'
  import type { AppointmentType } from '#lib/types.ts'

  const TYPES = Object.keys(APPOINTMENT_TYPES) as AppointmentType[]

  let {
    name = $bindable(),
    specialty = $bindable(),
    location = $bindable(),
    phone = $bindable(),
    email = $bindable(),
    website = $bindable(),
    notes = $bindable(),
    isTransFriendly = $bindable(),
    errors,
  }: {
    name: string
    specialty: AppointmentType
    location: string
    phone: string
    email: string
    website: string
    notes: string
    isTransFriendly: boolean
    errors: FieldErrors
  } = $props()
</script>

<div>
  <label for="pr-name">{i18n.t('practitioners.new.fullName')}</label>
  <input
    id="pr-name"
    name="name"
    bind:value={name}
    placeholder={i18n.t('practitioners.new.namePlaceholder')}
    aria-invalid={Boolean(errors.name)}
    aria-describedby={errors.name ? 'err-name' : undefined}
  />
  {#if errors.name}<p class="error" id="err-name">{i18n.t(errors.name)}</p>{/if}
</div>

<div>
  <label for="pr-specialty">{i18n.t('practitioners.new.specialty')}</label>
  <select id="pr-specialty" bind:value={specialty}>
    {#each TYPES as t (t)}
      <option value={t}>{i18n.t(`appointments.types.${t}`)}</option>
    {/each}
  </select>
</div>

<div>
  <label for="pr-location">{i18n.t('practitioners.new.address')}</label>
  <input
    id="pr-location"
    bind:value={location}
    placeholder={i18n.t('practitioners.new.addressPlaceholder')}
  />
</div>

<div>
  <label for="pr-phone">{i18n.t('practitioners.new.phone')}</label>
  <input
    id="pr-phone"
    type="tel"
    bind:value={phone}
    placeholder={i18n.t('practitioners.new.phonePlaceholder')}
  />
</div>

<div>
  <label for="pr-email">{i18n.t('practitioners.new.email')}</label>
  <input
    id="pr-email"
    type="email"
    bind:value={email}
    placeholder={i18n.t('practitioners.new.emailPlaceholder')}
  />
</div>

<div>
  <label for="pr-website">{i18n.t('practitioners.new.website')}</label>
  <input
    id="pr-website"
    bind:value={website}
    placeholder={i18n.t('practitioners.new.websitePlaceholder')}
  />
</div>

<div>
  <label for="pr-notes">{i18n.t('team.notesTitle')}</label>
  <textarea id="pr-notes" bind:value={notes}></textarea>
</div>

<Switch
  checked={isTransFriendly}
  label={i18n.t('team.friendly')}
  onchange={(value) => (isTransFriendly = value)}
/>

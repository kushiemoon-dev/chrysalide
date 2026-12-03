<script lang="ts">
  import { i18n } from '#lib/i18n.svelte.ts'
  import { addPractitioner, updatePractitioner } from '#lib/db.ts'
  import { focusFirstError, type FieldErrors } from '#lib/components/kit/form-errors.ts'
  import { showToast } from '#lib/components/kit/toast.svelte.ts'
  import FormPanel from '#lib/components/kit/FormPanel.svelte'
  import PractitionerFormFields from './PractitionerFormFields.svelte'
  import type { AppointmentType, Practitioner } from '#lib/types.ts'

  let {
    practitioner,
    onclose,
    onsaved,
  }: {
    practitioner?: Practitioner
    onclose: () => void
    onsaved: (id: number) => void
  } = $props()

  let name = $state('')
  let specialty = $state<AppointmentType>('general')
  let location = $state('')
  let phone = $state('')
  let email = $state('')
  let website = $state('')
  let notes = $state('')
  let isTransFriendly = $state(false)

  $effect(() => {
    name = practitioner?.name ?? ''
    specialty = practitioner?.specialty ?? 'general'
    location = practitioner?.location ?? ''
    phone = practitioner?.phone ?? ''
    email = practitioner?.email ?? ''
    website = practitioner?.website ?? ''
    notes = practitioner?.notes ?? ''
    isTransFriendly = practitioner?.isTransFriendly ?? false
  })
  let errors = $state<FieldErrors>({})
  let marker = $state<HTMLElement>()

  async function save() {
    errors = name.trim() ? {} : { name: 'team.errors.name' }
    if (Object.keys(errors).length > 0) {
      const form = marker?.closest('form')
      if (form) focusFirstError(form, errors)
      return
    }
    const fields = {
      name: name.trim(),
      specialty,
      location: location.trim() || undefined,
      phone: phone.trim() || undefined,
      email: email.trim() || undefined,
      website: website.trim() || undefined,
      notes: notes.trim() || undefined,
      isTransFriendly,
    }
    let id: number
    if (practitioner?.id !== undefined) {
      await updatePractitioner(practitioner.id, fields)
      id = practitioner.id
    } else {
      id = (await addPractitioner(fields)) as number
    }
    showToast(i18n.t('team.saved'))
    onsaved(id)
  }
</script>

<FormPanel
  open={true}
  title={i18n.t(practitioner ? 'team.panelEdit' : 'team.panelNew')}
  {onclose}
  onsubmit={save}
>
  <span bind:this={marker} hidden></span>
  <PractitionerFormFields
    bind:name
    bind:specialty
    bind:location
    bind:phone
    bind:email
    bind:website
    bind:notes
    bind:isTransFriendly
    {errors}
  />
</FormPanel>

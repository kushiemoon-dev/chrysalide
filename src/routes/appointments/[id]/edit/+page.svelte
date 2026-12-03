<script lang="ts">
  import { page } from '$app/state'
  import AppointmentsView from '#lib/components/appointments/AppointmentsView.svelte'

  let selectedId = $derived(Number(page.params.id) || undefined)
</script>

<AppointmentsView {selectedId} panel="edit" />

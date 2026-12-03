<script lang="ts">
  import { page } from '$app/state'
  import MedicationsView from '#lib/components/medications/MedicationsView.svelte'

  let selectedId = $derived(Number(page.params.id) || undefined)
</script>

<MedicationsView {selectedId} panel="edit" />

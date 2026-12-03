<script lang="ts">
  import { page } from '$app/state'
  import PractitionersView from '#lib/components/practitioners/PractitionersView.svelte'

  let selectedId = $derived(Number(page.params.id) || undefined)
</script>

<PractitionersView {selectedId} panel="edit" />

<script lang="ts">
  import { page } from '$app/state'
  import ObjectivesView from '#lib/components/objectives/ObjectivesView.svelte'

  let selectedId = $derived(Number(page.params.id) || undefined)
</script>

<ObjectivesView {selectedId} panel="edit" />

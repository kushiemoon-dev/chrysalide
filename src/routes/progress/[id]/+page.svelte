<script lang="ts">
  import { page } from '$app/state'
  import ProgressView from '#lib/components/progress/ProgressView.svelte'

  let selectedId = $derived(Number(page.params.id) || undefined)
</script>

<ProgressView {selectedId} />

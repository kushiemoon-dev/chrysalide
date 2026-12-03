<script lang="ts">
  import { page } from '$app/state'
  import JournalView from '#lib/components/journal/JournalView.svelte'

  let selectedId = $derived(Number(page.params.id) || undefined)
</script>

<JournalView {selectedId} />

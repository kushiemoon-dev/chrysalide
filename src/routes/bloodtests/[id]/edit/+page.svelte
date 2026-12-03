<script lang="ts">
  import { page } from '$app/state'
  import BloodTestsView from '#lib/components/bloodtests/BloodTestsView.svelte'

  let selectedId = $derived(Number(page.params.id) || undefined)
</script>

<BloodTestsView {selectedId} panel="edit" />

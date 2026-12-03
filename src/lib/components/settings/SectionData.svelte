<script lang="ts">
  import { i18n } from '#lib/i18n.svelte.ts'
  import { importAllData } from '#lib/db.ts'
  import { downloadBackup } from '#lib/backup.ts'
  import { dataInventory } from '#lib/pages/settings.ts'
  import Switch from '#lib/components/kit/Switch.svelte'
  import { showToast } from '#lib/components/kit/toast.svelte.ts'
  import QRExportDialog from './QRExportDialog.svelte'
  import QRImportDialog from './QRImportDialog.svelte'

  let inventory = $state<Record<string, number>>({})
  let includePhotos = $state(true)
  let busy = $state(false)
  let importError = $state(false)
  let fileInput = $state<HTMLInputElement>()
  let showQRExport = $state(false)
  let showQRImport = $state(false)

  $effect(() => {
    void dataInventory().then((counts) => (inventory = counts))
  })

  async function exportFile() {
    busy = true
    try {
      await downloadBackup(includePhotos)
      showToast(i18n.t('sett.data.exported'))
    } finally {
      busy = false
    }
  }

  async function importFile(event: Event & { currentTarget: HTMLInputElement }) {
    const file = event.currentTarget.files?.[0]
    if (!file) return
    importError = false
    busy = true
    try {
      await importAllData(JSON.parse(await file.text()))
      window.location.reload()
    } catch {
      importError = true
    } finally {
      busy = false
    }
  }
</script>

<h3>{i18n.t('sett.data.inventory')}</h3>
<ul class="inventory">
  {#each Object.entries(inventory) as [table, count] (table)}
    <li><span>{i18n.t(`sett.data.inventoryLabels.${table}`)}</span><b>{count}</b></li>
  {/each}
</ul>

<Switch
  checked={includePhotos}
  label={i18n.t('sett.data.includePhotos')}
  onchange={(value) => (includePhotos = value)}
/>

<div class="acts">
  <button type="button" class="primary" disabled={busy} onclick={exportFile}
    >{i18n.t('sett.data.export')}</button
  >
  <button type="button" class="ghost" onclick={() => (showQRExport = true)}
    >{i18n.t('sett.data.qr')}</button
  >
  <button type="button" class="ghost" onclick={() => fileInput?.click()}
    >{i18n.t('sett.data.import')}</button
  >
  <button type="button" class="ghost" onclick={() => (showQRImport = true)}>
    {i18n.t('settings.qrSync.title')}
  </button>
</div>
{#if importError}<p class="error" role="alert">{i18n.t('settings.importError')}</p>{/if}
<input
  bind:this={fileInput}
  type="file"
  accept="application/json,.json"
  hidden
  onchange={importFile}
/>

<QRExportDialog bind:open={showQRExport} />
<QRImportDialog
  bind:open={showQRImport}
  oncomplete={() => {
    showQRImport = false
    window.location.reload()
  }}
/>

<style>
  h3 {
    margin: 0 0 8px;
    font-family: var(--font-body);
    font-size: 14.5px;
    color: var(--muted);
  }
  .inventory {
    margin: 0 0 16px;
    padding: 0;
    list-style: none;
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 6px;
  }
  .inventory li {
    display: flex;
    justify-content: space-between;
    padding: 8px 14px;
    border-radius: 12px;
    background: var(--bg);
  }
  .acts {
    display: flex;
    flex-wrap: wrap;
    gap: 10px;
    margin-top: 14px;
  }
  .primary,
  .ghost {
    min-height: 44px;
    padding: 0 20px;
    border-radius: 99px;
    font: inherit;
    font-weight: 700;
    cursor: pointer;
  }
  .primary {
    border: 0;
    background: var(--accent);
    color: var(--accent-ink);
  }
  .ghost {
    border: 1.5px solid var(--line);
    background: none;
    color: var(--ink);
  }
  .error {
    color: var(--alert);
    font-weight: 700;
  }
  button:focus-visible {
    outline: 3px solid var(--accent);
    outline-offset: 2px;
  }
</style>

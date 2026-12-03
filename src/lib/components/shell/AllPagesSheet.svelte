<script lang="ts">
  import { page } from '$app/state'
  import { i18n } from '#lib/i18n.svelte.ts'
  import { prefs } from '#lib/preferences.svelte.ts'
  import { PHONE_TABS, SETTINGS_ITEM, isActive, visibleGroups } from '#lib/nav.ts'

  let dialog = $state<HTMLDialogElement>()

  // The three tabs of the bottom bar are not repeated here
  let groups = $derived(
    visibleGroups(prefs.value.hiddenPages)
      .map((group) => ({
        ...group,
        items: group.items.filter((item) => !PHONE_TABS.some((tab) => tab.key === item.key)),
      }))
      .filter((group) => group.items.length > 0)
  )
  let pathname = $derived(page.url.pathname)

  export function open() {
    dialog?.showModal()
  }

  function close() {
    dialog?.close()
  }

  function onBackdrop(event: MouseEvent) {
    if (event.target === dialog) close()
  }
</script>

<dialog
  bind:this={dialog}
  data-testid="all-pages"
  aria-label={i18n.t('nav.all')}
  onclick={onBackdrop}
>
  <nav aria-label={i18n.t('nav.all')}>
    {#each groups as group (group.titleKey ?? 'top')}
      {#if group.titleKey}<p class="grp">{i18n.t(group.titleKey)}</p>{/if}
      {#each group.items as item (item.key)}
        <a
          href={item.href}
          aria-current={isActive(item.href, pathname) ? 'page' : undefined}
          onclick={close}>{i18n.t(item.labelKey)}</a
        >
      {/each}
    {/each}
    <a
      class="settings"
      href={SETTINGS_ITEM.href}
      aria-current={isActive(SETTINGS_ITEM.href, pathname) ? 'page' : undefined}
      onclick={close}>{i18n.t(SETTINGS_ITEM.labelKey)}</a
    >
  </nav>
</dialog>

<style>
  dialog {
    width: 100%;
    max-width: 100%;
    margin: auto 0 0;
    padding: 18px 18px 28px;
    border: 0;
    border-radius: 28px 28px 0 0;
    background: var(--surface);
    color: var(--ink);
  }
  dialog::backdrop {
    background: rgb(15 22 32 / 45%);
  }
  dialog[open] {
    animation: sheet-up 0.3s var(--ease);
  }
  @keyframes sheet-up {
    from {
      transform: translateY(60px);
      opacity: 0;
    }
  }
  .grp {
    margin: 0;
    padding: 12px 12px 3px;
    font-weight: 700;
    font-size: 12.5px;
    color: var(--muted);
  }
  a {
    display: block;
    padding: 11px 12px;
    border-radius: 12px;
    font-weight: 700;
    font-size: 16px;
    color: var(--ink);
    text-decoration: none;
  }
  a[aria-current='page'] {
    background: var(--bg);
  }
  .settings {
    margin-top: 10px;
  }
  a:focus-visible {
    outline: 3px solid var(--accent);
    outline-offset: 2px;
  }
</style>

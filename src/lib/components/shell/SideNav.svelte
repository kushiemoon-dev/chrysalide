<script lang="ts">
  import { page } from '$app/state'
  import { i18n } from '#lib/i18n.svelte.ts'
  import { prefs } from '#lib/preferences.svelte.ts'
  import { SETTINGS_ITEM, isActive, visibleGroups } from '#lib/nav.ts'
  import ThemeSwitch from '#lib/components/ui/ThemeSwitch.svelte'
  import FlagMark from './FlagMark.svelte'

  let groups = $derived(visibleGroups(prefs.value.hiddenPages))
  let pathname = $derived(page.url.pathname)
</script>

<aside class="side" data-testid="side-nav">
  <a class="logo" href="/"><FlagMark />Chrysalide</a>
  <nav aria-label={i18n.t('nav.label')}>
    {#each groups as group (group.titleKey ?? 'top')}
      {#if group.titleKey}<p class="grp">{i18n.t(group.titleKey)}</p>{/if}
      {#each group.items as item (item.key)}
        <a
          class="nv"
          href={item.href}
          aria-current={isActive(item.href, pathname) ? 'page' : undefined}
        >
          {i18n.t(item.labelKey)}
        </a>
      {/each}
    {/each}
    <a
      class="nv settings"
      href={SETTINGS_ITEM.href}
      aria-current={isActive(SETTINGS_ITEM.href, pathname) ? 'page' : undefined}
    >
      {i18n.t(SETTINGS_ITEM.labelKey)}
    </a>
  </nav>
  <div class="foot"><ThemeSwitch /></div>
</aside>

<style>
  .side {
    position: sticky;
    top: 0;
    height: 100vh;
    padding: 24px 0;
    display: flex;
    flex-direction: column;
    overflow: auto;
  }
  .logo {
    display: flex;
    align-items: center;
    gap: 9px;
    margin: 0 0 16px 12px;
    font-family: var(--font-display);
    font-weight: 800;
    font-size: 20px;
    letter-spacing: -0.02em;
    color: var(--ink);
    text-decoration: none;
  }
  .grp {
    margin: 0;
    padding: 14px 12px 3px;
    font-weight: 700;
    font-size: 12.5px;
    color: var(--muted);
  }
  .nv {
    display: block;
    padding: 9px 12px;
    border-radius: 12px;
    font-weight: 700;
    font-size: 16px;
    color: var(--muted);
    text-decoration: none;
  }
  .nv:hover {
    color: var(--ink);
  }
  .nv[aria-current='page'] {
    background: var(--surface);
    color: var(--ink);
  }
  .nv.settings {
    margin-top: 14px;
  }
  .foot {
    margin: auto 0 0 12px;
    align-self: flex-start;
  }
  @media (max-width: 860px) {
    .side {
      display: none;
    }
  }
  a:focus-visible {
    outline: 3px solid var(--accent);
    outline-offset: 2px;
  }
</style>

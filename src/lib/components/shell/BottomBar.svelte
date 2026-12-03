<script lang="ts">
  import { page } from '$app/state'
  import { i18n } from '#lib/i18n.svelte.ts'
  import { PHONE_TABS, isActive } from '#lib/nav.ts'
  import AllPagesSheet from './AllPagesSheet.svelte'

  let sheet = $state<AllPagesSheet>()
  let pathname = $derived(page.url.pathname)
</script>

<nav class="bar" data-testid="bottom-bar" aria-label={i18n.t('nav.label')}>
  {#each PHONE_TABS as tab (tab.key)}
    <a href={tab.href} aria-current={isActive(tab.href, pathname) ? 'page' : undefined}
      >{i18n.t(tab.labelKey)}</a
    >
  {/each}
  <button type="button" aria-haspopup="dialog" onclick={() => sheet?.open()}
    >{i18n.t('nav.all')}</button
  >
</nav>
<AllPagesSheet bind:this={sheet} />

<style>
  .bar {
    position: fixed;
    inset: auto 0 0 0;
    z-index: 5;
    display: flex;
    padding: 10px 6px 18px;
    background: var(--surface);
    border-top: 1.5px solid var(--line);
  }
  @media (min-width: 861px) {
    .bar {
      display: none;
    }
  }
  a,
  button {
    flex: 1;
    padding: 8px 2px;
    border: 0;
    border-radius: 99px;
    background: none;
    font: inherit;
    font-weight: 700;
    font-size: 13px;
    text-align: center;
    color: var(--muted);
    text-decoration: none;
    cursor: pointer;
  }
  a[aria-current='page'] {
    background: var(--bg);
    color: var(--ink);
  }
  a:focus-visible,
  button:focus-visible {
    outline: 3px solid var(--accent);
    outline-offset: 2px;
  }
</style>

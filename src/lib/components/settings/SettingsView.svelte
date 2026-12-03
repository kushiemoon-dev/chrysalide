<script lang="ts">
  import { page } from '$app/state'
  import { i18n } from '#lib/i18n.svelte.ts'
  import { prefs } from '#lib/preferences.svelte.ts'
  import { downloadBackup } from '#lib/backup.ts'
  import { backupBanner } from '#lib/pages/settings.ts'
  import PageHeader from '#lib/components/kit/PageHeader.svelte'
  import ListDetail from '#lib/components/kit/ListDetail.svelte'
  import { showToast } from '#lib/components/kit/toast.svelte.ts'
  import SectionYou from './SectionYou.svelte'
  import SectionAppearance from './SectionAppearance.svelte'
  import SectionReminders from './SectionReminders.svelte'
  import SectionVisible from './SectionVisible.svelte'
  import SectionData from './SectionData.svelte'
  import SectionDanger from './SectionDanger.svelte'

  const SECTIONS = ['you', 'appearance', 'reminders', 'visible', 'data', 'danger', 'about'] as const
  type Section = (typeof SECTIONS)[number]

  const now = new Date()
  let section = $derived.by<Section | null>(() => {
    const s = page.url.searchParams.get('section')
    return SECTIONS.includes(s as Section) ? (s as Section) : null
  })
  let banner = $derived(backupBanner(prefs.value.lastBackupAt, now))

  async function backup() {
    await downloadBackup(true)
    showToast(i18n.t('sett.data.exported'))
  }
</script>

<PageHeader title={i18n.t('sett.title')} />

<div class="stack">
  <section class="banner {banner.tone}" aria-label={i18n.t('sett.nav.data')}>
    <p>
      {banner.days === null
        ? i18n.t('sett.banner.never')
        : banner.days === 0
          ? i18n.t('sett.banner.today')
          : i18n.tf('sett.banner.days', { days: banner.days })}
    </p>
    <button type="button" onclick={backup}>{i18n.t('sett.banner.action')}</button>
  </section>

  <ListDetail hasSelection={section !== null} backHref="/settings">
    {#snippet list()}
      <ul class="nav" aria-label={i18n.t('sett.sections')}>
        {#each SECTIONS as s (s)}
          <li>
            <a
              href={`/settings?section=${s}`}
              aria-current={s === section}
              class:danger={s === 'danger'}
            >
              {i18n.t(`sett.nav.${s}`)}
            </a>
          </li>
        {/each}
      </ul>
    {/snippet}
    {#snippet detail()}
      {#if section}
        <h2 class="title">{i18n.t(`sett.nav.${section}`)}</h2>
        {#key section}
          {#if section === 'you'}
            <SectionYou />
          {:else if section === 'appearance'}
            <SectionAppearance />
          {:else if section === 'reminders'}
            <SectionReminders />
          {:else if section === 'visible'}
            <SectionVisible />
          {:else if section === 'data'}
            <SectionData />
          {:else if section === 'danger'}
            <SectionDanger />
          {:else}
            <p><b>{i18n.t('sett.about.version')}</b> 2.0.0</p>
            <p>{i18n.t('sett.about.text')}</p>
          {/if}
        {/key}
      {:else}
        <p class="hint">{i18n.t('sett.sections')}</p>
      {/if}
    {/snippet}
  </ListDetail>
</div>

<style>
  .stack {
    display: grid;
    gap: 16px;
    max-width: 1260px;
  }
  .banner {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    padding: 16px 20px;
    border-radius: var(--radius-block);
    color: var(--ink);
  }
  .banner.b {
    background: var(--tint-b);
  }
  .banner.p {
    background: var(--tint-p);
  }
  .banner p {
    margin: 0;
    font-weight: 700;
  }
  .banner button {
    min-height: 44px;
    padding: 0 20px;
    border: 0;
    border-radius: 99px;
    background: var(--ink);
    color: var(--bg);
    font: inherit;
    font-weight: 700;
    cursor: pointer;
  }
  .nav {
    margin: 0;
    padding: 0;
    list-style: none;
    display: grid;
    gap: 2px;
  }
  .nav a {
    display: block;
    padding: 14px;
    border-radius: 16px;
    color: var(--ink);
    font-family: var(--font-display);
    font-size: 17px;
    font-weight: 700;
    text-decoration: none;
  }
  .nav a:hover {
    background: var(--bg);
  }
  .nav a[aria-current='true'] {
    background: var(--tint-b);
  }
  .nav a.danger {
    color: var(--alert);
  }
  .title {
    margin: 0 0 16px;
    font-family: var(--font-display);
    font-size: 28px;
    letter-spacing: -0.02em;
  }
  .hint {
    color: var(--muted);
  }
  a:focus-visible,
  button:focus-visible {
    outline: 3px solid var(--accent);
    outline-offset: 3px;
  }
</style>

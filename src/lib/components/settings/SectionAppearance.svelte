<script lang="ts">
  import { i18n, locales, type Locale } from '#lib/i18n.svelte.ts'
  import { theme } from '#lib/theme.svelte.ts'
  import { prefs } from '#lib/preferences.svelte.ts'
  import Switch from '#lib/components/kit/Switch.svelte'

  const MODES = ['light', 'dark', 'system'] as const
  const LANGUAGES: Record<Locale, string> = { fr: 'Français', en: 'English', de: 'Deutsch' }
</script>

<h3>{i18n.t('sett.appearance.theme')}</h3>
<div class="modes" role="group" aria-label={i18n.t('sett.appearance.theme')}>
  {#each MODES as mode (mode)}
    <button
      type="button"
      aria-pressed={theme.config.mode === mode}
      onclick={() => theme.setMode(mode)}
    >
      {i18n.t(`theme.modes.${mode}.label`)}
    </button>
  {/each}
</div>

<Switch
  checked={theme.config.reducedMotion}
  label={i18n.t('theme.reducedMotion')}
  description={i18n.t('theme.reducedMotionDescription')}
  onchange={(value) => theme.setReducedMotion(value)}
/>

<h3>{i18n.t('sett.appearance.language')}</h3>
<select
  aria-label={i18n.t('sett.appearance.language')}
  value={i18n.locale}
  onchange={(e) => i18n.setLocale(e.currentTarget.value as Locale)}
>
  {#each locales as locale (locale)}
    <option value={locale}>{LANGUAGES[locale]}</option>
  {/each}
</select>

<Switch
  checked={prefs.value.hidePhotosOnOpen}
  label={i18n.t('sett.appearance.hidePhotos')}
  description={i18n.t('sett.appearance.hidePhotosDesc')}
  onchange={(value) => prefs.set('hidePhotosOnOpen', value)}
/>

<style>
  h3 {
    margin: 18px 0 8px;
    font-family: var(--font-body);
    font-size: 14.5px;
    color: var(--muted);
  }
  h3:first-child {
    margin-top: 0;
  }
  .modes {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    margin-bottom: 14px;
  }
  .modes button {
    min-height: 44px;
    padding: 0 18px;
    border: 1.5px solid var(--line);
    border-radius: 99px;
    background: none;
    color: var(--ink);
    font: inherit;
    font-weight: 700;
    cursor: pointer;
  }
  .modes button[aria-pressed='true'] {
    border-color: var(--ink);
    background: var(--ink);
    color: var(--bg);
  }
  select {
    min-height: 44px;
    padding: 0 14px;
    margin-bottom: 14px;
    border: 1.5px solid var(--line);
    border-radius: var(--radius-field);
    background: var(--bg);
    color: var(--ink);
    font: inherit;
  }
  button:focus-visible,
  select:focus-visible {
    outline: 3px solid var(--accent);
    outline-offset: 2px;
  }
</style>

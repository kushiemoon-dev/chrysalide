<script lang="ts">
  import { i18n } from '#lib/i18n.svelte.ts'
  import { prefs } from '#lib/preferences.svelte.ts'
  import { getModulePreferences, setModulePreferences } from '#lib/notifications.ts'
  import Switch from '#lib/components/kit/Switch.svelte'

  let costs = $derived(getModulePreferences().costTrackingEnabled)
  let progressShown = $derived(!prefs.value.hiddenPages.includes('progress'))

  function setProgress(shown: boolean) {
    const others = prefs.value.hiddenPages.filter((page) => page !== 'progress')
    return prefs.set('hiddenPages', shown ? others : [...others, 'progress'])
  }

  function setCosts(value: boolean) {
    costs = value
    setModulePreferences({ costTrackingEnabled: value })
    window.dispatchEvent(new Event('modulePrefsChanged'))
  }
</script>

<Switch
  checked={progressShown}
  label={i18n.t('sett.visible.progress')}
  description={i18n.t('sett.visible.progressDesc')}
  onchange={setProgress}
/>
<Switch
  checked={costs}
  label={i18n.t('sett.visible.costs')}
  description={i18n.t('sett.visible.costsDesc')}
  onchange={setCosts}
/>

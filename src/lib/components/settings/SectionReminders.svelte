<script lang="ts">
  import { i18n } from '#lib/i18n.svelte.ts'
  import { prefs } from '#lib/preferences.svelte.ts'
  import { getUpcomingAppointments } from '#lib/db.ts'
  import {
    isNotificationSupported,
    getNotificationPermission,
    requestNotificationPermission,
    getNotificationPreferences,
    setNotificationPreferences,
    isAutoValidationEnabled,
    type NotificationPermission,
  } from '#lib/notifications.ts'
  import { startReminderService, stopReminderService } from '#lib/notification-scheduler.ts'
  import Switch from '#lib/components/kit/Switch.svelte'

  let permission = $state<NotificationPermission>('default')
  let enabled = $state(false)
  let autoValidation = $state(false)
  let upcoming = $state(0)

  $effect(() => {
    if (isNotificationSupported()) {
      permission = getNotificationPermission()
      enabled = getNotificationPreferences().notificationsEnabled
    }
    autoValidation = isAutoValidationEnabled()
    void getUpcomingAppointments().then((list) => (upcoming = list.length))
  })

  async function enable() {
    permission = await requestNotificationPermission()
    if (permission === 'granted') {
      enabled = true
      setNotificationPreferences({ notificationsEnabled: true })
      startReminderService()
    }
  }

  function disable() {
    enabled = false
    setNotificationPreferences({ notificationsEnabled: false })
    stopReminderService()
  }

  function setAutoValidation(value: boolean) {
    autoValidation = value
    localStorage.setItem('medication-auto-validation', String(value))
    if (value) localStorage.setItem('chrysalide_auto_validation_since', new Date().toISOString())
  }
</script>

<div class="state">
  {#if !isNotificationSupported()}
    <p>{i18n.t('settings.notifications.notSupported')}</p>
  {:else if permission === 'denied'}
    <p><b>{i18n.t('settings.notifications.blocked')}</b></p>
    <p class="sub">{i18n.t('settings.notifications.blockedDescription')}</p>
  {:else if enabled}
    <p><b>{i18n.t('settings.notifications.enabled')}</b></p>
    <p class="sub">{i18n.t('settings.notifications.enabledDescription')}</p>
    <button type="button" class="ghost" onclick={disable}
      >{i18n.t('settings.notifications.disable')}</button
    >
  {:else}
    <p class="sub">{i18n.t('settings.notifications.enableDescription')}</p>
    <button type="button" class="primary" onclick={enable}
      >{i18n.t('settings.notifications.enable')}</button
    >
  {/if}
</div>

<Switch
  checked={prefs.value.discreetReminders}
  label={i18n.t('sett.reminders.discreet')}
  description={i18n.t('sett.reminders.discreetDesc')}
  onchange={(value) => prefs.set('discreetReminders', value)}
/>

<Switch
  checked={autoValidation}
  label={i18n.t('settings.medications.autoValidation')}
  description={i18n.t('settings.medications.autoValidationDescription')}
  onchange={setAutoValidation}
/>

<a class="link" href="/appointments">
  <b>{i18n.t('settings.appointments.title')}</b>
  <span>
    {upcoming > 0
      ? i18n.tf('sett.reminders.upcoming', { count: upcoming })
      : i18n.t('sett.reminders.manage')}
  </span>
</a>

<style>
  .state {
    margin-bottom: 14px;
  }
  p {
    margin: 0 0 6px;
  }
  .sub {
    color: var(--muted);
    font-size: 14.5px;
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
  .link {
    display: grid;
    gap: 2px;
    margin-top: 14px;
    padding: 14px;
    border-radius: 16px;
    background: var(--bg);
    color: var(--ink);
    text-decoration: none;
  }
  .link span {
    color: var(--muted);
    font-size: 14.5px;
  }
  button:focus-visible,
  a:focus-visible {
    outline: 3px solid var(--accent);
    outline-offset: 2px;
  }
</style>

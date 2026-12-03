<script lang="ts">
  import '../app.css'
  import { page } from '$app/state'
  import { goto } from '$app/navigation'
  import { theme } from '#lib/theme.svelte.ts'
  import { i18n } from '#lib/i18n.svelte.ts'
  import { prefs } from '#lib/preferences.svelte.ts'
  import { syncLegacyProfile, markStartupDone } from '#lib/profile.ts'
  import { completeOnboarding, isOnboardingComplete } from '#lib/onboarding.ts'
  import { hasAnyData, shouldRedirectToOnboarding } from '#lib/nav.ts'
  import {
    isNotificationEnabled,
    startReminderService,
    stopReminderService,
  } from '#lib/notification-scheduler.ts'
  import SideNav from '#lib/components/shell/SideNav.svelte'
  import BottomBar from '#lib/components/shell/BottomBar.svelte'
  import Toast from '#lib/components/kit/Toast.svelte'

  let { children } = $props()

  let isOnboarding = $derived(page.url.pathname.startsWith('/onboarding'))

  $effect(() => {
    document.documentElement.dataset.theme = theme.resolvedMode
  })

  $effect(() => {
    document.documentElement.lang = i18n.locale
  })

  $effect(() => {
    document.documentElement.classList.toggle('reduce-motion', theme.config.reducedMotion)
  })

  // First load: preferences, v2 profile catch-up, then the first-run guard.
  // An account that already holds data is marked as done, never sent to the first steps.
  $effect(() => {
    void (async () => {
      try {
        await prefs.load()
        await syncLegacyProfile()
        const data = await hasAnyData()
        if (data && !isOnboardingComplete()) completeOnboarding()
        if (shouldRedirectToOnboarding(page.url.pathname, isOnboardingComplete(), data)) {
          await goto('/onboarding', { replaceState: true })
        }
      } catch (error) {
        console.error('[Shell] Startup checks failed:', error)
      } finally {
        markStartupDone()
      }
    })()
  })

  $effect(() => {
    if (import.meta.env.PROD && 'serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js').catch((error) => {
        console.error('[PWA] Service Worker registration failed:', error)
      })
    }

    if (isNotificationEnabled()) {
      startReminderService()
    }

    return () => stopReminderService()
  })
</script>

{#if isOnboarding}
  <main class="solo">
    {@render children()}
  </main>
{:else}
  <div class="app">
    <SideNav />
    <main>
      {@render children()}
    </main>
  </div>
  <BottomBar />
{/if}
<Toast />

<style>
  .app {
    display: grid;
    grid-template-columns: 216px minmax(0, 1fr);
    gap: 36px;
    max-width: 1260px;
    margin: 0 auto;
    padding: 0 24px;
  }
  main {
    min-width: 0;
    padding: 26px 0 60px;
  }
  .solo {
    min-height: 100vh;
  }

  @media (max-width: 860px) {
    .app {
      display: block;
      padding: 0 14px;
    }
    main {
      padding: 18px 0 110px;
    }
  }
</style>

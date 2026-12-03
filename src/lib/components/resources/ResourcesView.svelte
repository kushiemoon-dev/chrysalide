<script lang="ts">
  import { onMount } from 'svelte'
  import { i18n } from '#lib/i18n.svelte.ts'
  import { prefs } from '#lib/preferences.svelte.ts'
  import { getObjectives } from '#lib/db.ts'
  import {
    resources,
    FAQ_ITEMS,
    type Resource,
    type ResourceCategory,
  } from '#lib/resources-data.ts'
  import { searchAll, suggestionsFor, toggleSaved, type FaqItem } from '#lib/pages/resources.ts'
  import PageHeader from '#lib/components/kit/PageHeader.svelte'
  import Block from '#lib/components/kit/Block.svelte'
  import FilterChips from '#lib/components/kit/FilterChips.svelte'
  import type { Objective } from '#lib/types.ts'

  const THEMES: ResourceCategory[] = ['community', 'medical', 'legal', 'support', 'information']
  const seoTitle = 'Ressources et FAQ Chrysalide : suivi HRT, confidentialité et soutien'
  const seoDescription =
    "Liens utiles pour la communauté trans et réponses aux questions fréquentes sur Chrysalide, l'application de suivi HRT 100% locale : confidentialité, sécurité des données, suivi hormonal."
  const seoUrl = 'https://chrysalide.kushie.dev/resources'
  const seoImage = 'https://chrysalide.kushie.dev/og-banner.png'

  let query = $state('')
  let theme = $state<ResourceCategory | 'all'>('all')
  let objectives = $state<Objective[]>([])

  // The question and the answer are searchable too, in the current language
  let faqItems = $derived<FaqItem[]>(
    FAQ_ITEMS.map((f) => ({
      ...f,
      tags: [
        ...f.tags,
        i18n.t(`resources.faq.items.${f.id}.q`),
        i18n.t(`resources.faq.items.${f.id}.a`),
      ],
    }))
  )
  let found = $derived(searchAll(query, resources, faqItems))
  let shown = $derived(
    theme === 'all' ? found.resources : found.resources.filter((r) => r.category === theme)
  )
  let saved = $derived(prefs.value.savedResources)
  let kept = $derived(resources.filter((r) => saved.includes(r.id)))
  let suggestions = $derived(
    suggestionsFor(objectives, resources).filter((r) => !saved.includes(r.id))
  )

  onMount(() => void getObjectives().then((list) => (objectives = list)))

  const toggle = (id: string) => prefs.set('savedResources', toggleSaved(saved, id))
  const nameOf = (r: Resource) => i18n.t(`resources.items.${r.id}.name`)
</script>

<svelte:head>
  <title>{seoTitle}</title>
  <meta name="description" content={seoDescription} />
  <link rel="canonical" href={seoUrl} />
  <meta property="og:type" content="website" />
  <meta property="og:url" content={seoUrl} />
  <meta property="og:title" content={seoTitle} />
  <meta property="og:description" content={seoDescription} />
  <meta property="og:image" content={seoImage} />
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content={seoTitle} />
  <meta name="twitter:description" content={seoDescription} />
  <meta name="twitter:image" content={seoImage} />
</svelte:head>

{#snippet card(resource: Resource)}
  <li class="resource">
    <div class="top">
      <a href={resource.url} target="_blank" rel="noopener noreferrer">
        <b>{nameOf(resource)}</b>
        <span class="sr">{i18n.t('res.open')}</span>
      </a>
      <button
        type="button"
        aria-pressed={saved.includes(resource.id)}
        aria-label={i18n.tf(saved.includes(resource.id) ? 'res.unsaveLabel' : 'res.saveLabel', {
          name: nameOf(resource),
        })}
        onclick={() => toggle(resource.id)}
      >
        {saved.includes(resource.id) ? i18n.t('res.unsave') : i18n.t('res.save')}
      </button>
    </div>
    <p>{i18n.t(`resources.items.${resource.id}.description`)}</p>
    <p class="badges">
      {#if resource.isFree}<span>{i18n.t('res.free')}</span>{/if}
      {#if resource.isOnline}<span>{i18n.t('res.online')}</span>{:else if resource.location}<span
          >{resource.location}</span
        >{/if}
      {#if resource.language === 'en'}<span>{i18n.t('res.english')}</span
        >{:else if resource.language === 'multi'}<span>{i18n.t('res.multi')}</span>{/if}
    </p>
  </li>
{/snippet}

<PageHeader title={i18n.t('resources.title')} />

<div class="grid">
  <div class="main">
    <Block flag>
      <input
        type="search"
        aria-label={i18n.t('res.searchLabel')}
        placeholder={i18n.t('resources.searchPlaceholder')}
        bind:value={query}
      />
      <div class="chips" role="group" aria-label={i18n.t('res.themes')}>
        <FilterChips
          options={[
            { value: 'all', label: i18n.t('resources.all') },
            ...THEMES.map((t) => ({ value: t, label: i18n.t(`resources.categories.${t}`) })),
          ]}
          value={theme}
          onchange={(v) => (theme = v as ResourceCategory | 'all')}
        />
      </div>
    </Block>

    <Block title={i18n.t('res.savedTitle')}>
      {#if kept.length === 0}
        <p class="sub">{i18n.t('res.savedNone')}</p>
      {:else}
        <ul>
          {#each kept as r (r.id)}{@render card(r)}{/each}
        </ul>
      {/if}
    </Block>

    <Block>
      {#if shown.length === 0}
        <p class="sub">{i18n.t('resources.noResults')}</p>
      {:else}
        <ul>
          {#each shown as r (r.id)}{@render card(r)}{/each}
        </ul>
      {/if}
    </Block>

    <Block title={i18n.t('res.faqTitle')}>
      {#if found.faq.length === 0}
        <p class="sub">{i18n.t('res.noFaq')}</p>
      {:else}
        {#each found.faq as f (f.id)}
          <details>
            <summary>{i18n.t(`resources.faq.items.${f.id}.q`)}</summary>
            <p>{i18n.t(`resources.faq.items.${f.id}.a`)}</p>
          </details>
        {/each}
      {/if}
    </Block>
    <p class="disclaimer">{i18n.t('resources.disclaimer')}</p>
  </div>

  <div class="side">
    <Block title={i18n.t('res.urgentTitle')}>
      <p>{i18n.t('res.urgentText')}</p>
      <a class="call" href="tel:3114">{i18n.t('res.urgentCall')}</a>
    </Block>
    <Block title={i18n.t('res.suggestionsTitle')}>
      {#if suggestions.length === 0}
        <p class="sub">{i18n.t('res.suggestionsNone')}</p>
      {:else}
        <ul>
          {#each suggestions as r (r.id)}{@render card(r)}{/each}
        </ul>
      {/if}
    </Block>
  </div>
</div>

<style>
  .grid {
    display: grid;
    grid-template-columns: minmax(0, 1.6fr) minmax(0, 1fr);
    gap: 16px;
    max-width: 1260px;
    align-items: start;
  }
  .main,
  .side {
    display: grid;
    gap: 16px;
  }
  ul {
    margin: 0;
    padding: 0;
    list-style: none;
    display: grid;
    gap: 10px;
  }
  .resource {
    padding: 12px 14px;
    border-radius: 16px;
    background: var(--bg);
  }
  .top {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
  }
  .top a {
    color: var(--ink);
    font-family: var(--font-display);
    font-size: 17px;
  }
  .top button {
    flex: none;
    min-height: 36px;
    padding: 0 14px;
    border: 1.5px solid var(--line);
    border-radius: 99px;
    background: none;
    color: var(--ink);
    font: inherit;
    font-weight: 700;
    font-size: 14px;
    cursor: pointer;
  }
  .top button[aria-pressed='true'] {
    border-color: var(--ink);
    background: var(--ink);
    color: var(--bg);
  }
  p {
    margin: 6px 0 0;
  }
  .badges {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
  }
  .badges span {
    padding: 2px 10px;
    border-radius: 99px;
    background: var(--tint-b);
    font-size: 13px;
    font-weight: 700;
  }
  .sub,
  .disclaimer {
    color: var(--muted);
    font-size: 14.5px;
  }
  input[type='search'] {
    display: block;
    width: 100%;
    margin-bottom: 12px;
    padding: 12px 14px;
    border: 1.5px solid var(--line);
    border-radius: var(--radius-field);
    background: var(--bg);
    color: var(--ink);
    font: inherit;
  }
  details {
    padding: 10px 0;
    border-top: 1.5px solid var(--line);
  }
  summary {
    cursor: pointer;
    font-weight: 700;
  }
  .call {
    display: inline-flex;
    align-items: center;
    min-height: 44px;
    margin-top: 10px;
    padding: 0 20px;
    border-radius: 99px;
    background: var(--accent);
    color: var(--accent-ink);
    font-weight: 700;
    text-decoration: none;
  }
  .sr {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
  }
  a:focus-visible,
  button:focus-visible,
  input:focus-visible,
  summary:focus-visible {
    outline: 3px solid var(--accent);
    outline-offset: 2px;
  }
  @media (max-width: 1100px) {
    .grid {
      grid-template-columns: minmax(0, 1fr);
    }
  }
</style>

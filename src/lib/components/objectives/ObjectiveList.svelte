<script lang="ts">
  import { i18n } from '#lib/i18n.svelte.ts'
  import StonePath from '#lib/components/kit/StonePath.svelte'
  import type { Milestone, Objective } from '#lib/types.ts'

  let {
    items,
    steps,
    selectedId,
  }: { items: Objective[]; steps: Map<number, Milestone[]>; selectedId?: number } = $props()
</script>

<ul>
  {#each items as o (o.id)}
    {@const own = (o.id !== undefined ? steps.get(o.id) : undefined) ?? []}
    <li>
      <a href={`/objectives/${o.id}`} aria-current={o.id === selectedId}>
        <span class="what">
          <b>{o.title}</b>
          <small>
            {i18n.t(`objectives.categories.${o.category}`)}, {i18n.t(
              `objectives.detail.statuses.${o.status}`
            )}
          </small>
        </span>
        {#if own.length > 0}
          <StonePath steps={own.map((m) => ({ label: m.title, done: m.achieved }))} />
        {/if}
      </a>
    </li>
  {/each}
</ul>

<style>
  ul {
    margin: 0;
    padding: 0;
    list-style: none;
    display: grid;
    gap: 2px;
  }
  a {
    display: grid;
    gap: 8px;
    padding: 14px;
    border-radius: 16px;
    color: inherit;
    text-decoration: none;
  }
  a[aria-current='true'] {
    background: var(--tint-b);
  }
  a:hover {
    background: var(--bg);
  }
  a:focus-visible {
    outline: 3px solid var(--accent);
    outline-offset: -3px;
  }
  b {
    display: block;
    font-family: var(--font-display);
    font-size: 17px;
  }
  small {
    color: var(--muted);
    font-size: 14px;
  }
</style>

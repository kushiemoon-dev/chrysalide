<script lang="ts">
  import { i18n } from '#lib/i18n.svelte.ts'
  import type { Practitioner } from '#lib/types.ts'

  let {
    items,
    selectedId,
    counts,
  }: { items: Practitioner[]; selectedId?: number; counts: Map<number, number> } = $props()
</script>

<ul>
  {#each items as p (p.id)}
    <li>
      <a href={`/practitioners/${p.id}`} aria-current={p.id === selectedId}>
        <span class="what">
          <b>{p.name}</b>
          <small
            >{i18n.t(`appointments.types.${p.specialty}`)}{p.location
              ? `, ${p.location}`
              : ''}</small
          >
        </span>
        {#if p.id !== undefined && (counts.get(p.id) ?? 0) > 0}
          <span class="tag">{counts.get(p.id)}</span>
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
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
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
  .what {
    min-width: 0;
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
  .tag {
    flex: none;
    min-width: 28px;
    padding: 2px 10px;
    border-radius: 99px;
    background: var(--bg);
    text-align: center;
    font-size: 13px;
    font-weight: 700;
    color: var(--muted);
  }
</style>

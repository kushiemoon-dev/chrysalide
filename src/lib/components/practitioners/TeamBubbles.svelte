<script lang="ts">
  import { i18n } from '#lib/i18n.svelte.ts'
  import type { Practitioner } from '#lib/types.ts'

  let {
    bubbles,
    practitioners,
    selectedId,
  }: {
    bubbles: { id: number; initials: string; size: number; tint: 'b' | 'p' }[]
    practitioners: Practitioner[]
    selectedId?: number
  } = $props()

  const nameOf = (id: number) => practitioners.find((p) => p.id === id)?.name ?? ''
</script>

<ul aria-label={i18n.t('team.bubblesTitle')}>
  {#each bubbles as bubble (bubble.id)}
    <li>
      <a
        href={`/practitioners/${bubble.id}`}
        aria-current={bubble.id === selectedId}
        aria-label={nameOf(bubble.id)}
        title={nameOf(bubble.id)}
      >
        <span
          class={`dot ${bubble.tint}`}
          style:width={`${bubble.size}px`}
          style:height={`${bubble.size}px`}>{bubble.initials}</span
        >
        <span class="name" style:max-width={`${Math.max(bubble.size, 88)}px`}
          >{nameOf(bubble.id)}</span
        >
      </a>
    </li>
  {/each}
</ul>

<style>
  ul {
    display: flex;
    flex-wrap: wrap;
    align-items: flex-start;
    gap: 14px;
    margin: 0;
    padding: 0;
    list-style: none;
  }
  a {
    display: grid;
    justify-items: center;
    gap: 6px;
    color: inherit;
    text-decoration: none;
  }
  .dot {
    display: grid;
    place-items: center;
    border-radius: 50%;
    color: #14202e;
    font-family: var(--font-display);
    font-weight: 700;
    border: 3px solid transparent;
    transition: transform 0.2s var(--ease);
  }
  .dot.b {
    background: var(--tint-b);
  }
  .dot.p {
    background: var(--tint-p);
  }
  a:hover .dot {
    transform: scale(1.06);
  }
  a[aria-current='true'] .dot {
    border-color: var(--ink);
  }
  .name {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    font-size: 13px;
    font-weight: 700;
  }
  a:focus-visible {
    outline: 3px solid var(--accent);
    outline-offset: 3px;
    border-radius: 12px;
  }
  @media (prefers-reduced-motion: reduce) {
    .dot {
      transition: none;
    }
    a:hover .dot {
      transform: none;
    }
  }
</style>

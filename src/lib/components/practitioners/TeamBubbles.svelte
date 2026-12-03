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
        class={bubble.tint}
        aria-current={bubble.id === selectedId}
        aria-label={nameOf(bubble.id)}
        title={nameOf(bubble.id)}
        style:width={`${bubble.size}px`}
        style:height={`${bubble.size}px`}
      >
        {bubble.initials}
      </a>
    </li>
  {/each}
</ul>

<style>
  ul {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 10px;
    margin: 0;
    padding: 0;
    list-style: none;
  }
  a {
    display: grid;
    place-items: center;
    border-radius: 50%;
    color: #14202e;
    font-family: var(--font-display);
    font-weight: 700;
    text-decoration: none;
    border: 3px solid transparent;
    transition: transform 0.2s var(--ease);
  }
  a.b {
    background: var(--tint-b);
  }
  a.p {
    background: var(--tint-p);
  }
  a:hover {
    transform: scale(1.06);
  }
  a[aria-current='true'] {
    border-color: var(--ink);
  }
  a:focus-visible {
    outline: 3px solid var(--accent);
    outline-offset: 3px;
  }
  @media (prefers-reduced-motion: reduce) {
    a {
      transition: none;
    }
    a:hover {
      transform: none;
    }
  }
</style>

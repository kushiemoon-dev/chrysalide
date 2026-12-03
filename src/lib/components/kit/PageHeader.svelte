<script lang="ts">
  import type { Snippet } from 'svelte'

  let { eyebrow, title, action }: { eyebrow?: string; title: string; action?: Snippet } = $props()
</script>

<header>
  <div>
    {#if eyebrow}<small>{eyebrow}</small>{/if}
    <h1>{title}</h1>
  </div>
  {#if action}<div class="action">{@render action()}</div>{/if}
</header>

<style>
  header {
    display: flex;
    align-items: flex-end;
    justify-content: space-between;
    gap: 16px;
    flex-wrap: wrap;
    margin-bottom: 20px;
  }
  small {
    display: block;
    color: var(--muted);
    font-size: 15px;
    font-weight: 700;
  }
  h1 {
    margin: 0;
    font-family: var(--font-display);
    font-weight: 700;
    font-size: clamp(32px, 4.2vw, 50px);
    line-height: 1;
    letter-spacing: -0.03em;
  }
</style>

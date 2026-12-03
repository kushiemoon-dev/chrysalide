<script lang="ts">
  import type { Snippet } from 'svelte'

  let {
    title,
    flag = false,
    children,
  }: { title?: string; flag?: boolean; children: Snippet } = $props()
</script>

<section class:flag>
  {#if flag}<span class="stripes" aria-hidden="true"></span>{/if}
  {#if title}<h2>{title}</h2>{/if}
  {@render children()}
</section>

<style>
  section {
    position: relative;
    overflow: hidden;
    padding: 20px 22px;
    border-radius: var(--radius-block);
    background: var(--surface);
  }
  section.flag {
    padding-left: 32px;
  }
  .stripes {
    position: absolute;
    inset: 0 auto 0 0;
    width: 8px;
    background: linear-gradient(
      var(--blue) 0 20%,
      var(--pink) 20% 40%,
      var(--stripe-w) 40% 60%,
      var(--pink) 60% 80%,
      var(--blue) 80%
    );
  }
  h2 {
    margin: 0 0 8px;
    font-family: var(--font-body);
    font-weight: 700;
    font-size: 14.5px;
    color: var(--muted);
    letter-spacing: 0;
  }
  @media (max-width: 860px) {
    section {
      padding: 16px;
      border-radius: 22px;
    }
    section.flag {
      padding-left: 24px;
    }
  }
</style>

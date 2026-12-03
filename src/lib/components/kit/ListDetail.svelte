<script lang="ts">
  import type { Snippet } from 'svelte'
  import { i18n } from '#lib/i18n.svelte.ts'

  let {
    list,
    detail,
    hasSelection,
    backHref,
  }: { list: Snippet; detail?: Snippet; hasSelection: boolean; backHref: string } = $props()
</script>

<div class="split" class:open={hasSelection}>
  <div class="list">{@render list()}</div>
  {#if detail}
    <div class="detail">
      {#if hasSelection}<a class="back" href={backHref}>{i18n.t('kit.backToList')}</a>{/if}
      {@render detail()}
    </div>
  {/if}
</div>

<style>
  .split {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, 1.35fr);
    gap: 16px;
    align-items: start;
  }
  .list,
  .detail {
    min-width: 0;
    border-radius: var(--radius-block);
    background: var(--surface);
  }
  .list {
    padding: 8px;
  }
  .detail {
    padding: 26px;
    animation: rise 0.35s var(--ease);
  }
  .back {
    display: none;
    padding: 0 0 12px;
    font-weight: 700;
    color: var(--muted);
    text-decoration: underline;
  }
  @keyframes rise {
    from {
      opacity: 0;
      transform: translateY(10px);
    }
  }
  @media (max-width: 860px) {
    .split {
      grid-template-columns: minmax(0, 1fr);
    }
    .split.open .list,
    .split:not(.open) .detail {
      display: none;
    }
    .detail {
      padding: 18px;
      border-radius: 22px;
    }
    .back {
      display: block;
    }
  }
</style>

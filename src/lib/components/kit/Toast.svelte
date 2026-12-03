<script lang="ts">
  import { toast } from './toast.svelte.ts'
</script>

<!-- The live region stays in the page so screen readers announce each message -->
<div class="region" role="status">
  {#if toast.current}
    <p class="toast">{toast.current}</p>
  {/if}
</div>

<style>
  .region {
    position: fixed;
    left: 50%;
    bottom: 28px;
    translate: -50% 0;
    z-index: 20;
    pointer-events: none;
  }
  .toast {
    margin: 0;
    padding: 12px 20px;
    border-radius: 99px;
    background: var(--ink);
    color: var(--bg);
    font-weight: 700;
    animation: rise 0.3s var(--ease);
  }
  @keyframes rise {
    from {
      opacity: 0;
      transform: translateY(10px);
    }
  }
  @media (max-width: 860px) {
    .region {
      bottom: 96px;
    }
  }
</style>

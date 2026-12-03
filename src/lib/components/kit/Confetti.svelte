<script lang="ts">
  import { theme } from '#lib/theme.svelte.ts'

  let { fire }: { fire: boolean } = $props()

  const COLORS = ['var(--blue)', 'var(--pink)', 'var(--stripe-w)', 'var(--pink)', 'var(--blue)']
  const SHOW_MS = 3400

  type Piece = { x: number; color: string; duration: number; delay: number; rotation: number }

  let pieces = $state<Piece[]>([])

  function reducedMotion(): boolean {
    return theme.config.reducedMotion || matchMedia('(prefers-reduced-motion: reduce)').matches
  }

  $effect(() => {
    if (!fire || reducedMotion()) return
    pieces = Array.from({ length: 40 }, (_, k) => ({
      x: Math.random() * 100,
      color: COLORS[k % COLORS.length]!,
      duration: 1.4 + Math.random() * 1.2,
      delay: Math.random() * 0.5,
      rotation: Math.round(Math.random() * 900 - 450),
    }))
    const timer = setTimeout(() => (pieces = []), SHOW_MS)
    return () => clearTimeout(timer)
  })
</script>

{#if pieces.length > 0}
  <div class="party" aria-hidden="true">
    {#each pieces as piece, index (index)}
      <i
        style="--x:{piece.x}%;--c:{piece.color};--d:{piece.duration}s;--w:{piece.delay}s;--r:{piece.rotation}deg"
      ></i>
    {/each}
  </div>
{/if}

<style>
  .party {
    position: fixed;
    inset: 0;
    z-index: 20;
    overflow: hidden;
    pointer-events: none;
  }
  i {
    position: absolute;
    top: -20px;
    left: var(--x);
    width: 11px;
    height: 18px;
    border-radius: 3px;
    background: var(--c);
    animation: fall var(--d) cubic-bezier(0.3, 0.6, 0.6, 1) var(--w) forwards;
  }
  @keyframes fall {
    to {
      transform: translateY(110vh) rotate(var(--r));
      opacity: 0.9;
    }
  }
</style>

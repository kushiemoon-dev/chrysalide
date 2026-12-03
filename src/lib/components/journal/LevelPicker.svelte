<script lang="ts">
  import { i18n } from '#lib/i18n.svelte.ts'
  import type { MoodLevel } from '#lib/types.ts'

  let { value = $bindable(), label }: { value: MoodLevel | undefined; label: string } = $props()

  const levels: MoodLevel[] = [1, 2, 3, 4, 5]
</script>

<div class="level" role="group" aria-label={label}>
  <span class="name">{label}</span>
  <div class="steps">
    {#each levels as level (level)}
      <button
        type="button"
        aria-pressed={value === level}
        aria-label={i18n.tf('jrnl.levelOf', { label, value: level })}
        onclick={() => (value = value === level ? undefined : level)}
      >
        {level}
      </button>
    {/each}
  </div>
</div>

<style>
  .level {
    display: grid;
    gap: 6px;
  }
  .name {
    font-weight: 700;
    font-size: 14.5px;
  }
  .steps {
    display: flex;
    gap: 6px;
  }
  button {
    width: 44px;
    height: 44px;
    border: 1.5px solid var(--line);
    border-radius: 50%;
    background: none;
    color: var(--muted);
    font: inherit;
    font-weight: 700;
    cursor: pointer;
  }
  button[aria-pressed='true'] {
    border-color: transparent;
    background: var(--grad-flag);
    color: #14202e;
  }
  button:focus-visible {
    outline: 3px solid var(--accent);
    outline-offset: 2px;
  }
</style>

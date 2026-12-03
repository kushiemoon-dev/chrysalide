<script lang="ts">
  let {
    options,
    value,
    onchange,
  }: {
    options: { value: string; label: string }[]
    value: string
    onchange: (value: string) => void
  } = $props()
</script>

<div class="chips">
  {#each options as option (option.value)}
    <button
      type="button"
      aria-pressed={option.value === value}
      onclick={() => onchange(option.value)}>{option.label}</button
    >
  {/each}
</div>

<style>
  .chips {
    display: flex;
    gap: 6px;
    flex-wrap: wrap;
  }
  button {
    padding: 6px 13px;
    border: 1.5px solid var(--line);
    border-radius: 99px;
    background: none;
    font: inherit;
    font-weight: 700;
    font-size: 14px;
    color: var(--muted);
    cursor: pointer;
  }
  button[aria-pressed='true'] {
    border-color: var(--ink);
    background: var(--ink);
    color: var(--bg);
  }
  button:focus-visible {
    outline: 3px solid var(--accent);
    outline-offset: 2px;
  }
</style>

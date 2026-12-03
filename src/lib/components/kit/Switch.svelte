<script lang="ts">
  let {
    checked,
    label,
    description,
    onchange,
  }: {
    checked: boolean
    label: string
    description?: string
    onchange: (value: boolean) => void
  } = $props()
</script>

<label class="row">
  <span class="text">
    <span class="label">{label}</span>
    {#if description}<span class="desc">{description}</span>{/if}
  </span>
  <input
    type="checkbox"
    role="switch"
    {checked}
    onchange={(event) => onchange(event.currentTarget.checked)}
  />
</label>

<style>
  .row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 16px;
    cursor: pointer;
  }
  .text {
    display: flex;
    flex-direction: column;
    gap: 2px;
  }
  .label {
    font-weight: 700;
  }
  .desc {
    color: var(--muted);
    font-size: 14.5px;
  }
  input {
    appearance: none;
    position: relative;
    flex: none;
    width: 46px;
    height: 28px;
    margin: 0;
    border-radius: 99px;
    background: var(--line);
    cursor: pointer;
    transition: background 0.2s var(--ease);
  }
  input::after {
    content: '';
    position: absolute;
    top: 3px;
    left: 3px;
    width: 22px;
    height: 22px;
    border-radius: 50%;
    background: var(--surface);
    transition: transform 0.2s var(--ease-pop);
  }
  input:checked {
    background: var(--accent);
  }
  input:checked::after {
    transform: translateX(18px);
    background: var(--accent-ink);
  }
  input:focus-visible {
    outline: 3px solid var(--accent);
    outline-offset: 2px;
  }
</style>

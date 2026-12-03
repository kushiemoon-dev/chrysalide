<script lang="ts">
  import { i18n } from '#lib/i18n.svelte.ts'
  import { stoneStates } from './stones'

  let { steps, size = 'sm' }: { steps: { label: string; done: boolean }[]; size?: 'sm' | 'lg' } =
    $props()

  let states = $derived(stoneStates(steps.map((step) => step.done)))
</script>

<ol class="path" class:lg={size === 'lg'}>
  {#each steps as step, index (index)}
    {#if index > 0}<li class="link" class:on={step.done} aria-hidden="true"></li>{/if}
    <li class="step">
      <span class="stone {states[index]}" title={step.label}></span>
      <span class="sr">{step.label}, {i18n.t(`kit.stone.${states[index]}`)}</span>
    </li>
  {/each}
</ol>

<style>
  .path {
    display: flex;
    align-items: center;
    margin: 0;
    padding: 0;
    list-style: none;
  }
  .link {
    flex: 1;
    min-width: 6px;
    height: 4px;
    background: var(--line);
  }
  .link.on {
    background: var(--grad-flag);
  }
  .stone {
    display: block;
    flex: none;
    width: 20px;
    height: 20px;
    box-sizing: border-box;
    border: 3px solid var(--line);
    border-radius: 50%;
    background: var(--surface);
    transition: transform 0.3s var(--ease-pop);
  }
  .stone.done {
    border: 0;
    background: linear-gradient(135deg, var(--blue), var(--pink));
  }
  .stone.next {
    border-color: var(--accent);
    transform: scale(1.25);
  }
  .lg .stone {
    width: 30px;
    height: 30px;
  }
  .lg .link {
    height: 6px;
  }
  .lg {
    margin: 20px 4px 8px;
  }
  .sr {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }
  .step {
    position: relative;
  }
</style>

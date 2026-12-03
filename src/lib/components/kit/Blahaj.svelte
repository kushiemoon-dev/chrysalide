<script lang="ts">
  let { percent, label }: { percent: number; label: string } = $props()

  // Plush shark: blue back, white belly, pink smile. It fills from the bottom up.
  const SH_BODY =
    'M16 66 C34 36 104 24 160 40 C184 46 198 54 210 57 L234 24 Q226 58 236 92 L208 67 C182 86 110 98 60 89 C38 85 22 78 16 66 Z'
  const SH_FINS =
    'M106 31 Q120 3 138 5 Q132 22 142 36 Z M92 82 Q94 110 126 112 Q112 98 118 84 Z M168 80 Q172 94 186 94 Q180 86 182 76 Z'
  const SH_BELLY = 'M16 66 C50 73 130 74 208 66 C182 86 110 98 60 89 C38 85 22 78 16 66 Z'

  const clipId = `blahaj-${Math.random().toString(36).slice(2, 9)}`

  let pct = $derived(Math.min(100, Math.max(0, percent)))
  let height = $derived(pct * 1.18)
</script>

<div class="shark">
  <svg viewBox="0 0 250 118" role="img" aria-label={label}>
    <defs>
      <clipPath id={clipId}><rect x="0" y={118 - height} width="250" {height} /></clipPath>
    </defs>
    <g class="ghost"><path d={SH_FINS} /><path d={SH_BODY} /></g>
    <g clip-path="url(#{clipId})">
      <path d={SH_FINS} fill="#4f86ad" />
      <path d={SH_BODY} fill="#6ea3c9" />
      <path d={SH_BELLY} fill="#fff" />
      <path d="M24 71 Q46 77 70 73 Q50 92 24 71 Z" fill="#f5a9b8" />
    </g>
    <g class="line">
      <path d={SH_BODY} />
      <path d="M106 31 Q120 3 138 5 Q132 22 142 36" />
      <path d="M92 82 Q94 110 126 112 Q112 98 118 84" />
      <path d="M24 71 Q46 77 70 73" />
      <path d="M84 52 v14 M91 51 v15 M98 50 v15" />
    </g>
    <circle cx="50" cy="56" r="4" fill="#14202e" />
    <circle cx="51.3" cy="54.6" r="1.3" fill="#fff" />
  </svg>
  <span>{Math.round(pct)} %</span>
</div>

<style>
  .shark {
    flex: none;
    width: 168px;
    text-align: center;
  }
  svg {
    display: block;
    width: 100%;
    height: auto;
  }
  .ghost {
    fill: var(--line);
  }
  .line {
    fill: none;
    stroke: var(--ink);
    stroke-width: 2.2;
    stroke-linecap: round;
    stroke-linejoin: round;
  }
  span {
    display: block;
    margin-top: 2px;
    font-family: var(--font-display);
    font-weight: 700;
    font-size: 15px;
    color: var(--muted);
  }
  @media (max-width: 860px) {
    .shark {
      width: 118px;
    }
  }
</style>

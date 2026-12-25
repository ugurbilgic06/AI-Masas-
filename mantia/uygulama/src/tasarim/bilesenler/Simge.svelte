<script lang="ts">
  import { SIMGELER, type Parca, type SimgeAdi } from "../simgeler";

  let {
    ad,
    boyut = 22,
    kalinlik = 1.8,
  }: { ad?: SimgeAdi; boyut?: number; kalinlik?: number } = $props();

  const parcalar: Parca[] = $derived(ad ? SIMGELER[ad] : []);
  /** Yön bildiren simgeler sağdan sola dillerde aynalanır. */
  const YONLU = new Set<SimgeAdi>(["geri", "ileri", "sag"]);
  const kutu = "0 0 24 24";
</script>

<svg
  width={boyut}
  height={boyut}
  viewBox={kutu}
  fill="none"
  stroke="currentColor"
  stroke-width={kalinlik}
  stroke-linecap="round"
  stroke-linejoin="round"
  aria-hidden="true"
  class={{ yonlu: !!ad && YONLU.has(ad) }}
>
  {#each parcalar as s}
    {#if s.f}
      <path d={s.f} fill="currentColor" fill-rule="evenodd" stroke="none" />
    {:else if s.p}
      <path d={s.p} />
    {:else if s.r}
      <rect x={s.r[0]} y={s.r[1]} width={s.r[2]} height={s.r[3]} rx={s.r[4]} />
    {:else if s.c}
      <circle cx={s.c[0]} cy={s.c[1]} r={s.c[2]} />
    {:else if s.e}
      <ellipse cx={s.e[0]} cy={s.e[1]} rx={s.e[2]} ry={s.e[3]} />
    {/if}
  {/each}
</svg>

<style>
  :global([dir="rtl"]) svg.yonlu {
    transform: scaleX(-1);
  }
</style>

<script lang="ts">
  import { SIMGELER, ISARETLER, type Parca, type SimgeAdi } from "../simgeler";
  import type { Isaret } from "../../icerik/sema";

  let {
    ad,
    isaret,
    boyut = 22,
    kalinlik = 1.8,
  }: { ad?: SimgeAdi; isaret?: Isaret; boyut?: number; kalinlik?: number } = $props();

  const parcalar: Parca[] = $derived(isaret ? ISARETLER[isaret] : ad ? SIMGELER[ad] : []);
  const kutu = $derived(isaret ? "0 0 20 20" : "0 0 24 24");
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
>
  {#each parcalar as s}
    {#if s.p}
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

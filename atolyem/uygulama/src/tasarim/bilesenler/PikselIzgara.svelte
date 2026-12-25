<script lang="ts">
  // Ütü boncuğu deseni: her kare bir boncuk (daire), beşte bir sıra ve sütun numarası. "Sıra sıra" açıkken
  // yalnız o sıra tam renkte, diğerleri soluk durur.
  import { t } from "../../cekirdek/dil";
  import type { PikselGorunum } from "../../icerik/piksel";

  let { px, satir = -1 }: { px: PikselGorunum; satir?: number } = $props();
  const H = 10;
  // Sık panolarda iki basamaklı numaralar için daha geniş pay bırak.
  const punto = $derived(Math.max(6, Math.min(10, px.g * .4)));
  const kenar = $derived(Math.ceil(punto * 1.5) + 5);
  const harita = $derived(new Map(px.renkler.map((r) => [r.harf, r.hex])));
  const renk = (ch: string) => harita.get(ch) ?? null;
  const numara = (i: number) => i === 0 || (i + 1) % 5 === 0;
</script>

<svg
  class="izgara"
  font-size={punto}
  viewBox="0 0 {kenar + px.g * H + 2} {kenar + px.y * H + 2}"
  role="img"
  aria-label={t("{g} × {y} boncuk deseni", { g: px.g, y: px.y })}
>
  <rect x={kenar} y={kenar} width={px.g * H} height={px.y * H} rx={4} class="pano" />
  {#each { length: px.g } as _, x}
    {#if numara(x)}<text x={kenar + x * H + H / 2} y={kenar - 4} class="no">{x + 1}</text>{/if}
  {/each}
  {#each px.satirlar as s, y}
    {#if numara(y)}<text x={kenar - 3} y={kenar + y * H + H / 2 + punto * .36} class="no sol">{y + 1}</text>{/if}
    <g class={{ soluk: satir >= 0 && satir !== y }}>
      {#each [...s] as ch, x}
        {const r = $derived(renk(ch))}
        {#if r}
          <circle cx={kenar + x * H + H / 2} cy={kenar + y * H + H / 2} r={H * 0.42} fill={r} class="boncuk" />
        {:else}
          <circle cx={kenar + x * H + H / 2} cy={kenar + y * H + H / 2} r={0.9} class="bos" />
        {/if}
      {/each}
    </g>
    {#if satir === y}
      <rect x={kenar - 0.5} y={kenar + y * H - 0.5} width={px.g * H + 1} height={H + 1} rx={3} class="secili" />
    {/if}
  {/each}
</svg>

<style>
  .izgara {
    display: block;
    width: 100%;
    height: auto;
  }

  .pano {
    fill: var(--beyaz);
  }

  .no {
    fill: var(--ikincil);
    font-family: var(--govde);
    font-weight: 800;
    font-variant-numeric: tabular-nums;
    text-anchor: middle;
  }

  .no.sol {
    text-anchor: end;
  }

  .boncuk {
    stroke: var(--cizgi-guclu);
    stroke-width: 0.35;
  }

  .bos {
    fill: var(--cizgi-guclu);
  }

  .soluk {
    opacity: 0.22;
  }

  .secili {
    fill: none;
    stroke: var(--marka);
    stroke-width: 1;
  }
</style>

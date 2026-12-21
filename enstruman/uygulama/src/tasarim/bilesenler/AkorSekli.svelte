<script lang="ts">
  // Gitar ve ukulele akor şekli: dikey teller (soldan kalın tel), yatay perdeler, parmak numaralı noktalar.
  // Solaklarda şekil aynalanır.
  import { t } from "../../dil/dil";
  import type { AkorSekli } from "../../icerik/tipler";

  type Props = {
    ad: string;
    sekil: AkorSekli;
    solak?: boolean;
    durum?: "dogru" | "yakin" | "yanlis" | "sessiz";
    /** Şu an çalınan akor (örnek, birlikte, sen çal). */
    etkin?: boolean;
    boyut?: number;
  };

  let { ad, sekil, solak = false, durum, etkin = false, boyut = 132 }: Props = $props();

  const perdeler = $derived(sekil.perde.split(""));
  const parmaklar = $derived(sekil.parmak.split(""));
  const n = $derived(perdeler.length);
  const enUst = $derived(Math.max(3, ...perdeler.map((c) => (c === "x" ? 0 : parseInt(c, 10) || 0))));
  const PERDE = 4;
  const sutun = $derived((i: number) => (solak ? n - 1 - i : i));
  const W = 100;
  const H = 120;
  const x0 = 14;
  const x1 = 86;
  const y0 = 26;
  const y1 = 110;
  const dx = $derived((x1 - x0) / (n - 1));
  const dy = (y1 - y0) / PERDE;
  const aciklama = $derived(
    perdeler
      .map((c, i) => {
        const tel = n - i;
        if (c === "x") return t("{0}. tel çalınmaz", tel);
        if (c === "0") return t("{0}. tel boş", tel);
        return t("{0}. tel {1}. perde, {2}. parmak", tel, c, parmaklar[i]);
      })
      .join("; "),
  );
</script>

<figure class={["sekil", durum, { etkin }]} style:width="{boyut}px">
  <figcaption>{ad}</figcaption>
  <svg viewBox="0 0 {W} {H}" role="img" aria-label="{ad}: {aciklama}">
    <line x1={x0} x2={x1} y1={y0} y2={y0} class="esik" />
    {#each { length: PERDE } as _, f}
      <line x1={x0} x2={x1} y1={y0 + (f + 1) * dy} y2={y0 + (f + 1) * dy} class="perde" />
    {/each}
    {#each perdeler as c, i}
      {const x = $derived(x0 + sutun(i) * dx)}
      <line x1={x} x2={x} y1={y0} y2={y1} class="tel" stroke-width={n === 6 ? 1.6 - i * 0.12 : 1.3} />
      {#if c === "x"}
        <path d="M{x - 4} {y0 - 15}l8 8m0-8-8 8" class="isaret" />
      {:else if c === "0"}
        <circle cx={x} cy={y0 - 11} r="4" class="isaret" />
      {:else}
        {const f = $derived(parseInt(c, 10))}
        {#if f <= enUst}
          <circle cx={x} cy={y0 + (f - 0.5) * dy} r="7.6" class="nokta" />
          <text x={x} y={y0 + (f - 0.5) * dy + 3.6} class="parmak">{parmaklar[i] ?? ""}</text>
        {/if}
      {/if}
    {/each}
  </svg>
</figure>

<style>
  .sekil {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 4px;
    padding: 10px 8px 8px;
    border: 1px solid var(--cizgi);
    border-radius: 16px;
    background: var(--beyaz);
  }

  figcaption {
    font-family: var(--baslik);
    font-size: 26px;
    line-height: 1;
  }

  svg {
    width: 100%;
    height: auto;
    overflow: visible;
  }

  .esik {
    stroke: var(--murekkep);
    stroke-width: 4;
    stroke-linecap: round;
  }

  .perde {
    stroke: var(--kontrol-cizgi);
    stroke-width: 1.2;
  }

  .tel {
    stroke: var(--murekkep);
  }

  .isaret {
    fill: none;
    stroke: var(--ikincil);
    stroke-width: 1.6;
    stroke-linecap: round;
  }

  .nokta {
    fill: var(--vurgu);
    stroke: var(--vurgu-ustu);
    stroke-width: 2;
  }

  .parmak {
    fill: var(--vurgu-ustu);
    font-family: var(--govde);
    font-size: 10.5px;
    font-weight: 700;
    text-anchor: middle;
  }

  .etkin {
    border-color: var(--vurgu-ustu);
    box-shadow: 0 0 0 3px var(--vurgu);
  }

  .dogru {
    border-color: var(--basari);
    background: var(--basari-zemin);
  }

  .yakin {
    border-color: var(--uyari);
    background: var(--uyari-zemin);
  }

  .yanlis,
  .sessiz {
    border-color: var(--tehlike);
    background: var(--tehlike-zemin);
  }
</style>

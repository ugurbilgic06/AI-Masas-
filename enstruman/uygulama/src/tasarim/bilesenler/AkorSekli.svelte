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
  const sutun = $derived((i: number) => (solak ? n - 1 - i : i));
  const perdelerY = [60, 92, 122, 150];
  const basilan = $derived([...new Set(perdeler.filter((p) => Number(p) > 0).map(Number))]);
  const orta = (f: number) => ((perdelerY[f - 2] ?? 30) + perdelerY[f - 1]) / 2;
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
  <svg viewBox="-16 0 166 176" role="img" aria-label="{ad}: {aciklama}">
    <rect x="3" y="24" width="144" height="130" rx="4" fill="url(#sap-damar)" />
    <path d="M5 24V154M145 24V154" stroke="#c7915c" stroke-width="3" />
    <circle cx="75" cy="111" r="4.2" fill="#eddcba" />
    {#each perdelerY as y}
      <rect x="5" {y} width="140" height="2.5" fill="#a98f68" />
    {/each}
    <rect x="3" y="24" width="144" height="6" fill="#f6e4b8" stroke="#846142" />
    {#each basilan as f}
      <text x="-8" y={orta(f) + 6}>{f}.</text>
    {/each}
    {#each perdeler as c, i}
      {const x = $derived(15 + sutun(i) * 120 / (n - 1))}
      <path stroke="#130905" opacity=".68" stroke-width="2" d="M{x + 1.5} 28V154" />
      <path stroke="#f6e7bd" stroke-width={2.1 - i * 0.21} d="M{x} 24V154" />
      <text {x} y="172">{n - i}</text>
      {#if c === "x"}
        <path d="M{x - 5} 8l10 10m0-10-10 10" stroke="currentColor" stroke-width="2" />
      {:else if c === "0"}
        <circle cx={x} cy="13" r="5.2" fill="none" stroke="currentColor" stroke-width="1.9" />
      {:else}
        {const y = $derived(orta(Number(c)))}
        <circle cx={x} cy={y + 1} r="12" fill="#2b1003" />
        <circle cx={x} cy={y} r="10.85" fill="url(#pearl)" stroke="#ffe5a1" />
        <text x={x} y={y + 5} class="parmak">{parmaklar[i] ?? ""}</text>
      {/if}
    {/each}
  </svg>
</figure>

<style>
  .sekil {
    min-width: 136px;
    max-width: 100%;
    padding: 6px 2px;
    border: 1px solid var(--cizgi);
    border-radius: 16px;
    background: var(--beyaz);
    box-shadow: var(--golge-kart);
    text-align: center;
  }
  figcaption { font: 600 20px/1.2 var(--baslik); }
  svg { width: 100%; height: auto; overflow: visible; }
  text { fill: currentColor; font: 650 16px var(--govde); text-anchor: middle; }
  .parmak { fill: #381c08; }

  .etkin {
    border-color: var(--vurgu-ustu);
    box-shadow: 0 0 0 2px var(--vurgu-yazi);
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

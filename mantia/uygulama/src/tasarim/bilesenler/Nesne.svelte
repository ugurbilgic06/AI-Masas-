<script module lang="ts">
  // Fincanın içi: telvenin kıyısı düzgün bir daire değildir. Pürüz sabit bir sayı dizisinden gelir, çizim her açılışta aynıdır.
  const puruz = (i: number) => Math.sin(i * 12.9898) * 43758.5453 - Math.floor(Math.sin(i * 12.9898) * 43758.5453) - 0.5;
  function kiyi(r: number, dalga: number, sivri: number, faz: number, x = 0, y = 0): string {
    const n = 90;
    let d = "";
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      const u = r + Math.sin(a * 2 + faz) * dalga + Math.sin(a * 3 + faz * 2) * dalga * 0.7 + puruz(i + faz * 10) * sivri;
      d += `${i ? "L" : "M"}${(x + Math.cos(a) * u).toFixed(1)} ${(y + Math.sin(a) * u).toFixed(1)}`;
    }
    return d + "Z";
  }
  const TELVE = kiyi(37, 9, 3.6, 1.1, 4, 6);
  const LEKE = kiyi(8, 2.5, 4, 2.3, -22, -9) + kiyi(4.5, 1.5, 3, 0.4, 19, -23);
  const NOKTA = Array.from({ length: 16 }, (_, i) => [puruz(i + 40) * 74 + 4, puruz(i + 70) * 70 + 6, 0.9 + Math.abs(puruz(i + 90)) * 2.2]);
</script>

<script lang="ts">
  // Masadaki nesneler: her okuma türünün kendisi, üstten bakışla kodla çizilir. Renkler temel.css'ten; süstür, adı yanında yazar.
  import type { OkumaTuru } from "../../cekirdek/depo";
  import { kartResmi } from "../../okuma/deste";

  let {
    tur,
    sayi = "?",
    noktalar = [200, 318, 38, 128],
  }: {
    tur: OkumaTuru;
    /** Numeroloji kâğıdındaki sayı: kişinin yaşam yolu; doğum bilgisi yoksa soru işareti. */
    sayi?: string | number;
    /** Harita tabağındaki gezegenlerin açıları (derece). */
    noktalar?: number[];
  } = $props();

  const yer = (a: number, r: number) => [Math.cos((a * Math.PI) / 180) * r, Math.sin((a * Math.PI) / 180) * r];
  const gezegen = $derived(noktalar.map((a) => yer(a, 31)));
  const kartlar = ["two-of-cups", "tower", "star"];
</script>

{#if tur === "tarot"}
  <span class="nesne kartlar" aria-hidden="true">
    {#each kartlar as k (k)}<img src={kartResmi(k)} alt="" draggable="false" />{/each}
  </span>
{:else}
  <svg class="nesne" viewBox={tur === "kahve" ? "-104 -104 212 208" : tur === "el" ? "0 0 126 152" : "-60 -60 120 120"} aria-hidden="true">
    {#if tur === "kahve"}
      <circle r="103" fill="var(--porselen-ust)" />
      <circle r="96" class="mavi" stroke-width="5" stroke-dasharray="3 7" />
      <circle r="89" class="kirmizi" stroke-width="1.6" />
      <circle r="76" fill="var(--porselen-alt)" />
      <path d="M50 33c10 24 30 33 39 23s-4-27-24-36" class="kulp golge" />
      <path d="M50 30c10 24 30 33 39 23s-4-27-24-36" class="kulp" />
      <circle r="66" fill="var(--porselen-ust)" />
      <circle r="58" fill="var(--fincan-ici)" />
      <path d={`M58 0A58 58 0 1 1-58 0A58 58 0 1 1 58 0Z${TELVE}`} fill="var(--telve)" fill-rule="evenodd" />
      <path d={LEKE} fill="var(--telve-acik)" />
      {#each NOKTA as [x, y, r] (x)}<circle cx={x} cy={y} {r} fill="var(--telve-acik)" />{/each}
      <path d="M-40-30c-6 11 7 15 4 26-3 9-12 10-9 21 2 8 9 9 10 17" class="iz" />
      <circle cx="17" cy="15" r="6" fill="none" stroke="var(--telve-acik)" stroke-width="3" />
    {:else if tur === "cay"}
      <circle r="52" fill="var(--porselen-ust)" />
      <circle r="52" class="mavi" stroke-width="2" />
      <circle r="42" fill="var(--cay)" />
      <circle r="42" fill="none" stroke="var(--porselen-alt)" stroke-width="2.5" />
      <g fill="var(--cay-yaprak)">
        <path d="M-17 17c2-9 9-13 18-12-2 9-8 14-18 12ZM6 21c0-7 5-12 13-13 1 8-4 13-13 13ZM-7-3c0-7 5-11 13-11 0 8-5 12-13 11ZM12-2c1-7 6-10 13-9-1 7-6 11-13 9ZM-24 1c0-6 4-10 11-10 0 7-4 11-11 10Z" />
      </g>
      <path d="M-31-13c4-9 10-14 19-17" fill="none" stroke="var(--porselen-ust)" stroke-width="3" stroke-linecap="round" opacity="0.7" />
    {:else if tur === "iching"}
      {#each [[-25, -24, 0], [25, -9, 24], [-15, 27, -15]] as [x, y, a] (x)}
        <g transform={`translate(${x} ${y}) rotate(${a})`}>
          <path d="M29 0A29 29 0 1 1-29 0A29 29 0 1 1 29 0ZM-8-8V8H8V-8Z" fill="var(--pirinc)" fill-rule="evenodd" />
          <path d="M-8-8H8V8H-8Z" class="pirinc" stroke-width="2" />
          <circle r="24.5" class="pirinc" stroke-width="1.6" />
          <path d="M-5-19h10M0-22v8M-5 15h10M-3 20h6M-20-5v10M-16-2h-7M16-4h7M20-4v9" class="pirinc" stroke-width="2.2" />
        </g>
      {/each}
    {:else if tur === "el"}
      <g transform="rotate(-3 63 76)">
        <path d="M6 7h113v138H6z" fill="var(--levha)" />
        <g transform="translate(5 6) scale(.92)" stroke-linecap="round" stroke-linejoin="round" stroke-width="2.6">
          <path class="mavi" d="M41 147C40 133 31 123 27 108C24 97 23 88 21 78L16 53C15 45 26 42 28 50L34 71L33 34C33 25 46 25 47 34L49 67L51 24C51 14 65 14 65 24L65 67L72 33C74 25 86 27 85 36L81 73C81 79 83 83 87 84L98 71C104 63 115 70 110 79L97 105C91 117 83 128 83 147" />
          <path class="kirmizi" d="M23 87C37 92 56 89 69 73M85 89C68 90 49 97 32 109M85 89C67 95 56 116 60 145" />
        </g>
      </g>
    {:else if tur === "harita"}
      <circle r="57" fill="var(--levha)" />
      <g class="mavi" stroke-width="1.8">
        <circle r="51" />
        <circle r="38" />
        {#each Array.from({ length: 12 }, (_, i) => [yer(i * 30, 38), yer(i * 30, 51)]) as [a, b] (a[0] + a[1] * 7)}<path d={`M${a[0]} ${a[1]}L${b[0]} ${b[1]}`} />{/each}
      </g>
      <path d={gezegen.map((a, i) => gezegen.slice(i + 1).map((b) => `M${a[0]} ${a[1]}L${b[0]} ${b[1]}`).join("")).join("")} class="kirmizi" stroke-width="1.5" />
      {#each gezegen as [x, y], i (i)}<circle cx={x} cy={y} r="4.2" fill="var(--levha-yazi)" />{/each}
    {:else}
      <g transform="rotate(6)">
        <path d="M-45-49H45V49H-45Z" fill="var(--vurgu)" />
        <text y="4" text-anchor="middle" dominant-baseline="central" fill="var(--ters)" class={{ uzun: String(sayi).length > 1 }}>{sayi}</text>
      </g>
    {/if}
  </svg>
{/if}

<style>
.nesne {
  display: block;
  width: 100%;
  height: auto;
  filter: var(--nesne-golge);
}

.mavi {
  fill: none;
  stroke: var(--levha-cizgi);
}

.kirmizi {
  fill: none;
  stroke: var(--levha-iz);
}

.pirinc {
  fill: none;
  stroke: var(--pirinc-koyu);
}

.kulp {
  fill: none;
  stroke: var(--porselen-ust);
  stroke-width: 12;
  stroke-linecap: round;
}

.kulp.golge {
  stroke: var(--perde);
  stroke-width: 14;
  opacity: 0.3;
}

.iz {
  fill: none;
  stroke: var(--fincan-ici);
  stroke-width: 3.4;
  stroke-linecap: round;
}

text {
  font-family: var(--baslik);
  font-size: 78px;
  font-weight: 700;
}

text.uzun {
  font-size: 58px;
}

.kartlar {
  position: relative;
  aspect-ratio: 1.12;
}

.kartlar img {
  position: absolute;
  top: 6%;
  left: 29%;
  width: 45%;
  border-radius: 0.375rem;
}

.kartlar img:nth-child(1) {
  top: 12%;
  left: 4%;
  transform: rotate(-13deg);
}

.kartlar img:nth-child(3) {
  top: 11%;
  left: 52%;
  transform: rotate(14deg);
}
</style>

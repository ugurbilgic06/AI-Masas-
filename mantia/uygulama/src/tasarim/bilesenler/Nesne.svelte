<script module lang="ts">
  // Nesnelerin resimleri: tasarim/nesneler/uret.py ile modellenip çizilir (Blender). "-k" küçük boydur: listeler ve alt menü.
  const RESIM = import.meta.glob<string>("../nesne/*.webp", { eager: true, query: "?url", import: "default" });
  export type NesneAdi = "kahve" | "tarot" | "iching" | "el" | "harita" | "cay" | "sayi" | "defter" | "tabak" | "tabak2" | "sahne" | "ay" | "paradon";
  export const nesneResmi = (ad: string, kucuk = false): string | undefined => RESIM[`../nesne/${ad}${kucuk ? "-k" : ""}.webp`] ?? RESIM[`../nesne/${ad}.webp`];
  const SAYILAR = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "11", "22", "33"];
  /** Bu sayının taşı var mı (1-9, 11, 22, 33). */
  export const sayiTasi = (n: number): boolean => SAYILAR.includes(String(n));
</script>

<script lang="ts">
  // Masadaki nesne: okuma türünün kendisi (fincan, kartlar, paralar, porselen el, usturlap, çay, sayı taşı) ya da sayfanın
  // eşyası (defter, tabak). Süstür, adı yanında yazar. canli: çaydan buhar çıkar.
  import type { OkumaTuru } from "../../cekirdek/depo";

  let {
    tur,
    sayi = "?",
    kucuk = false,
    canli = false,
  }: {
    tur: OkumaTuru | NesneAdi;
    /** Sayı taşındaki rakam: kişinin yaşam yolu; doğum bilgisi yoksa soru işareti. */
    sayi?: string | number;
    kucuk?: boolean;
    canli?: boolean;
  } = $props();

  const ad = $derived(tur === "sayi" ? `sayi-${SAYILAR.includes(String(sayi)) ? sayi : "soru"}` : tur);
</script>

<span class="nesne" aria-hidden="true">
  <img src={nesneResmi(ad, kucuk)} alt="" draggable="false" decoding="async" />
  {#if canli && tur === "cay"}
    <svg class="buhar" viewBox="0 0 100 100">
      <path d="M40 78C30 62 50 52 41 36S46 14 40 2" />
      <path d="M54 80C64 64 45 54 55 38S50 16 57 4" />
      <path d="M66 76C58 62 74 54 66 40S70 22 65 10" />
    </svg>
  {/if}
</span>

<style>
.nesne {
  position: relative;
  display: block;
}

img {
  width: 100%;
  height: auto;
  filter: var(--nesne-isik);
  -webkit-user-drag: none;
}

.buhar {
  position: absolute;
  inset: -34% 18% 42%;
  width: 64%;
  height: 92%;
  overflow: visible;
  filter: blur(4px);
  pointer-events: none;
}

.buhar path {
  fill: none;
  stroke: var(--buhar);
  stroke-width: 6;
  stroke-linecap: round;
  stroke-dasharray: 34 130;
  animation: tut 5.5s linear infinite;
}

.buhar path:nth-child(2) {
  animation-delay: -2.1s;
  animation-duration: 6.4s;
}

.buhar path:nth-child(3) {
  animation-delay: -3.9s;
  animation-duration: 7.1s;
}

@keyframes tut {
  from {
    stroke-dashoffset: 30;
    opacity: 0;
  }

  30% {
    opacity: 0.8;
  }

  to {
    stroke-dashoffset: -110;
    opacity: 0;
  }
}

@media (prefers-reduced-motion: reduce) {
  .buhar {
    display: none;
  }
}
</style>

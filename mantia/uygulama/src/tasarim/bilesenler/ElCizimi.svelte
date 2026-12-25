<script lang="ts">
  // Avuç çizimi: rehberin o an anlattığı çizgi ya da bölge parlar. Kişinin fotoğrafı değil, genel bir el şeması;
  // kişi aradığı çizgiyi kendi avucunda bulsun diye.
  import type { ElBolgesi } from "../../okuma/dayanak";

  let { vurgu = null, boyut = 88, sol = false, cizil = false }: { vurgu?: ElBolgesi | null; boyut?: number; /** Sol el: çizim aynalanır. */ sol?: boolean; /** İlk açılışta avuç çizgileri sırayla çizilir. */ cizil?: boolean } = $props();

  const EL =
    "M41 147C40 133 31 123 27 108C24 97 23 88 21 78L16 53C15 45 26 42 28 50L34 71L33 34C33 25 46 25 47 34L49 67L51 24C51 14 65 14 65 24L65 67L72 33C74 25 86 27 85 36L81 73C81 79 83 83 87 84L98 71C104 63 115 70 110 79L97 105C91 117 83 128 83 147";
  const PARMAKLAR = "M21 78L16 53C15 45 26 42 28 50L34 71L33 34C33 25 46 25 47 34L49 67L51 24C51 14 65 14 65 24L65 67L72 33C74 25 86 27 85 36L81 73";
  const BASPARMAK = "M87 84L98 71C104 63 115 70 110 79L97 105";
  const CIZGILER: [ElBolgesi, string][] = [
    ["HEART", "M23 87C37 92 56 89 69 73"],
    ["HEAD", "M85 89C68 90 49 97 32 109"],
    ["LIFE", "M85 89C67 95 56 116 60 145"],
    ["FATE", "M53 144C55 123 57 101 57 78"],
  ];
</script>

<svg viewBox="6 8 112 144" width={boyut} height={Math.round((boyut * 144) / 112)} fill="none" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" class={["el-cizimi", { sol }]}>
  <path d={EL} class="el" />
  {#if vurgu === "MOUNT"}<ellipse cx="78" cy="113" rx="11.5" ry="18" transform="rotate(24 78 113)" class="tepe" />{/if}
  {#each CIZGILER as [ad, yol], i (ad)}
    <path d={yol} class={["cizgi", { parlak: vurgu === ad, sonuk: !!vurgu && vurgu !== ad, cizil }]} style:--sira={i} pathLength="100" />
  {/each}
  {#if vurgu === "FINGERS"}<path d={PARMAKLAR} class="cizgi parlak" pathLength="100" />{/if}
  {#if vurgu === "THUMB"}<path d={BASPARMAK} class="cizgi parlak" pathLength="100" />{/if}
</svg>

<style>
.el-cizimi {
  display: block;
  flex: none;
  overflow: visible;
}

.sol {
  transform: scaleX(-1);
}

.el {
  fill: var(--el-dolgu, var(--keten));
  stroke: var(--el-sinir, var(--sinir));
  stroke-width: 1.6;
}

.cizgi {
  stroke: var(--el-cizgi, var(--soluk));
  stroke-width: 1.7;
}

.cizgi.sonuk {
  opacity: 0.55;
}

.cizgi.parlak {
  stroke: var(--el-vurgu, var(--vurgu-yazi));
  stroke-width: 3.4;
  stroke-dasharray: 100;
  animation: ciz 1.1s ease-out;
}

.cizgi.cizil:not(.parlak) {
  stroke-dasharray: 100;
  animation: ciz 620ms ease-out calc(260ms + var(--sira) * 300ms) backwards;
}

.tepe {
  fill: var(--el-vurgu, var(--vurgu-yazi));
  opacity: 0.32;
  animation: belir 0.9s ease-out;
}

@keyframes ciz {
  from {
    stroke-dashoffset: 100;
  }
}

@keyframes belir {
  from {
    opacity: 0;
  }
}

@media (prefers-reduced-motion: reduce) {
  .cizgi.parlak,
  .cizgi.cizil:not(.parlak),
  .tepe {
    animation: none;
  }
}
</style>

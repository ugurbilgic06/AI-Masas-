<script lang="ts">
  // I Ching altıgramı: çizgiler aşağıdan yukarı kurulur. 6 ve 9 değişen çizgilerdir (işaretli). vurgu: rehberin o an anlattığı
  // çizgi (1 en altta) parlar, ötekiler geri çekilir.
  import { t } from "../../dil/dil";
  import type { Cizgi } from "../../okuma/iching";

  let { cizgiler, genislik = 120, vurgu = null, kur = false }: { cizgiler: Cizgi[]; genislik?: number; vurgu?: number | null; /** İlk açılışta çizgiler alttan üste tek tek konur. */ kur?: boolean } = $props();

  // Altı yuva: henüz atılmamış çizgiler soluk görünür.
  const yuvalar = $derived(Array.from({ length: 6 }, (_, i) => ({ sira: i + 1, c: cizgiler[i] ?? null })).reverse());
  const aciklama = $derived(
    cizgiler.length
      ? t("Hexagram lines from the bottom: {0}", cizgiler.map((c) => (c === 7 || c === 9 ? t("yang") : t("yin")) + (c === 6 || c === 9 ? ` (${t("changing")})` : "")).join(", "))
      : t("No lines yet"),
  );
</script>

<svg width={genislik} height={genislik * 0.92} viewBox="0 0 100 92" role="img" aria-label={aciklama}>
  {#each yuvalar as { sira, c }, i (sira)}
    {const y = $derived(6 + i * 15)}
    <g class={{ sonuk: vurgu != null && vurgu !== sira, kur }} style:--sira={sira}>
      {#if c === null}
        <rect x="6" {y} width="88" height="8" rx="2" class="bos" />
      {:else if c === 7 || c === 9}
        <rect x="6" {y} width="88" height="8" rx="2" class="cizgi" />
      {:else}
        <rect x="6" {y} width="38" height="8" rx="2" class="cizgi" />
        <rect x="56" {y} width="38" height="8" rx="2" class="cizgi" />
      {/if}
      {#if c === 9}
        <circle cx="50" cy={y + 4} r="5.5" class="degisen" />
      {:else if c === 6}
        <path d={`M45.5 ${y - 0.5}l9 9M54.5 ${y - 0.5}l-9 9`} class="degisen-x" />
      {/if}
    </g>
  {/each}
</svg>

<style>
g {
  transition: opacity 0.4s ease;
}

.sonuk {
  opacity: 0.3;
}

/* Altı çizgi 500 ms içinde kurulur. */
.kur {
  transform-box: fill-box;
  transform-origin: 50% 50%;
  animation: konur 220ms var(--egri) calc((var(--sira) - 1) * 55ms) backwards;
}

@keyframes konur {
  from {
    opacity: 0;
    transform: translateY(-9px) scaleX(0.5);
  }
}

@media (prefers-reduced-motion: reduce) {
  .kur {
    animation: none;
  }
}

.bos {
  fill: none;
  stroke: var(--sinir);
  stroke-width: 1.4;
  stroke-dasharray: 3 3;
}

.cizgi {
  fill: var(--altigram-cizgi, var(--vurgu-yazi));
}

.degisen {
  fill: var(--altigram-zemin, var(--kagit));
  stroke: var(--altigram-degisen, var(--vurgu-yazi));
  stroke-width: 2;
}

.degisen-x {
  fill: none;
  stroke: var(--altigram-degisen, var(--vurgu-yazi));
  stroke-width: 2.6;
  stroke-linecap: round;
}
</style>

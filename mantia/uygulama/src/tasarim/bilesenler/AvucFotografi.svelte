<script lang="ts">
  // El falında rehberin baktığı fotoğraf: canlı görüntünün tam üstünde, aynı kırpmayla durur (görüntü donmuş gibi).
  // Rehber bakarken üstünden bir ışık geçer; bir çizgiyi anlatırken o çizginin çevresi aydınlanır. Çizginin yeri
  // yaklaşık bilinir (birkaç nokta), bu yüzden ince bir çizgi değil yumuşak bir ışık gösterilir.
  import { t } from "../../dil/dil";

  let {
    foto,
    ayna = false,
    taraniyor = false,
    iz = null,
  }: { /** JPEG (base64). */ foto: string; ayna?: boolean; taraniyor?: boolean; /** Anlatılan çizginin noktaları: [x, y], fotoğrafın binde biri. */ iz?: [number, number][] | null } = $props();

  let g = $state(0);
  let y = $state(0);

  const yol = $derived.by(() => {
    if (!iz || iz.length < 2 || !g) return "";
    const n = iz.map(([a, b]) => [(a / 1000) * g, (b / 1000) * y]);
    const f = (x: number) => x.toFixed(1);
    const [p, son] = [n[0], n[n.length - 1]];
    if (n.length === 2) return `M${f(p[0])} ${f(p[1])}L${f(son[0])} ${f(son[1])}`;
    // Üç noktadan geçen yumuşak eğri: orta nokta eğrinin tam ortasına düşer.
    const o = n[Math.floor(n.length / 2)];
    return `M${f(p[0])} ${f(p[1])}Q${f(2 * o[0] - (p[0] + son[0]) / 2)} ${f(2 * o[1] - (p[1] + son[1]) / 2)} ${f(son[0])} ${f(son[1])}`;
  });

  function yuklendi(e: Event) {
    const r = e.currentTarget as HTMLImageElement;
    [g, y] = [r.naturalWidth, r.naturalHeight];
  }
</script>

<div class={["avuc", { ayna }]}>
  <img src={`data:image/jpeg;base64,${foto}`} alt={t("Your palm photo")} onload={yuklendi} />
  {#if yol}
    {#key yol}
      <svg viewBox={`0 0 ${g} ${y}`} preserveAspectRatio="xMidYMid slice" fill="none" stroke-linecap="round" aria-hidden="true">
        <path d={yol} class="hale" stroke-width={Math.min(g, y) * 0.17} pathLength="100" />
        <path d={yol} class="oz" stroke-width={Math.min(g, y) * 0.05} pathLength="100" />
      </svg>
    {/key}
  {/if}
  {#if taraniyor}<span class="tarama"></span>{/if}
</div>

<style>
.avuc,
img,
svg,
.tarama {
  position: absolute;
  inset: 0;
  width: 100%;
  max-width: none;
  height: 100%;
}

.avuc {
  overflow: hidden;
}

.ayna {
  transform: scaleX(-1);
}

img {
  object-fit: cover;
  object-position: center;
}

svg {
  filter: blur(11px);
  mix-blend-mode: soft-light;
}

path {
  stroke: var(--flas);
  stroke-dasharray: 100;
  animation: ciz 1.6s ease-out both;
}

.hale {
  opacity: 0.75;
}

.tarama {
  background: var(--tarama);
  background-repeat: no-repeat;
  background-size: 100% 24%;
  animation: tara 2.8s ease-in-out infinite alternate;
}

@keyframes ciz {
  from {
    stroke-dashoffset: 100;
  }

  to {
    stroke-dashoffset: 0;
  }
}

@keyframes tara {
  from {
    background-position: 0 6%;
  }

  to {
    background-position: 0 88%;
  }
}

@media (prefers-reduced-motion: reduce) {
  path {
    animation: none;
  }

  .tarama {
    display: none;
  }
}
</style>

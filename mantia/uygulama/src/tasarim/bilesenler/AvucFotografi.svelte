<script lang="ts">
  // El falında rehberin baktığı fotoğraf: canlı görüntünün tam üstünde, aynı kırpmayla durur (görüntü donmuş gibi).
  // Rehber bakarken üstünden bir ışık geçer; bir çizgiyi anlatırken fotoğraf loşlaşır, o çizginin bölgesi aydınlık kalır.
  // Çizginin yeri yaklaşık bilinir, bu yüzden ince bir çizgi değil, kenarı yumuşak bir ışık gösterilir.
  import { prefersReducedMotion } from "svelte/motion";
  import { fade } from "svelte/transition";
  import { t } from "../../dil/dil";

  let {
    foto,
    ayna = false,
    taraniyor = false,
    iz = null,
  }: { /** JPEG (base64). */ foto: string; ayna?: boolean; taraniyor?: boolean; /** Anlatılan çizginin noktaları: [x, y], fotoğrafın binde biri. */ iz?: [number, number][] | null } = $props();

  let g = $state(0);
  let y = $state(0);
  const gecis = $derived(prefersReducedMotion.current ? 0 : 700);

  /** Işık tuvalinin kısa kenarı: kenarlar yumuşak olduğundan küçük tuval yeter. */
  const EN = 270;
  const ADIM = 20;

  /** Loş yüzey çizer; ışık, genişten dara inen darbelerle silinerek açılır (Safari'de tuval bulanıklığı yok). */
  const los = (n: [number, number][]) => (tuval: HTMLCanvasElement) => {
    const c = tuval.getContext("2d");
    if (!c) return;
    const o = EN / Math.min(g, y);
    tuval.width = Math.round(g * o);
    tuval.height = Math.round(y * o);
    const p = n.map(([a, b]) => [(a / 1000) * tuval.width, (b / 1000) * tuval.height]);
    const [ilk, son] = [p[0], p[p.length - 1]];
    const duz = [(ilk[0] + son[0]) / 2, (ilk[1] + son[1]) / 2];
    const orta = p.length > 2 ? p[p.length >> 1] : duz;
    c.fillStyle = getComputedStyle(tuval).color;
    c.fillRect(0, 0, tuval.width, tuval.height);
    c.globalCompositeOperation = "destination-out";
    c.lineCap = "round";
    c.beginPath();
    c.moveTo(ilk[0], ilk[1]);
    // Eğri orta noktadan geçer.
    c.quadraticCurveTo(2 * orta[0] - duz[0], 2 * orta[1] - duz[1], son[0], son[1]);
    let kalan = 1;
    for (let i = 1; i <= ADIM; i++) {
      const x = i / ADIM;
      const hedef = 1 - x * x * (3 - 2 * x);
      c.globalAlpha = 1 - hedef / kalan;
      c.lineWidth = EN * (0.34 - 0.27 * x);
      c.stroke();
      kalan = hedef;
    }
  };

  function yuklendi(e: Event) {
    const r = e.currentTarget as HTMLImageElement;
    [g, y] = [r.naturalWidth, r.naturalHeight];
  }
</script>

<div class={["avuc", { ayna }]}>
  <img src={`data:image/jpeg;base64,${foto}`} alt={t("Your palm photo")} onload={yuklendi} />
  {#if g && iz && iz.length > 1}
    {#key iz}
      <canvas {@attach los(iz)} transition:fade={{ duration: gecis }} aria-hidden="true"></canvas>
    {/key}
  {/if}
  {#if taraniyor}<span class="tarama"></span>{/if}
</div>

<style>
.avuc,
img,
canvas,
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

img,
canvas {
  object-fit: cover;
  object-position: center;
}

canvas {
  color: var(--los);
}

.tarama {
  background: var(--tarama);
  background-repeat: no-repeat;
  background-size: 100% 24%;
  animation: tara 2.8s ease-in-out infinite alternate;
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
  .tarama {
    display: none;
  }
}
</style>

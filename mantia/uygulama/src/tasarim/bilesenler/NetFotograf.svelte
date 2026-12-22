<script lang="ts">
  // Rehberin baktığı net fotoğraf (avuç, fincan): canlı görüntünün tam üstünde, aynı kırpmayla durur (görüntü donmuş gibi).
  // Rehber bakarken üstünden bir ışık geçer; bir çizgiyi ya da şekli anlatırken fotoğraf loşlaşır, orası aydınlık kalır.
  // Yer yaklaşık bilinir, bu yüzden ince bir çizgi değil, kenarı yumuşak bir ışık gösterilir.
  import { prefersReducedMotion } from "svelte/motion";
  import { fade } from "svelte/transition";
  import type { FotoYeri } from "../../okuma/motor.svelte";

  let {
    foto,
    aciklama,
    ayna = false,
    taraniyor = false,
    yer = null,
  }: { /** JPEG (base64). */ foto: string; aciklama: string; ayna?: boolean; taraniyor?: boolean; yer?: FotoYeri | null } = $props();

  let g = $state(0);
  let y = $state(0);
  const gecis = $derived(prefersReducedMotion.current ? 0 : 700);

  /** Işık tuvalinin kısa kenarı: kenarlar yumuşak olduğundan küçük tuval yeter. */
  const EN = 270;
  const ADIM = 20;

  /** Çizgi boyunca, genişten dara inen darbeler; eğri orta noktadan geçer. */
  function cizgiBoyunca(c: CanvasRenderingContext2D, p: number[][]): (x: number) => void {
    const [ilk, son] = [p[0], p[p.length - 1]];
    const duz = [(ilk[0] + son[0]) / 2, (ilk[1] + son[1]) / 2];
    const orta = p.length > 2 ? p[p.length >> 1] : duz;
    c.lineCap = "round";
    c.beginPath();
    c.moveTo(ilk[0], ilk[1]);
    c.quadraticCurveTo(2 * orta[0] - duz[0], 2 * orta[1] - duz[1], son[0], son[1]);
    return (x) => {
      c.lineWidth = EN * (0.34 - 0.27 * x);
      c.stroke();
    };
  }

  /** Şeklin çevresinde, büyükten küçüğe inen elipsler; en içteki şekli bütünüyle açık bırakır. */
  function seklinCevresi(c: CanvasRenderingContext2D, [x1, y1, x2, y2]: number[]): (x: number) => void {
    const ic = (kenar: number) => Math.max(EN * 0.05, (kenar / 2) * 1.2);
    const [rx, ry] = [ic(x2 - x1), ic(y2 - y1)];
    return (x) => {
      const pay = EN * 0.13 * (1 - x);
      c.beginPath();
      c.ellipse((x1 + x2) / 2, (y1 + y2) / 2, rx + pay, ry + pay, 0, 0, 2 * Math.PI);
      c.fill();
    };
  }

  /** Loş yüzey çizer; ışık adım adım silinerek açılır (Safari'de tuval bulanıklığı yok). */
  const los = (yer: FotoYeri) => (tuval: HTMLCanvasElement) => {
    const c = tuval.getContext("2d");
    if (!c) return;
    const o = EN / Math.min(g, y);
    const [en, boy] = [Math.round(g * o), Math.round(y * o)];
    tuval.width = en;
    tuval.height = boy;
    c.fillStyle = getComputedStyle(tuval).color;
    c.fillRect(0, 0, en, boy);
    c.globalCompositeOperation = "destination-out";
    const sil =
      "iz" in yer
        ? cizgiBoyunca(c, yer.iz.map(([a, b]) => [(a / 1000) * en, (b / 1000) * boy]))
        : seklinCevresi(c, yer.kutu.map((k, i) => (k / 1000) * (i % 2 ? boy : en)));
    let kalan = 1;
    for (let i = 1; i <= ADIM; i++) {
      const x = i / ADIM;
      const hedef = 1 - x * x * (3 - 2 * x);
      c.globalAlpha = 1 - hedef / kalan;
      sil(x);
      kalan = hedef;
    }
  };

  function yuklendi(e: Event) {
    const r = e.currentTarget as HTMLImageElement;
    [g, y] = [r.naturalWidth, r.naturalHeight];
  }
</script>

<div class={["foto", { ayna }]}>
  <img src={`data:image/jpeg;base64,${foto}`} alt={aciklama} onload={yuklendi} />
  {#if g && yer}
    {#key yer}
      <canvas {@attach los(yer)} transition:fade={{ duration: gecis }} aria-hidden="true"></canvas>
    {/key}
  {/if}
  {#if taraniyor}<span class="tarama"></span>{/if}
</div>

<style>
.foto,
img,
canvas,
.tarama {
  position: absolute;
  inset: 0;
  width: 100%;
  max-width: none;
  height: 100%;
}

.foto {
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

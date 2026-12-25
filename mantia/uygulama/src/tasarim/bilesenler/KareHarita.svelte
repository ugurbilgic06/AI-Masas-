<script lang="ts">
  // Vedik kare harita (Kuzey Hindistan biçimi): zerdeçal kâğıdına kırmızı mürekkeple çizilmiş on iki ev. İlk ev üstteki
  // karedir, ötekiler saat yönünün tersine sıralanır. Eve dokununca seçilir.
  import type { Isaret } from "../../gok/temel";
  import { ISARET_SEMBOL } from "../../gok/temel";

  let { evler, secili, sec, etiket }: { evler: { isaret: Isaret; glifler: string[] }[]; secili: number; sec: (i: number) => void; etiket: (i: number) => string } = $props();

  // Köşeler, kenar ortaları ve çaprazların kesiştiği yerler (200×200).
  const EV: { yol: string; x: number; y: number; bx: number; by: number }[] = [
    { yol: "100,0 150,50 100,100 50,50", x: 100, y: 54, bx: 100, by: 17 },
    { yol: "0,0 100,0 50,50", x: 50, y: 28, bx: 50, by: 9 },
    { yol: "0,0 50,50 0,100", x: 27, y: 50, bx: 8.5, by: 50 },
    { yol: "0,100 50,50 100,100 50,150", x: 54, y: 100, bx: 16, by: 100 },
    { yol: "0,100 50,150 0,200", x: 27, y: 150, bx: 8.5, by: 150 },
    { yol: "0,200 50,150 100,200", x: 50, y: 172, bx: 50, by: 191 },
    { yol: "100,200 50,150 100,100 150,150", x: 100, y: 146, bx: 100, by: 184 },
    { yol: "100,200 150,150 200,200", x: 150, y: 172, bx: 150, by: 191 },
    { yol: "200,200 150,150 200,100", x: 173, y: 150, bx: 191.5, by: 150 },
    { yol: "200,100 150,150 100,100 150,50", x: 146, y: 100, bx: 184, by: 100 },
    { yol: "200,100 150,50 200,0", x: 173, y: 50, bx: 191.5, by: 50 },
    { yol: "200,0 150,50 100,0", x: 150, y: 28, bx: 150, by: 9 },
  ];
  /** Evdeki gezegenler en çok üçü yan yana, evin ortasında. */
  function yerler(i: number, n: number) {
    const dar = [2, 4, 8, 10].includes(i);
    const sutun = dar ? (n > 3 ? 2 : 1) : n > 4 ? 3 : Math.min(n, 2);
    const satir = Math.ceil(n / sutun);
    return Array.from({ length: n }, (_, s) => {
      const r = Math.floor(s / sutun);
      const eni = r === satir - 1 ? n - r * sutun : sutun;
      return { x: EV[i].x + ((s % sutun) - (eni - 1) / 2) * 17, y: EV[i].y + (r - (satir - 1) / 2) * 17 };
    });
  }
  const tus = (e: KeyboardEvent, i: number) => {
    if (e.key !== "Enter" && e.key !== " ") return;
    e.preventDefault();
    sec(i);
  };
</script>

<div class="kagit">
  <svg viewBox="0 0 200 200" role="group">
    {#each evler as e, i (i)}
      <g role="button" tabindex="0" aria-pressed={secili === i} aria-label={etiket(i)} class={["ev", { on: secili === i }]} onclick={() => sec(i)} onkeydown={(o) => tus(o, i)}>
        <polygon points={EV[i].yol} />
        <text x={EV[i].bx} y={EV[i].by} class="isaret burc" text-anchor="middle" dominant-baseline="central">{ISARET_SEMBOL[e.isaret]}</text>
        {#each yerler(i, e.glifler.length) as y, n (n)}
          <text x={y.x} y={y.y} class="isaret gezegen" style:animation-delay={`${160 + i * 30}ms`} text-anchor="middle" dominant-baseline="central">{e.glifler[n]}</text>
        {/each}
      </g>
    {/each}
    <path d="M0 0H200V200H0ZM0 0L200 200M200 0L0 200M100 0L200 100L100 200L0 100Z" class="cizim" />
    {#each [[50, 50], [150, 50], [150, 150], [50, 150], [100, 100]] as [x, y] (`${x}-${y}`)}<circle cx={x} cy={y} r="2.6" class="nokta" />{/each}
    <rect x="-4.5" y="-4.5" width="209" height="209" class="cerceve" />
  </svg>
</div>

<style>
.kagit {
  max-width: 26rem;
  margin-inline: auto;
  padding: 5.5%;
  border-radius: 2px;
  background: var(--zerdecal);
  box-shadow: var(--kart-golge);
  direction: ltr;
}

svg {
  width: 100%;
  height: auto;
  overflow: visible;
}

.cizim {
  fill: none;
  stroke: var(--zerdecal-cizgi);
  stroke-width: 1.5;
  stroke-linejoin: round;
  pointer-events: none;
}

.cerceve {
  fill: none;
  stroke: var(--zerdecal-cizgi);
  stroke-width: 0.5;
  pointer-events: none;
}

.nokta {
  fill: var(--zerdecal-cizgi);
  pointer-events: none;
}

.ev {
  cursor: pointer;
}

.ev:focus {
  outline: none;
}

polygon {
  fill: var(--zerdecal-secili);
  opacity: 0;
  transition: opacity 220ms var(--egri);
}

.ev.on polygon {
  opacity: 0.85;
}

.ev:active polygon {
  opacity: 0.5;
}

.ev:focus-visible polygon {
  opacity: 0.85;
  stroke: var(--zerdecal-yazi);
  stroke-width: 4;
}

.burc {
  fill: var(--zerdecal-cizgi);
  font-size: 10.5px;
}

.gezegen {
  fill: var(--zerdecal-yazi);
  font-size: 17px;
  font-weight: 560;
  animation: yazilir 320ms var(--egri) backwards;
}

@keyframes yazilir {
  from {
    opacity: 0;
  }
}
</style>

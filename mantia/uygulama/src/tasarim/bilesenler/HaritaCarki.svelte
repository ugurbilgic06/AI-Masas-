<script lang="ts">
  // Doğum haritası çarkı: dışta burç halkası, içte evler (saat biliniyorsa), gezegen işaretleri ve ortada açı
  // çizgileri. Kenarı boyalı bir porselen tabaktır; iki görünümde de ve canlı sahnede aynı renklerdedir. Yükselen solda, burçlar saat yönünün tersine ilerler (geleneksel çizim). Saat bilinmiyorsa
  // Güneş burcunun başı solda durur ve ev çizilmez. vurgu: rehberin o an anlattığı noktalar parlar, ötekiler geri çekilir.
  import { t } from "../../dil/dil";
  import type { Harita } from "../../gok/harita";
  import { CISIM_SEMBOL, ISARETLER, ISARET_SEMBOL, isaretNo, norm360, RAD, type Cisim } from "../../gok/temel";
  import type { HaritaNoktasi } from "../../okuma/dayanak";

  let { harita, boyut = 340, vurgu = [] }: { harita: Harita; boyut?: number; vurgu?: HaritaNoktasi[] } = $props();

  const parlakMi = (x: HaritaNoktasi) => vurgu.includes(x);

  const R_TABAK = 109;
  const R_BOYA = 102;
  const R_DIS = 93;
  const R_BURC = 75;
  const R_GEZEGEN = 61;
  const R_ACI = 40;
  const EN_AZ_ARALIK = 10;

  const ref = $derived(harita.asc ?? isaretNo(harita.cisimler.sun.boylam) * 30);
  const nokta = (boylam: number, r: number) => {
    const a = (boylam - ref) * RAD;
    return { x: -r * Math.cos(a), y: r * Math.sin(a) };
  };
  const f = (n: number) => n.toFixed(2);

  /** Halka diliminin yolu (iki çember arası, boylam a'dan b'ye). */
  function dilim(a: number, b: number, r1: number, r2: number) {
    const p1 = nokta(a, r1);
    const p2 = nokta(b, r1);
    const p3 = nokta(b, r2);
    const p4 = nokta(a, r2);
    return `M${f(p1.x)} ${f(p1.y)} A${r1} ${r1} 0 0 0 ${f(p2.x)} ${f(p2.y)} L${f(p3.x)} ${f(p3.y)} A${r2} ${r2} 0 0 1 ${f(p4.x)} ${f(p4.y)}Z`;
  }

  const GOSTER: Cisim[] = ["sun", "moon", "mercury", "venus", "mars", "jupiter", "saturn", "uranus", "neptune", "pluto", "node"];

  // Yakın gezegenler üst üste binmesin: çizim açıları en az EN_AZ_ARALIK derece aralıkla yayılır.
  const gezegenler = $derived.by(() => {
    const l = GOSTER.map((c) => ({ c, gercek: harita.cisimler[c].boylam, ciz: norm360(harita.cisimler[c].boylam - ref) })).sort((a, b) => a.ciz - b.ciz);
    for (let tur = 0; tur < 40; tur++) {
      let degisti = false;
      for (let i = 0; i < l.length; i++) {
        const a = l[i];
        const b = l[(i + 1) % l.length];
        let fark = b.ciz - a.ciz;
        if (i === l.length - 1) fark += 360;
        if (fark < EN_AZ_ARALIK) {
          const it = (EN_AZ_ARALIK - fark) / 2 + 0.01;
          a.ciz -= it;
          b.ciz += it;
          degisti = true;
        }
      }
      if (!degisti) break;
    }
    return l.map((x) => ({ ...x, ciz: x.ciz + ref }));
  });

  const acilar = $derived(
    harita.acilar
      .filter((a) => a.tur !== "conjunction")
      .map((a) => {
        const boy = (x: Cisim | "asc" | "mc") => (x === "asc" ? harita.asc! : x === "mc" ? harita.mc! : harita.cisimler[x].boylam);
        const uyumlu = a.tur === "trine" || a.tur === "sextile";
        return { a: a.a, b: a.b, p1: nokta(boy(a.a), R_ACI), p2: nokta(boy(a.b), R_ACI), uyumlu, opak: Math.max(0.25, 1 - a.orb / 8) };
      }),
  );

  const evOrtasi = (i: number) => {
    const e = harita.evler!;
    const a = e[i];
    const b = e[(i + 1) % 12];
    return a + norm360(b - a) / 2;
  };
</script>

<svg viewBox="-110 -110 220 220" width={boyut} height={boyut} role="img" aria-label={t("Birth chart wheel")} class="cark">
  <circle r={R_TABAK} class="zemin" />
  <circle r={R_BOYA} class="boya" pathLength="288" stroke-dasharray="1.2 1.8" />
  <circle r={R_DIS + 3} class="serit" />
  {#each ISARETLER as isaret, i (isaret)}
    <path d={dilim(i * 30, i * 30 + 30, R_DIS, R_BURC)} class={["burc", i % 2 ? "tek" : "cift"]} />
    {const orta = $derived(nokta(i * 30 + 15, (R_DIS + R_BURC) / 2))}
    <text x={f(orta.x)} y={f(orta.y)} class="isaret burc-isaret" text-anchor="middle" dominant-baseline="central">{ISARET_SEMBOL[isaret]}</text>
  {/each}
  {#each { length: 36 } as _, i (i)}
    {const a = $derived(nokta(i * 10, R_BURC))}
    {const b = $derived(nokta(i * 10, R_BURC - (i % 3 === 0 ? 4 : 2)))}
    <line x1={f(a.x)} y1={f(a.y)} x2={f(b.x)} y2={f(b.y)} class="cizgi" />
  {/each}
  <circle r={R_BURC} class="halka" />
  <circle r={R_ACI} class="halka ic" />

  {#if harita.evler}
    {#each harita.evler as cusp, i (i)}
      {const a = $derived(nokta(cusp, R_BURC))}
      {const b = $derived(nokta(cusp, R_ACI))}
      <line x1={f(a.x)} y1={f(a.y)} x2={f(b.x)} y2={f(b.y)} class={["ev", { eksen: i % 3 === 0 }]} />
      {const n = $derived(nokta(evOrtasi(i), R_ACI + 5))}
      <text x={f(n.x)} y={f(n.y)} class="ev-no" text-anchor="middle" dominant-baseline="central">{i + 1}</text>
    {/each}
  {/if}
  {#if harita.asc != null && harita.mc != null}
    {const ac = $derived(nokta(harita.asc, R_BOYA))}
    {const mc = $derived(nokta(harita.mc, R_BOYA))}
    <text x={f(ac.x)} y={f(ac.y)} class={["eksen-yazi", { sonuk: vurgu.length && !parlakMi("asc") }]} text-anchor="middle" dominant-baseline="central">AC</text>
    <text x={f(mc.x)} y={f(mc.y)} class={["eksen-yazi", { sonuk: vurgu.length && !parlakMi("mc") }]} text-anchor="middle" dominant-baseline="central">MC</text>
  {/if}

  {#each acilar as a, i (i)}
    {const parlak = $derived(parlakMi(a.a) && parlakMi(a.b))}
    <line x1={f(a.p1.x)} y1={f(a.p1.y)} x2={f(a.p2.x)} y2={f(a.p2.y)} class={[a.uyumlu ? "uyumlu" : "gergin", { parlak }]} opacity={(parlak ? 1 : vurgu.length ? 0.16 : a.opak).toFixed(2)} />
  {/each}

  {#each gezegenler as g (g.c)}
    {const isaretUcu = $derived(nokta(g.gercek, R_BURC))}
    {const ic = $derived(nokta(g.gercek, R_BURC - 5))}
    {const yer = $derived(nokta(g.ciz, R_GEZEGEN))}
    {const bag = $derived(nokta(g.ciz, R_GEZEGEN + 7))}
    {#if parlakMi(g.c)}<circle cx={f(yer.x)} cy={f(yer.y)} r="8.5" class="hale" />{/if}
    <line x1={f(isaretUcu.x)} y1={f(isaretUcu.y)} x2={f(ic.x)} y2={f(ic.y)} class="gezegen-cizgi" />
    <line x1={f(ic.x)} y1={f(ic.y)} x2={f(bag.x)} y2={f(bag.y)} class="bag-cizgi" />
    <text x={f(yer.x)} y={f(yer.y)} class={["isaret", "gezegen", { isik: g.c === "sun" || g.c === "moon", parlak: parlakMi(g.c), sonuk: vurgu.length && !parlakMi(g.c) }]} text-anchor="middle" dominant-baseline="central">{CISIM_SEMBOL[g.c]}</text>
  {/each}
</svg>

<style>
.cark {
  display: block;
  width: 100%;
  max-width: 31rem;
  height: auto;
  margin-inline: auto;
  overflow: visible;
}

.zemin {
  fill: var(--porselen-ust);
  filter: var(--nesne-golge);
}

.boya {
  fill: none;
  stroke: var(--levha-cizgi);
  stroke-width: 5;
}

.serit {
  fill: none;
  stroke: var(--levha-iz);
  stroke-width: 0.8;
}

.burc.cift {
  fill: var(--porselen-alt);
}

.burc.tek {
  fill: var(--porselen-ust);
}

.burc {
  stroke: var(--levha-cizgi);
  stroke-width: 0.45;
}

.burc-isaret {
  fill: var(--levha-cizgi);
  font-size: 0.6875rem;
}

.halka {
  fill: none;
  stroke: var(--levha-cizgi);
  stroke-width: 0.7;
}

.cizgi {
  stroke: var(--levha-cizgi);
  stroke-width: 0.48;
}

.ev {
  stroke: var(--levha-cizgi);
  stroke-width: 0.4;
  opacity: 0.7;
}

.ev.eksen {
  stroke: var(--levha-yazi);
  stroke-width: 1;
  opacity: 1;
}

.ev-no {
  fill: var(--levha-cizgi);
  font-family: var(--govde);
  font-size: 0.46875rem;
  font-weight: 620;
}

.eksen-yazi {
  fill: var(--levha-yazi);
  font-family: var(--govde);
  font-size: 0.53125rem;
  font-weight: 760;
  paint-order: stroke fill;
  stroke: var(--porselen-ust);
  stroke-width: 6;
  stroke-linejoin: round;
}

.uyumlu {
  stroke: var(--levha-cizgi);
  stroke-width: 0.9;
}

.gergin {
  stroke: var(--levha-iz);
  stroke-width: 0.9;
  stroke-dasharray: 2.5 1.2;
}

.gezegen-cizgi {
  stroke: var(--levha-yazi);
  stroke-width: 0.95;
}

.bag-cizgi {
  stroke: var(--levha-yazi);
  stroke-width: 0.35;
  opacity: 0.6;
}

.gezegen {
  fill: var(--levha-yazi);
  font-size: 0.75rem;
  paint-order: stroke fill;
  stroke: var(--porselen-ust);
  stroke-width: 1.35;
  stroke-linejoin: round;
}

.gezegen.isik {
  fill: var(--levha-iz);
}

.gezegen,
.eksen-yazi {
  transition: opacity 0.4s ease;
}

.gezegen.sonuk {
  opacity: 0.42;
}

/* Yalnız harf solar, altındaki kenar boyası yazının içinden görünmez. */
.eksen-yazi.sonuk {
  fill-opacity: 0.42;
}

.gezegen.parlak {
  fill: var(--porselen-ust);
  font-size: 0.8125rem;
  stroke: none;
}

.hale {
  fill: var(--levha-iz);
  animation: hale 0.6s ease-out;
}

.uyumlu.parlak,
.gergin.parlak {
  stroke-width: 1.5;
}

@keyframes hale {
  from {
    opacity: 0;
  }
}

@media (prefers-reduced-motion: reduce) {
  .hale {
    animation: none;
  }
}
</style>

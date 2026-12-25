<script lang="ts">
  // Doğum haritası çarkı: pirinç bir usturlap. Dışta derece halkası, üstünde kabarık burç halkası, ortada mine çanak
  // (evler ve açı telleri), gezegenler çanağa konmuş sedef boncuklardır. İki görünümde de ve canlı sahnede aynı
  // renklerdedir. Yükselen solda, burçlar saat yönünün tersine ilerler (geleneksel çizim); saat bilinmiyorsa Güneş
  // burcunun başı solda durur ve ev çizilmez.
  // vurgu: rehberin o an anlattığı noktalar parlar, ötekiler geri çekilir. sec verilirse çark dokunulur: seçilen
  // boncuğun çevresine halka gelir (büyümez, komşusunu örtmez), burcu, evi ve açıları aydınlanır.
  import { t } from "../../dil/dil";
  import { isaretAdi } from "../../cekirdek/uygulama.svelte";
  import type { Harita } from "../../gok/harita";
  import { CISIMLER, CISIM_SEMBOL, ISARETLER, ISARET_SEMBOL, isaretBul, isaretNo, norm360, RAD, type Cisim } from "../../gok/temel";
  import { cisimAdi } from "../../icerik/anlamlar";
  import type { HaritaNoktasi } from "../../okuma/dayanak";

  let {
    harita,
    vurgu = [],
    secili = null,
    sec,
  }: { harita: Harita; vurgu?: HaritaNoktasi[]; secili?: HaritaNoktasi | null; sec?: (x: HaritaNoktasi) => void } = $props();

  const parlakMi = (x: HaritaNoktasi) => (sec ? secili === x : vurgu.includes(x));

  const R_DIS = 93;
  const R_BURC = 73;
  const R_GEZEGEN = 58.5;
  const R_ACI = 40;
  const R_EKSEN = 101.5;
  const EN_AZ_ARALIK = 20;

  const ref = $derived(harita.asc ?? isaretNo(harita.cisimler.sun.boylam) * 30);
  const nokta = (boylam: number, r: number) => {
    const a = (boylam - ref) * RAD;
    return { x: -r * Math.cos(a), y: r * Math.sin(a) };
  };
  const f = (n: number) => n.toFixed(2);
  const yuzde = (n: number) => `${(50 + n / 2.2).toFixed(2)}%`;

  /** Halka diliminin yolu (iki çember arası, boylam a'dan b'ye). */
  function dilim(a: number, b: number, r1: number, r2: number) {
    const p1 = nokta(a, r1);
    const p2 = nokta(b, r1);
    const p3 = nokta(b, r2);
    const p4 = nokta(a, r2);
    return `M${f(p1.x)} ${f(p1.y)} A${r1} ${r1} 0 0 0 ${f(p2.x)} ${f(p2.y)} L${f(p3.x)} ${f(p3.y)} A${r2} ${r2} 0 0 1 ${f(p4.x)} ${f(p4.y)}Z`;
  }

  // Yakın boncuklar üst üste binmesin: çizim açıları en az EN_AZ_ARALIK derece aralıkla yayılır.
  const gezegenler = $derived.by(() => {
    const l = CISIMLER.filter((c) => sec || c !== "lilith")
      .map((c) => ({ c: c as Cisim, gercek: harita.cisimler[c].boylam, ciz: norm360(harita.cisimler[c].boylam - ref) }))
      .sort((a, b) => a.ciz - b.ciz);
    for (let tur = 0; tur < 240; tur++) {
      let degisti = false;
      for (let i = 0; i < l.length; i++) {
        const a = l[i];
        const b = l[(i + 1) % l.length];
        let fark = b.ciz - a.ciz;
        if (i === l.length - 1) fark += 360;
        if (fark < EN_AZ_ARALIK - 0.01) {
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

  const boy = (x: HaritaNoktasi) => (x === "asc" ? harita.asc : x === "mc" ? harita.mc : harita.cisimler[x].boylam) ?? 0;

  const acilar = $derived(
    harita.acilar
      .filter((a) => a.tur !== "conjunction")
      .map((a) => ({
        a: a.a,
        b: a.b,
        p1: nokta(boy(a.a), R_ACI),
        p2: nokta(boy(a.b), R_ACI),
        uyumlu: a.tur === "trine" || a.tur === "sextile",
        opak: Math.max(0.22, 0.85 - a.orb / 8),
      })),
  );
  const aciParlak = (a: HaritaNoktasi, b: HaritaNoktasi) => (sec ? secili === a || secili === b : parlakMi(a) && parlakMi(b));
  const geriCekil = $derived(sec ? secili != null : vurgu.length > 0);

  const evOrtasi = (i: number) => {
    const e = harita.evler!;
    return e[i] + norm360(e[(i + 1) % 12] - e[i]) / 2;
  };

  // Seçilenin burcu ve evi.
  const seciliBurc = $derived(sec && secili ? isaretNo(boy(secili)) : -1);
  const seciliEv = $derived(sec && secili && secili !== "asc" && secili !== "mc" && harita.evler ? (harita.cisimler[secili].ev ?? 0) - 1 : -1);

  const eksenler = $derived(harita.asc != null && harita.mc != null ? ([["asc", harita.asc, "AC"], ["mc", harita.mc, "MC"]] as const) : []);

  /** Boncuklar parmaktan küçüktür: dokunulan yere en yakın olan seçilir. Klavye ve ekran okuyucu düğmenin kendisini seçer. */
  function dokun(e: MouseEvent) {
    if (!sec) return;
    const kap = e.currentTarget as HTMLElement;
    const dugmeler = [...kap.querySelectorAll<HTMLElement>("[data-nokta]")];
    let en: HTMLElement | null = null;
    if (e.detail === 0) en = (e.target as Element).closest<HTMLElement>("[data-nokta]");
    else {
      let uzak = 34;
      for (const d of dugmeler) {
        const r = d.getBoundingClientRect();
        const m = Math.hypot(e.clientX - r.x - r.width / 2, e.clientY - r.y - r.height / 2);
        if (m < uzak) [uzak, en] = [m, d];
      }
    }
    if (en) sec(en.dataset.nokta as HaritaNoktasi);
  }
  const etiket = (x: HaritaNoktasi) => `${cisimAdi(x)} ${t("in {0}", isaretAdi(isaretBul(boy(x))))}`;
</script>

{#snippet boncuk(x: HaritaNoktasi, glif: string)}
  <span class={["boncuk", { eksen: x === "asc" || x === "mc", altin: x === "sun", parlak: parlakMi(x), sonuk: !sec && vurgu.length > 0 && !parlakMi(x) }]}><span class="isaret">{glif}</span></span>
{/snippet}

<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
<div class={["cark", { dokunulur: !!sec }]} role={sec ? "group" : "img"} aria-label={t("Birth chart wheel")} onclick={sec ? dokun : undefined}>
  <div class="yuz">
    {#if sec}
      <!-- Askı: usturlap buradan tutulur. -->
      <svg class="kulp" viewBox="0 0 60 34" aria-hidden="true">
        <path d="M14 34C15 25 22 24 24 18H36C38 24 45 25 46 34Z" class="kulp-dip" />
        <circle cx="30" cy="11" r="7.6" class="kulp-golge" />
        <circle cx="30" cy="10" r="7.6" class="kulp-halka" />
        <circle cx="30" cy="9.4" r="7.9" class="kulp-isik" />
      </svg>
    {/if}
    <span class="levha"></span>
    <svg class="kat derece" viewBox="-110 -110 220 220" aria-hidden="true">
      <circle r="106.5" class="kazi" />
      <circle r="95.4" class="kazi" />
      {#each { length: 72 } as _, i (i)}
        {const a = $derived(nokta(i * 5, 95.4))}
        {const b = $derived(nokta(i * 5, i % 6 === 0 ? 106.5 : i % 2 === 0 ? 101.5 : 98.6))}
        <line x1={f(a.x)} y1={f(a.y)} x2={f(b.x)} y2={f(b.y)} class="kazi" />
      {/each}
    </svg>
    <span class="halka"></span>
    <svg class="kat burclar" viewBox="-110 -110 220 220" aria-hidden="true">
      {#each ISARETLER as isaret, i (isaret)}
        {const orta = $derived(nokta(i * 30 + 15, (R_DIS + R_BURC) / 2))}
        {const a = $derived(nokta(i * 30, R_DIS))}
        {const b = $derived(nokta(i * 30, R_BURC))}
        <path d={dilim(i * 30, i * 30 + 30, R_DIS - 0.8, R_BURC + 0.6)} class={["dilim", { acik: seciliBurc === i }]} />
        <line x1={f(a.x + 0.5)} y1={f(a.y + 0.5)} x2={f(b.x + 0.5)} y2={f(b.y + 0.5)} class="kazi-isik" />
        <line x1={f(a.x)} y1={f(a.y)} x2={f(b.x)} y2={f(b.y)} class="kazi" />
        <text x={f(orta.x + 0.35)} y={f(orta.y + 0.75)} class="isaret burc isik" text-anchor="middle" dominant-baseline="central">{ISARET_SEMBOL[isaret]}</text>
        <text x={f(orta.x)} y={f(orta.y)} class="isaret burc" text-anchor="middle" dominant-baseline="central">{ISARET_SEMBOL[isaret]}</text>
      {/each}
    </svg>
    <span class="canak"></span>
    <svg class="kat ic" viewBox="-110 -110 220 220" aria-hidden="true">
      {#if seciliEv >= 0 && harita.evler}
        <path d={dilim(harita.evler[seciliEv], harita.evler[(seciliEv + 1) % 12], R_BURC - 0.8, R_ACI)} class="ev-acik" />
      {/if}
      <circle r={R_ACI} class="ic-halka" />
      {#if harita.evler}
        {#each harita.evler as cusp, i (i)}
          {const a = $derived(nokta(cusp, R_BURC))}
          {const b = $derived(nokta(cusp, R_ACI))}
          <line x1={f(a.x)} y1={f(a.y)} x2={f(b.x)} y2={f(b.y)} class={["ev", { eksen: i % 3 === 0 }]} />
          {const n = $derived(nokta(evOrtasi(i), R_ACI + 5))}
          <text x={f(n.x)} y={f(n.y)} class={["ev-no", { kose: i % 3 === 0, acik: seciliEv === i }]} text-anchor="middle" dominant-baseline="central">{i + 1}</text>
        {/each}
      {/if}
      {#each acilar as a, i (i)}
        {const parlak = $derived(aciParlak(a.a, a.b))}
        <line x1={f(a.p1.x)} y1={f(a.p1.y)} x2={f(a.p2.x)} y2={f(a.p2.y)} class={["tel", a.uyumlu ? "uyumlu" : "gergin", { parlak }]} opacity={(parlak ? 1 : geriCekil ? 0.16 : a.opak).toFixed(2)} />
      {/each}
      {#each gezegenler as g (g.c)}
        {const uc = $derived(nokta(g.gercek, R_BURC))}
        {const ic = $derived(nokta(g.gercek, R_BURC - 3))}
        {const bag = $derived(nokta(g.ciz, R_GEZEGEN + 6))}
        <path d={`M${f(uc.x)} ${f(uc.y)}L${f(ic.x)} ${f(ic.y)}L${f(bag.x)} ${f(bag.y)}`} class={["igne", { parlak: parlakMi(g.c) }]} />
        <circle cx={f(uc.x)} cy={f(uc.y)} r={parlakMi(g.c) ? 1.7 : 1.1} class="derecesi" />
      {/each}
      <circle r="2.6" class="mil" />
    </svg>
    {#each eksenler as [id, b, ad] (id)}
      {const y = $derived(nokta(b, R_EKSEN))}
      {#if sec}
        <button type="button" class="yer" style:left={yuzde(y.x)} style:top={yuzde(y.y)} data-nokta={id} aria-label={etiket(id)} aria-pressed={secili === id}>{@render boncuk(id, ad)}</button>
      {:else}
        <span class="yer" style:left={yuzde(y.x)} style:top={yuzde(y.y)}>{@render boncuk(id, ad)}</span>
      {/if}
    {/each}
    {#each gezegenler as g, i (g.c)}
      {const y = $derived(nokta(g.ciz, R_GEZEGEN))}
      {#if sec}
        <button type="button" class={["yer", "konan", { on: secili === g.c }]} style:left={yuzde(y.x)} style:top={yuzde(y.y)} style:animation-delay={`${180 + i * 26}ms`} data-nokta={g.c} aria-label={etiket(g.c)} aria-pressed={secili === g.c}>{@render boncuk(g.c, CISIM_SEMBOL[g.c])}</button>
      {:else}
        <span class="yer konan" style:left={yuzde(y.x)} style:top={yuzde(y.y)} style:animation-delay={`${180 + i * 26}ms`}>{@render boncuk(g.c, CISIM_SEMBOL[g.c])}</span>
      {/if}
    {/each}
  </div>
</div>

<style>
.cark {
  width: 100%;
  max-width: 31rem;
  margin-inline: auto;
}

.cark.dokunulur {
  padding-top: 7.5%;
}

.yuz {
  position: relative;
  aspect-ratio: 1;
  container-type: inline-size;
  /* Çark yönlü bir çizimdir: sağdan sola dillerde de aynı durur. */
  direction: ltr;
}

.kat,
.levha,
.halka,
.canak {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  border-radius: 50%;
}

.kat {
  overflow: visible;
}

.levha {
  background: var(--pirinc-levha);
  box-shadow: var(--pirinc-golge);
}

.halka {
  inset: 7.72%;
  width: auto;
  height: auto;
  background: var(--pirinc-halka);
  box-shadow: var(--pirinc-kabarik);
}

.canak {
  inset: 16.82%;
  width: auto;
  height: auto;
  background: var(--mine);
  box-shadow: var(--mine-golge);
}

.kulp {
  position: absolute;
  bottom: 98.6%;
  left: 42%;
  width: 16%;
  overflow: visible;
}

.kulp-dip {
  fill: var(--pirinc);
  stroke: var(--pirinc-koyu);
  stroke-width: 0.6;
}

.kulp-halka,
.kulp-golge,
.kulp-isik {
  fill: none;
  stroke: var(--pirinc);
  stroke-width: 3.4;
}

.kulp-golge {
  stroke: var(--pirinc-koyu);
}

.kulp-isik {
  stroke: var(--pirinc-isik);
  stroke-width: 0.8;
}

.kazi {
  fill: none;
  stroke: var(--pirinc-kazi);
  stroke-width: 0.55;
}

.kazi-isik {
  stroke: var(--pirinc-isik);
  stroke-width: 0.5;
}

.dilim {
  fill: var(--pirinc-isik);
  opacity: 0;
  transition: opacity 260ms var(--egri);
}

.dilim.acik {
  opacity: 0.72;
}

.burc {
  fill: var(--pirinc-kazi);
  font-size: 11.5px;
}

.burc.isik {
  fill: var(--pirinc-isik);
}

.ic-halka {
  fill: none;
  stroke: var(--pirinc-tel);
  stroke-width: 0.7;
}

.ev {
  stroke: var(--pirinc-tel);
  stroke-width: 0.35;
  opacity: 0.6;
}

.ev.eksen {
  stroke-width: 1.1;
  opacity: 1;
}

.ev-acik {
  fill: var(--pirinc-tel);
  opacity: 0.22;
}

.ev-no {
  fill: var(--mine-soluk);
  font-family: var(--govde);
  font-size: 5.6px;
  font-weight: 620;
}

/* Köşe evleri (1, 4, 7, 10) okunur boydadır, ötekiler aralarını doldurur. */
.ev-no.kose {
  font-size: 7.9px;
  font-weight: 720;
}

@container (max-width: 330px) {
  .ev-no.kose {
    font-size: 9.6px;
  }
}

.ev-no.acik {
  fill: var(--pirinc-isik);
  font-weight: 800;
}

.tel {
  stroke-width: 0.8;
  transition: opacity 260ms var(--egri);
}

.tel.uyumlu {
  stroke: var(--mine-mavi);
}

.tel.gergin {
  stroke: var(--mine-kirmizi);
}

.tel.parlak {
  stroke-width: 1.3;
}

.igne {
  fill: none;
  stroke: var(--pirinc-tel);
  stroke-width: 0.6;
  opacity: 0.9;
}

.derecesi {
  fill: var(--pirinc-isik);
}

.igne.parlak {
  stroke-width: 1.2;
  opacity: 1;
}

.mil {
  fill: var(--pirinc-tel);
  stroke: var(--pirinc-koyu);
  stroke-width: 0.5;
}

.yer {
  position: absolute;
  display: grid;
  place-items: center;
  width: 44px;
  height: 44px;
  margin: -22px 0 0 -22px;
}

.yer.on {
  z-index: 1;
}

button.yer:not(:disabled):active {
  transform: none;
  opacity: 1;
}

.boncuk {
  display: grid;
  place-items: center;
  width: 7.4cqw;
  height: 7.4cqw;
  border-radius: 50%;
  background: var(--boncuk);
  box-shadow: var(--boncuk-golge);
  color: var(--boncuk-yazi);
  font-size: 5cqw;
  transition: opacity 400ms ease;
}

.boncuk .isaret {
  line-height: 1;
}

.boncuk.altin {
  background: var(--boncuk-altin);
}

.boncuk.eksen {
  width: max(8.8cqw, 1.875rem);
  height: max(6cqw, 1.25rem);
  border-radius: 0.3125rem;
  background: var(--mine);
  color: var(--pirinc-isik);
  font-size: max(3.7cqw, 0.8125rem);
}

.boncuk.eksen .isaret {
  font-weight: 760;
}

.boncuk.sonuk {
  opacity: 0.4;
}

.boncuk.eksen.sonuk {
  opacity: 0.8;
}

.boncuk.parlak {
  background: var(--boncuk-kirmizi);
  box-shadow: var(--boncuk-secili);
  color: var(--pirinc-isik);
}

.boncuk.parlak:not(.eksen) {
  outline: 1.5px solid var(--pirinc-tel);
  outline-offset: 3px;
}

/* Açılışta halkalar yerine döner, boncuklar yerine konur. */
.derece {
  animation: don-sol 620ms var(--egri) backwards;
}

.burclar {
  animation: don-sag 620ms var(--egri) backwards;
}

.konan {
  animation: boncuk-konur 340ms var(--egri) backwards;
}

@keyframes don-sol {
  from {
    transform: rotate(-46deg);
  }
}

@keyframes don-sag {
  from {
    transform: rotate(34deg);
  }
}

@keyframes boncuk-konur {
  from {
    opacity: 0;
    transform: translateY(-14px) scale(1.5);
  }
}
</style>

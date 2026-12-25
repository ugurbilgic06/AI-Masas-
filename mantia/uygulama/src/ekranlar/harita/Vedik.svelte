<script lang="ts">
  // Vedik harita: zerdeçal kâğıdında kare harita, Ay'ın konağı (27 boncuklu tespihte yeri) ve yaşam dönemleri şeridi.
  import { t } from "../../dil/dil";
  import { isaretAdi } from "../../cekirdek/uygulama.svelte";
  import type { KisiHaritasi } from "../../gok/kisi";
  import { CISIM_SEMBOL, ISARET_SEMBOL, ISARETLER, isaretNo, type Cisim } from "../../gok/temel";
  import { dasalar, yildizsal, type DasaEfendisi } from "../../gok/vedik";
  import { cisimAdi } from "../../icerik/anlamlar";
  import { dasaAdi, dasaAnlami, evAlani, naksatraAnlami } from "../../icerik/harita-anlamlari";
  import Acilir from "../../tasarim/bilesenler/Acilir.svelte";
  import KareHarita from "../../tasarim/bilesenler/KareHarita.svelte";
  import SecilenKagit from "../../tasarim/bilesenler/SecilenKagit.svelte";
  import Uclu from "./Uclu.svelte";

  let { k }: { k: KisiHaritasi } = $props();
  const v = $derived(k.vedik);

  // İlk ev yükselenin burcudur; saat bilinmiyorsa geleneksel olarak Ay burcundan sayılır (ev adı yazılmaz).
  const ilk = $derived(ISARETLER.indexOf(v.lagna?.isaret ?? v.ay.isaret));
  const YEDI: Cisim[] = ["sun", "moon", "mars", "mercury", "jupiter", "venus", "saturn"];
  const evler = $derived.by(() => {
    const l = Array.from({ length: 12 }, (_, i) => ({ isaret: ISARETLER[(ilk + i) % 12], glifler: [] as string[], adlar: [] as string[] }));
    const koy = (boylam: number, glif: string, ad: string) => {
      const e = l[(isaretNo(boylam) - ilk + 12) % 12];
      e.glifler.push(glif);
      e.adlar.push(ad);
    };
    for (const c of YEDI) koy(yildizsal(k.harita.cisimler[c].boylam, k.an), CISIM_SEMBOL[c], cisimAdi(c));
    const rahu = yildizsal(k.harita.cisimler.node.boylam, k.an);
    koy(rahu, "\u260A", dasaAdi("rahu"));
    koy(rahu + 180, "\u260B", dasaAdi("ketu"));
    return l;
  });
  const evi = (isaret: string) => evler.findIndex((e) => e.isaret === isaret);
  // Açılışta Ay'ın evi: Vedik okuma Ay'dan başlar.
  let secim = $state<{ ev: number; uclu: string | null } | null>(null);
  const secili = $derived(secim ?? { ev: evi(v.ay.isaret), uclu: "ay" });
  const e = $derived(evler.at(secili.ev < 0 ? 12 : secili.ev));
  const etiket = (i: number) => [isaretAdi(evler[i].isaret), ...evler[i].adlar].join(", ");

  const dasaListesi = $derived(dasalar(k.an, yildizsal(k.harita.cisimler.moon.boylam, k.an), 9));
  const simdi = Date.now();
  const suan = $derived(dasaListesi.findIndex((d) => d.bas.getTime() <= simdi && simdi < d.son.getTime()));
  let dasaSecim = $state<number | null>(null);
  const dasaNo = $derived(dasaSecim ?? Math.max(0, suan));
  const d = $derived(dasaListesi[dasaNo]);
  const yil = (x: { bas: Date; son: Date }) => Math.max(1, x.son.getFullYear() - x.bas.getFullYear());
  const DASA_GLIF: Record<DasaEfendisi, string> = { ...(CISIM_SEMBOL as Record<string, string>), rahu: "\u260A", ketu: "\u260B" } as Record<DasaEfendisi, string>;

  /** Şerit açılışta bugünkü döneme kayar. */
  const ortala = (el: HTMLElement) => {
    const x = el.querySelector<HTMLElement>("[aria-pressed='true']");
    if (x) el.scrollLeft += x.getBoundingClientRect().x + x.offsetWidth / 2 - el.getBoundingClientRect().x - el.clientWidth / 2;
  };
</script>

<KareHarita {evler} secili={secili.ev} sec={(i) => (secim = { ev: i, uclu: null })} {etiket} />

<div class="uc-ad">
  <Uclu
    ogeler={[
      { id: "ay", ad: t("Moon sign (Rashi)"), deger: isaretAdi(v.ay.isaret) },
      { id: "lagna", ad: t("Ascendant (Lagna)"), deger: v.lagna ? isaretAdi(v.lagna.isaret) : null },
      { id: "gunes", ad: t("Sun"), deger: isaretAdi(v.gunes.isaret) },
    ]}
    secili={secili.uclu}
    sec={(x) => (secim = { ev: x === "lagna" ? (v.lagna ? 0 : -1) : evi(x === "ay" ? v.ay.isaret : v.gunes.isaret), uclu: x })}
  />
</div>

<SecilenKagit
  anahtar={String(secili.ev)}
  ust={e ? (v.lagna ? t("House {0}: {1}", secili.ev + 1, evAlani(secili.ev + 1)) : "") : t("Ascendant (Lagna)")}
  baslik={e ? isaretAdi(e.isaret) : t("Needs your birth time.")}
  isaret={e ? ISARET_SEMBOL[e.isaret] : ""}
  alt={e?.adlar}
/>

<section class="konak">
  <svg viewBox="-60 -60 120 120" class="tespih" aria-hidden="true">
    <circle r="50" class="ip" />
    {#each { length: 27 } as _, i (i)}
      {const a = $derived(((i / 27) * 360 - 90) * (Math.PI / 180))}
      <circle cx={(50 * Math.cos(a)).toFixed(2)} cy={(50 * Math.sin(a)).toFixed(2)} r={i === v.ay.naksatra.no ? 8.5 : 4.4} class={{ on: i === v.ay.naksatra.no }} />
    {/each}
    <text class="isaret" text-anchor="middle" dominant-baseline="central">☽</text>
  </svg>
  <div>
    <h2 class="ust-yazi">{t("Your nakshatra")}</h2>
    <p class="h3">{v.ay.naksatra.ad}</p>
    <p class="ust-yazi">{t("Moon in pada {0}", v.ay.naksatra.pada)}</p>
  </div>
</section>

<section class="bolum">
  <h2 class="h3">{t("Your life periods (dashas)")}</h2>
  <div class="serit" {@attach ortala}>
    {#each dasaListesi as x, i (x.bas.getTime())}
      <button type="button" style:--en={yil(x)} class={{ gecti: i < suan, su: i === suan, sec: i === dasaNo }} aria-pressed={i === dasaNo} aria-label={`${dasaAdi(x.efendi)}, ${t("{0} to {1}", x.bas.getFullYear(), x.son.getFullYear())}`} onclick={() => (dasaSecim = i)}>
        <span class="isaret">{DASA_GLIF[x.efendi]}</span>
        <small>{x.bas.getFullYear()}</small>
      </button>
    {/each}
  </div>
  <SecilenKagit
    anahtar={String(dasaNo)}
    ust={dasaNo === suan ? t("Now") : ""}
    baslik={t("{0} period", dasaAdi(d.efendi))}
    metin={t("A chapter of {0}.", dasaAnlami(d.efendi))}
    alt={[t("{0} to {1}", d.bas.getFullYear(), d.son.getFullYear()), dasaNo === suan && v.sonrakiDasa ? t("Next: {0}", dasaAdi(v.sonrakiDasa.efendi)) : ""].filter(Boolean)}
  />
</section>

<div class="yuzey daha">
  <Acilir baslik={t("Your nakshatra")}>
    <p class="konak-soz">{naksatraAnlami(v.ay.naksatra.no)}</p>
    <p>{t("Ruled by {0}. The 27 lunar mansions describe the Moon's mood and your instincts.", dasaAdi(v.ay.naksatra.efendi))}</p>
  </Acilir>
  <Acilir baslik={t("Signs")}>
    <p>{t("Vedic (Jyotish) astrology uses the sidereal zodiac, which sits about {0}° behind the Western one, so your signs may differ.", Math.round(v.ayanamsa))}</p>
  </Acilir>
</div>

<style>
.uc-ad {
  margin: 1.125rem 0 0.75rem;
}

.konak {
  display: grid;
  grid-template-columns: 6.5rem minmax(0, 1fr);
  align-items: center;
  gap: 0.75rem 1.125rem;
  margin-top: 1.5rem;
}

.tespih {
  width: 100%;
  overflow: visible;
  filter: var(--nesne-golge);
}

.ip {
  fill: none;
  stroke: var(--pirinc-koyu);
  stroke-width: 1;
}

.tespih circle:not(.ip) {
  fill: var(--toprak);
  stroke: var(--pirinc-kazi);
  stroke-width: 0.5;
}

.tespih circle.on {
  fill: var(--pirinc-isik);
  stroke: var(--vurgu);
  stroke-width: 2.4;
}

.tespih text {
  fill: var(--murekkep);
  font-size: 34px;
}

.konak .h3 {
  margin-block: 0.125rem;
  font-size: 1.75rem;
}

.daha .konak-soz {
  color: var(--murekkep);
  font-size: 1.0625rem;
  line-height: 1.5;
}

/* Dönemlerin eni yıllarıyla orantılıdır; bugünkünün üstünde kırmızı işaret durur. */
.serit {
  display: flex;
  gap: 3px;
  margin: 0.375rem calc(-1 * var(--kenar)) 0;
  padding: 0.75rem var(--kenar) 1rem;
  overflow-x: auto;
  scrollbar-width: none;
}

.serit button {
  position: relative;
  display: grid;
  flex: 0 0 calc(2.75rem + var(--en) * 0.1875rem);
  align-content: center;
  justify-items: center;
  height: 4.25rem;
  background: var(--zerdecal);
  box-shadow: var(--kagit-dugme);
  color: var(--zerdecal-yazi);
}

.serit button:first-child {
  border-start-start-radius: 0.5rem;
  border-end-start-radius: 0.5rem;
}

.serit button:last-child {
  border-start-end-radius: 0.5rem;
  border-end-end-radius: 0.5rem;
}

.serit button.gecti {
  filter: saturate(0.45);
}

.serit button.sec {
  z-index: 1;
  box-shadow: var(--yuksek-golge);
  transform: translateY(-5px);
}

.serit button.su::before {
  position: absolute;
  top: 0;
  width: 100%;
  height: 5px;
  background: var(--marka-isik);
  content: "";
}

.serit button:not(:disabled):active {
  box-shadow: var(--basili-golge);
  opacity: 1;
  transform: translateY(1px);
}

.serit .isaret {
  font-size: 1.5rem;
  line-height: 1.2;
}

.serit small {
  font-size: 0.875rem;
  font-variant-numeric: tabular-nums;
  font-weight: 600;
  line-height: 1.2;
}

.daha {
  margin-top: 1.25rem;
  padding: 0.25rem 1.125rem;
}

.daha :global(.acilir + .acilir) {
  border-top: 1px solid var(--cizgi);
}

.daha p + p {
  margin-top: 0.75rem;
}

.daha p {
  color: var(--ikincil);
  text-wrap: pretty;
}
</style>

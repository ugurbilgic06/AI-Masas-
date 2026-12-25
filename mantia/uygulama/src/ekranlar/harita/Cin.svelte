<script lang="ts">
  // Çin haritası: dört sütun, masada dört mühür taşı (yıl en sağda, geleneksel sıra). Taşa dokununca kalkar, anlamı
  // kâğıda gelir. Altında beş elementin doğurma çemberi; Dokuz Yıldız'ın sihirli karesi ve açıklamalar tek kâğıtta, kapalı.
  import { cinYilAdi, kutupluElement } from "../../dil/cin-adi";
  import { t } from "../../dil/dil";
  import type { KisiHaritasi } from "../../gok/kisi";
  import { CIN_ELEMENTLERI, DALLAR, DOKUZ_YILDIZ_KANJI, dalElementi, type CinElement, type Sutun } from "../../gok/cin";
  import { cinElementAnlami, dokuzYildizAnlami, gunUstasiAnlami, hayvanAnlami } from "../../icerik/harita-anlamlari";
  import Acilir from "../../tasarim/bilesenler/Acilir.svelte";
  import SecilenKagit from "../../tasarim/bilesenler/SecilenKagit.svelte";
  import { sigdir } from "../../tasarim/sigdir";

  let { k }: { k: KisiHaritasi } = $props();
  const bas = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

  type Yer = "saat" | "gun" | "ay" | "yil";
  let secili = $state<Yer>("yil");
  const sutunlar = $derived<{ id: Yer; ad: string; s: Sutun | null }[]>([
    { id: "saat", ad: t("Hour"), s: k.bazi.saat },
    { id: "gun", ad: t("Day"), s: k.bazi.gun },
    { id: "ay", ad: t("Month"), s: k.bazi.ay },
    { id: "yil", ad: t("Year"), s: k.bazi.yil },
  ]);
  const dalEl = (s: Sutun): CinElement => dalElementi(DALLAR.indexOf(s.dal));
  // Renkler temel.css'te, iki görünüm için.
  const EL_RENK: Record<CinElement, string> = { wood: "var(--agac)", fire: "var(--ates)", earth: "var(--toprak)", metal: "var(--metal)", water: "var(--su)" };

  const burc = $derived(k.cin.sutun);
  const usta = $derived(gunUstasiAnlami(k.bazi.gunUstasi.gok));
  const yildiz = $derived(dokuzYildizAnlami(k.dokuzYildiz.yil));

  const kagit = $derived.by(() => {
    const x = sutunlar.find((s) => s.id === secili)!;
    if (secili === "yil")
      return { ust: t("Chinese zodiac · {0}", k.cin.yil), baslik: cinYilAdi(burc.element, burc.hayvan), metin: `${hayvanAnlami(burc.hayvan)} ${t("{0} adds {1}.", t(bas(burc.element)), cinElementAnlami(burc.element))}`, alt: [] };
    if (secili === "gun") return { ust: t("Your Day Master"), baslik: kutupluElement(k.bazi.gunUstasi.yang, k.bazi.gunUstasi.element), metin: usta.anlam, alt: [usta.imge, t(bas(x.s!.hayvan))] };
    if (!x.s) return { ust: x.ad, baslik: t("Needs your birth time."), metin: "", alt: [] };
    return { ust: x.ad, baslik: kutupluElement(x.s.yang, x.s.element), metin: t("{0} adds {1}.", t(bas(x.s.element)), cinElementAnlami(x.s.element)), alt: [t(bas(x.s.hayvan))] };
  });

  // Beş element çemberi: her element saat yönünde sonrakini doğurur; dairenin boyu sütunlardaki sayısıdır.
  const cember = $derived(
    CIN_ELEMENTLERI.map((e, i) => {
      const a = ((i * 72 - 90) * Math.PI) / 180;
      return { e, n: k.bazi.elementler[e], x: 50 + 37 * Math.cos(a), y: 50 + 37 * Math.sin(a) };
    }),
  );
  const KARE = [4, 9, 2, 3, 5, 7, 8, 1, 6];
</script>

<section>
  <h2 class="yalniz-okuyucu">{t("Four Pillars (BaZi)")}</h2>
  <div class="taslar" {@attach sigdir("small")}>
    {#each sutunlar as x, i (x.id)}
      <button type="button" class={["sutun", { on: secili === x.id, usta: x.id === "gun" }]} style:animation-delay={`${i * 60}ms`} aria-pressed={secili === x.id} onclick={() => (secili = x.id)}>
        <span class="tas">
          {#if x.s}
            <span class="yuzu"><span class="harf">{x.s.hanzi[0]}</span><span class="harf">{x.s.hanzi[1]}</span></span>
            <span class="elementler" aria-hidden="true"><i style:background={EL_RENK[x.s.element]}></i><i style:background={EL_RENK[dalEl(x.s)]}></i></span>
          {:else}
            <span class="yuzu bos">?</span>
            <span class="elementler" aria-hidden="true"><i></i></span>
          {/if}
        </span>
        <small>{x.ad}</small>
      </button>
    {/each}
  </div>
</section>

<SecilenKagit anahtar={secili} ust={kagit.ust} baslik={kagit.baslik} metin={kagit.metin} alt={kagit.alt} />

<section class="bolum">
  <h2 class="h3">{t("Five elements")}</h2>
  <div class="bes">
    <svg viewBox="0 0 100 100" aria-hidden="true">
      <circle cx="50" cy="50" r="37" class="yol" />
      {#each cember as _, i (i)}
        {const a = $derived(i * 72 - 54)}
        <path d="M-1.6 -2.4L1.8 0L-1.6 2.4" class="yon" transform={`rotate(${a} 50 50) translate(87 50) rotate(90)`} />
      {/each}
    </svg>
    <ul>
      {#each cember as c, i (c.e)}
        <!-- Yandaki ikisinin adı çemberin içine yazılır: altlarından çizgi geçer. -->
        <li class={{ solda: i === 4, sagda: i === 1 }} style:--boy={`${2.5 + c.n * 0.4}rem`} style:left={`${c.x}%`} style:top={`${c.y}%`} style:animation-delay={`${i * 60}ms`}>
          <span class={["top", { yok: !c.n }]} style:background-color={c.n ? EL_RENK[c.e] : undefined}>{c.n}</span>
          <b>{t(bas(c.e))}</b>
        </li>
      {/each}
    </ul>
  </div>
</section>

<div class="yuzey daha">
  <Acilir baslik={t("Nine Star Ki")}>
    <div class="yildiz">
      <div class="kare" aria-hidden="true">
        {#each KARE as n (n)}
          <span class={{ on: n === k.dokuzYildiz.yil, ay: n === k.dokuzYildiz.ay }}>{DOKUZ_YILDIZ_KANJI[n][0]}</span>
        {/each}
      </div>
      <div>
        <p class="h3">{yildiz.ad}</p>
        <p class="ust-yazi ayrik"><span>{DOKUZ_YILDIZ_KANJI[k.dokuzYildiz.yil]}</span><span>{t("Month star {0}", k.dokuzYildiz.ay)}</span></p>
      </div>
    </div>
    <p class="yildiz-soz">{yildiz.soz}</p>
    <p>{t("A Japanese system built on the magic square of the I Ching. Your year star is your core nature.")}</p>
  </Acilir>
  <Acilir baslik={t("Four Pillars (BaZi)")}>
    <p>{t("In BaZi, the Day Master is you. Korean Saju (사주) reads the same four pillars.")}</p>
    <p>{t("Counted from the stems and branches of your pillars. Elements you have little of are often the ones you seek out.")}</p>
  </Acilir>
  <Acilir baslik={t("Chinese zodiac")}>
    <p>{t("Your animal follows the Lunar New Year, so early-year birthdays can belong to the year before.")}</p>
  </Acilir>
</div>

<style>
/* Dört mühür taşı: yüzüne iki harf oyulmuş, içi zincifre boyalı. Seçilen taş masadan kalkar. */
.taslar {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 0.75rem;
  max-width: 25rem;
  margin: 0.75rem auto 1.5rem;
  direction: ltr;
}

.sutun {
  display: grid;
  gap: 0.75rem;
  text-align: center;
  animation: tas-konur 380ms var(--egri) backwards;
}

.sutun:not(:disabled):active {
  transform: none;
  opacity: 1;
}

.tas {
  display: grid;
  gap: 0.5rem;
  padding: 0.5rem 0.5rem 0.8125rem;
  border-radius: 0.625rem;
  background: var(--tas);
  box-shadow: var(--tas-golge);
  transition:
    transform 260ms var(--egri),
    box-shadow 260ms var(--egri);
}

.on .tas {
  box-shadow: var(--tas-secili);
  transform: translateY(-9px);
}

.sutun:active .tas {
  transform: translateY(2px);
}

.yuzu {
  display: grid;
  place-items: center;
  min-height: 6.25rem;
  padding-block: 0.375rem;
  border-radius: 0.25rem;
  background: var(--porselen-ust);
  box-shadow: var(--oyuk);
  color: var(--tas-yazi);
}

.on .yuzu {
  background: var(--marka-kirmizi);
  box-shadow: var(--kazi);
  color: var(--pirinc-isik);
}

.yuzu.bos {
  font-size: 2rem;
  font-weight: 700;
}

.harf {
  font-size: clamp(2rem, 10.5vw, 2.75rem);
  font-weight: 600;
  line-height: 1.05;
}

.elementler {
  display: flex;
  justify-content: center;
  gap: 0.375rem;
}

.bos + .elementler i {
  visibility: hidden;
}

.elementler i {
  width: 0.625rem;
  height: 0.625rem;
  border-radius: 50%;
  box-shadow: var(--basili-golge);
}

.sutun small {
  color: var(--ikincil);
  font-weight: 620;
  line-height: 1.2;
}

.sutun.on small {
  color: var(--murekkep);
  font-weight: 740;
}

.bes {
  position: relative;
  width: min(88%, 20rem);
  margin: 0.5rem auto 0;
  aspect-ratio: 1 / 0.92;
}

@media (max-width: 359px) {
  .bes {
    width: 100%;
  }
}

.bes svg {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
}

.yol {
  fill: none;
  stroke: var(--sinir);
  stroke-width: 0.5;
}

.yon {
  fill: none;
  stroke: var(--sinir);
  stroke-width: 0.9;
  stroke-linecap: round;
}

.bes ul {
  direction: ltr;
}

.bes li {
  position: absolute;
  display: grid;
  justify-items: center;
  width: 0;
  height: 0;
  animation: belirir 320ms var(--egri) backwards;
}

.top {
  position: absolute;
  display: grid;
  place-items: center;
  width: var(--boy);
  height: var(--boy);
  margin: calc(var(--boy) / -2) 0 0;
  border-radius: 50%;
  background-image: var(--kubbe);
  box-shadow: var(--dugme-golge);
  color: var(--ters);
  font-size: 1.25rem;
  font-weight: 760;
}

.top.yok {
  background: var(--oyuk-zemin);
  background-color: var(--kagit);
  box-shadow: var(--oyuk);
  color: var(--ikincil);
}

.bes b {
  position: absolute;
  top: 2.125rem;
  font-size: 0.9375rem;
  white-space: nowrap;
}

.bes .solda b,
.bes .sagda b {
  top: -0.6875rem;
  left: calc(var(--boy) / 2 + 0.5rem);
  line-height: 1.375rem;
}

.bes .sagda b {
  right: calc(var(--boy) / 2 + 0.5rem);
  left: auto;
}

.yildiz {
  display: grid;
  grid-template-columns: 7.5rem minmax(0, 1fr);
  align-items: center;
  gap: 0.875rem 1.25rem;
}

.kare {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 3px;
  padding: 0.4375rem;
  border-radius: 0.625rem;
  background: var(--tas);
  box-shadow: var(--tas-golge);
  padding-bottom: 0.6875rem;
  direction: ltr;
}

.kare span {
  display: grid;
  place-items: center;
  aspect-ratio: 1;
  border-radius: 0.1875rem;
  background: var(--porselen-ust);
  color: var(--tas-yazi);
  font-size: 1.1875rem;
  line-height: 1;
}

.kare .ay {
  box-shadow: inset 0 0 0 2px var(--levha-iz);
}

.kare .on {
  background: var(--marka-kirmizi);
  box-shadow: var(--kazi);
  color: var(--pirinc-isik);
}

.yildiz .h3 {
  margin-block: 0.125rem;
}

.daha .yildiz-soz {
  color: var(--murekkep);
  margin-top: 1rem;
  font-size: 1.0625rem;
  line-height: 1.5;
  text-wrap: pretty;
}

.daha {
  margin-top: 1.5rem;
  padding: 0.25rem 1.125rem;
}

.daha :global(.acilir + .acilir) {
  border-top: 1px solid var(--cizgi);
}

.daha p + p {
  margin-top: 0.75rem;
}

.daha p:not(.h3) {
  color: var(--ikincil);
  text-wrap: pretty;
}

@keyframes tas-konur {
  from {
    opacity: 0;
    transform: translateY(-20px);
  }
}

@keyframes belirir {
  from {
    opacity: 0;
    transform: scale(0.6);
  }
}
</style>

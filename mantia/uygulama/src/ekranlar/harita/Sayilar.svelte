<script lang="ts">
  // Numeroloji: seçilen sayının taşı büyük durur, ötekiler önünde küçük taşlardır; dokunulan öne gelir. Altında üç
  // takvimin kişiye düşen işareti: Maya sayısı (nokta ve çubuk), Tay günü rengi (ipek), Kelt ağacı (ogham harfi).
  import { t } from "../../dil/dil";
  import { cumledeGun } from "../../dil/tarih";
  import { git } from "../../cekirdek/uygulama.svelte";
  import { ilkBuyuk } from "../../cekirdek/yardimci";
  import type { KisiHaritasi } from "../../gok/kisi";
  import { KELT_AGACLARI, TAY_RENK } from "../../gok/sayi";
  import { keltAnlami, mayaAnlami, sayiAnlami, tayAnlami } from "../../icerik/harita-anlamlari";
  import Acilir from "../../tasarim/bilesenler/Acilir.svelte";
  import Nesne from "../../tasarim/bilesenler/Nesne.svelte";
  import SecilenKagit from "../../tasarim/bilesenler/SecilenKagit.svelte";
  import { sigdir } from "../../tasarim/sigdir";

  let { k }: { k: KisiHaritasi } = $props();
  const s = $derived(k.sayilar);
  const maya = $derived(mayaAnlami(k.maya.isaret));
  const tay = $derived(tayAnlami(k.tay));
  const kelt = $derived(keltAnlami(k.kelt));

  const taslar = $derived([
    { id: "yol", ad: t("Life Path"), n: s.yasamYolu },
    { id: "gun", ad: t("Birthday number"), n: s.dogumGunu },
    ...(s.ad ? [{ id: "ifade", ad: t("Expression"), n: s.ad.ifade }, { id: "ruh", ad: t("Soul Urge"), n: s.ad.ruh }, { id: "kisilik", ad: t("Personality"), n: s.ad.kisilik }] : []),
  ]);
  let id = $state("yol");
  const secili = $derived(taslar.find((x) => x.id === id) ?? taslar[0]);

  /** Kelt ağacının ogham harfi: [yan, çizgi sayısı]; -1 sol, 1 sağ, 0 boydan boya. */
  const OGHAM: Record<(typeof KELT_AGACLARI)[number], [number, number]> = {
    birch: [1, 1], rowan: [1, 2], alder: [1, 3], willow: [1, 4], ash: [1, 5], hawthorn: [-1, 1], oak: [-1, 2], holly: [-1, 3], hazel: [-1, 4],
    vine: [0, 1], ivy: [0, 2], reed: [0, 3], elder: [0, 5],
  };
  const ogham = $derived(OGHAM[k.kelt]);
</script>

<section>
  <h2 class="yalniz-okuyucu">{t("Numerology")}</h2>
  <div class="buyuk">
    {#key secili.id}<span class="gelen"><Nesne tur="sayi" sayi={secili.n} /></span>{/key}
  </div>
  <div class={["taslar", { dar: taslar.length > 3 }]} {@attach sigdir("small")}>
    {#each taslar as x (x.id)}
      <button type="button" class={{ on: secili.id === x.id }} aria-pressed={secili.id === x.id} aria-label={`${x.ad} ${x.n}`} onclick={() => (id = x.id)}>
        <Nesne tur="sayi" sayi={x.n} kucuk />
        <small>{x.ad}</small>
      </button>
    {/each}
  </div>
  <SecilenKagit anahtar={secili.id} baslik={`${secili.ad} ${secili.n}`} metin={sayiAnlami(secili.n)} />
  {#if !s.ad}
    <button class="ad-ekle" onclick={() => git("kurulum")}>
      <span class="soru"><Nesne tur="sayi" sayi="?" kucuk /></span>
      <span class="dolgu"><b>{t("Add your birth name")}</b><small>{t("Your full name at birth unlocks your Expression, Soul Urge and Personality numbers.")}</small></span>
    </button>
  {/if}
</section>

<section class="bolum">
  <h2 class="h3">{t("Around the world")}</h2>
  <div class="yuzey dunya">
    <Acilir>
      {#snippet baslik()}
        <span class="satir-baslik">
          <!-- Maya sayısı: nokta bir, çubuk beştir. -->
          <svg class="nesnecik maya" viewBox="0 0 56 56" aria-hidden="true">
            <rect x="2" y="2" width="52" height="52" rx="7" class="tas" />
            {#each { length: k.maya.ton % 5 } as _, i (i)}
              <circle cx={28 + (i - ((k.maya.ton % 5) - 1) / 2) * 11} cy={30 - Math.floor(k.maya.ton / 5) * 5.5} r="4" />
            {/each}
            {#each { length: Math.floor(k.maya.ton / 5) } as _, i (i)}
              <rect x="8" y={(k.maya.ton % 5 ? 36 : 30) - Math.floor(k.maya.ton / 5) * 5.5 + i * 10} width="40" height="6.5" rx="2.5" />
            {/each}
          </svg>
          <span>{t("Maya day sign: {0} {1}", k.maya.ton, maya.ad)}</span>
        </span>
      {/snippet}
      <p>{maya.anlam} {t("From the 260-day Tzolk'in calendar.")}</p>
    </Acilir>
    <Acilir>
      {#snippet baslik()}
        <span class="satir-baslik"><span class="nesnecik ipek" style:background-color={TAY_RENK[k.tay]} aria-hidden="true"></span><span>{t("Thai birthday color: {0}", tay.renk)}</span></span>
      {/snippet}
      <p>{ilkBuyuk(t("Born on a {0}. In Thailand, people wear their birthday color for luck.", cumledeGun(tay.gun)))}</p>
    </Acilir>
    <Acilir>
      {#snippet baslik()}
        <span class="satir-baslik">
          <svg class="nesnecik ogham" viewBox="0 0 56 56" aria-hidden="true">
            <rect x="17" y="1" width="22" height="54" rx="9" class="dal" />
            <path d="M28 5V51" />
            {#each { length: ogham[1] } as _, i (i)}
              {const y = $derived(28 + (i - (ogham[1] - 1) / 2) * 7)}
              <path d={ogham[0] === 0 ? `M20 ${y + 3}L36 ${y - 3}` : `M28 ${y}H${28 + ogham[0] * 9}`} />
            {/each}
          </svg>
          <span>{t("Celtic tree: {0}", kelt.ad)}</span>
        </span>
      {/snippet}
      <p>{kelt.anlam} {t("A modern tree calendar (Robert Graves, 1948).")}</p>
    </Acilir>
  </div>
</section>

<style>
.buyuk {
  width: min(50%, 12rem);
  margin: 0.25rem auto 0;
}

.gelen {
  display: block;
  animation: one-gelir 380ms var(--egri);
}

.taslar {
  display: flex;
  justify-content: center;
  gap: 1rem;
  margin: 0.25rem 0 1rem;
}

.taslar button {
  flex: 0 1 6.5rem;
  min-width: 0;
  padding: 0.25rem 0 0.5rem;
  text-align: center;
  opacity: 0.94;
}

.taslar.dar {
  flex-wrap: wrap;
  gap: 0.25rem 0.5rem;
}

.taslar.dar button {
  flex-basis: 30%;
}

.taslar button > :global(.nesne) {
  width: 4rem;
  margin-inline: auto;
  transition: transform 260ms var(--egri);
}

.taslar .on > :global(.nesne) {
  transform: translateY(-6px) scale(1.08);
}

.taslar button:not(:disabled):active {
  transform: translateY(2px);
  opacity: 1;
}

.taslar small {
  display: block;
  color: var(--ikincil);
  font-size: 0.9375rem;
  font-weight: 600;
  line-height: 1.2;
}

.taslar .on small {
  color: var(--murekkep);
  font-weight: 740;
}

.ad-ekle {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  width: 100%;
  margin-top: 1rem;
}

.soru {
  flex: 0 0 4rem;
}

.ad-ekle b {
  font-size: 1.0625rem;
  text-decoration: underline;
  text-decoration-thickness: 1px;
  text-underline-offset: 0.2em;
}

.dunya {
  margin-top: 0.75rem;
  padding: 0.25rem 1.125rem;
}

.dunya :global(.acilir + .acilir) {
  border-top: 1px solid var(--cizgi);
}

.dunya p {
  line-height: 1.5;
  text-wrap: pretty;
}

.satir-baslik {
  display: flex;
  align-items: center;
  gap: 1rem;
  min-height: 3.5rem;
}

.satir-baslik > span:last-child {
  min-width: 0;
}

.nesnecik {
  flex: 0 0 3.25rem;
  width: 3.25rem;
  height: 3.25rem;
}

svg.nesnecik {
  filter: var(--nesne-golge);
}

.maya .tas {
  fill: var(--toprak);
  stroke: var(--pirinc-koyu);
}

.maya {
  fill: var(--pirinc-isik);
}

.ipek {
  border-radius: 0.1875rem 0.75rem 0.1875rem 0.1875rem;
  background-image: var(--atlas);
  box-shadow: var(--kagit-dugme);
  transform: rotate(-3deg);
}

.ogham .dal {
  fill: var(--pirinc-koyu);
  stroke: var(--pirinc-kazi);
}

.ogham path {
  fill: none;
  stroke: var(--pirinc-isik);
  stroke-width: 2.4;
  stroke-linecap: round;
}

@keyframes one-gelir {
  from {
    opacity: 0;
    transform: translateY(34px) scale(0.6);
  }
}
</style>

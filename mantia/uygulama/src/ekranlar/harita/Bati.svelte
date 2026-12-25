<script lang="ts">
  // Batı haritası: pirinç çark ve altındaki tek kâğıt. Gezegene dokununca kısa sözü kâğıda gelir; gezegenlerin,
  // açıların ve dengenin listesi altta, dokununca açılır.
  import { kucuk, t } from "../../dil/dil";
  import { ondalik } from "../../dil/sayi";
  import { git, isaretAdi } from "../../cekirdek/uygulama.svelte";
  import { buyukUclu, type KisiHaritasi } from "../../gok/kisi";
  import { CISIM_SEMBOL, CISIMLER, ELEMENT, GEZEGENLER, ISARET_SEMBOL, NITELIK, dereceDakika, isaretBul, type Element, type Isaret, type Nitelik } from "../../gok/temel";
  import { aciAdi, cisimAdi } from "../../icerik/anlamlar";
  import { aciSozu, elementAnlami, evAlani, gezegenAlani, gezegenSozu, nitelikAnlami, ucluRolu, ucluSozu } from "../../icerik/harita-anlamlari";
  import type { HaritaNoktasi } from "../../okuma/dayanak";
  import Acilir from "../../tasarim/bilesenler/Acilir.svelte";
  import HaritaCarki from "../../tasarim/bilesenler/HaritaCarki.svelte";
  import SecilenKagit from "../../tasarim/bilesenler/SecilenKagit.svelte";
  import Uclu from "./Uclu.svelte";

  let { k }: { k: KisiHaritasi } = $props();

  const bas = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
  const uclu = $derived(buyukUclu(k));
  const eksenVar = $derived(k.harita.asc != null && k.harita.mc != null);

  let secili = $state<HaritaNoktasi>("sun");
  const sira = $derived<HaritaNoktasi[]>(eksenVar ? ["sun", "moon", "asc", ...CISIMLER.slice(2), "mc"] : [...CISIMLER]);
  const komsu = (yon: number) => {
    const x = sira[(sira.indexOf(secili) + yon + sira.length) % sira.length];
    return { ad: etiket(x), git: () => (secili = x) };
  };

  const derece = (boylam: number) => {
    const d = dereceDakika(boylam);
    return `${d.derece}°${String(d.dakika).padStart(2, "0")}′`;
  };
  const etiket = (x: HaritaNoktasi) => {
    const y = yerBul(x);
    return y ? `${cisimAdi(x)} ${t("in {0}", isaretAdi(y.isaret))}` : cisimAdi(x);
  };

  function yerBul(x: HaritaNoktasi) {
    if (x === "asc" || x === "mc") {
      const b = k.harita[x];
      return b == null ? null : { boylam: b, isaret: isaretBul(b), ev: undefined, geri: false };
    }
    return k.harita.cisimler[x];
  }

  /** Noktanın kısa yazısı: rolü, sözü, evi. Güneş, Ay ve yükselende büyük üçlünün sözleri. */
  function yazi(x: HaritaNoktasi) {
    const y = yerBul(x);
    const rol = x === "sun" ? "gunes" : x === "moon" ? "ay" : x === "asc" ? "yukselen" : null;
    const ust = rol ? ucluRolu(rol) : x === "mc" ? t("Your public image and direction in life.") : gezegenAlani(x as (typeof CISIMLER)[number]);
    if (!y) return { ust, metin: "", alt: [] };
    const metin = rol ? ucluSozu(rol, y.isaret) : x === "mc" ? "" : gezegenSozu(x as (typeof CISIMLER)[number], y.isaret);
    return { ust, metin, alt: [y.ev ? t("House {0}: {1}", y.ev, evAlani(y.ev)) : "", derece(y.boylam), y.geri ? t("Retrograde") : ""].filter(Boolean) };
  }
  const secilen = $derived(yazi(secili));
  const seciliYer = $derived(yerBul(secili));

  const ACI_SEMBOL = { conjunction: "☌", sextile: "⚹", square: "□", trine: "△", opposition: "☍" } as const;
  const acilar = $derived(k.harita.acilar.slice(0, 12));
  let tumAcilar = $state(false);
  const gorunenAcilar = $derived(tumAcilar ? acilar : acilar.slice(0, 5));

  // Element ve nitelik dengesi (on gezegen; yükselen biliniyorsa o da sayılır).
  const denge = $derived.by(() => {
    const isaretler: Isaret[] = GEZEGENLER.map((c) => k.harita.cisimler[c].isaret);
    if (k.harita.asc != null) isaretler.push(isaretBul(k.harita.asc));
    const el: Record<Element, number> = { fire: 0, earth: 0, air: 0, water: 0 };
    const ni: Record<Nitelik, number> = { cardinal: 0, fixed: 0, mutable: 0 };
    for (const i of isaretler) {
      el[ELEMENT[i]]++;
      ni[NITELIK[i]]++;
    }
    const enCokEl = (Object.keys(el) as Element[]).sort((a, b) => el[b] - el[a])[0];
    const enCokNi = (Object.keys(ni) as Nitelik[]).sort((a, b) => ni[b] - ni[a])[0];
    return { el, toplam: isaretler.length, enCokEl, enCokNi };
  });
</script>

<HaritaCarki harita={k.harita} {secili} sec={(x) => (secili = x)} />

<div class="uc-ad">
  <h2 class="yalniz-okuyucu">{t("Your Big Three")}</h2>
  <Uclu
    ogeler={[
      { id: "sun", ad: t("Sun"), deger: isaretAdi(uclu.gunes) },
      { id: "moon", ad: t("Moon"), deger: isaretAdi(uclu.ay) },
      { id: "asc", ad: t("Rising"), deger: uclu.yukselen ? isaretAdi(uclu.yukselen) : null },
    ]}
    {secili}
    sec={(x) => (secili = x as HaritaNoktasi)}
  />
</div>

<SecilenKagit
  anahtar={secili}
  ust={secilen.ust}
  baslik={seciliYer ? etiket(secili) : t("Needs your birth time.")}
  isaret={seciliYer ? ISARET_SEMBOL[seciliYer.isaret] : ""}
  metin={seciliYer ? secilen.metin : t("Birth time unknown: houses and the rising sign aren't shown. Add your time to see them.")}
  alt={secilen.alt}
  onceki={seciliYer ? komsu(-1) : undefined}
  sonraki={seciliYer ? komsu(1) : undefined}
>
  {#if secili === "moon" && k.ayBelirsiz}<p class="kucuk-not">{t("The Moon changed signs on your birthday, so your Moon sign depends on your birth time.")}</p>{/if}
  {#if !seciliYer}<button class="dugme ince saat-ekle" onclick={() => git("kurulum")}>{t("Edit birth details")}</button>{/if}
</SecilenKagit>

<div class="yuzey ayrintilar">
  <Acilir baslik={t("Planets")}>
    {#if k.harita.evSistemi}<p class="ust-yazi sistem">{k.harita.evSistemi === "placidus" ? "Placidus" : t("Whole sign")}</p>{/if}
    <ul class="cizgili">
      {#each sira as x (x)}
        {const y = $derived(yerBul(x))}
        {const s = $derived(yazi(x))}
        {#if y}
          <li>
            <span class={["im", x === "asc" || x === "mc" ? "eksen" : "isaret"]} aria-hidden="true">{x === "asc" ? "AC" : x === "mc" ? "MC" : CISIM_SEMBOL[x]}</span>
            <span class="dolgu">
              <b>{cisimAdi(x)} <span class="yer">{t("in {0}", isaretAdi(y.isaret))} <span class="isaret" aria-hidden="true">{ISARET_SEMBOL[y.isaret]}</span> {derece(y.boylam)}</span></b>
              <small class="ayrik"><span>{s.ust}</span>{#if y.geri}<span class="geri">{t("Retrograde")}</span>{/if}{#if y.ev}<span>{t("House {0}: {1}", y.ev, evAlani(y.ev))}</span>{/if}</small>
              {#if s.metin}<span class="soz">{s.metin}</span>{/if}
            </span>
          </li>
        {/if}
      {/each}
    </ul>
  </Acilir>
  {#if acilar.length}
    <Acilir baslik={t("Key aspects")}>
      <ul class="cizgili">
        {#each gorunenAcilar as a, i (i)}
          <li>
            <span class={["im", "isaret", { uyumlu: a.tur === "trine" || a.tur === "sextile", gergin: a.tur === "square" || a.tur === "opposition" }]} aria-hidden="true">{ACI_SEMBOL[a.tur]}</span>
            <span class="dolgu">
              <b>{t("{0} {1} {2}", cisimAdi(a.a), kucuk(aciAdi(a.tur)), cisimAdi(a.b))}</b>
              <!-- Açı türünün anlamı ilk geçtiği satırda yazar. -->
              {#if gorunenAcilar.findIndex((x) => x.tur === a.tur) === i}<small>{aciSozu(a.tur)}</small>{/if}
            </span>
            <span class="orb">{t("orb {0}°", ondalik(a.orb))}</span>
          </li>
        {/each}
      </ul>
      {#if acilar.length > 5}
        <button class="bag" onclick={() => (tumAcilar = !tumAcilar)}>{tumAcilar ? t("Show fewer") : t("Show all {0}", acilar.length)}</button>
      {/if}
    </Acilir>
  {/if}
  <Acilir baslik={t("Your balance")}>
    <div class="denge">
      {#each Object.entries(denge.el) as [e, n] (e)}
        <div class="cubuk-satir">
          <span>{t(bas(e))}</span>
          <span class="cubuk"><i style:width="{(n / denge.toplam) * 100}%" class={["el-" + e]}></i></span>
          <b>{n}</b>
        </div>
      {/each}
      <p class="denge-not">{t("Mostly {0}: {1}.", kucuk(t(bas(denge.enCokEl))), elementAnlami(denge.enCokEl))} {t("Your strongest mode is {0}, {1}.", kucuk(t(bas(denge.enCokNi))), nitelikAnlami(denge.enCokNi))}</p>
    </div>
  </Acilir>
</div>

<style>
.uc-ad {
  margin: 1.375rem 0 0.75rem;
}

.saat-ekle {
  justify-self: start;
  margin-top: 0.625rem;
}

.ayrintilar {
  margin-top: 1rem;
  padding: 0.25rem 1.125rem;
}

.ayrintilar :global(.acilir + .acilir) {
  border-top: 1px solid var(--cizgi);
}

.sistem {
  margin-bottom: 0.625rem;
}

.soz {
  display: block;
  margin-top: 0.3125rem;
  line-height: 1.5;
  text-wrap: pretty;
}

.yer {
  font-weight: 480;
}

.geri {
  flex: none;
  color: var(--uyari);
  font-weight: 740;
}

.orb {
  flex: none;
  max-width: 30%;
  color: var(--ikincil);
  font-size: 0.9375rem;
  font-variant-numeric: tabular-nums;
  line-height: 1.5;
}

.im.eksen {
  font-size: 0.875rem;
  font-weight: 740;
}

.im.uyumlu {
  color: var(--uyumlu);
}

.im.gergin {
  color: var(--gergin);
}

.denge {
  display: grid;
  gap: 0.75rem;
}

.cubuk-satir {
  display: grid;
  grid-template-columns: minmax(4.75rem, 25%) minmax(0, 1fr) 1.75rem;
  align-items: center;
  gap: 0.75rem;
  font-weight: 600;
}

.cubuk-satir span {
  overflow-wrap: anywhere;
}

.cubuk-satir b {
  font-variant-numeric: tabular-nums;
  text-align: end;
}

.cubuk {
  height: 0.875rem;
  padding: 3px;
  border-radius: 99px;
  background: var(--oyuk-zemin);
  box-shadow: var(--oyuk);
}

.cubuk i {
  display: block;
  height: 100%;
  border-radius: 99px;
}

.cubuk i.el-fire {
  background: var(--ates);
}

.cubuk i.el-earth {
  background: var(--toprak);
}

.cubuk i.el-air {
  background: var(--hava);
}

.cubuk i.el-water {
  background: var(--su);
}

.denge-not {
  margin-top: 0.25rem;
  line-height: 1.5;
  text-wrap: pretty;
}
</style>

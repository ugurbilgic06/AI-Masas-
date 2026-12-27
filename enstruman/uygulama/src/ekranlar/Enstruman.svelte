<script lang="ts">
  // Enstrüman sayfası: renk alanında çizim, ad ve katman, tanıtım, akort düzenleri, dersler (Tam kurs) ve çalındığı yerler.
  // Alttaki ana düğme ücretsiz derstir (Tam kurs); canlı hoca ikincil ve kalan dakikayı gösterir. Diğer enstrümanlarda
  // ana iş canlı hocayla tanışmaktır.
  import { t } from "../dil/dil";
  import DersIndir from "./DersIndir.svelte";
  import { ui } from "../cekirdek/uygulama.svelte";
  import { dersBasligi, enstrumanAdi, secenekAdi, tanitMetin, telAdi } from "../icerik/katalog";
  import { katmanRozeti, koken, telefonDuyar, ulkeAdi } from "../icerik/kesif";
  import { adCevir } from "../muzik/nota";
  import { calgiTuru, ulkeGruplari } from "../icerik/gruplar";
  import AileSimgesi from "../tasarim/bilesenler/AileSimgesi.svelte";
  import Bayrak from "../tasarim/bilesenler/Bayrak.svelte";
  import HocaKarti from "../tasarim/bilesenler/HocaKarti.svelte";
  import EnstrumanResmi from "../tasarim/bilesenler/EnstrumanResmi.svelte";
  import Simge from "../tasarim/bilesenler/Simge.svelte";
  import AnaSayfaDugmesi from "../tasarim/bilesenler/AnaSayfaDugmesi.svelte";

  let { id, ulke }: { id: string; ulke?: string } = $props();

  const e = $derived(ui.enstruman(id));
  const k = $derived(ui.katalog);
  const dersler = $derived(e ? ui.dersleri(e.id) : []);
  const siradaki = $derived(e && dersler.length ? ui.siradakiDers(e.id) : undefined);
  const bitenDers = $derived(dersler.filter((d) => ui.dersTamamMi(d)).length);
  const basladi = $derived(dersler.some((d) => (ui.kayit.ilerleme[d.id]?.tamam.length ?? 0) > 0));
  const kalanSn = $derived(ui.durum.kalan_sn);
  const kalanDk = $derived(kalanSn != null ? Math.max(0, Math.floor(kalanSn / 60)) : null);
  const bolge = $derived(e ? secenekAdi(k.bolgeler.find((b) => b.id === e.bolge)) : "");
  const sistem = $derived(e?.sistem ? secenekAdi(k.sistemler.find((s) => s.id === e.sistem)) : "");
  const ETIKET: Record<string, string> = { dunya: t("Dünyada yaygın"), yukselen: t("İlgisi artıyor"), ucuz: t("Uygun fiyatlı") };

  const tur = $derived(e && calgiTuru(e));
  const seciliUlke = $derived(ulke && e?.ulke.includes(ulke) ? ulke : undefined);
  const yerler = $derived.by(() => {
    const gruplar = ulkeGruplari(k);
    const kodlar = e?.ulke ?? [];
    return [...new Set(seciliUlke ? [seciliUlke, ...kodlar] : kodlar)].map((kod) => ({
      kod, bolge: gruplar.find((g) => g.kod === kod)?.bolge ?? e?.bolge ?? "",
    }));
  });

  function derseGir(dersId: string, canli = false) {
    if (!e) return;
    ui.enstrumanSec(e.id);
    ui.git({ ad: "ders", id: dersId, canli });
  }

  function hoca() {
    if (!e) return;
    if (kalanDk === 0) ui.git({ ad: "abonelik", ek: ui.aboneMi });
    else if (siradaki) derseGir(siradaki.id, true);
    else ui.git({ ad: "ders", id: `tanis-${e.id}`, canli: true });
  }
</script>

<main class="ekran enstruman">
  <header class="ust-cubuk">
    <button type="button" class="ikon-dugme cerceveli" aria-label={t("Geri")} onclick={() => ui.geri()}><Simge ad="geri" /></button>
    <span class="orta-baslik">{seciliUlke ? ulkeAdi(seciliUlke) : bolge}</span>
    <AnaSayfaDugmesi />
  </header>

  {#if e}
    <div class="sayfa">
      <div class="kahraman alan aile-{e.aile}">
        <EnstrumanResmi {e} olcek={0.94} />
      </div>

      <div class="ad-satir">
        <h1 class="h1">{enstrumanAdi(e)}</h1>
        <span class={["rozet", { tam: e.katman === "tam", yakinda: e.katman === "baslangic" }]}>{katmanRozeti(k, e)}</span>
      </div>
      <p class="koken">{koken(k, e, seciliUlke)}{#if sistem}{" · "}{sistem}{/if}</p>
      {#if seciliUlke && bolge}<p class="koken">{t("Katalog bölgesi")} · {bolge}</p>{/if}
      <p class="tanit">{tanitMetin(e)}</p>

      <div class="etiketler">
        {#if telefonDuyar(e)}<span class="rozet iyi"><Simge ad="dalga" boyut={14} kalinlik={2} /> {t("Telefon dinler")}</span>{/if}
        {#each e.etiket as et (et)}{#if ETIKET[et]}<span class="rozet">{ETIKET[et]}</span>{/if}{/each}
      </div>

      {#if tur}
        <button type="button" class="tur-bag" data-alttur={tur.id} onclick={() => ui.git({ ad: "koleksiyon", k: { tur: "aile", id: tur.aile, altTur: tur.id } })}>
          <AileSimgesi aile={e.aile} boyut={21} /><span class="dolgu">{t(tur.ad)}</span><Simge ad="sag" boyut={16} />
        </button>
      {/if}

      {#if e.akortlar?.length}
        <section class="bolum">
          <div class="bolum-baslik">
            <h2 class="h2">{t("Akort düzenleri")}</h2>
            <button type="button" class="ikon-dugme" aria-label={t("Akort et")} onclick={() => ui.git({ ad: "araclar", sekme: "akort", enst: e.id })}><Simge ad="akort" /></button>
          </div>
          <ul class="akortlar">
            {#each e.akortlar as a (a.id)}
              <li>
                <button type="button" class="akort" onclick={() => ui.git({ ad: "araclar", sekme: "akort", enst: e.id })}>
                  <b>{secenekAdi(a)}</b>
                  <small class="notalar">{a.teller.map((n, i) => (telAdi(a, i) ? `${telAdi(a, i)}: ` : "") + adCevir(n, ui.adlandirma, !a.oktavsiz)).join(" · ")}</small>
                </button>
              </li>
            {/each}
          </ul>
        </section>
      {/if}

      {#if e.ekDersSurumu}
        <DersIndir id={e.id} surum={e.ekDersSurumu} />
      {/if}
      {#if dersler.length}
        <section class="bolum">
          <div class="bolum-baslik">
            <h2 class="h2">{t("Dersler")}</h2>
            <span class="hap sayi">{t("Çırak")} · {bitenDers}/{dersler.length}</span>
          </div>
          <span class="iz" role="progressbar" aria-valuemin={0} aria-valuemax={dersler.length} aria-valuenow={bitenDers} aria-label={t("{0}/{1} ders bitti", bitenDers, dersler.length)}>
            <i style:width="{(100 * bitenDers) / dersler.length}%"></i>
          </span>
          <ol class="yol">
            {#each dersler as d (d.id)}
              {const bitti = $derived(ui.dersTamamMi(d))}
              <li>
                <button type="button" class={["yol-satir", { bitti, siradaki: d.id === siradaki?.id }]} onclick={() => derseGir(d.id)}>
                  <span class="numara sayi" aria-hidden="true">{#if bitti}<Simge ad="tamam" boyut={16} kalinlik={2.4} />{:else}{d.sira}{/if}</span>
                  <span class="dolgu">{dersBasligi(d)}</span>
                  <span class="sure sayi">{t("{0} dk", d.dk)}</span>
                  <Simge ad="sag" boyut={18} />
                </button>
              </li>
            {/each}
          </ol>
        </section>
      {:else if e.katman === "baslangic"}
        <p class="kart yakinda">{t("Bu enstrümanın başlangıç dersleri hazırlanıyor. Şimdilik canlı hocayla tanışabilir, sorularını sorabilirsin.")}</p>
      {/if}

      {#if yerler.length}
        <section class="bolum">
          <h2 class="h3">{t("Çalındığı yerler")}</h2>
          <div class="cipler yerler">
            {#each yerler as { kod, bolge } (kod)}
              <button type="button" class={["cip", { sec: kod === seciliUlke }]} data-ulke={kod} onclick={() => ui.git({ ad: "koleksiyon", k: { tur: "ulke", id: kod, bolge } })}>
                <Bayrak {kod} />{ulkeAdi(kod)}
              </button>
            {/each}
          </div>
        </section>
      {/if}
    </div>

    <div class="alt-alan">
      <div class="sayfa ic">
        {#if siradaki}
          <button type="button" class="dugme" onclick={() => derseGir(siradaki.id)}>{basladi ? t("Derse devam et") : t("1. derse başla")}<Simge ad="ileri" boyut={20} /></button>
          <HocaKarti ayrinti baslik={kalanDk === 0 ? t("Canlı hoca süren bitti: dakika al") : t("Canlı hocayla çal")} onclick={hoca}>
            {#if kalanDk}{t("{0} dk kaldı", kalanDk)}{/if}
          </HocaKarti>
        {:else if !e.ekDersSurumu}
          <HocaKarti ayrinti baslik={kalanDk === 0 ? t("Dakika al") : t("Canlı hocayla tanış")} onclick={hoca} />
          <p class="kucuk soluk-yazi hoca-not">
            {#if kalanDk}{t("Hocan bu enstrümanın tarihini ve sesini anlatır, sorularını yanıtlar · {0} dk kaldı", kalanDk)}{:else}{t("Hocan bu enstrümanın tarihini ve sesini anlatır, sorularını yanıtlar.")}{/if}
          </p>
        {/if}
      </div>
    </div>
  {/if}
</main>

<style>
  .enstruman {
    display: flex;
    flex-direction: column;
  }

  .enstruman > .sayfa {
    flex: 1 0 auto;
    padding-bottom: 24px;
  }

  .bosluk-44 {
    flex: 0 0 44px;
  }

  .kahraman {
    height: clamp(164px, 26vh, 260px);
    box-shadow: var(--golge-kart);
    margin-top: 4px;
    border-radius: var(--r-kart);
  }

  .ad-satir {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 8px 12px;
    margin-top: 16px;
  }

  .koken {
    margin-top: 4px;
    color: var(--ikincil);
    font-size: 13.5px;
  }

  .tanit {
    margin-top: 12px;
    font-size: 16px;
    line-height: 1.55;
  }

  .etiketler {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    margin-top: 12px;
  }

  .etiketler:empty {
    display: none;
  }

  .bolum {
    margin-top: 24px;
  }

  .bolum-baslik {
    align-items: center;
  }

  .akortlar {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
    gap: 10px;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .akort {
    display: flex;
    flex-direction: column;
    gap: 4px;
    width: 100%;
    height: 100%;
    min-height: 65px;
    padding: 10px 12px;
    border: 1px solid var(--kontrol-cizgi);
    border-radius: 15px;
    background: var(--beyaz);
    color: var(--murekkep);
    text-align: start;
  }

  .akort b {
    font-size: 13.5px;
    font-weight: 700;
    line-height: 1.3;
  }

  .notalar {
    color: var(--ikincil);
    font-size: 13px;
    line-height: 1.4;
    direction: ltr;
    unicode-bidi: isolate;
  }

  .hap {
    flex: none;
    padding: 6px 10px;
    border-radius: 99px;
    background: var(--keten);
    font-size: 13px;
    font-weight: 650;
  }

  .iz {
    display: block;
    height: 6px;
    overflow: hidden;
    border-radius: 6px;
    background: var(--keten);
  }

  .iz i {
    display: block;
    height: 100%;
    border-radius: inherit;
    background: var(--vurgu-yazi);
  }

  .yol {
    margin: 12px 0 0;
    padding: 0 12px;
    border: 1px solid var(--cizgi);
    border-radius: var(--r-kart);
    background: var(--beyaz);
    box-shadow: var(--golge-kart);
    list-style: none;
  }

  .yol-satir {
    display: flex;
    align-items: center;
    gap: 12px;
    width: 100%;
    min-height: 68px;
    padding: 8px 0;
    color: var(--murekkep);
    font-size: 15px;
    font-weight: 600;
    text-align: start;
  }

  li + li .yol-satir {
    border-top: 1px solid var(--cizgi);
  }

  .numara {
    display: grid;
    flex: none;
    place-items: center;
    width: 37px;
    height: 37px;
    border-radius: 50%;
    border: 1px solid var(--cizgi);
    background: var(--ikincil-dugme);
    color: var(--ikincil);
    font-size: 13px;
    font-weight: 700;
  }

  .siradaki .numara {
    background: var(--bakir);
    color: var(--vurgu-ustu);
  }

  .bitti .numara {
    background: var(--basari-zemin);
    color: var(--basari);
  }

  .sure {
    flex: none;
    color: var(--ikincil);
    font-size: 13px;
    font-weight: 500;
  }

  .yol-satir > :global(svg:last-child) {
    flex: none;
    color: var(--ikincil);
  }

  .yakinda {
    margin-top: 24px;
    padding: 16px;
    color: var(--ikincil);
  }

  .tur-bag {
    display: flex;
    align-items: center;
    gap: 12px;
    width: 100%;
    min-height: 54px;
    margin-top: 18px;
    border-block: 1px solid var(--cizgi);
    color: var(--vurgu-yazi);
    font-size: 15px;
    font-weight: 600;
    text-align: start;
  }
  .yerler { margin-top: 8px; }
  .yerler .cip { max-width: 100%; white-space: normal; }

  .ic {
    display: grid;
    gap: 8px;
    padding: 0;
  }

  .ic .dugme {
    width: 100%;
  }

  .hoca-not {
    text-align: center;
  }
</style>

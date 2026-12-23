<script lang="ts">
  // Keşfet (2.0 ana sayfa): kaldığın yer, sonra dünyada ve sosyal medyada öne çıkan işler. Her kartın fotoğrafı
  // ve tarifi Atölyem'in kendi örnek çalışmasıdır; platform, etiket ve kaynak olduğu gibi yazılır (izlenme
  // sayısı uydurulmaz). "Hocayla yap" projeyi açar, oradan canlı derse geçilir.
  import { DIL, dilSec, INGILIZCE, MARKA, seviyeAdi, t } from "../cekirdek/dil";
  import { SUNUCU } from "../cekirdek/ortam";
  import { metinPaylas } from "../cekirdek/platform";
  import Simge from "../tasarim/bilesenler/Simge.svelte";
  import Ilerleme from "../tasarim/bilesenler/Ilerleme.svelte";
  import ProjeGorsel from "../tasarim/bilesenler/ProjeGorsel.svelte";
  import UstMarka from "../tasarim/bilesenler/UstMarka.svelte";
  import {
    akisKartlari,
    atolyeBilgi,
    atolyeler,
    bildir,
    davet,
    ilkKez,
    ilkProje,
    dersBaslat,
    git,
    ilerlemeOku,
    kaydedildiMi,
    kaydetDegistir,
    kayit,
    panelAc,
    projeBasladi,
    projeBitti,
    projeBul,
    sekmeAc,
    tumProjeler,
  } from "../cekirdek/uygulama.svelte";
  import { kareAl } from "../cekirdek/depo";
  import { VARSAYILAN_VURGU, sonDers, vurguRenkleri } from "../cekirdek/yardimci";
  import { SERBEST, atolyesi, type Proje } from "../icerik/tipler";
  import type { AkisKarti } from "../cekirdek/api";

  /** Kaldığın yer: son çalışılan yarım proje; yoksa başka bir yarım proje. */
  const devam = $derived.by(() => {
    const yarim = (p: Proje | null) => !!p && p.id !== SERBEST && !projeBitti(p) && projeBasladi(p);
    const son = projeBul(kayit.son_proje);
    if (son && yarim(son)) return son;
    return (
      Object.entries(kayit.ilerleme)
        .filter(([, il]) => il.son)
        .sort((a, b) => (b[1].son ?? 0) - (a[1].son ?? 0))
        .map(([id]) => projeBul(id))
        .find((p) => yarim(p)) ?? null
    );
  });
  const il = $derived(devam ? ilerlemeOku(devam.id) : null);

  let secili = $state<string | null>(null);
  const kartlar = $derived(akisKartlari());
  const filtreler = $derived(atolyeler().filter((a) => kartlar.some((k) => k.atolye === a.id)));
  const gorunen = $derived(secili ? kartlar.filter((k) => k.atolye === secili) : kartlar);
  const projeSayisi = $derived(tumProjeler().length);

  function etiketi(k: AkisKarti): string {
    if (k.tur === "kultur") return [t("DÜNYADAN"), k.bolge].filter(Boolean).join(" · ");
    return [k.platform, k.etiket].filter(Boolean).join(" · ");
  }

  function meta(p: Proje): string {
    return [atolyeBilgi(atolyesi(p))?.ad, seviyeAdi(p.seviye), p.sure_dk ? t("~{n} dk", { n: p.sure_dk }) : ""].filter(Boolean).join(" · ");
  }

  async function paylas(k: AkisKarti, p: Proje) {
    const adres = `https://${SUNUCU}/i/akis${INGILIZCE ? "?dil=en" : ""}`;
    const s = await metinPaylas(t("{baslik}: {proje}. {marka} ile canlı hocayla adım adım yapıyorum: {adres}", { baslik: k.baslik, proje: p.baslik, marka: MARKA, adres }));
    if (s === "kopyalandi") bildir(t("Yazı kopyalandı. İstediğin yere yapıştırabilirsin."));
  }
</script>

<div class="ekran kesfet sekmeli">
  <UstMarka />

  <!-- Dil ana sayfada seçilir (Mirac 21 Ara 2026: ülkede başka dil konuşanlar da var). Seçim saklanır, uygulama yeniden yüklenir. -->
  <div class="dil segment" role="radiogroup" aria-label="Dil · Language">
    <button role="radio" lang="tr" aria-checked={DIL === "tr"} class={{ secili: DIL === "tr" }} onclick={() => dilSec("tr")}>Türkçe</button>
    <button role="radio" lang="en" aria-checked={DIL === "en"} class={{ secili: DIL === "en" }} onclick={() => dilSec("en")}>English</button>
  </div>

  {#if devam && il}
    {const renk = $derived(vurguRenkleri(devam.renk ?? VARSAYILAN_VURGU))}
    <section class="devam" style:--vurgu={renk.vurgu} style:--vurgu-yazi={renk.yazi} style:--vurgu-zemin={renk.zemin}>
      <button class="devam-foto" onclick={() => git("proje", devam)} aria-label={devam.baslik}><ProjeGorsel proje={devam} kare={kareAl(devam.id)} /></button>
      <div class="devam-yazi">
        <span class="etiket">{t("Kaldığın yer")}{#if il.son}{" · "}{sonDers(il.son)}{/if}</span>
        <b>{devam.baslik}</b>
        <span class="devam-cubuk">
          <Ilerleme toplam={devam.adimlar.length} tamam={il.tamam} simdi={il.adim} />
          <span class="mono">{t("{tamam}/{n} adım", { tamam: il.tamam.length, n: devam.adimlar.length })}</span>
        </span>
      </div>
      <button class="dugme ikincil devam-dugme" onclick={() => dersBaslat(devam)}>{t("Derse devam et")}<Simge ad="ileri" boyut={18} /></button>
    </section>
  {:else if ilkKez()}
    {const ilk = $derived(ilkProje())}
    <section class="ilk">
      <h1 class="h2">{t("Ne yapmak istersin?")}</h1>
      <p>{t("Beğendiğin işe dokun, canlı hocan kameradan işine bakıp adım adım anlatsın.")}</p>
      {#if ilk}
        {const renk = $derived(vurguRenkleri(ilk.renk ?? VARSAYILAN_VURGU))}
        <article class="devam ilk-kart" style:--vurgu={renk.vurgu} style:--vurgu-yazi={renk.yazi} style:--vurgu-zemin={renk.zemin}>
          <button class="devam-foto" onclick={() => git("proje", ilk)} aria-label={ilk.baslik}><ProjeGorsel proje={ilk} /></button>
          <div class="devam-yazi">
            <span class="etiket">{t("İLK DERS İÇİN")}</span>
            <b>{ilk.baslik}</b>
            <span class="mono ilk-meta">{meta(ilk)}</span>
          </div>
          <button class="dugme devam-dugme" onclick={() => git("proje", ilk)}>{t("Başla")}<Simge ad="ileri" boyut={18} /></button>
        </article>
      {/if}
      {#if davet.acik && davet.girebilir}
        <button class="dugme ince" onclick={() => panelAc("davet")}>{t("Davet kodun var mı?")}</button>
      {/if}
    </section>
  {/if}

  <section class="akis">
    <div class="bolum-bas">
      <h2 class="h3">{t("Şu an öne çıkanlar")}</h2>
      <span>{t("HAFTALIK")}</span>
    </div>
    {#if filtreler.length > 1}
      <div class="cipler">
        <button class={["cip", { secili: !secili }]} aria-pressed={!secili} onclick={() => (secili = null)}>{t("Hepsi")}</button>
        {#each filtreler as a (a.id)}
          <button class={["cip", { secili: secili === a.id }]} aria-pressed={secili === a.id} onclick={() => (secili = a.id)} style:--kare={a.renk ?? "var(--cizgi-guclu)"}>
            <i class="renk-kare"></i>{a.kisa}
          </button>
        {/each}
      </div>
    {/if}

    <div class="kartlar">
      {#each gorunen as k (k.id)}
        {const p = $derived(projeBul(k.proje))}
        {#if p}
          {const renk = $derived(vurguRenkleri(p.renk ?? VARSAYILAN_VURGU))}
          <article class="kart" style:--vurgu={renk.vurgu} style:--vurgu-yazi={renk.yazi} style:--vurgu-zemin={renk.zemin}>
            <button class="kart-foto" onclick={() => git("proje", p)} aria-label={p.baslik}>
              <ProjeGorsel proje={p} />
              <span class="kaynak-etiket mono" lang={k.tur === "kultur" ? undefined : "en"}>{etiketi(k)}</span>
              <span class="ornek mono">{t("Örnek çalışma")}</span>
            </button>
            <h3 class="kart-baslik">{k.baslik}</h3>
            <p class="kart-metin">{k.metin}</p>
            {#if k.kaynak}<p class="kaynak mono">{t("Kaynak: {kaynak}", { kaynak: k.kaynak })}</p>{/if}
            <p class="proje-meta mono" style:--kare={atolyeBilgi(atolyesi(p))?.renk ?? "var(--cizgi-guclu)"}><i class="renk-kare"></i>{meta(p)}</p>
            <div class="eylem">
              <button class="dugme" onclick={() => git("proje", p)}>{t("Hocayla yap")}<Simge ad="ileri" boyut={22} /></button>
              <button class={["ikon-dugme kutu", { dolu: kaydedildiMi(p.id) }]} onclick={() => kaydetDegistir(p)} aria-pressed={kaydedildiMi(p.id)} aria-label={kaydedildiMi(p.id) ? t("Kaydedildi") : t("Kaydet")}>
                <Simge ad={kaydedildiMi(p.id) ? "kaydedildi" : "kaydet"} />
              </button>
              <button class="ikon-dugme kutu" onclick={() => paylas(k, p)} aria-label={t("Paylaş")}><Simge ad="paylas" /></button>
            </div>
          </article>
        {/if}
      {/each}
    </div>

    <button class="dugme ikincil hepsi" onclick={() => sekmeAc("atolyeler")}>
      <span>{t("Bütün atölyeler")}<small class="mono">{t("{n} proje", { n: projeSayisi })}</small></span>
      <Simge ad="ileri" boyut={22} />
    </button>
  </section>
</div>

<style>
  .dil {
    align-self: flex-end;
    margin: 0 var(--kenar) 10px 0;
  }

  .devam {
    display: grid;
    grid-template-columns: 64px minmax(0, 1fr);
    grid-template-areas: "foto yazi" "dugme dugme";
    gap: 12px 14px;
    margin: 4px var(--kenar) 0;
    padding: 14px;
    border-radius: 12px;
    background: var(--beyaz);
    box-shadow: inset 0 0 0 1px var(--cizgi);
  }

  .devam-foto {
    grid-area: foto;
    width: 64px;
    height: 64px;
    min-height: 64px;
    overflow: hidden;
    border-radius: var(--foto-kose);
    background: var(--alan);
  }

  .devam-yazi {
    grid-area: yazi;
    display: flex;
    flex-direction: column;
    gap: 3px;
    min-width: 0;
  }

  .devam-yazi .etiket {
    font-size: 11px;
  }

  .devam-yazi b {
    font-size: 19px;
    font-weight: 720;
    font-stretch: 88%;
    line-height: 1.2;
    overflow-wrap: anywhere;
  }

  .devam-cubuk {
    display: flex;
    align-items: center;
    gap: 10px;
    margin-top: 2px;
  }

  .devam-cubuk .mono {
    flex: none;
    color: var(--ikincil);
    font-size: 11.5px;
  }

  .devam-dugme {
    grid-area: dugme;
    min-height: 48px;
    font-size: 16.5px;
  }

  .ilk {
    padding: 6px var(--kenar) 0;
  }

  .ilk-kart {
    margin: 16px 0 4px;
  }

  .ilk-meta {
    color: var(--ikincil);
    font-size: 11.5px;
  }

  .ilk p {
    margin-top: 8px;
    color: var(--ikincil);
    font-size: 16.5px;
    line-height: 1.42;
  }

  .ilk > .dugme {
    margin-top: 6px;
    justify-content: flex-start;
    padding-left: 0;
    color: var(--murekkep);
  }

  .akis {
    padding-top: 28px;
  }

  .akis > .bolum-bas {
    margin: 0 var(--kenar);
  }

  .akis > .cipler {
    margin-top: 14px;
  }

  .cip .renk-kare {
    width: 9px;
    height: 9px;
  }

  .kartlar {
    margin: 0 var(--kenar);
  }

  .kart {
    margin-top: 22px;
    padding-bottom: 22px;
    border-bottom: 1px solid var(--cizgi);
  }

  .kart-foto {
    position: relative;
    display: block;
    width: 100%;
    aspect-ratio: 4 / 3;
    overflow: hidden;
    border-radius: var(--foto-kose);
    background: var(--alan);
  }

  .kart-foto:active {
    opacity: 0.94;
  }

  .kaynak-etiket,
  .ornek {
    position: absolute;
    max-width: calc(100% - 20px);
    padding: 6px 9px 5px;
    background: var(--kagit);
    color: var(--murekkep);
    font-size: 11px;
    font-weight: 650;
    line-height: 1.3;
    letter-spacing: 0.04em;
    text-align: left;
    text-transform: uppercase;
    overflow-wrap: anywhere;
  }

  .kaynak-etiket {
    top: 10px;
    left: 10px;
    box-shadow: inset 0 0 0 1px var(--murekkep);
  }

  .ornek {
    right: 10px;
    bottom: 10px;
    padding: 4px 7px 3px;
    background: var(--murekkep);
    color: var(--beyaz);
    font-size: 10px;
    font-weight: 550;
  }

  .kart-baslik {
    margin-top: 14px;
    font-size: 25px;
    font-weight: 780;
    font-stretch: 76%;
    line-height: 1.08;
    letter-spacing: -0.02em;
    text-wrap: balance;
  }

  .kart-metin {
    margin-top: 7px;
    font-size: 16px;
    line-height: 1.42;
  }

  .kaynak {
    margin-top: 7px;
    color: var(--ikincil);
    font-size: 11.5px;
    line-height: 1.4;
  }

  .proje-meta {
    display: flex;
    align-items: center;
    gap: 7px;
    margin-top: 10px;
    color: var(--ikincil);
    font-size: 11.5px;
    font-weight: 550;
    text-transform: uppercase;
  }

  .eylem {
    display: grid;
    grid-template-columns: minmax(0, 1fr) 48px 48px;
    gap: 8px;
    margin-top: 14px;
  }

  .eylem .dugme {
    min-height: 52px;
    font-size: 17px;
  }

  .kutu {
    width: 48px;
    height: 52px;
    min-height: 52px;
    border-radius: var(--dugme-kose);
    box-shadow: inset 0 0 0 1.25px var(--cizgi-guclu);
  }

  .kutu.dolu {
    background: var(--murekkep);
    box-shadow: none;
    color: var(--beyaz);
  }

  .hepsi {
    width: auto;
    margin: 26px var(--kenar) 0;
  }

  .hepsi small {
    display: block;
    margin-top: 3px;
    color: var(--ikincil);
    font-size: 12px;
    font-weight: 500;
    text-transform: uppercase;
  }

  /* Açılmış iPhone Duo ve tablet: kartlar iki sütun, düğmeler aynı hizada. */
  @media (min-width: 600px) {
    .kartlar {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      column-gap: 20px;
    }

    .kart {
      display: flex;
      flex-direction: column;
    }

    .eylem {
      margin-top: auto;
      padding-top: 14px;
    }
  }
</style>

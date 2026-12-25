<script lang="ts">
  // Çalış (ana sayfa): selam ve enstrüman seçici, kaldığın yerden devam (limon kart), canlı hoca (pembe kart),
  // günlük hedef ve seri, ders yolu, akort ve metronom. Öncelik sırası: devam et, hoca, ilerleme, başka ders, araç.
  import { t } from "../dil/dil";
  import DersIndir from "./DersIndir.svelte";
  import { ui } from "../cekirdek/uygulama.svelte";
  import { planAdi } from "../cekirdek/magaza";
  import { dersBasligi, enstrumanAdi } from "../icerik/katalog";
  import { PATLAMA } from "../tasarim/resimler";
  import EnstrumanResmi from "../tasarim/bilesenler/EnstrumanResmi.svelte";
  import EnstrumanRozeti from "../tasarim/bilesenler/EnstrumanRozeti.svelte";
  import AileSimgesi from "../tasarim/bilesenler/AileSimgesi.svelte";
  import Isaret from "../tasarim/bilesenler/Isaret.svelte";
  import Panel from "../tasarim/bilesenler/Panel.svelte";
  import Simge from "../tasarim/bilesenler/Simge.svelte";

  const e = $derived(ui.seciliEnstruman);
  const benim = $derived(ui.kayit.enstrumanlar.map((id) => ui.enstruman(id)).filter((x) => !!x));
  const dersler = $derived(e ? ui.dersleri(e.id) : []);
  const siradaki = $derived(e ? ui.siradakiDers(e.id) : undefined);
  const il = $derived(siradaki ? ui.kayit.ilerleme[siradaki.id] : undefined);
  const yapilan = $derived(il?.tamam.length ?? 0);
  const kalanSn = $derived(ui.durum.kalan_sn);
  const kalanDk = $derived(kalanSn != null ? Math.max(0, Math.floor(kalanSn / 60)) : null);
  const hedefDk = $derived(ui.kayit.ayar.gunluk ?? 10);
  const bugunDk = $derived(Math.floor(ui.bugun / 60));
  const hedefOran = $derived(Math.min(1, bugunDk / hedefDk));
  const bitenDers = $derived(dersler.filter((d) => ui.dersTamamMi(d)).length);
  let secici = $state(false);

  function selam(): string {
    const s = new Date().getHours();
    return s < 5 ? t("İyi geceler") : s < 12 ? t("Günaydın") : s < 18 ? t("İyi günler") : t("İyi akşamlar");
  }

  function hocaAc() {
    if (kalanDk === 0) ui.git({ ad: "abonelik", ek: ui.aboneMi });
    else if (siradaki) ui.git({ ad: "ders", id: siradaki.id, canli: true });
    else if (e) ui.git({ ad: "enstruman", id: e.id });
  }

  function sec(id: string) {
    ui.enstrumanSec(id);
    secici = false;
  }
</script>

<main class="ekran sekmeli calis">
  <div class="sayfa">
    <header class="baslik">
      <h1 class="h1 dolgu">{selam()}</h1>
      {#if e}
        <button type="button" class="secici" aria-haspopup="dialog" onclick={() => (secici = true)}>
          <AileSimgesi aile={e.aile} boyut={18} />
          <span class="secici-ad">{enstrumanAdi(e)}</span>
          <Simge ad="asagi" boyut={16} />
        </button>
      {/if}
    </header>

    {#if e?.ekDersSurumu}
      <DersIndir id={e.id} surum={e.ekDersSurumu} />
    {/if}
    {#if e && siradaki}
      <section class="devam">
        <svg class="patlama" viewBox="0 0 100 100" aria-hidden="true">{@html PATLAMA}</svg>
        <span class="devam-resim"><EnstrumanResmi {e} daire={false} olcek={1} /></span>
        <p class="devam-etiket">{yapilan ? t("Kaldığın yerden devam") : t("Sıradaki ders")}</p>
        <h2 class="devam-baslik">{dersBasligi(siradaki)}</h2>
        <p class="devam-alt">{enstrumanAdi(e)} · {t("Ders {0}", siradaki.sira)} · {t(siradaki.seviye)}</p>
        <div class="devam-ilerleme">
          <span class="iz" role="progressbar" aria-valuemin={0} aria-valuemax={siradaki.adimlar.length} aria-valuenow={yapilan} aria-label={t("{0}/{1} alıştırma", yapilan, siradaki.adimlar.length)}>
            <i style:width="{(100 * yapilan) / siradaki.adimlar.length}%"></i>
          </span>
          <span class="sayi">{yapilan ? t("Adım {0}/{1}", Math.min(yapilan + 1, siradaki.adimlar.length), siradaki.adimlar.length) : t("{0} dk", siradaki.dk)}</span>
        </div>
        <button type="button" class="dugme koyu kucuk-dugme orta devam-dugme" onclick={() => ui.git({ ad: "ders", id: siradaki.id })}>
          {yapilan ? t("Devam et") : t("Derse başla")}<Simge ad="ileri" boyut={18} />
        </button>
      </section>
    {:else if e && !e.ekDersSurumu}
      <section class="devam tanis">
        <span class="devam-resim"><EnstrumanResmi {e} daire={false} olcek={1} /></span>
        <p class="devam-etiket">{e.katman === "baslangic" ? t("Dersleri yakında") : t("Bu enstrümanla tanış")}</p>
        <h2 class="devam-baslik">{enstrumanAdi(e)}</h2>
        <p class="devam-alt metin">{t("Canlı hoca bu enstrümanın tarihini, sesini ve nasıl çalındığını anlatır; sorularını yanıtlar.")}</p>
        <button type="button" class="dugme koyu kucuk-dugme orta devam-dugme" onclick={() => ui.git({ ad: "enstruman", id: e.id })}>
          {t("Enstrümana bak")}<Simge ad="ileri" boyut={18} />
        </button>
      </section>
    {:else if !e}
      <section class="kart bos">
        <p class="soluk-yazi">{t("Önce bir enstrüman seç.")}</p>
        <button type="button" class="dugme" onclick={() => ui.sekme("kesfet")}>{t("Enstrümanları keşfet")}</button>
      </section>
    {/if}

    {#if e}
      <button type="button" class="hoca-kart" onclick={hocaAc}>
        <span class="hoca-logo"><Isaret boyut={34} /></span>
        <span class="dolgu">
          <b>{kalanDk === 0 ? t("Dakika al") : t("Canlı hocayla çal")}</b>
          <small class="sayi">
            {#if kalanDk == null}{t("Canlı hoca")}{:else if kalanDk === 0}{t("Canlı hoca süren bitti")}{:else if ui.aboneMi}{t("{0} dk kaldı", kalanDk)} · {planAdi(ui.durum.plan)}{:else}{t("{0} dk kaldı", kalanDk)} · {t("Ücretsiz")}{/if}
          </small>
        </span>
        <Simge ad="ileri" boyut={22} />
      </button>
    {/if}

    <div class="ikili">
      <div class="durum-kutu">
        <svg class="halka" viewBox="0 0 44 44" aria-hidden="true">
          <circle cx="22" cy="22" r="18" fill="none" stroke="var(--cizgi)" stroke-width="5" />
          <circle cx="22" cy="22" r="18" fill="none" stroke="var(--vurgu-yazi)" stroke-width="5" stroke-linecap="round" stroke-dasharray="{hedefOran * 113.1} 113.1" transform="rotate(-90 22 22)" />
          {#if hedefOran >= 1}<path d="m15 22 5 5 9-10" fill="none" stroke="var(--vurgu-yazi)" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" />{/if}
        </svg>
        <span class="dolgu" role="img" aria-label={t("Bugün {0}/{1} dk", bugunDk, hedefDk)}>
          <b class="sayi">{bugunDk} / {hedefDk} {t("dk")}</b>
          <small>{t("Bugünkü hedef")}</small>
        </span>
      </div>
      <div class="durum-kutu">
        <span class="alev" aria-hidden="true"><Simge ad="alev" boyut={22} /></span>
        <span class="dolgu" role="img" aria-label={t("{0} gün seri", ui.seri)}>
          <b class="sayi">{ui.seri}</b>
          <small>{t("gün üst üste")}</small>
        </span>
      </div>
    </div>

    {#if e && dersler.length}
      <section class="bolum">
        <div class="bolum-baslik"><h2 class="h2">{t("Ders yolu")}</h2><span class="kucuk soluk-yazi sayi">{t("{0}/{1} ders bitti", bitenDers, dersler.length)}</span></div>
        <ol class="kart yol">
          {#each dersler as d (d.id)}
            {const n = $derived(ui.kayit.ilerleme[d.id]?.tamam.length ?? 0)}
            {const bitti = $derived(n >= d.adimlar.length)}
            <li>
              <button type="button" class={["yol-satir", { bitti, siradaki: d.id === siradaki?.id }]} onclick={() => ui.git({ ad: "ders", id: d.id })}>
                <span class="numara sayi" aria-hidden="true">{#if bitti}<Simge ad="tamam" boyut={16} kalinlik={2.4} />{:else}{d.sira}{/if}</span>
                <span class="dolgu"><b>{dersBasligi(d)}</b>{#if n && !bitti}<small>{t("{0}/{1} alıştırma", n, d.adimlar.length)}</small>{/if}</span>
                <span class="sure sayi">{bitti ? t("Bitti") : t("{0} dk", d.dk)}</span>
                <Simge ad="sag" boyut={18} />
              </button>
            </li>
          {/each}
        </ol>
      </section>
    {/if}

    <section class="bolum son">
      <div class="araclar">
        <button type="button" class="arac" onclick={() => ui.git({ ad: "araclar", sekme: "akort", enst: e?.id })}><Simge ad="akort" boyut={22} />{t("Akort")}</button>
        <button type="button" class="arac" onclick={() => ui.git({ ad: "araclar", sekme: "metronom" })}><Simge ad="metronom" boyut={22} />{t("Metronom")}</button>
      </div>
    </section>
  </div>
</main>

{#if secici}
  <Panel baslik={t("Enstrümanlarım")} kapat={() => (secici = false)}>
    <ul class="benim">
      {#each benim as b (b.id)}
        <li>
          <button type="button" class={["benim-satir", { sec: b.id === e?.id }]} aria-pressed={b.id === e?.id} onclick={() => sec(b.id)}>
            <EnstrumanRozeti e={b} boyut={52} />
            <span class="dolgu"><b>{enstrumanAdi(b)}</b><small>{b.ekDersSurumu && !ui.dersleri(b.id).length ? t("Dersleri hazır") : t("{0}/{1} ders bitti", ui.dersleri(b.id).filter((d) => ui.dersTamamMi(d)).length, ui.dersleri(b.id).length)}</small></span>
            {#if b.id === e?.id}<span class="isaret-tik"><Simge ad="tamam" boyut={16} kalinlik={2.6} /></span>{/if}
          </button>
        </li>
      {/each}
    </ul>
    <button type="button" class="dugme ikincil ekle" onclick={() => { secici = false; ui.sekme("kesfet"); }}><Simge ad="arti" boyut={20} /> {t("Başka bir enstrüman ekle")}</button>
  </Panel>
{/if}

<style>
  .baslik {
    display: flex;
    align-items: center;
    gap: 12px;
    padding-top: 18px;
  }

  .secici {
    display: inline-flex;
    flex: none;
    align-items: center;
    gap: 6px;
    max-width: 50%;
    min-height: 44px;
    padding: 6px 12px;
    border: 1px solid var(--kontrol-cizgi);
    border-radius: 999px;
    background: var(--beyaz);
    color: var(--murekkep);
    font-size: 14px;
    font-weight: 700;
  }

  .secici-ad {
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  /* Kaldığın yerden devam: limon alan, sağda büyük çizim ve sarı patlama. */
  .devam {
    position: relative;
    isolation: isolate;
    min-height: 212px;
    margin-top: 16px;
    padding: 17px 18px 16px;
    overflow: hidden;
    border-radius: 27px;
    background: var(--vurgu);
    color: #102e28;
  }

  .devam.tanis {
    background: var(--alan, var(--vurgu));
  }

  .patlama {
    position: absolute;
    z-index: -2;
    width: 150px;
    height: 150px;
    inset-block-start: 26px;
    inset-inline-end: -13px;
    color: var(--sari);
    fill: currentColor;
  }

  .devam-resim {
    position: absolute;
    z-index: -1;
    width: 144px;
    height: 156px;
    inset-block-start: 15px;
    inset-inline-end: -12px;
    transform: rotate(8deg);
  }

  .devam-resim :global(.alan) {
    background: transparent;
  }

  .devam-etiket {
    font-size: 13px;
    font-weight: 700;
  }

  .devam-baslik {
    max-width: min(220px, 62%);
    margin-top: 6px;
    font-family: var(--baslik);
    /* Dar telefonda (360 ve altı) uzun sözcük bölünmesin, yazı çizimin üstüne binmesin. */
    font-size: clamp(21px, 7vw, 27px);
    font-weight: 800;
    line-height: 1.04;
    letter-spacing: -0.033em;
    overflow-wrap: anywhere;
    text-wrap: balance;
  }

  .devam-alt {
    max-width: 62%;
    margin-top: 6px;
    font-size: 13px;
    font-weight: 600;
  }

  .devam-alt.metin {
    font-weight: 500;
    line-height: 1.4;
  }

  .devam-ilerleme {
    display: flex;
    align-items: center;
    gap: 10px;
    margin-top: 10px;
    font-size: 13px;
    font-weight: 700;
  }

  .iz {
    display: block;
    width: 85px;
    height: 5px;
    overflow: hidden;
    border-radius: 6px;
    background: rgb(16 46 40 / 20%);
  }

  .iz i {
    display: block;
    height: 100%;
    border-radius: inherit;
    background: #102e28;
  }

  .devam-dugme {
    margin-top: 12px;
    min-height: 46px;
    padding-inline: 18px;
  }

  /* Canlı hoca: pembe kart. */
  .hoca-kart {
    display: flex;
    align-items: center;
    gap: 13px;
    width: 100%;
    margin-top: 12px;
    padding: 12px 15px;
    border-radius: 21px;
    background: var(--hoca);
    color: #102e28;
    text-align: start;
  }

  .hoca-kart b {
    display: block;
    font-family: var(--baslik);
    font-size: 19px;
    font-weight: 800;
    line-height: 1.2;
    letter-spacing: -0.02em;
  }

  .hoca-kart small {
    display: block;
    margin-top: 2px;
    color: rgb(16 46 40 / 82%);
    font-size: 13px;
    font-weight: 600;
  }

  .hoca-logo {
    display: grid;
    flex: none;
    place-items: center;
    width: 48px;
    height: 48px;
    border-radius: 17px;
    background: var(--kagit-sabit);
  }

  .ikili {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
    gap: 10px;
    margin-top: 12px;
  }

  .durum-kutu {
    display: flex;
    align-items: center;
    gap: 10px;
    min-height: 66px;
    padding: 12px;
    border-radius: 18px;
    background: var(--keten);
  }

  .durum-kutu b {
    display: block;
    font-family: var(--baslik);
    font-size: 18px;
    font-weight: 800;
    line-height: 1.17;
  }

  .durum-kutu small {
    display: block;
    color: var(--ikincil);
    font-size: 12px;
    font-weight: 500;
    line-height: 1.3;
  }

  .halka {
    width: 40px;
    height: 40px;
  }

  .alev {
    display: grid;
    flex: none;
    place-items: center;
    width: 40px;
    height: 40px;
    border-radius: 50%;
    background: var(--sari);
    color: #102e28;
  }

  .bolum {
    margin-top: 24px;
  }

  .yol {
    padding: 2px 15px;
  }

  .yol-satir {
    display: flex;
    align-items: center;
    gap: 12px;
    width: 100%;
    min-height: 52px;
    padding: 9px 0;
    color: var(--murekkep);
    font-size: 14px;
    font-weight: 600;
    text-align: start;
  }

  li + li .yol-satir {
    border-top: 1px solid var(--cizgi);
  }

  .yol-satir b {
    display: block;
    font-weight: 600;
    line-height: 1.3;
  }

  .yol-satir small {
    display: block;
    color: var(--ikincil);
    font-size: 12.5px;
    font-weight: 500;
  }

  .sure {
    flex: none;
    color: var(--ikincil);
    font-size: 13px;
    font-weight: 500;
  }

  .numara {
    display: grid;
    flex: none;
    place-items: center;
    width: 29px;
    height: 29px;
    border-radius: 10px;
    background: var(--keten);
    color: var(--ikincil);
    font-size: 13px;
    font-weight: 700;
  }

  .siradaki .numara {
    background: var(--vurgu);
    color: #102e28;
  }

  .bitti .numara {
    background: var(--basari-zemin);
    color: var(--basari);
  }

  .bos {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 12px;
    margin-top: 16px;
    padding: 18px;
  }

  .araclar {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
    gap: 10px;
  }

  .arac {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
    min-height: 49px;
    border: 1px solid var(--kontrol-cizgi);
    border-radius: 16px;
    background: var(--beyaz);
    color: var(--murekkep);
    font-size: 14px;
    font-weight: 700;
  }

  .son {
    padding-bottom: 24px;
  }

  .benim {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }

  .benim-satir {
    display: flex;
    align-items: center;
    gap: 12px;
    width: 100%;
    padding: 8px;
    border: 1px solid var(--cizgi);
    border-radius: 18px;
    background: var(--beyaz);
    color: var(--murekkep);
    text-align: start;
  }

  .benim-satir.sec {
    border: 2px solid var(--vurgu-yazi);
    background: var(--vurgu-zemin);
    padding: 7px;
  }

  .benim-satir b {
    display: block;
    font-family: var(--baslik);
    font-size: 17px;
    font-weight: 800;
  }

  .benim-satir small {
    display: block;
    color: var(--ikincil);
    font-size: 13px;
  }

  .isaret-tik {
    display: grid;
    place-items: center;
    width: 26px;
    height: 26px;
    border-radius: 50%;
    background: #102e28;
    color: #fff;
  }

  .ekle {
    margin-top: 12px;
  }
</style>

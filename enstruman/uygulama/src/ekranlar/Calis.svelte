<script lang="ts">
  // Çalış (ana sayfa): selam ve enstrüman seçici, kaldığın yerden devam, canlı hoca,
  // günlük hedef ve seri, ders yolu, akort ve metronom. Öncelik sırası: devam et, hoca, ilerleme, başka ders, araç.
  import { t } from "../dil/dil";
  import DersIndir from "./DersIndir.svelte";
  import { ui } from "../cekirdek/uygulama.svelte";
  import { planAdi } from "../cekirdek/magaza";
  import { dersBasligi, enstrumanAdi } from "../icerik/katalog";
  import Dalgalar from "../tasarim/bilesenler/Dalgalar.svelte";
  import Mese from "../tasarim/bilesenler/Mese.svelte";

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
  /** Süre bitti ve satış açık: hoca düğmesi dakika paketlerine gider. Satış kapalıysa hocasız ders açılır. */
  const dakikaAl = $derived(kalanDk === 0 && ui.satisMumkun);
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
    if (dakikaAl) ui.git({ ad: "abonelik", ek: true });
    else if (siradaki) ui.git({ ad: "ders", id: siradaki.id, canli: kalanDk !== 0 });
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
        <Mese gitar={e.id === "gitar"} />
        {#if e.id !== "gitar"}
          <span class="devam-resim"><EnstrumanResmi {e} zemin={false} olcek={1} /></span>
        {/if}
        <p class="devam-etiket">{yapilan ? t("Kaldığın yerden devam") : t("Sıradaki ders")}</p>
        <h2 class="devam-baslik">{dersBasligi(siradaki)}</h2>
        <p class="devam-alt">{enstrumanAdi(e)} · {t("Ders {0}", siradaki.sira)} · {t(siradaki.seviye)}</p>
        <div class="devam-ilerleme">
          <span class="iz" role="progressbar" aria-valuemin={0} aria-valuemax={siradaki.adimlar.length} aria-valuenow={yapilan} aria-label={t("{0}/{1} alıştırma", yapilan, siradaki.adimlar.length)}>
            <i style:width="{(100 * yapilan) / siradaki.adimlar.length}%"></i>
          </span>
          <span class="sayi">{yapilan ? t("Adım {0}/{1}", Math.min(yapilan + 1, siradaki.adimlar.length), siradaki.adimlar.length) : t("{0} dk", siradaki.dk)}</span>
        </div>
        <button type="button" class="dugme pirinc kucuk-dugme orta devam-dugme" onclick={() => ui.git({ ad: "ders", id: siradaki.id })}>
          {yapilan ? t("Devam et") : t("Derse başla")}<Simge ad="ileri" boyut={18} />
        </button>
      </section>
    {:else if e && !e.ekDersSurumu}
      <section class="devam tanis">
        <Mese gitar={e.id === "gitar"} />
        {#if e.id !== "gitar"}
          <span class="devam-resim"><EnstrumanResmi {e} zemin={false} olcek={1} /></span>
        {/if}
        <p class="devam-etiket">{e.katman === "baslangic" ? t("Dersleri yakında") : t("Bu enstrümanla tanış")}</p>
        <h2 class="devam-baslik">{enstrumanAdi(e)}</h2>
        <p class="devam-alt metin">{t("Canlı hoca bu enstrümanın tarihini, sesini ve nasıl çalındığını anlatır; sorularını yanıtlar.")}</p>
        <button type="button" class="dugme pirinc kucuk-dugme orta devam-dugme" onclick={() => ui.git({ ad: "enstruman", id: e.id })}>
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
      <button type="button" class="hoca-kart canli-kart" onclick={hocaAc}>
        <Dalgalar /><Isaret boyut={47} />
        <span class="dolgu">
          <b>{dakikaAl ? t("Dakika al") : kalanDk !== 0 ? t("Canlı hocayla çal") : yapilan ? t("Derse devam et") : t("Derse başla")}</b>
          <small class="sayi">
            {#if kalanDk == null}{t("Canlı hoca")}{:else if kalanDk === 0}{t("Canlı hoca süren bitti")}{:else if ui.bugunDolu}{ui.bugunDolu}{:else if ui.aboneMi}{t("{0} dk kaldı", kalanDk)} · {planAdi(ui.durum.plan)}{:else}{t("{0} dk kaldı", kalanDk)}{#if !ui.durum.paket_sn} · {t("Ücretsiz")}{/if}{/if}
          </small>
        </span>
        <Simge ad="ileri" boyut={22} />
      </button>
    {/if}

    <div class="ikili kart">
      <div class="durum-kutu">
        <svg class="halka" viewBox="0 0 44 44" aria-hidden="true">
          <circle cx="22" cy="22" r="18" fill="none" stroke="var(--cizgi)" stroke-width="5" />
          <circle cx="22" cy="22" r="18" fill="none" stroke="var(--vurgu-yazi)" stroke-width="5" stroke-linecap="round" stroke-dasharray="{hedefOran * 113.1} 113.1" transform="rotate(-90 22 22)" />
          {#if hedefOran >= 1}<path d="m15 22 5 5 9-10" fill="none" stroke="var(--vurgu-yazi)" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" />{:else}<path d="M22 15v7l5 3" fill="none" stroke="var(--vurgu-yazi)" stroke-width="2" stroke-linecap="round" />{/if}
        </svg>
        <span class="dolgu" role="img" aria-label={t("Bugün {0}/{1} dk", bugunDk, hedefDk)}>
          <b class="sayi">{bugunDk} / {hedefDk} {t("dk")}</b>
          <small>{t("Bugünkü hedef")}</small>
        </span>
      </div>
      <div class="durum-kutu">
        <svg class="" aria-hidden="true" viewBox="0 0 40 46" width="38" height="44" xmlns="http://www.w3.org/2000/svg"><linearGradient id="flame" x2="0" y2="1"><stop offset="0%" stop-color="#e9ae5e"/><stop offset="50%" stop-color="#c86729"/><stop offset="100%" stop-color="#973614"/></linearGradient><path fill="url(#flame)" d="M14 1C17 12 8 19 8 23 6 21 5 19 5 16-4 33 7 44 20 44S42 32 34 14Q34 19 29 21C30 14 25 5 14 1Z"/><path fill="#ffe8ac" d="M19 40C9 38 13 30 16 27Q16 30 18 31Q21 27 21 21C30 32 25 40 19 40Z"/></svg>
        <span class="dolgu" role="img" aria-label={t("{0} gün seri", ui.seri)}>
          <b class="sayi">{ui.seri}</b>
          <small>{t("gün üst üste")}</small>
        </span>
      </div>
    </div>

    <div class="araclar">
      <button type="button" class="arac" onclick={() => ui.git({ ad: "araclar", sekme: "akort", enst: e?.id })}><Simge ad="akort" boyut={20} />{t("Akort")}</button>
      <button type="button" class="arac" onclick={() => ui.git({ ad: "araclar", sekme: "metronom" })}><Simge ad="metronom" boyut={20} />{t("Metronom")}</button>
      <button type="button" class="arac" onclick={() => ui.sekme("kesfet")}><Simge ad="kesfet" boyut={20} />{t("{0} enstrüman", ui.katalog.enstrumanlar.length)}</button>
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
  .baslik, .secici, .hoca-kart, .durum-kutu, .yol-satir, .benim-satir, .arac {
    display: flex;
    align-items: center;
    gap: 10px;
  }
  .baslik { min-height: 84px; padding-block: 10px; }
  .secici {
    flex-shrink: 0;
    max-width: 47%;
    border: 1px solid var(--kenarlik);
    padding: 0 12px;
    border-radius: 25px;
    background: var(--beyaz);
    box-shadow: var(--golge-kart);
    font-size: 14px;
    font-weight: 600;
    gap: 6px;
  }
  .secici-ad { min-width: 0; line-height: 1.15; text-align: start; }
  .secici :global(svg), .arac :global(svg) { color: var(--vurgu-yazi); }
  .devam {
    position: relative;
    isolation: isolate;
    overflow: hidden;
    border-radius: 21px;
    min-height: 232px;
    padding: 18px 43% 18px 20px;
    background: #412410;
    color: #fff9e9;
    box-shadow: 0 5px 12px #53280d24;
    overflow-wrap: break-word;
    -webkit-hyphens: auto;
    hyphens: auto;
  }
  .devam::before, .devam::after {
    content: "";
    position: absolute;
    pointer-events: none;
    inset: 5px;
    border-radius: 16px;
    border: 1px solid #f8cf844d;
  }
  .devam::before {
    inset: 0;
    z-index: -1;
    border: none;
    background: linear-gradient(90deg, #27120766, #230d06b8 57%, transparent 68%);
  }
  .devam-resim { position: absolute; inset: 8% 1% 7% 56%; z-index: -2; }
  .devam-etiket, .devam-alt { color: var(--sari); font-size: 13px; line-height: 1.35; font-weight: 600; }
  .devam-baslik { margin: 6px 0 8px; font: 400 26px/1.14 var(--baslik); letter-spacing: -0.85px; text-shadow: 0 1px 6px #291007; }
  .devam-alt.metin { color: #fff9e9; font-weight: 400; }
  .devam-ilerleme { display: flex; align-items: center; gap: 8px; margin-top: 6px; font-size: 13px; }
  .iz { width: 77px; flex-shrink: 1; height: 5px; border-radius: 8px; background: #fff8ec55; }
  .iz i { display: block; height: 100%; background: #facb7c; border-radius: inherit; }
  .devam-dugme { margin-top: 14px; max-width: 100%; }
  .bos { padding: 18px; }
  .bos p { margin-bottom: 12px; }
  .hoca-kart { width: 100%; margin-top: 10px; min-height: 78px; padding: 10px 14px; }
  .hoca-kart b { font: 400 21px/1.12 var(--baslik); letter-spacing: -0.45px; }
  .hoca-kart small { color: #f8e6c1; font-size: 13px; }
  .hoca-kart > :global(svg:last-child) { color: var(--sari); }
  .ikili { display: grid; grid-template-columns: 1.12fr 1fr; }
  .araclar { display: flex; flex-wrap: wrap; margin-top: 10px; }
  .ikili { margin-top: 10px; padding: 11px 0; }
  .durum-kutu { padding: 0 10px; }
  .durum-kutu + .durum-kutu { border-left: 1px solid var(--cizgi); }
  .durum-kutu b { font-size: 18px; letter-spacing: -0.5px; }
  .durum-kutu small { font-size: 13px; }
  .halka { width: 42px; }
  .yol { padding: 0 14px; }
  .yol li + li { border-top: 1px solid var(--cizgi); }
  .yol-satir, .benim-satir { width: 100%; min-height: 78px; padding: 12px 0; font-size: 15px; }
  .yol-satir b { font-weight: 600; line-height: 1.25; }
  .sure { flex: none; white-space: nowrap; color: var(--ikincil); font-size: 13px; }
  .numara, .isaret-tik {
    display: grid;
    place-items: center;
    flex: none;
    width: 37px;
    height: 37px;
    background: var(--ikincil-dugme);
    border: 1px solid var(--cizgi);
    border-radius: 50%;
    font-weight: 600;
  }
  .siradaki, .sec { color: var(--vurgu-yazi); }
  .siradaki .numara { background: var(--bakir); color: white; box-shadow: 0 0 0 2px var(--beyaz), 0 0 0 3px #c88551; }
  .bitti .numara, .isaret-tik { background: #195245; color: white; }
  .araclar { gap: 8px; }
  .arac { justify-content: center; background: var(--ikincil-dugme); border: 1px solid var(--kenarlik); border-radius: 15px; font-size: 14px; font-weight: 600; min-height: 54px; flex: 1 1 auto; gap: 5px; padding-inline: 5px; font-size: 13px; white-space: nowrap; }
  .ekle { margin-top: 12px; }
  @media (max-width: 370px) {
    .devam { padding-left: 15px; }
    .devam-baslik { font-size: 24px; }
    .devam { padding-right: 38%; }
  }
  @media (max-width: 340px) {
    .devam-baslik { font-size: 21px; letter-spacing: -0.6px; }
    .devam-dugme { padding-inline: 10px; }
    .hoca-kart, .durum-kutu { gap: 6px; padding-inline: 8px; }
    .durum-kutu small, .hoca-kart small { font-size: 12px; }
    .durum-kutu b { font-size: 16px; }
  }
</style>

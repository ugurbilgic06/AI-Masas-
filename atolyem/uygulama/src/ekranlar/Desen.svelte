<script lang="ts">
  import { seviyeAdi, t, tn } from "../cekirdek/dil";
  // Kendi desenin: desenin fotoğrafından hocanın ders verebileceği adımlar. Fotoğraflar telefonda
  // küçültülüp okumaya gider ve saklanmaz; okunan tarif "Kendi işin"e kaydedilir.
  import { onDestroy } from "svelte";
  import Simge from "../tasarim/bilesenler/Simge.svelte";
  import OnayKutusu from "../tasarim/bilesenler/OnayKutusu.svelte";
  import { anaSayfa, dersBaslat, desenOku, desenOnayli, desenOnayVer, durum, geri, git, onayGecerli, onayIste, satisMumkun } from "../cekirdek/uygulama.svelte";
  import { yasalAdres } from "../cekirdek/ortam";
  import { disAc } from "../cekirdek/platform";
  import { yasDenetle } from "../cekirdek/yas";
  import { hedefSayisi } from "../icerik/sema";
  import { turAdi, type Proje } from "../icerik/tipler";

  const EN_COK = 3;
  type Secili = { dosya: File; adres: string };

  let secili = $state<Secili[]>([]);
  let hal = $state<"sec" | "okunuyor" | "bitti">("sec");
  let hata = $state("");
  let sonuc = $state<{ proje: Proje; belirsiz: string[] } | null>(null);
  let kameraGirdi = $state<HTMLInputElement>();
  let galeriGirdi = $state<HTMLInputElement>();
  let riza = $state(false);
  const onayli = $derived(desenOnayli());

  const hak = $derived(durum.desen);
  const hakBitti = $derived(!!hak && (hak.kalan ?? 0) <= 0);
  const planYazi = $derived(hak?.plan === "abone" ? t("Hoca ve Usta planlarında") : t("Usta planında"));
  const iki = (x: number) => String(x).padStart(2, "0");

  function ekle(e: Event) {
    const g = e.currentTarget as HTMLInputElement;
    const dosyalar = Array.from(g.files ?? []);
    g.value = "";
    hata = "";
    for (const f of dosyalar) {
      if (secili.length >= EN_COK) {
        hata = t("En çok {n} fotoğraf ekleyebilirsin.", { n: EN_COK });
        break;
      }
      secili.push({ dosya: f, adres: URL.createObjectURL(f) });
    }
  }

  /** Fotoğraf seçilmeden önce onay: sonra sorulsaydı seçilen fotoğraflar kaybolurdu. */
  const fotografSec = (g?: HTMLInputElement) => (onayGecerli() ? g?.click() : onayIste());

  function cikar(i: number) {
    URL.revokeObjectURL(secili[i].adres);
    secili.splice(i, 1);
    hata = "";
  }

  function temizle() {
    for (const s of secili) URL.revokeObjectURL(s.adres);
    secili = [];
  }

  async function oku() {
    if (!secili.length || hal === "okunuyor") return;
    if (!onayli) {
      if (!riza) return;
      desenOnayVer();
    }
    hal = "okunuyor";
    hata = "";
    // Desen okuma da Google Gemini kullanır: mağaza 18 yaş altı derse okunmaz.
    const yas = await yasDenetle();
    if (yas !== "serbest") {
      hata = yas === "kucuk" ? t("Desen okuma 18 yaş ve üzeri için.") : t("Yaş aralığın gerekli.");
      hal = "sec";
      return;
    }
    const r = await desenOku(secili.map((s) => s.dosya));
    if (r.ok) {
      sonuc = { proje: r.proje, belirsiz: r.belirsiz };
      hal = "bitti";
      temizle();
      window.scrollTo(0, 0);
    } else {
      hata = r.neden;
      hal = "sec";
    }
  }

  onDestroy(temizle);
</script>

<div class="ekran desen">
  <header class="ust-cubuk">
    <button class="ikon-dugme geri" onclick={geri} aria-label={t("Geri")}><Simge ad="geri" /></button>
    <span class="etiket">{t("Kendi desenin")}</span>
  </header>

  {#if hal === "bitti" && sonuc}
    {const p = $derived(sonuc.proje)}
    <section class="bas">
      <span class="etiket">{tn(p.adimlar.length, "Okundu · {n} adım")}{#if p.seviye}{" · "}{seviyeAdi(p.seviye)}{/if}{#if turAdi(p)}{" · "}{turAdi(p)}{/if}</span>
      <h1 class="h1">{p.baslik}</h1>
      {#if p.alt}<p>{p.alt}</p>{/if}
    </section>

    {#if sonuc.belirsiz.length}
      <section class="not">
        <b>{t("Emin olmadığım yerler")}</b>
        <ul>
          {#each sonuc.belirsiz as b}<li>{b}</li>{/each}
        </ul>
        <small>{t("Derste hocaya söyleyebilirsin; elindeki desene güvenir.")}</small>
      </section>
    {/if}

    {#if p.malzemeler.length}
      <section class="bolum">
        <h2 class="h3">{t("Malzemeler")}</h2>
        <ul class="malzeme">
          {#each p.malzemeler as m}<li>{m}</li>{/each}
        </ul>
      </section>
    {/if}

    <section class="bolum">
      <h2 class="h3">{t("Adımlar")}</h2>
      <ol class="adimlar">
        {#each p.adimlar as a, i}
          <li>
            <span class="no mono">{iki(i + 1)}</span>
            <span class="yazi"><b>{a.baslik}</b>{a.anlatim}</span>
            <span class="hedef mono">{hedefSayisi(a.hedef) ?? ""}</span>
          </li>
        {/each}
      </ol>
    </section>

    <div class="alt-alan">
      <button class="dugme" onclick={() => dersBaslat(p)}>{t("Derse başla")}<Simge ad="ileri" boyut={24} /></button>
      <button class="dugme ince" onclick={() => git("proje", p)}>{t("Tarife bak")}</button>
      <small>{t("Desenin \"Kendi işin\" bölümüne kaydedildi.")}</small>
    </div>
  {:else if hal === "okunuyor"}
    <section class="okunuyor" role="status">
      {#if secili[0]}<img src={secili[0].adres} alt="" />{/if}
      <div class="cubuk" aria-hidden="true"><span></span></div>
      <h1 class="h2">{t("Desenin okunuyor")}</h1>
      <p>{t("Yarım dakika kadar sürebilir. Uygulamayı açık tut.")}</p>
    </section>
  {:else}
    <section class="bas">
      <h1 class="h1">{t("Desenini getir")}</h1>
      <p>{t("Dergideki, kitaptaki ya da internetteki desenin fotoğrafını çek. Hoca deseni adımlara ayırır, sonra o desenle canlı ders verir.")}</p>
    </section>

    {#if hakBitti && hak}
      <section class="not">
        {#if hak.sinirsiz}
          <b>{t("Bugünlük desen hakkın doldu.")}</b>
          <small>{t("Yarın yeniden okutabilirsin. Kaydettiğin desenlerle ders yapmaya devam edebilirsin.")}</small>
        {:else}
          <b>{t("Deneme desen hakkını kullandın.")}</b>
          <small>{t("Desen okuma {plan} her gün açık. Kaydettiğin desenle ders yapmaya devam edebilirsin.", { plan: planYazi })}</small>
        {/if}
      </section>
    {:else}
      <section class="bolum">
        <div class="fotolar">
          {#each secili as s, i (s.adres)}
            <div class="foto">
              <img src={s.adres} alt="{i + 1}. sayfa" />
              <button class="cikar" onclick={() => cikar(i)} aria-label={t("{n}. fotoğrafı çıkar", { n: i + 1 })}><Simge ad="kapat" boyut={16} kalinlik={2.2} /></button>
            </div>
          {/each}
          {#if secili.length && secili.length < EN_COK}
            <button class="foto ekle" onclick={() => galeriGirdi?.click()} aria-label={t("Sayfa ekle")}>
              <Simge ad="foto" boyut={24} />
              <span>{t("Sayfa ekle")}</span>
            </button>
          {/if}
        </div>
        <ul class="ipucu mono">
          <li>{t("Sayfanın tamamı görünsün")}</li>
          <li>{t("Yazılar net ve düz olsun, ışık önden gelsin")}</li>
          <li>{t("Desen birkaç sayfaysa hepsini ekle (en çok {n})", { n: EN_COK })}</li>
        </ul>
        {#if hak}
          <p class="hak">
            {hak.sinirsiz ? tn(hak.kalan ?? 0, "Bugün {n} desen daha okutabilirsin.") : tn(hak.kalan ?? 0, "Deneme hakkın: {n} desen.")}
          </p>
        {/if}
      </section>
    {/if}

    <div class="alt-alan">
      {#if hata}<p class="hata" role="alert">{hata}</p>{/if}
      {#if hakBitti}
        {#if hak && !hak.sinirsiz && satisMumkun()}
          <button class="dugme" onclick={() => git("abonelik")}>{t("Planlara bak")}<Simge ad="ileri" boyut={24} /></button>
        {/if}
        <button class="dugme ince" onclick={() => anaSayfa()}>{t("Ana sayfaya dön")}</button>
      {:else if secili.length}
        {#if !onayli}
          <OnayKutusu bind:checked={riza}>
            {@html t("Desen fotoğraflarımın adımları çıkarmak için yurt dışındaki yapay zekâ hizmetine aktarılmasına <b>açık rıza</b> veriyorum. Fotoğraflar Atölyem'de saklanmaz; Google kötüye kullanım denetimi için 55 güne kadar tutabilir.")}
            <button type="button" class="bag" onclick={(e) => { e.preventDefault(); disAc(yasalAdres("gizlilik")); }}>{t("Aydınlatma metni")}</button>
          </OnayKutusu>
        {/if}
        <button class="dugme" disabled={!onayli && !riza} onclick={oku}>{t("Desenimi oku")}<Simge ad="ileri" boyut={24} /></button>
        <button class="dugme ince" onclick={temizle}>{t("Fotoğrafları temizle")}</button>
      {:else}
        <button class="dugme" onclick={() => fotografSec(kameraGirdi)}>{t("Fotoğraf çek")}<Simge ad="foto" boyut={24} /></button>
        <button class="dugme ince" onclick={() => fotografSec(galeriGirdi)}>{t("Galeriden seç")}</button>
      {/if}
    </div>
  {/if}

  <input bind:this={kameraGirdi} type="file" accept="image/*" capture="environment" hidden onchange={ekle} />
  <input bind:this={galeriGirdi} type="file" accept="image/*" multiple hidden onchange={ekle} />
</div>

<style>
  .geri {
    margin-left: -11px;
  }

  .bas {
    padding: 15px var(--kenar) 0;
  }

  .bas .etiket {
    display: block;
    margin-bottom: 10px;
    line-height: 1.5;
    overflow-wrap: anywhere;
  }

  .bas .h1 {
    font-stretch: 73%;
  }

  .bas p {
    margin-top: 11px;
    color: var(--ikincil);
    font-size: 16.5px;
    line-height: 1.47;
  }

  .bolum {
    padding: 24px var(--kenar) 0;
  }

  .bolum:last-of-type {
    padding-bottom: 22px;
  }

  .bolum .h3 {
    padding-bottom: 9px;
    border-bottom: 1px solid var(--murekkep);
  }

  .not {
    margin: 21px var(--kenar) 0;
    padding: 14px 15px;
    border-left: 3px solid var(--uyari);
    background: var(--uyari-zemin);
    color: var(--uyari);
    font-size: 15.5px;
    line-height: 1.45;
  }

  .not b {
    display: block;
    font-size: 16px;
    font-weight: 690;
  }

  .not ul {
    margin: 9px 0 0;
    padding: 0;
    list-style: none;
  }

  .not li {
    position: relative;
    padding-left: 17px;
    overflow-wrap: anywhere;
  }

  .not li::before {
    content: "";
    position: absolute;
    top: 8px;
    left: 1px;
    width: 6px;
    height: 6px;
    border-radius: 50%;
    background: var(--uyari);
  }

  .not li + li {
    margin-top: 6px;
  }

  .not small {
    display: block;
    margin-top: 9px;
    font-size: 14.5px;
    line-height: 1.42;
  }

  .fotolar {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 9px;
  }

  .fotolar:not(:empty) {
    margin-bottom: 19px;
  }

  .foto {
    position: relative;
    width: 100%;
    min-width: 0;
    aspect-ratio: 3 / 4;
    overflow: hidden;
    border: 1px solid var(--cizgi);
    border-radius: var(--foto-kose);
    background: var(--beyaz);
  }

  .foto img {
    width: 100%;
    height: 100%;
    object-fit: cover;
  }

  .cikar {
    position: absolute;
    isolation: isolate;
    top: 0;
    right: 0;
    display: grid;
    place-items: center;
    width: 44px;
    height: 44px;
    min-width: 44px;
    min-height: 44px;
    color: var(--beyaz);
    transition: transform var(--hizli) var(--egri);
  }

  .cikar::before {
    content: "";
    position: absolute;
    inset: 6px;
    z-index: -1;
    border-radius: 50%;
    background: var(--murekkep);
  }

  .cikar:active {
    transform: scale(0.93);
  }

  .ekle {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 8px;
    min-height: 44px;
    padding: 6px;
    border-style: dashed;
    border-color: var(--cizgi-guclu);
    background-color: var(--beyaz);
    background-image: var(--kareli-kagit);
    background-position: center;
    color: var(--murekkep);
    font-size: 13px;
    font-weight: 560;
    text-align: center;
  }

  .ipucu {
    margin: 0;
    padding: 0;
    border-top: 1px solid var(--murekkep);
    list-style: none;
    color: var(--murekkep);
    font-size: 12.5px;
    font-weight: 500;
    line-height: 1.55;
    text-transform: uppercase;
    letter-spacing: 0.005em;
  }

  .ipucu li {
    position: relative;
    padding: 13px 0 13px 22px;
    overflow-wrap: anywhere;
  }

  .ipucu li + li {
    border-top: 1px solid var(--cizgi);
  }

  .ipucu li::before {
    content: "";
    position: absolute;
    left: 3px;
    top: 17px;
    width: 8px;
    height: 11px;
    border: 1.5px solid var(--vurgu-yazi);
    border-radius: 50%;
    transform: rotate(35deg);
  }

  .hak {
    margin-top: 9px;
    padding-top: 14px;
    border-top: 1px solid var(--cizgi);
    color: var(--ikincil);
    font-size: 15.5px;
    font-weight: 490;
    line-height: 1.4;
  }

  .bag {
    font-weight: 620;
    text-align: left;
  }

  .alt-alan :global(.kutu) {
    padding-top: 0;
    border-top: 0;
  }

  .hata {
    margin-bottom: 12px;
    color: var(--tehlike);
    font-size: 15px;
    line-height: 1.4;
  }

  .alt-alan small {
    display: block;
    margin-top: 4px;
    color: var(--ikincil);
    font-size: 13px;
    line-height: 1.4;
    text-align: center;
  }

  .okunuyor {
    display: flex;
    flex: 1;
    flex-direction: column;
    justify-content: center;
    padding: 20px var(--kenar) calc(40px + var(--alt));
  }

  .okunuyor img {
    width: min(50%, 170px);
    aspect-ratio: 3 / 4;
    object-fit: cover;
    border: 1px solid var(--cizgi);
    border-radius: var(--foto-kose);
  }

  .okunuyor .h2 {
    margin-top: 20px;
  }

  .okunuyor p {
    margin-top: 10px;
    color: var(--ikincil);
    font-size: 16px;
    line-height: 1.45;
  }

  .cubuk {
    position: relative;
    height: 4px;
    margin-top: 23px;
    overflow: hidden;
    background: var(--cizgi);
  }

  .cubuk span {
    position: absolute;
    inset: 0;
    border-top: 4px dashed var(--vurgu);
    transform-origin: left;
    animation: kay 180ms var(--egri) both;
  }

  @keyframes kay {
    from {
      transform: scaleX(0);
      opacity: 0;
    }

    to {
      transform: scaleX(1);
      opacity: 1;
    }
  }

  .malzeme,
  .adimlar {
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .malzeme li {
    position: relative;
    padding: 10px 0 10px 20px;
    font-size: 16px;
    line-height: 1.4;
    overflow-wrap: anywhere;
  }

  .malzeme li + li {
    border-top: 1px solid var(--cizgi);
  }

  .malzeme li::before {
    content: "";
    position: absolute;
    left: 2px;
    top: 17px;
    width: 7px;
    height: 10px;
    border: 1.5px solid var(--vurgu-yazi);
    border-radius: 50%;
    transform: rotate(35deg);
  }

  .adimlar li {
    display: grid;
    grid-template-columns: 30px minmax(0, 1fr) auto;
    gap: 10px;
    align-items: start;
    padding: 13px 0;
  }

  .adimlar li + li {
    border-top: 1px solid var(--cizgi);
  }

  .adimlar .no {
    position: relative;
    padding-top: 2px;
    color: var(--murekkep);
    font-size: 13px;
    font-weight: 650;
  }

  .adimlar .no::after {
    content: "";
    display: block;
    width: 16px;
    margin-top: 5px;
    border-top: 2px solid var(--vurgu);
  }

  .adimlar .yazi {
    min-width: 0;
    color: var(--ikincil);
    font-size: 15.5px;
    line-height: 1.45;
    overflow-wrap: anywhere;
  }

  .adimlar .yazi b {
    display: block;
    margin-bottom: 4px;
    color: var(--murekkep);
    font-size: 17px;
    font-weight: 660;
    line-height: 1.3;
  }

  .adimlar .hedef {
    padding-top: 3px;
    color: var(--ikincil);
    font-size: 13px;
    font-weight: 500;
  }

  @media (max-width: 359px) {
    .ipucu {
      font-size: 12px;
    }

    .fotolar {
      gap: 7px;
    }

    .adimlar li {
      grid-template-columns: 26px minmax(0, 1fr) auto;
      gap: 8px;
    }

    .not {
      padding: 13px 12px;
    }
  }

  @media (max-height: 680px) {
    .alt-alan:has(:global(.kutu)) {
      position: relative;
      bottom: auto;
    }
  }
</style>

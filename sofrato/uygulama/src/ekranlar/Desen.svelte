<script lang="ts">
  import { t, tb } from "../dil/dil";
  // Gördüğünü pişir: TikTok, YouTube, Instagram ya da tarif sitesi bağlantısından, yemeğin fotoğrafından
  // ya da tarif fotoğrafından şefin seninle pişirebileceği adımlar. Fotoğraflar telefonda küçültülüp okumaya
  // gider ve saklanmaz; okunan tarif "Tariflerim"e kaydedilir, kaynağı tarifte görünür.
  import { onDestroy } from "svelte";
  import Simge from "../tasarim/bilesenler/Simge.svelte";
  import OnayKutusu from "../tasarim/bilesenler/OnayKutusu.svelte";
  import KaynakKarti from "../tasarim/bilesenler/KaynakKarti.svelte";
  import { dersBaslat, desenOku, desenOnayli, desenOnayVer, durum, geri, git, gorOku, satisMumkun, type DesenOkuma } from "../cekirdek/uygulama.svelte";
  import { yasalAdres } from "../cekirdek/ortam";
  import { disAc, panoOku } from "../cekirdek/platform";
  import { malzemeOku, type Tarif } from "../icerik/tipler";
  import { miktarYaz } from "../icerik/olcu";
  import { baglantiBul, platformAdi } from "../icerik/gor";

  type Kip = "baglanti" | "yemek" | "tarif";
  const EN_COK = 3;
  type Secili = { dosya: File; adres: string };

  let kip = $state<Kip>("baglanti");
  let baglanti = $state("");
  let metin = $state("");
  let metinAcik = $state(false);
  let not = $state("");
  let secili = $state<Secili[]>([]);
  let hal = $state<"sec" | "okunuyor" | "bitti">("sec");
  let hata = $state("");
  let sonuc = $state<{ tarif: Tarif; belirsiz: string[] } | null>(null);
  let kameraGirdi = $state<HTMLInputElement>();
  let galeriGirdi = $state<HTMLInputElement>();
  let riza = $state(false);
  let panoYok = $state(false);
  const onayli = $derived(desenOnayli());

  const hak = $derived(durum.desen);
  const hakBitti = $derived(!!hak && (hak.kalan ?? 0) <= 0);
  const planYazi = $derived(hak?.plan === "abone" ? t("Şef ve Baş Şef planlarında") : t("Baş Şef planında"));
  const iki = (x: number) => String(x).padStart(2, "0");

  /** Yazılan ya da yapıştırılan bağlantının platformu (ipucu için). */
  const bulunan = $derived(baglantiBul(baglanti));
  /** Gönderisi okunmayan bağlantıda açıklama kutusu baştan açık durur. */
  const yaziGerek = $derived(!!bulunan && (bulunan.platform === "instagram" || bulunan.platform === "tiktok" || (bulunan.platform === "youtube" && !bulunan.url.includes("/shorts/"))));
  const hazir = $derived(kip === "baglanti" ? !!bulunan || metin.replace(/\s/g, "").length >= 20 : secili.length > 0);
  /** Bağlantı yapıştırılana kadar altta düğme yoktur: boş şerit çizilmez. */
  const dugmeli = $derived(!!hata || hakBitti || hazir || kip !== "baglanti");

  function kipSec(k: Kip) {
    if (hal === "okunuyor") return;
    kip = k;
    hata = "";
  }

  async function yapistir() {
    const y = (await panoOku()).trim();
    if (!y) {
      // Pano okunamadı: kutuya odaklan, kullanıcı uzun basıp yapıştırır.
      panoYok = true;
      document.getElementById("gor-baglanti")?.focus();
      return;
    }
    hata = "";
    // Bağlantıyla birlikte kopyalanan açıklama (Instagram, TikTok) yazı kutusuna gider.
    const b = baglantiBul(y);
    if (b) {
      baglanti = b.url;
      const kalan = y.replace(b.ham, "").trim();
      if (kalan.length >= 20) {
        metin = kalan;
        metinAcik = true;
      }
    } else if (y.length >= 20) {
      metin = y;
      metinAcik = true;
    } else baglanti = y;
  }

  function ekle(e: Event) {
    const g = e.currentTarget as HTMLInputElement;
    const dosyalar = Array.from(g.files ?? []);
    g.value = "";
    hata = "";
    for (const f of dosyalar) {
      if (secili.length >= EN_COK) {
        hata = t("En çok {0} fotoğraf ekleyebilirsin.", EN_COK);
        break;
      }
      secili.push({ dosya: f, adres: URL.createObjectURL(f) });
    }
  }

  function cikar(i: number) {
    URL.revokeObjectURL(secili[i].adres);
    secili.splice(i, 1);
    hata = "";
  }

  function temizle() {
    for (const s of secili) URL.revokeObjectURL(s.adres);
    secili = [];
  }

  /** Okunurken gösterilen yazı: videoyu izlemek gönderiyi okumaktan uzun sürer. */
  const okunuyorYazi = $derived.by(() => {
    if (kip === "yemek") return { baslik: t("Şef yemeğe bakıyor"), alt: t("Tarifini çıkarıyor. Yarım dakika kadar sürebilir.") };
    if (kip === "tarif") return { baslik: t("Tarifin okunuyor"), alt: t("Yarım dakika kadar sürebilir. Uygulamayı açık tut.") };
    if (bulunan?.platform === "youtube") return { baslik: t("Şef videoyu izliyor"), alt: t("Bir dakika kadar sürebilir. Uygulamayı açık tut.") };
    if (bulunan?.platform === "web") return { baslik: t("Şef tarifi okuyor"), alt: t("Yarım dakika kadar sürebilir. Uygulamayı açık tut.") };
    if (bulunan) return { baslik: t("Şef gönderiyi okuyor"), alt: t("Yarım dakika kadar sürebilir. Uygulamayı açık tut.") };
    return { baslik: t("Şef tarifi okuyor"), alt: t("Yarım dakika kadar sürebilir. Uygulamayı açık tut.") };
  });

  async function oku() {
    if (!hazir || hal === "okunuyor") return;
    if (!onayli) {
      if (!riza) return;
      desenOnayVer();
    }
    hal = "okunuyor";
    hata = "";
    let r: DesenOkuma;
    if (kip === "baglanti") r = await gorOku({ tur: "baglanti", baglanti: bulunan ? bulunan.url : "", metin: bulunan ? metin : [baglanti, metin].join("\n") });
    else if (kip === "yemek") r = await gorOku({ tur: "yemek", dosyalar: secili.map((s) => s.dosya), metin: not });
    else r = await desenOku(secili.map((s) => s.dosya));
    if (r.ok) {
      sonuc = { tarif: r.tarif, belirsiz: r.belirsiz };
      hal = "bitti";
      temizle();
      baglanti = metin = not = "";
      metinAcik = false;
      window.scrollTo(0, 0);
    } else {
      hata = r.neden;
      // Gönderi okunamadıysa açıklamasını yapıştırma kutusu açılır.
      if (kip === "baglanti" && r.kod === "okunamadi") metinAcik = true;
      hal = "sec";
    }
  }

  onDestroy(temizle);
</script>

<div class="ekran desen">
  <header class="ust-cubuk">
    <button class="ikon-dugme geri" onclick={geri} aria-label={t("Geri")}><Simge ad="geri" /></button>
    <span class="etiket">{t("Gördüğünü pişir")}</span>
  </header>

  {#if hal === "bitti" && sonuc}
    {const p = $derived(sonuc.tarif)}
    <section class="bas">
      <span class="etiket">{t("Okundu · {0} adım", p.adimlar.length)}{#if p.seviye}{" · "}{t(p.seviye)}{/if}</span>
      <h1 class="h1 uzun-ad">{p.baslik}</h1>
      {#if p.alt}<p>{p.alt}</p>{/if}
    </section>

    {#if p.kaynak && p.kaynak.url}
      <div class="bolum kaynak-alani"><KaynakKarti kaynak={p.kaynak} /></div>
    {/if}

    {#if p.gor === "yemek"}
      <section class="not bilgi">
        <b>{t("Fotoğraftan tahmin edilen tarif")}</b>
        <small>{t("Şef tarifi yemeğin görünüşünden çıkardı. Pişirirken tadına bakıp birlikte ayarlarsınız.")}</small>
      </section>
    {/if}

    {#if sonuc.belirsiz.length}
      <section class="not">
        <b>{t("Emin olmadığım yerler")}</b>
        <ul>
          {#each sonuc.belirsiz as b}<li>{b}</li>{/each}
        </ul>
        <small>{t("Pişirirken şefe söyleyebilirsin; elindeki tarife güvenir.")}</small>
      </section>
    {/if}

    {#if p.malzemeler.length}
      <section class="bolum">
        <h2 class="h3">{t("Malzemeler")}</h2>
        <ul class="malzeme">
          {#each p.malzemeler.map(malzemeOku) as m}<li>{[miktarYaz(m), m.ad, m.not].filter(Boolean).join(" ")}</li>{/each}
        </ul>
      </section>
    {/if}

    <section class="bolum">
      <h2 class="h3">{t("Adımlar")}</h2>
      <ol class="adimlar">
        {#each p.adimlar as a, i}
          <li>
            <span class="no mono">{iki(i + 1)}</span>
            <span class="yazi"><b>{a.baslik}</b>{a.anlatim}{#if a.hedef}<small class="hedef">{t("Hedef:")} {a.hedef}</small>{/if}</span>
          </li>
        {/each}
      </ol>
    </section>

    <div class="alt-alan">
      <button class="dugme" onclick={() => dersBaslat(p)}>{t("Şefle pişir")}<Simge ad="ileri" boyut={24} /></button>
      <button class="dugme ince" onclick={() => git("tarif", p)}>{t("Tarife bak")}</button>
      <small>{t("Tarifin \"Tariflerim\" bölümüne kaydedildi.")}</small>
    </div>
  {:else if hal === "okunuyor"}
    <section class="okunuyor" role="status">
      {#if kip !== "baglanti" && secili[0]}
        <img src={secili[0].adres} alt="" />
      {:else}
        <span class="okunan-kaynak mono">
          <Simge ad={bulunan ? "baglanti" : "yazi"} boyut={20} kalinlik={1.8} />
          {bulunan ? platformAdi(bulunan.platform) || bulunan.alan : t("Yapıştırdığın yazı")}
        </span>
      {/if}
      <div class="cubuk" aria-hidden="true"><span></span></div>
      <h1 class="h2">{okunuyorYazi.baslik}</h1>
      <p>{okunuyorYazi.alt}</p>
    </section>
  {:else}
    <section class="bas">
      <h1 class="h1">{t("Gördüğünü pişir")}</h1>
      <p>{t("TikTok'ta, YouTube'da ya da Instagram'da gördüğün tarifi getir. Şef adımlara ayırır, sonra seninle pişirir.")}</p>
    </section>

    <div class="kip-alani">
      <span class="segment kipler" role="tablist" aria-label={t("Kaynak")}>
        <button role="tab" aria-selected={kip === "baglanti"} class={{ sec: kip === "baglanti" }} onclick={() => kipSec("baglanti")}>{t("Bağlantı")}</button>
        <button role="tab" aria-selected={kip === "yemek"} class={{ sec: kip === "yemek" }} onclick={() => kipSec("yemek")}>{t("Yemek")}</button>
        <button role="tab" aria-selected={kip === "tarif"} class={{ sec: kip === "tarif" }} onclick={() => kipSec("tarif")}>{t("Tarif sayfası")}</button>
      </span>
    </div>

    {#if hakBitti && hak}
      <section class="not">
        {#if hak.sinirsiz}
          <b>{t("Bugünlük tarif okuma hakkın doldu.")}</b>
          <small>{t("Yarın yeniden okutabilirsin. Kaydettiğin tariflerle pişirmeye devam edebilirsin.")}</small>
        {:else}
          <b>{t("Deneme tarif okuma hakkını kullandın.")}</b>
          <small>{t("Tarif okuma {0} her gün açık. Kaydettiğin tariflerle pişirmeye devam edebilirsin.", planYazi)}</small>
        {/if}
      </section>
    {:else if kip === "baglanti"}
      <section class={["bolum", { dipte: !dugmeli }]}>
        <label class="alan-etiket" for="gor-baglanti">{t("Gönderinin ya da tarifin bağlantısı")}</label>
        <div class="girdi-satiri">
          <input
            id="gor-baglanti"
            class="girdi"
            type="url"
            inputmode="url"
            autocomplete="off"
            autocapitalize="off"
            spellcheck="false"
            placeholder="https://"
            bind:value={baglanti}
            oninput={() => (hata = "")}
          />
          {#if baglanti}
            <button class="ikon-dugme temizle" onclick={() => { baglanti = ""; hata = ""; }} aria-label={t("Bağlantıyı sil")}><Simge ad="kapat" boyut={18} /></button>
          {:else}
            <button class="yapistir" onclick={yapistir}>{t("Yapıştır")}</button>
          {/if}
        </div>
        {#if bulunan}
          <p class="bulunan mono"><Simge ad="tamam" boyut={15} kalinlik={2.2} /> {platformAdi(bulunan.platform) ? t("{0} bağlantısı", platformAdi(bulunan.platform)) : bulunan.alan}</p>
        {:else if panoYok}
          <p class="ipucu-yazi">{t("Kutuya uzun basıp Yapıştır'a dokun.")}</p>
        {/if}

        {#if metinAcik || yaziGerek}
          <label class="alan-etiket ust-bosluk" for="gor-metin">{t("Gönderinin açıklaması ya da tarif yazısı")}</label>
          <textarea id="gor-metin" class="girdi yazi-kutusu" rows="5" bind:value={metin} placeholder={t("Açıklamayı ya da tarifi buraya yapıştır")}></textarea>
        {:else}
          <button class="ekle-yazi" onclick={() => (metinAcik = true)}><Simge ad="arti" boyut={16} kalinlik={2} /> {t("Açıklamayı da yapıştır")}</button>
        {/if}

        <ul class="ipucu mono">
          <li>{t("TikTok, YouTube, Instagram ya da tarif sitesi")}</li>
          <li>{t("Uygulamada Paylaş'a, sonra Bağlantıyı kopyala'ya dokun")}</li>
          <li>{t("Tarif açıklamada yazıyorsa daha doğru okunur")}</li>
        </ul>
        {#if hak}
          <p class="hak">{hak.sinirsiz ? t("Bugün {0} tarif daha okutabilirsin.", hak.kalan ?? 0) : t("Deneme hakkın: {0} tarif.", hak.kalan ?? 0)}</p>
        {/if}
      </section>
    {:else}
      <section class="bolum">
        {#if kip === "yemek"}
          <p class="aciklama">{t("Restoranda yediğin ya da bir yerde gördüğün yemeğin fotoğrafını çek. Şef tarifini tahmin eder, seninle pişirir.")}</p>
        {:else}
          <p class="aciklama">{t("Yemek kitabındaki, defterindeki ya da ekran görüntüsündeki tarifin fotoğrafını çek.")}</p>
        {/if}
        {#if secili.length}
          <div class="fotolar">
            {#each secili as s, i (s.adres)}
              <div class={["foto", { yemek: kip === "yemek" }]}>
                <img src={s.adres} alt={t("{0}. fotoğraf", i + 1)} />
                <button class="cikar" onclick={() => cikar(i)} aria-label={t("{0}. fotoğrafı çıkar", i + 1)}><Simge ad="kapat" boyut={16} kalinlik={2.2} /></button>
              </div>
            {/each}
            {#if secili.length < EN_COK}
              <button class={["foto", "ekle", { yemek: kip === "yemek" }]} onclick={() => galeriGirdi?.click()} aria-label={kip === "yemek" ? t("Fotoğraf ekle") : t("Sayfa ekle")}>
                <Simge ad="foto" boyut={24} />
                <span>{kip === "yemek" ? t("Fotoğraf ekle") : t("Sayfa ekle")}</span>
              </button>
            {/if}
          </div>
        {/if}
        {#if kip === "yemek" && secili.length}
          <label class="alan-etiket ust-bosluk" for="gor-not">{t("Yemeğin adı ya da notun (isteğe bağlı)")}</label>
          <input id="gor-not" class="girdi" type="text" maxlength="200" bind:value={not} placeholder={t("Örneğin: Antakya'da yediğim künefe")} />
        {/if}
        <ul class="ipucu mono">
          {#if kip === "yemek"}
            <li>{t("Yemek tabağın ortasında ve net olsun")}</li>
            <li>{t("İçini gösteren ikinci bir fotoğraf daha iyi tahmin ettirir")}</li>
          {:else}
            <li>{t("Sayfanın tamamı görünsün")}</li>
            <li>{t("Yazılar net ve düz olsun, ışık önden gelsin")}</li>
            <li>{t("Tarif birkaç sayfaysa hepsini ekle (en çok {0})", EN_COK)}</li>
          {/if}
        </ul>
        {#if hak}
          <p class="hak">{hak.sinirsiz ? t("Bugün {0} tarif daha okutabilirsin.", hak.kalan ?? 0) : t("Deneme hakkın: {0} tarif.", hak.kalan ?? 0)}</p>
        {/if}
      </section>
    {/if}

    {#if dugmeli}
      <div class="alt-alan">
        {#if hata}<p class="hata" role="alert">{hata}</p>{/if}
        {#if hakBitti}
          {#if hak && !hak.sinirsiz && satisMumkun()}
            <button class="dugme" onclick={() => git("abonelik")}>{t("Planlara bak")}<Simge ad="ileri" boyut={24} /></button>
          {/if}
          <button class="dugme ince" onclick={() => git("mutfak")}>{t("Mutfağa dön")}</button>
        {:else if hazir}
          {#if !onayli}
            <OnayKutusu bind:checked={riza}> {@html tb("Paylaştığım bağlantının, yazının ve fotoğrafların tarifi ya da malzemeleri çıkarmak için yurt dışındaki yapay zekâ hizmetine aktarılmasına <b>açık rıza</b> veriyorum. Sofrato fotoğrafları saklamaz; Google kötüye kullanım denetimi için 55 güne kadar tutabilir.")} <button type="button" class="bag satir-ici" onclick={(e) => { e.preventDefault(); disAc(yasalAdres("gizlilik")); }}>{t("Aydınlatma metni")}</button>
            </OnayKutusu>
          {/if}
          <button class="dugme" disabled={!onayli && !riza} onclick={oku}>{kip === "yemek" ? t("Tarifini çıkar") : t("Tarifi oku")}<Simge ad="ileri" boyut={24} /></button>
          {#if kip !== "baglanti"}<button class="dugme ince" onclick={temizle}>{t("Fotoğrafları temizle")}</button>{/if}
        {:else if kip !== "baglanti"}
          <button class="dugme" onclick={() => kameraGirdi?.click()}>{t("Fotoğraf çek")}<Simge ad="foto" boyut={24} /></button>
          <button class="dugme ince" onclick={() => galeriGirdi?.click()}>{t("Galeriden seç")}</button>
        {/if}
      </div>
    {/if}
  {/if}

  <input bind:this={kameraGirdi} type="file" accept="image/*" capture="environment" hidden onchange={ekle} />
  <input bind:this={galeriGirdi} type="file" accept="image/*" multiple hidden onchange={ekle} />
</div>

<style>
  .geri {
    margin-inline-start: -12px;
  }
  .bas {
    padding: 12px var(--kenar) 0;
  }
  .bas .etiket {
    display: block;
    margin-bottom: 10px;
  }
  .bas p {
    margin-top: 12px;
    font-size: 16px;
    color: var(--ikincil);
  }
  .kip-alani {
    padding: 20px var(--kenar) 0;
  }
  .kipler {
    display: grid;
    width: 100%;
  }
  .kipler button {
    min-width: 0;
    padding-inline: 6px;
    font-size: 13.5px;
  }
  .bolum {
    padding: 22px var(--kenar) 0;
  }
  .bolum.dipte {
    padding-bottom: calc(16px + var(--alt));
  }
  .bolum .h3 {
    padding-bottom: 6px;
  }
  .kaynak-alani {
    padding-top: 18px;
  }
  .aciklama {
    margin-bottom: 16px;
    font-size: 16px;
    color: var(--ikincil);
  }
  .alan-etiket {
    display: block;
    margin-bottom: 8px;
    font-size: 14px;
    font-weight: 650;
  }
  .ust-bosluk {
    margin-top: 18px;
  }
  .girdi-satiri {
    position: relative;
    display: flex;
    align-items: center;
  }
  .girdi {
    width: 100%;
    min-height: 52px;
    padding: 12px 14px;
    border: 1px solid var(--kontrol-cizgi);
    border-radius: 12px;
    background: var(--beyaz);
    color: var(--murekkep);
    font-family: var(--govde);
    font-size: 16px;
  }
  .girdi-satiri .girdi {
    padding-inline-end: 104px;
  }
  .girdi:focus-visible {
    outline: 2px solid var(--odak);
    outline-offset: 1px;
  }
  .yazi-kutusu {
    min-height: 120px;
    resize: vertical;
    line-height: 1.4;
  }
  .yapistir {
    position: absolute;
    inset-inline-end: 6px;
    min-height: 40px;
    padding: 0 14px;
    border-radius: 9px;
    background: var(--murekkep);
    color: var(--ters);
    font-size: 14px;
    font-weight: 680;
  }
  .temizle {
    position: absolute;
    inset-inline-end: 2px;
    color: var(--ikincil);
  }
  .bulunan {
    display: flex;
    align-items: center;
    gap: 6px;
    margin-top: 10px;
    color: var(--basari);
    font-size: 13px;
    font-weight: 650;
  }
  .ipucu-yazi {
    margin-top: 10px;
    font-size: 14px;
    color: var(--ikincil);
  }
  .ekle-yazi {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    min-height: 44px;
    margin-top: 8px;
    color: var(--vurgu-yazi);
    font-size: 15px;
    font-weight: 650;
    white-space: nowrap;
  }
  .not {
    margin: 20px var(--kenar) 0;
    padding: 14px 16px;
    border-radius: 12px;
    background: var(--uyari-zemin);
    color: var(--uyari);
    font-size: 15px;
  }
  .not.bilgi {
    background: var(--keten);
    color: var(--murekkep);
  }
  .not b {
    display: block;
    font-weight: 650;
  }
  .not ul {
    margin: 8px 0 0 18px;
    list-style: disc;
  }
  .not li + li {
    margin-top: 4px;
  }
  .not small {
    display: block;
    margin-top: 8px;
    font-size: 14px;
  }
  .fotolar {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 10px;
  }
  .foto {
    position: relative;
    aspect-ratio: 3 / 4;
    border-radius: 6px;
    overflow: hidden;
    background: var(--beyaz);
    box-shadow: inset 0 0 0 1px var(--cizgi);
  }
  .foto.yemek {
    aspect-ratio: 1;
    border-radius: 12px;
  }
  .foto img {
    width: 100%;
    height: 100%;
    object-fit: cover;
  }
  .cikar {
    position: absolute;
    top: 6px;
    inset-inline-end: 6px;
    width: 32px;
    height: 32px;
    display: grid;
    place-items: center;
    border-radius: 16px;
    background: var(--murekkep);
    color: var(--beyaz);
  }
  .ekle {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 8px;
    color: var(--ikincil);
    font-size: 13px;
  }
  .ipucu {
    margin-top: 16px;
    font-size: 13.5px;
    color: var(--ikincil);
  }
  .ipucu li {
    padding: 9px 0;
    border-top: 1px solid var(--cizgi);
  }
  .hak {
    margin: 14px 0;
    font-size: 15px;
    color: var(--ikincil);
  }
  .bag {
    display: inline;
    font-weight: 600;
  }
  .alt-alan :global(.kutu) {
    border-top: 0;
    padding-top: 0;
  }
  .hata {
    margin-bottom: 10px;
    color: var(--tehlike);
    font-size: 15px;
  }
  .alt-alan small {
    display: block;
    margin-top: 4px;
    text-align: center;
    font-size: 13px;
    color: var(--ikincil);
  }
  .okunuyor {
    flex: 1;
    display: flex;
    flex-direction: column;
    justify-content: center;
    padding: 0 var(--kenar) calc(40px + var(--alt));
  }
  .okunuyor img {
    width: 46%;
    aspect-ratio: 3 / 4;
    object-fit: cover;
    border-radius: 6px;
    opacity: 0.85;
    box-shadow: inset 0 0 0 1px var(--cizgi);
  }
  .okunan-kaynak {
    display: inline-flex;
    align-self: flex-start;
    align-items: center;
    gap: 8px;
    min-height: 40px;
    padding: 0 14px;
    border: 1px solid var(--cizgi);
    border-radius: 99px;
    background: var(--beyaz);
    color: var(--vurgu-yazi);
    font-size: 14px;
    font-weight: 680;
  }
  .okunuyor .h2 {
    margin-top: 18px;
  }
  .okunuyor p {
    margin-top: 10px;
    font-size: 16px;
    color: var(--ikincil);
  }
  .cubuk {
    position: relative;
    height: 3px;
    margin-top: 22px;
    overflow: hidden;
    background: var(--cizgi);
  }
  .cubuk span {
    position: absolute;
    inset: 0 auto 0 0;
    width: 34%;
    background: var(--murekkep);
    animation: kay 1.4s var(--egri) infinite;
  }
  @keyframes kay {
    from {
      transform: translateX(-100%);
    }
    to {
      transform: translateX(300%);
    }
  }
  .malzeme li {
    padding: 10px 0;
    border-top: 1px solid var(--cizgi);
    font-size: 16px;
  }
  .adimlar li {
    display: grid;
    grid-template-columns: 34px 1fr;
    gap: 10px;
    padding: 12px 0;
    border-top: 1px solid var(--cizgi);
  }
  .adimlar .no {
    font-size: 13px;
    font-weight: 600;
    color: var(--vurgu-yazi);
    padding-top: 2px;
  }
  .adimlar .yazi {
    font-size: 15px;
    color: var(--ikincil);
  }
  .adimlar .yazi b {
    display: block;
    margin-bottom: 3px;
    font-size: 16px;
    font-weight: 620;
    color: var(--murekkep);
  }
  .adimlar .hedef {
    display: block;
    margin-top: 5px;
    font-size: 13px;
    color: var(--vurgu-yazi);
  }
</style>

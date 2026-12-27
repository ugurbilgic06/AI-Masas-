<script lang="ts">
  import { t, tb } from "../dil/dil";
  // Gördüğünü pişir: TikTok, YouTube, Instagram ya da tarif sitesi bağlantısından, yemeğin fotoğrafından
  // ya da tarif fotoğrafından şefin seninle pişirebileceği adımlar. Fotoğraflar telefonda küçültülüp okumaya
  // gider ve saklanmaz; okunan tarif "Tariflerim"e kaydedilir, kaynağı tarifte görünür.
  import { onDestroy } from "svelte";
  import SefYuzu from "../tasarim/bilesenler/SefYuzu.svelte";
  import { sefBul } from "../icerik/sefler";
  import { kareAl } from "../cekirdek/depo";
  import Simge from "../tasarim/bilesenler/Simge.svelte";
  import OnayKutusu from "../tasarim/bilesenler/OnayKutusu.svelte";
  import KaynakKarti from "../tasarim/bilesenler/KaynakKarti.svelte";
  import { dersBaslat, desenOku, desenOnayli, desenOnayVer, durum, geri, git, gorOku, kayit, satisMumkun, type DesenOkuma } from "../cekirdek/uygulama.svelte";
  import { yasalAdres } from "../cekirdek/ortam";
  import { disAc, panoOku } from "../cekirdek/platform";
  import { malzemeOku, type Tarif } from "../icerik/tipler";
  import { miktarYaz } from "../icerik/olcu";
  import { baglantiBul, platformAdi } from "../icerik/gor";

  type Kip = "baglanti" | "yemek" | "tarif";
  const EN_COK = 3;
  type Secili = { dosya: File; adres: string };

  const sef = $derived(sefBul(kayit.ayar.sef));
  let ekran = $state<HTMLDivElement>();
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
    ekran?.scrollTo(0, 0);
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
      ekran?.scrollTo(0, 0);
    } else {
      hata = r.neden;
      // Gönderi okunamadıysa açıklamasını yapıştırma kutusu açılır.
      if (kip === "baglanti" && r.kod === "okunamadi") metinAcik = true;
      hal = "sec";
    }
  }

  onDestroy(temizle);
</script>

<div class="ekran desen" bind:this={ekran}>
  <header class="ust-cubuk">
    <button class="ikon-dugme geri" onclick={geri} aria-label={t("Geri")}><Simge ad="geri" /></button>
    {#if hal === "sec"}
      <h1 class="h1">{t("Gördüğünü pişir")}</h1>
    {:else}
      <span class="h1">{t("Gördüğünü pişir")}</span>
    {/if}
  </header>

  {#if hal === "bitti" && sonuc}
    {const p = $derived(sonuc.tarif)}
    {const kapak = $derived(p.gor === "yemek" ? kareAl(p.id) : null)}
    <section class="bas">
      {#if kapak}<img class="kapak" src={kapak} alt="" />{/if}
      <h1 class="h2 uzun-ad">{p.baslik}</h1>
      {#if p.alt}<p>{p.alt}</p>{/if}
      <p class="etiket">{t("Okundu · {0} adım", p.adimlar.length)}{#if p.seviye}{" · "}{t(p.seviye)}{/if}</p>
    </section>

    {#if p.kaynak && p.kaynak.url}
      <div class="bolum kaynak-alani"><KaynakKarti kaynak={p.kaynak} /></div>
    {/if}

    {#if p.gor === "yemek"}
      <section class="not bilgi">
        <SefYuzu {sef} kemer boyut={48} />
        <div>
          <b>{t("Fotoğraftan tahmin edilen tarif")}</b>
          <small>{t("Şef tarifi yemeğin görünüşünden çıkardı. Pişirirken tadına bakıp birlikte ayarlarsınız.")}</small>
        </div>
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
          {#each p.malzemeler.map(malzemeOku) as m}
            <li>
              <span>{m.ad}{#if m.not}<small>{m.not}</small>{/if}</span>
              <strong>{miktarYaz(m)}</strong>
            </li>
          {/each}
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
      <SefYuzu {sef} kemer boyut={132} />
      <h1 class="h2">{okunuyorYazi.baslik}</h1>
      <span class="dalga" aria-hidden="true">
        {#each [3, 5, 10, 6, 13, 21, 10, 8, 18, 29, 22, 17, 23, 38, 49, 29, 24, 37, 23, 18, 20, 30, 13, 8, 17, 24, 9, 7, 12, 4, 3] as boy, i}
          <i style:height="{boy}px" style:animation-delay="{-i * .06}s"></i>
        {/each}
      </span>
      {#if kip !== "baglanti" && secili[0]}
        <img src={secili[0].adres} alt="" />
      {:else}
        <span class="okunan-kaynak mono">
          <Simge ad={bulunan ? "baglanti" : "yazi"} boyut={20} kalinlik={1.8} />
          {bulunan ? platformAdi(bulunan.platform) || bulunan.alan : t("Yapıştırdığın yazı")}
        </span>
      {/if}
      <p>{okunuyorYazi.alt}</p>
    </section>
  {:else}
    <section class="giris">
      <div class="sef-notu">
        <SefYuzu {sef} kemer boyut={62} />
        <p>{t("TikTok'ta, YouTube'da ya da Instagram'da gördüğün tarifi getir. Şef adımlara ayırır, sonra seninle pişirir.")}</p>
      </div>
      {#if hak && !hakBitti}
        <p class="hak">
          <Simge ad="defter" boyut={22} kalinlik={2.25} />
          {hak.sinirsiz ? t("Bugün {0} tarif daha okutabilirsin.", hak.kalan ?? 0) : t("Deneme hakkın: {0} tarif.", hak.kalan ?? 0)}
        </p>
      {/if}

      <span class="segment kipler" role="tablist" aria-label={t("Kaynak")}>
        <button role="tab" aria-selected={kip === "baglanti"} class={{ sec: kip === "baglanti" }} onclick={() => kipSec("baglanti")}>{t("Bağlantı")}</button>
        <button role="tab" aria-selected={kip === "yemek"} class={{ sec: kip === "yemek" }} onclick={() => kipSec("yemek")}>{t("Yemek")}</button>
        <button role="tab" aria-selected={kip === "tarif"} class={{ sec: kip === "tarif" }} onclick={() => kipSec("tarif")}>{t("Tarif sayfası")}</button>
      </span>
    </section>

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
      <section class={["bolum", "baglanti", { dipte: !dugmeli }]}>
        <div class="baglanti-baslik">
          <h2 class="h2"><label for="gor-baglanti">{t("Tarif bağlantısı")}</label></h2>
          {#if !baglanti}
            <button class="yapistir" onclick={yapistir}><Simge ad="baglanti" boyut={20} />{t("Yapıştır")}</button>
          {/if}
        </div>
        <div class="girdi-satiri">
          <textarea
            id="gor-baglanti"
            class="girdi"
            aria-label={t("Gönderinin ya da tarifin bağlantısı")}
            inputmode="url"
            autocomplete="off"
            autocapitalize="off"
            spellcheck="false"
            rows={baglanti ? 3 : 1}
            placeholder="https://"
            bind:value={baglanti}
            oninput={() => (hata = "")}
          ></textarea>
          {#if baglanti}
            <button class="ikon-dugme temizle" onclick={() => { baglanti = ""; hata = ""; }} aria-label={t("Bağlantıyı sil")}><Simge ad="kapat" boyut={18} /></button>
          {/if}
        </div>
        {#if bulunan}
          <p class="bulunan mono"><Simge ad="tamam" boyut={15} kalinlik={2.2} /> {platformAdi(bulunan.platform) ? t("{0} bağlantısı", platformAdi(bulunan.platform)) : bulunan.alan}</p>
        {:else if panoYok}
          <p class="ipucu-yazi">{t("Kutuya uzun basıp Yapıştır'a dokun.")}</p>
        {/if}

        {#if metinAcik || bulunan || metin}
          <textarea id="gor-metin" class="girdi yazi-kutusu" rows="2" bind:value={metin}
            aria-label={t("Gönderinin açıklaması ya da tarif yazısı")} placeholder={t("Açıklamayı ya da tarifi buraya yapıştır")}></textarea>
        {:else}
          <button class="ekle-yazi" onclick={() => (metinAcik = true)}><Simge ad="arti" boyut={16} kalinlik={2} /> {t("Açıklamayı da yapıştır")}</button>
        {/if}

        <ul class="ipucu">
          {#if !bulunan}
            <li>{t("TikTok, YouTube, Instagram ya da tarif sitesi")}</li>
            <li>{t("Uygulamada Paylaş'a, sonra Bağlantıyı kopyala'ya dokun")}</li>
          {/if}
          <li>{t("Tarif açıklamada yazıyorsa daha doğru okunur")}</li>
        </ul>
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
            <OnayKutusu bind:checked={riza}> {@html tb("Paylaştığım bağlantının, yazının ve fotoğrafların tarifi ya da malzemeleri çıkarmak için yurt dışındaki yapay zekâ hizmetine aktarılmasına <b>açık rıza</b> veriyorum. Sofrato fotoğrafları saklamaz; Google kötüye kullanım denetimi için 55 güne kadar tutabilir.")}
            </OnayKutusu>
            <button type="button" class="bag" onclick={() => disAc(yasalAdres("gizlilik"))}>
              <Simge ad="disari" boyut={19} />{t("Aydınlatma metni")}
            </button>
          {/if}
          <button class="dugme" disabled={!onayli && !riza} onclick={oku}><Simge ad="defter" boyut={22} />{kip === "yemek" ? t("Tarifini çıkar") : t("Tarifi oku")}</button>
          {#if kip !== "baglanti"}<button class="dugme ince" onclick={temizle}>{t("Fotoğrafları temizle")}</button>{/if}
        {:else if kip !== "baglanti"}
          <button class="dugme kaynak-sec" onclick={() => kameraGirdi?.click()}><Simge ad="foto" boyut={24} /><span class="dolgu">{t("Fotoğraf çek")}</span><Simge ad="sag" boyut={18} /></button>
          <button class="dugme ince kaynak-sec" onclick={() => galeriGirdi?.click()}><Simge ad="arti" boyut={24} /><span class="dolgu">{t("Galeriden seç")}</span><Simge ad="sag" boyut={18} /></button>
        {/if}
      </div>
    {/if}
  {/if}

  <input bind:this={kameraGirdi} type="file" accept="image/*" capture="environment" hidden onchange={ekle} />
  <input bind:this={galeriGirdi} type="file" accept="image/*" multiple hidden onchange={ekle} />
</div>

<style>
  .desen {
    overflow-wrap: anywhere;
  }

  .ust-cubuk {
    justify-content: flex-start;
    gap: 6px;
    min-height: 68px;
    padding: 12px;
    background: var(--espresso);
    color: var(--ters);
  }

  .ust-cubuk .h1 {
    font: 650 23px/1.1 var(--baslik);
    letter-spacing: -.65px;
  }

  .geri {
    background: var(--saydam-dugme);
    color: inherit;
  }

  .bas {
    padding: 20px var(--kenar) 0;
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

  .giris {
    padding: 15px var(--kenar) 0;
  }

  .sef-notu,
  .hak {
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 15px;
    margin-bottom: 12px;
    background: var(--sef-satiri);
    border-radius: 18px;
    font-size: 15px;
    font-weight: 510;
    line-height: 1.43;
  }

  .sef-notu :global(.yuz) {
    block-size: 73px;
  }

  .hak {
    gap: 10px;
    padding: 11px 13px;
    border-radius: 14px;
    color: var(--basari);
    background: var(--basari-zemin);
  }

  .kipler {
    display: grid;
    width: 100%;
  }

  .kipler button {
    min-width: 44px;
    padding-inline: 3px;
    font-size: 15px;
    font-weight: 720;
  }

  .bolum {
    padding: 27px var(--kenar) 0;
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
    font-size: 15px;
    line-height: 1.42;
    color: var(--ikincil);
  }

  .alan-etiket {
    display: block;
    margin: 18px 0 8px;
    font-size: 15px;
    font-weight: 650;
  }

  .baglanti-baslik {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 6px;
    margin-bottom: 12px;
  }

  .girdi-satiri {
    display: flex;
    align-items: flex-start;
    min-height: 54px;
    padding: 3px 6px;
    padding-inline-start: 14px;
    background: var(--keten);
    border-radius: 14px;
  }

  .girdi {
    width: 100%;
    min-height: 50px;
    padding: 12px;
    border: 0;
    border-radius: 14px;
    background: var(--keten);
    color: var(--murekkep);
    font-size: 16px;
  }

  .girdi::placeholder {
    color: var(--ikincil);
    opacity: 1;
  }

  .girdi-satiri .girdi {
    flex: 1;
    min-width: 0;
    min-height: 44px;
    padding: 5px 0;
    resize: none;
    border-radius: 0;
    line-height: 1.3;
    overflow-wrap: anywhere;
  }

  .girdi-satiri .girdi[rows="3"] {
    height: 54px;
  }

  .girdi-satiri:focus-within {
    outline: 2px solid var(--odak);
    outline-offset: 1px;
  }

  .girdi-satiri .girdi:focus-visible {
    outline: none;
  }

  .yazi-kutusu {
    display: block;
    min-height: 66px;
    margin-block: 9px;
    resize: vertical;
    line-height: 1.32;
  }

  .yapistir,
  .ekle-yazi,
  .bag {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    min-height: 44px;
    color: var(--vurgu-yazi);
    font-size: 15px;
    font-weight: 720;
    text-decoration: none;
  }

  .yapistir {
    max-width: 45%;
    margin-block: -7px;
  }

  .temizle {
    align-self: flex-start;
  }

  .bulunan {
    display: flex;
    align-items: center;
    gap: 5px;
    color: var(--basari);
    font-size: 14px;
    font-weight: 710;
  }

  .ipucu-yazi {
    margin-top: 10px;
    font-size: 14px;
    color: var(--ikincil);
  }

  .kapak {
    width: 100%;
    height: 214px;
    object-fit: cover;
    border-radius: 19px;
    margin-bottom: 15px;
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
    display: flex;
    align-items: flex-start;
    gap: 12px;
    background: var(--sef-satiri);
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
    grid-template-columns: repeat(3, minmax(0, 1fr));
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
    width: 44px;
    height: 44px;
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
    font-size: 14px;
  }
  .ipucu {
    margin-top: 9px;
    color: var(--ikincil);
    font-size: 15px;
    line-height: 1.42;
  }

  .ipucu li + li {
    margin-top: 5px;
  }

  .alt-alan {
    border: 0;
    padding-top: 16px;
  }

  .alt-alan :global(.kutu) {
    padding-block: 2px;
    gap: 14px;
  }

  .alt-alan .bag {
    margin-inline-start: 39px;
    max-width: calc(100% - 39px);
    margin-bottom: 8px;
  }

  .alt-alan .dugme:disabled {
    color: var(--ikincil);
    background: var(--keten);
    border-color: var(--keten);
    opacity: 1;
  }

  .alt-alan .kaynak-sec {
    display: flex;
    justify-content: flex-start;
    gap: 13px;
    min-height: 60px;
    padding: 11px 0;
    border: 0;
    border-radius: 0;
    color: var(--murekkep);
    background: var(--saydam);
    font-size: 17px;
    text-align: start;
  }

  .kaynak-sec :global(svg) {
    color: var(--vurgu-yazi);
  }

  .kaynak-sec + .kaynak-sec {
    border-top: 2px solid var(--cizgi);
  }

  .hata {
    margin-bottom: 10px;
    padding: 15px;
    border-radius: 14px;
    color: var(--uyari);
    background: var(--uyari-zemin);
    font-size: 15px;
  }

  .alt-alan small {
    display: block;
    margin-top: 4px;
    text-align: center;
    font-size: 14px;
    color: var(--ikincil);
  }

  .okunuyor {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 16px;
    text-align: center;
    padding: 30px var(--kenar) calc(40px + var(--alt));
  }

  .okunuyor :global(.yuz) {
    block-size: 140px;
  }

  .okunuyor img {
    width: 110px;
    height: 120px;
    object-fit: cover;
    border-radius: 16px;
  }

  .okunan-kaynak {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    color: var(--ikincil);
    font-size: 15px;
    font-weight: 680;
  }

  .okunuyor p {
    color: var(--ikincil);
    font-size: 15px;
    line-height: 1.42;
  }

  .dalga {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 4px;
    min-height: 54px;
  }

  .dalga i {
    width: 4px;
    border-radius: 6px;
    background: var(--somon);
    animation: nabiz .85s ease-in-out infinite alternate;
  }

  @keyframes nabiz {
    from { transform: scaleY(.4); }
    to { transform: scaleY(1); }
  }

  .malzeme li {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 12px;
    padding: 13px 0;
    font-size: 16px;
    font-weight: 620;
  }

  .malzeme li + li,
  .adimlar li + li {
    border-top: 2px solid var(--cizgi);
  }

  .malzeme small {
    display: block;
    margin-top: 3px;
    color: var(--ikincil);
    font-size: 14px;
    font-weight: 510;
  }

  .malzeme strong {
    flex: none;
    max-width: 47%;
    text-align: end;
    font-size: 14px;
  }

  .adimlar li {
    display: grid;
    grid-template-columns: 30px minmax(0, 1fr);
    gap: 13px;
    padding: 11px 0;
  }

  .adimlar .no {
    display: grid;
    place-items: center;
    width: 30px;
    height: 30px;
    border-radius: 50%;
    font-size: 15px;
    font-weight: 720;
    background: var(--sef-satiri);
    color: var(--vurgu-yazi);
  }

  .adimlar .yazi {
    font-size: 15px;
    line-height: 1.42;
    color: var(--ikincil);
  }

  .adimlar .yazi b {
    display: block;
    margin-bottom: 3px;
    font-size: 17px;
    font-weight: 750;
    color: var(--murekkep);
  }

  .adimlar .hedef {
    display: block;
    margin-top: 5px;
    font-size: 14px;
    color: var(--vurgu-yazi);
  }

  @media (max-width: 381px) {
    .girdi-satiri .girdi[rows="3"] {
      height: 74px;
    }

    .kipler button {
      font-size: 14px;
    }
  }
</style>

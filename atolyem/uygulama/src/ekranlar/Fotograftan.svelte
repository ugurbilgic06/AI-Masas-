<script lang="ts">
  // Fotoğraftan yap (2.0): beğendiğin bitmiş işin (ya da sosyal medyada gördüğün bir işin ekran görüntüsünün)
  // fotoğrafından hocanın ders verebileceği tarif. Atölye seçilmezse yapay zekâ kendisi bulur. Emin değilse
  // katalogdan benzer projeleri önerir. Boncukta ayrıca ütü boncuğu deseni: o yolda yapay zekâ yoktur,
  // fotoğraf telefonda kareye indirilir, sunucuya yalnız desen gider.
  import { onDestroy } from "svelte";
  import { INGILIZCE, seviyeAdi, t, tn } from "../cekirdek/dil";
  import Sekmeler from "../tasarim/bilesenler/Sekmeler.svelte";
  import Simge from "../tasarim/bilesenler/Simge.svelte";
  import OnayKutusu from "../tasarim/bilesenler/OnayKutusu.svelte";
  import PikselIzgara from "../tasarim/bilesenler/PikselIzgara.svelte";
  import ProjeSatir from "../tasarim/bilesenler/ProjeSatir.svelte";
  import {
    atolyeAdi,
    atolyeler,
    atolyeRengi,
    dersBaslat,
    desenAcik,
    desenOnayli,
    onayGecerli,
    onayIste,
    desenOnayVer,
    durum,
    fotoOku,
    geri,
    git,
    pikselProjesi,
    satisMumkun,
    sekme,
    ui,
    type FotoOkuma,
  } from "../cekirdek/uygulama.svelte";
  import { yasalAdres } from "../cekirdek/ortam";
  import { disAc } from "../cekirdek/platform";
  import { yasDenetle } from "../cekirdek/yas";
  import { desenResmi, fotodanDesen, pikselGorunum } from "../icerik/piksel";
  import type { Piksel, Proje } from "../icerik/tipler";

  type Hal = "giris" | "okunuyor" | "sonuc" | "olmadi" | "piksel";
  let hal = $state<Hal>("giris");
  const sekmeli = $derived(hal === "giris" && sekme.aktif === "fotograf");
  let secilen = $state<string | null>(ui.fotoAtolye);
  let mod = $state<"tarif" | "piksel">("tarif");
  let foto = $state<{ dosya: File; adres: string } | null>(null);
  let sonuc = $state<FotoOkuma | null>(null);
  let hata = $state("");
  let riza = $state(false);
  let adimNo = $state(0);
  let deneme = 0;
  let kameraGirdi = $state<HTMLInputElement>();
  let galeriGirdi = $state<HTMLInputElement>();

  // ütü boncuğu
  let px = $state<(Piksel & { sayilar: number[]; toplam: number }) | null>(null);
  let boyut = $state(29);
  let renkSayisi = $state(8);
  let yakin = $state(1);
  let satir = $state(-1);
  let kaydediliyor = $state(false);

  const ats = $derived(atolyeler());
  const boncukVar = $derived(ats.some((a) => a.id === "boncuk"));
  const pikselSecenek = $derived(boncukVar && (secilen === null || secilen === "boncuk"));
  const tarifAcik = $derived(desenAcik());
  const hak = $derived(durum.desen);
  const hakBitti = $derived(mod === "tarif" && !!hak && (hak.kalan ?? 0) <= 0);
  const onayli = $derived(desenOnayli());
  const planYazi = $derived(hak?.plan === "abone" ? t("Hoca ve Usta planlarında") : t("Usta planında"));
  const ADIMLAR = [t("İşi tanıyorum"), t("Tekniği ve ölçüleri çıkarıyorum"), t("Adımları yazıyorum")];
  let sayac = 0;

  function sec(id: string | null) {
    secilen = id;
    if (id !== null && id !== "boncuk") mod = "tarif";
  }

  function temizle() {
    if (foto) URL.revokeObjectURL(foto.adres);
    foto = null;
  }

  function dosyaGeldi(e: Event) {
    const g = e.currentTarget as HTMLInputElement;
    const f = g.files?.[0];
    g.value = "";
    if (!f) return;
    temizle();
    foto = { dosya: f, adres: URL.createObjectURL(f) };
    hata = "";
    void (mod === "piksel" ? pikselYap() : oku());
  }

  function cek(kamera: boolean) {
    hata = "";
    if (mod === "tarif" && !onayli) {
      if (!riza) return void (hata = t("Devam etmek için açık rıza kutusunu işaretle."));
      desenOnayVer();
    }
    // Yapay zekâ yalnız tarifte: ütü boncuğu deseni telefonda çıkarılır. Onaydan dönen yeniden dokunur.
    if (mod === "tarif" && !onayGecerli()) return onayIste();
    (kamera ? kameraGirdi : galeriGirdi)?.click();
  }

  async function oku() {
    if (!foto) return;
    const bu = ++deneme;
    hal = "okunuyor";
    adimNo = 0;
    window.scrollTo(0, 0);
    clearInterval(sayac);
    sayac = window.setInterval(() => (adimNo = Math.min(ADIMLAR.length - 1, adimNo + 1)), 6000);
    // Fotoğraftan okuma da Google Gemini kullanır: mağazanın yaş bilgisi 18 altıysa okunmaz.
    const yas = await yasDenetle();
    if (bu !== deneme) return;
    if (yas !== "serbest") {
      clearInterval(sayac);
      hata = yas === "kucuk" ? t("Fotoğraftan tarif 18 yaş ve üzeri için.") : t("Yaş aralığın gerekli.");
      hal = "giris";
      return;
    }
    const r = await fotoOku(foto.dosya, secilen);
    if (bu !== deneme) return;
    clearInterval(sayac);
    sonuc = r;
    hal = r.ok ? "sonuc" : "olmadi";
    window.scrollTo(0, 0);
  }

  function vazgec() {
    deneme++;
    clearInterval(sayac);
    hal = "giris";
  }

  async function pikselYap() {
    if (!foto) return;
    try {
      px = await fotodanDesen(foto.dosya, boyut, renkSayisi, yakin);
      satir = -1;
      if (px.toplam < 10) {
        hata = t("Bu fotoğraftan desen çıkmadı. Konusu belirgin başka bir fotoğraf dener misin?");
        px = null;
        hal = "giris";
        return;
      }
      hal = "piksel";
      window.scrollTo(0, 0);
    } catch {
      hata = t("Fotoğraf açılamadı. Başka bir fotoğraf seçer misin?");
      hal = "giris";
    }
  }

  function ayarla(b: number | null, r: number | null, y: number | null = null) {
    if (b) boyut = b;
    if (r) renkSayisi = r;
    if (y) yakin = y;
    void pikselYap();
  }

  async function panoyaDiz() {
    if (!px || kaydediliyor) return;
    kaydediliyor = true;
    hata = "";
    const r = await pikselProjesi({ g: px.g, y: px.y, renkler: px.renkler, satirlar: px.satirlar }, "", desenResmi(px));
    kaydediliyor = false;
    if (!r.ok) return void (hata = r.neden);
    git("proje", r.proje);
  }

  const gorunum = $derived(px ? pikselGorunum(px, INGILIZCE) : null);

  function sonucBilgi(p: Proje): [string, string][] {
    return [
      [t("Atölye"), atolyeAdi(p)],
      [t("Teknik"), p.teknik ?? ""],
      [t("Seviye"), seviyeAdi(p.seviye)],
      [t("Süre"), p.sure_dk ? t("~{n} dk", { n: p.sure_dk }) : ""],
      [t("Adım"), String(p.adimlar.length)],
    ].filter(([, v]) => v) as [string, string][];
  }

  onDestroy(() => {
    clearInterval(sayac);
    temizle();
  });
</script>

<div class={["ekran fotograf", { sekmeli }]}>
  <header class="ust-cubuk">
    {#if hal === "giris"}
      <button class="ikon-dugme kapat" onclick={geri} aria-label={t("Kapat")}><Simge ad="kapat" /></button>
    {:else}
      <button class="ikon-dugme kapat" onclick={() => (hal = "giris")} aria-label={t("Geri")}><Simge ad="geri" /></button>
    {/if}
    <span class="etiket ust">{mod === "piksel" ? t("Ütü boncuğu") : t("Fotoğraftan yap")}</span>
    <span class="bos-yer"></span>
  </header>

  {#if hal === "okunuyor"}
    <section class="okunuyor" role="status">
      <div class="cerceve">
        {#if foto}<img src={foto.adres} alt="" />{/if}
        <span class="tarama" aria-hidden="true"></span>
      </div>
      <ol class="adimlar">
        {#each ADIMLAR as a, i}
          <li class={{ bitti: i < adimNo, simdi: i === adimNo }}>
            <span class="isaret" aria-hidden="true">{#if i < adimNo}<Simge ad="tamam" boyut={16} kalinlik={2.4} />{/if}</span>
            <span>{a}</span>
          </li>
        {/each}
      </ol>
      <p class="not-yazi">{t("Yarım dakika kadar sürebilir. Uygulamayı açık tut.")}</p>
      <button class="dugme ince" onclick={vazgec}>{t("Vazgeç")}</button>
    </section>
  {:else if hal === "sonuc" && sonuc?.ok}
    {const p = $derived(sonuc.proje)}
    <section class="bas">
      <span class="tamam-yazi"><Simge ad="tamam" boyut={16} kalinlik={2.6} />{sonuc.emin ? t("Bunu birlikte yapabiliriz") : t("Büyük ölçüde okudum")}</span>
      <h1 class="h1">{p.baslik}</h1>
      {#if p.alt}<p>{p.alt}</p>{/if}
    </section>
    <section class="ozet">
      {#if foto}<img src={foto.adres} alt="" />{/if}
      <dl>
        {#each sonucBilgi(p) as [k, v]}
          <dt class="mono">{k}</dt>
          <dd>{v}</dd>
        {/each}
      </dl>
    </section>
    {#if !sonuc.emin}
      <p class="uyari">{t("Bazı ayrıntılardan emin değilim. Hocan derste işine bakarak düzeltir; istersen aşağıdaki benzer projelerden birini de seçebilirsin.")}</p>
    {/if}
    {#if sonuc.belirsiz.length}
      <section class="not">
        <b>{t("Hocanla birlikte bakacağınız yerler")}</b>
        <ul>{#each sonuc.belirsiz as b}<li>{b}</li>{/each}</ul>
      </section>
    {/if}
    {#if p.malzemeler.length}
      <section class="bolum">
        <h2 class="h3">{t("Malzemeler")}</h2>
        <ul class="malzeme">{#each p.malzemeler as m}<li>{m}</li>{/each}</ul>
      </section>
    {/if}
    {#if sonuc.benzer.length}
      <section class="bolum">
        <h2 class="h3">{t("Benzer projeler")}</h2>
        {#each sonuc.benzer as b (b.id)}<ProjeSatir proje={b} />{/each}
      </section>
    {/if}
    <div class="alt-alan">
      <button class="dugme" onclick={() => dersBaslat(p)}>{t("Hocayla başla")}<Simge ad="ileri" boyut={24} /></button>
      <button class="dugme ince" onclick={() => git("proje", p)}>{t("Tarife bak")}</button>
      <small><Simge ad="kilit" boyut={13} kalinlik={2} />{t("Tarif Projelerim'e kaydedildi. Fotoğrafını Atölyem saklamadı.")}</small>
    </div>
  {:else if hal === "olmadi" && sonuc && !sonuc.ok}
    <section class="bas">
      {#if foto}<div class="cerceve kucuk-cerceve"><img src={foto.adres} alt="" /></div>{/if}
      <h1 class="h2">{t("Bunu tam okuyamadım")}</h1>
      <p>{sonuc.neden}</p>
    </section>
    {#if sonuc.benzer.length}
      <section class="bolum">
        <h2 class="h3">{t("Benzer projeler")}</h2>
        {#each sonuc.benzer as b (b.id)}<ProjeSatir proje={b} />{/each}
      </section>
    {/if}
    <div class="alt-alan">
      {#if sonuc.kod === "hak" && satisMumkun()}
        <button class="dugme" onclick={() => git("abonelik")}>{t("Planlara bak")}<Simge ad="ileri" boyut={24} /></button>
      {:else}
        <button class="dugme" onclick={() => cek(true)}>{t("Yeniden çek")}<Simge ad="foto" boyut={24} /></button>
        <button class="dugme ince" onclick={() => cek(false)}>{t("Galeriden başka seç")}</button>
      {/if}
    </div>
  {:else if hal === "piksel" && px && gorunum}
    <section class="bas">
      <h1 class="h2">{t("Fotoğrafından desen çıkardım")}</h1>
      <p class="mono olcu">{t("{g}×{y} kare pano · {n} boncuk", { g: px.g, y: px.y, n: px.toplam })}</p>
    </section>
    <section class="ayarlar">
      <div class="segment" role="group" aria-label={t("Pano boyutu")}>
        {#each [15, 22, 29] as b}
          <button class={{ secili: boyut === b }} aria-pressed={boyut === b} onclick={() => ayarla(b, null)}>{b}×{b}</button>
        {/each}
      </div>
      <div class="segment" role="group" aria-label={t("Renk sayısı")}>
        {#each [4, 8, 12] as r}
          <button class={{ secili: renkSayisi === r }} aria-pressed={renkSayisi === r} onclick={() => ayarla(null, r)}>{tn(r, "{n} renk")}</button>
        {/each}
      </div>
      <div class="segment genis" role="group" aria-label={t("Kırpma")}>
        {#each [[1, t("Bütün fotoğraf")], [0.75, t("Yakın")], [0.5, t("Çok yakın")]] as [y, ad]}
          <button class={{ secili: yakin === y }} aria-pressed={yakin === y} onclick={() => ayarla(null, null, y as number)}>{ad}</button>
        {/each}
      </div>
    </section>
    <section class="pano-alan">
      <PikselIzgara px={gorunum} {satir} />
      <div class="sira">
        <button class={["dugme ikincil sira-ac", { acik: satir >= 0 }]} onclick={() => (satir = satir >= 0 ? -1 : 0)} aria-pressed={satir >= 0}>
          {satir >= 0 ? t("Bütün deseni göster") : t("Sıra sıra göster")}
        </button>
        {#if satir >= 0}
          <div class="sira-adim">
            <button class="ikon-dugme" disabled={satir === 0} onclick={() => satir--} aria-label={t("Önceki sıra")}><Simge ad="geri" /></button>
            <span class="mono">{t("Sıra {n}/{toplam}", { n: satir + 1, toplam: px.y })}</span>
            <button class="ikon-dugme" disabled={satir >= px.y - 1} onclick={() => satir++} aria-label={t("Sonraki sıra")}><Simge ad="sag" /></button>
          </div>
        {/if}
      </div>
    </section>
    <section class="bolum">
      <table class="renkler">
        <tbody>
          {#each gorunum.renkler as r (r.harf)}
            <tr>
              <td><i class="renk-kare" style:--kare={r.hex}></i>{r.ad}</td>
              <td class="mono">{tn(r.adet, "{n} adet")}</td>
            </tr>
          {/each}
        </tbody>
        <tfoot>
          <tr><td>{t("Toplam")}</td><td class="mono">{tn(px.toplam, "{n} boncuk")}</td></tr>
        </tfoot>
      </table>
    </section>
    <div class="alt-alan">
      {#if hata}<p class="hata" role="alert">{hata}</p>{/if}
      <button class="dugme" disabled={kaydediliyor} onclick={panoyaDiz}>{kaydediliyor ? t("Hazırlanıyor") : t("Hocayla panoya diz")}<Simge ad="ileri" boyut={24} /></button>
      <small>{t("Ütüyü buharsız orta ısıda, ütü kâğıdıyla kullan.")}</small>
    </div>
  {:else}
    <section class="bas">
      <h1 class="h1">{mod === "piksel" ? t("Fotoğrafından boncuk deseni") : t("Fotoğrafını çek, hocayla yap")}</h1>
      <p>
        {mod === "piksel"
          ? t("Evcil hayvanının, sevdiğin bir karakterin ya da bir çiçeğin fotoğrafını seç. Telefonun onu ütü boncuğu desenine çevirir, hocan sıra sıra dizdirir.")
          : t("Beğendiğin bitmiş bir işin fotoğrafını çek ya da sosyal medyada gördüğün bir işin ekran görüntüsünü seç. Hocan tekniği ve adımları çıkarır, sonra seninle yapar.")}
      </p>
    </section>

    <section class="secim">
      <span class="etiket">{t("Hangi atölyede?")}</span>
      <div class="segment atolye-sec">
        <button class={{ secili: secilen === null }} aria-pressed={secilen === null} onclick={() => sec(null)}>{t("Otomatik")}</button>
        {#each ats as a (a.id)}
          <button class={{ secili: secilen === a.id }} aria-pressed={secilen === a.id} onclick={() => sec(a.id)}>{a.kisa}</button>
        {/each}
      </div>
      {#if pikselSecenek}
        <button class={["satir mod", { secili: mod === "piksel" }]} onclick={() => (mod = mod === "piksel" ? "tarif" : "piksel")} aria-pressed={mod === "piksel"}>
          <span class="mod-simge" style:--kare={atolyeRengi("boncuk") ?? "var(--alan)"}><Simge ad="piksel" boyut={22} /></span>
          <span class="mod-yazi">
            <b>{t("Ütü boncuğu deseni çıkar")}</b>
            <span>{t("Yapay zekâ kullanılmaz, fotoğraf telefonundan çıkmaz.")}</span>
          </span>
          <span class="mod-kutu" aria-hidden="true">{#if mod === "piksel"}<Simge ad="tamam" boyut={16} kalinlik={2.6} />{/if}</span>
        </button>
      {/if}
    </section>

    {#if mod === "tarif" && !tarifAcik}
      <section class="not"><b>{t("Fotoğraftan tarif şu an kapalı.")}</b><small>{t("Biraz sonra yeniden dene. Ütü boncuğu deseni açık.")}</small></section>
    {:else if hakBitti && hak}
      <section class="not">
        {#if hak.sinirsiz}
          <b>{t("Bugünlük fotoğraf hakkın doldu.")}</b>
          <small>{t("Yarın yeniden deneyebilirsin. Kaydettiğin tariflerle ders yapmaya devam edebilirsin.")}</small>
        {:else}
          <b>{t("Deneme hakkını kullandın.")}</b>
          <small>{t("Fotoğraftan tarif {plan} her gün açık.", { plan: planYazi })}</small>
        {/if}
      </section>
    {:else}
      <section class="vizor" aria-hidden="true">
        <span class="kose k1"></span><span class="kose k2"></span><span class="kose k3"></span><span class="kose k4"></span>
        <span class="mono">{mod === "piksel" ? t("Konu ortada, arka plan sade olsun") : t("Bütün işi kareye al, ışık önden gelsin")}</span>
      </section>
    {/if}

    <div class="alt-alan">
      {#if hata}<p class="hata" role="alert">{hata}</p>{/if}
      {#if hakBitti && hak && !hak.sinirsiz && satisMumkun()}
        <button class="dugme" onclick={() => git("abonelik")}>{t("Planlara bak")}<Simge ad="ileri" boyut={24} /></button>
      {:else if mod === "piksel" || (tarifAcik && !hakBitti)}
        {#if mod === "tarif" && !onayli}
          <OnayKutusu bind:checked={riza}>
            {@html t("Fotoğrafımın tarifi çıkarmak için yurt dışındaki yapay zekâ hizmetine aktarılmasına <b>açık rıza</b> veriyorum. Fotoğraf Atölyem'de saklanmaz; Google kötüye kullanım denetimi için 55 güne kadar tutabilir.")}
            <button type="button" class="bag" onclick={(e) => { e.preventDefault(); disAc(yasalAdres("gizlilik")); }}>{t("Aydınlatma metni")}</button>
          </OnayKutusu>
        {/if}
        <div class="iki">
          <button class="dugme" disabled={mod === "tarif" && !onayli && !riza} onclick={() => cek(true)}>{t("Fotoğraf çek")}<Simge ad="foto" boyut={24} /></button>
          <button class="dugme ikincil" disabled={mod === "tarif" && !onayli && !riza} onclick={() => cek(false)}><Simge ad="galeri" boyut={22} />{t("Galeriden seç")}</button>
        </div>
        <small>
          <Simge ad="kilit" boyut={13} kalinlik={2} />{t("Fotoğrafını Atölyem saklamaz.")}
          {#if mod === "tarif" && hak}{" "}{hak.sinirsiz ? tn(hak.kalan ?? 0, "Bugün {n} hakkın var.") : tn(hak.kalan ?? 0, "{n} ücretsiz deneme.")}{/if}
        </small>
      {/if}
    </div>
  {/if}

  <input bind:this={kameraGirdi} type="file" accept="image/*" capture="environment" hidden onchange={dosyaGeldi} />
  <input bind:this={galeriGirdi} type="file" accept="image/*" hidden onchange={dosyaGeldi} />
</div>

{#if sekmeli}<Sekmeler />{/if}

<style>
  .sekmeli .alt-alan {
    position: static;
    padding-bottom: 0;
  }

  .ust-cubuk {
    display: grid;
    grid-template-columns: 44px minmax(0, 1fr) 44px;
  }

  .kapat {
    margin-left: -11px;
  }

  .ust {
    color: var(--murekkep);
    font-weight: 650;
    text-align: center;
  }

  .bas {
    padding: 10px var(--kenar) 0;
  }

  .bas p {
    margin-top: 10px;
    color: var(--ikincil);
    font-size: 16.5px;
    line-height: 1.45;
  }

  .bas .olcu {
    margin-top: 6px;
    font-size: 12.5px;
  }

  .tamam-yazi {
    display: inline-flex;
    align-items: center;
    gap: 7px;
    margin-bottom: 8px;
    color: var(--marka);
    font-size: 15px;
    font-weight: 650;
  }

  .secim {
    margin: 22px var(--kenar) 0;
  }

  .secim .etiket {
    display: block;
    margin-bottom: 8px;
  }

  .mod {
    display: grid;
    grid-template-columns: 44px minmax(0, 1fr) 26px;
    gap: 12px;
    align-items: center;
    margin-top: 12px;
    padding: 10px 12px;
    border: 0;
    border-radius: var(--dugme-kose);
    box-shadow: inset 0 0 0 1px var(--cizgi);
    color: var(--murekkep);
  }

  .mod.secili {
    box-shadow: inset 0 0 0 1.5px var(--murekkep);
    background: var(--beyaz);
  }

  .mod-simge {
    display: grid;
    place-items: center;
    width: 44px;
    height: 44px;
    border-radius: 6px;
    background: var(--kare);
  }

  .mod-yazi {
    display: flex;
    flex-direction: column;
    gap: 2px;
    min-width: 0;
  }

  .mod-yazi b {
    font-size: 16px;
    font-weight: 680;
  }

  .mod-yazi span {
    color: var(--ikincil);
    font-size: 13.5px;
    line-height: 1.35;
  }

  .mod-kutu {
    display: grid;
    place-items: center;
    width: 24px;
    height: 24px;
    border-radius: 5px;
    box-shadow: inset 0 0 0 1.5px var(--murekkep);
  }

  .mod.secili .mod-kutu {
    background: var(--murekkep);
    color: var(--beyaz);
  }

  .vizor {
    position: relative;
    display: grid;
    place-items: end center;
    height: clamp(150px, 30dvh, 240px);
    margin: 20px var(--kenar) 0;
    padding-bottom: 14px;
    border-radius: var(--foto-kose);
    background-color: var(--alan);
    background-image: var(--kareli-kagit);
    background-position: center;
  }

  .vizor .mono {
    padding: 6px 10px;
    background: var(--kagit);
    font-size: 12px;
    text-align: center;
  }

  .kose {
    position: absolute;
    width: 26px;
    height: 26px;
    border-color: var(--marka);
    border-style: solid;
    border-width: 0;
  }

  .k1 {
    top: 12px;
    left: 12px;
    border-top-width: 2.5px;
    border-left-width: 2.5px;
  }

  .k2 {
    top: 12px;
    right: 12px;
    border-top-width: 2.5px;
    border-right-width: 2.5px;
  }

  .k3 {
    bottom: 12px;
    left: 12px;
    border-bottom-width: 2.5px;
    border-left-width: 2.5px;
  }

  .k4 {
    bottom: 12px;
    right: 12px;
    border-bottom-width: 2.5px;
    border-right-width: 2.5px;
  }

  .iki {
    display: grid;
    grid-template-columns: minmax(0, 1.2fr) minmax(0, 1fr);
    gap: 8px;
  }

  .iki .dugme {
    padding-inline: 10px;
    gap: 5px;
    font-size: clamp(14px, 4.1vw, 17px);
  }

  .iki .ikincil {
    justify-content: center;
    gap: 6px;
  }

  .alt-alan small {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 6px;
    margin-top: 8px;
    color: var(--ikincil);
    font-size: 12.5px;
    text-align: center;
  }

  .hata {
    margin-bottom: 10px;
    color: var(--tehlike);
    font-size: 14.5px;
    line-height: 1.4;
  }

  .okunuyor {
    padding: 8px var(--kenar) 24px;
  }

  .cerceve {
    position: relative;
    overflow: hidden;
    aspect-ratio: 1;
    border-radius: var(--foto-kose);
    background: var(--alan);
  }

  .cerceve img {
    width: 100%;
    height: 100%;
    object-fit: cover;
  }

  .kucuk-cerceve {
    width: 120px;
    margin-bottom: 14px;
  }

  .tarama {
    position: absolute;
    left: 0;
    right: 0;
    top: 0;
    height: 2px;
    background: var(--marka);
    animation: tara 2.4s var(--egri) infinite alternate;
  }

  @keyframes tara {
    to {
      top: calc(100% - 2px);
    }
  }

  .adimlar {
    margin-top: 18px;
    list-style: none;
  }

  .adimlar li {
    display: flex;
    align-items: center;
    gap: 12px;
    min-height: 48px;
    border-bottom: 1px solid var(--cizgi);
    color: var(--ikincil);
    font-size: 16px;
  }

  .adimlar li.simdi {
    color: var(--marka);
    font-weight: 600;
  }

  .adimlar li.bitti {
    color: var(--murekkep);
  }

  .isaret {
    display: grid;
    place-items: center;
    width: 22px;
    height: 22px;
    border-radius: 50%;
    box-shadow: inset 0 0 0 1.5px currentColor;
  }

  .simdi .isaret {
    border: 2px dashed currentColor;
    box-shadow: none;
    animation: don 2.4s linear infinite;
  }

  @keyframes don {
    to {
      transform: rotate(360deg);
    }
  }

  .not-yazi {
    margin-top: 14px;
    color: var(--ikincil);
    font-size: 14.5px;
  }

  .okunuyor .ince {
    margin-top: 10px;
    color: var(--murekkep);
    text-decoration: underline;
  }

  .ozet {
    display: grid;
    grid-template-columns: minmax(0, 0.9fr) minmax(0, 1.1fr);
    gap: 14px;
    margin: 16px var(--kenar) 0;
  }

  .ozet img {
    width: 100%;
    aspect-ratio: 1;
    object-fit: cover;
    border-radius: var(--foto-kose);
  }

  .ozet dl {
    display: grid;
    grid-template-columns: auto minmax(0, 1fr);
    align-content: start;
    gap: 0 10px;
  }

  .ozet dt,
  .ozet dd {
    padding: 8px 0;
    border-bottom: 1px solid var(--cizgi);
  }

  .ozet dt {
    color: var(--ikincil);
    font-size: 11.5px;
    line-height: 1.6;
  }

  .ozet dd {
    font-size: 15px;
    font-weight: 560;
    line-height: 1.3;
    overflow-wrap: anywhere;
  }

  .uyari {
    margin: 16px var(--kenar) 0;
    padding: 11px 12px;
    border-left: 3px solid var(--uyari);
    background: var(--uyari-zemin);
    color: var(--uyari);
    font-size: 14.5px;
    line-height: 1.4;
  }

  .not {
    margin: 18px var(--kenar) 0;
    padding: 12px 14px;
    border-radius: 8px;
    background: var(--alan);
  }

  .not b {
    display: block;
    font-size: 15.5px;
  }

  .not ul {
    margin: 6px 0 0 18px;
    font-size: 15px;
    line-height: 1.45;
  }

  .not small {
    display: block;
    margin-top: 5px;
    color: var(--ikincil);
    font-size: 14px;
    line-height: 1.4;
  }

  .bolum {
    margin: 26px var(--kenar) 0;
  }

  .bolum .h3 {
    padding-bottom: 9px;
    border-bottom: 1px solid var(--murekkep);
  }

  .malzeme {
    margin-top: 6px;
    list-style: none;
  }

  .malzeme li {
    padding: 9px 0;
    border-bottom: 1px solid var(--cizgi);
    font-size: 15.5px;
    line-height: 1.38;
  }

  .ayarlar {
    display: grid;
    /* Pano boyutu kendi genişliğinde; renk sayısı kalan yeri alır (İngilizce "12 colors" da sığsın). */
    grid-template-columns: auto minmax(0, 1fr);
    gap: 8px;
    margin: 16px var(--kenar) 0;
  }

  .ayarlar .genis {
    grid-column: 1 / -1;
  }

  .ayarlar .segment button {
    min-height: 40px;
    padding: 0 5px;
    font-size: 13px;
  }

  .pano-alan {
    margin: 14px var(--kenar) 0;
  }

  .sira {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    margin-top: 12px;
  }

  .sira-ac {
    width: auto;
    min-height: 46px;
    padding: 8px 16px;
    font-size: 15.5px;
  }

  .sira-adim {
    display: flex;
    align-items: center;
    gap: 4px;
  }

  .sira-adim .mono {
    min-width: 96px;
    font-size: 13px;
    text-align: center;
  }

  .renkler {
    width: 100%;
    border-collapse: collapse;
    font-size: 15.5px;
  }

  .renkler td {
    padding: 9px 0;
    border-bottom: 1px solid var(--cizgi);
  }

  .renkler td:first-child {
    display: flex;
    align-items: center;
    gap: 10px;
  }

  .renkler .renk-kare {
    width: 14px;
    height: 14px;
    border-radius: 50%;
    box-shadow: inset 0 0 0 1px var(--cizgi-guclu);
  }

  .renkler td.mono {
    color: var(--ikincil);
    font-size: 13px;
    text-align: right;
  }

  .renkler tfoot td {
    border-bottom: 0;
    font-weight: 700;
  }

  .renkler tfoot td.mono {
    color: var(--murekkep);
  }

  /* Beş seçenek 350 pikselde sığsın; sığmayan dillerde satır yana kayar. */
  .atolye-sec button {
    padding: 0 9px;
  }
</style>

<script lang="ts">
  import { t, dil, DILLER, turkceMi } from "../dil/dil";
  import { gunOnce } from "../dil/bicim";
  // Hesap sekmesi: kalan süre, abonelik, pişirme ayarları, yardım ve veri yönetimi.
  import Simge from "../tasarim/bilesenler/Simge.svelte";
  import { abonelikYonet, aboneMi, davet, davetDk, dilDegistir, durum, ekDkKalan, ekSatisMumkun, git, gorunumSec, hafizaAcik, hafizaAyarla, hareketAyari, hareketAyarla, hafizaNotlari, hafizaNotuSil, hafizayiSil, hatirlatmaAc, hatirlatmaKapat, hatirlatmaMumkun, izVar, kaydet, kaydirmaYeri, kayit, panelAc, planAdi, olcuDegistir, onayGeriAl, onayVar, profil, profilYaz, satisMumkun, tabanDkKalan, verileriSil } from "../cekirdek/uygulama.svelte";
  import { DIYETLER, SEVIYELER } from "../icerik/kesfet";
  import { KACINILANLAR, type Diyet, type Seviye } from "../icerik/profil";
  import { etiketAdi } from "../icerik/tipler";
  import { SURUM, yasalAdres } from "../cekirdek/ortam";
  import { disAc } from "../cekirdek/platform";
  import { tarihYaz } from "../cekirdek/yardimci";
  import { olcuSistemi } from "../icerik/olcu";
  import { ozet, rozetler, unvanDurumu } from "../cekirdek/defter.svelte";
  import SefYuzu from "../tasarim/bilesenler/SefYuzu.svelte";
  import { sefBul } from "../icerik/sefler";

  const sef = $derived(sefBul(kayit.ayar.sef));
  const gorunum = $derived(kayit.ayar.gorunum ?? "sistem");

  // Büyük sayı plandan ya da ücretsiz süreden kalan; satın alınan ek dakika altında ayrı yazar.
  const dk = $derived(tabanDkKalan());
  const ekDk = $derived(ekDkKalan());
  const altMetin = $derived(
    aboneMi()
      ? t("Bu ay kalan canlı şef süren.") + (durum.yenilenme ? " " + t("{0} günü yenilenir.", tarihYaz(durum.yenilenme)) : "")
      : durum.donem === "ay"
        ? t("Ücretsiz süren her ay yenilenir.")
        : durum.donem === "gun"
          ? t("Ücretsiz süren her gün yenilenir.")
          : t("Bu cihaza bir kerelik ücretsiz canlı şef süresi."),
  );

  // Pişirme defteri kartı: unvan, tabak sayısı ve görülmemiş rozet işareti.
  const defterOzet = $derived(ozet());
  const unvanD = $derived(unvanDurumu());
  const yeniRozet = $derived.by(() => {
    const gorulen = new Set(kayit.rozet_gorulen ?? []);
    return rozetler().some((r) => r.kazanildi && !gorulen.has(r.rozet.id));
  });

  let silOnay = $state(false);
  let silZ = 0;
  async function sil() {
    if (!silOnay) {
      silOnay = true;
      clearTimeout(silZ);
      silZ = window.setTimeout(() => (silOnay = false), 4000);
      return;
    }
    silOnay = false;
    await verileriSil();
  }

  function kamera(yon: "user" | "environment") {
    kayit.ayar.kamera = yon;
    kaydet();
  }
  function kulaklik() {
    kayit.ayar.kulaklik = !kayit.ayar.kulaklik;
    kaydet();
  }

  // Mutfak profili: değişiklik hemen kaydedilir; vitrin, Keşfet, Dolap ve şef buna göre davranır.
  const pr = $derived(profil());
  function diyetSec(d: Diyet | null) {
    profilYaz({ ...pr, diyet: d ?? undefined });
  }
  function seviyeSec(s: Seviye) {
    // Seçili seviyeye yeniden dokunmak seçimi kaldırır.
    profilYaz({ ...pr, seviye: pr.seviye === s ? undefined : s });
  }
  function kacinDegistir(a: string) {
    const v = pr.kacin ?? [];
    profilYaz({ ...pr, kacin: v.includes(a) ? v.filter((x) => x !== a) : [...v, a] });
  }

  // Şefin hafızası: notlar telefonda; tek tek ya da hepsi (konuşma izleriyle birlikte) silinebilir.
  const notlar = $derived(hafizaNotlari());
  const silinecekVar = $derived(notlar.length > 0 || izVar());
  function ne(ms: number) {
    const gun = (x: number) => new Date(x).setHours(0, 0, 0, 0);
    return gunOnce(Math.max(0, Math.round((gun(Date.now()) - gun(ms)) / 86_400_000)));
  }
  let hafizaSilOnay = $state(false);
  let hafizaSilZ = 0;
  function hafizaSil() {
    if (!hafizaSilOnay) {
      hafizaSilOnay = true;
      clearTimeout(hafizaSilZ);
      hafizaSilZ = window.setTimeout(() => (hafizaSilOnay = false), 4000);
      return;
    }
    hafizaSilOnay = false;
    hafizayiSil();
  }

  // Bildirim izni reddedildiyse telefon ayarlarından açılması gerekir.
  let izinKapali = $state(false);
  let hatirlatmaBekle = $state(false);
  async function hatirlatma() {
    if (hatirlatmaBekle) return;
    hatirlatmaBekle = true;
    if (kayit.hatirlatma) await hatirlatmaKapat();
    else izinKapali = !(await hatirlatmaAc(null)).izin;
    hatirlatmaBekle = false;
  }
</script>

<div class="ekran hesap" {@attach kaydirmaYeri("hesap")}>
  <header class="ust-cubuk">
    <h1 class="h1">{t("Hesap")}</h1>
  </header>

  <div class="icerik">
  <section class="sure">
    <div class="sure-bas">
      <span class="etiket">{aboneMi() ? t("{0} aboneliği", planAdi(durum.plan)) : t("Ücretsiz deneme")}</span>
      <span class="sef" aria-hidden="true"><Simge ad="sef" boyut={23} /></span>
    </div>

    <b class="dakika">
      {#if dk == null}
        —
      {:else}
        {dk} <span>{t("dk")}</span>
      {/if}
    </b>
    <small>{altMetin}</small>
    {#if ekDk > 0}
      <small class="ek-dakika">{t("Ek dakikan: {0} dk. Süresi dolmaz.", ekDk)}</small>
    {/if}

    {#if aboneMi()}
      {#if ekSatisMumkun()}
        <button class="satir yonet" onclick={() => git("abonelik")}>
          <span class="dolgu">{t("Ek dakika al")}</span>
          <Simge ad="sag" boyut={18} />
        </button>
      {/if}
      <button class="satir yonet" onclick={abonelikYonet}>
        <span class="dolgu">{t("Aboneliği yönet ya da iptal et")}</span>
        <Simge ad="disari" boyut={18} />
      </button>
    {:else if satisMumkun()}
      <button class="satir yonet" onclick={() => git("abonelik")}>
        <span class="dolgu">{t("Abonelik seçenekleri")}</span>
        <Simge ad="sag" boyut={18} />
      </button>
    {/if}
  </section>

  <button class="defter-kart" onclick={() => git("defter")}>
    <span class="defter-ikon" aria-hidden="true"><Simge ad="defter" boyut={22} /></span>
    <span class="dolgu">
      <b>{t("Pişirme defteri")}</b>
      <small>
        {#if defterOzet.tabak}
          {t(unvanD.ad)} · {t("{0} tabak", defterOzet.tabak)}
        {:else}
          {t("Pişirdiğin her yemek, notun ve fotoğrafın burada.")}
        {/if}
      </small>
    </span>
    {#if yeniRozet}
      <span class="nokta" role="img" aria-label={t("Yeni rozet")}></span>
    {/if}
    <Simge ad="sag" boyut={18} />
  </button>

  {#if davet.acik}
    <div class="grup davet">
      {#if davet.girebilir}
        <button class="satir" onclick={() => panelAc("davet")}>
          <span class="dolgu"> {t("Davet kodum var")} <small>{t("Arkadaşının kodunu gir, ikinize de {0}'ar dk.", davetDk())}</small>
          </span>
          <Simge ad="sag" boyut={18} />
        </button>
      {/if}
      <button class="satir" onclick={() => panelAc("davet")}>
        <span class="dolgu"> {t("Arkadaşını davet et")} <small>{t("İkinize de {0}'ar dakika canlı şef.", davetDk())}</small>
        </span>
        <Simge ad="sag" boyut={18} />
      </button>
    </div>
  {/if}

  <section class="bolum">
    <h3 class="h3 baslik">{t("Dil ve görünüm")}</h3>
    <div class="grup">
      <label class="satir secimli dil-satiri">
        <span class="dolgu">{t("Uygulama dili")} <small>{t("Şef de bu dilde konuşur.")}</small></span>
        <span class="secici">
          <select value={dil()} aria-label={t("Uygulama dili")} onchange={(e) => dilDegistir(e.currentTarget.value)}>
            {#each DILLER as d (d.kod)}
              <option value={d.kod} lang={d.kod}>{d.ad}</option>
            {/each}
          </select>
          <Simge ad="asagi" boyut={16} />
        </span>
      </label>
      <div class="satir dikey">
        <span class="dolgu">{t("Görünüm")} <small>{t("Gece modu göz yormaz; sistem seçiliyse telefonunu izler.")}</small></span>
        <span class="segment uclu" role="radiogroup" aria-label={t("Görünüm")}>
          {#each [["sistem", t("Sistem")], ["acik", t("Açık")], ["koyu", t("Koyu")]] as [k, ad] (k)}
            <button role="radio" aria-checked={gorunum === k} class={{ sec: gorunum === k }} onclick={() => gorunumSec(k as "sistem" | "acik" | "koyu")}>{ad}</button>
          {/each}
        </span>
      </div>
      <button class="satir" role="switch" aria-checked={hareketAyari()} onclick={() => hareketAyarla(!hareketAyari())}>
        <span class="dolgu"> {t("Hareketli görseller")} <small>{t("Tarif kapakları ve şefin yüzü kıpırdar. Kapalıyken fotoğraf durur, daha az internet harcar.")}</small>
        </span>
        <span class={["anahtar", { acik: hareketAyari() }]} aria-hidden="true"><i></i></span>
      </button>
      {#if !turkceMi()}
        <div class="satir secimli">
          <span class="dolgu">{t("Ölçüler")} <small>{olcuSistemi() === "abd" ? t("Bardak (cup), ons ve °F") : t("Gram, mililitre ve °C")}</small></span>
          <span class="segment" role="radiogroup" aria-label={t("Ölçüler")}>
            <button role="radio" aria-checked={olcuSistemi() === "metrik"} class={{ sec: olcuSistemi() === "metrik" }} onclick={() => olcuDegistir("metrik")}>{t("Metrik")}</button>
            <button role="radio" aria-checked={olcuSistemi() === "abd"} class={{ sec: olcuSistemi() === "abd" }} onclick={() => olcuDegistir("abd")}>{t("ABD")}</button>
          </span>
        </div>
      {/if}
    </div>
  </section>

  <section class="bolum">
    <h3 class="h3 baslik">{t("Pişirme")}</h3>
    <div class="grup">
      <button class="satir sef-satiri" onclick={() => panelAc("sefSec")}>
        <SefYuzu sef={sef} boyut={40} />
        <span class="dolgu">{t("Şefin")} <small>{sef.ad} · {sef.unvan()}</small></span>
        <Simge ad="sag" boyut={18} />
      </button>
      <div class="satir secimli kamera">
        <span class="dolgu">{t("Başlangıç kamerası")}</span>
        <span class="segment" role="radiogroup" aria-label={t("Başlangıç kamerası")}>
          <button
            role="radio"
            aria-checked={kayit.ayar.kamera === "user"}
            class={{ sec: kayit.ayar.kamera === "user" }}
            onclick={() => kamera("user")}
          >{t("Ön")}</button>
          <button
            role="radio"
            aria-checked={kayit.ayar.kamera === "environment"}
            class={{ sec: kayit.ayar.kamera === "environment" }}
            onclick={() => kamera("environment")}
          >{t("Arka")}</button>
        </span>
      </div>

      <button class="satir" role="switch" aria-checked={kayit.ayar.kulaklik} onclick={kulaklik}>
        <span class="dolgu"> {t("Kulaklıkla kullanıyorum")} <small>{t("Şef konuşurken sözünü kesebilirsin.")}</small>
        </span>
        <span class={["anahtar", { acik: kayit.ayar.kulaklik }]} aria-hidden="true"><i></i></span>
      </button>

      {#if hatirlatmaMumkun()}
        <button
          class="satir"
          role="switch"
          aria-checked={!!kayit.hatirlatma}
          aria-busy={hatirlatmaBekle}
          onclick={hatirlatma}
        >
          <span class="dolgu"> {t("Yarım kalan tarifi hatırlat")} <small class={{ uyari: izinKapali }}>{izinKapali ? t("Bildirim izni kapalı: telefonun ayarlarından açabilirsin.") : t("Pişirmeden bir gün sonra kısa bir bildirim gelir.")}</small>
          </span>
          <span class={["anahtar", { acik: !!kayit.hatirlatma }]} aria-hidden="true"><i></i></span>
        </button>
      {/if}
    </div>
  </section>

  <section class="bolum profil">
    <h3 class="h3 baslik">{t("Mutfak profilim")}</h3>
    <div class="grup">
      <div class="satir dikey">
        <span class="dolgu" id="profil-beslenme">{t("Beslenme")}</span>
        <span class="segment uclu" role="radiogroup" aria-labelledby="profil-beslenme">
          <button role="radio" aria-checked={!pr.diyet} class={{ sec: !pr.diyet }} onclick={() => diyetSec(null)}>{t("Hepsi")}</button>
          {#each DIYETLER as d (d)}
            <button role="radio" aria-checked={pr.diyet === d} class={{ sec: pr.diyet === d }} onclick={() => diyetSec(d)}>{etiketAdi(d)}</button>
          {/each}
        </span>
      </div>

      <div class="satir dikey">
        <span class="dolgu" id="profil-seviye"> {t("Seviyem")} <small>{t("Şef anlatımını buna göre ayarlar.")}</small>
        </span>
        <span class="segment uclu" role="radiogroup" aria-labelledby="profil-seviye">
          {#each SEVIYELER as sv (sv)}
            <button role="radio" aria-checked={pr.seviye === sv} class={{ sec: pr.seviye === sv }} onclick={() => seviyeSec(sv)}>{t(sv)}</button>
          {/each}
        </span>
      </div>

      <div class="satir dikey">
        <span class="dolgu" id="profil-kacin"> {t("Kaçındığım malzemeler")} <small>{t("Bunları içeren tarifler vitrine çıkmaz; şef uyarır ve ikame önerir.")}</small>
        </span>
        <div class="cipler" role="group" aria-labelledby="profil-kacin">
          {#each KACINILANLAR as a (a)}
            <button class={["cip", { sec: !!pr.kacin?.includes(a) }]} aria-pressed={!!pr.kacin?.includes(a)} onclick={() => kacinDegistir(a)}>{etiketAdi(a)}</button>
          {/each}
        </div>
      </div>
    </div>
    <p class="profil-not">{t("Profilin yalnız bu telefonda saklanır. Şefi kullandığında yanıt için yapay zekâya gönderilir. Ciddi alerjin varsa paket etiketlerini kendin de kontrol et.")}</p>
  </section>

  <section class="bolum hafiza" data-bolum="hafiza">
    <h3 class="h3 baslik">{t("Şefin hafızası")}</h3>
    <div class="grup">
      <button class="satir" role="switch" aria-checked={hafizaAcik()} onclick={() => hafizaAyarla(!hafizaAcik())}>
        <span class="dolgu"> {t("Şef beni hatırlasın")} <small>{t("Önceki pişirmelerini, puanlarını ve sevdiklerini bilir; işine yarayacak şeyleri not alır.")}</small>
        </span>
        <span class={["anahtar", { acik: hafizaAcik() }]} aria-hidden="true"><i></i></span>
      </button>
      {#if hafizaAcik()}
        {#if notlar.length}
          <ul class="notlar" aria-label={t("Şefin notları")}>
            {#each notlar as n (n.id)}
              <li class="satir not">
                <span class="dolgu">{n.metin} <small>{ne(n.t)}</small></span>
                <button class="not-sil" aria-label={t("Notu sil: {0}", n.metin)} onclick={() => hafizaNotuSil(n.id)}>
                  <Simge ad="kapat" boyut={18} kalinlik={2} />
                </button>
              </li>
            {/each}
          </ul>
        {:else}
          <p class="satir bos">{t("Şef henüz not almadı. Pişirirken sevdiğin ya da sevmediğin şeyleri söyle; şef aklında tutar.")}</p>
        {/if}
      {/if}
    </div>
    <p class="profil-not">{t("Hafıza yalnız bu telefonda durur. Şefle konuşurken bağlam olarak gider, sunucumuzda saklanmaz.")}</p>
    {#if silinecekVar}
      <button class={["satir tehlike", { onay: hafizaSilOnay }]} onclick={hafizaSil}>
        <span class="dolgu" aria-live="polite">{hafizaSilOnay ? t("Emin misin? Tekrar dokun, şefin hafızası silinir") : t("Şefin hafızasını sil")}</span>
        {#if hafizaSilOnay}
          <Simge ad="uyari" boyut={20} />
        {/if}
      </button>
    {/if}
  </section>

  <section class="bolum">
    <h3 class="h3 baslik">{t("Yardım ve yasal")}</h3>
    <div class="grup">
      <button class="satir" onclick={() => disAc(yasalAdres("gizlilik"))}>
        <span class="dolgu">{t("Gizlilik ve KVKK")}</span>
        <Simge ad="disari" boyut={18} />
      </button>
      <button class="satir" onclick={() => disAc(yasalAdres("kosullar"))}>
        <span class="dolgu">{t("Kullanım koşulları")}</span>
        <Simge ad="disari" boyut={18} />
      </button>
      <button class="satir" onclick={() => disAc(yasalAdres("destek"))}>
        <span class="dolgu">{t("Destek ve iletişim")}</span>
        <Simge ad="disari" boyut={18} />
      </button>
      <button class="satir" onclick={() => panelAc("bildir")}>
        <span class="dolgu">{t("Uygunsuz yanıt ya da sorun bildir")}</span>
        <Simge ad="sag" boyut={18} />
      </button>
    </div>

    {#if onayVar()}
      <button class="satir" onclick={onayGeriAl}>
        <span class="dolgu">{t("Yapay zekâ onayını geri al")} <small>{t("Görüntün, sesin ve yazdıkların artık gönderilmez. Şefi yeniden açarsan onayın yine sorulur.")}</small></span>
      </button>
    {/if}
    <button class={["satir tehlike", { onay: silOnay }]} onclick={sil}>
      <span class="dolgu" aria-live="polite">{silOnay ? t("Emin misin? Tekrar dokun, her şey silinir") : t("Verilerimi sil")}</span>
      {#if silOnay}
        <Simge ad="uyari" boyut={20} />
      {/if}
    </button>
  </section>

  <p class="surum">{t("Sofrato {0} · Vardan", SURUM)}</p>
  </div>
</div>

<style>
  .hesap .ust-cubuk {
    min-height: 72px;
    padding-top: 14px;
  }

  .icerik {
    padding: 4px var(--kenar) calc(var(--menu) + 28px);
    overflow-wrap: anywhere;
  }

  .sure,
  .grup,
  .tehlike {
    border: 1px solid var(--cizgi);
    border-radius: 19px;
    background: var(--beyaz);
  }

  .sure {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    padding: 17px 18px 18px;
    border-radius: 21px;
  }

  .sure-bas {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 14px;
    width: 100%;
  }

  .sure .etiket {
    color: var(--vurgu-yazi);
    font-size: 14px;
    font-weight: 700;
  }

  .sef {
    display: grid;
    flex: none;
    place-items: center;
    width: 38px;
    height: 38px;
    border-radius: 50%;
    background: var(--vurgu-zemin);
    color: var(--vurgu-yazi);
  }

  .dakika {
    margin: 5px 0 7px;
    font-family: var(--baslik);
    font-size: clamp(48px, calc(var(--en) * .13), 65px);
    font-weight: 540;
    letter-spacing: -0.055em;
    line-height: 1;
    font-variant-numeric: tabular-nums;
  }

  .dakika span {
    font-size: 0.52em;
    font-weight: 480;
    letter-spacing: -0.025em;
  }

  .sure > small {
    color: var(--ikincil);
    font-size: 14px;
    line-height: 1.5;
  }

  .sure > .ek-dakika {
    margin-top: 5px;
    color: var(--murekkep);
    font-weight: 610;
  }

  .satir {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 13px;
    width: 100%;
    min-height: 60px;
    height: auto;
    padding: 15px;
    box-sizing: border-box;
    color: var(--murekkep);
    font-size: 15px;
    font-weight: 610;
    line-height: 1.4;
    text-align: start;
    transition: background-color var(--hizli) var(--egri);
  }

  .satir > :global(svg) {
    flex: none;
    color: var(--ikincil);
  }

  button.satir:active {
    background: var(--keten);
  }

  .dolgu {
    flex: 1 1 auto;
    min-width: 0;
    overflow-wrap: anywhere;
  }

  .dolgu small {
    display: block;
    margin-top: 4px;
    color: var(--ikincil);
    font-size: 14px;
    font-weight: 470;
    line-height: 1.4;
  }

  .dolgu .uyari {
    color: var(--uyari);
  }

  .yonet {
    min-height: 48px;
    margin: 16px 0 -10px;
    padding: 13px 0 7px;
    border-top: 1px solid var(--cizgi);
    border-bottom: 0;
    color: var(--vurgu-yazi);
    font-weight: 680;
  }

  .yonet + .yonet {
    margin-top: 10px;
  }

  .yonet > :global(svg) {
    color: var(--vurgu-yazi);
  }

  .davet {
    margin-top: 14px;
  }

  .defter-kart {
    display: flex;
    align-items: center;
    gap: 13px;
    width: 100%;
    min-height: 68px;
    margin-top: 14px;
    padding: 14px 15px;
    box-sizing: border-box;
    border: 1px solid var(--cizgi);
    border-radius: 19px;
    background: var(--beyaz);
    color: var(--murekkep);
    text-align: start;
    transition: background-color var(--hizli) var(--egri);
  }

  .defter-kart:active {
    background: var(--keten);
  }

  .defter-kart b {
    font-size: 15px;
    font-weight: 680;
  }

  .defter-kart > :global(svg) {
    flex: none;
    color: var(--ikincil);
  }

  .defter-ikon {
    display: grid;
    flex: none;
    place-items: center;
    width: 40px;
    height: 40px;
    border-radius: 13px;
    background: var(--vurgu-zemin);
    color: var(--vurgu-yazi);
  }

  .nokta {
    flex: none;
    width: 9px;
    height: 9px;
    border-radius: 50%;
    background: var(--vurgu);
  }

  .grup > .satir:first-child {
    border-radius: 18px 18px 0 0;
  }

  .grup > .satir:last-child {
    border-bottom: 0;
    border-radius: 0 0 18px 18px;
  }

  .grup > .satir:only-child {
    border-radius: 18px;
  }

  .bolum {
    margin-top: 27px;
  }

  .baslik {
    margin: 0 0 12px;
  }

  .kamera {
    padding-block: 10px;
  }

  .secici {
    position: relative;
    display: inline-flex;
    flex: none;
    align-items: center;
    color: var(--ikincil);
  }

  .secici select {
    min-height: 44px;
    max-width: calc(var(--en) * .46);
    padding: 8px 34px 8px 14px;
    border: 1px solid var(--cizgi);
    border-radius: 99px;
    background: var(--beyaz);
    color: var(--murekkep);
    font-family: var(--govde);
    font-size: 15px;
    font-weight: 650;
    appearance: none;
    -webkit-appearance: none;
  }

  .secici :global(svg) {
    position: absolute;
    inset-inline-end: 12px;
    pointer-events: none;
  }

  .segment {
    display: inline-grid;
    flex: none;
    grid-template-columns: 1fr 1fr;
    gap: 2px;
    padding: 3px;
    border-radius: 99px;
    background: var(--keten);
  }

  .segment button {
    display: grid;
    place-items: center;
    min-width: 52px;
    min-height: 44px;
    padding: 8px 11px;
    box-sizing: border-box;
    border: 1px solid var(--saydam);
    border-radius: 99px;
    background: var(--saydam);
    color: var(--ikincil);
    font-family: var(--govde);
    font-size: 14px;
    font-weight: 620;
    line-height: 1;
    transition:
      background-color var(--hizli) var(--egri),
      border-color var(--hizli) var(--egri);
  }

  .segment button.sec {
    border-color: var(--cizgi);
    background: var(--beyaz);
    color: var(--murekkep);
    font-weight: 720;
  }

  /* Etiketin en uzun sözcüğü seçiciyle yan yana sığmıyorsa seçici alt satıra iner; sözcük ortasından bölünmez. */
  .satir.secimli {
    flex-wrap: wrap;
    row-gap: 10px;
  }

  .secimli .dolgu {
    flex: 999 1 auto;
    width: min-content;
    overflow-wrap: break-word;
  }

  .secimli .segment {
    flex: 1 0 auto;
  }

  /* Mutfak profili: etiket üstte, seçimler tam genişlikte altta. */
  .satir.dikey {
    flex-direction: column;
    align-items: stretch;
    gap: 11px;
  }

  .grup > .satir.dikey + .satir.dikey {
    border-top: 1px solid var(--cizgi);
  }

  /* Üç eşit sütun; uzun sözcük kendi sütununu genişletir, üçü birden sığmazsa sonuncusu alt satıra iner. */
  .segment.uclu {
    display: flex;
    flex-wrap: wrap;
    border-radius: 25px;
  }

  .segment.uclu button {
    flex: 1 1 20%;
    min-width: max-content;
    max-width: 100%;
    padding-inline: 6px;
  }

  .cipler {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
  }

  .cip {
    min-height: 40px;
    padding: 8px 14px;
    box-sizing: border-box;
    border: 1px solid var(--cizgi);
    border-radius: 99px;
    background: var(--beyaz);
    color: var(--ikincil);
    font-family: var(--govde);
    font-size: 14px;
    font-weight: 620;
    line-height: 1.2;
    transition:
      background-color var(--hizli) var(--egri),
      border-color var(--hizli) var(--egri),
      color var(--hizli) var(--egri);
  }

  .cip.sec {
    border-color: var(--vurgu);
    background: var(--vurgu-zemin);
    color: var(--vurgu-yazi);
    font-weight: 720;
  }

  /* Şefin hafızası: notlar anahtarın altında, her satırda sil düğmesi. */
  .notlar {
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .notlar .not {
    min-height: 56px;
    padding-block: 9px;
    padding-inline-end: 6px;
    font-weight: 560;
  }

  .notlar .not:last-child {
    border-bottom: 0;
    border-radius: 0 0 18px 18px;
  }

  .not-sil {
    display: grid;
    flex: none;
    place-items: center;
    width: 44px;
    height: 44px;
    border-radius: 50%;
    color: var(--ikincil);
    transition: background-color var(--hizli) var(--egri);
  }

  .not-sil:active {
    background: var(--keten);
  }

  .satir.bos {
    margin: 0;
    color: var(--ikincil);
    font-size: 14px;
    font-weight: 470;
  }

  .profil-not {
    margin: 10px 4px 0;
    color: var(--ikincil);
    font-size: 13px;
    line-height: 1.45;
  }

  .anahtar {
    position: relative;
    display: block;
    flex: 0 0 51px;
    width: 51px;
    height: 31px;
    box-sizing: border-box;
    border-radius: 99px;
    background: var(--ikincil);
    transition: background-color var(--hizli) var(--egri);
  }

  .anahtar i {
    position: absolute;
    top: 3px;
    left: 3px;
    display: block;
    width: 25px;
    height: 25px;
    border-radius: 50%;
    background: var(--beyaz);
    transition: transform var(--hizli) var(--egri);
  }

  .anahtar.acik {
    background: var(--vurgu);
  }

  .anahtar.acik i {
    transform: translateX(20px);
  }

  .tehlike {
    margin-top: 14px;
    color: var(--tehlike);
    font-weight: 650;
  }

  .tehlike > :global(svg) {
    color: var(--tehlike);
  }

  .tehlike.onay {
    border-color: var(--tehlike);
    background: color-mix(in srgb, var(--tehlike) 6%, var(--beyaz));
  }

  .surum {
    margin: 24px 0 3px;
    color: var(--ikincil);
    font-size: 13px;
    font-weight: 540;
    line-height: 1.5;
    text-align: center;
  }

  @media (max-width: 350px) {
    .satir {
      gap: 10px;
      padding-inline: 12px;
    }

    .yonet {
      padding-inline: 0;
    }

    .segment button {
      min-width: 46px;
      padding-inline: 8px;
    }

    .sure {
      padding-inline: 15px;
    }
  }
</style>

<script lang="ts">
  import { t, dil, DILLER, turkceMi } from "../dil/dil";
  import { gunOnce } from "../dil/bicim";
  // Hesap sekmesi: kalan süre, abonelik, pişirme ayarları, yardım ve veri yönetimi.
  import AltMenu from "../tasarim/bilesenler/AltMenu.svelte";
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
      ? t("Bu ay kalan canlı şef süren.")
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
  <AltMenu aktif="hesap" />

  <div class="icerik">
    <section class="sure">
      <div class={["bakiyeler", { cift: ekDk > 0 }]}>
        <div class="taban">
          <b>{aboneMi() ? t("{0} aboneliği", planAdi(durum.plan)) : t("Ücretsiz deneme")}</b>
          <strong class="dakika">
            {#if dk == null}
              —
            {:else}
              {dk} <span>{t("dk")}</span>
            {/if}
          </strong>
          <p>{altMetin}</p>
        </div>
        {#if ekDk > 0}
          <div class="ek-dakika" role="group" aria-label={t("Ek dakikan: {0} dk. Süresi dolmaz.", ekDk)}>
            <b aria-hidden="true">{t("Ek dakika")}</b>
            <strong aria-hidden="true" class="dakika">{ekDk} <span>{t("dk")}</span></strong>
            <p aria-hidden="true">{t("Süresi dolmaz.")}</p>
          </div>
        {:else}
          <SefYuzu {sef} kemer boyut={115} />
        {/if}
      </div>
      {#if aboneMi() && durum.yenilenme}
        <p class="yenileme">
          <Simge ad="takvim" boyut={20} />{t("{0} günü yenilenir.", tarihYaz(durum.yenilenme))}
        </p>
      {/if}

      {#if aboneMi()}
        {#if ekSatisMumkun()}
          <button class="dugme yonet" onclick={() => git("abonelik")}>
            <Simge ad="arti" boyut={21} />{t("Ek dakika al")}
          </button>
        {/if}
        <button class="dugme ince yonet" onclick={abonelikYonet}>
          <Simge ad="disari" boyut={20} />{t("Aboneliği yönet ya da iptal et")}
        </button>
      {:else if satisMumkun()}
        <button class="dugme yonet" onclick={() => git("abonelik")}>
          {t("Abonelik seçenekleri")}<Simge ad="sag" boyut={18} />
        </button>
      {/if}
    </section>

    <div class="kisayollar">
      <button class="satir defter-kart" onclick={() => git("defter")}>
        <Simge ad="defter" boyut={24} kalinlik={2.25} />
        <span class="dolgu">
          <b>{t("Pişirme defteri")}</b>
          <small>
            {#if defterOzet.tabak}
              {t(unvanD.ad)} · {t("{0} tabak", defterOzet.tabak)}
            {:else}
              {t("Pişirdiğin her yemek, notun ve fotoğrafın burada.")}
            {/if}
            {#if yeniRozet}
              <span class="nokta" role="img" aria-label={t("Yeni rozet")}>{t("Yeni rozet")}</span>
            {/if}
          </small>
        </span>
        <Simge ad="sag" boyut={18} />
      </button>

      {#if davet.acik}
        <div class="davet">
          {#if davet.girebilir}
            <button class="satir" onclick={() => panelAc("davet")}>
              <Simge ad="kalem" boyut={24} />
              <span class="dolgu">{t("Davet kodum var")} <small>{t("Arkadaşının kodunu gir, ikinize de {0}'ar dk.", davetDk())}</small></span>
              <Simge ad="sag" boyut={18} />
            </button>
          {/if}
          <button class="satir" onclick={() => panelAc("davet")}>
            <Simge ad="paylas" boyut={24} kalinlik={2.25} />
            <span class="dolgu">{t("Arkadaşını davet et")} <small>{t("İkinize de {0}'ar dakika canlı şef.", davetDk())}</small></span>
            <Simge ad="sag" boyut={18} />
          </button>
        </div>
      {/if}
    </div>

    <section class="bolum">
      <h2 class="h2 baslik">{t("Pişirme")}</h2>
      <div class="grup">
        <button class="satir sef-satiri" onclick={() => panelAc("sefSec")}>
          <SefYuzu {sef} kemer boyut={54} />
          <span class="dolgu">
            <span class="okuyucu">{t("Şefin")}</span>
            <b>{sef.ad}</b>
            <small>{sef.unvan()}</small>
          </span>
          <strong>{t("Değiştir")}</strong>
          <Simge ad="sag" boyut={18} />
        </button>
        <div class="satir dikey kamera">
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

    <section class="bolum">
      <h2 class="h2 baslik">{t("Dil ve görünüm")}</h2>
      <div class="grup">
        <label class="satir dil-satiri">
          <Simge ad="dunya" boyut={24} kalinlik={2.25} />
          <span class="dolgu">
            {t("Uygulama dili")}
            <small>{DILLER.find((d) => d.kod === dil())?.ad}<br />{t("Şef de bu dilde konuşur.")}</small>
          </span>
          <Simge ad="sag" boyut={18} />
          <select value={dil()} aria-label={t("Uygulama dili")} onchange={(e) => dilDegistir(e.currentTarget.value)}>
            {#each DILLER as d (d.kod)}
              <option value={d.kod} lang={d.kod}>{d.ad}</option>
            {/each}
          </select>
        </label>
        <div class="satir dikey">
          <span class="dolgu">{t("Görünüm")}</span>
          <span class="segment uclu" role="radiogroup" aria-label={t("Görünüm")}>
            {#each [["sistem", t("Sistem")], ["acik", t("Açık")], ["koyu", t("Koyu")]] as [k, ad] (k)}
              <button role="radio" aria-checked={gorunum === k} class={{ sec: gorunum === k }} onclick={() => gorunumSec(k as "sistem" | "acik" | "koyu")}>{ad}</button>
            {/each}
          </span>
          <small>{t("Gece modu göz yormaz; sistem seçiliyse telefonunu izler.")}</small>
        </div>
        <button class="satir" role="switch" aria-checked={hareketAyari()} onclick={() => hareketAyarla(!hareketAyari())}>
          <span class="dolgu"> {t("Hareketli görseller")} <small>{t("Tarif kapakları ve şefin yüzü kıpırdar. Kapalıyken fotoğraf durur, daha az internet harcar.")}</small>
          </span>
          <span class={["anahtar", { acik: hareketAyari() }]} aria-hidden="true"><i></i></span>
        </button>
        {#if !turkceMi()}
          <div class="satir dikey">
            <span class="dolgu">{t("Ölçüler")} <small>{olcuSistemi() === "abd" ? t("Bardak (cup), ons ve °F") : t("Gram, mililitre ve °C")}</small></span>
            <span class="segment" role="radiogroup" aria-label={t("Ölçüler")}>
              <button role="radio" aria-checked={olcuSistemi() === "metrik"} class={{ sec: olcuSistemi() === "metrik" }} onclick={() => olcuDegistir("metrik")}>{t("Metrik")}</button>
              <button role="radio" aria-checked={olcuSistemi() === "abd"} class={{ sec: olcuSistemi() === "abd" }} onclick={() => olcuDegistir("abd")}>{t("ABD")}</button>
            </span>
          </div>
        {/if}
      </div>
    </section>

    <section class="bolum profil">
      <h2 class="h2 baslik">{t("Mutfak profilim")}</h2>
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
              <button class={["cip", { sec: !!pr.kacin?.includes(a) }]} aria-pressed={!!pr.kacin?.includes(a)} onclick={() => kacinDegistir(a)}>
                {#if pr.kacin?.includes(a)}<Simge ad="tamam" boyut={15} />{/if}
                {etiketAdi(a)}
              </button>
            {/each}
          </div>
        </div>
      </div>
      <p class="profil-not"><Simge ad="uyari" boyut={22} />{t("Profilin yalnız bu telefonda saklanır. Şefi kullandığında yanıt için yapay zekâya gönderilir. Ciddi alerjin varsa paket etiketlerini kendin de kontrol et.")}</p>
    </section>

    <section class="bolum hafiza" data-bolum="hafiza">
      <h2 class="h2 baslik">{t("Şefin hafızası")}</h2>
      <div class="grup">
        <button class="satir" role="switch" aria-checked={hafizaAcik()} onclick={() => hafizaAyarla(!hafizaAcik())}>
          <span class="dolgu"> {t("Şef beni hatırlasın")} <small>{t("Önceki pişirmelerini, puanlarını ve sevdiklerini bilir; işine yarayacak şeyleri not alır.")}</small>
          </span>
          <span class={["anahtar", { acik: hafizaAcik() }]} aria-hidden="true"><i></i></span>
        </button>
        {#if hafizaAcik()}
          {#if notlar.length}
            <h3 class="not-baslik">{t("Şefin notları")}</h3>
            <ul class="notlar" aria-label={t("Şefin notları")}>
              {#each notlar as n (n.id)}
                <li class="satir not">
                  <span class="dolgu">{n.metin} <small>{ne(n.t)}</small></span>
                  <button class="not-sil" aria-label={t("Notu sil: {0}", n.metin)} onclick={() => hafizaNotuSil(n.id)}>
                    <Simge ad="sil" boyut={20} kalinlik={2} />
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
          <Simge ad="sil" boyut={20} />
          <span class="dolgu" aria-live="polite">{hafizaSilOnay ? t("Emin misin? Tekrar dokun, şefin hafızası silinir") : t("Şefin hafızasını sil")}</span>
          {#if hafizaSilOnay}
            <Simge ad="uyari" boyut={20} />
          {/if}
        </button>
      {/if}
    </section>

    <section class="bolum">
      <h2 class="h2 baslik">{t("Yardım ve yasal")}</h2>
      <div class="grup">
        <button class="satir" onclick={() => disAc(yasalAdres("gizlilik"))}>
          <Simge ad="disari" boyut={22} kalinlik={2.25} />
          <span class="dolgu">{t("Gizlilik ve KVKK")}</span>
          <Simge ad="sag" boyut={18} />
        </button>
        <button class="satir" onclick={() => disAc(yasalAdres("kosullar"))}>
          <Simge ad="disari" boyut={22} kalinlik={2.25} />
          <span class="dolgu">{t("Kullanım koşulları")}</span>
          <Simge ad="sag" boyut={18} />
        </button>
        <button class="satir" onclick={() => disAc(yasalAdres("destek"))}>
          <Simge ad="disari" boyut={22} kalinlik={2.25} />
          <span class="dolgu">{t("Destek ve iletişim")}</span>
          <Simge ad="sag" boyut={18} />
        </button>
        <button class="satir" onclick={() => panelAc("bildir")}>
          <Simge ad="bayrak" boyut={22} />
          <span class="dolgu">{t("Uygunsuz yanıt ya da sorun bildir")}</span>
          <Simge ad="sag" boyut={18} />
        </button>
      </div>

      {#if onayVar()}
        <button class="satir" onclick={onayGeriAl}>
          <Simge ad="kilit" boyut={22} />
          <span class="dolgu">{t("Yapay zekâ onayını geri al")} <small>{t("Görüntün, sesin ve yazdıkların artık gönderilmez. Şefi yeniden açarsan onayın yine sorulur.")}</small></span>
        </button>
      {/if}
      <button class={["satir tehlike", { onay: silOnay }]} onclick={sil}>
        <Simge ad="sil" boyut={20} />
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
    padding: 23px var(--kenar) 17px;
    background: var(--menu-zemin);
    color: var(--ters);
  }

  .ust-cubuk .h1 {
    font-size: 36px;
    overflow-wrap: anywhere;
  }

  .icerik {
    max-width: 720px;
    margin-inline: auto;
    padding-bottom: calc(var(--alt) + 28px);
    overflow-wrap: anywhere;
  }

  .sure {
    --odak: var(--ters);
    padding: 22px var(--kenar);
    background: var(--kil);
    color: var(--ters);
  }

  .bakiyeler {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
  }

  .bakiyeler :global(.yuz) {
    block-size: 126px;
    outline: 4px solid var(--kemer);
    outline-offset: -4px;
  }

  .bakiyeler.cift {
    display: grid;
    grid-template-columns: minmax(0, 1.22fr) minmax(0, 1fr);
    align-items: stretch;
  }

  .taban {
    min-width: 0;
  }

  .cift .taban {
    padding-block: 12px;
  }

  .ek-dakika {
    padding: 12px;
    padding-inline-start: 17px;
    background: var(--kemer-alt);
    border-radius: 16px;
  }

  .bakiyeler b {
    font-size: 17px;
    font-weight: 770;
  }

  .cift b {
    font-size: 16px;
  }

  .dakika {
    display: block;
    margin-top: 6px;
    font: 670 64px/1 var(--baslik);
    letter-spacing: -2.2px;
  }

  .cift .dakika {
    font-size: clamp(42px, calc(var(--en) * .136), 53px);
  }

  .dakika span {
    display: inline-block;
    font: 600 21px/1 var(--govde);
    letter-spacing: 0;
  }

  .sure p {
    margin-top: 3px;
    font-size: 15px;
    font-weight: 510;
    line-height: 1.42;
  }

  .sure .yenileme {
    display: flex;
    align-items: center;
    gap: 9px;
    margin-top: 15px;
  }

  .yonet {
    margin-top: 18px;
    background: var(--ters);
    color: var(--kil);
    border: 0;
  }

  .yonet.ince {
    margin: 5px 0 -7px;
    padding-inline: 0;
    background: var(--saydam);
    color: var(--ters);
  }

  .kisayollar {
    padding: 13px var(--kenar) 20px;
  }

  .satir {
    gap: 13px;
    min-height: 60px;
    padding: 11px 0;
    border-bottom: 0;
    font-size: 17px;
    font-weight: 750;
    line-height: 1.22;
  }

  .satir > :global(svg),
  .sef-satiri strong {
    color: var(--vurgu-yazi);
  }

  .satir small,
  .satir.dikey > small {
    margin-top: 3px;
    color: var(--ikincil);
    font-size: 15px;
    font-weight: 510;
    line-height: 1.42;
  }

  .satir.dikey > small {
    margin-top: 0;
  }

  .dolgu .uyari {
    color: var(--uyari);
  }

  .davet,
  button.satir + button.satir,
  .grup + button.satir:not(.tehlike) {
    border-top: 2px solid var(--cizgi);
  }

  .nokta {
    display: inline-block;
    margin-inline-start: 6px;
    font-size: 14px;
    font-weight: 780;
    color: var(--vurgu-yazi);
  }

  .bolum {
    padding: 21px var(--kenar) 20px;
    border-top: 6px solid var(--keten);
  }

  .baslik {
    margin-bottom: 10px;
  }

  .grup {
    border: 0;
    border-radius: 0;
    background: var(--saydam);
  }

  .sef-satiri {
    gap: 10px;
  }

  .sef-satiri :global(.yuz) {
    block-size: 61px;
  }

  .sef-satiri b {
    font: 680 23px/1.1 var(--baslik);
    letter-spacing: -.8px;
  }

  .sef-satiri small {
    font-size: 14px;
  }

  .sef-satiri strong {
    max-width: 34%;
    font-size: 15px;
  }

  .dil-satiri {
    position: relative;
  }

  .dil-satiri select {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    opacity: 0;
    cursor: pointer;
  }

  .dil-satiri:focus-within {
    outline: 3px solid var(--odak);
    outline-offset: 3px;
  }

  .satir.dikey {
    flex-direction: column;
    align-items: stretch;
    gap: 12px;
    padding-block: 12px;
    font-size: 18px;
  }

  .segment {
    display: flex;
    flex-wrap: wrap;
  }

  .segment button {
    flex: 1 1 20%;
    padding-inline: 4px;
    max-width: 100%;
    font-size: 15px;
    font-weight: 720;
  }

  .cipler {
    display: flex;
    flex-wrap: wrap;
    gap: 7px;
  }

  .cip {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 5px;
    min-height: 44px;
    min-width: 44px;
    padding: 8px 12px;
    border-radius: 12px;
    background: var(--keten);
    font-size: 14px;
    font-weight: 720;
  }

  .cip.sec {
    background: var(--murekkep);
    color: var(--kagit);
  }

  .profil-not,
  .satir.bos,
  .notlar .not,
  .surum {
    color: var(--ikincil);
    font-size: 15px;
    font-weight: 510;
    line-height: 1.42;
  }

  .profil .profil-not {
    display: flex;
    gap: 10px;
    padding: 15px;
    border-radius: 14px;
    background: var(--uyari-zemin);
    color: var(--uyari);
  }

  .not-baslik {
    margin-top: 22px;
    font-size: 18px;
  }

  .not-sil {
    display: grid;
    flex: none;
    place-items: center;
    width: 44px;
    height: 44px;
    border-radius: 50%;
    color: var(--murekkep);
  }

  .satir.tehlike {
    min-height: 44px;
    gap: 6px;
    color: var(--tehlike);
    font-weight: 720;
    font-size: 15px;
    border-top: 0;
  }

  .tehlike > :global(svg) {
    color: inherit;
  }

  .tehlike.onay {
    padding-inline: 12px;
    border-radius: 12px;
    background: var(--uyari-zemin);
    color: var(--uyari);
  }

  .surum {
    padding-inline: var(--kenar);
  }

  @media (max-width: 359px) {
    .bakiyeler :global(.yuz) {
      inline-size: 86px;
      block-size: 102px;
    }

    .ek-dakika {
      padding-inline: 12px;
    }

    .cift b,
    .segment button {
      font-size: 14px;
    }

    .satir {
      gap: 9px;
    }
  }
</style>

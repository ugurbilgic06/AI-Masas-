<script lang="ts">
  import { DIL, dilSec, MARKA, SISTEM, sistemSec, t, YEREL } from "../cekirdek/dil";
  // Hesap: kalan süre, abonelik, ders ayarları, yardım ve yasal, verileri silme.
  import Yaprak from "../tasarim/bilesenler/Yaprak.svelte";
  import Simge from "../tasarim/bilesenler/Simge.svelte";
  import { abonelikYonet, aboneMi, davet, davetDk, durum, ekDkKalan, ekSatisMumkun, geri, git, hafizayiSil, hatirlatmaAc, hatirlatmaKapat, hatirlatmaMumkun, kaydet, kayit, onayGeriAl, onayVar, panelAc, planAdi, satisMumkun, verileriSil } from "../cekirdek/uygulama.svelte";
  import { hafizaVarMi } from "../cekirdek/hafiza";
  import { SURUM, yasalAdres } from "../cekirdek/ortam";
  import { disAc } from "../cekirdek/platform";
  import { tarihYaz } from "../cekirdek/yardimci";

  const dk = $derived(durum.kalan_sn == null ? null : Math.max(0, Math.floor(durum.kalan_sn / 60)));
  // Abone değilse ve ücretsiz süre bittiyse kalan sürenin hepsi satın alınan ek dakikadır.
  const yalnizEk = $derived(!aboneMi() && ekDkKalan() > 0 && (durum.taban_kalan_sn ?? 0) < 60);
  const altMetin = $derived(
    aboneMi()
      ? `${t("Bu ay kalan canlı ders süren.")}${durum.yenilenme ? ` ${t("{tarih} günü yenilenir.", { tarih: tarihYaz(durum.yenilenme) })}` : ""}`
      : yalnizEk
        ? t("Tek seferlik aldığın dakikalar, süresi dolmaz.")
        : durum.donem === "ay"
          ? t("Ücretsiz süren her ay yenilenir.")
          : durum.donem === "gun"
            ? t("Ücretsiz süren her gün yenilenir.")
            : t("Bu cihaza bir kerelik ücretsiz canlı ders süresi."),
  );

  // Hoca hafızası (2.0): proje notları bu telefonda, özeti ders başlarken modele gider; silmek ilerlemeye dokunmaz.
  let hafizaVar = $state(hafizaVarMi());
  let hafizaOnay = $state(false);
  let hafizaZ = 0;
  function hafizaSilDokun() {
    if (!hafizaVar) return;
    if (!hafizaOnay) {
      hafizaOnay = true;
      clearTimeout(hafizaZ);
      hafizaZ = window.setTimeout(() => (hafizaOnay = false), 4000);
      return;
    }
    hafizaOnay = false;
    hafizayiSil();
    hafizaVar = false;
  }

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

  // Hatırlatma yalnız mağaza uygulamasında; izin reddedilirse telefon bir daha sormaz, ayarlar gerekir.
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

<Yaprak baslik={t("Hesap")} kapat={geri}>
  <div class="sure">
    <span class="etiket">{aboneMi() ? t("{plan} aboneliği", { plan: planAdi(durum.plan) }) : yalnizEk ? t("Ek dakika") : t("Ücretsiz deneme")}</span>
    <b class="h2">{dk == null ? "—" : t("{n} dk", { n: dk })}</b>
    <small>{altMetin}</small>
    {#if ekDkKalan() > 0 && !yalnizEk}<small>{@html t("İçinde <b class=\"mono\">{n} dk</b> ek dakika var, süresi dolmaz.", { n: ekDkKalan() })}</small>{/if}
  </div>
  {#if aboneMi()}
    <button class="satir" onclick={abonelikYonet}><span class="dolgu">{t("Aboneliği yönet ya da iptal et")}</span><Simge ad="disari" boyut={18} /></button>
  {:else if satisMumkun()}
    <button class="satir" onclick={() => git("abonelik")}><span class="dolgu">{t("Abonelik seçenekleri")}</span><Simge ad="sag" boyut={18} /></button>
  {/if}
  {#if ekSatisMumkun()}
    <button class="satir" onclick={() => git("abonelik")}><span class="dolgu">{t("Ek dakika al")}<small>{t("Tek seferlik 10 ya da 30 dakika, süresi dolmaz.")}</small></span><Simge ad="sag" boyut={18} /></button>
  {/if}
  {#if davet.acik}
    {#if davet.girebilir}
      <button class="satir" onclick={() => panelAc("davet")}><span class="dolgu">{t("Davet kodum var")}<small>{t("Arkadaşının kodunu gir, ikinize de {n}'ar dk.", { n: davetDk() })}</small></span><Simge ad="sag" boyut={18} /></button>
    {/if}
    <button class="satir" onclick={() => panelAc("davet")}><span class="dolgu">{t("Arkadaşını davet et")}<small>{t("İkinize de {n}'ar dakika canlı ders.", { n: davetDk() })}</small></span><Simge ad="sag" boyut={18} /></button>
  {/if}

  <h3 class="baslik">{t("Ders")}</h3>
  <div class="satir">
    <span class="dolgu">{t("Başlangıç kamerası")}</span>
    <span class="segment" role="radiogroup" aria-label={t("Başlangıç kamerası")}>
      <button role="radio" aria-checked={kayit.ayar.kamera === "user"} class={{ sec: kayit.ayar.kamera === "user" }} onclick={() => kamera("user")}>{t("Ön")}</button>
      <button role="radio" aria-checked={kayit.ayar.kamera === "environment"} class={{ sec: kayit.ayar.kamera === "environment" }} onclick={() => kamera("environment")}>{t("Arka")}</button>
    </span>
  </div>
  <div class="satir">
    <span class="dolgu">{t("Dil")}</span>
    <span class="segment" role="radiogroup" aria-label={t("Dil")}>
      <button role="radio" lang="tr" aria-checked={DIL === "tr"} class={{ sec: DIL === "tr" }} onclick={() => dilSec("tr")}>{t("Türkçe")}</button>
      <button role="radio" lang="en" aria-checked={DIL === "en"} class={{ sec: DIL === "en" }} onclick={() => dilSec("en")}>{t("English")}</button>
    </span>
  </div>
  {#if DIL === "en"}
    <div class="satir">
      <span class="dolgu">{t("Tığ işi terimleri")}<small>{SISTEM === "us" ? t("ABD: sık iğne (sc), ikili trabzan (dc)") : t("BK: sık iğne (dc), ikili trabzan (tr)")}</small></span>
      <span class="segment" role="radiogroup" aria-label={t("Tığ işi terimleri")}>
        <button role="radio" aria-checked={SISTEM === "us"} class={{ sec: SISTEM === "us" }} onclick={() => sistemSec("us")}>{t("US")}</button>
        <button role="radio" aria-checked={SISTEM === "uk"} class={{ sec: SISTEM === "uk" }} onclick={() => sistemSec("uk")}>{t("UK")}</button>
      </span>
    </div>
  {/if}
  <button class="satir" role="switch" aria-checked={kayit.ayar.kulaklik} onclick={kulaklik}>
    <span class="dolgu">{t("Kulaklıkla kullanıyorum")}<small>{t("Hoca konuşurken sözünü kesebilirsin.")}</small></span>
    <span class={["anahtar", { acik: kayit.ayar.kulaklik }]}><i></i></span>
  </button>
  {#if hatirlatmaMumkun()}
    <button class="satir" role="switch" aria-checked={!!kayit.hatirlatma} onclick={hatirlatma}>
      <span class="dolgu"
        >{t("Yarım kalan projeyi hatırlat")}<small
          >{izinKapali ? t("Bildirim izni kapalı: telefonun ayarlarından açabilirsin.") : t("Dersten bir gün sonra kısa bir bildirim gelir.")}</small
        ></span
      >
      <span class={["anahtar", { acik: !!kayit.hatirlatma }]}><i></i></span>
    </button>
  {/if}
  <button class={["satir", { tehlike: hafizaOnay }]} onclick={hafizaSilDokun} disabled={!hafizaVar}>
    <span class="dolgu"
      >{hafizaOnay ? t("Emin misin? Tekrar dokun, hafıza silinir") : t("Hocanın hafızasını sil")}<small
        >{hafizaVar ? t("Hoca her projede kaldığın yeri ve son notlarını bu telefonda tutar; ders başlarken özeti hocaya gider.") : t("Hocanın hafızası boş.")}</small
      ></span
    >
  </button>

  <h3 class="baslik">{t("Yardım ve yasal")}</h3>
  <button class="satir" onclick={() => disAc(yasalAdres("gizlilik"))}><span class="dolgu">{t("Gizlilik ve KVKK")}</span><Simge ad="disari" boyut={18} /></button>
  <button class="satir" onclick={() => disAc(yasalAdres("kosullar"))}><span class="dolgu">{t("Kullanım koşulları")}</span><Simge ad="disari" boyut={18} /></button>
  <button class="satir" onclick={() => disAc(yasalAdres("destek"))}><span class="dolgu">{t("Destek ve iletişim")}</span><Simge ad="disari" boyut={18} /></button>
  <button class="satir" onclick={() => panelAc("bildir")}><span class="dolgu">{t("Uygunsuz yanıt ya da sorun bildir")}</span><Simge ad="sag" boyut={18} /></button>
  {#if onayVar()}
    <button class="satir" onclick={onayGeriAl}><span class="dolgu">{t("Yapay zekâ onayını geri al")}<small>{t("Görüntün, sesin ve fotoğrafların artık gönderilmez. Canlı dersi ya da fotoğraf okumayı yeniden açarsan onayın yine sorulur.")}</small></span></button>
  {/if}
  <button class="satir tehlike" onclick={sil}>
    <span class="dolgu">{silOnay ? t("Emin misin? Tekrar dokun, her şey silinir") : t("Verilerimi sil")}</span>
  </button>
  <p class="surum mono">{t("{marka} {surum} · VARDAN", { marka: MARKA.toLocaleUpperCase(YEREL), surum: SURUM })}</p>
</Yaprak>

<style>
  .sure {
    display: grid;
    gap: 5px;
    margin-bottom: 12px;
    padding: 18px;
    border-radius: 24px;
    background: var(--plan-secili);
    text-align: center;
  }

  .sure .etiket { color: var(--plan-alt); font-size: 15px; }
  .sure .h2 {
    color: var(--uyari);
    font-size: clamp(40px, 11.2vw, 49px);
    font-variant-numeric: tabular-nums;
  }
  .sure small { color: var(--ikincil); font-size: 15px; }
  .sure small :global(b) { color: var(--murekkep); }

  .dolgu { flex: 1 1 auto; overflow-wrap: anywhere; }
  .satir { font-size: 16px; font-weight: 700; }
  .satir :global(svg) { color: var(--marka); }
  .baslik { margin: 24px 0 12px; font-size: 24px; }
  div.satir { flex-wrap: wrap; gap: 8px; }
  .segment { flex: none; background: var(--kagit); margin-left: auto; }

  .anahtar {
    flex: none;
    width: 48px;
    padding: 3px;
    border-radius: 15px;
    background: var(--cizgi-guclu);
  }
  .anahtar i {
    display: block;
    width: 23px;
    height: 23px;
    border-radius: 50%;
    background: var(--kagit);
    transition: transform var(--hizli) var(--egri);
  }
  .anahtar.acik { background: var(--marka); }
  .anahtar.acik i { transform: translateX(19px); }
  .tehlike { color: var(--tehlike); }
  .surum {
    margin-top: 22px;
    color: var(--ikincil);
    font-size: 12px;
    letter-spacing: .04em;
    text-align: center;
  }
</style>

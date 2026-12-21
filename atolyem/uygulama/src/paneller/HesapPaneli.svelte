<script lang="ts">
  import { DIL, dilSec, MARKA, SISTEM, sistemSec, t, YEREL } from "../cekirdek/dil";
  // Hesap: kalan süre, abonelik, ders ayarları, yardım ve yasal, verileri silme.
  import Yaprak from "../tasarim/bilesenler/Yaprak.svelte";
  import Simge from "../tasarim/bilesenler/Simge.svelte";
  import { abonelikYonet, aboneMi, davet, davetDk, durum, ekDkKalan, ekSatisMumkun, geri, git, hafizayiSil, hatirlatmaAc, hatirlatmaKapat, hatirlatmaMumkun, kaydet, kayit, panelAc, planAdi, satisMumkun, verileriSil } from "../cekirdek/uygulama.svelte";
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
      <button role="radio" lang="tr" aria-checked={DIL === "tr"} class={{ sec: DIL === "tr" }} onclick={() => dilSec("tr")}>Türkçe</button>
      <button role="radio" lang="en" aria-checked={DIL === "en"} class={{ sec: DIL === "en" }} onclick={() => dilSec("en")}>English</button>
    </span>
  </div>
  {#if DIL === "en"}
    <div class="satir">
      <span class="dolgu">Crochet terms<small>{SISTEM === "us" ? "US: single crochet (sc), double crochet (dc)" : "UK: double crochet (dc), treble (tr)"}</small></span>
      <span class="segment" role="radiogroup" aria-label="Crochet terms">
        <button role="radio" aria-checked={SISTEM === "us"} class={{ sec: SISTEM === "us" }} onclick={() => sistemSec("us")}>US</button>
        <button role="radio" aria-checked={SISTEM === "uk"} class={{ sec: SISTEM === "uk" }} onclick={() => sistemSec("uk")}>UK</button>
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
  <button class="satir tehlike" onclick={sil}>
    <span class="dolgu">{silOnay ? t("Emin misin? Tekrar dokun, her şey silinir") : t("Verilerimi sil")}</span>
  </button>
  <p class="surum mono">{MARKA.toLocaleUpperCase(YEREL)} {SURUM} · VARDAN</p>
</Yaprak>

<style>
  .sure {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 5px;
    padding: 2px 0 20px;
  }

  .sure .etiket {
    display: flex;
    align-items: center;
    gap: 9px;
  }

  .sure .etiket::before {
    content: "";
    width: 23px;
    flex: none;
    border-top: 3px dashed var(--vurgu);
  }

  .sure .h2 {
    font-size: clamp(39px, 11.2vw, 49px);
    font-stretch: 75%;
    font-weight: 780;
    font-variant-numeric: tabular-nums;
    line-height: 1.05;
    letter-spacing: -0.025em;
  }

  .sure small {
    color: var(--ikincil);
    font-size: 14.5px;
    line-height: 1.4;
  }

  .sure small :global(b) {
    color: var(--murekkep);
    font-size: 13.5px;
    font-weight: 650;
    word-spacing: -0.22em;
  }

  .dolgu {
    flex: 1;
    min-width: 0;
    overflow-wrap: anywhere;
  }

  .satir {
    gap: 12px;
    min-height: 56px;
    padding: 13px 0;
    font-size: 16.5px;
  }

  .satir :global(svg) {
    flex: none;
    color: var(--ikincil);
  }

  .baslik {
    margin: 22px 0 0;
    padding-bottom: 9px;
    border-bottom: 1px solid var(--murekkep);
    color: var(--murekkep);
    font-size: 18px;
    font-weight: 710;
    font-stretch: 88%;
    line-height: 1.25;
    letter-spacing: -0.01em;
  }

  .baslik + .satir {
    border-top: 0;
  }

  .segment {
    display: flex;
    flex: none;
    padding: 2px;
    border-radius: 9px;
    background: var(--kagit);
    box-shadow: inset 0 0 0 1px var(--cizgi);
  }

  .segment button {
    min-width: 55px;
    min-height: 44px;
    padding: 8px 10px;
    border-radius: 7px;
    color: var(--ikincil);
    font-size: 15px;
    font-weight: 530;
    line-height: 1.2;
    transition: transform var(--hizli) var(--egri);
  }

  .segment button:active {
    transform: scale(0.96);
  }

  .segment button.sec {
    background: var(--murekkep);
    color: var(--beyaz);
    font-weight: 650;
  }

  .anahtar {
    display: block;
    flex: none;
    width: 48px;
    height: 29px;
    padding: 3px;
    border-radius: 15px;
    background: var(--cizgi-guclu);
  }

  .anahtar i {
    display: block;
    width: 23px;
    height: 23px;
    border-radius: 50%;
    background: var(--beyaz);
    transition: transform 160ms var(--egri);
  }

  .anahtar.acik {
    background: var(--murekkep);
  }

  .anahtar.acik i {
    transform: translateX(19px);
  }

  .tehlike {
    color: var(--tehlike);
    font-weight: 630;
  }

  .surum {
    margin-top: 20px;
    padding-top: 14px;
    border-top: 1px solid var(--cizgi);
    color: var(--ikincil);
    font-size: 11.5px;
    font-weight: 500;
    letter-spacing: 0.04em;
    text-align: center;
  }

  @media (max-width: 359px) {
    .satir {
      gap: 9px;
      font-size: 16px;
    }

    .segment button {
      min-width: 48px;
      padding: 8px;
    }
  }
</style>

<script lang="ts">
  // Sen: profil (büyük üçlü, doğum bilgileri), plan ve dakikalar, insanlar, rehber, sabah bildirimi, görünüm,
  // dil, harita ayarları (ev sistemi, BaZi'de güneş saati), yardım, yasal sayfalar, kaynaklar, verileri silme.
  import { t, dil, DILLER, dilSecenekleri } from "../dil/dil";
  import {
    aboneMi, abonelikYonet, ayarYaz, benimHaritam, bildirimMumkun, durum, git, gorunumSec, gunlukBildirimAc, gunlukBildirimKapat,
    gunlukBildirimKur, isaretAdi, kaydet, kaydirmaYeri, kayit, kisiler, panelAc, planAdi, satisMumkun, ucretliKapali, verileriSil,
  } from "../cekirdek/uygulama.svelte";
  import { SURUM, yasalAdres } from "../cekirdek/ortam";
  import { disAc } from "../cekirdek/platform";
  import { tarihYaz } from "../cekirdek/yardimci";
  import { buyukUclu } from "../gok/kisi";
  import { ISARET_SEMBOL } from "../gok/temel";
  import { rehberBul } from "../okuma/rehberler";
  import Simge from "../tasarim/bilesenler/Simge.svelte";
  import RehberYuzu from "../tasarim/bilesenler/RehberYuzu.svelte";

  const k = $derived(benimHaritam());
  const uclu = $derived(k ? buyukUclu(k) : null);
  const rehber = $derived(rehberBul(kayit.ayar.rehber));
  const kalanDk = $derived(Math.max(0, Math.floor((durum.kalan_sn ?? durum.hak_sn ?? 0) / 60)));
  const dilAdi = $derived(DILLER.find((d) => d.kod === dil())?.ad ?? "English");
  const cokDil = dilSecenekleri().length > 1;
  const gorunum = $derived(kayit.ayar.gorunum ?? "koyu");

  let silOnay = $state(false);
  let siliniyor = $state(false);
  let silZ = 0;

  const saatYazisi = $derived.by(() => {
    const dk = kayit.bildirim?.dk ?? 8 * 60;
    return `${String(Math.floor(dk / 60)).padStart(2, "0")}:${String(dk % 60).padStart(2, "0")}`;
  });

  async function bildirimDegistir() {
    if (kayit.bildirim?.acik) await gunlukBildirimKapat();
    else await gunlukBildirimAc(kayit.bildirim?.dk ?? 8 * 60);
  }
  async function saatDegistir(e: Event) {
    const [s, d] = (e.currentTarget as HTMLInputElement).value.split(":").map(Number);
    if (Number.isNaN(s) || Number.isNaN(d)) return;
    kayit.bildirim = { acik: kayit.bildirim?.acik ?? false, dk: s * 60 + d };
    kaydet();
    await gunlukBildirimKur();
  }

  async function sil() {
    if (!silOnay) {
      silOnay = true;
      clearTimeout(silZ);
      silZ = window.setTimeout(() => (silOnay = false), 5000);
      return;
    }
    siliniyor = true;
    await verileriSil();
    siliniyor = false;
    silOnay = false;
  }
</script>

<div class="ekran sekmeli" {@attach kaydirmaYeri("sen")}>
  <div class="icerik">
    <header class="bas">
      <h1 class="h1">{kayit.profil?.ad || t("You")}</h1>
    </header>

    <button class="profil yuzey" onclick={() => git("kurulum")}>
      {#if uclu}
        <span class="uclu">
          <span><span class="isaret">{ISARET_SEMBOL[uclu.gunes]}</span><small>{isaretAdi(uclu.gunes)}</small></span>
          <span><span class="isaret">{ISARET_SEMBOL[uclu.ay]}</span><small>{isaretAdi(uclu.ay)}</small></span>
          <span><span class="isaret">{uclu.yukselen ? ISARET_SEMBOL[uclu.yukselen] : "?"}</span><small>{uclu.yukselen ? isaretAdi(uclu.yukselen) : t("Rising")}</small></span>
        </span>
        <span class="duzenle"><Simge ad="kalem" boyut={16} />{t("Edit birth details")}</span>
      {:else}
        <span class="dolgu"><b>{t("Add your birth details")}</b><small>{t("Unlock your chart, personal transits and compatibility.")}</small></span>
        <Simge ad="sag" boyut={18} />
      {/if}
    </button>

    <section class="bolum">
      <h2 class="grup-baslik">{t("Plan")}</h2>
      <div class="grup">
        <div class="satir ic">
          <span class="glif" aria-hidden="true"><Simge ad="yildiz" boyut={16} /></span>
          <span class="dolgu">{planAdi(durum.plan)}<small>{aboneMi() ? t("{0} min of live readings left", kalanDk) + (durum.yenilenme ? ` · ${t("renews {0}", tarihYaz(durum.yenilenme))}` : "") : t("{0} min of live reading to try", Math.max(0, kalanDk))}</small></span>
        </div>
        {#if aboneMi()}
          {#if satisMumkun()}<button class="satir ic" onclick={() => panelAc("dakika")}><span class="glif" aria-hidden="true"><Simge ad="arti" boyut={16} /></span><span class="dolgu">{t("Add minutes")}</span><Simge ad="sag" boyut={18} /></button>{/if}
          <button class="satir ic" onclick={abonelikYonet}><span class="glif" aria-hidden="true"><Simge ad="ayar" boyut={16} /></span><span class="dolgu">{t("Manage or cancel subscription")}</span><Simge ad="disari" boyut={17} /></button>
        {:else if !ucretliKapali()}
          <button class="satir ic vurgu" onclick={() => git("abonelik")}><span class="glif" aria-hidden="true"><Simge ad="ileri" boyut={16} /></span><span class="dolgu">{t("See Mantia Plus")}</span><Simge ad="sag" boyut={18} /></button>
        {/if}
      </div>
    </section>

    <section class="bolum">
      <h2 class="grup-baslik">{t("Your readings")}</h2>
      <div class="grup">
        <button class="satir ic" onclick={() => git("uyum")}>
          <span class="glif" aria-hidden="true"><Simge ad="uyum" boyut={16} /></span>
          <span class="dolgu">{t("People and compatibility")}<small>{kisiler().length === 1 ? t("1 person") : kisiler().length ? t("{0} people", kisiler().length) : t("Add a partner, friends or family")}</small></span>
          <Simge ad="sag" boyut={18} />
        </button>
        <button class="satir ic" onclick={() => panelAc("rehberSec")}>
          <span class="rehber-yuz"><RehberYuzu {rehber} boyut={30} /></span>
          <span class="dolgu">{t("Your guide")}<small>{rehber.ad}</small></span>
          <Simge ad="sag" boyut={18} />
        </button>
        <button class="satir ic" onclick={() => git("gokyuzu")}>
          <span class="glif" aria-hidden="true"><Simge ad="gokyuzu" boyut={16} /></span>
          <span class="dolgu">{t("Your star map")}</span>
          <Simge ad="sag" boyut={18} />
        </button>
      </div>
    </section>

    <section class="bolum">
      <h2 class="grup-baslik">{t("Settings")}</h2>
      <div class="grup">
        {#if bildirimMumkun()}
          <div class="satir ic">
            <span class="glif" aria-hidden="true"><Simge ad="zil" boyut={16} /></span>
            <span class="dolgu">{t("Morning reading reminder")}<small>{t("Each day's Moon and your reading")}</small></span>
            <button class={["anahtar", { acik: kayit.bildirim?.acik }]} role="switch" aria-checked={!!kayit.bildirim?.acik} aria-label={t("Morning reading reminder")} onclick={bildirimDegistir}><i></i></button>
          </div>
          {#if kayit.bildirim?.acik}
            <label class="satir ic">
              <span class="glif" aria-hidden="true"><Simge ad="saat" boyut={16} /></span>
              <span class="dolgu">{t("Reminder time")}</span>
              <input type="time" class="saat" value={saatYazisi} onchange={saatDegistir} />
            </label>
          {/if}
        {/if}
        <div class="satir ic secimli">
          <span class="glif" aria-hidden="true"><Simge ad="ay" boyut={16} /></span>
          <span class="dolgu">{t("Appearance")}</span>
          <div class="segment" role="radiogroup" aria-label={t("Appearance")}>
            <button role="radio" aria-checked={gorunum === "koyu"} class={{ sec: gorunum === "koyu" }} onclick={() => gorunumSec("koyu")}>{t("Night")}</button>
            <button role="radio" aria-checked={gorunum === "acik"} class={{ sec: gorunum === "acik" }} onclick={() => gorunumSec("acik")}>{t("Day")}</button>
            <button role="radio" aria-checked={gorunum === "sistem"} class={{ sec: gorunum === "sistem" }} onclick={() => gorunumSec("sistem")}>{t("Auto")}</button>
          </div>
        </div>
        <div class="satir ic">
          <span class="glif" aria-hidden="true"><Simge ad="kulak" boyut={16} /></span>
          <span class="dolgu">{t("I use headphones")}<small>{t("Your guide keeps listening while it speaks, so you can interrupt it.")}</small></span>
          <button class={["anahtar", { acik: kayit.ayar.kulaklik }]} role="switch" aria-checked={kayit.ayar.kulaklik} aria-label={t("I use headphones")} onclick={() => ayarYaz("kulaklik", !kayit.ayar.kulaklik)}><i></i></button>
        </div>
        {#if cokDil}
          <button class="satir ic" onclick={() => panelAc("dil")}>
            <span class="glif" aria-hidden="true"><Simge ad="dunya" boyut={16} /></span>
            <span class="dolgu">{t("Language")}<small>{dilAdi}</small></span>
            <Simge ad="sag" boyut={18} />
          </button>
        {/if}
      </div>
    </section>

    <section class="bolum">
      <h2 class="grup-baslik">{t("Chart settings")}</h2>
      <div class="grup">
        <div class="satir ic secimli">
          <span class="dolgu">{t("House system")}<small>{t("Placidus is the most common; Whole sign is the oldest.")}</small></span>
          <div class="segment" role="radiogroup" aria-label={t("House system")}>
            <button role="radio" aria-checked={(kayit.ayar.evSistemi ?? "placidus") === "placidus"} class={{ sec: (kayit.ayar.evSistemi ?? "placidus") === "placidus" }} onclick={() => ayarYaz("evSistemi", "placidus")}>{t("Placidus")}</button>
            <button role="radio" aria-checked={kayit.ayar.evSistemi === "whole"} class={{ sec: kayit.ayar.evSistemi === "whole" }} onclick={() => ayarYaz("evSistemi", "whole")}>{t("Whole sign")}</button>
          </div>
        </div>
        <div class="satir ic">
          <span class="dolgu">{t("BaZi: true solar time")}<small>{t("Traditional. Turn off to use clock time, like most apps.")}</small></span>
          <button class={["anahtar", { acik: kayit.ayar.gunesSaati ?? true }]} role="switch" aria-checked={kayit.ayar.gunesSaati ?? true} aria-label={t("BaZi: true solar time")} onclick={() => ayarYaz("gunesSaati", !(kayit.ayar.gunesSaati ?? true))}><i></i></button>
        </div>
      </div>
    </section>

    <section class="bolum">
      <h2 class="grup-baslik">{t("Help and legal")}</h2>
      <div class="grup">
        <button class="satir ic" onclick={() => panelAc("bildir")}><span class="glif" aria-hidden="true"><Simge ad="bayrak" boyut={16} /></span><span class="dolgu">{t("Report a problem")}</span><Simge ad="sag" boyut={18} /></button>
        <button class="satir ic" onclick={() => disAc(yasalAdres("destek", dil()))}><span class="glif" aria-hidden="true"><Simge ad="sohbet" boyut={16} /></span><span class="dolgu">{t("Help and contact")}</span><Simge ad="disari" boyut={17} /></button>
        <button class="satir ic" onclick={() => disAc(yasalAdres("kosullar", dil()))}><span class="glif" aria-hidden="true"><Simge ad="defter" boyut={16} /></span><span class="dolgu">{t("Terms of use")}</span><Simge ad="disari" boyut={17} /></button>
        <button class="satir ic" onclick={() => disAc(yasalAdres("gizlilik", dil()))}><span class="glif" aria-hidden="true"><Simge ad="kilit" boyut={16} /></span><span class="dolgu">{t("Privacy")}</span><Simge ad="disari" boyut={17} /></button>
        <button class="satir ic" onclick={() => disAc(yasalAdres("kaynaklar", dil()))}><span class="glif" aria-hidden="true"><Simge ad="bilgi" boyut={16} /></span><span class="dolgu">{t("Sources and credits")}<small>{t("Astronomy Engine, GeoNames, Hipparcos star data")}</small></span><Simge ad="disari" boyut={17} /></button>
      </div>
    </section>

    <section class="bolum">
      <div class="grup">
        <button class={["satir", "ic", "sil", { onay: silOnay }]} onclick={sil} disabled={siliniyor}>
          <span class="glif" aria-hidden="true"><Simge ad="sil" boyut={16} /></span>
          <span class="dolgu">{silOnay ? t("Tap again to delete everything") : t("Delete my data")}<small>{t("Birth details, people, journal and photos on this phone, and your account data on our server.")}</small></span>
        </button>
      </div>
    </section>

    <p class="eglence-notu">{t("Mantia {0}. For reflection and entertainment. Your guide is an AI, not a psychic.", SURUM)}</p>
  </div>
</div>

<style>
  .bas {
    padding-top: 22px;
  }
  .profil {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    width: 100%;
    margin-top: 16px;
    padding: 16px;
    color: var(--murekkep);
    text-align: start;
  }
  .uclu {
    display: flex;
    gap: 18px;
  }
  .uclu > span {
    display: grid;
    justify-items: center;
    gap: 2px;
  }
  .uclu .isaret {
    color: var(--vurgu-yazi);
    font-size: 28px;
    line-height: 1.1;
  }
  .uclu small {
    color: var(--ikincil);
    font-size: 12.5px;
    font-weight: 650;
  }
  .duzenle {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    color: var(--vurgu-yazi);
    font-size: 14px;
    font-weight: 650;
  }
  .grup-baslik {
    margin-bottom: 8px;
    color: var(--ikincil);
    font-size: 13px;
    font-weight: 750;
    letter-spacing: 0.08em;
    text-transform: uppercase;
  }
  .satir.ic {
    padding-inline: 14px;
  }
  .grup > .satir.ic:last-child {
    border-bottom: 0;
  }
  .glif {
    flex-basis: 30px;
  }
  .rehber-yuz {
    display: grid;
    flex: 0 0 30px;
    place-items: center;
  }
  .vurgu .dolgu {
    color: var(--vurgu-yazi);
  }
  .saat {
    min-height: 40px;
    padding: 6px 10px;
    border: 1px solid var(--cizgi);
    border-radius: 10px;
    background: var(--kagit);
    color: var(--murekkep);
    font: inherit;
  }
  .segment button {
    min-width: 0;
    padding-inline: 10px;
    font-size: 13px;
  }
  .secimli {
    flex-wrap: wrap;
    row-gap: 10px;
  }
  .secimli .dolgu {
    flex: 1 1 150px;
    overflow-wrap: normal;
  }
  .secimli .segment {
    margin-inline-start: auto;
  }
  .sil .dolgu {
    color: var(--tehlike);
  }
  .sil:not(.onay) .dolgu {
    color: var(--murekkep);
  }
</style>

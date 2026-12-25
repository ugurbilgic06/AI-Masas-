<script lang="ts">
  // Sen: profil (büyük üçlü, doğum bilgileri), plan ve dakikalar, insanlar, rehber, sabah bildirimi, görünüm,
  // dil, harita ayarları (ev sistemi, BaZi'de güneş saati), yardım, yasal sayfalar, kaynaklar, verileri silme.
  import { onMount } from "svelte";
  import { t, dil, DILLER, dilSecenekleri } from "../dil/dil";
  import {
    aboneMi, abonelikYonet, ayarYaz, benimHaritam, bildirimKapaliYazisi, bildirimMumkun, durum, git, gorunumSec, gunlukBildirimAc, gunlukBildirimKapat,
    gunlukBildirimKur, incelemeGirisi, isaretAdi, kaydet, kaydirmaYeri, kayit, kisiler, panelAc, planAdi, satisMumkun, ucretliKapali, verileriSil,
  } from "../cekirdek/uygulama.svelte";
  import { SURUM, yasalAdres } from "../cekirdek/ortam";
  import { disAc } from "../cekirdek/platform";
  import { tarihYaz } from "../cekirdek/yardimci";
  import { buyukUclu } from "../gok/kisi";
  import { ISARET_SEMBOL } from "../gok/temel";
  import { rehberBul } from "../okuma/rehberler";
  import Simge from "../tasarim/bilesenler/Simge.svelte";
  import RehberYuzu from "../tasarim/bilesenler/RehberYuzu.svelte";
  import { sigdir } from "../tasarim/sigdir";

  const k = $derived(benimHaritam());
  const uclu = $derived(k ? buyukUclu(k) : null);
  const rehber = $derived(rehberBul(kayit.ayar.rehber));
  const kalanDk = $derived(Math.max(0, Math.floor((durum.kalan_sn ?? durum.hak_sn ?? 0) / 60)));
  const dilAdi = $derived(DILLER.find((d) => d.kod === dil())?.ad ?? "English");
  const cokDil = dilSecenekleri().length > 1;
  const gorunum = $derived(kayit.ayar.gorunum ?? "sistem");

  let silOnay = $state(false);
  let siliniyor = $state(false);
  let silZ = 0;

  const saatYazisi = $derived.by(() => {
    const dk = kayit.bildirim?.dk ?? 8 * 60;
    return `${String(Math.floor(dk / 60)).padStart(2, "0")}:${String(dk % 60).padStart(2, "0")}`;
  });

  // Hatırlatma açık ama izin sonradan telefonun ayarından kapatılmış olabilir.
  let izinYok = $state(false);
  onMount(async () => {
    if (kayit.bildirim?.acik) izinYok = !(await gunlukBildirimKur()) && !!kayit.bildirim?.acik;
  });

  async function bildirimDegistir() {
    izinYok = false;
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
        <span class="uclu" {@attach sigdir("small")}>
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
          <span class="dolgu">{planAdi(durum.plan)}<small>{durum.inceleme ? t("Review access · {0} min left today", kalanDk) : aboneMi() ? t("{0} min of live readings left", kalanDk) + (durum.yenilenme ? ` · ${t("renews {0}", tarihYaz(durum.yenilenme))}` : "") : t("{0} min of live reading to try", Math.max(0, kalanDk))}</small></span>
        </div>
        {#if durum.inceleme}
          <!-- İnceleme erişiminde mağaza aboneliği yok: yönetim ve satın alma satırları gösterilmez. -->
        {:else if aboneMi()}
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
            <span class="dolgu">{t("Morning reading reminder")}<small>{izinYok ? bildirimKapaliYazisi() : t("Each day's Moon and your reading")}</small></span>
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
            <button role="radio" aria-checked={gorunum === "sistem"} class={{ sec: gorunum === "sistem" }} onclick={() => gorunumSec("sistem")}>{t("Auto")}</button>
            <button role="radio" aria-checked={gorunum === "acik"} class={{ sec: gorunum === "acik" }} onclick={() => gorunumSec("acik")}>{t("Day")}</button>
            <button role="radio" aria-checked={gorunum === "koyu"} class={{ sec: gorunum === "koyu" }} onclick={() => gorunumSec("koyu")}>{t("Night")}</button>
          </div>
        </div>
        <div class="satir ic">
          <span class="glif" aria-hidden="true"><Simge ad="defter" boyut={16} /></span>
          <span class="dolgu">{t("Guide remembers your readings")}<small>{t("Short notes from up to six recent readings go to your guide with each reading. Your journal itself stays on this phone.")}</small></span>
          <button class={["anahtar", { acik: kayit.ayar.hafiza !== false }]} role="switch" aria-checked={kayit.ayar.hafiza !== false} aria-label={t("Guide remembers your readings")} onclick={() => ayarYaz("hafiza", kayit.ayar.hafiza === false)}><i></i></button>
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
      <div class="grup" {@attach sigdir(".dolgu")}>
        <button class="satir ic" onclick={() => panelAc("bildir")}><span class="glif" aria-hidden="true"><Simge ad="bayrak" boyut={16} /></span><span class="dolgu">{t("Report a problem")}</span><Simge ad="sag" boyut={18} /></button>
        <button class="satir ic" onclick={() => disAc(yasalAdres("destek", dil()))}><span class="glif" aria-hidden="true"><Simge ad="sohbet" boyut={16} /></span><span class="dolgu">{t("Help and contact")}</span><Simge ad="disari" boyut={17} /></button>
        <button class="satir ic" onclick={() => disAc(yasalAdres("kosullar", dil()))}><span class="glif" aria-hidden="true"><Simge ad="defter" boyut={16} /></span><span class="dolgu">{t("Terms of use")}</span><Simge ad="disari" boyut={17} /></button>
        <button class="satir ic" onclick={() => disAc(yasalAdres("gizlilik", dil()))}><span class="glif" aria-hidden="true"><Simge ad="kilit" boyut={16} /></span><span class="dolgu">{t("Privacy")}</span><Simge ad="disari" boyut={17} /></button>
        <button class="satir ic" onclick={() => disAc(yasalAdres("kaynaklar", dil()))}><span class="glif" aria-hidden="true"><Simge ad="bilgi" boyut={16} /></span><span class="dolgu">{t("Sources and credits")}<small>{t("Astronomy Engine, GeoNames, Hipparcos star data")}</small></span><Simge ad="disari" boyut={17} /></button>
        {#if incelemeGirisi() && !durum.inceleme}
          <button class="satir ic" onclick={() => panelAc("inceleme")}><span class="glif" aria-hidden="true"><Simge ad="tamam" boyut={16} /></span><span class="dolgu">{t("Review access")}<small>{t("For app store reviewers")}</small></span><Simge ad="sag" boyut={18} /></button>
        {/if}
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
.profil {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  width: 100%;
  margin-top: 1.375rem;
  padding: 1.25rem 1rem;
  text-align: start;
}

.profil:has(.uclu) {
  border-color: var(--gok-ince);
  background: var(--ay-sahne);
  box-shadow: var(--gok-golge);
  color: var(--gok-yazi);
}

.profil:has(.uclu):not(:disabled):active {
  background: var(--ay-sahne);
}

.uclu {
  display: grid;
  flex: 1 1 13rem;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 0.5rem;
}

.uclu > span {
  display: grid;
  justify-items: center;
  gap: 0.5rem;
  min-width: 0;
  text-align: center;
}

.uclu .isaret {
  display: grid;
  place-items: center;
  width: 2.875rem;
  height: 2.875rem;
  border: 1px solid var(--gok-ince);
  border-radius: 50%;
  color: var(--gok-altin);
  font-size: 1.75rem;
}

.uclu small {
  width: 100%;
  color: var(--gok-ikincil);
  font-size: 0.875rem;
  font-weight: 590;
  line-height: 1.3;
  overflow-wrap: anywhere;
}

.duzenle {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.5rem;
  width: 100%;
  padding-top: 0.875rem;
  border-top: 1px solid var(--gok-ince);
  color: var(--gok-altin);
  font-size: 1rem;
  font-weight: 650;
}

.grup-baslik {
  margin-bottom: 0.75rem;
  color: var(--ikincil);
  font-size: 0.8125rem;
  font-weight: 710;
  letter-spacing: 0.105em;
  line-height: 1.35;
  text-transform: uppercase;
}

.satir.ic {
  padding-inline: 1rem;
}

.grup > .satir.ic:last-child {
  border-bottom: 0;
}

.rehber-yuz {
  display: grid;
  flex: 0 0 2.25rem;
  place-items: center;
}

.vurgu .dolgu {
  color: var(--vurgu-yazi);
  font-weight: 690;
}

.saat {
  /* iPhone'da saat kutusu görünüm sıfırlanmadan kendi genişliğini alır (temel.css'teki tarih kutusu notu). */
  -webkit-appearance: none;
  appearance: none;
  min-width: 0;
  max-width: 50%;
  min-height: 44px;
  padding: 0.5rem 0.625rem;
  border: 1px solid var(--sinir);
  border-radius: 0.75rem;
  background: var(--kagit);
  color: var(--murekkep);
  font-size: 1rem;
  font-variant-numeric: tabular-nums;
}

.secimli {
  flex-wrap: wrap;
  row-gap: 0.875rem;
}

.secimli .dolgu {
  flex: 1 1 9.5rem;
}

.secimli .segment {
  display: grid;
  width: 100%;
  margin-inline-start: auto;
}

.segment button {
  padding-inline: 0.5rem;
}

.sil .dolgu {
  color: var(--tehlike);
}

.sil .glif {
  background: var(--tehlike-zemin);
  color: var(--tehlike);
}

.sil.onay {
  border-radius: var(--yaricap);
  background: var(--tehlike-zemin);
}

@media (min-width: 600px) {
  .uclu {
    max-width: 24rem;
  }

  .duzenle {
    width: auto;
    padding-top: 0;
    border-top: 0;
  }

  .secimli .segment {
    width: auto;
    min-width: 14rem;
  }
}
</style>

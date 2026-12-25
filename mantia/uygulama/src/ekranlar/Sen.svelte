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
  let silAn = 0;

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
      silAn = Date.now();
      clearTimeout(silZ);
      silZ = window.setTimeout(() => (silOnay = false), 5000);
      return;
    }
    // Hızlı çift dokunuş onay sayılmaz.
    if (Date.now() - silAn < 600) return;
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
          {#each [{ ad: t("Sun"), i: uclu.gunes }, { ad: t("Moon"), i: uclu.ay }, { ad: t("Rising"), i: uclu.yukselen }] as u (u.ad)}
            <span><small>{u.ad}</small><b>{u.i ? isaretAdi(u.i) : "?"}</b></span>
          {/each}
        </span>
        <span class="duzenle">{t("Edit birth details")}</span>
      {:else}
        <span class="dolgu"><b>{t("Add your birth details")}</b><small>{t("Unlock your chart, personal transits and compatibility.")}</small></span>
        <Simge ad="sag" boyut={18} />
      {/if}
    </button>

    <section class="bolum">
      <h2 class="grup-baslik">{t("Plan")}</h2>
      <div class="ayarlar">
        <div class="satir">
          <span class="dolgu">{planAdi(durum.plan)}<small>{durum.inceleme ? t("Review access · {0} min left today", kalanDk) : aboneMi() ? t("{0} min of live readings left", kalanDk) + (durum.yenilenme ? `, ${t("renews {0}", tarihYaz(durum.yenilenme))}` : "") : t("{0} min of live reading to try", Math.max(0, kalanDk))}</small></span>
        </div>
        {#if durum.inceleme}
          <!-- İnceleme erişiminde mağaza aboneliği yok: yönetim ve satın alma satırları gösterilmez. -->
        {:else if aboneMi()}
          {#if satisMumkun()}<button class="satir" onclick={() => panelAc("dakika")}><span class="dolgu">{t("Add minutes")}</span><Simge ad="sag" boyut={18} /></button>{/if}
          <button class="satir" onclick={abonelikYonet}><span class="dolgu">{t("Manage or cancel subscription")}</span><Simge ad="disari" boyut={17} /></button>
        {:else if !ucretliKapali()}
          <button class="satir vurgu" onclick={() => git("abonelik")}><span class="dolgu">{t("See Mantia Plus")}</span><Simge ad="sag" boyut={18} /></button>
        {/if}
      </div>
    </section>

    <section class="bolum">
      <h2 class="grup-baslik">{t("Your readings")}</h2>
      <div class="ayarlar">
        <button class="satir" onclick={() => git("uyum")}>
          <span class="dolgu">{t("People and compatibility")}<small>{kisiler().length === 1 ? t("1 person") : kisiler().length ? t("{0} people", kisiler().length) : t("Add a partner, friends or family")}</small></span>
          <Simge ad="sag" boyut={18} />
        </button>
        <button class="satir" onclick={() => panelAc("rehberSec")}>
          <span class="dolgu">{t("Your guide")}<small>{rehber.ad}</small></span>
          <span class="rehber-yuz"><RehberYuzu {rehber} boyut={36} /></span>
          <Simge ad="sag" boyut={18} />
        </button>
        <button class="satir" onclick={() => git("gokyuzu")}>
          <span class="dolgu">{t("Your star map")}</span>
          <Simge ad="sag" boyut={18} />
        </button>
      </div>
    </section>

    <section class="bolum">
      <h2 class="grup-baslik">{t("Settings")}</h2>
      <div class="ayarlar">
        {#if bildirimMumkun()}
          <div class="satir">
            <span class="dolgu">{t("Morning reading reminder")}<small>{izinYok ? bildirimKapaliYazisi() : t("Each day's Moon and your reading")}</small></span>
            <button class={["anahtar", { acik: kayit.bildirim?.acik }]} role="switch" aria-checked={!!kayit.bildirim?.acik} aria-label={t("Morning reading reminder")} onclick={bildirimDegistir}><i></i></button>
          </div>
          {#if kayit.bildirim?.acik}
            <label class="satir">
              <span class="dolgu">{t("Reminder time")}</span>
              <input type="time" class="saat" value={saatYazisi} onchange={saatDegistir} />
            </label>
          {/if}
        {/if}
        <div class="satir secimli">
          <span class="dolgu">{t("Appearance")}</span>
          <div class="segment" role="radiogroup" aria-label={t("Appearance")}>
            <button role="radio" aria-checked={gorunum === "sistem"} class={{ sec: gorunum === "sistem" }} onclick={() => gorunumSec("sistem")}>{t("Auto")}</button>
            <button role="radio" aria-checked={gorunum === "acik"} class={{ sec: gorunum === "acik" }} onclick={() => gorunumSec("acik")}>{t("Day")}</button>
            <button role="radio" aria-checked={gorunum === "koyu"} class={{ sec: gorunum === "koyu" }} onclick={() => gorunumSec("koyu")}>{t("Night")}</button>
          </div>
        </div>
        <div class="satir">
          <span class="dolgu">{t("Guide remembers your readings")}<small>{t("Short notes from up to six recent readings go to your guide with each reading. Your journal itself stays on this phone.")}</small></span>
          <button class={["anahtar", { acik: kayit.ayar.hafiza !== false }]} role="switch" aria-checked={kayit.ayar.hafiza !== false} aria-label={t("Guide remembers your readings")} onclick={() => ayarYaz("hafiza", kayit.ayar.hafiza === false)}><i></i></button>
        </div>
        <div class="satir">
          <span class="dolgu">{t("I use headphones")}<small>{t("Your guide keeps listening while it speaks, so you can interrupt it.")}</small></span>
          <button class={["anahtar", { acik: kayit.ayar.kulaklik }]} role="switch" aria-checked={kayit.ayar.kulaklik} aria-label={t("I use headphones")} onclick={() => ayarYaz("kulaklik", !kayit.ayar.kulaklik)}><i></i></button>
        </div>
        {#if cokDil}
          <button class="satir" onclick={() => panelAc("dil")}>
            <span class="dolgu">{t("Language")}<small>{dilAdi}</small></span>
            <Simge ad="sag" boyut={18} />
          </button>
        {/if}
      </div>
    </section>

    <section class="bolum">
      <h2 class="grup-baslik">{t("Chart settings")}</h2>
      <div class="ayarlar">
        <div class="satir secimli">
          <span class="dolgu">{t("House system")}<small>{t("Placidus is the most common; Whole sign is the oldest.")}</small></span>
          <div class="segment" role="radiogroup" aria-label={t("House system")}>
            <button role="radio" aria-checked={(kayit.ayar.evSistemi ?? "placidus") === "placidus"} class={{ sec: (kayit.ayar.evSistemi ?? "placidus") === "placidus" }} onclick={() => ayarYaz("evSistemi", "placidus")}>{t("Placidus")}</button>
            <button role="radio" aria-checked={kayit.ayar.evSistemi === "whole"} class={{ sec: kayit.ayar.evSistemi === "whole" }} onclick={() => ayarYaz("evSistemi", "whole")}>{t("Whole sign")}</button>
          </div>
        </div>
        <div class="satir">
          <span class="dolgu">{t("BaZi: true solar time")}<small>{t("Traditional. Turn off to use clock time, like most apps.")}</small></span>
          <button class={["anahtar", { acik: kayit.ayar.gunesSaati ?? true }]} role="switch" aria-checked={kayit.ayar.gunesSaati ?? true} aria-label={t("BaZi: true solar time")} onclick={() => ayarYaz("gunesSaati", !(kayit.ayar.gunesSaati ?? true))}><i></i></button>
        </div>
      </div>
    </section>

    <section class="bolum">
      <h2 class="grup-baslik">{t("Help and legal")}</h2>
      <div class="ayarlar" {@attach sigdir(".dolgu")}>
        <button class="satir" onclick={() => panelAc("bildir")}><span class="dolgu">{t("Report a problem")}</span><Simge ad="sag" boyut={18} /></button>
        <button class="satir" onclick={() => disAc(yasalAdres("destek", dil()))}><span class="dolgu">{t("Help and contact")}</span><Simge ad="disari" boyut={17} /></button>
        <button class="satir" onclick={() => disAc(yasalAdres("kosullar", dil()))}><span class="dolgu">{t("Terms of use")}</span><Simge ad="disari" boyut={17} /></button>
        <button class="satir" onclick={() => disAc(yasalAdres("gizlilik", dil()))}><span class="dolgu">{t("Privacy")}</span><Simge ad="disari" boyut={17} /></button>
        <button class="satir" onclick={() => disAc(yasalAdres("kaynaklar", dil()))}><span class="dolgu">{t("Sources and credits")}<small>{t("Astronomy Engine, GeoNames, Hipparcos star data")}</small></span><Simge ad="disari" boyut={17} /></button>
        {#if incelemeGirisi() && !durum.inceleme}
          <button class="satir" onclick={() => panelAc("inceleme")}><span class="dolgu">{t("Review access")}<small>{t("For app store reviewers")}</small></span><Simge ad="sag" boyut={18} /></button>
        {/if}
      </div>
    </section>

    <section class="bolum">
      <div class="ayarlar">
        <button class={["satir", "sil", { onay: silOnay }]} onclick={sil} disabled={siliniyor}>
          <span class="dolgu">{silOnay ? t("Tap again to delete everything") : t("Delete my data")}<small>{t("Birth details, people, journal and photos on this phone, and your account data on our server.")}</small></span>
        </button>
      </div>
    </section>

    <p class="eglence-notu">{t("Mantia {0}. For reflection and entertainment. Your guide is an AI, not a psychic.", SURUM)}</p>
  </div>
</div>

<style>
/* Kimlik kâğıdı: Güneş, Ay ve yükselen yazıyla. */
.profil {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.875rem;
  width: 100%;
  margin-top: 0.875rem;
  padding: 1rem 1.125rem;
  text-align: start;
}

.uclu {
  display: flex;
  flex: 1 1 100%;
  flex-wrap: wrap;
  gap: 0.5rem 1.75rem;
}

.profil .dolgu {
  flex: 1 1 0;
}

.uclu > span {
  min-width: 0;
}

.uclu small,
.uclu b {
  display: block;
  overflow-wrap: anywhere;
}

.uclu small {
  color: var(--ikincil);
  font-size: 0.9375rem;
  line-height: 1.3;
}

.uclu b {
  font-size: 1.3125rem;
  font-weight: 680;
  font-stretch: 90%;
  line-height: 1.2;
  letter-spacing: -0.014em;
}

.duzenle {
  flex: 1 0 100%;
  color: var(--vurgu-yazi);
  font-weight: 650;
  text-decoration: underline;
  text-decoration-thickness: 1px;
  text-underline-offset: 0.2em;
}

.grup-baslik {
  margin-bottom: 0.5rem;
  font-size: 1.375rem;
  font-weight: 660;
  font-stretch: 92%;
  line-height: 1.2;
  letter-spacing: -0.016em;
}

.ayarlar {
  border-top: 1px solid var(--serit);
}

.satir {
  min-height: 3.25rem;
  padding-block: 0.8125rem;
  border-color: var(--serit);
  font-size: 1.0625rem;
}

.satir .dolgu small {
  margin-top: 0.125rem;
}

.rehber-yuz {
  flex: none;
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
  border-radius: var(--kucuk-yaricap);
  background: var(--beyaz);
  color: var(--murekkep);
  font-variant-numeric: tabular-nums;
}

.secimli {
  flex-wrap: wrap;
  row-gap: 0.75rem;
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

.vurgu .dolgu {
  color: var(--vurgu-yazi);
}

.sil .dolgu {
  color: var(--tehlike);
}

.sil.onay {
  margin-inline: -0.75rem;
  width: calc(100% + 1.5rem);
  padding-inline: 0.75rem;
  border-radius: var(--yaricap);
  background: var(--tehlike-zemin);
}

@media (min-width: 600px) {
  .secimli .segment {
    width: auto;
    min-width: 14rem;
  }
}
</style>

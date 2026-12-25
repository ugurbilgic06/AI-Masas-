<script lang="ts">
  // Doğum bilgileri (ilk açılışta ve "Sen" sekmesinden düzenlerken). Kaydedince büyük üçlü ve birkaç işaret gösterilir.
  import { cinYilAdi, kutupluElement } from "../dil/cin-adi";
  import { t } from "../dil/dil";
  import type { Yer } from "../cekirdek/depo";
  import { benimHaritam, dogumSonra, donusYap, geri, isaretAdi, kayit, profilKaydet, profilVar, ui } from "../cekirdek/uygulama.svelte";
  import { buyukUclu } from "../gok/kisi";
  import { ISARET_SEMBOL } from "../gok/temel";
  import { tarihCoz } from "../gok/zaman";
  import { tzGecerli } from "../gok/zaman";
  import Simge from "../tasarim/bilesenler/Simge.svelte";
  import DogumFormu from "../tasarim/bilesenler/DogumFormu.svelte";
  import { sigdir } from "../tasarim/sigdir";

  const duzenleme = profilVar();
  const eski = kayit.profil?.dogum;

  let ad = $state(kayit.profil?.ad ?? "");
  let dogumAdi = $state(kayit.profil?.dogumAdi ?? "");
  let tarih = $state(eski?.tarih ?? "");
  let saat = $state(eski?.saat ?? "");
  let saatYok = $state(!!eski && !eski.saat);
  let yer = $state<Yer | null>(eski?.yer ?? null);
  let goster = $state(false);
  let ayrinti = $state(!!kayit.profil?.dogumAdi);

  const bugun = new Date();
  const tarihHatasi = $derived.by(() => {
    if (!tarih) return null;
    const d = tarihCoz(tarih);
    if (!d || d.yil < 1900 || d.yil > bugun.getFullYear()) return t("Enter a date between 1900 and today.");
    if (new Date(d.yil, d.ay - 1, d.gun) > bugun) return t("That date is in the future.");
    return null;
  });
  const hazir = $derived(!!tarih && !tarihHatasi && (saatYok || /^\d{2}:\d{2}$/.test(saat)) && !!yer && tzGecerli(yer.tz));
  const eksik = $derived(hazir ? null : !tarih ? t("Add your date of birth.") : tarihHatasi ? tarihHatasi : !(saatYok || saat) ? t("Add your birth time, or tick “I don't know”.") : t("Choose the city you were born in."));
  /** Eksik alana iner; yazılan alansa klavyeyi de açar. */
  function eksigeGit() {
    const alan = document.querySelector<HTMLInputElement>(!tarih || tarihHatasi ? ".form input[type=date]" : !(saatYok || saat) ? ".form input[type=time]" : ".form input[type=search], .form .secili button");
    alan?.scrollIntoView({ block: "center", behavior: "smooth" });
    alan?.focus({ preventScroll: true });
  }

  function kaydetVeGoster() {
    if (!hazir || !yer) return;
    profilKaydet({ tarih, saat: saatYok ? null : saat, yer: $state.snapshot(yer) as Yer }, ad, dogumAdi);
    goster = true;
    document.querySelector<HTMLElement>(".ekran")?.scrollTo({ top: 0 });
  }

  const k = $derived(goster ? benimHaritam() : null);
  const uclu = $derived(k ? buyukUclu(k) : null);
</script>

<!-- Masadaki porselen tabak: ortasında burcun işareti. -->
{#snippet tabak(isaret: string)}
  <span class="tabak">
    <svg viewBox="-60 -60 120 120" aria-hidden="true">
      <circle r="58" class="porselen" />
      <circle r="53" class="mavi" stroke-width="3.5" stroke-dasharray="2.2 5.2" />
      <circle r="48" class="kirmizi" stroke-width="1.2" />
      <circle r="38" class="cukur" />
    </svg>
    <span class="isaret">{isaret}</span>
  </span>
{/snippet}

{#if goster && k && uclu}
  <div class="ekran acilis">
    <div class="icerik ozet">
      <h1 class="h1">{kayit.profil?.ad ? t("{0}, this is your sky", kayit.profil.ad) : t("This is your sky")}</h1>
      <ul class="uclu" {@attach sigdir("b")}>
        <li class="gunes">
          {@render tabak(ISARET_SEMBOL[uclu.gunes])}
          <span class="ad"><b>{isaretAdi(uclu.gunes)}</b><small>{t("Sun")}</small></span>
        </li>
        <li>
          {@render tabak(ISARET_SEMBOL[uclu.ay])}
          <span class="ad"><b>{isaretAdi(uclu.ay)}{k.ayBelirsiz ? "?" : ""}</b><small>{t("Moon")}</small></span>
        </li>
        <li>
          {@render tabak(uclu.yukselen ? ISARET_SEMBOL[uclu.yukselen] : "?")}
          <span class="ad"><b>{uclu.yukselen ? isaretAdi(uclu.yukselen) : t("Unknown")}</b><small>{t("Rising")}</small></span>
        </li>
      </ul>
      <p class="cumle">
        {t("Your Sun shows how you shine, your Moon how you feel, and your rising sign how you meet the world.")}
      </p>
      <dl class="diger yuzey">
        <div>
          <dt>{t("Chinese zodiac")}</dt>
          <dd>{cinYilAdi(k.cin.sutun.element, k.cin.sutun.hayvan)}</dd>
        </div>
        <div>
          <dt>{t("Vedic Moon")}</dt>
          <dd>{t("{0} · {1}", isaretAdi(k.vedik.ay.isaret), k.vedik.ay.naksatra.ad)}</dd>
        </div>
        <div>
          <dt>{t("Life Path")}</dt>
          <dd>{k.sayilar.yasamYolu}</dd>
        </div>
        <div>
          <dt>{t("Day Master")}</dt>
          <dd>{kutupluElement(k.bazi.gunUstasi.yang, k.bazi.gunUstasi.element)}</dd>
        </div>
      </dl>
      {#if k.saatBilinmiyor}
        <p class="alan-notu">{t("Without a birth time there's no rising sign. You can add it later under You.")}</p>
      {/if}
    </div>

    <div class="alt-alan">
      <button class="dugme" onclick={donusYap}>{duzenleme ? t("Done") : ui.donus === "oku" || !ui.donus ? t("Enter Mantia") : t("Continue")}<Simge ad="ileri" boyut={22} /></button>
    </div>
  </div>
{:else}
  <div class="ekran form-ekrani">
    <header class="ust-cubuk">
      {#if duzenleme || kayit.dogumSonra}
        <button class="ikon-dugme geri" onclick={geri} aria-label={t("Back")}><Simge ad="geri" /></button>
      {:else}
        <span></span>
      {/if}
      <span class="etiket">{duzenleme ? t("Birth details") : t("Your chart")}</span>
      {#if duzenleme || kayit.dogumSonra}
        <span class="bos"></span>
      {:else}
        <button class="bag" onclick={dogumSonra}>{t("Not now")}</button>
      {/if}
    </header>

    <div class="akis icerik">
      <h1 class="h1">{duzenleme ? t("Edit your birth details") : t("When and where were you born?")}</h1>
      <p class="giris-notu">{t("Mantia calculates your charts on this phone. Your birth details aren't sent anywhere unless you ask for a reading.")}</p>

      <label class="alan-etiket" for="kurulum-ad">{t("What should your guide call you?")}</label>
      <input id="kurulum-ad" class="alan" type="text" maxlength="40" autocomplete="given-name" placeholder={t("First name or nickname (optional)")} bind:value={ad} />

      <DogumFormu bind:tarih bind:saat bind:saatYok bind:yer />
      {#if tarihHatasi}
        <p class="hata" role="alert">{tarihHatasi}</p>
      {/if}

      {#if ayrinti}
        <label class="alan-etiket" for="kurulum-dogum-adi">{t("Full name at birth")}</label>
        <input id="kurulum-dogum-adi" class="alan" type="text" maxlength="80" autocomplete="name" bind:value={dogumAdi} />
        <p class="alan-notu">{t("Used only for numerology (Expression and Soul Urge numbers).")}</p>
      {:else}
        <button type="button" class="bag numeroloji" onclick={() => (ayrinti = true)}>
          <Simge ad="arti" boyut={18} />{t("Add your birth name for numerology")}
        </button>
      {/if}
    </div>

    <div class="alt-alan">
      <button class="dugme" disabled={!hazir} onclick={kaydetVeGoster}>{duzenleme ? t("Save") : t("See my chart")}</button>
      {#if eksik}<button class="bag" onclick={eksigeGit}>{eksik}</button>{/if}
    </div>
  </div>
{/if}

<style>
.ekran {
  display: flex;
  flex-direction: column;
  height: var(--ekran);
  overflow: hidden;
}

.akis {
  flex: 1 1 auto;
  min-height: 0;
  overflow-y: auto;
  padding-bottom: 2rem;
  overscroll-behavior: contain;
  scroll-padding-block: 1rem;
}

.ust-cubuk .bos,
.ust-cubuk > span:first-child {
  flex: 0 0 44px;
}

.h1 {
  max-width: 17ch;
  margin-top: 0.5rem;
}

.giris-notu {
  max-width: 52ch;
  margin-top: 0.875rem;
  margin-bottom: 1.5rem;
  color: var(--ikincil);
  font-size: 1rem;
  line-height: 1.55;
  text-wrap: pretty;
}

.hata {
  margin-top: 0.625rem;
  color: var(--tehlike);
  font-size: 1rem;
  font-weight: 600;
}

.numeroloji {
  margin-top: 0.875rem;
  text-align: start;
}

.alt-alan {
  display: grid;
  gap: 0.625rem;
  text-align: center;
}

.acilis {
  overflow-y: auto;
}

/* Üç tabak: Güneş büyük, Ay ve yükselen yanında üst üste. */
.uclu {
  display: grid;
  grid-template-columns: minmax(0, 0.8fr) minmax(0, 1fr);
  align-items: center;
  gap: 0.875rem 1rem;
  max-width: 27rem;
  margin-top: 1.25rem;
}

.uclu li {
  display: grid;
  grid-template-columns: minmax(0, 4.25rem) minmax(0, 1fr);
  align-items: center;
  gap: 0.75rem;
}

.uclu .gunes {
  grid-row: span 2;
  grid-template-columns: minmax(0, 1fr);
}

.tabak {
  position: relative;
  display: grid;
  place-items: center;
  container-type: inline-size;
}

.tabak svg {
  width: 100%;
  filter: var(--nesne-golge);
}

.tabak .isaret {
  position: absolute;
  color: var(--levha-yazi);
  font-size: 38cqi;
  line-height: 1;
}

.porselen {
  fill: var(--porselen-ust);
}

.cukur {
  fill: var(--porselen-alt);
}

.mavi {
  fill: none;
  stroke: var(--levha-cizgi);
}

.kirmizi {
  fill: none;
  stroke: var(--levha-iz);
}

.uclu .ad {
  min-width: 0;
}

.gunes .ad {
  text-align: center;
}

.uclu b {
  display: block;
  font-size: 1.1875rem;
  font-weight: 700;
  font-stretch: 92%;
  line-height: 1.15;
  letter-spacing: -0.012em;
}

.uclu .gunes b {
  font-size: 1.5rem;
}

.uclu small {
  display: block;
  color: var(--ikincil);
  font-size: 0.9375rem;
}

.ozet {
  flex: 1 0 auto;
  padding-top: 1.5rem;
  padding-bottom: 1.75rem;
}

.cumle {
  margin-top: 1.5rem;
  font-size: 1.125rem;
  font-weight: 520;
  line-height: 1.4;
  text-wrap: pretty;
}

.diger {
  margin-top: 1.25rem;
  padding: 0.25rem 1rem;
}

.diger div {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  justify-content: space-between;
  gap: 0 1rem;
  padding-block: 0.75rem;
}

.diger div + div {
  border-top: 1px solid var(--cizgi);
}

.diger dt {
  color: var(--ikincil);
}

.diger dd {
  font-weight: 690;
  text-align: end;
}

.acilis .alt-alan {
  z-index: 1;
  position: sticky;
  bottom: 0;
}

@media (max-width: 359px) {
  .uclu {
    column-gap: 0.75rem;
  }

  .uclu li:not(.gunes) {
    grid-template-columns: 3.5rem minmax(0, 1fr);
    gap: 0.5rem;
  }
}

@media (max-height: 540px) {
  .form-ekrani {
    overflow-y: auto;
  }

  .akis {
    flex-shrink: 0;
    overflow: visible;
  }

  .acilis .alt-alan {
  z-index: 1;
    position: static;
  }
}
</style>

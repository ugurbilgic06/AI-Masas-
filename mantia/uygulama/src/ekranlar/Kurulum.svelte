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
  import Yildizlar from "../tasarim/bilesenler/Yildizlar.svelte";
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
  // İlk harita gök sahnesiyle başlar: durum çubuğu gece renginde (App.svelte).
  $effect(() => {
    ui.koyuUst = goster && k && uclu ? "kurulum" : null;
  });
</script>

{#if goster && k && uclu}
  <div class="ekran acilis">
    <div class="sahne">
      <Yildizlar adet={120} tohum={k.an.getUTCDate() * 31 + k.an.getUTCMonth()} />
      <div class="sahne-icerik">
        <p class="ust-yazi">{kayit.profil?.ad ? t("{0}, this is your sky", kayit.profil.ad) : t("This is your sky")}</p>
        <ul class="uclu" {@attach sigdir("b")}>
          <li>
            <span class="isaret buyuk">{ISARET_SEMBOL[uclu.gunes]}</span>
            <b>{isaretAdi(uclu.gunes)}</b>
            <small>{t("Sun")}</small>
          </li>
          <li>
            <span class="isaret buyuk">{ISARET_SEMBOL[uclu.ay]}</span>
            <b>{isaretAdi(uclu.ay)}{k.ayBelirsiz ? "?" : ""}</b>
            <small>{t("Moon")}</small>
          </li>
          <li>
            {#if uclu.yukselen}
              <span class="isaret buyuk">{ISARET_SEMBOL[uclu.yukselen]}</span>
              <b>{isaretAdi(uclu.yukselen)}</b>
            {:else}
              <span class="isaret buyuk soluk">?</span>
              <b>{t("Unknown")}</b>
            {/if}
            <small>{t("Rising")}</small>
          </li>
        </ul>
      </div>
    </div>

    <div class="icerik ozet">
      <p class="cumle">
        {t("Your Sun shows how you shine, your Moon how you feel, and your rising sign how you meet the world.")}
      </p>
      <dl class="diger" {@attach sigdir("dt", "dd")}>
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
  display: block;
  overflow-y: auto;
  padding-top: 0;
}

.sahne {
  position: relative;
  display: grid;
  place-items: center;
  min-height: clamp(17rem, calc(var(--ekran) * 0.39), 27rem);
  margin: 0 calc(-1 * var(--sag)) 0 calc(-1 * var(--sol));
  overflow: hidden;
  padding: calc(var(--ust) + 2rem) calc(0.875rem + var(--sag)) 2rem calc(0.875rem + var(--sol));
  border-radius: 0 0 2.25rem 2.25rem;
  background: var(--gok-sahne);
  color: var(--gok-yazi);
}

.sahne-icerik {
  position: relative;
  display: grid;
  justify-items: center;
  gap: 1.625rem;
  width: 100%;
  max-width: 34rem;
  --vurgu-yazi: var(--gok-altin);
}

.sahne-icerik .ust-yazi {
  text-align: center;
}

.uclu {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 0.375rem;
  width: 100%;
  text-align: center;
}

.uclu li {
  display: grid;
  align-content: start;
  justify-items: center;
  gap: 0.5rem;
  min-width: 0;
  animation: belir 600ms var(--egri) both;
}

.uclu li:nth-child(2) {
  animation-delay: 120ms;
}

.uclu li:nth-child(3) {
  animation-delay: 240ms;
}

.buyuk {
  display: grid;
  place-items: center;
  width: 4.125rem;
  height: 4.125rem;
  border: 1px solid var(--gok-parlak);
  border-radius: 50%;
  background: var(--gok-yuzey);
  color: var(--gok-altin);
  font-size: 2.375rem;
}

.soluk {
  color: var(--gok-soluk);
}

.uclu b {
  max-width: 100%;
  font-family: var(--baslik);
  font-size: clamp(1.0625rem, 4.75vw, 1.5rem);
  font-weight: 510;
  line-height: 1.2;
  overflow-wrap: anywhere;
}

.uclu small {
  color: var(--gok-ikincil);
  font-size: 0.8125rem;
  font-weight: 670;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}

@keyframes belir {
  from {
    opacity: 0;
    transform: translateY(0.625rem);
  }
}

.ozet {
  padding-top: 1.75rem;
  padding-bottom: 1.75rem;
}

.cumle {
  font-family: var(--baslik);
  font-size: 1.3125rem;
  font-weight: 430;
  line-height: 1.45;
  letter-spacing: -0.015em;
  text-wrap: pretty;
}

.diger {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0.75rem;
  margin-top: 1.5rem;
}

.diger div {
  padding: 1rem;
  border: 1px solid var(--cizgi);
  border-radius: 1.125rem;
  background: var(--kart-isik);
  box-shadow: var(--kart-golge);
}

.diger dt {
  color: var(--ikincil);
  font-size: 0.875rem;
  font-weight: 640;
  line-height: 1.3;
}

.diger dd {
  margin-top: 0.4375rem;
  font-size: 1.0625rem;
  font-weight: 680;
  line-height: 1.35;
}

.acilis .alt-alan {
  position: sticky;
  bottom: 0;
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
    position: static;
  }
}
</style>

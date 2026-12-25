<script lang="ts">
  // İlk açılış: Mantia'yı tanıtır, ardından yapay zekâ bildirimi, eğlence ve yansıtma çerçevesi, gizlilik ve 18+ onayı.
  import { t, dil, dilSecenekleri } from "../dil/dil";
  import Simge from "../tasarim/bilesenler/Simge.svelte";
  import OnayKutusu from "../tasarim/bilesenler/OnayKutusu.svelte";
  import Nesne from "../tasarim/bilesenler/Nesne.svelte";
  import Marka from "../tasarim/bilesenler/Marka.svelte";
  import { durum, onayVer, panelAc, ui } from "../cekirdek/uygulama.svelte";
  import { yasalAdres } from "../cekirdek/ortam";
  import { disAc } from "../cekirdek/platform";

  let yas = $state(false);
  let anladim = $state(false);
  let riza = $state<HTMLElement>();
  const ucretsizDk = $derived(Math.max(1, Math.round((durum.hak_sn || 180) / 60)));
  // Dil seçimi ilk ekranda (Mirac 21 Ara 12.34): cihaz dili kendiliğinden seçilir, o ülkede başka dil konuşan buradan değiştirir.
  const diller = dilSecenekleri();
  const dilAdi = diller.find((d) => d.kod === dil())?.ad ?? "English";
</script>

{#if ui.onayAdim === 1}
  <div class="ekran giris">
    <div class="akis">
      <header class="tepe">
        <Marka boyut={38} />
        {#if diller.length > 1}
          <button class="dil-dugme" onclick={() => panelAc("dil")} aria-label={`${t("Language")}: ${dilAdi}`}>
            <Simge ad="dunya" boyut={18} />
            <span>{dilAdi}</span>
          </button>
        {/if}
      </header>

      <!-- Masanın kendisi: fincan, kartlar ve harita tabağı. -->
      <div class="masa" aria-hidden="true">
        <span class="fincan"><Nesne tur="kahve" /></span>
        <span class="kartlar"><Nesne tur="tarot" /></span>
        <span class="tabak"><Nesne tur="harita" /></span>
      </div>

      <section class="bas">
        <p class="slogan">{t("Your cup, your cards, your sky.")}</p>
        <h1 class="h1">{t("A live guide that reads with you.")}</h1>
        <ul class="nasil">
          <li>
            <b>{t("Show your coffee cup, tea leaves, tarot cards, coins or palm.")}</b>
            <small>{t("Your guide looks through the camera and talks it through with you, out loud.")}</small>
          </li>
          <li>
            <b>{t("Your birth chart, read three ways.")}</b>
            <small>{t("Western, Vedic and Chinese astrology, plus numerology and the night sky you were born under.")}</small>
          </li>
          <li>
            <b>{t("Your sky, every day.")}</b>
            <small>{t("The Moon, retrogrades and the transits touching your own chart.")}</small>
          </li>
        </ul>
      </section>
    </div>

    <div class="alt-alan">
      <button class="dugme" onclick={() => (ui.onayAdim = 2)}>{t("Begin")}<Simge ad="ileri" boyut={22} /></button>
      <small>{t("Your first {0} live minutes are free. No account needed.", ucretsizDk)}</small>
    </div>
  </div>
{:else}
  <div class="ekran izin">
    <header class="ust-cubuk">
      <button class="ikon-dugme geri" onclick={() => (ui.onayAdim = 1)} aria-label={t("Back")}>
        <Simge ad="geri" />
      </button>
      <span class="etiket">{t("Before you start")}</span>
      <span class="adimlar" role="img" aria-label={t("Step 2 of 2")}><i></i><i></i></span>
    </header>

    <div class="akis">
      <section class="bas">
        <h1 class="h1">{t("A few honest things first")}</h1>
        <ul class="maddeler">
          <li>
            <b>{t("Your guide is an AI.")}</b> {t("Selene, Orion and Nova are AI voices, not people and not psychics. They can be wrong.")}
          </li>
          <li>
            <b>{t("For entertainment and reflection.")}</b> {t("Readings don't predict the future and aren't medical, legal, financial or mental-health advice. Important decisions are yours to make.")}
          </li>
          <li>
            <b>{t("What your guide receives.")}</b> {t("During a live reading, frames, your voice, a short summary of your chart and short notes from your recent readings go to Google Gemini through OpenRouter so your guide can answer you. Mantia doesn't record or store them. Google may keep them for up to 55 days to check for abuse. Your exact birth details stay on this phone, and you can turn the reading notes off in Settings.")}
          </li>
          <li>
            {t("Show the cup, cards, coins or your open hand, never your face. Palm reading asks for its own consent first, and Mantia never reads faces.")}
          </li>
        </ul>

        <div class="riza yuzey" bind:this={riza}>
          <OnayKutusu bind:checked={yas}>{t("I'm 18 or older.")}</OnayKutusu>
          <div class="ayrac"></div>
          <OnayKutusu bind:checked={anladim}>
            {t("I understand Mantia is for entertainment and self-reflection, and I agree to the")}
            <button
              type="button"
              class="bag metin-bagi"
              onclick={(e) => {
                e.preventDefault();
                disAc(yasalAdres("kosullar"));
              }}>{t("Terms")}</button
            >
            {t("and")}
            <button
              type="button"
              class="bag metin-bagi"
              onclick={(e) => {
                e.preventDefault();
                disAc(yasalAdres("gizlilik"));
              }}>{t("Privacy Policy")}</button
            >
          </OnayKutusu>
        </div>
      </section>
    </div>

    <div class="alt-alan">
      <button class="dugme" disabled={!(yas && anladim)} onclick={onayVer}>{t("Agree and continue")}</button>
      {#if !(yas && anladim)}
        <!-- Kutular uzun yazının altında: ilk görünümde yoklar, dokununca oraya iner. -->
        <button class="bag" onclick={() => riza?.scrollIntoView({ block: "end", behavior: "smooth" })}>{t("Tick both boxes to continue.")}</button>
      {/if}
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
  overflow-x: hidden;
  overflow-y: auto;
  overscroll-behavior: contain;
  scroll-padding-block: 1rem;
}

.tepe {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  max-width: var(--okuma-genislik);
  min-height: 4.25rem;
  margin-inline: auto;
  padding: 0.625rem var(--kenar);
}

.dil-dugme {
  display: inline-flex;
  align-items: center;
  gap: 0.4375rem;
  min-width: 0;
  color: var(--murekkep);
  font-size: 1rem;
  font-weight: 640;
  white-space: nowrap;
}

.dil-dugme span {
  overflow: hidden;
  text-overflow: ellipsis;
}

/* Fincan masanın başına, kartlar sonuna doğru taşar; harita tabağı ikisinin arasında, önde. */
.masa {
  position: relative;
  width: 100%;
  max-width: 29rem;
  aspect-ratio: 390 / 236;
  margin-inline: auto;
}

.masa span {
  position: absolute;
}

.fincan {
  top: 0;
  inset-inline-start: -9%;
  width: 57%;
}

.kartlar {
  top: -4%;
  inset-inline-end: -3%;
  width: 54%;
}

.tabak {
  bottom: 0;
  inset-inline-start: 47%;
  width: 27%;
}

.slogan {
  color: var(--ikincil);
  font-size: 1.0625rem;
  font-weight: 600;
  line-height: 1.35;
}

.bas {
  width: 100%;
  max-width: var(--okuma-genislik);
  margin-inline: auto;
  padding: 1.125rem var(--kenar) 2rem;
}

.h1 {
  max-width: 18ch;
}

.slogan + .h1 {
  margin-top: 0.25rem;
}

.nasil,
.maddeler {
  margin-top: 1.25rem;
}

.nasil li,
.maddeler li {
  padding-block: 0.875rem;
  border-top: 1px solid var(--serit);
}

.nasil b {
  display: block;
  font-size: 1.0625rem;
  font-weight: 690;
  line-height: 1.3;
  text-wrap: pretty;
}

.nasil small {
  display: block;
  margin-top: 0.25rem;
  color: var(--ikincil);
  font-size: 1rem;
  line-height: 1.45;
  text-wrap: pretty;
}

.adimlar {
  display: flex;
  flex: 0 0 44px;
  align-items: center;
  justify-content: flex-end;
  gap: 0.25rem;
}

.adimlar i {
  width: 1rem;
  height: 0.25rem;
  background: var(--murekkep);
}

.izin .bas {
  padding-top: 0.5rem;
}

.maddeler {
  margin-bottom: 1rem;
  line-height: 1.5;
  text-wrap: pretty;
}

.maddeler b {
  font-weight: 710;
}

.riza {
  padding: 0.25rem 1rem;
}

.ayrac {
  height: 1px;
  margin-inline-start: 2.3125rem;
  background: var(--cizgi);
}

.metin-bagi {
  display: inline-flex;
  min-width: 44px;
  min-height: 44px;
  margin-block: -0.75rem; /* dokunma alanı 44 px kalır, satır aralığını açmaz */
  padding: 0.25rem;
  font-size: inherit;
  line-height: 1.25;
  vertical-align: middle;
}

.alt-alan {
  display: grid;
  gap: 0.625rem;
  text-align: center;
}

@media (max-height: 580px) {
  .alt-alan {
    max-height: calc(var(--ekran) * 0.45);
    overflow-y: auto;
  }
}
</style>

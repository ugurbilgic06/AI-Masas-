<script lang="ts">
  // İlk açılış: Mantia'yı tanıtır, ardından yapay zekâ bildirimi, eğlence ve yansıtma çerçevesi, gizlilik ve 18+ onayı.
  import { t, dil, dilSecenekleri } from "../dil/dil";
  import Simge from "../tasarim/bilesenler/Simge.svelte";
  import OnayKutusu from "../tasarim/bilesenler/OnayKutusu.svelte";
  import Yildizlar from "../tasarim/bilesenler/Yildizlar.svelte";
  import Marka from "../tasarim/bilesenler/Marka.svelte";
  import { durum, onayVer, panelAc, ui } from "../cekirdek/uygulama.svelte";
  import { yasalAdres } from "../cekirdek/ortam";
  import { disAc } from "../cekirdek/platform";

  // İlk adım gök sahnesiyle başlar: durum çubuğu gece renginde (App.svelte).
  $effect(() => {
    ui.koyuUst = ui.onayAdim === 1 ? "onay" : null;
  });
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
      <div class={["sahne", { dilli: diller.length > 1 }]}>
        <Yildizlar adet={110} tohum={11} />
        {#if diller.length > 1}
          <button class="dil-dugme" onclick={() => panelAc("dil")} aria-label={`${t("Language")}: ${dilAdi}`}>
            <Simge ad="dunya" boyut={17} />
            <span>{dilAdi}</span>
          </button>
        {/if}
        <div class="sahne-icerik">
          <Marka boyut={44} />
          <p class="slogan">{t("Your cup, your cards, your sky.")}</p>
        </div>
      </div>

      <section class="bas">
        <h1 class="h1">{t("A live guide that reads with you.")}</h1>
        <ol class="nasil">
          <li>
            <span class="simge" aria-hidden="true"><Simge ad="fincan" boyut={20} /></span>
            <span>
              <b>{t("Show your coffee cup, tea leaves, tarot cards, coins or palm.")}</b>
              <small>{t("Your guide looks through the camera and talks it through with you, out loud.")}</small>
            </span>
          </li>
          <li>
            <span class="simge" aria-hidden="true"><Simge ad="harita" boyut={20} /></span>
            <span>
              <b>{t("Your birth chart, read three ways.")}</b>
              <small>{t("Western, Vedic and Chinese astrology, plus numerology and the night sky you were born under.")}</small>
            </span>
          </li>
          <li>
            <span class="simge" aria-hidden="true"><Simge ad="ay" boyut={20} /></span>
            <span>
              <b>{t("Your sky, every day.")}</b>
              <small>{t("The Moon, retrogrades and the transits touching your own chart.")}</small>
            </span>
          </li>
        </ol>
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
      <span class="adimlar" aria-label={t("Step 2 of 2")}><i></i><i></i></span>
    </header>

    <div class="akis">
      <section class="bas">
        <h1 class="h1">{t("A few honest things first")}</h1>
        <ul class="maddeler">
          <li>
            <span class="simge" aria-hidden="true"><Simge ad="sohbet" boyut={19} /></span>
            <span><b>{t("Your guide is an AI.")}</b> {t("Selene, Orion and Nova are AI voices, not people and not psychics. They can be wrong.")}</span>
          </li>
          <li>
            <span class="simge" aria-hidden="true"><Simge ad="yildiz" boyut={19} /></span>
            <span><b>{t("For entertainment and reflection.")}</b> {t("Readings don't predict the future and aren't medical, legal, financial or mental-health advice. Important decisions are yours to make.")}</span>
          </li>
          <li>
            <span class="simge" aria-hidden="true"><Simge ad="kamera" boyut={19} /></span>
            <span><b>{t("What your guide receives.")}</b> {t("During a live reading, frames, your voice, a short summary of your chart and short notes from your recent readings go to Google Gemini through OpenRouter so your guide can answer you. Mantia doesn't record or store them. Google may keep them for up to 55 days to check for abuse. Your exact birth details stay on this phone, and you can turn the reading notes off in Settings.")}</span>
          </li>
          <li>
            <span class="simge" aria-hidden="true"><Simge ad="bilgi" boyut={19} /></span>
            <span>{t("Show the cup, cards, coins or your open hand, never your face. Palm reading asks for its own consent first, and Mantia never reads faces.")}</span>
          </li>
        </ul>

        <div class="riza" bind:this={riza}>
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

/* Sahne yandaki sistem şeridinin altına uzar: payları kökün yerine içindekiler taşır. */
.giris {
  padding: 0;
}

.giris .alt-alan {
  margin-inline: 0;
}

.giris .bas {
  max-width: calc(var(--okuma-genislik) + var(--sol) + var(--sag));
  padding-right: calc(var(--kenar) + var(--sag));
  padding-left: calc(var(--kenar) + var(--sol));
}

.akis {
  flex: 1 1 auto;
  min-height: 0;
  overflow-y: auto;
  overscroll-behavior: contain;
  scroll-padding-block: 1rem;
}

.sahne {
  position: relative;
  isolation: isolate;
  display: grid;
  place-items: center;
  min-height: clamp(12.5rem, calc(var(--ekran) * 0.27), 22rem);
  overflow: hidden;
  padding: calc(var(--ust) + 2rem) calc(var(--kenar) + var(--sag)) 2.25rem calc(var(--kenar) + var(--sol));
  border-radius: 0 0 2.25rem 2.25rem;
  background: var(--gok-sahne);
  color: var(--gok-yazi);
}

.sahne.dilli {
  padding-top: calc(var(--ust) + 3.75rem);
}

.dil-dugme {
  position: absolute;
  z-index: 1;
  top: calc(var(--ust) + 0.625rem);
  inset-inline-end: calc(var(--kenar) - 0.25rem + max(var(--sol), var(--sag)));
  display: inline-flex;
  align-items: center;
  gap: 0.4375rem;
  max-width: calc(100% - 2 * var(--kenar) - var(--sol) - var(--sag));
  padding-inline: 0.75rem 0.9375rem;
  border: 1px solid var(--gok-ince);
  border-radius: 99px;
  background: var(--gok-yuzey);
  color: var(--gok-yazi);
  font-size: 0.9375rem;
  font-weight: 620;
  white-space: nowrap;
}

.dil-dugme span {
  overflow: hidden;
  text-overflow: ellipsis;
}

.sahne::before,
.sahne::after {
  position: absolute;
  z-index: -1;
  top: 50%;
  left: 50%;
  width: min(78vw, 25rem);
  aspect-ratio: 1;
  border: 1px solid var(--gok-ince);
  border-radius: 50%;
  content: "";
  transform: translate(-50%, -50%);
  pointer-events: none;
}

.sahne::after {
  width: min(94vw, 31rem);
  opacity: 0.45;
}

.sahne-icerik {
  position: relative;
  display: grid;
  justify-items: center;
  gap: 1rem;
  text-align: center;
  --vurgu-yazi: var(--gok-altin);
}

.slogan {
  color: var(--gok-yazi);
  font-family: var(--baslik);
  font-size: clamp(1.125rem, 4.9vw, 1.5rem);
  font-style: italic;
  font-weight: 390;
  line-height: 1.4;
  letter-spacing: -0.01em;
  text-wrap: balance;
}

.bas {
  width: 100%;
  max-width: var(--okuma-genislik);
  margin-inline: auto;
  padding: 1.5rem var(--kenar) 2rem;
}

.h1 {
  max-width: 18ch;
}

.nasil,
.maddeler {
  display: grid;
  gap: 1.375rem;
  margin-top: 1.5rem;
}

.nasil li,
.maddeler li {
  display: grid;
  grid-template-columns: 2.5rem minmax(0, 1fr);
  align-items: start;
  gap: 0.875rem;
}

.simge {
  display: grid;
  place-items: center;
  width: 2.5rem;
  height: 2.5rem;
  border-radius: 50%;
  background: var(--vurgu-zemin);
  color: var(--vurgu-yazi);
}

.nasil b {
  display: block;
  font-size: 1.0625rem;
  font-weight: 680;
  line-height: 1.35;
}

.nasil small {
  display: block;
  margin-top: 0.3125rem;
  color: var(--ikincil);
  font-size: 1rem;
  line-height: 1.5;
  text-wrap: pretty;
}

.adimlar {
  display: flex;
  flex: 0 0 44px;
  align-items: center;
  justify-content: flex-end;
  gap: 0.3125rem;
}

.adimlar i {
  width: 0.4375rem;
  height: 0.4375rem;
  border-radius: 99px;
  background: var(--soluk);
}

.adimlar i:last-child {
  width: 1.25rem;
  background: var(--vurgu-sinir);
}

.izin .bas {
  padding-top: 0.625rem;
}

.maddeler {
  gap: 1.125rem;
  margin-bottom: 1.625rem;
  font-size: 1rem;
  line-height: 1.52;
}

.maddeler b {
  font-weight: 710;
}

.maddeler .simge {
  background: var(--keten);
  color: var(--ikincil);
}

.riza {
  padding: 0.25rem 1rem;
  border: 1px solid var(--cizgi);
  border-radius: var(--yaricap);
  background: var(--kart-isik);
  box-shadow: var(--kart-golge);
}

.ayrac {
  height: 1px;
  margin-inline-start: 2.25rem;
  background: var(--cizgi);
}

.metin-bagi {
  display: inline-flex;
  min-width: 44px;
  min-height: 44px;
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
  .sahne {
    min-height: 12rem;
  }

  .alt-alan {
    max-height: calc(var(--ekran) * 0.45);
    overflow-y: auto;
  }
}
</style>

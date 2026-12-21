<script lang="ts">
  // İlk açılış: Mantia'yı tanıtır, ardından yapay zekâ bildirimi, eğlence ve yansıtma çerçevesi, gizlilik ve 18+ onayı.
  import { t } from "../dil/dil";
  import Simge from "../tasarim/bilesenler/Simge.svelte";
  import OnayKutusu from "../tasarim/bilesenler/OnayKutusu.svelte";
  import Yildizlar from "../tasarim/bilesenler/Yildizlar.svelte";
  import Marka from "../tasarim/bilesenler/Marka.svelte";
  import { durum, onayVer } from "../cekirdek/uygulama.svelte";
  import { yasalAdres } from "../cekirdek/ortam";
  import { disAc } from "../cekirdek/platform";

  let adim = $state<1 | 2>(1);
  let yas = $state(false);
  let anladim = $state(false);
  const ucretsizDk = $derived(Math.max(1, Math.round((durum.hak_sn || 180) / 60)));
</script>

{#if adim === 1}
  <div class="ekran giris">
    <div class="akis">
      <div class="sahne">
        <Yildizlar adet={110} tohum={11} />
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
              <b>{t("Show your coffee cup, tea leaves, tarot cards or coins.")}</b>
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
      <button class="dugme" onclick={() => (adim = 2)}>{t("Begin")}<Simge ad="ileri" boyut={22} /></button>
      <small>{t("Your first {0} live minutes are free. No account needed.", ucretsizDk)}</small>
    </div>
  </div>
{:else}
  <div class="ekran izin">
    <header class="ust-cubuk">
      <button class="ikon-dugme geri" onclick={() => (adim = 1)} aria-label={t("Back")}>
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
            <span><b>{t("Your camera stays private.")}</b> {t("During a live reading, frames, your voice and a short summary of your chart go to Google Gemini through OpenRouter so your guide can answer you. They aren't recorded or stored. Your exact birth details and journal stay on this phone.")}</span>
          </li>
          <li>
            <span class="simge" aria-hidden="true"><Simge ad="bilgi" boyut={19} /></span>
            <span>{t("Show the cup, cards or coins, not your face. Mantia never reads palms or faces.")}</span>
          </li>
        </ul>

        <div class="riza">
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
            >.
          </OnayKutusu>
        </div>
      </section>
    </div>

    <div class="alt-alan">
      <button class="dugme" disabled={!(yas && anladim)} onclick={onayVer}>{t("Agree and continue")}</button>
      {#if !(yas && anladim)}
        <small>{t("Tick both boxes to continue.")}</small>
      {/if}
    </div>
  </div>
{/if}

<style>
  .ekran {
    display: flex;
    flex-direction: column;
    width: 100%;
    max-width: 620px;
    height: 100dvh;
    min-height: 0;
    margin-inline: auto;
    overflow: hidden;
    background: var(--kagit);
  }
  .giris {
    padding-top: 0;
  }
  .akis {
    flex: 1 1 auto;
    min-height: 0;
    overflow-y: auto;
    overscroll-behavior: contain;
  }
  .sahne {
    position: relative;
    display: grid;
    place-items: center;
    height: clamp(250px, 42dvh, 440px);
    overflow: hidden;
    padding-top: var(--ust);
    border-radius: 0 0 32px 32px;
    background:
      radial-gradient(120% 80% at 50% 110%, #3a2c55 0%, transparent 60%),
      linear-gradient(180deg, #0b0911 0%, #1a1527 100%);
    color: var(--gok-yazi);
  }
  .sahne-icerik {
    position: relative;
    display: grid;
    justify-items: center;
    gap: 12px;
    text-align: center;
    --vurgu-yazi: #e3c27f;
  }
  .slogan {
    color: #d9d0e6;
    font-family: var(--baslik);
    font-size: 18px;
    font-style: italic;
    font-weight: 400;
    letter-spacing: 0.01em;
  }
  .bas {
    padding: 26px var(--kenar) 28px;
  }
  .h1 {
    max-width: 18ch;
  }
  .nasil,
  .maddeler {
    display: grid;
    gap: 18px;
    margin: 24px 0 0;
  }
  .nasil li,
  .maddeler li {
    display: grid;
    grid-template-columns: 36px minmax(0, 1fr);
    align-items: start;
    gap: 13px;
  }
  .simge {
    display: grid;
    place-items: center;
    width: 36px;
    height: 36px;
    border-radius: 50%;
    background: var(--vurgu-zemin);
    color: var(--vurgu-yazi);
  }
  .nasil b {
    display: block;
    font-size: 16px;
    font-weight: 700;
    line-height: 1.35;
  }
  .nasil small {
    display: block;
    margin-top: 3px;
    color: var(--ikincil);
    font-size: 14px;
    line-height: 1.45;
  }
  .ust-cubuk {
    flex: none;
  }
  .geri {
    margin-inline-start: -8px;
  }
  .adimlar {
    display: flex;
    align-items: center;
    justify-content: flex-end;
    gap: 5px;
    width: 36px;
  }
  .adimlar i {
    width: 7px;
    height: 7px;
    border-radius: 99px;
    background: var(--soluk);
  }
  .adimlar i:last-child {
    width: 19px;
    background: var(--vurgu);
  }
  .izin .bas {
    padding-top: 6px;
  }
  .maddeler {
    gap: 16px;
    margin: 22px 0 24px;
    font-size: 15px;
    line-height: 1.5;
  }
  .maddeler b {
    font-weight: 720;
  }
  .maddeler .simge {
    background: var(--keten);
    color: var(--ikincil);
  }
  .riza {
    padding: 3px 15px;
    border: 1px solid var(--cizgi);
    border-radius: 19px;
    background: var(--beyaz);
  }
  .ayrac {
    height: 1px;
    margin-inline-start: 36px;
    background: var(--cizgi);
  }
  .metin-bagi {
    position: relative;
    display: inline;
    min-height: 0;
    padding: 0;
    font-size: inherit;
    line-height: inherit;
    vertical-align: baseline;
  }
  .alt-alan {
    display: grid;
    gap: 9px;
    border-top: 0;
    text-align: center;
  }
  .alt-alan small {
    color: var(--ikincil);
    font-size: 13px;
    line-height: 1.4;
  }
</style>

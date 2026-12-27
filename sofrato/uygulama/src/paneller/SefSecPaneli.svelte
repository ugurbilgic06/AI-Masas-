<script lang="ts">
  // Şef seçimi: üç karakter, yüzü, adı ve konuşma tarzıyla. Dokununca hemen kaydedilir.
  // "Sesini dinle" şefin kısa bir tanışma cümlesini çalar (pişirme sürerken gizli: şefin sesine karışmasın).
  import { onDestroy } from "svelte";
  import { t } from "../dil/dil";
  import Yaprak from "../tasarim/bilesenler/Yaprak.svelte";
  import Simge from "../tasarim/bilesenler/Simge.svelte";
  import SefYuzu from "../tasarim/bilesenler/SefYuzu.svelte";
  import { ders, geri, kayit, sefSec } from "../cekirdek/uygulama.svelte";
  import { SEFLER, sefBul, sefSesi } from "../icerik/sefler";

  const secili = $derived(sefBul(kayit.ayar.sef).id);
  let calan = $state<string | null>(null);
  let oynatici: HTMLAudioElement | null = null;

  function sustur() {
    oynatici?.pause();
    oynatici = null;
    calan = null;
  }

  function dinle(id: string) {
    const ayni = calan === id;
    sustur();
    const adres = sefSesi(id);
    if (ayni || !adres) return;

    const a = new Audio(adres);
    oynatici = a;
    calan = id;

    const bitti = () => {
      if (oynatici === a) sustur();
    };

    a.addEventListener("ended", bitti);
    a.addEventListener("error", bitti);
    a.play().catch(bitti);
  }

  onDestroy(sustur);
</script>

<Yaprak baslik={t("Şefini seç")} kapat={geri}>
  <p class="aciklama">
    {t("Tarifler aynı, anlatış farklı. Her şefin kendi sesi ve tarzı var.")}
  </p>

  <ul role="radiogroup" aria-label={t("Şefini seç")}>
    {#each SEFLER as s (s.id)}
      {const sec = $derived(secili === s.id)}
      {const caliyor = $derived(calan === s.id)}
      <li class={["sef", { sec }]}>
        <button
          role="radio"
          aria-checked={sec}
          class="sec-dugme"
          onclick={() => sefSec(s.id)}
        >
          <span class="portre">
            <SefYuzu sef={s} kemer boyut={54} konusuyor={caliyor} />
          </span>

          <span class="dolgu">
            <span class="ad">
              <span class="isim">{s.ad}</span>
              <em>{s.unvan()}</em>
            </span>
            <small>{s.tarz()}</small>
          </span>

          <span class="isaret" aria-hidden="true">
            {#if sec}
              <Simge ad="tamam" boyut={16} kalinlik={2.6} />
            {/if}
          </span>
        </button>

        {#if !ders.etkin && sefSesi(s.id)}
          <button
            class={["dinle", { caliyor }]}
            aria-pressed={caliyor}
            aria-label={caliyor
              ? t("{0}: sesi durdur", s.ad)
              : t("{0}: sesini dinle", s.ad)}
            onclick={() => dinle(s.id)}
          >
            <Simge ad={caliyor ? "dur" : "ses"} boyut={17} kalinlik={2} />
            {caliyor ? t("Durdur") : t("Sesini dinle")}
          </button>
        {/if}
      </li>
    {/each}
  </ul>

  {#if ders.etkin}
    <p class="not">
      {t("Şu anki pişirmede şefin değişmez; seçimin bir sonraki pişirmede geçerli olur.")}
    </p>
  {/if}

  <!-- Kartlar uzayınca da görünür kalsın: alt şeride yapışır. -->
  <div class="alt-serit">
    <button class="tamam" onclick={geri}>{t("Tamam")}</button>
  </div>
</Yaprak>

<style>
  .aciklama {
    margin: 0;
    margin-block-end: 16px;
    color: var(--ikincil);
    font-family: var(--govde);
    font-size: 1rem;
    line-height: 1.5;
    text-wrap: pretty;
  }

  ul {
    display: flex;
    flex-direction: column;
    gap: 10px;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .sef {
    --kart-kenar: 15px;
    --portre-aralik: 14px;
    --portre-boyut: 54px;

    position: relative;
    box-sizing: border-box;
    min-inline-size: 0;
    padding-block-end: 12px;
    border: 1px solid var(--cizgi);
    border-radius: 20px;
    background: var(--keten);
    color: var(--murekkep);
    transition:
      background-color 180ms var(--egri),
      border-color 180ms var(--egri);
  }

  .sef.sec {
    border-color: var(--vurgu);
    background: var(--vurgu-zemin);
  }

  .sec-dugme {
    display: grid;
    grid-template-columns: var(--portre-boyut) minmax(0, 1fr) 26px;
    align-items: start;
    gap: var(--portre-aralik);
    box-sizing: border-box;
    inline-size: 100%;
    min-block-size: 80px;
    padding-block: 14px 0;
    padding-inline: var(--kart-kenar);
    border: 0;
    border-radius: 19px;
    background: none;
    color: inherit;
    font-family: var(--govde);
    text-align: start;
    cursor: pointer;
    touch-action: manipulation;
    transition: transform var(--hizli) var(--egri);
  }

  .sec-dugme:active {
    transform: scale(0.985);
  }

  .sef:not(.sec):has(.sec-dugme:active) {
    background: var(--keten);
  }

  .portre {
    display: inline-grid;
    place-items: center;
    inline-size: var(--portre-boyut);
    block-size: var(--portre-boyut);
    margin-block-start: 3px;
  }

  .portre :global(.yuz) { block-size: 61px; }

  .dolgu {
    display: flex;
    flex-direction: column;
    align-items: stretch;
    gap: 4px;
    min-inline-size: 0;
  }

  .ad {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    gap: 3px 8px;
    min-inline-size: 0;
  }

  .isim {
    color: var(--murekkep);
    font-family: var(--baslik);
    font-size: 1.4375rem;
    font-weight: 650;
    line-height: 1.15;
    letter-spacing: -0.02em;
  }

  .ad em {
    color: var(--ikincil);
    font-family: var(--govde);
    font-size: 0.8125rem;
    font-style: normal;
    font-weight: 600;
    line-height: 1.35;
    overflow-wrap: anywhere;
  }

  .sec .ad em {
    color: var(--vurgu-yazi);
  }

  .dolgu small {
    color: var(--ikincil);
    font-family: var(--govde);
    font-size: 0.9375rem;
    font-weight: 400;
    line-height: 1.4;
    text-wrap: pretty;
    overflow-wrap: anywhere;
  }

  .sec .dolgu small {
    color: var(--murekkep);
  }

  .isaret {
    display: inline-grid;
    flex: none;
    place-items: center;
    box-sizing: border-box;
    inline-size: 26px;
    block-size: 26px;
    margin-block-start: 2px;
    border: 1.5px solid var(--kontrol-cizgi);
    border-radius: 50%;
    background: var(--beyaz);
    color: var(--ters);
    transition:
      background-color 180ms var(--egri),
      border-color 180ms var(--egri);
  }

  .sec .isaret {
    border-color: var(--vurgu);
    background: var(--vurgu);
  }

  .sec .isaret :global(svg) {
    animation: secildi 260ms var(--egri) both;
  }

  .dinle {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
    box-sizing: border-box;
    min-inline-size: 122px;
    min-block-size: 44px;
    margin-block-start: 8px;
    margin-inline-start: calc(
      var(--kart-kenar) + var(--portre-boyut) + var(--portre-aralik)
    );
    padding-block: 9px;
    padding-inline: 15px;
    border: 1px solid var(--cizgi);
    border-radius: 999px;
    background: var(--kagit);
    color: var(--murekkep);
    font-family: var(--govde);
    font-size: 0.875rem;
    font-weight: 650;
    line-height: 1.3;
    text-align: center;
    cursor: pointer;
    touch-action: manipulation;
    transition:
      background-color var(--hizli) var(--egri),
      border-color var(--hizli) var(--egri),
      color var(--hizli) var(--egri),
      transform var(--hizli) var(--egri);
  }

  .dinle :global(svg) {
    flex: none;
  }

  .sec .dinle {
    background: var(--beyaz);
  }

  .dinle:active {
    background: var(--keten);
    transform: scale(0.955);
  }

  .dinle.caliyor {
    border-color: var(--murekkep);
    background: var(--murekkep);
    color: var(--kagit);
  }

  .not {
    margin: 0;
    margin-block-start: 16px;
    padding-block: 13px;
    padding-inline: 15px;
    border-radius: 14px;
    background: var(--keten);
    color: var(--ikincil);
    font-family: var(--govde);
    font-size: 0.875rem;
    line-height: 1.5;
    text-wrap: pretty;
  }

  /* Tarayıcı yapışkan alanı kaydırıcının alt dolgusu kadar daraltır; eksi pay şeridi ekranın dibine indirir. */
  .alt-serit {
    position: sticky;
    inset-block-end: calc(-24px - var(--alt));
    z-index: 1;
    margin-block: 16px calc(-24px - var(--alt));
    margin-inline: calc(-1 * var(--kenar));
    padding-block: 12px calc(14px + var(--alt));
    padding-inline: var(--kenar);
    border-block-start: 1px solid var(--cizgi);
    background: var(--kagit);
  }

  .tamam {
    display: flex;
    align-items: center;
    justify-content: center;
    box-sizing: border-box;
    inline-size: 100%;
    min-block-size: 54px;
    margin-block-start: 0;
    padding-block: 13px;
    padding-inline: 20px;
    border: 0;
    border-radius: 999px;
    background: var(--murekkep);
    color: var(--kagit);
    font-family: var(--govde);
    font-size: 1.0625rem;
    font-weight: 700;
    line-height: 1.3;
    text-align: center;
    cursor: pointer;
    touch-action: manipulation;
    transition: transform var(--hizli) var(--egri);
  }

  .tamam:active {
    transform: scale(0.975);
  }

  button:focus-visible {
    outline: 3px solid var(--vurgu-yazi);
    outline-offset: 3px;
  }

  .sec-dugme:focus-visible {
    outline-offset: -4px;
  }

  @keyframes secildi {
    0% {
      opacity: 0;
      transform: scale(0.5);
    }

    65% {
      opacity: 1;
      transform: scale(1.13);
    }

    100% {
      opacity: 1;
      transform: scale(1);
    }
  }

  @media (max-width: 360px) {
    .sef {
      --kart-kenar: 12px;
      --portre-aralik: 11px;
    }

    .sec-dugme {
      grid-template-columns: var(--portre-boyut) minmax(0, 1fr) 24px;
    }

    .isaret {
      inline-size: 24px;
      block-size: 24px;
    }

    .dolgu small {
      font-size: 0.875rem;
    }

    .dinle {
      min-inline-size: 112px;
      padding-inline: 12px;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .sef,
    .sec-dugme,
    .isaret,
    .dinle,
    .tamam {
      transition: none;
    }

    .sec-dugme:active,
    .dinle:active,
    .tamam:active {
      transform: none;
    }

    .sec .isaret :global(svg) {
      animation: none;
    }
  }
</style>

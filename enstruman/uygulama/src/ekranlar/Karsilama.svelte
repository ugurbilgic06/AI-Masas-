<script lang="ts">
  // İlk açılış, iki adım: (1) limon afiş, marka, "Sen çal. Ben dinlerim.", dil düğmesi ve "Başla";
  // (2) "Ne çalmak istiyorsun?": dersli altı enstrümanın renk alanlı kutuları (dokununca ilk ders canlı hocayla açılır), "Bana uygun olanı bul"
  // testi ya da dünyanın bütün enstrümanları. Dil düğmesi ilk ekranda (herkes kendi dilini seçebilsin).
  import { t } from "../dil/dil";
  import { ui } from "../cekirdek/uygulama.svelte";
  import { enstrumanAdi } from "../icerik/katalog";
  import { tamOkul } from "../icerik/kesif";
  import { ISARET, PATLAMA, TEST_ROZETI } from "../tasarim/resimler";
  import DilDugmesi from "../tasarim/bilesenler/DilDugmesi.svelte";
  import EnstrumanResmi from "../tasarim/bilesenler/EnstrumanResmi.svelte";
  import Simge from "../tasarim/bilesenler/Simge.svelte";

  let adim = $state<1 | 2>(1);
  const tam = $derived(tamOkul(ui.katalog));
  const ucretsizDk = $derived(ui.durum.kalan_sn != null && !ui.aboneMi ? Math.floor(ui.durum.kalan_sn / 60) : 0);
</script>

{#if adim === 1}
  <main class="ekran karsilama giris">
    <div class="sahne">
      <div class="afis" aria-hidden="true">
        <svg class="afis-zemin" viewBox="0 0 390 430" preserveAspectRatio="none"><path fill="#bef544" d="M0 0H390V369Q315 433 191 397T0 410Z" /></svg>
        <svg class="afis-resim" viewBox="0 0 390 430" preserveAspectRatio="xMidYMax meet">
          <circle cx="296" cy="244" r="87" fill="#ffda57" />
          <svg x="-30" y="174" width="221" height="221" viewBox="0 0 100 100" color="#ffafd4">{@html PATLAMA}</svg>
          <path d="M-7 153q31-34 49 0t49 0M320 325l22-19 10 17 25-23" fill="none" stroke="#fffef9" stroke-width="9" stroke-linecap="round" stroke-linejoin="round" />
          <path d="M293 120l5-16m13 26 15-8M28 274l-13 5" fill="none" stroke="#102e28" stroke-width="5" stroke-linecap="round" />
          <circle cx="347" cy="189" r="7" fill="#102e28" />
          <circle cx="56" cy="365" r="5" fill="#102e28" />
          <circle cx="233" cy="352" r="7" fill="#fffef9" />
          <svg x="48" y="103" width="294" height="294" viewBox="0 0 512 512" color="#102e28">{@html ISARET}</svg>
          <path d="M307 336q7 23 27 29-22 4-27 24-6-19-24-24 18-6 24-29Z" fill="#fffef9" />
        </svg>
      </div>

      <div class="sayfa ust">
        <span class="kelime">{t("Müzik Hocam")}</span>
        <DilDugmesi afis />
      </div>
    </div>

    <div class="sayfa metin">
      <h1 class="gosteri">{t("Sen çal.")}<br />{t("Ben dinlerim.")}</h1>
      <p class="vaat">{t("Telefonun her notayı dinler. Canlı yapay zekâ hocan seni görür, kendi dilinde yol gösterir.")}</p>
      <button type="button" class="dugme basla" onclick={() => (adim = 2)}>{t("Başla")}<Simge ad="ileri" boyut={22} /></button>
      <p class="kucuk soluk-yazi alt-not">
        {#if ucretsizDk > 0}{t("Canlı hocayla ilk {0} dakika ücretsiz.", ucretsizDk)}{:else}{t("Hesap açmak gerekmez. İlerlemen telefonunda kalır.")}{/if}
      </p>
    </div>
  </main>
{:else}
  <main class="ekran karsilama secim">
    <div class="sayfa">
      <div class="ust">
        <button type="button" class="ikon-dugme cerceveli" aria-label={t("Geri")} onclick={() => (adim = 1)}><Simge ad="geri" /></button>
        <DilDugmesi />
      </div>

      <h1 class="h1 baslik">{t("Ne çalmak istiyorsun?")}</h1>
      <p class="vaat">{t("Bu altı enstrümanla hemen derse başla.")}</p>

      <ul class="secenekler">
        {#each tam as e (e.id)}
          <li>
            <button type="button" class="secenek alan aile-{e.aile}" onclick={() => ui.karsila(e.id)}>
              <span class="secenek-resim"><EnstrumanResmi {e} olcek={0.92} /></span>
              <span class="secenek-ad"><b>{enstrumanAdi(e)}</b><Simge ad="ileri" boyut={18} /></span>
            </button>
          </li>
        {/each}
      </ul>

      <button type="button" class="test-giris" onclick={() => ui.git({ ad: "test", ilk: true })}>
        <svg class="test-rozet" viewBox="0 0 64 64" aria-hidden="true">{@html TEST_ROZETI}</svg>
        <span class="dolgu"><b>{t("Bana uygun olanı bul")}</b><small>{t("6 soru · 1 dakika")}</small></span>
        <span class="yuvarlak" aria-hidden="true"><Simge ad="ileri" boyut={20} /></span>
      </button>
      <button type="button" class="baglanti" onclick={() => ui.karsila(null)}>
        <Simge ad="kesfet" boyut={18} />{t("Dünyanın {0} enstrümanına bak", ui.katalog.enstrumanlar.length)}
      </button>
    </div>
  </main>
{/if}

<style>
  /* ---------- 1. adım: afiş ---------- */
  .giris {
    /* Durum çubuğunun payı sahnededir: afiş onun da altına uzanır. */
    display: flex;
    flex-direction: column;
    padding-top: 0;
    isolation: isolate;
    background: var(--kagit);
  }

  /* Yazı ve düğme önce yerini alır, kalan yer afişindir: küçük telefonda da "Başla" ekranda kalır. */
  .sahne {
    position: relative;
    flex: 1 1 0;
    min-height: calc(var(--ust) + 180px);
    padding-top: var(--ust);
  }

  .afis {
    position: absolute;
    z-index: -1;
    inset: 0 calc(-1 * var(--sag)) auto calc(-1 * var(--sol));
    height: min(100%, calc(var(--ust) + min(118vw, 58vh, 600px)));
  }

  /* var() geçen satırı eski WebView (108 öncesi) tanımadığı birimle de geçerli sayıp yüksekliği siler; svh bu yüzden ayrı. */
  @supports (height: 1svh) {
    .afis {
      height: min(100%, calc(var(--ust) + min(118vw, 58svh, 600px)));
    }
  }

  .afis > svg {
    position: absolute;
    inset-inline: 0;
    display: block;
    width: 100%;
  }

  .afis-zemin {
    inset-block-start: 0;
    height: 100%;
  }

  .afis > .afis-resim {
    inset: auto var(--sag) 0 var(--sol);
    width: calc(100% - var(--sol) - var(--sag));
    height: calc(100% - var(--ust));
  }

  .ust {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    min-height: 64px;
    padding-block: 10px;
  }

  .kelime {
    min-width: 0;
    overflow-wrap: anywhere;
    color: #102e28;
    font-family: var(--baslik);
    font-size: 24px;
    font-weight: 800;
    line-height: 1.02;
    letter-spacing: -0.044em;
  }

  .metin {
    flex: none;
    padding-block: 12px calc(14px + var(--alt));
    text-align: center;
  }

  .metin .gosteri {
    font-size: clamp(40px, 12.4vw, 50px);
    line-height: 0.96;
  }

  .metin .vaat {
    max-width: 34ch;
    margin: 16px auto 22px;
  }

  /* Telefonun yazısı büyütülmüşse metin ekrana sığmaz: düğme yine de altta durur, metin arkasından kayar. */
  .basla {
    position: sticky;
    z-index: 1;
    bottom: calc(14px + var(--alt));
    width: 100%;
    min-height: 60px;
    font-size: 18px;
  }

  .alt-not {
    margin-top: 16px;
  }

  @media (max-height: 700px) {
    .metin {
      padding-top: 4px;
    }

    .metin .gosteri {
      font-size: clamp(34px, 10.6vw, 42px);
    }

    .metin .vaat {
      margin-block: 10px 14px;
      line-height: 1.4;
    }

    .basla {
      min-height: 56px;
    }

    .alt-not {
      margin-top: 12px;
    }
  }

  /* ---------- 2. adım: seçim ---------- */
  .secim > .sayfa {
    padding-bottom: calc(28px + var(--alt));
  }

  .secim .ust {
    padding-block: 8px 0;
  }

  .baslik {
    margin-top: 14px;
  }

  .vaat {
    margin-top: 8px;
    color: var(--ikincil);
    font-size: 16px;
    line-height: 1.5;
  }

  .secenekler {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
    gap: 12px;
    margin: 20px 0 0;
    padding: 0;
    list-style: none;
  }

  .secenek {
    display: flex;
    flex-direction: column;
    width: 100%;
    min-height: 124px;
    border-radius: 21px;
    text-align: start;
    transition: transform var(--hizli) var(--egri);
  }

  .secenek:active {
    transform: scale(0.98);
  }

  .secenek-resim {
    position: relative;
    display: block;
    height: 94px;
  }

  .secenek-resim :global(.daire::before) {
    width: 61%;
  }

  .secenek-ad {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    padding: 0 13px 11px;
  }

  .secenek-ad b {
    min-width: 0;
    font-family: var(--baslik);
    font-size: 18px;
    font-weight: 800;
    line-height: 1.15;
    letter-spacing: -0.02em;
    overflow-wrap: anywhere;
  }

  .secenek-ad :global(svg) {
    flex: none;
  }

  .test-giris {
    display: flex;
    align-items: center;
    gap: 12px;
    width: 100%;
    margin-top: 16px;
    padding: 16px;
    border-radius: 23px;
    background: var(--vurgu);
    color: #102e28;
    text-align: start;
  }

  .test-rozet {
    flex: none;
    width: 54px;
    height: 54px;
  }

  .test-giris b {
    display: block;
    font-family: var(--baslik);
    font-size: 19px;
    font-weight: 800;
    line-height: 1.2;
    letter-spacing: -0.02em;
  }

  .test-giris small {
    display: block;
    margin-top: 4px;
    font-size: 13px;
    font-weight: 600;
  }

  .yuvarlak {
    display: grid;
    flex: none;
    place-items: center;
    width: 42px;
    height: 42px;
    border: 1px solid #102e28;
    border-radius: 50%;
    background: var(--kagit-sabit);
  }

  .baglanti {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
    width: 100%;
    min-height: 48px;
    margin-top: 8px;
    color: var(--vurgu-yazi);
    font-size: 14.5px;
    font-weight: 700;
  }
</style>

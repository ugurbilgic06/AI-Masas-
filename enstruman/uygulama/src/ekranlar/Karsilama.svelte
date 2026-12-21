<script lang="ts">
  // İlk açılış, iki adım: (1) marka, vaat, dil düğmesi ve "Başla"; (2) "Ne çalmak istiyorsun?": dersli altı enstrüman,
  // "Bana uygun olanı bul" testi ya da dünyanın bütün enstrümanları. Dil düğmesi ilk ekranda (herkes kendi dilini seçebilsin).
  import { t } from "../dil/dil";
  import { ui } from "../cekirdek/uygulama.svelte";
  import { altMetin, enstrumanAdi } from "../icerik/katalog";
  import { tamOkul } from "../icerik/kesif";
  import DilDugmesi from "../tasarim/bilesenler/DilDugmesi.svelte";
  import EnstrumanRozeti from "../tasarim/bilesenler/EnstrumanRozeti.svelte";
  import Isaret from "../tasarim/bilesenler/Isaret.svelte";
  import Simge from "../tasarim/bilesenler/Simge.svelte";

  let adim = $state<1 | 2>(1);
  let secili = $state<string | null>(null);
  const tam = $derived(tamOkul(ui.katalog));
  const ulkeSayisi = $derived(new Set(ui.katalog.enstrumanlar.flatMap((e) => e.ulke)).size);
</script>

{#if adim === 1}
  <main class="ekran karsilama giris">
    <div class="sayfa">
      <div class="ust">
        <span class="kelime-isaret"><Isaret boyut={30} /> <b>{t("Müzik Hocam")}</b></span>
        <DilDugmesi />
      </div>

      <div class="sahne" aria-hidden="true">
        <Isaret boyut={168} />
      </div>

      <h1 class="vaat-baslik">{t("Her enstrümanı canlı hocanla öğren.")}</h1>
      <p class="vaat">{t("Sen çal, telefon her notanı dinlesin. Hocan sesle anlatsın, nerede takıldığını söylesin.")}</p>
      <ul class="maddeler">
        <li><Simge ad="dunya" boyut={18} /> {t("{0} ülkenin {1} enstrümanı", ulkeSayisi, ui.katalog.enstrumanlar.length)}</li>
        <li><Simge ad="mik" boyut={18} /> {t("Telefon dinler, ücretsiz akort ve metronom")}</li>
        <li><Simge ad="hoca" boyut={18} /> {t("Canlı hoca kaldığın yerden sürdürür")}</li>
      </ul>
    </div>

    <div class="alt-alan">
      <div class="sayfa ic">
        <button type="button" class="dugme" onclick={() => (adim = 2)}>{t("Başla")}</button>
        <p class="kucuk soluk-yazi gizlilik">{t("Hesap açmak gerekmez. İlerlemen telefonunda kalır.")}</p>
      </div>
    </div>
  </main>
{:else}
  <main class="ekran karsilama secim">
    <div class="sayfa">
      <div class="ust">
        <button type="button" class="ikon-dugme" aria-label={t("Geri")} onclick={() => (adim = 1)}><Simge ad="geri" /></button>
        <DilDugmesi />
      </div>

      <h1 class="h1">{t("Ne çalmak istiyorsun?")}</h1>
      <p class="vaat">{t("Bu altısının dersleri hazır: telefon dinler, canlı hoca düzeltir.")}</p>

      <ul class="secenekler" role="radiogroup" aria-label={t("Enstrüman")}>
        {#each tam as e (e.id)}
          <li>
            <button type="button" class={["secenek", { sec: secili === e.id }]} role="radio" aria-checked={secili === e.id} style:--renk={`var(--aile-${e.aile}, var(--vurgu))`} onclick={() => (secili = e.id)}>
              <EnstrumanRozeti {e} boyut={52} />
              <b>{enstrumanAdi(e)}</b>
              <small>{altMetin(e)}</small>
              <span class="halka" aria-hidden="true">{#if secili === e.id}<Simge ad="tamam" boyut={14} kalinlik={2.8} />{/if}</span>
            </button>
          </li>
        {/each}
      </ul>

      <button type="button" class="yol" onclick={() => ui.git({ ad: "test", ilk: true })}>
        <span class="yol-simge"><Simge ad="yildiz" boyut={20} /></span>
        <span class="dolgu"><b>{t("Bana uygun olanı bul")}</b><small>{t("6 soru, 1 dakika")}</small></span>
        <Simge ad="sag" boyut={18} />
      </button>
      <button type="button" class="yol" onclick={() => ui.karsila(null)}>
        <span class="yol-simge"><Simge ad="dunya" boyut={20} /></span>
        <span class="dolgu"><b>{t("Dünyanın {0} enstrümanına bak", ui.katalog.enstrumanlar.length)}</b><small>{t("Ud, sitar, kalimba, handpan...")}</small></span>
        <Simge ad="sag" boyut={18} />
      </button>
    </div>

    <div class="alt-alan">
      <div class="sayfa ic">
        <button type="button" class="dugme" disabled={!secili} onclick={() => ui.karsila(secili)}>{secili ? t("{0} ile başla", enstrumanAdi(ui.enstruman(secili)!)) : t("Bir enstrüman seç")}</button>
      </div>
    </div>
  </main>
{/if}

<style>
  .karsilama {
    display: flex;
    flex-direction: column;
  }

  .karsilama > .sayfa {
    flex: 1 0 auto;
    padding-bottom: 20px;
  }

  .ust {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    min-height: 64px;
  }

  .kelime-isaret {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    color: var(--murekkep);
  }

  .kelime-isaret b {
    font-family: var(--baslik);
    font-size: 21px;
    font-weight: 700;
    letter-spacing: -0.01em;
  }

  .sahne {
    display: grid;
    place-items: center;
    margin: 8px 0 18px;
    padding: 18px 0;
    border-radius: 28px;
    background: var(--vurgu-zemin);
  }

  .vaat-baslik {
    font-family: var(--baslik);
    font-size: clamp(30px, 8.6vw, 38px);
    font-weight: 700;
    line-height: 1.08;
    letter-spacing: -0.02em;
    text-wrap: balance;
  }

  .h1 {
    margin-top: 8px;
  }

  .vaat {
    margin-top: 10px;
    color: var(--ikincil);
    font-size: 16.5px;
    line-height: 1.45;
  }

  .maddeler {
    display: flex;
    flex-direction: column;
    gap: 8px;
    margin: 18px 0 0;
    padding: 0;
    list-style: none;
  }

  .maddeler li {
    display: flex;
    align-items: center;
    gap: 10px;
    font-size: 15px;
    font-weight: 560;
  }

  .maddeler :global(svg) {
    flex: none;
    color: var(--vurgu-yazi);
  }

  .secenekler {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 10px;
    margin: 20px 0 0;
    padding: 0;
    list-style: none;
  }

  .secenek {
    position: relative;
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 6px;
    width: 100%;
    height: 100%;
    padding: 14px;
    border: 1.5px solid var(--cizgi);
    border-radius: 20px;
    background: var(--beyaz);
    color: var(--murekkep);
    text-align: start;
    transition:
      border-color var(--hizli) var(--egri),
      background var(--hizli) var(--egri);
  }

  .secenek.sec {
    border-color: var(--vurgu);
    background: var(--vurgu-zemin);
  }

  .secenek b {
    margin-top: 4px;
    font-size: 17px;
    font-weight: 700;
  }

  .secenek small {
    color: var(--ikincil);
    font-size: 13.5px;
    line-height: 1.35;
  }

  .halka {
    position: absolute;
    inset-block-start: 12px;
    inset-inline-end: 12px;
    display: grid;
    place-items: center;
    width: 24px;
    height: 24px;
    border: 1.5px solid var(--kontrol-cizgi);
    border-radius: 50%;
    color: var(--ters);
  }

  .sec .halka {
    border-color: var(--vurgu);
    background: var(--vurgu);
  }

  .yol {
    display: flex;
    align-items: center;
    gap: 12px;
    width: 100%;
    margin-top: 10px;
    padding: 12px 14px;
    border: 1px solid var(--cizgi);
    border-radius: 18px;
    background: var(--beyaz);
    color: var(--murekkep);
    text-align: start;
  }

  .yol:first-of-type {
    margin-top: 16px;
  }

  .yol b {
    display: block;
    font-size: 16px;
    font-weight: 700;
  }

  .yol small {
    display: block;
    margin-top: 2px;
    color: var(--ikincil);
    font-size: 14px;
  }

  .yol-simge {
    display: grid;
    flex: none;
    place-items: center;
    width: 40px;
    height: 40px;
    border-radius: 12px;
    background: var(--vurgu-zemin);
    color: var(--vurgu-yazi);
  }

  .karsilama > .alt-alan {
    position: sticky;
    bottom: 0;
  }

  .ic {
    padding: 0;
  }

  .gizlilik {
    margin-top: 8px;
    text-align: center;
  }
</style>

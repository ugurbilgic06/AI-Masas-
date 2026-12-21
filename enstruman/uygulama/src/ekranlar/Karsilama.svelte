<script lang="ts">
  // İlk açılış: dil düğmesi (herkes kendi dilini seçebilsin), enstrüman seçimi, kısa vaat.
  import { t } from "../dil/dil";
  import { ui } from "../cekirdek/uygulama.svelte";
  import { altMetin, enstrumanAdi } from "../icerik/katalog";
  import DilDugmesi from "../tasarim/bilesenler/DilDugmesi.svelte";
  import EnstrumanRozeti from "../tasarim/bilesenler/EnstrumanRozeti.svelte";
  import Simge from "../tasarim/bilesenler/Simge.svelte";

  const tam = $derived(ui.katalog.enstrumanlar.filter((e) => e.katman === "tam"));
  let secili = $state<string | null>(null);
</script>

<main class="ekran karsilama">
  <div class="sayfa">
    <div class="ust">
      <span class="marka">{t("Enstrüman")}</span>
      <DilDugmesi />
    </div>

    <h1 class="h1">{t("Hangi enstrümanı çalmak istiyorsun?")}</h1>
    <p class="vaat">{t("Sen çal, telefon dinlesin. Notalarını ve ritmini ölçer, canlı hoca nerede takıldığını söyler.")}</p>

    <ul class="secenekler" role="radiogroup" aria-label={t("Enstrüman")}>
      {#each tam as e (e.id)}
        <li>
          <button type="button" class={["secenek", { sec: secili === e.id }]} role="radio" aria-checked={secili === e.id} onclick={() => (secili = e.id)}>
            <EnstrumanRozeti {e} boyut={48} />
            <span class="dolgu"><b>{enstrumanAdi(e)}</b><small>{altMetin(e)}</small></span>
            <span class="halka" aria-hidden="true">{#if secili === e.id}<Simge ad="tamam" boyut={16} kalinlik={2.6} />{/if}</span>
          </button>
        </li>
      {/each}
    </ul>
    <button type="button" class="bag baska" onclick={() => ui.karsila(null)}>{t("Başka bir enstrüman: dünyanın {0} enstrümanına bak", ui.katalog.enstrumanlar.length)}</button>
  </div>

  <div class="alt-alan">
    <div class="sayfa ic">
      <button type="button" class="dugme" disabled={!secili} onclick={() => ui.karsila(secili)}>{t("Başla")}</button>
      <p class="kucuk soluk-yazi gizlilik">{t("Alıştırma kayıtların telefonunda kalır. Hesap açmak gerekmez.")}</p>
    </div>
  </div>
</main>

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
    min-height: 64px;
  }

  .marka {
    font-family: var(--baslik);
    font-size: 24px;
    font-style: italic;
  }

  h1 {
    margin-top: 18px;
  }

  .vaat {
    margin-top: 12px;
    color: var(--ikincil);
    font-size: 17px;
    line-height: 1.45;
  }

  .secenekler {
    display: grid;
    gap: 8px;
    margin-top: 24px;
  }

  .secenek {
    display: flex;
    align-items: center;
    gap: 14px;
    width: 100%;
    padding: 10px 14px 10px 10px;
    border: 1px solid var(--cizgi);
    border-radius: 18px;
    background: var(--beyaz);
  }

  .secenek.sec {
    border-color: var(--vurgu);
    box-shadow: inset 0 0 0 1px var(--vurgu);
  }

  .secenek b {
    display: block;
    font-size: 17px;
    font-weight: 650;
  }

  .halka {
    display: grid;
    flex: none;
    place-items: center;
    width: 24px;
    height: 24px;
    border: 2px solid var(--kontrol-cizgi);
    border-radius: 50%;
    color: var(--ters);
  }

  .sec .halka {
    border-color: var(--vurgu);
    background: var(--vurgu);
  }

  .baska {
    margin-top: 10px;
    text-align: start;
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

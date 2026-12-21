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
  <p class="aciklama">{t("Tarifler aynı, anlatış farklı. Her şefin kendi sesi ve tarzı var.")}</p>
  <ul role="radiogroup" aria-label={t("Şefini seç")}>
    {#each SEFLER as s (s.id)}
      {const sec = $derived(secili === s.id)}
      {const caliyor = $derived(calan === s.id)}
      <li class={["sef", { sec }]}>
        <button role="radio" aria-checked={sec} class="sec-dugme" onclick={() => sefSec(s.id)}>
          <SefYuzu sef={s} boyut={60} konusuyor={caliyor} />
          <span class="dolgu">
            <span class="ad">{s.ad}<em>{s.unvan()}</em></span>
            <small>{s.tarz()}</small>
          </span>
          <span class="isaret" aria-hidden="true">
            {#if sec}<Simge ad="tamam" boyut={16} kalinlik={2.4} />{/if}
          </span>
        </button>
        {#if !ders.etkin && sefSesi(s.id)}
          <button
            class={["dinle", { caliyor }]}
            aria-pressed={caliyor}
            aria-label={caliyor ? t("{0}: sesi durdur", s.ad) : t("{0}: sesini dinle", s.ad)}
            onclick={() => dinle(s.id)}
          >
            <Simge ad={caliyor ? "dur" : "ses"} boyut={16} kalinlik={2} />
            {caliyor ? t("Durdur") : t("Sesini dinle")}
          </button>
        {/if}
      </li>
    {/each}
  </ul>
  {#if ders.etkin}
    <p class="not">{t("Şu anki pişirmede şefin değişmez; seçimin bir sonraki pişirmede geçerli olur.")}</p>
  {/if}
  <button class="tamam" onclick={geri}>{t("Tamam")}</button>
</Yaprak>

<style>
  .aciklama {
    margin: -4px 0 10px;
    color: var(--ikincil);
  }

  ul {
    display: grid;
    gap: 10px;
  }

  .sef {
    border: 1.5px solid var(--cizgi);
    border-radius: 20px;
    background: var(--beyaz);
    transition: border-color var(--hizli) var(--egri), background var(--hizli) var(--egri);
  }

  .sef.sec {
    border-color: var(--vurgu);
    background: var(--vurgu-zemin);
  }

  .sec-dugme {
    display: flex;
    width: 100%;
    align-items: center;
    gap: 14px;
    padding: 14px;
    color: var(--murekkep);
    text-align: start;
  }

  .dinle {
    display: inline-flex;
    align-items: center;
    gap: 7px;
    min-height: 40px;
    margin-block: -6px 10px;
    margin-inline-start: 88px;
    padding: 0 14px;
    border: 1px solid var(--cizgi);
    border-radius: 999px;
    background: var(--beyaz);
    color: var(--murekkep);
    font-size: 14px;
    font-weight: 650;
  }

  .dinle:active {
    background: var(--keten);
  }

  .dinle.caliyor {
    border-color: transparent;
    background: var(--murekkep);
    color: var(--kagit);
  }

  .dolgu {
    display: grid;
    min-width: 0;
    flex: 1;
    gap: 3px;
  }

  .ad {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    gap: 4px 8px;
    font-family: var(--baslik);
    font-size: 20px;
    font-weight: 650;
    line-height: 1.15;
  }

  em {
    color: var(--vurgu-yazi);
    font-family: var(--govde);
    font-size: 13px;
    font-style: normal;
    font-weight: 650;
  }

  small {
    color: var(--ikincil);
    font-size: 14px;
    line-height: 1.4;
  }

  .isaret {
    display: grid;
    width: 26px;
    height: 26px;
    flex: none;
    place-items: center;
    border: 1.5px solid var(--cizgi);
    border-radius: 50%;
    color: var(--ters);
  }

  .sec .isaret {
    border-color: var(--vurgu);
    background: var(--vurgu);
  }

  .not {
    margin-top: 12px;
    color: var(--ikincil);
    font-size: 14px;
  }

  .tamam {
    display: grid;
    place-items: center;
    width: 100%;
    min-height: 52px;
    margin-top: 16px;
    border-radius: 999px;
    background: var(--murekkep);
    color: var(--kagit);
    font-size: 16px;
    font-weight: 700;
  }
</style>

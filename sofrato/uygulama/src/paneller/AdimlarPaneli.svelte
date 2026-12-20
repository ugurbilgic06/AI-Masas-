<script lang="ts">
  import { t } from "../dil/dil";
  // Şimdiki adımın anlatımı, gezinme ve tarifin bütün adımları.
  import Yaprak from "../tasarim/bilesenler/Yaprak.svelte";
  import Simge from "../tasarim/bilesenler/Simge.svelte";
  import { geri, panelAc } from "../cekirdek/uygulama.svelte";
  import type { Ders } from "../ders/motor.svelte";

  let { d }: { d: Ders } = $props();
  const p = $derived(d.tarif);
  const n = $derived(p.adimlar.length);
  const iki = (x: number) => String(x).padStart(2, "0");
  const il = $derived(d.ilerleme);
  const adim = $derived(p.adimlar[il.adim]);

  function git(i: number) {
    d.adimaGec(i, false);
  }
</script>

<Yaprak baslik={t("Adımlar")} kapat={geri}>
  <section class="simdiki" aria-labelledby="simdiki-baslik">
    <div class="ust">
      <span class="etiket">{t("Adım {0}/{1}", il.adim + 1, n)}</span>
      {#if adim.bekle_dk != null && adim.bekle_dk > 0}
        <span class="bekle">
          <Simge ad="zamanlayici" boyut={16} /> {t("{0} dk", adim.bekle_dk)} </span>
      {/if}
    </div>
    <h3 class="h2" id="simdiki-baslik" aria-live="polite">{adim.baslik}</h3>
    {#if adim.hedef}
      <p class="hedef"><b>{t("Hedef:")}</b> {adim.hedef}</p>
    {/if}
    <p class="anlatim">{adim.anlatim}</p>
    {#if adim.kontrol}
      <div class="kontrol">
        <span aria-hidden="true"><Simge ad="yakin" boyut={19} /></span>
        <div>
          <b>{t("Nasıl anlarsın?")}</b>
          <p>{adim.kontrol}</p>
        </div>
      </div>
    {/if}
    <div class="gezinti">
      <button class="dugme ikincil orta" disabled={il.adim === 0} onclick={() => git(il.adim - 1)}>
        <Simge ad="geri" boyut={20} />{t("Önceki")} </button>
      <button class="dugme orta" onclick={() => git(il.adim + 1)}>
        {il.adim >= n - 1 ? t("Adımı bitir") : t("Sonraki")}<Simge ad="ileri" boyut={20} />
      </button>
    </div>
  </section>

  <section class="butun">
    <h3 class="h3">{t("Tüm adımlar")}</h3>
    <div class="liste">
      {#each p.adimlar as a, i}
        {const tamam = $derived(il.tamam.includes(i))}
        <button
          class={["satir adim", { simdi: i === il.adim, tamam }]}
          id={`adim-${iki(i + 1)}`}
          aria-current={i === il.adim ? "step" : undefined}
          aria-label={t("Adım {0}: {1}", i + 1, a.baslik) + (tamam ? t(", tamamlandı") : "")}
          onclick={() => git(i)}
        >
          <span class="no" aria-hidden="true">
            {#if tamam}
              <Simge ad="tamam" boyut={17} kalinlik={2.5} />
            {:else}
              {i + 1}
            {/if}
          </span>
          <span class="ad">{a.baslik}</span>
          {#if i === il.adim}
            <span class="burada" aria-hidden="true"><Simge ad="sag" boyut={18} /></span>
          {/if}
        </button>
      {/each}
    </div>
  </section>

  <button class="satir bildir" onclick={() => panelAc("bildir")}>
    <Simge ad="bayrak" boyut={18} />{t("Şefin bir yanıtını bildir")} </button>
</Yaprak>

<style>
  .simdiki {
    padding: 17px;
    border: 1px solid var(--cizgi);
    border-radius: 21px;
    background: var(--beyaz);
  }

  .ust {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 9px;
    margin-bottom: 11px;
  }

  .ust .etiket {
    color: var(--vurgu-yazi);
    font-size: 14px;
    font-weight: 710;
    font-variant-numeric: tabular-nums;
  }

  .bekle {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 6px 10px;
    border-radius: 99px;
    background: var(--vurgu-zemin);
    color: var(--vurgu-yazi);
    font-size: 13px;
    font-weight: 680;
    font-variant-numeric: tabular-nums;
    line-height: 1.25;
  }

  .simdiki h3 {
    margin: 0;
    line-height: 1.16;
  }

  .hedef {
    margin: 10px 0 0;
    color: var(--ikincil);
    font-size: 14px;
    line-height: 1.45;
  }

  .hedef b {
    font-weight: 710;
  }

  .anlatim {
    margin: 15px 0 0;
    font-size: 16px;
    line-height: 1.55;
    white-space: pre-line;
  }

  .kontrol {
    display: grid;
    grid-template-columns: 20px minmax(0, 1fr);
    align-items: start;
    gap: 10px;
    margin-top: 16px;
    padding: 13px;
    border-radius: 14px;
    background: var(--porselen);
  }

  .kontrol > span {
    display: flex;
    margin-top: 1px;
    color: var(--uyari);
  }

  .kontrol b {
    display: block;
    color: var(--uyari);
    font-size: 14px;
    font-weight: 720;
    line-height: 1.35;
  }

  .kontrol p {
    margin: 4px 0 0;
    font-size: 14px;
    line-height: 1.5;
  }

  .gezinti {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, 1.1fr);
    gap: 9px;
    margin-top: 20px;
  }

  .gezinti .dugme {
    width: 100%;
    min-width: 0;
    min-height: 50px;
    height: auto;
    padding: 12px 7px;
    gap: 6px;
    font-size: 15px;
    line-height: 1.3;
    white-space: normal;
  }

  .gezinti .dugme :global(svg) {
    flex: none;
  }

  .gezinti .dugme:disabled {
    border-color: var(--cizgi);
    background: var(--keten);
    color: var(--ikincil);
    opacity: 1;
  }

  .butun {
    margin-top: 27px;
  }

  .butun h3 {
    margin: 0 0 12px;
  }

  .liste {
    border: 1px solid var(--cizgi);
    border-radius: 19px;
    background: var(--beyaz);
  }

  .adim {
    display: flex;
    align-items: center;
    gap: 12px;
    width: 100%;
    min-height: 62px;
    height: auto;
    padding: 12px 14px;
    box-sizing: border-box;
    text-align: start;
    transition: background-color var(--hizli) var(--egri);
  }

  .adim:first-child {
    border-radius: 18px 18px 0 0;
  }

  .adim:last-child {
    border-bottom: 0;
    border-radius: 0 0 18px 18px;
  }

  .adim:only-child {
    border-radius: 18px;
  }

  .adim:active {
    background: var(--keten);
  }

  .no {
    display: grid;
    flex: none;
    place-items: center;
    width: 32px;
    height: 32px;
    border-radius: 50%;
    background: var(--keten);
    color: var(--ikincil);
    font-family: var(--baslik);
    font-size: 17px;
    font-weight: 550;
    line-height: 1;
  }

  .ad {
    flex: 1;
    min-width: 0;
    font-size: 15px;
    font-weight: 580;
    line-height: 1.4;
  }

  .tamam .no {
    background: var(--basari-zemin);
    color: var(--basari);
  }

  .simdi {
    background: var(--vurgu-zemin);
    color: var(--vurgu-yazi);
  }

  .simdi .no {
    background: var(--vurgu);
    color: var(--beyaz);
  }

  .simdi .ad {
    font-weight: 730;
  }

  .burada {
    display: flex;
    flex: none;
  }

  .bildir {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 9px;
    width: 100%;
    min-height: 52px;
    height: auto;
    margin-top: 13px;
    padding: 12px 0;
    border-bottom: 0;
    color: var(--ikincil);
    font-size: 14px;
    font-weight: 580;
    line-height: 1.4;
  }

  @media (max-width: 350px) {
    .simdiki {
      padding: 14px;
    }

    .gezinti {
      gap: 7px;
    }

    .gezinti .dugme {
      gap: 3px;
      padding-inline: 4px;
      font-size: 14px;
    }

    .adim {
      padding-inline: 11px;
      gap: 10px;
    }
  }
</style>

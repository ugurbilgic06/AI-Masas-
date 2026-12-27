<script lang="ts">
  // Şimdiki adımın anlatımı, gezinme ve tarifin bütün adımları; fotoğrafı olan adımda örnek fotoğraf.
  import { t } from "../dil/dil";
  import Yaprak from "../tasarim/bilesenler/Yaprak.svelte";
  import Simge from "../tasarim/bilesenler/Simge.svelte";
  import AdimFotosu from "../tasarim/bilesenler/AdimFotosu.svelte";
  import MalzemeListesi from "../tasarim/bilesenler/MalzemeListesi.svelte";
  import { geri, panelAc, tarifBul } from "../cekirdek/uygulama.svelte";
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

<Yaprak baslik={t("Tarif")} kapat={geri}>
  {#if p.malzemeler.length || p.sofra}
    <section class="malzemeler">
      <h3 class="h3">{t("Malzemeler")}</h3>
      {#if p.sofra}
        {#each p.sofra.tarifler as id}
          {const yemek = $derived(tarifBul(id))}
          {#if yemek?.malzemeler.length}
            <h4>{yemek.baslik}</h4>
            <MalzemeListesi tarif={yemek} kisi={p.sofra.kisi} />
          {/if}
        {/each}
      {:else}
        <MalzemeListesi tarif={p} kisi={d.kisi} />
      {/if}
    </section>
  {/if}

  <section class="simdiki" aria-labelledby="simdiki-baslik">
    <div class="ust">
      <span class="etiket">{t("Adım {0}/{1}", il.adim + 1, n)}</span>

      {#if adim.bekle_dk != null && adim.bekle_dk > 0}
        <span class="bekle">
          <Simge ad="zamanlayici" boyut={16} />
          {t("{0} dk", adim.bekle_dk)}
        </span>
      {/if}
    </div>

    <h3 class="h2" id="simdiki-baslik" aria-live="polite">
      {adim.baslik}
    </h3>

    <AdimFotosu
      tarif={p}
      sira={il.adim}
      tur="genis"
      baslik={adim.baslik}
    />

    {#if adim.hedef}
      <p class="hedef"><b>{t("Hedef:")}</b> {adim.hedef}</p>
    {/if}

    <p class="anlatim">{adim.anlatim}</p>

    {#if adim.kontrol}
      <div class="kontrol">
        <span aria-hidden="true">
          <Simge ad="yakin" boyut={20} />
        </span>
        <div>
          <b>{t("Nasıl anlarsın?")}</b>
          <p>{adim.kontrol}</p>
        </div>
      </div>
    {/if}

    <div class="gezinti">
      <button
        class="dugme ikincil orta"
        disabled={il.adim === 0}
        onclick={() => git(il.adim - 1)}
      >
        <Simge ad="geri" boyut={20} />
        {t("Önceki")}
      </button>

      <button class="dugme orta" onclick={() => git(il.adim + 1)}>
        {il.adim >= n - 1 ? t("Adımı bitir") : t("Sonraki")}
        <Simge ad="ileri" boyut={20} />
      </button>
    </div>
  </section>

  <section class="butun">
    <h3 class="h3">{t("Tüm adımlar")}</h3>

    <div class="liste">
      {#each p.adimlar as a, i}
        {const tamam = $derived(il.tamam.includes(i))}
        <div class={["adim-satiri", { simdi: i === il.adim, tamam }]}>
          <button
            class={["satir adim", { simdi: i === il.adim, tamam }]}
            id={`adim-${iki(i + 1)}`}
            aria-describedby={"anlatim-" + i}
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

            <span class="ad">
              {a.baslik}
              <span class="adim-anlatim" id={"anlatim-" + i}>{a.anlatim}</span>
            </span>

            {#if i === il.adim}
              <span class="burada" aria-hidden="true">
                <Simge ad="sag" boyut={18} />
              </span>
            {/if}
          </button>

          <AdimFotosu
            tarif={p}
            sira={i}
            tur="kucuk"
            baslik={a.baslik}
          />
        </div>
      {/each}
    </div>
  </section>

  <button class="satir bildir" onclick={() => panelAc("bildir")}>
    <Simge ad="bayrak" boyut={18} />
    {t("Şefin bir yanıtını bildir")}
  </button>
</Yaprak>

<style>
  .malzemeler {
    margin-block-end: 20px;
  }

  .malzemeler h4 {
    margin-block-start: 18px;
  }

  .adim-anlatim {
    display: block;
    margin-block-start: 6px;
    color: var(--ikincil);
    font-size: 0.9375rem;
    font-weight: 450;
    line-height: 1.5;
  }

  .simdiki {
    --adim-foto-genis-yuvarlak: 14px;
    /* Yaprakta adım listesi de görünsün diye fotoğraf daha basık; dokununca tam hâli açılır. */
    --adim-foto-oran: 2 / 1;

    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: 15px;
    box-sizing: border-box;
    padding: 17px;
    border: 1px solid var(--cizgi);
    border-radius: 21px;
    background: var(--beyaz);
    color: var(--murekkep);
    font-family: var(--govde);
  }

  .ust {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 8px 12px;
    min-block-size: 22px;
  }

  .ust .etiket {
    color: var(--vurgu-yazi);
    font-size: 0.875rem;
    font-weight: 700;
    font-variant-numeric: tabular-nums;
    line-height: 1.35;
  }

  .bekle {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding-block: 5px;
    padding-inline: 10px;
    border-radius: 999px;
    background: var(--keten);
    color: var(--ikincil);
    font-size: 0.8125rem;
    font-weight: 650;
    font-variant-numeric: tabular-nums;
    line-height: 1.3;
  }

  .simdiki h3,
  .simdiki p,
  .butun h3 {
    margin: 0;
  }

  .simdiki .h2 {
    margin-block-start: -5px;
    color: var(--murekkep);
    font-family: var(--baslik);
    font-size: clamp(1.625rem, calc(var(--en) * .069), 2rem);
    font-weight: 650;
    line-height: 1.15;
    letter-spacing: -0.024em;
    text-wrap: balance;
    overflow-wrap: anywhere;
  }

  .hedef {
    color: var(--ikincil);
    font-size: 0.9375rem;
    line-height: 1.45;
  }

  .hedef b {
    color: var(--murekkep);
    font-weight: 650;
  }

  .anlatim {
    color: var(--murekkep);
    font-size: 1.0625rem;
    line-height: 1.55;
    text-wrap: pretty;
    overflow-wrap: anywhere;
  }

  .hedef + .anlatim {
    margin-block-start: -6px;
  }

  .kontrol {
    display: flex;
    align-items: flex-start;
    gap: 11px;
    padding: 15px;
    border-radius: 15px;
    background: var(--porselen);
    color: var(--murekkep);
  }

  .kontrol > span {
    display: inline-flex;
    flex: none;
    margin-block-start: 1px;
    color: var(--uyari);
  }

  .kontrol > div {
    min-inline-size: 0;
  }

  .kontrol b {
    display: block;
    color: var(--uyari);
    font-size: 0.9375rem;
    font-weight: 700;
    line-height: 1.35;
  }

  .kontrol p {
    margin-block-start: 5px;
    font-size: 0.9375rem;
    line-height: 1.5;
    overflow-wrap: anywhere;
  }

  .gezinti {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 10px;
    margin-block-start: 3px;
  }

  .gezinti .dugme {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
    box-sizing: border-box;
    inline-size: 100%;
    min-inline-size: 0;
    min-block-size: 52px;
    padding-block: 12px;
    padding-inline: 10px;
    border: 0;
    border-radius: 14px;
    background: var(--vurgu);
    color: var(--ters);
    font-family: var(--govde);
    font-size: 1rem;
    font-weight: 650;
    line-height: 1.3;
    text-align: center;
    touch-action: manipulation;
    transition: transform var(--hizli) var(--egri);
  }

  .gezinti .dugme :global(svg) {
    flex: none;
  }

  .gezinti .dugme.ikincil {
    border: 1px solid var(--cizgi);
    background: var(--keten);
    color: var(--murekkep);
  }

  .gezinti .dugme:disabled {
    background: var(--keten);
    color: var(--ikincil);
    opacity: 0.7;
    cursor: default;
  }

  .gezinti .dugme:enabled:active {
    transform: scale(0.965);
  }

  .butun {
    margin-block-start: 28px;
  }

  .butun .h3 {
    margin-block-end: 13px;
    color: var(--murekkep);
    font-family: var(--baslik);
    font-size: 1.4375rem;
    font-weight: 650;
    line-height: 1.2;
    letter-spacing: -0.018em;
  }

  .liste {
    --adim-foto-boyut: 50px;
    --adim-foto-yuvarlak: 12px;

    overflow: hidden;
    border: 1px solid var(--cizgi);
    border-radius: 19px;
    background: var(--beyaz);
  }

  .adim-satiri {
    display: flex;
    align-items: center;
    gap: 12px;
    box-sizing: border-box;
    min-block-size: 65px;
    padding-inline: 14px 12px;
    background: var(--beyaz);
    transition: background-color var(--hizli) var(--egri);
  }

  .adim-satiri + .adim-satiri {
    border-block-start: 1px solid var(--cizgi);
  }

  .adim-satiri.simdi {
    background: var(--vurgu-zemin);
  }

  .adim-satiri:has(.adim:active) {
    background: var(--keten);
  }

  .adim-satiri.simdi:has(.adim:active) {
    background: var(--vurgu-zemin);
  }

  .adim-satiri:has(> :global(.foto)) {
    min-block-size: 74px;
  }

  .adim {
    display: flex;
    flex: 1 1 auto;
    align-self: stretch;
    align-items: center;
    gap: 12px;
    box-sizing: border-box;
    inline-size: auto;
    min-inline-size: 0;
    min-block-size: 64px;
    margin: 0;
    padding-block: 13px;
    padding-inline: 0;
    border: 0;
    border-radius: 12px;
    background: none;
    color: var(--murekkep);
    font-family: var(--govde);
    text-align: start;
    cursor: pointer;
    touch-action: manipulation;
  }

  .adim .no {
    display: inline-grid;
    flex: none;
    place-items: center;
    box-sizing: border-box;
    inline-size: 34px;
    block-size: 34px;
    border-radius: 50%;
    background: var(--keten);
    color: var(--ikincil);
    font-family: var(--baslik);
    font-size: 1.0625rem;
    font-weight: 600;
    font-variant-numeric: tabular-nums;
    line-height: 1;
    transition: transform var(--hizli) var(--egri);
  }

  .adim:active .no {
    transform: scale(0.9);
  }

  .adim .ad {
    flex: 1 1 auto;
    min-inline-size: 0;
    font-size: 1rem;
    font-weight: 550;
    line-height: 1.4;
    overflow-wrap: anywhere;
  }

  .adim.tamam .no {
    background: var(--basari-zemin);
    color: var(--basari);
  }

  .adim.tamam .ad {
    color: var(--ikincil);
  }

  .adim.simdi .no {
    background: var(--vurgu);
    color: var(--ters);
  }

  .adim.simdi .ad {
    color: var(--vurgu-yazi);
    font-weight: 700;
  }

  .burada {
    display: inline-flex;
    flex: none;
    align-items: center;
    color: var(--vurgu-yazi);
  }

  .bildir {
    display: flex;
    align-items: center;
    justify-content: flex-start;
    gap: 10px;
    box-sizing: border-box;
    inline-size: 100%;
    min-block-size: 52px;
    margin-block-start: 14px;
    padding-block: 13px;
    padding-inline: 10px;
    border: 0;
    border-radius: 12px;
    background: none;
    color: var(--ikincil);
    font-family: var(--govde);
    font-size: 0.9375rem;
    font-weight: 550;
    line-height: 1.4;
    text-align: start;
    cursor: pointer;
    touch-action: manipulation;
    transition: background-color var(--hizli) var(--egri);
  }

  .bildir:active {
    background: var(--keten);
  }

  .bildir :global(svg) {
    flex: none;
  }

  button:focus-visible {
    outline: 3px solid var(--vurgu-yazi);
    outline-offset: 3px;
  }

  .adim:focus-visible {
    outline-offset: -3px;
  }

  @media (max-width: 350px) {
    .simdiki {
      gap: 13px;
      padding: 14px;
    }

    .gezinti {
      gap: 8px;
    }

    .gezinti .dugme {
      gap: 5px;
      padding-inline: 7px;
      font-size: 0.9375rem;
    }

    .liste {
      --adim-foto-boyut: 46px;
    }

    .adim-satiri {
      gap: 9px;
      padding-inline: 11px;
    }

    .adim {
      gap: 9px;
    }

    .adim .no {
      inline-size: 30px;
      block-size: 30px;
    }

    .adim .ad {
      font-size: 0.9375rem;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .gezinti .dugme,
    .adim-satiri,
    .adim .no,
    .bildir {
      transition: none;
    }

    .gezinti .dugme:enabled:active,
    .adim:active .no {
      transform: none;
    }
  }
</style>

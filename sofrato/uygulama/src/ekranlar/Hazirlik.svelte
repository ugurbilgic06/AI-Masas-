<script lang="ts">
  // Pişirme öncesi hazırlık (mise en place): malzemeler ve ekipman tezgâha, işaretlenir; şef burada seçilir.
  // İşaretlemek zorunlu değil. "Pişirmeye başla" dokunuşun içinde dersi açar (iOS sesi ancak böyle açılır).
  import { onMount } from "svelte";
  import { t } from "../dil/dil";
  import {
    dersBaslat,
    geri,
    git,
    hazirlik,
    hazirlikHepsi,
    hazirlikIsaretle,
    ilerlemeOku,
    ilerlemeSifirla,
    kayit,
    kisiOku,
    panelAc,
    planlaAcik,
    servisMesaji,
    ui
  } from "../cekirdek/uygulama.svelte";
  import { okurkenAcik, titres } from "../cekirdek/platform";
  import { malzemeNotu, miktarYaz, oran } from "../icerik/olcu";
  import { sefBul } from "../icerik/sefler";
  import type { Tarif } from "../icerik/tipler";
  import Simge from "../tasarim/bilesenler/Simge.svelte";
  import SefYuzu from "../tasarim/bilesenler/SefYuzu.svelte";

  const BOS = { m: [] as number[], e: [] as number[] };
  const p = $derived(ui.tarif as Tarif);
  const sef = $derived(sefBul(kayit.ayar.sef));
  const kisi = $derived(kisiOku(p));
  const olcek = $derived(oran(p, kisi));
  const ekipman = $derived(p.ekipman ?? []);
  const isaretli = $derived(hazirlik[p.id] ?? BOS);
  const toplam = $derived(p.malzemeler.length + ekipman.length);
  const hazir = $derived(isaretli.m.length + isaretli.e.length);
  const hepsiHazir = $derived(toplam > 0 && hazir >= toplam);

  function isaretle(tur: "m" | "e", i: number) {
    hazirlikIsaretle(p.id, tur, i);
    titres(hepsiHazir ? "basari" : "hafif");
  }

  function hepsi() {
    hazirlikHepsi(p.id, p.malzemeler.length, ekipman.length);
    titres("hafif");
  }

  function basla() {
    const il = ilerlemeOku(p.id);
    if (p.adimlar.length > 0 && p.adimlar.every((_, i) => il.tamam.includes(i))) {
      ilerlemeSifirla(p);
    }
    dersBaslat(p);
  }

  onMount(okurkenAcik);
</script>

<div class="ekran hazirlik">
  <header class="ust-cubuk">
    <button class="ikon-dugme geri" onclick={geri} aria-label={t("Geri")}>
      <Simge ad="geri" />
    </button>
    <span class="etiket">{t("Hazırlık")}</span>
    <span class="bosluk" aria-hidden="true"></span>
  </header>

  <div class="kaydir">
    <div class="sayfa">
      <header class="giris">
        <h1 class="h2">{p.baslik}</h1>
        <p>{t("Malzemeleri tezgâha diz, hazır olanı işaretle.")}</p>
      </header>

      <section class="sef-karti" aria-label={t("Şefin")}>
        <SefYuzu {sef} boyut={56} />

        <div class="dolgu">
          <span class="etiket">{t("Seninle pişirecek")}</span>
          <b>{sef.ad}</b>
          <small>{sef.unvan()}</small>
        </div>

        <button class="hap degistir" onclick={() => panelAc("sefSec")}>
          {t("Değiştir")}
        </button>
      </section>

      <div class={["durum", { tamam: hepsiHazir }]}>
        <div class="durum-ust">
          <span class="durum-yazi mono" aria-live="polite">
            {#if hepsiHazir}
              <span class="hazir-isareti" aria-hidden="true">
                <Simge ad="tamam" boyut={16} kalinlik={2.6} />
              </span>
              {t("Her şey tezgâhta")}
            {:else}
              {t("{0}/{1} hazır", hazir, toplam)}
            {/if}
          </span>

          <button class="bag" onclick={hepsi}>
            {hepsiHazir ? t("İşaretleri kaldır") : t("Hepsi hazır")}
          </button>
        </div>

        <div
          class="cubuk"
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={toplam}
          aria-valuenow={hazir}
          aria-label={t("Hazırlık")}
        >
          <i style:inline-size="{toplam ? Math.round((hazir / toplam) * 100) : 0}%"></i>
        </div>
      </div>

      {#if p.malzemeler.length}
        <section class="bolum" aria-labelledby="hz-malzeme">
          <div class="bolum-basi">
            <h2 class="h3" id="hz-malzeme">{t("Malzemeler")}</h2>

            {#if p.kisi}
              <span class="etiket mono porsiyon">{t("{0} kişilik", kisi)}</span>
            {/if}
          </div>

          <ul class="liste">
            {#each p.malzemeler as m, i}
              {const tamam = $derived(isaretli.m.includes(i))}
              {const miktar = $derived(miktarYaz(m, olcek))}
              {const not = $derived(malzemeNotu(m, olcek))}
              <li class={{ tamam }}>
                <button
                  class="isaret"
                  role="checkbox"
                  aria-checked={tamam}
                  onclick={() => isaretle("m", i)}
                >
                  <span class="kutu" aria-hidden="true">
                    <Simge ad="tamam" boyut={17} kalinlik={2.7} />
                  </span>

                  <span class="metin">
                    <span class="ad">
                      <span class="malzeme-adi">{m.ad}</span>
                      {#if miktar}
                        <span class="miktar mono">{miktar}</span>
                      {/if}
                    </span>

                    {#if not}
                      <small>{not}</small>
                    {/if}
                  </span>
                </button>
              </li>
            {/each}
          </ul>
        </section>
      {/if}

      {#if ekipman.length}
        <section class="bolum" aria-labelledby="hz-ekipman">
          <h2 class="h3" id="hz-ekipman">{t("Ekipman")}</h2>

          <ul class="ekipmanlar">
            {#each ekipman as parca, i}
              {const tamam = $derived(isaretli.e.includes(i))}
              <li>
                <button
                  class={["hap", { secili: tamam }]}
                  role="checkbox"
                  aria-checked={tamam}
                  onclick={() => isaretle("e", i)}
                >
                  <span class="parca-isareti" aria-hidden="true">
                    {#if tamam}
                      <Simge ad="tamam" boyut={16} kalinlik={2.5} />
                    {/if}
                  </span>
                  {parca}
                </button>
              </li>
            {/each}
          </ul>
        </section>
      {/if}

      {#if p.guvenlik?.length}
        <aside class="dikkat">
          <span class="dikkat-ikon" aria-hidden="true">
            <Simge ad="uyari" boyut={21} />
          </span>

          <div>
            <b>{t("Dikkat et")}</b>
            {#each p.guvenlik as not}
              <p>{not}</p>
            {/each}
          </div>
        </aside>
      {/if}
    </div>
  </div>

  <footer class="alt-alan eylemler">
    <div class="eylem-icerik">
      {#if servisMesaji()}
        <div class="servis" role="status">
          <Simge ad="uyari" boyut={18} />
          <p>{servisMesaji()}</p>
          {#if planlaAcik()}<button class="bag" onclick={() => git("abonelik")}>{t("Planlara bak")}</button>{/if}
        </div>
      {/if}

      <button class="dugme basla" onclick={basla}>
        <Simge ad="sef" boyut={25} kalinlik={1.7} />
        {t("Pişirmeye başla")}
      </button>

      <p class={["not", { hazir: hepsiHazir }]}>
        {hepsiHazir
          ? t("{0} seni bekliyor.", sef.ad)
          : t("İşaretlemek zorunlu değil; istediğin an başlayabilirsin.")}
      </p>
    </div>
  </footer>
</div>

<style>
  .hazirlik {
    display: flex;
    flex-direction: column;
    min-block-size: 0;
    overflow: hidden;
    background: var(--kagit);
    color: var(--murekkep);
    font-family: var(--govde);
  }

  .ust-cubuk {
    display: grid;
    flex: none;
    grid-template-columns: 44px minmax(0, 1fr) 44px;
    align-items: center;
    background: var(--kagit);
  }

  .ust-cubuk .etiket {
    justify-self: center;
    color: var(--ikincil);
    font-size: 0.8125rem;
    font-weight: 650;
    letter-spacing: 0.015em;
    text-align: center;
  }

  .geri,
  .bosluk {
    inline-size: 44px;
    block-size: 44px;
  }

  .geri {
    display: grid;
    place-items: center;
    border-radius: 50%;
    color: var(--murekkep);
    transition:
      background-color var(--hizli) var(--egri),
      transform var(--hizli) var(--egri);
  }

  .geri:active {
    background: var(--keten);
    transform: scale(0.94);
  }

  .kaydir {
    flex: 1 1 auto;
    min-block-size: 0;
    overflow: auto;
    overscroll-behavior: contain;
    scroll-padding-block: 16px;
  }

  .sayfa,
  .eylem-icerik {
    box-sizing: border-box;
    inline-size: 100%;
    max-inline-size: 42rem;
    margin-inline: auto;
  }

  .sayfa {
    padding-block: 6px 32px;
    padding-inline: var(--kenar);
  }

  .giris h1,
  .giris p,
  .bolum h2,
  .dikkat p,
  .eylemler p {
    margin: 0;
  }

  .giris h1 {
    font-family: var(--baslik);
    font-size: clamp(1.875rem, calc(var(--en) * .077), 2.375rem);
    font-weight: 650;
    line-height: 1.13;
    letter-spacing: -0.025em;
    text-wrap: balance;
    overflow-wrap: anywhere;
  }

  .giris p {
    margin-block-start: 8px;
    color: var(--ikincil);
    font-size: 1rem;
    line-height: 1.5;
  }

  .sef-karti {
    display: flex;
    align-items: center;
    gap: 14px;
    margin-block-start: 20px;
    padding-block: 16px;
    padding-inline: 16px 12px;
    border: 1px solid var(--cizgi);
    border-radius: 20px;
    background: var(--beyaz);
  }

  .sef-karti .dolgu {
    display: flex;
    flex: 1 1 auto;
    flex-direction: column;
    align-items: flex-start;
    gap: 2px;
    min-inline-size: 0;
  }

  .sef-karti .etiket {
    color: var(--ikincil);
    font-size: 0.75rem;
    font-weight: 600;
    line-height: 1.3;
  }

  .sef-karti b {
    color: var(--murekkep);
    font-family: var(--baslik);
    font-size: 1.4375rem;
    font-weight: 650;
    line-height: 1.12;
    letter-spacing: -0.02em;
  }

  .sef-karti small {
    color: var(--ikincil);
    font-size: 0.875rem;
    line-height: 1.35;
    overflow-wrap: anywhere;
  }

  .hap {
    display: inline-flex;
    flex: none;
    align-items: center;
    justify-content: center;
    gap: 8px;
    box-sizing: border-box;
    min-block-size: 44px;
    max-inline-size: 100%;
    padding-block: 9px;
    padding-inline: 15px;
    border: 1px solid var(--cizgi);
    border-radius: 999px;
    background: var(--beyaz);
    color: var(--murekkep);
    font-family: var(--govde);
    font-size: 0.9375rem;
    font-weight: 600;
    line-height: 1.3;
    text-align: center;
    overflow-wrap: anywhere;
    cursor: pointer;
    touch-action: manipulation;
    transition:
      background-color var(--hizli) var(--egri),
      border-color var(--hizli) var(--egri),
      transform var(--hizli) var(--egri);
  }

  .degistir {
    padding-inline: 14px;
    background: var(--kagit);
    font-size: 0.875rem;
    font-weight: 650;
  }

  .hap:active {
    background: var(--keten);
    transform: scale(0.96);
  }

  .durum {
    margin-block-start: 18px;
  }

  .durum-ust {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    min-block-size: 44px;
    margin-block-end: 5px;
  }

  .durum-yazi {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    color: var(--murekkep);
    font-family: var(--govde);
    font-size: 1rem;
    font-weight: 700;
    font-variant-numeric: tabular-nums;
    line-height: 1.3;
  }

  .durum .bag {
    display: inline-flex;
    flex: none;
    align-items: center;
    justify-content: center;
    min-block-size: 44px;
    padding-block: 0;
    padding-inline: 4px;
    margin-inline-end: -4px;
    border: 0;
    border-radius: 10px;
    background: none;
    color: var(--vurgu-yazi);
    font-family: var(--govde);
    font-size: 0.9375rem;
    font-weight: 650;
    text-align: center;
    text-decoration: underline;
    text-underline-offset: 4px;
    text-decoration-thickness: 1px;
    cursor: pointer;
    touch-action: manipulation;
    transition:
      background-color var(--hizli) var(--egri),
      transform var(--hizli) var(--egri);
  }

  .durum .bag:active {
    background: var(--vurgu-zemin);
    transform: scale(0.97);
  }

  .cubuk {
    position: relative;
    block-size: 8px;
    overflow: hidden;
    border-radius: 999px;
    background: var(--keten);
  }

  .cubuk i {
    display: block;
    max-inline-size: 100%;
    block-size: 100%;
    border-radius: inherit;
    background: var(--vurgu);
    transition:
      inline-size 320ms var(--egri),
      background-color 220ms var(--egri);
  }

  .durum.tamam .cubuk {
    background: var(--basari-zemin);
  }

  .durum.tamam .cubuk i {
    background: var(--basari);
  }

  .durum.tamam .durum-yazi {
    color: var(--murekkep);
  }

  .hazir-isareti {
    display: inline-grid;
    flex: none;
    place-items: center;
    inline-size: 24px;
    block-size: 24px;
    border-radius: 50%;
    background: var(--basari);
    color: var(--ters);
    animation: hazir-oldu 360ms var(--egri) both;
  }

  .bolum {
    margin-block-start: 28px;
  }

  .bolum-basi {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
  }

  .bolum h2 {
    color: var(--murekkep);
    font-family: var(--baslik);
    font-size: 1.4375rem;
    font-weight: 650;
    line-height: 1.2;
    letter-spacing: -0.018em;
  }

  .porsiyon {
    display: inline-flex;
    flex: none;
    align-items: center;
    min-block-size: 28px;
    padding-inline: 11px;
    border-radius: 999px;
    background: var(--keten);
    color: var(--ikincil);
    font-family: var(--govde);
    font-size: 0.8125rem;
    font-weight: 650;
    font-variant-numeric: tabular-nums;
  }

  .liste,
  .ekipmanlar {
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .liste {
    margin-block-start: 8px;
  }

  .liste li + li {
    border-block-start: 1px solid var(--cizgi);
  }

  .isaret {
    display: flex;
    align-items: center;
    gap: 14px;
    box-sizing: border-box;
    inline-size: calc(100% + 16px);
    min-block-size: 60px;
    margin-inline: -8px;
    padding-block: 13px;
    padding-inline: 8px;
    border: 0;
    border-radius: 12px;
    background: none;
    color: var(--murekkep);
    font-family: var(--govde);
    text-align: start;
    cursor: pointer;
    touch-action: manipulation;
    transition: background-color var(--hizli) var(--egri);
  }

  .isaret:active {
    background: var(--keten);
  }

  .kutu {
    display: inline-grid;
    flex: none;
    place-items: center;
    box-sizing: border-box;
    inline-size: 27px;
    block-size: 27px;
    border: 1.5px solid var(--kontrol-cizgi);
    border-radius: 8px;
    background: var(--beyaz);
    color: var(--ters);
    transition:
      background-color 160ms var(--egri),
      border-color 160ms var(--egri),
      transform var(--hizli) var(--egri);
  }

  .kutu :global(svg) {
    opacity: 0;
    transform: scale(0.5);
    transition:
      opacity var(--hizli) var(--egri),
      transform var(--hizli) var(--egri);
  }

  .isaret:active .kutu {
    transform: scale(0.88);
  }

  .tamam .kutu {
    border-color: var(--basari);
    background: var(--basari);
  }

  .tamam .kutu :global(svg) {
    opacity: 1;
    transform: scale(1);
    animation: tik 280ms var(--egri) both;
  }

  .metin {
    display: flex;
    flex: 1 1 auto;
    flex-direction: column;
    gap: 4px;
    min-inline-size: 0;
  }

  .ad {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    justify-content: space-between;
    gap: 2px 12px;
    min-inline-size: 0;
    font-size: 1.0625rem;
    font-weight: 600;
    line-height: 1.35;
  }

  .malzeme-adi {
    min-inline-size: 0;
    overflow-wrap: anywhere;
    transition: color 180ms var(--egri);
  }

  .miktar {
    color: var(--ikincil);
    font-family: var(--govde);
    font-size: 0.9375rem;
    font-weight: 550;
    font-variant-numeric: tabular-nums;
    line-height: 1.4;
    overflow-wrap: anywhere;
  }

  .metin small {
    color: var(--ikincil);
    font-size: 0.875rem;
    font-weight: 400;
    line-height: 1.4;
    overflow-wrap: anywhere;
  }

  .tamam .malzeme-adi {
    color: var(--ikincil);
    text-decoration-line: line-through;
    text-decoration-color: var(--soluk);
    text-decoration-thickness: 1.5px;
  }

  .ekipmanlar {
    display: flex;
    flex-wrap: wrap;
    gap: 9px 8px;
    margin-block-start: 15px;
  }

  .ekipmanlar li {
    max-inline-size: 100%;
  }

  .ekipmanlar .hap {
    padding-inline: 13px 16px;
  }

  .parca-isareti {
    display: inline-grid;
    flex: none;
    place-items: center;
    box-sizing: border-box;
    inline-size: 17px;
    block-size: 17px;
    border: 1.5px solid var(--kontrol-cizgi);
    border-radius: 50%;
    color: var(--basari);
    transition: border-color var(--hizli) var(--egri);
  }

  .secili .parca-isareti {
    border-color: var(--basari-zemin);
  }

  .secili .parca-isareti :global(svg) {
    animation: tik 280ms var(--egri) both;
  }

  .hap.secili {
    border-color: var(--basari-zemin);
    background: var(--basari-zemin);
    color: var(--murekkep);
  }

  .hap.secili:active {
    border-color: var(--basari);
  }

  .dikkat {
    display: flex;
    align-items: flex-start;
    gap: 12px;
    margin-block-start: 26px;
    padding: 16px;
    border-radius: 16px;
    background: var(--uyari-zemin);
    color: var(--murekkep);
  }

  .dikkat-ikon {
    display: inline-flex;
    flex: none;
    margin-block-start: 1px;
    color: var(--uyari);
  }

  .dikkat b {
    display: block;
    color: var(--uyari);
    font-size: 0.9375rem;
    font-weight: 700;
    line-height: 1.4;
  }

  .dikkat p {
    margin-block-start: 5px;
    font-size: 0.9375rem;
    line-height: 1.5;
  }

  .dikkat p + p {
    margin-block-start: 8px;
  }

  .eylemler {
    position: relative;
    z-index: 1;
    flex: none;
    box-sizing: border-box;
    padding-block: 14px calc(12px + var(--alt));
    padding-inline: var(--kenar);
    border-block-start: 1px solid var(--cizgi);
    background: var(--beyaz);
  }

  .eylem-icerik {
    display: flex;
    flex-direction: column;
    align-items: stretch;
    gap: 9px;
  }

  .basla {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 10px;
    inline-size: 100%;
    min-block-size: 60px;
    padding-block: 14px;
    padding-inline: 18px;
    border: 0;
    border-radius: 16px;
    background: var(--vurgu);
    color: var(--ters);
    font-family: var(--govde);
    font-size: 1.1875rem;
    font-weight: 700;
    line-height: 1.3;
    text-align: center;
    touch-action: manipulation;
    transition: transform var(--hizli) var(--egri);
  }

  .basla:active {
    transform: scale(0.982);
  }

  .eylemler .not {
    color: var(--ikincil);
    font-size: 0.8125rem;
    line-height: 1.4;
    text-align: center;
    text-wrap: balance;
  }

  .eylemler .not.hazir {
    color: var(--murekkep);
    font-weight: 600;
  }

  .servis {
    display: flex;
    align-items: center;
    gap: 8px;
    color: var(--uyari);
    font-size: 0.875rem;
    line-height: 1.4;
  }

  .servis :global(svg) {
    flex: none;
    margin-block-start: 1px;
  }

  button:focus-visible {
    outline: 3px solid var(--vurgu-yazi);
    outline-offset: 3px;
  }

  @keyframes tik {
    0% {
      opacity: 0;
      transform: scale(0.45);
    }

    62% {
      opacity: 1;
      transform: scale(1.14);
    }

    100% {
      opacity: 1;
      transform: scale(1);
    }
  }

  @keyframes hazir-oldu {
    0% {
      opacity: 0;
      transform: scale(0.65);
    }

    65% {
      opacity: 1;
      transform: scale(1.1);
    }

    100% {
      opacity: 1;
      transform: scale(1);
    }
  }

  @media (max-width: 350px) {
    .sef-karti {
      gap: 11px;
      padding-inline: 12px 10px;
    }

    .degistir {
      padding-inline: 11px;
      font-size: 0.8125rem;
    }

    .sef-karti .etiket {
      font-size: 0.6875rem;
    }

    .durum-ust {
      gap: 8px;
    }

    .durum-yazi,
    .durum .bag {
      font-size: 0.875rem;
    }

    .isaret {
      gap: 12px;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .geri,
    .hap,
    .durum .bag,
    .cubuk i,
    .isaret,
    .kutu,
    .kutu :global(svg),
    .malzeme-adi,
    .parca-isareti,
    .basla {
      transition: none;
    }

    .geri:active,
    .hap:active,
    .durum .bag:active,
    .isaret:active .kutu,
    .basla:active {
      transform: none;
    }

    .tamam .kutu :global(svg),
    .secili .parca-isareti :global(svg),
    .hazir-isareti {
      animation: none;
    }
  }
</style>

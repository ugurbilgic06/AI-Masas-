<script lang="ts">
  // Pişirme öncesi hazırlık (mise en place): malzemeler ve ekipman tezgâha, işaretlenir; şef burada seçilir.
  // İşaretlemek zorunlu değil. "Pişirmeye başla" dokunuşun içinde dersi açar (iOS sesi ancak böyle açılır).
  import { t } from "../dil/dil";
  import {
    dersBaslat,
    geri,
    hazirlik,
    hazirlikHepsi,
    hazirlikIsaretle,
    ilerlemeOku,
    ilerlemeSifirla,
    kayit,
    kisiOku,
    panelAc,
    servisMesaji,
    ui,
  } from "../cekirdek/uygulama.svelte";
  import { titres } from "../cekirdek/platform";
  import { miktarYaz, oran } from "../icerik/olcu";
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
    // Son malzeme de tezgâha konunca biraz daha belirgin bir titreşim.
    titres(hepsiHazir ? "basari" : "hafif");
  }

  function hepsi() {
    hazirlikHepsi(p.id, p.malzemeler.length, ekipman.length);
    titres("hafif");
  }

  function basla() {
    const il = ilerlemeOku(p.id);
    if (p.adimlar.length > 0 && p.adimlar.every((_, i) => il.tamam.includes(i))) ilerlemeSifirla(p);
    dersBaslat(p);
  }
</script>

<div class="ekran hazirlik">
  <header class="ust-cubuk">
    <button class="ikon-dugme geri" onclick={geri} aria-label={t("Geri")}><Simge ad="geri" /></button>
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
        <button class="hap" onclick={() => panelAc("sefSec")}>{t("Değiştir")}</button>
      </section>

      <div class={["durum", { tamam: hepsiHazir }]}>
        <div class="durum-ust">
          <span class="durum-yazi mono" aria-live="polite">
            {#if hepsiHazir}
              <Simge ad="tamam" boyut={17} kalinlik={2.4} />{t("Her şey tezgâhta")}
            {:else}
              {t("{0}/{1} hazır", hazir, toplam)}
            {/if}
          </span>
          <button class="bag" onclick={hepsi}>{hepsiHazir ? t("İşaretleri kaldır") : t("Hepsi hazır")}</button>
        </div>
        <div
          class="cubuk"
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={toplam}
          aria-valuenow={hazir}
          aria-label={t("Hazırlık")}
        >
          <i style:width="{toplam ? Math.round((hazir / toplam) * 100) : 0}%"></i>
        </div>
      </div>

      {#if p.malzemeler.length}
        <section class="bolum" aria-labelledby="hz-malzeme">
          <div class="bolum-basi">
            <h2 class="h3" id="hz-malzeme">{t("Malzemeler")}</h2>
            {#if p.kisi}
              <span class="etiket mono">{t("{0} kişilik", kisi)}</span>
            {/if}
          </div>
          <ul class="liste">
            {#each p.malzemeler as m, i}
              {const tamam = $derived(isaretli.m.includes(i))}
              {const miktar = $derived(miktarYaz(m, olcek))}
              <li class={{ tamam }}>
                <button class="isaret" role="checkbox" aria-checked={tamam} onclick={() => isaretle("m", i)}>
                  <span class="kutu" aria-hidden="true"><Simge ad="tamam" boyut={16} kalinlik={2.6} /></span>
                  <span class="metin">
                    <span class="ad">{m.ad}{#if miktar}<span class="miktar mono">{" · " + miktar}</span>{/if}</span>
                    {#if m.not}<small>{m.not}</small>{/if}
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
                <button class={["hap", { secili: tamam }]} role="checkbox" aria-checked={tamam} onclick={() => isaretle("e", i)}>
                  {#if tamam}<Simge ad="tamam" boyut={16} kalinlik={2.4} />{/if}
                  {parca}
                </button>
              </li>
            {/each}
          </ul>
        </section>
      {/if}

      {#if p.guvenlik?.length}
        <aside class="dikkat">
          <Simge ad="uyari" boyut={19} />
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
        <p class="servis" role="status">
          <Simge ad="uyari" boyut={18} />
          {servisMesaji()}
        </p>
      {/if}
      <button class="dugme basla" onclick={basla}>
        <Simge ad="sef" boyut={25} kalinlik={1.7} />
        {t("Pişirmeye başla")}
      </button>
      <p class="not">
        {hepsiHazir ? t("{0} seni bekliyor.", sef.ad) : t("İşaretlemek zorunlu değil; istediğin an başlayabilirsin.")}
      </p>
    </div>
  </footer>
</div>

<style>
  .hazirlik {
    display: flex;
    flex-direction: column;
    overflow: hidden;
  }

  .ust-cubuk {
    flex-shrink: 0;
  }

  .geri {
    margin-inline-start: -8px;
  }

  .bosluk {
    width: 44px;
  }

  .kaydir {
    flex: 1;
    min-height: 0;
    overflow-x: hidden;
    overflow-y: auto;
    overscroll-behavior-y: contain;
    -webkit-overflow-scrolling: touch;
    scrollbar-width: none;
  }

  .kaydir::-webkit-scrollbar {
    display: none;
  }

  .sayfa,
  .eylem-icerik {
    box-sizing: border-box;
    width: 100%;
    max-width: 640px;
    margin-inline: auto;
  }

  .sayfa {
    padding: 0 var(--kenar) 28px;
  }

  h1,
  h2,
  p {
    margin: 0;
  }

  .giris {
    padding: 2px 0 18px;
  }

  .giris h1 {
    overflow-wrap: anywhere;
  }

  .giris p {
    margin-top: 8px;
    color: var(--ikincil);
    font-size: 16px;
    line-height: 1.45;
  }

  .sef-karti {
    display: flex;
    align-items: center;
    gap: 14px;
    padding: 14px 14px 14px 16px;
    border: 1px solid var(--cizgi);
    border-radius: 19px;
    background: var(--beyaz);
  }

  .sef-karti .etiket {
    display: block;
    font-size: 12px;
  }

  .sef-karti b {
    display: block;
    font-family: var(--baslik);
    font-size: 21px;
    font-weight: 580;
    line-height: 1.15;
    letter-spacing: -0.02em;
  }

  .sef-karti small {
    margin-top: 1px;
  }

  .hap {
    display: inline-flex;
    flex: none;
    align-items: center;
    gap: 7px;
    min-height: 40px;
    padding: 0 15px;
    border: 1px solid var(--cizgi);
    border-radius: 999px;
    background: var(--beyaz);
    color: var(--murekkep);
    font-size: 14px;
    font-weight: 650;
    transition: background-color var(--hizli) var(--egri);
  }

  .hap:active {
    background: var(--keten);
  }

  .hap.secili {
    border-color: transparent;
    background: var(--basari-zemin);
    color: var(--basari);
  }

  .durum {
    margin-top: 22px;
  }

  .durum-ust {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
  }

  .durum-yazi {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    font-size: 15px;
    font-weight: 680;
  }

  .tamam .durum-yazi {
    color: var(--basari);
  }

  .cubuk {
    width: 100%;
    height: 8px;
    margin-top: 4px;
    overflow: hidden;
    border-radius: 99px;
    background: var(--keten);
  }

  .cubuk i {
    display: block;
    height: 100%;
    border-radius: 99px;
    background: var(--vurgu);
    transition: width var(--hizli) var(--egri);
  }

  .tamam .cubuk i {
    background: var(--basari);
  }

  .bolum {
    margin-top: 26px;
  }

  .bolum-basi {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: 12px;
  }

  .liste {
    margin: 8px 0 0;
    padding: 0;
    list-style: none;
  }

  .liste li {
    border-bottom: 1px solid var(--cizgi);
  }

  .isaret {
    display: flex;
    width: 100%;
    min-height: 56px;
    align-items: center;
    gap: 13px;
    padding: 10px 0;
    color: var(--murekkep);
    text-align: start;
    touch-action: manipulation;
  }

  .kutu {
    display: grid;
    width: 26px;
    height: 26px;
    flex: none;
    box-sizing: border-box;
    place-items: center;
    border: 1.6px solid var(--soluk);
    border-radius: 8px;
    background: var(--beyaz);
    color: var(--ters);
    transition:
      background-color var(--hizli) var(--egri),
      border-color var(--hizli) var(--egri);
  }

  .kutu :global(svg) {
    opacity: 0;
    transform: scale(0.75);
    transition:
      opacity var(--hizli) var(--egri),
      transform var(--hizli) var(--egri);
  }

  .tamam .kutu {
    border-color: var(--basari);
    background: var(--basari);
  }

  .tamam .kutu :global(svg) {
    opacity: 1;
    transform: scale(1);
  }

  .metin {
    display: flex;
    min-width: 0;
    flex-direction: column;
    gap: 2px;
  }

  .ad {
    font-size: 16px;
    font-weight: 620;
    line-height: 1.35;
    overflow-wrap: anywhere;
  }

  .miktar {
    color: var(--ikincil);
    font-weight: 520;
  }

  .metin small {
    color: var(--ikincil);
    font-size: 13px;
    line-height: 1.35;
    overflow-wrap: anywhere;
  }

  .tamam .ad {
    color: var(--ikincil);
    text-decoration: line-through;
    text-decoration-thickness: 1px;
  }

  .ekipmanlar {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    margin: 12px 0 0;
    padding: 0;
    list-style: none;
  }

  .dikkat {
    display: flex;
    align-items: flex-start;
    gap: 10px;
    margin-top: 26px;
    padding: 13px 15px;
    border-radius: 14px;
    background: var(--uyari-zemin);
    color: var(--murekkep);
  }

  .dikkat :global(svg) {
    flex: none;
    margin-top: 1px;
    color: var(--uyari);
  }

  .dikkat b {
    display: block;
    margin-bottom: 3px;
    font-size: 15px;
    font-weight: 700;
  }

  .dikkat p {
    font-size: 14px;
    line-height: 1.45;
  }

  .dikkat p + p {
    margin-top: 4px;
  }

  .eylemler {
    position: relative;
    z-index: 1;
    background: var(--beyaz);
  }

  .basla {
    min-height: 62px;
    font-size: 19px;
  }

  .not {
    max-width: 420px;
    margin: 9px auto 0;
    color: var(--ikincil);
    font-size: 13px;
    line-height: 1.4;
    text-align: center;
    text-wrap: balance;
  }

  .servis {
    display: flex;
    align-items: center;
    gap: 9px;
    margin-bottom: 10px;
    padding: 10px 13px;
    border-radius: 11px;
    background: var(--uyari-zemin);
    color: var(--uyari);
    font-size: 14px;
    font-weight: 540;
    line-height: 1.35;
  }

  .servis :global(svg) {
    flex-shrink: 0;
  }
</style>

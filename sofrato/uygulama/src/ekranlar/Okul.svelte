<!-- Şef okulu: karne, sıradaki ders ve üç bölümde dokuz teknik ders (tasarım: GPT-6.3 Astra, Claude denetimi). -->
<script lang="ts">
  import { t } from "../dil/dil";
  import { geri, kaydirmaYeri } from "../cekirdek/uygulama.svelte";
  import { dersAc, okulBolumleri, okulOzeti, type OkulDersi } from "../cekirdek/okul.svelte";
  import Simge from "../tasarim/bilesenler/Simge.svelte";
  import TarifGorsel from "../tasarim/bilesenler/TarifGorsel.svelte";
  import TarifSatiri from "../tasarim/bilesenler/TarifSatiri.svelte";
  import Ilerleme from "../tasarim/bilesenler/Ilerleme.svelte";
  import OkulKarnesi from "../tasarim/bilesenler/OkulKarnesi.svelte";

  let ozet = $derived(okulOzeti());
  let bolumler = $derived(okulBolumleri());

  const dersNo = (no: number) => String(no).padStart(2, "0");
</script>

{#snippet siradakiDers(d: OkulDersi)}
  <section class="siradaki grup" aria-labelledby="siradaki-baslik">
    <p class="etiket siradaki-etiket">{t("Sıradaki ders")}</p>

    <div class="ders-gorseli" style:--tarif={d.tarif.renk || "var(--vurgu)"} aria-hidden="true">
      <TarifGorsel tarif={d.tarif} />
    </div>

    <div class="ders-icerigi">
      <p class="mono ders-no">{t("Ders {0}", dersNo(d.no))}</p>
      <h2 class="h3" id="siradaki-baslik">{d.tarif.baslik}</h2>

      {#if d.tarif.alt}
        <p class="ders-aciklamasi">{d.tarif.alt}</p>
      {/if}

      <div class="ders-bilgisi">
        {#if d.tarif.sure_dk}
          <span class="sure">
            <span class="simge" aria-hidden="true"><Simge ad="saat" boyut={17} /></span>
            {t("{0} dk", d.tarif.sure_dk)}
          </span>
        {/if}
        {#if d.tarif.sure_dk && d.tarif.seviye}
          <span aria-hidden="true">·</span>
        {/if}
        {#if d.tarif.seviye}
          <span>{t(d.tarif.seviye)}</span>
        {/if}
      </div>

      {#if d.durum === "yarim"}
        <div class="ders-ilerlemesi">
          <span class="adim-sayisi">{t("{0}/{1} adım", d.tamam.length, d.toplam)}</span>
          <Ilerleme toplam={d.toplam} tamam={d.tamam} />
        </div>
      {/if}

      <button class="dugme" type="button" onclick={() => dersAc(d)}>
        {d.durum === "yarim" ? t("Derse devam et") : t("Derse başla")}
      </button>
    </div>
  </section>
{/snippet}

<div class="ekran okul-ekrani" {@attach kaydirmaYeri("okul")}>
  <div class="sayfa">
    <header class="ust-cubuk">
      <button class="ikon-dugme" type="button" aria-label={t("Geri")} onclick={() => geri()}>
        <Simge ad="geri" />
      </button>
    </header>

    <main>
      <div class="giris">
        <span class="simge okul-simgesi" aria-hidden="true"><Simge ad="sef" boyut={30} /></span>
        <h1 class="h1">{t("Şef okulu")}</h1>
        <p>{t("Kısa teknik dersler. Şef ellerine bakar, tutuşunu ve hızını yerinde düzeltir.")}</p>
      </div>

      <OkulKarnesi {ozet} />

      {#if ozet.siradaki}
        {@render siradakiDers(ozet.siradaki)}
      {:else}
        <section class="mezuniyet grup" aria-labelledby="mezuniyet-baslik">
          <span class="simge mezuniyet-simgesi" aria-hidden="true"><Simge ad="rozet" boyut={32} /></span>
          <div>
            <h2 class="h3" id="mezuniyet-baslik">{t("Bütün dersleri bitirdin.")}</h2>
            <p>{t("İstediğin dersi yeniden alabilirsin; şef her seferinde yeni bir ayrıntıya bakar.")}</p>
          </div>
        </section>
      {/if}

      {#each bolumler as bolum (bolum.id)}
        <section class="bolum" aria-labelledby={`bolum-${bolum.id}`}>
          <h2 class="h2" id={`bolum-${bolum.id}`}>{bolum.ad}</h2>
          <p class="bolum-aciklamasi">{bolum.alt}</p>

          <ol class="dersler grup">
            {#each bolum.dersler as d (d.tarif.id)}
              {const guncel = $derived(ozet.siradaki?.tarif.id === d.tarif.id)}
              <li class={["ders-satiri", { guncel }]} aria-current={guncel ? "step" : undefined}>
                <TarifSatiri tarif={d.tarif} boyut={64} ac={() => dersAc(d)}>
                  {#snippet bilgi()}
                    <span class="satir-bilgisi">
                      <span class="satir-meta">
                        <span class="mono ders-no">{t("Ders {0}", dersNo(d.no))}</span>
                        {#if d.tarif.sure_dk}
                          <span aria-hidden="true">·</span>
                          <span>{t("{0} dk", d.tarif.sure_dk)}</span>
                        {/if}
                      </span>

                      {#if d.durum === "bitti"}
                        <span class="durum bitti">
                          <span class="simge" aria-hidden="true"><Simge ad="tamam" boyut={15} kalinlik={2.3} /></span>
                          {t("Bitti")}
                        </span>
                      {:else if d.durum === "yarim"}
                        <span class="durum yarim">{t("{0}/{1} adım", d.tamam.length, d.toplam)}</span>
                      {/if}
                    </span>
                  {/snippet}

                  {#snippet sag()}
                    <span class="simge satir-oku" aria-hidden="true"><Simge ad="sag" boyut={19} /></span>
                  {/snippet}
                </TarifSatiri>
              </li>
            {/each}
          </ol>
        </section>
      {/each}

      <footer class="not">
        <span class="simge" aria-hidden="true"><Simge ad="kamera" boyut={19} /></span>
        <p>{t("Dersler canlı şef sürenden düşer. Şef ellerini görebilsin diye telefonu tezgâhın karşısına yasla.")}</p>
      </footer>
    </main>
  </div>
</div>

<style>
  .sayfa {
    box-sizing: border-box;
    inline-size: 100%;
    max-inline-size: 640px;
    margin-inline: auto;
    padding-block-end: calc(var(--alt) + 32px);
    font-family: var(--govde);
    overflow-wrap: anywhere;
  }

  main {
    min-inline-size: 0;
    padding-inline: var(--kenar);
  }

  h1,
  h2,
  p,
  ol {
    margin: 0;
  }

  .simge {
    display: inline-flex;
    flex: none;
    align-items: center;
    justify-content: center;
  }

  .giris {
    margin-block: 4px 22px;
  }

  .okul-simgesi {
    display: flex;
    inline-size: fit-content;
    margin-block-end: 9px;
    color: var(--vurgu-yazi);
  }

  .giris p,
  .bolum-aciklamasi,
  .ders-aciklamasi,
  .mezuniyet p {
    color: var(--ikincil);
    line-height: 1.5;
  }

  .giris p {
    max-inline-size: 48ch;
    margin-block-start: 10px;
    font-size: 17px;
  }

  .siradaki,
  .mezuniyet {
    min-inline-size: 0;
    margin-block-start: 20px;
  }

  .siradaki {
    padding: 14px;
  }

  .siradaki-etiket {
    margin-block: 2px 12px;
    margin-inline: 2px;
  }

  .ders-gorseli {
    position: relative;
    inline-size: 100%;
    aspect-ratio: 16 / 10;
    overflow: hidden;
    border-radius: 16px;
    background: var(--tarif);
  }

  .ders-icerigi {
    min-inline-size: 0;
    padding-inline: 2px;
    padding-block: 16px 2px;
  }

  .ders-no {
    color: var(--vurgu-yazi);
    font-size: 13px;
    font-weight: 720;
    line-height: 1.4;
  }

  .ders-icerigi h2 {
    margin-block-start: 5px;
  }

  .ders-aciklamasi {
    margin-block-start: 7px;
    font-size: 15px;
  }

  .ders-bilgisi,
  .sure,
  .satir-meta,
  .durum {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    min-inline-size: 0;
  }

  .ders-bilgisi {
    gap: 4px 9px;
    margin-block-start: 12px;
    color: var(--ikincil);
    font-size: 14px;
    font-weight: 560;
  }

  .sure {
    gap: 5px;
  }

  .ders-ilerlemesi {
    display: grid;
    gap: 7px;
    margin-block-start: 15px;
    min-inline-size: 0;
  }

  .adim-sayisi {
    color: var(--vurgu-yazi);
    font-size: 13px;
    font-weight: 660;
  }

  .ders-icerigi .dugme {
    margin-block-start: 18px;
    padding-block: 12px;
    white-space: normal;
    overflow-wrap: anywhere;
  }

  .mezuniyet {
    display: flex;
    align-items: flex-start;
    gap: 14px;
    padding: 20px;
  }

  .mezuniyet > div {
    min-inline-size: 0;
  }

  .mezuniyet-simgesi {
    color: var(--basari);
  }

  .mezuniyet p {
    margin-block-start: 7px;
    font-size: 15px;
  }

  .bolum {
    min-inline-size: 0;
    margin-block-start: 34px;
  }

  .bolum-aciklamasi {
    margin-block: 6px 15px;
    font-size: 15px;
  }

  .dersler {
    padding: 0;
    overflow: hidden;
    list-style: none;
  }

  .ders-satiri {
    position: relative;
    min-inline-size: 0;
    min-block-size: 44px;
    padding-inline: 12px;
  }

  .ders-satiri + .ders-satiri {
    border-block-start: 1px solid var(--cizgi);
  }

  .ders-satiri.guncel {
    background: var(--vurgu-zemin);
  }

  .ders-satiri.guncel::before {
    position: absolute;
    z-index: 1;
    inset-block: 12px;
    inset-inline-start: 0;
    inline-size: 3px;
    border-radius: 3px;
    background: var(--vurgu);
    pointer-events: none;
    content: "";
  }

  .satir-bilgisi {
    display: grid;
    min-inline-size: 0;
    gap: 3px;
    white-space: normal;
    overflow-wrap: anywhere;
    line-height: 1.4;
  }

  .satir-meta {
    gap: 2px 5px;
    color: var(--ikincil);
    font-size: 13px;
  }

  .durum {
    gap: 4px;
    font-size: 13px;
    font-weight: 660;
  }

  .bitti {
    color: var(--basari);
  }

  .yarim {
    color: var(--vurgu-yazi);
  }

  .satir-oku {
    color: var(--ikincil);
  }

  .not {
    display: flex;
    align-items: flex-start;
    gap: 10px;
    margin-block-start: 26px;
    padding-block-start: 18px;
    border-block-start: 1px solid var(--cizgi);
    color: var(--ikincil);
    font-size: 13px;
    line-height: 1.55;
  }

  .not p {
    min-inline-size: 0;
  }
</style>

<script lang="ts">
  import { t } from "../dil/dil";
  // Abonelik: mevcut planın yönetimi ya da mağazadaki planlar; ikisinin altında tek seferlik ek dakika paketleri.
  import Simge from "../tasarim/bilesenler/Simge.svelte";
  import SefYuzu from "../tasarim/bilesenler/SefYuzu.svelte";
  import { sefBul } from "../icerik/sefler";
  import Teklif from "../tasarim/bilesenler/Teklif.svelte";
  import { kayit, abonelikYonet, aboneMi, durum, ekDkKalan, ekSatisMumkun, geri, planAdi, satisMumkun, tabanDkKalan } from "../cekirdek/uygulama.svelte";
  import { tarihYaz } from "../cekirdek/yardimci";

  // Plan dakikası ek dakikadan ayrı gösterilir: biri ay başında yenilenir, diğerinin süresi dolmaz.
  const dk = $derived(tabanDkKalan());
  const ekDk = $derived(ekDkKalan());
</script>

{#snippet ekBakiye()}
  {#if ekDk > 0}
    <p class="ek-bakiye"><Simge ad="saat" boyut={18} /><span>{t("Ek dakikan: {0} dk. Süresi dolmaz.", ekDk)}</span></p>
  {/if}
{/snippet}

<div class="ekran abonelik">
  <header class="ust-cubuk sayfa-cubugu">
    <button class="ikon-dugme geri" onclick={geri} aria-label={t("Geri")}>
      <Simge ad="geri" />
    </button>
    <span class="sayfa-adi">{t("Abonelik")}</span>
  </header>

  <div class="icerik">
    <section class="bas">
      <SefYuzu sef={sefBul(kayit.ayar.sef)} kemer boyut={48} />
      <h1 class="h1">{t("Şefin her ay mutfağında.")}</h1>
      <p>{t("Şef tencerene bakar, sesle adım adım anlatır, zamanı tutar. Dakikaların her abonelik ayının başında yenilenir.")}</p>
    </section>

    {#if aboneMi()}
      <section class="plan">
        <div class="plan-bas">
          <span class="etiket">{t("{0} aboneliği", planAdi(durum.plan))}</span>
          <span class="plan-ikon" aria-hidden="true"><Simge ad="sef" boyut={23} /></span>
        </div>
        <b class="kalan">{dk ?? "—"} <span>{t("dk")}</span></b>
        <small>{t("Bu ay kalan canlı şef süren.")}{durum.yenilenme ? " " + t("{0} günü yenilenir.", tarihYaz(durum.yenilenme)) : ""}</small>
        {@render ekBakiye()}
        <button class="dugme ikincil" onclick={abonelikYonet}> {t("Aboneliği yönet ya da iptal et")}<Simge ad="disari" boyut={18} />
        </button>
      </section>
      {#if ekSatisMumkun()}
        <div class="teklif-yer ek">
          <Teklif tur="ek" baslik={t("Ek dakika")} aciklama={t("Aylık süren bitince ek dakikayla devam edersin.")} />
        </div>
      {/if}
    {:else}
      <ul class="faydalar">
        <li>
          <span aria-hidden="true"><Simge ad="sef" boyut={20} /></span> {t("Kamerayla bakan canlı şef")} </li>
        <li>
          <span aria-hidden="true"><Simge ad="zamanlayici" boyut={20} /></span> {t("Bekleme ve zamanlayıcıları şef tutar")} </li>
        <li>
          <span aria-hidden="true"><Simge ad="yakin" boyut={20} /></span> {t("Kıvamı yakından kontrol eder")} </li>
      </ul>

      {#if satisMumkun()}
        <div class="teklif-yer">
          <Teklif baslik={t("Plan seç")} />
        </div>
        {#if ekSatisMumkun()}
          <div class="teklif-yer ek">
            <Teklif tur="ek" baslik={t("Ek dakika")} aciklama={t("Abonelik istemiyorsan tek seferlik dakika alabilirsin.")} />
            {@render ekBakiye()}
          </div>
        {/if}
      {:else}
        <div class="bilgi" role="status">
          <span aria-hidden="true"><Simge ad="uyari" boyut={21} /></span>
          <p>{t("Abonelik şu an bu cihazda açılamıyor. Biraz sonra tekrar dene.")}</p>
        </div>
      {/if}
    {/if}
  </div>
</div>

<style>
  .abonelik {
    width: 100%;
    max-width: 600px;
    margin-inline: auto;
    box-sizing: border-box;
    background: var(--kagit);
    overscroll-behavior: contain;
  }

  .icerik {
    padding: 20px var(--kenar) calc(30px + var(--alt));
    overflow-wrap: anywhere;
  }

  .bas {
    display: grid;
    grid-template-columns: auto minmax(0, 1fr);
    gap: 4px 12px;
    padding: 15px;
    border-radius: 18px;
    background: var(--sef-satiri);
  }
  .bas :global(.yuz) { grid-row: span 2; block-size: 55px; }
  .bas h1 { font: 770 17px/1.3 var(--govde); letter-spacing: -.18px; text-wrap: pretty; }
  .bas p { font-size: 15px; line-height: 1.42; }

  .faydalar {
    display: grid;
    gap: 10px;
    margin: 22px 0 24px;
    padding: 0;
    list-style: none;
  }

  .faydalar li {
    display: flex;
    align-items: center;
    gap: 12px;
    font-size: 15px;
    font-weight: 610;
    line-height: 1.35;
  }

  .faydalar li span,
  .plan-ikon {
    display: grid;
    flex: none;
    place-items: center;
    width: 34px;
    height: 34px;
    border-radius: 50%;
    background: var(--vurgu-zemin);
    color: var(--vurgu-yazi);
  }

  .teklif-yer {
    padding-top: 23px;
    border-top: 1px solid var(--cizgi);
  }

  .teklif-yer.ek {
    margin-top: 30px;
  }

  .ek-bakiye {
    display: flex;
    align-items: center;
    gap: 9px;
    margin: 14px 0 0;
    color: var(--murekkep);
    font-size: 15px;
    font-weight: 610;
    line-height: 1.4;
  }

  .ek-bakiye :global(svg) {
    flex: none;
    color: var(--vurgu-yazi);
  }

  .plan {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    margin-top: 26px;
    padding: 20px;
    border: 1px solid var(--cizgi);
    border-radius: 22px;
    background: var(--beyaz);
  }

  .plan-bas {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 16px;
    width: 100%;
  }

  .plan-bas .etiket {
    color: var(--vurgu-yazi);
    font-size: 15px;
  }

  .plan-ikon {
    width: 40px;
    height: 40px;
  }

  .kalan {
    display: block;
    margin: 10px 0 8px;
    font-family: var(--baslik);
    font-size: clamp(52px, calc(var(--en) * .14), 72px);
    font-weight: 540;
    line-height: 1;
    letter-spacing: -0.055em;
    font-variant-numeric: tabular-nums;
  }

  .kalan span {
    font-size: 0.5em;
    font-weight: 480;
    letter-spacing: -0.025em;
  }

  .plan small {
    color: var(--ikincil);
    font-size: 15px;
    line-height: 1.5;
  }

  .plan .dugme {
    min-height: 52px;
    height: auto;
    margin-top: 23px;
    padding: 13px 12px;
    gap: 9px;
    font-size: 15px;
    line-height: 1.35;
    white-space: normal;
  }

  .plan .dugme :global(svg) {
    flex: none;
  }

  .bilgi {
    display: flex;
    align-items: flex-start;
    gap: 12px;
    padding: 17px;
    border-radius: 18px;
    background: var(--uyari-zemin);
    color: var(--uyari);
  }

  .bilgi span {
    display: flex;
    flex: none;
    margin-top: 1px;
  }

  .bilgi p {
    margin: 0;
    font-size: 15px;
    line-height: 1.5;
  }

  @media (max-height: 700px) {
    .icerik {
      padding-top: 7px;
    }

    .faydalar {
      gap: 8px;
      margin-block: 18px 20px;
    }

    .teklif-yer {
      padding-top: 19px;
    }
  }
</style>

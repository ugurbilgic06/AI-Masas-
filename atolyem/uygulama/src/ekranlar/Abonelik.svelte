<script lang="ts">
  import { t } from "../cekirdek/dil";
  // Abonelik: planı olanlara kalan süre ve yönetim, olmayanlara teklif. Satış açıksa ek dakika paketleri de burada.
  import Simge from "../tasarim/bilesenler/Simge.svelte";
  import Teklif from "../tasarim/bilesenler/Teklif.svelte";
  import { abonelikYonet, aboneMi, durum, ekDkKalan, ekSatisMumkun, geri, planAdi, satisMumkun } from "../cekirdek/uygulama.svelte";
  import { tarihYaz } from "../cekirdek/yardimci";

  // Plan dakikası ek dakikadan ayrı gösterilir (kalan_sn ikisinin toplamı).
  const dk = $derived(Math.max(0, Math.floor((durum.taban_kalan_sn ?? durum.kalan_sn ?? 0) / 60)));
</script>

<div class="ekran abonelik">
  <header class="ust-cubuk">
    <button class="ikon-dugme geri" onclick={geri} aria-label={t("Geri")}><Simge ad="geri" /></button>
    <span class="etiket">{t("Abonelik")}</span>
  </header>

  <section class="bas">
    <h1 class="h1">{t("Hocanla her ay çalış.")}</h1>
    <p>{t("Canlı derste hoca işine bakar, sesle adım adım anlatır. Dakikaların her abonelik ayının başında yenilenir.")}</p>
  </section>

  {#if aboneMi()}
    <section class="plan">
      <span class="etiket">{t("{plan} aboneliği", { plan: planAdi(durum.plan) })}</span>
      <b class="h2">{t("{n} dk", { n: dk })}</b>
      <small>{t("Bu ay kalan canlı ders süren.")}{durum.yenilenme ? ` ${t("{tarih} günü yenilenir.", { tarih: tarihYaz(durum.yenilenme) })}` : ""}</small>
      {#if ekDkKalan() > 0}<small class="ek-bakiye"><b class="mono">+{t("{n} dk", { n: ekDkKalan() })}</b> {t("ek dakika, süresi dolmaz.")}</small>{/if}
      <button class="dugme ikincil orta" onclick={abonelikYonet}>{t("Aboneliği yönet ya da iptal et")}</button>
    </section>
    {#if ekSatisMumkun()}
      <div class="teklif-yer">
        <Teklif tur="ek" baslik={t("Ek dakika")} aciklama={t("Aylık süren bitince ek dakikayla devam edersin.")} />
      </div>
    {/if}
  {:else if satisMumkun()}
    <div class="teklif-yer">
      <Teklif baslik={t("Plan seç")} />
      {#if ekSatisMumkun()}
        <div class="ek-yer">
          {#if ekDkKalan() > 0}<p class="ek-bakiye"><b class="mono">{t("{n} dk", { n: ekDkKalan() })}</b> {t("ek dakikan var, süresi dolmaz.")}</p>{/if}
          <Teklif tur="ek" baslik={t("Ya da tek seferlik ek dakika")} aciklama={t("Abonelik istemiyorsan dakika al.")} />
        </div>
      {/if}
    </div>
  {:else}
    <p class="bilgi">{t("Abonelik şu an bu cihazda açılamıyor. Biraz sonra tekrar dene.")}</p>
  {/if}
</div>

<style>
  .geri {
    margin-left: -11px;
  }

  .bas {
    padding: 13px var(--kenar) 0;
  }

  .bas .h1 {
    font-size: clamp(38px, 11.3vw, 48px);
    font-stretch: 73%;
  }

  .bas p {
    margin-top: 12px;
    color: var(--ikincil);
    font-size: 16.5px;
    line-height: 1.47;
  }

  .plan {
    display: flex;
    flex-direction: column;
    gap: 7px;
    margin: 25px var(--kenar) 0;
    padding: 18px 0 calc(24px + var(--alt));
    border-top: 1px solid var(--murekkep);
  }

  .plan .h2 {
    margin: 1px 0;
    font-size: clamp(42px, 12vw, 54px);
    font-weight: 760;
    font-stretch: 76%;
    font-variant-numeric: tabular-nums;
    line-height: 1;
    letter-spacing: -0.025em;
  }

  .plan small {
    color: var(--ikincil);
    font-size: 15px;
    line-height: 1.45;
  }

  .plan .dugme {
    margin-top: 17px;
  }

  .teklif-yer {
    flex: 1;
    margin-top: 24px;
    padding: 21px var(--kenar) calc(24px + var(--alt));
    border-top: 1px solid var(--cizgi);
    background: var(--beyaz);
  }

  .ek-bakiye {
    color: var(--ikincil);
    font-size: 15px;
    line-height: 1.45;
  }

  .ek-bakiye b {
    color: var(--murekkep);
    font-size: 14px;
    font-weight: 650;
    word-spacing: -0.22em;
  }

  .ek-yer {
    margin-top: 26px;
    padding-top: 22px;
    border-top: 1px solid var(--murekkep);
  }

  p.ek-bakiye {
    margin-bottom: 12px;
  }

  .bilgi {
    margin: 24px var(--kenar) calc(24px + var(--alt));
    padding-top: 16px;
    border-top: 1px solid var(--cizgi);
    color: var(--ikincil);
    font-size: 16px;
    line-height: 1.5;
  }
</style>

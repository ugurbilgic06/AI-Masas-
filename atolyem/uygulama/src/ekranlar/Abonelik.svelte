<script lang="ts">
  import { t } from "../cekirdek/dil";
  // Abonelik: planı olanlara kalan süre ve yönetim, olmayanlara teklif. Satış açıksa ek dakika paketleri de burada.
  import civciv from "../varliklar/kesim/amigurumi-civciv.webp";
  import Simge from "../tasarim/bilesenler/Simge.svelte";
  import Teklif from "../tasarim/bilesenler/Teklif.svelte";
  import { abonelikYonet, aboneMi, durum, ekDkKalan, ekSatisMumkun, geri, planAdi, satisMumkun } from "../cekirdek/uygulama.svelte";
  import { tarihYaz } from "../cekirdek/yardimci";

  // Plan dakikası ek dakikadan ayrı gösterilir (kalan_sn ikisinin toplamı).
  const dk = $derived(Math.max(0, Math.floor((durum.taban_kalan_sn ?? durum.kalan_sn ?? 0) / 60)));
</script>

<div class="ekran abonelik">
  <header>
    <h1>{t("Hocanla her ay çalış.")}</h1>
    <div class="sahne" aria-hidden="true">
      <i></i>
      <img src={civciv} alt="" />
    </div>
    <button class="ikon-dugme" onclick={geri} aria-label={t("Kapat")}><Simge ad="kapat" boyut={23} kalinlik={2} /></button>
  </header>
  <p class="giris">{t("Canlı derste hoca işine bakar, sesle adım adım anlatır. Dakikaların her abonelik ayının başında yenilenir.")}</p>

  {#if aboneMi()}
    <section class="bakiye">
      <span class="etiket">{t("{plan} aboneliği", { plan: planAdi(durum.plan) })}</span>
      <b class="h2">{t("{n} dk", { n: dk })}</b>
      <small>{t("Bu ay kalan canlı ders süren.")}{durum.yenilenme ? ` ${t("{tarih} günü yenilenir.", { tarih: tarihYaz(durum.yenilenme) })}` : ""}</small>
      {#if ekDkKalan() > 0}<small class="ek-bakiye"><b class="mono">+{t("{n} dk", { n: ekDkKalan() })}</b> {t("ek dakika, süresi dolmaz.")}</small>{/if}
      <button class="dugme ikincil" onclick={abonelikYonet}>{t("Aboneliği yönet ya da iptal et")}</button>
    </section>
    {#if ekSatisMumkun()}
      <Teklif tur="ek" baslik={t("Ek dakika")} aciklama={t("Aylık süren bitince ek dakikayla devam edersin.")} />
    {/if}
  {:else if satisMumkun()}
    <Teklif vazgec={geri} />
    {#if ekSatisMumkun()}
      <div class="ek-yer">
        {#if ekDkKalan() > 0}<p class="ek-bakiye"><b class="mono">{t("{n} dk", { n: ekDkKalan() })}</b> {t("ek dakikan var, süresi dolmaz.")}</p>{/if}
        <Teklif tur="ek" baslik={t("Ya da tek seferlik ek dakika")} aciklama={t("Abonelik istemiyorsan dakika al.")} />
      </div>
    {/if}
    <p class="dipnot">{t("Abonelik zorunlu değil: projeler ve adımlar aboneliksiz açık.")}</p>
  {:else}
    <p class="bilgi">{t("Abonelik şu an bu cihazda açılamıyor. Biraz sonra tekrar dene.")}</p>
  {/if}
</div>

<style>
  .abonelik {
    --pay: max(14px, min(4.62vw, 18px), (100vw - var(--sol) - var(--sag) - 510px) / 2);
    padding-inline: calc(var(--sol) + var(--pay)) calc(var(--sag) + var(--pay));
    padding-bottom: max(16px, var(--alt));
  }

  header {
    position: relative;
    display: grid;
    grid-template-columns: minmax(0, 1fr) clamp(117px, 36vw, 155px);
    align-items: center;
    min-height: clamp(108px, 33.08vw, 138px);
    isolation: isolate;
  }

  h1 {
    padding: 10px 0 23px 2px;
    font-size: clamp(32px, 10.25vw, 40px);
    line-height: 1.075;
    letter-spacing: -.025em;
    max-width: 5.33em;
  }

  :global(html:lang(en)) h1 { max-width: none; font-size: clamp(24px, 7.35vw, 34px); }

  .sahne {
    position: relative;
    z-index: -1;
    width: 84.5%;
    right: 3.5%;
    aspect-ratio: 1;
  }

  .sahne::before {
    content: "";
    position: absolute;
    inset: 0;
    filter: blur(1px);
    background: var(--civciv-disk);
    border-radius: 50%;
    box-shadow: var(--civciv-hale);
    mask-image: var(--civciv-maske);
    -webkit-mask-image: var(--civciv-maske);
  }

  header::before {
    content: "";
    position: absolute;
    z-index: -2;
    right: 0;
    width: 49%;
    height: 100%;
    background: var(--civciv-isik);
  }

  .sahne img {
    position: absolute;
    inset: 0 0 0 4%;
    width: 94%;
    rotate: -5deg;
    filter: drop-shadow(4px 7px 5px var(--urun-golge));
  }

  .sahne i {
    position: absolute;
    inset: 80% -15% -5% -12%;
    background: var(--civciv-yansima);
    filter: blur(1.5px);
  }

  .sahne i::after {
    content: "";
    position: absolute;
    inset: 37% 24% 33%;
    border-radius: 50%;
    background: var(--civciv-golge);
    filter: blur(3px);
  }

  .ikon-dugme {
    position: absolute;
    top: 0;
    right: -8px;
    width: 48px;
    height: 48px;
    background: none;
    box-shadow: none;
    isolation: isolate;
  }

  .ikon-dugme::before {
    content: "";
    position: absolute;
    z-index: -1;
    inset: 5px;
    border-radius: 50%;
    background: var(--alan);
    border: 1px solid var(--cizgi);
  }

  .giris {
    margin: 0 3px 16px;
    font-size: clamp(15px, 4.36vw, 17px);
    line-height: 1.353;
    letter-spacing: -.32px;
    color: var(--plan-giris);
    text-wrap: balance;
  }

  .bakiye {
    display: grid;
    gap: 7px;
    margin-bottom: 24px;
    padding: 18px;
    border-radius: 24px;
    background: var(--plan-secili);
  }

  .bakiye .h2 {
    color: var(--uyari);
    font-size: clamp(40px, 12vw, 54px);
    font-variant-numeric: tabular-nums;
  }

  .bakiye .dugme { margin-top: 10px; font-size: 16px; }
  .bakiye small, .ek-bakiye, .bilgi { color: var(--ikincil); font-size: 15px; }
  .ek-bakiye b { color: var(--murekkep); }
  .ek-yer { margin-top: 24px; }
  p.ek-bakiye { margin-bottom: 12px; }

  @media (prefers-reduced-motion: no-preference) {
    .sahne img { transform-origin: 50% 94%; animation: minik-sicrayis .42s ease-in-out; }
  }
</style>

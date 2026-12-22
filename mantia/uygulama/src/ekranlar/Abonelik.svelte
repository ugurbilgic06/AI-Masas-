<script lang="ts">
  // Abonelik: ücretsiz ile Plus ve Pro'nun karşılaştırması, mağazadaki planlar (Teklif) ya da mevcut planın
  // yönetimi. FTC dersleri Teklif'te: fiyat ve yenilenme düğmenin yanında, iptal tek dokunuşla mağazada.
  // Pennsylvania ve Baltimore'da ücretli bölüm kapalıdır; orada yalnız açıklama gösterilir.
  import { t } from "../dil/dil";
  import { abonelikYonet, aboneMi, durum, geri, panelAc, planAdi, satisMumkun, ucretliKapali } from "../cekirdek/uygulama.svelte";
  import { tarihYaz } from "../cekirdek/yardimci";
  import Simge from "../tasarim/bilesenler/Simge.svelte";
  import Teklif from "../tasarim/bilesenler/Teklif.svelte";
  import Yildizlar from "../tasarim/bilesenler/Yildizlar.svelte";

  const plusDk = $derived(durum.planlar?.plus_dk ?? 20);
  const proDk = $derived(durum.planlar?.pro_dk ?? 60);
  const kalanDk = $derived(Math.max(0, Math.floor((durum.kalan_sn ?? 0) / 60)));
  const denemeDk = $derived(Math.max(1, Math.round((durum.hak_sn ?? 180) / 60)));

  const satirlar = $derived([
    { ad: t("Live readings with your guide"), ucretsiz: t("{0} min to try", denemeDk), plus: t("{0} min a month", plusDk), pro: t("{0} min a month", proDk) },
    { ad: t("Daily reading"), ucretsiz: t("By sign"), plus: t("Personal"), pro: t("Personal") },
    { ad: t("Compatibility"), ucretsiz: t("Basics"), plus: t("Full readings"), pro: t("Full readings") },
    { ad: t("Western, Vedic and Chinese charts"), ucretsiz: "✓", plus: "✓", pro: "✓" },
    { ad: t("Star map and journal"), ucretsiz: "✓", plus: "✓", pro: "✓" },
  ]);
</script>

<div class="ekran abonelik">
  <header class="ust-cubuk">
    <button class="ikon-dugme" aria-label={t("Close")} onclick={geri}><Simge ad="kapat" /></button>
    <span class="ust-baslik">{aboneMi() ? planAdi(durum.plan) : t("Mantia Plus")}</span>
    <span class="ikon-dugme" aria-hidden="true"></span>
  </header>

  <div class="sahne">
    <Yildizlar adet={70} tohum={7} />
    <div class="sahne-icerik icerik">
      <p class="ust-yazi">{t("Your guide, every month")}</p>
      <h1 class="h1">{aboneMi() ? t("Thanks for being here.") : t("See more of your sky.")}</h1>
    </div>
  </div>

  <div class="icerik govde">
    {#if aboneMi()}
      <section class="plan yuzey">
        <span class="ust-yazi">{planAdi(durum.plan)}</span>
        <b class="kalan">{kalanDk} <span>{t("min")}</span></b>
        {#if durum.inceleme}
          <small>{t("Review access · {0} min left today", kalanDk)}</small>
        {:else}
          <small>{t("Live reading time left.")}{durum.yenilenme ? " " + t("Renews on {0}.", tarihYaz(durum.yenilenme)) : ""}</small>
          <div class="plan-eylem">
            {#if satisMumkun()}<button class="dugme" onclick={() => panelAc("dakika")}><Simge ad="arti" boyut={18} />{t("Add minutes")}</button>{/if}
            <button class="dugme ikincil" onclick={abonelikYonet}>{t("Manage or cancel")}<Simge ad="disari" boyut={17} /></button>
          </div>
        {/if}
      </section>
    {:else}
      <ul class="faydalar">
        <li><span class="glif" aria-hidden="true"><Simge ad="kamera" boyut={18} /></span><span class="dolgu"><b>{t("Live readings by camera and voice")}</b><small>{t("Your guide reads your cup, cards or coins with you, knowing your chart.")}</small></span></li>
        <li><span class="glif" aria-hidden="true"><Simge ad="bugun" boyut={18} /></span><span class="dolgu"><b>{t("A daily reading written for you")}</b><small>{t("From your own chart and today's transits, not just your Sun sign.")}</small></span></li>
        <li><span class="glif" aria-hidden="true"><Simge ad="uyum" boyut={18} /></span><span class="dolgu"><b>{t("Full compatibility readings")}</b><small>{t("For your partner, a crush, friends and family.")}</small></span></li>
      </ul>
    {/if}

    {#if !aboneMi()}
      {#if ucretliKapali()}
        <p class="bilgi yuzey" role="status"><Simge ad="bilgi" boyut={20} />{t("Paid readings aren't available where you are. Your charts, daily horoscope, star map and journal stay free.")}</p>
      {:else if satisMumkun()}
        <div class="teklif-yer"><Teklif baslik={t("Choose your plan")} /></div>
      {:else}
        <p class="bilgi yuzey" role="status"><Simge ad="uyari" boyut={20} />{t("Plans can't be opened on this device right now. Please try again later.")}</p>
      {/if}
    {/if}

    <section class="bolum" aria-labelledby="karsilastir-baslik">
      <h2 class="ust-yazi karsilastir-baslik" id="karsilastir-baslik">{t("What each plan includes")}</h2>
      <table class="karsilastir">
        <thead>
          <tr><th scope="col"><span class="gizli">{t("Feature")}</span></th><th scope="col">{t("Free")}</th><th scope="col">{t("Plus")}</th><th scope="col">{t("Pro")}</th></tr>
        </thead>
        <tbody>
          {#each satirlar as s (s.ad)}
            <tr><th scope="row">{s.ad}</th><td>{s.ucretsiz}</td><td>{s.plus}</td><td>{s.pro}</td></tr>
          {/each}
        </tbody>
      </table>
    </section>

    <p class="eglence-notu">{t("Readings are for reflection and entertainment, not advice. Your guide is an AI.")}</p>
  </div>
</div>

<style>
.sahne {
  position: relative;
  isolation: isolate;
  margin: 0 calc(-1 * var(--sag)) 0 calc(-1 * var(--sol));
  overflow: hidden;
  padding: 1.25rem var(--sag) 1.375rem var(--sol);
  background: var(--gok-sahne);
  color: var(--gok-yazi);
}

.sahne::after {
  position: absolute;
  z-index: -1;
  inset-block-start: 30%;
  inset-inline-end: -4rem;
  width: 13rem;
  height: 13rem;
  border: 1px solid var(--gok-ince);
  border-radius: 50%;
  content: "";
}

.sahne-icerik {
  position: relative;
}

.sahne .ust-yazi {
  color: var(--gok-altin);
}

.sahne .h1 {
  max-width: 17ch;
  margin-top: 0.625rem;
  color: var(--gok-yazi);
}

.govde {
  padding-bottom: calc(2.5rem + var(--alt));
}

.faydalar {
  display: grid;
  gap: 0.75rem;
  margin-top: 1.25rem;
}

.faydalar li {
  display: flex;
  align-items: flex-start;
  gap: 0.875rem;
}

.faydalar b {
  display: block;
  font-size: 1.0625rem;
  font-weight: 680;
  line-height: 1.35;
}

.plan {
  display: grid;
  justify-items: start;
  gap: 0.5rem;
  margin-top: 1.5rem;
  padding: 1.25rem;
}

.kalan {
  font-family: var(--baslik);
  font-size: 3.25rem;
  font-weight: 460;
  line-height: 1.05;
  letter-spacing: -0.035em;
}

.kalan span {
  color: var(--ikincil);
  font-family: var(--govde);
  font-size: 1.125rem;
  font-weight: 600;
  letter-spacing: 0;
}

.plan small {
  color: var(--ikincil);
  font-size: 1rem;
  line-height: 1.5;
}

.plan-eylem {
  display: grid;
  gap: 0.75rem;
  width: 100%;
  margin-top: 0.875rem;
}

.karsilastir {
  width: 100%;
  table-layout: fixed;
  border-collapse: collapse;
  font-size: 1rem;
  font-variant-numeric: tabular-nums;
}

.karsilastir th,
.karsilastir td {
  padding: 0.875rem 0.3125rem;
  border-bottom: 1px solid var(--cizgi);
  line-height: 1.4;
  text-align: center;
  vertical-align: middle;
  overflow-wrap: anywhere;
  hyphens: auto;
}

.karsilastir thead th {
  color: var(--ikincil);
  font-size: 0.8125rem;
  font-weight: 750;
  letter-spacing: 0.065em;
  text-transform: uppercase;
}

.karsilastir thead th:first-child {
  width: 34%;
}

.karsilastir tbody th {
  padding-inline-start: 0;
  font-weight: 640;
  text-align: start;
}

.karsilastir td:nth-child(3),
.karsilastir thead th:nth-child(3) {
  background: var(--vurgu-zemin);
  color: var(--vurgu-yazi);
  font-weight: 680;
}

.karsilastir thead th:nth-child(3) {
  border-radius: 0.875rem 0.875rem 0 0;
}

.gizli {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
}

.teklif-yer {
  margin-top: 1.25rem;
  padding-top: 1rem;
  border-top: 1px solid var(--cizgi);
}

.karsilastir-baslik {
  margin-bottom: 0.25rem;
}

.bilgi {
  display: flex;
  align-items: flex-start;
  gap: 0.75rem;
  margin-top: 1.625rem;
  padding: 1rem;
  color: var(--ikincil);
  font-size: 1rem;
  line-height: 1.55;
}

.bilgi :global(svg) {
  color: var(--vurgu-yazi);
}

@media (max-width: 370px) {
  .karsilastir th,
  .karsilastir td {
    padding-inline: 0.1875rem;
  }

  .karsilastir thead th:first-child {
    width: 32%;
  }
}
</style>

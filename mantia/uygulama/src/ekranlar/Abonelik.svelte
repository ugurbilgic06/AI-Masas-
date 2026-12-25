<script lang="ts">
  // Abonelik: ücretsiz ile Plus ve Pro'nun karşılaştırması, mağazadaki planlar (Teklif) ya da mevcut planın
  // yönetimi. FTC dersleri Teklif'te: fiyat ve yenilenme düğmenin yanında, iptal tek dokunuşla mağazada.
  // Pennsylvania ve Baltimore'da ücretli bölüm kapalıdır; orada yalnız açıklama gösterilir.
  import { t } from "../dil/dil";
  import { abonelikYonet, aboneMi, durum, durumYenile, geri, panelAc, planAdi, satisMumkun, ucretliKapali, ui } from "../cekirdek/uygulama.svelte";
  import { tarihYaz } from "../cekirdek/yardimci";
  import Simge from "../tasarim/bilesenler/Simge.svelte";
  import Bilet from "../tasarim/bilesenler/Bilet.svelte";
  import Teklif from "../tasarim/bilesenler/Teklif.svelte";
  import Nesne from "../tasarim/bilesenler/Nesne.svelte";
  import { sigdir } from "../tasarim/sigdir";

  const plusDk = $derived(durum.planlar?.plus_dk ?? 20);
  const proDk = $derived(durum.planlar?.pro_dk ?? 60);
  const kalanDk = $derived(Math.max(0, Math.floor((durum.kalan_sn ?? 0) / 60)));
  const denemeDk = $derived(Math.max(1, Math.round((durum.hak_sn ?? 180) / 60)));

  /** Tabloda açıklaması açılan özellik. */
  let acilan = $state("");

  const satirlar = $derived([
    { ad: t("Live readings with your guide"), not: t("Your guide reads your cup, cards or coins with you, knowing your chart."), ucretsiz: t("{0} min to try", denemeDk), plus: t("{0} min a month", plusDk), pro: t("{0} min a month", proDk) },
    { ad: t("Daily reading"), not: t("From your own chart and today's transits, not just your Sun sign."), ucretsiz: t("By sign"), plus: t("Personal"), pro: t("Personal") },
    { ad: t("Your chart in words"), not: t("The opening is free. Mantia Plus and Pro open all five chapters."), ucretsiz: t("Basics"), plus: "✓", pro: "✓" },
    { ad: t("Compatibility"), not: t("For your partner, a crush, friends and family."), ucretsiz: t("Basics"), plus: t("Full readings"), pro: t("Full readings") },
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

  <div class="icerik govde">
    <!-- Planın açtığı masa: kartlar, fincan ve usturlap üst üste. -->
    <div class="tepe">
      <span class="nesne tarot"><Nesne tur="tarot" /></span>
      <span class="nesne harita"><Nesne tur="harita" /></span>
      <span class="nesne kahve"><Nesne tur="kahve" /></span>
    </div>
    <h1 class="h1">{aboneMi() ? t("Thanks for being here.") : t("See more of your sky.")}</h1>

    {#if aboneMi()}
      <section class="plan">
        <Bilet dk={kalanDk} ad={planAdi(durum.plan)} not={durum.inceleme ? t("Review access · {0} min left today", kalanDk) : t("Live reading time left.") + (durum.yenilenme ? " " + t("Renews on {0}.", tarihYaz(durum.yenilenme)) : "")} />
        {#if !durum.inceleme}
          <div class="plan-eylem">
            {#if satisMumkun()}<button class="dugme" onclick={() => panelAc("dakika")}>{t("Add minutes")}</button>{/if}
            <button class="dugme ikincil" onclick={abonelikYonet}>{t("Manage or cancel")}</button>
          </div>
        {/if}
      </section>
    {/if}

    {#if !aboneMi()}
      {#if ucretliKapali()}
        <p class="bilgi yuzey" role="status">{t("Paid readings aren't available where you are. Your charts, daily horoscope, star map and journal stay free.")}</p>
      {:else if satisMumkun()}
        <div class="teklif-yer"><Teklif baslik={t("Choose your plan")} /></div>
      {:else if ui.cevrimdisi}
        <p class="bilgi yuzey" role="status">{t("Couldn't load the options. Check your connection and try again.")}</p>
        <button class="dugme ikincil tekrar" onclick={() => durumYenile()}>{t("Try again")}</button>
      {:else if !ui.yuklendi}
        <p class="bilgi yuzey" role="status">{t("Loading plans…")}</p>
      {:else}
        <p class="bilgi yuzey" role="status">{t("Plans can't be opened on this device right now. Please try again later.")}</p>
      {/if}
    {/if}

    <section class="bolum" aria-labelledby="karsilastir-baslik">
      <h2 class="h3 karsilastir-baslik" id="karsilastir-baslik">{t("What each plan includes")}</h2>
      <table class="karsilastir yuzey" {@attach sigdir("td", "thead th")}>
        <thead>
          <tr><th scope="col">{t("Free")}</th><th scope="col">{t("Plus")}</th><th scope="col">{t("Pro")}</th></tr>
        </thead>
        {#each satirlar as s (s.ad)}
          <tbody>
            <tr class="ozellik">
              <th scope="rowgroup" colspan="3">
                {#if s.not}
                  <button class="ipuclu" aria-expanded={acilan === s.ad} onclick={() => (acilan = acilan === s.ad ? "" : s.ad)}><span>{s.ad}</span><span class="acilir-ok"><Simge ad="asagi" boyut={20} kalinlik={2.4} /></span></button>
                  {#if acilan === s.ad}<small>{s.not}</small>{/if}
                {:else}
                  {s.ad}
                {/if}
              </th>
            </tr>
            <tr>
              {#each [s.ucretsiz, s.plus, s.pro] as x, i (i)}
                <td>{#if x === "✓"}<span class="var" role="img" aria-label="✓"><Simge ad="tamam" boyut={20} kalinlik={2.2} /></span>{:else}{x}{/if}</td>
              {/each}
            </tr>
          </tbody>
        {/each}
      </table>
    </section>

    <p class="eglence-notu">{t("Readings are for reflection and entertainment, not advice. Your guide is an AI.")}</p>
  </div>
</div>

<style>
/* Üç nesne ortada birbirine yaslanır; fincan öndedir. */
.tepe {
  position: relative;
  width: min(100%, 21rem);
  height: 9.25rem;
  margin: -0.75rem auto 0;
}

.nesne {
  position: absolute;
}

.tarot {
  top: 0;
  left: 30%;
  width: 11rem;
  animation: konur 480ms var(--egri) backwards;
}

.harita {
  top: 1.5rem;
  right: -2%;
  width: 7.25rem;
  animation: konur 480ms 90ms var(--egri) backwards;
}

.kahve {
  top: 1.125rem;
  left: 0;
  width: 9.75rem;
  animation: konur 480ms 180ms var(--egri) backwards;
}

.h1 {
  max-width: 18ch;
  margin: 0.375rem auto 0;
  font-size: clamp(1.875rem, 8.2vw, 2.625rem);
  text-align: center;
}

.govde {
  padding-bottom: calc(2.5rem + var(--alt));
}

/* Alçak ekranda (iPhone SE) plan ve düğme ilk görünümde kalsın diye nesneler küçülür. */
@media (max-height: 700px) {
  .tepe {
    height: 9rem;
    margin-top: -1rem;
    zoom: 0.68;
  }

  .h1 {
    margin-top: 0;
    font-size: 1.625rem;
  }
}

.plan {
  margin-top: 1.5rem;
}

.plan-eylem {
  display: grid;
  gap: 0.75rem;
  margin-top: 1.25rem;
}

.karsilastir {
  width: 100%;
  table-layout: fixed;
  border-spacing: 0;
  font-size: 1rem;
  font-variant-numeric: tabular-nums;
}

/* Özellik adı kendi satırında: üç değer sütunu ekranın üçte birini alır, uzun dillerde sözcük ortasından bölünmez. */
.karsilastir th,
.karsilastir td {
  padding: 0.25rem 0.25rem 0.875rem;
  line-height: 1.35;
  text-align: center;
  vertical-align: middle;
  overflow-wrap: anywhere;
}

.karsilastir thead th {
  padding-block: 0.625rem 0.75rem;
  font-size: 1rem;
  font-weight: 700;
}

.karsilastir .ozellik th {
  padding: 0.75rem 1rem 0.125rem;
  border-top: 1px solid var(--cizgi);
  font-weight: 680;
  text-align: start;
}

.karsilastir .ipuclu {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
  width: 100%;
  margin-block: -0.5rem;
}

.var {
  display: grid;
  place-items: center;
}

.karsilastir .ozellik small {
  display: block;
  padding-bottom: 0.25rem;
  color: var(--ikincil);
  font-size: 0.9375rem;
  font-weight: 450;
}

.karsilastir td {
  color: var(--ikincil);
}

.karsilastir td:nth-child(2),
.karsilastir td:nth-child(3) {
  color: var(--murekkep);
  font-weight: 650;
}

.tekrar {
  width: 100%;
  margin-top: 0.875rem;
}

.teklif-yer {
  margin-top: 1rem;
}

.karsilastir-baslik {
  margin-bottom: 0.75rem;
}

.bilgi {
  margin-top: 1.625rem;
  padding: 1rem;
  color: var(--ikincil);
  font-size: 1rem;
  line-height: 1.55;
}

</style>

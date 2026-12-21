<script lang="ts">
  // Okuma öncesi hazırlık: adımlar, niyet (soru), tarot açılımı ya da "benim için çek", I Ching "benim için at",
  // rehber seçimi. "Başla" dokunuşun içinde okumayı açar (iOS sesi ancak böyle açılır).
  import { t } from "../dil/dil";
  import { durum, geri, git, kayit, okumaBaslat, panelAc, servisMesaji, ui, ucretliKapali } from "../cekirdek/uygulama.svelte";
  import { geceMi } from "../cekirdek/uygulama.svelte";
  import { vurguRenkleri } from "../cekirdek/yardimci";
  import { rehberBul } from "../okuma/rehberler";
  import { kartCek } from "../okuma/tarot";
  import { paraAt, type Cizgi } from "../okuma/iching";
  import type { TurBilgisi } from "../okuma/turler";
  import Simge from "../tasarim/bilesenler/Simge.svelte";
  import RehberYuzu from "../tasarim/bilesenler/RehberYuzu.svelte";

  const tur = $derived(ui.tur as TurBilgisi);
  const rehber = $derived(rehberBul(kayit.ayar.rehber));
  const renk = $derived(vurguRenkleri(tur.renk, geceMi()));
  const mesaj = $derived(servisMesaji());
  const kalanDk = $derived(durum.kalan_sn == null ? null : Math.floor(durum.kalan_sn / 60));

  let niyet = $state("");
  let acilim = $state<"tek" | "uclu">("uclu");
  let benimIcin = $state(false);

  const ONERILER = [
    () => t("Love and relationships"),
    () => t("Work and money"),
    () => t("A decision I'm facing"),
    () => t("What's coming this month"),
    () => t("Just curious"),
  ];

  function basla() {
    const secenek: Parameters<typeof okumaBaslat>[1] = { niyet: niyet.trim().slice(0, 300) };
    if (tur.id === "tarot") {
      secenek.acilim = acilim;
      if (benimIcin) secenek.cekilen = kartCek(acilim === "uclu" ? 3 : 1);
    }
    if (tur.id === "iching" && benimIcin) secenek.atilan = Array.from({ length: 6 }, () => paraAt()) as Cizgi[];
    okumaBaslat(tur, secenek);
  }
</script>

<div class="ekran hazirlik" style:--tur-yazi={renk.yazi} style:--tur-zemin={renk.zemin}>
  <header class="ust-cubuk">
    <button class="ikon-dugme geri" onclick={geri} aria-label={t("Back")}><Simge ad="geri" /></button>
    <span class="etiket">{t("Before your reading")}</span>
    <span class="bosluk" aria-hidden="true"></span>
  </header>

  <div class="kaydir">
    <div class="icerik">
      <header class="giris">
        <span class="tur-simge" aria-hidden="true"><Simge ad={tur.simge} boyut={30} /></span>
        <h1 class="h1">{tur.ad()}</h1>
        <p class="gelenek">{tur.gelenek()}</p>
      </header>

      <ol class="adimlar">
        {#each tur.hazirlik() as adim, i (i)}
          <li><span class="no" aria-hidden="true">{i + 1}</span><span>{adim}</span></li>
        {/each}
      </ol>

      {#if tur.id === "tarot"}
        <section class="bolum secim">
          <h2 class="h3">{t("Spread")}</h2>
          <div class="segment genis" role="radiogroup" aria-label={t("Spread")}>
            <button role="radio" aria-checked={acilim === "tek"} class={{ sec: acilim === "tek" }} onclick={() => (acilim = "tek")}>{t("One card")}</button>
            <button role="radio" aria-checked={acilim === "uclu"} class={{ sec: acilim === "uclu" }} onclick={() => (acilim = "uclu")}>{t("Past · Present · Future")}</button>
          </div>
          <div class="segment genis" role="radiogroup" aria-label={t("Cards")}>
            <button role="radio" aria-checked={!benimIcin} class={{ sec: !benimIcin }} onclick={() => (benimIcin = false)}>{t("I have a deck")}</button>
            <button role="radio" aria-checked={benimIcin} class={{ sec: benimIcin }} onclick={() => (benimIcin = true)}>{t("Draw for me")}</button>
          </div>
        </section>
      {:else if tur.id === "iching"}
        <section class="bolum secim">
          <h2 class="h3">{t("Coins")}</h2>
          <div class="segment genis" role="radiogroup" aria-label={t("Coins")}>
            <button role="radio" aria-checked={!benimIcin} class={{ sec: !benimIcin }} onclick={() => (benimIcin = false)}>{t("I have coins")}</button>
            <button role="radio" aria-checked={benimIcin} class={{ sec: benimIcin }} onclick={() => (benimIcin = true)}>{t("Throw for me")}</button>
          </div>
        </section>
      {/if}

      <section class="bolum">
        <label class="h3 niyet-baslik" for="hz-niyet">{tur.id === "harita" ? t("What would you like to talk about?") : t("Your question or intention")}</label>
        <textarea id="hz-niyet" class="alan" rows="3" maxlength="300" placeholder={t("Optional. You can also just say it out loud.")} bind:value={niyet}></textarea>
        <div class="oneriler">
          {#each ONERILER as o, i (i)}
            <button class="cip" onclick={() => (niyet = o())}>{o()}</button>
          {/each}
        </div>
      </section>

      <section class="rehber yuzey" aria-label={t("Your guide")}>
        <RehberYuzu {rehber} boyut={54} />
        <div class="dolgu">
          <span class="etiket">{t("Reading with you")}</span>
          <b>{rehber.ad}</b>
          <small>{rehber.unvan()}</small>
        </div>
        <button class="cip" onclick={() => panelAc("rehberSec")}>{t("Change")}</button>
      </section>
    </div>
  </div>

  <div class="alt-alan">
    {#if mesaj}
      <p class="servis" role="status">{mesaj}</p>
    {/if}
    <button class="dugme" disabled={!!mesaj && (ucretliKapali() || !durum.servis)} onclick={basla}>
      <Simge ad={tur.kamera ? "kamera" : "mik"} boyut={22} />
      {tur.kamera ? t("Start live reading") : t("Start conversation")}
    </button>
    <small>
      {#if kalanDk != null}
        {t("Your minutes start when {0} joins. {1} min left.", rehber.ad, kalanDk)}
      {:else}
        {t("Your minutes start when {0} joins.", rehber.ad)}
      {/if}
      {#if kalanDk != null && kalanDk < 1}
        <button class="bag" onclick={() => git("abonelik")}>{t("Get minutes")}</button>
      {/if}
    </small>
  </div>
</div>

<style>
  .hazirlik {
    display: flex;
    flex-direction: column;
    height: 100dvh;
    overflow: hidden;
  }
  .kaydir {
    flex: 1 1 auto;
    min-height: 0;
    overflow-y: auto;
    padding-bottom: 24px;
    overscroll-behavior: contain;
  }
  .geri {
    margin-inline-start: -8px;
  }
  .bosluk {
    width: 44px;
  }
  .giris {
    display: grid;
    justify-items: start;
    gap: 6px;
  }
  .tur-simge {
    display: grid;
    place-items: center;
    width: 60px;
    height: 60px;
    margin-bottom: 6px;
    border-radius: 18px;
    background: var(--tur-zemin);
    color: var(--tur-yazi);
  }
  .gelenek {
    color: var(--ikincil);
    font-size: 15px;
    font-style: italic;
  }
  .adimlar {
    display: grid;
    gap: 14px;
    margin-top: 24px;
  }
  .adimlar li {
    display: grid;
    grid-template-columns: 30px minmax(0, 1fr);
    gap: 12px;
    font-size: 16px;
    line-height: 1.5;
  }
  .no {
    display: grid;
    place-items: center;
    width: 30px;
    height: 30px;
    border-radius: 50%;
    background: var(--tur-zemin);
    color: var(--tur-yazi);
    font-family: var(--baslik);
    font-size: 16px;
    font-weight: 600;
  }
  .secim {
    display: grid;
    gap: 10px;
  }
  .segment.genis {
    display: grid;
    width: 100%;
  }
  .niyet-baslik {
    display: block;
    margin-bottom: 10px;
  }
  .oneriler {
    display: flex;
    flex-wrap: wrap;
    gap: 7px;
    margin-top: 10px;
  }
  .rehber {
    display: flex;
    align-items: center;
    gap: 14px;
    margin-top: 28px;
    padding: 14px 15px;
  }
  .rehber b {
    display: block;
    font-family: var(--baslik);
    font-size: 20px;
    font-weight: 560;
  }
  .rehber small {
    color: var(--ikincil);
    font-size: 14px;
  }
  .alt-alan {
    display: grid;
    gap: 9px;
    text-align: center;
  }
  .alt-alan small {
    color: var(--ikincil);
    font-size: 13.5px;
    line-height: 1.45;
  }
  .alt-alan .bag {
    min-height: 0;
    margin-inline-start: 6px;
    padding: 0;
    font-size: inherit;
  }
  .servis {
    padding: 10px 12px;
    border-radius: 12px;
    background: var(--uyari-zemin);
    color: var(--uyari);
    font-size: 14px;
    font-weight: 600;
  }
</style>

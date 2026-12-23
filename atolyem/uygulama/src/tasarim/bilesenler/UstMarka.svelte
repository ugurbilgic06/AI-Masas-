<script lang="ts">
  // Sekme köklerinin üst çubuğu: marka (ya da ekran başlığı), kalan ders süresi ve hesap.
  import { DIL, dilSec, t } from "../../cekirdek/dil";
  import Simge from "./Simge.svelte";
  import { aboneMi, durum, git, panelAc, satisMumkun, ui } from "../../cekirdek/uygulama.svelte";

  let { baslik = null }: { baslik?: string | null } = $props();

  const sure = $derived.by(() => {
    if (durum.kalan_sn == null) return null;
    const dk = Math.floor(durum.kalan_sn / 60);
    const sayi = dk < 1 ? t("<1 dk") : t("{n} dk", { n: dk });
    if (aboneMi()) return { sayi, ek: t("bu ay") };
    if (durum.kalan_sn < 15) return { sayi: "", ek: t("Deneme bitti") };
    // Ücretsiz süre bittiyse kalan süre satın alınan ek dakikadır.
    if ((durum.paket_sn ?? 0) > 0 && (durum.taban_kalan_sn ?? 0) < 15) return { sayi, ek: t("ek") };
    return { sayi, ek: t("deneme") };
  });

  function sureDokun() {
    if (!aboneMi() && satisMumkun()) git("abonelik");
    else panelAc("hesap");
  }
</script>

<header class="ust-cubuk ust-marka">
  {#if baslik}
    <h1 class="baslik">{baslik}</h1>
  {:else}
    <div class="kimlik">
      <span class="marka">
        <svg width="38" height="32" viewBox="0 0 42 35" fill="none" stroke="var(--marka)" stroke-width="3.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path d="M2 24C9 29 18 25 22 17C27 7 22 3 17 6C10 10 9 25 18 28C26 31 34 20 34 13C34 7 29 6 25 10C19 16 21 26 29 27C34 28 38 25 40 22" />
          <path d="M3 17C5 12 10 11 14 15" />
        </svg>
        {t("Atölyem")}
      </span>
      <div class="dil segment" role="radiogroup" aria-label={t("Dil · Language")}>
        <button role="radio" lang="tr" aria-checked={DIL === "tr"} class={{ secili: DIL === "tr" }} onclick={() => dilSec("tr")}>{t("Türkçe")}</button>
        <button role="radio" lang="en" aria-checked={DIL === "en"} class={{ secili: DIL === "en" }} onclick={() => dilSec("en")}>{t("English")}</button>
      </div>
    </div>
  {/if}
  <div class="sag">
    {#if sure}
      <button class="sure" onclick={sureDokun}>
        <Simge ad="saat" boyut={18} />
        <span>{#if sure.sayi}<b>{sure.sayi}</b>{" "}{/if}{sure.ek}</span>
      </button>
    {/if}
    <button class="ikon-dugme" onclick={() => panelAc("hesap")} aria-label={t("Hesap ve ayarlar")}><Simge ad="ayar" /></button>
  </div>
</header>
{#if ui.yuklendi && !durum.servis}
  <p class="duyuru">{t("Canlı hoca şu an kapalı. Biraz sonra tekrar dene.")}</p>
{/if}

<style>
  .ust-marka {
    flex-wrap: wrap;
    gap: 4px;
  }

  .kimlik {
    width: 100%;
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 4px;
  }

  .dil {
    margin-left: auto;
  }

  .dil button {
    font-size: 12px;
    min-width: 52px;
  }

  :global(html:lang(en)) .marka {
    font-size: clamp(21px, 6.7vw, 30px);
  }

  .marka {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    font-family: var(--baslik);
    font-size: 30px;
    font-weight: 600;
    line-height: 39px;
    letter-spacing: -.8px;
  }

  .marka svg { margin-top: 2px; }

  .baslik {
    font-size: clamp(28px, 8.7vw, 38px);
  }

  .sag {
    display: flex;
    align-items: center;
    gap: 6px;
    min-width: 0;
    margin-left: auto;
  }

  .sure {
    display: flex;
    align-items: center;
    gap: 6px;
    padding: 5px 10px;
    border-radius: 24px;
    background: var(--alan);
    color: var(--ikincil);
    font-size: 13px;
    font-weight: 600;
    line-height: 1.25;
  }

  .sure b {
    color: var(--murekkep);
    font-variant-numeric: tabular-nums;
  }

  .sure:active { background: var(--dokunus); }

  .duyuru {
    margin: 4px var(--kenar) 12px;
    padding: 11px 15px;
    border-radius: 16px;
    background: var(--uyari-zemin);
    color: var(--uyari);
    font-size: 14px;
  }

  @media (max-width: 374px) {
    .marka { font-size: 24px; }
    .marka svg { width: 30px; }
    .dil button { padding-inline: 5px; }
    .sure { padding-inline: 6px; font-size: 12px; }
    .sure :global(svg) { display: none; }
  }
</style>

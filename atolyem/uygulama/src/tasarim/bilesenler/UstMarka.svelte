<script lang="ts">
  // Sekme köklerinin üst çubuğu: marka (ya da ekran başlığı), kalan ders süresi ve hesap.
  import { MARKA, t } from "../../cekirdek/dil";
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
    <span class="marka"><i aria-hidden="true"></i>{MARKA}</span>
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
    min-height: 58px;
  }

  .marka {
    display: inline-flex;
    align-items: center;
    gap: 9px;
    flex: none;
    color: var(--murekkep);
    font-size: 27px;
    font-weight: 830;
    font-stretch: 71%;
    line-height: 1;
    letter-spacing: -0.025em;
  }

  /* Marka işareti: kök boya kırmızısı düğüm (dört yapraklı ilmek). */
  .marka i {
    position: relative;
    width: 22px;
    height: 22px;
    flex: none;
  }

  .marka i::before,
  .marka i::after {
    content: "";
    position: absolute;
    inset: 0;
    margin: auto;
    border: 2.5px solid var(--marka);
    border-radius: 50%;
  }

  .marka i::before {
    width: 22px;
    height: 10px;
  }

  .marka i::after {
    width: 10px;
    height: 22px;
  }

  .baslik {
    font-size: 30px;
    font-weight: 790;
    font-stretch: 73%;
    line-height: 1.05;
    letter-spacing: -0.024em;
  }

  .sag {
    display: flex;
    align-items: center;
    gap: 2px;
    min-width: 0;
    margin-right: -10px;
  }

  .sure {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 6px;
    min-width: 44px;
    min-height: 44px;
    padding: 4px 8px;
    color: var(--ikincil);
    font-size: 13px;
    font-weight: 480;
    line-height: 1.25;
    text-align: right;
  }

  .sure b {
    color: var(--murekkep);
    font-family: var(--mono);
    font-size: 13px;
    font-weight: 650;
    font-variant-numeric: tabular-nums;
    word-spacing: -0.22em;
  }

  .sure:active {
    background: var(--dokunus);
  }

  .duyuru {
    margin: 4px var(--kenar) 12px;
    padding: 11px 12px;
    border-left: 3px solid var(--uyari);
    background: var(--uyari-zemin);
    color: var(--uyari);
    font-size: 14.5px;
    line-height: 1.4;
  }

  @media (max-width: 359px) {
    .marka {
      gap: 6px;
      font-size: 24px;
    }

    .baslik {
      font-size: 26px;
    }

    .sure {
      gap: 4px;
      padding: 4px;
      font-size: 12px;
    }

    .sure b {
      font-size: 12px;
    }
  }
</style>

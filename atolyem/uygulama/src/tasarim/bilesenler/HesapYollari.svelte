<script lang="ts">
  import { t } from "../../cekirdek/dil";
  import Simge from "./Simge.svelte";
  import { aboneMi, durum, git, panelAc, satisMumkun } from "../../cekirdek/uygulama.svelte";

  let { satir = false, yalnizSure = false, sureYoksa }: { satir?: boolean; yalnizSure?: boolean; sureYoksa?: string } = $props();

  const sure = $derived.by(() => {
    if (durum.kalan_sn == null) return sureYoksa ? { sayi: "", ek: sureYoksa } : null;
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

<div class={["sag", { satirlar: satir }]}>
  {#if sure}
    <button class={satir ? "satir" : "sure"} onclick={sureDokun}>
      <Simge ad="saat" boyut={satir ? 22 : 18} />
      {#if satir}<span>{t("Kalan ders süresi")}</span>{/if}
      <span>{#if sure.sayi}<b>{sure.sayi}</b>{" "}{/if}{sure.ek}</span>
    </button>
  {/if}
  {#if !yalnizSure}
    <button class={satir ? "satir" : "ikon-dugme"} onclick={() => panelAc("hesap")} aria-label={t("Hesap ve ayarlar")}>
      <Simge ad="ayar" />
      {#if satir}{t("Hesap ve ayarlar")}<Simge ad="sag" boyut={18} />{/if}
    </button>
  {/if}
</div>

<style>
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

  .sag.satirlar {
    flex-direction: column;
    gap: 0;
    margin: 0;
  }

  .satir > span:last-child, .satir > :global(svg:last-child) {
    margin-left: auto;
    color: var(--ikincil);
    font-size: 14px;
    text-align: right;
  }

  @media (max-width: 374px) {
    .sure { padding-inline: 6px; }
    .sure :global(svg) { display: none; }
  }
</style>

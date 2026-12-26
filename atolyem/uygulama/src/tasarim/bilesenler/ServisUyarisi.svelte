<script lang="ts">
  import { t } from "../../cekirdek/dil";
  import { durum, git, satisMumkun, ui } from "../../cekirdek/uygulama.svelte";

  const planlar = $derived(!!durum.satin_alinca && satisMumkun());
  // Ücretsiz dersler bugün dolu: yalnız ücretsiz süresi kalan telefonda yazar, süresi bitene planlar ders sonunda çıkar.
  const dolu = $derived.by(() => {
    if (durum.ucretsiz_dolu) return (durum.kalan_sn ?? 0) >= 15 ? t("Ücretsiz dersler bugün doldu.") : "";
    if (!durum.servis || !durum.ag_dolu) return "";
    return planlar ? t("Bu ağdan bugünkü ücretsiz süre doldu.") : t("Bu ağdan bugünkü ücretsiz süre doldu. Yarın tekrar dene.");
  });
</script>

{#if ui.yuklendi && dolu}
  <p class="duyuru yan">
    <span>{dolu}</span>
    {#if planlar}<button class="bag" onclick={() => git("abonelik")}>{t("Planlara bak")}</button>{/if}
  </p>
{:else if ui.yuklendi && !durum.servis && !(durum.ucretsiz_dolu && durum.satin_alinca)}
  <p class="duyuru">{t("Canlı hoca şu an kapalı. Biraz sonra tekrar dene.")}</p>
{/if}

<style>
  .duyuru {
    margin: 4px var(--kenar) 12px;
    padding: 11px 15px;
    border-radius: 16px;
    background: var(--uyari-zemin);
    color: var(--uyari);
    font-size: 14px;
  }
  .yan {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 14px;
    line-height: 1.4;
  }
  .yan .bag { flex: none; padding-block: 0; color: inherit; font-weight: 700; }
</style>

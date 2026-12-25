<script lang="ts">
  import { t } from "../../cekirdek/dil";
  import { durum, git, satisMumkun, ui } from "../../cekirdek/uygulama.svelte";
</script>

{#if ui.yuklendi && !durum.servis}
  <p class="duyuru">{t("Canlı hoca şu an kapalı. Biraz sonra tekrar dene.")}</p>
{:else if ui.yuklendi && durum.ag_dolu}
  <p class="duyuru yan">
    <span>{t("Bu ağdan bugünkü ücretsiz süre doldu. Yarın tekrar dene.")}</span>
    {#if durum.satin_alinca && satisMumkun()}<button class="bag" onclick={() => git("abonelik")}>{t("Planlara bak")}</button>{/if}
  </p>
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

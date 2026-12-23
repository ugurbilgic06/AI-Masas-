<script lang="ts">
  import { t } from "../../cekirdek/dil";
  import { durum, ui } from "../../cekirdek/uygulama.svelte";
</script>

{#if ui.yuklendi && !durum.servis}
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
</style>

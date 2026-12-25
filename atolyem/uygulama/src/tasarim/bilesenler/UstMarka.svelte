<script lang="ts">
  import { t } from "../../cekirdek/dil";
  import { panelAc } from "../../cekirdek/uygulama.svelte";
  import Simge from "./Simge.svelte";
  import ServisUyarisi from "./ServisUyarisi.svelte";

  let { baslik }: { baslik: string } = $props();
</script>

<header class="ust-cubuk ust-marka">
  <h1 class="baslik">{baslik}</h1>
  <button class="ikon-dugme" onclick={() => panelAc("hesap")} aria-label={t("Hesap ve ayarlar")}>
    <Simge ad="ayar" />
  </button>
</header>
<ServisUyarisi />

<style>
  .ust-marka {
    display: grid;
    grid-template-columns: 46px minmax(0, 1fr) 46px;
    gap: 4px;
  }

  .baslik {
    grid-column: 2;
    font-size: clamp(28px, 9.75vw, 38px);
    line-height: 1.24;
    text-align: center;
  }
</style>

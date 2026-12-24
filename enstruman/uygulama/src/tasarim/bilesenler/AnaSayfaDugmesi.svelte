<script lang="ts">
  // Alt menüsü olmayan ekranlardan tek dokunuşla ana sayfaya (Çalış).
  import { t } from "../../dil/dil";
  import { ui } from "../../cekirdek/uygulama.svelte";
  import Simge from "./Simge.svelte";
</script>

<button type="button" class="ikon-dugme cerceveli" aria-label={t("Ana sayfa")} onclick={() => ui.anaSayfa()}><Simge ad="ev" /></button>

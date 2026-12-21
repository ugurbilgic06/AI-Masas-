<script lang="ts">
  // Dakika paketi (top-up): süresi dolmayan canlı dakikalar.
  import { t } from "../dil/dil";
  import Yaprak from "../tasarim/bilesenler/Yaprak.svelte";
  import Teklif from "../tasarim/bilesenler/Teklif.svelte";
  import { geri } from "../cekirdek/uygulama.svelte";
</script>

<Yaprak baslik={t("Add minutes")} kapat={geri}>
  <Teklif teklif="dakika" baslik={t("Minute packs")} aciklama={t("One-time purchase. Pack minutes never expire and are used after your monthly minutes.")} />
</Yaprak>

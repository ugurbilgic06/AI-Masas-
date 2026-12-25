<script lang="ts">
  // Rehber seçimi: üç ses ve tarz. Seçim bir sonraki okumada geçerli olur.
  import { t } from "../dil/dil";
  import Yaprak from "../tasarim/bilesenler/Yaprak.svelte";
  import RehberSahnesi from "../tasarim/bilesenler/RehberSahnesi.svelte";
  import { geri } from "../cekirdek/uygulama.svelte";
</script>

<Yaprak baslik={t("Choose your guide")} kapat={geri}>
  <RehberSahnesi tarz />
  <p class="not">{t("All guides are AI voices. They know your chart and keep the same honest, gentle rules.")}</p>
  <button class="dugme" onclick={geri}>{t("Done")}</button>
</Yaprak>

<style>
.not {
  max-width: 44ch;
  margin: 1.25rem auto 1.125rem;
  padding-top: 1rem;
  border-top: 1px solid var(--cizgi);
  color: var(--ikincil);
  font-size: 0.9375rem;
  line-height: 1.45;
  text-align: center;
  text-wrap: balance;
}
</style>

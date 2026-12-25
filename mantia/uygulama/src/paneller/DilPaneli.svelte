<script lang="ts">
  // Dil seçimi: yalnız çevirisi hazır diller. Seçince uygulama yeniden açılır.
  import { t, dil, dilSecenekleri } from "../dil/dil";
  import Yaprak from "../tasarim/bilesenler/Yaprak.svelte";
  import { dilDegistir, geri } from "../cekirdek/uygulama.svelte";

  const secenekler = dilSecenekleri();
  // Uzun listede seçili dil açılışta görünür.
  const seciliyeIn = (el: HTMLElement) => el.querySelector('[aria-checked="true"]')?.scrollIntoView({ block: "center" });
</script>

<Yaprak baslik={t("Language")} kapat={geri}>
  <p class="not">{t("Your guide speaks the language you choose here.")}</p>
  <ul class="liste" role="radiogroup" aria-label={t("Language")} {@attach seciliyeIn}>
    {#each secenekler as d (d.kod)}
      <li role="presentation">
        <button class={["cip", { sec: dil() === d.kod }]} lang={d.kod} role="radio" aria-checked={dil() === d.kod} onclick={() => dilDegistir(d.kod)}>{d.ad}</button>
      </li>
    {/each}
  </ul>
</Yaprak>

<style>
.not {
  color: var(--ikincil);
  line-height: 1.45;
}

.liste {
  display: flex;
  flex-wrap: wrap;
  gap: 0.75rem 0.625rem;
  margin-top: 1.125rem;
}

.cip {
  padding-inline: 1rem;
  font-size: 1.0625rem;
}
</style>

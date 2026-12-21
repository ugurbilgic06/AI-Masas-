<script lang="ts">
  // Dil seçimi: yalnız çevirisi hazır diller. Seçince uygulama yeniden açılır.
  import { t, dil, dilSecenekleri } from "../dil/dil";
  import Yaprak from "../tasarim/bilesenler/Yaprak.svelte";
  import Simge from "../tasarim/bilesenler/Simge.svelte";
  import { dilDegistir, geri } from "../cekirdek/uygulama.svelte";

  const secenekler = dilSecenekleri();
</script>

<Yaprak baslik={t("Language")} kapat={geri}>
  <ul class="liste" role="radiogroup" aria-label={t("Language")}>
    {#each secenekler as d (d.kod)}
      <li>
        <button class="satir" role="radio" aria-checked={dil() === d.kod} onclick={() => dilDegistir(d.kod)}>
          <span class="dolgu">{d.ad}</span>
          {#if dil() === d.kod}<Simge ad="tamam" boyut={20} kalinlik={2.4} />{/if}
        </button>
      </li>
    {/each}
  </ul>
  <p class="not">{t("Your guide speaks the language you choose here.")}</p>
</Yaprak>

<style>
.liste {
  overflow: hidden;
  border: 1px solid var(--cizgi);
  border-radius: var(--yaricap);
  background: var(--beyaz);
}

.satir {
  padding-inline: 1rem;
}

.liste li:last-child .satir {
  border-bottom: 0;
}

.satir[aria-checked="true"] {
  background: var(--vurgu-zemin);
}

.not {
  margin-top: 1rem;
  color: var(--ikincil);
  font-size: 1rem;
  line-height: 1.5;
}
</style>

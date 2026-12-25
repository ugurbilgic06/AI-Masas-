<script lang="ts">
  // Rehber seçimi: üç ses ve tarz. Seçim bir sonraki okumada geçerli olur.
  import { t } from "../dil/dil";
  import Yaprak from "../tasarim/bilesenler/Yaprak.svelte";
  import RehberYuzu from "../tasarim/bilesenler/RehberYuzu.svelte";
  import Simge from "../tasarim/bilesenler/Simge.svelte";
  import { geri, kayit, rehberSec } from "../cekirdek/uygulama.svelte";
  import { REHBERLER, rehberBul } from "../okuma/rehberler";

  const secili = $derived(rehberBul(kayit.ayar.rehber).id);
</script>

<Yaprak baslik={t("Choose your guide")} kapat={geri}>
  <ul class="liste" role="radiogroup" aria-label={t("Guides")}>
    {#each REHBERLER as r (r.id)}
      <li>
        <button class={["rehber", { sec: secili === r.id }]} role="radio" aria-checked={secili === r.id} onclick={() => { rehberSec(r.id); geri(); }}>
          <RehberYuzu rehber={r} boyut={52} />
          <span class="dolgu">
            <b>{r.ad}</b>
            <span class="unvan">{r.unvan()}</span>
            <small>{r.tarz()}</small>
          </span>
          {#if secili === r.id}<Simge ad="tamam" boyut={22} kalinlik={2.4} />{/if}
        </button>
      </li>
    {/each}
  </ul>
  <p class="not">{t("All guides are AI voices. They know your chart and keep the same honest, gentle rules.")}</p>
</Yaprak>

<style>
.liste li + li {
  border-top: 1px solid var(--cizgi);
}

.rehber {
  display: flex;
  align-items: flex-start;
  gap: 1rem;
  width: 100%;
  padding: 1.125rem 0;
  color: var(--murekkep);
  text-align: start;
}

b {
  display: block;
  font-family: var(--baslik);
  font-size: 1.5rem;
  font-weight: 680;
  font-stretch: 90%;
  line-height: 1.15;
  letter-spacing: -0.02em;
}

.unvan {
  display: block;
  margin-top: 0.125rem;
  font-size: 1rem;
  font-weight: 640;
  line-height: 1.35;
}

.rehber small {
  margin-top: 0.375rem;
}

.not {
  margin-top: 0.5rem;
  padding-top: 1.125rem;
  border-top: 1px solid var(--cizgi);
  color: var(--ikincil);
  font-size: 1rem;
  line-height: 1.5;
  text-wrap: pretty;
}
</style>

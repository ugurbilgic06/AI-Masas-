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
  .liste {
    display: grid;
    gap: 10px;
  }
  .rehber {
    display: flex;
    align-items: flex-start;
    gap: 14px;
    width: 100%;
    padding: 14px;
    border: 1.5px solid var(--cizgi);
    border-radius: 18px;
    background: var(--beyaz);
    color: var(--murekkep);
    text-align: start;
  }
  .rehber.sec {
    border-color: var(--vurgu);
    background: var(--vurgu-zemin);
  }
  .rehber > :global(svg:last-child) {
    color: var(--vurgu-yazi);
  }
  b {
    display: block;
    font-family: var(--baslik);
    font-size: 20px;
    font-weight: 560;
  }
  .unvan {
    display: block;
    color: var(--vurgu-yazi);
    font-size: 13.5px;
    font-weight: 700;
  }
  small {
    display: block;
    margin-top: 5px;
    color: var(--ikincil);
    font-size: 14px;
    line-height: 1.45;
  }
  .not {
    margin-top: 14px;
    color: var(--ikincil);
    font-size: 13.5px;
    line-height: 1.45;
  }
</style>

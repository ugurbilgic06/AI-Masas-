<script lang="ts">
  // Rehber seçimi: üç ses ve tarz. Seçim bir sonraki okumada geçerli olur.
  import { t } from "../dil/dil";
  import Yaprak from "../tasarim/bilesenler/Yaprak.svelte";
  import RehberYuzu from "../tasarim/bilesenler/RehberYuzu.svelte";
  import Simge from "../tasarim/bilesenler/Simge.svelte";
  import { geri, kayit, rehberSec, ui } from "../cekirdek/uygulama.svelte";
  import { rehberResmi } from "../tasarim/okuma/gorseller";
  import { REHBERLER, rehberBul } from "../okuma/rehberler";

  const secili = $derived(rehberBul(ui.hazirlik?.rehber ?? kayit.ayar.rehber).id);
</script>

<Yaprak baslik={t("Choose your guide")} kapat={geri}>
  <ul class={["liste", { hazirlik: ui.ekran === "hazirlik" }]} role="radiogroup" aria-label={t("Guides")}>
    {#each REHBERLER as r (r.id)}
      <li>
        <button class={["rehber", { sec: secili === r.id }]} role="radio" aria-checked={secili === r.id} onclick={() => { rehberSec(r.id); geri(); }}>
          {#if ui.ekran === "hazirlik"}
            <img src={rehberResmi(r.id)} width="45" height="45" alt="" />
          {:else}
            <RehberYuzu rehber={r} boyut={52} />
          {/if}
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
  gap: 0.875rem;
}

.rehber {
  display: flex;
  align-items: flex-start;
  gap: 0.9375rem;
  width: 100%;
  padding: 1.125rem 1rem;
  border: 1px solid var(--sinir);
  border-radius: var(--yaricap);
  background: var(--kart-isik);
  box-shadow: var(--kart-golge);
  color: var(--murekkep);
  text-align: start;
}

.rehber.sec {
  border-color: var(--vurgu-sinir);
  background: var(--sicak-kart);
  outline: 1px solid var(--vurgu-sinir);
  outline-offset: -2px;
}

.liste.hazirlik { gap: 0; }
.hazirlik .rehber {
  gap: 0.75rem;
  padding: 0.875rem 0;
  border: 0;
  border-bottom: 1px solid var(--cizgi);
  border-radius: 0;
  background: var(--saydam);
  box-shadow: none;
  outline: none;
}
.hazirlik img { flex: none; object-fit: contain; }
.hazirlik .rehber:focus-visible,
.rehber.sec:focus-visible {
  outline: 3px solid var(--odak);
  outline-offset: 3px;
}

.rehber > :global(svg:last-child) {
  color: var(--vurgu-yazi);
}

b {
  display: block;
  font-family: var(--baslik);
  font-size: 1.4375rem;
  font-weight: 520;
  line-height: 1.2;
  letter-spacing: -0.023em;
}

.unvan {
  display: block;
  margin-top: 0.25rem;
  color: var(--vurgu-yazi);
  font-size: 0.9375rem;
  font-weight: 680;
  line-height: 1.35;
}

.rehber small {
  margin-top: 0.5rem;
  color: var(--ikincil);
  font-size: 1rem;
  line-height: 1.45;
}

.not {
  margin-top: 1.25rem;
  color: var(--ikincil);
  font-size: 1rem;
  line-height: 1.5;
  text-wrap: pretty;
}
</style>

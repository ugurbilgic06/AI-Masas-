<script lang="ts">
  // Ana ekranda ve ilk açılışta dil düğmesi: dokununca telefonun kendi seçicisi açılır.
  // Hesap > Dil ve görünüm'deki seçimle aynı ayarı değiştirir (uygulama yeni dilde yeniden açılır).
  import { t, dil, DILLER } from "../../dil/dil";
  import { dilDegistir } from "../../cekirdek/uygulama.svelte";
  import Simge from "./Simge.svelte";

  let { foto = false, tam = false, sade = false }: { foto?: boolean; tam?: boolean; sade?: boolean } = $props();

  const kod = dil();
  const ad = DILLER.find((d) => d.kod === kod)?.ad ?? kod;
</script>

<label class={["dil-secici", { foto, sade }]}>
  <Simge ad="dunya" boyut={sade ? 21 : 16} kalinlik={sade ? 1.8 : 2} />
  {#if !sade}
    <span class="yazi" lang={kod}>{tam ? ad : kod.toUpperCase()}</span>
    <Simge ad="asagi" boyut={13} kalinlik={2} />
  {/if}
  <select value={kod} aria-label={t("Uygulama dili")} onchange={(e) => dilDegistir(e.currentTarget.value)}>
    {#each DILLER as d (d.kod)}
      <option value={d.kod} lang={d.kod}>{d.ad}</option>
    {/each}
  </select>
</label>

<style>
  .dil-secici {
    position: relative;
    display: inline-flex;
    flex-shrink: 0;
    align-items: center;
    justify-content: center;
    gap: 5px;
    min-width: 44px;
    min-height: 44px;
    padding: 0 11px;
    color: var(--murekkep);
    font-size: 13px;
    font-weight: 680;
    letter-spacing: 0.02em;
    white-space: nowrap;
    cursor: pointer;
  }

  .dil-secici::before {
    position: absolute;
    z-index: 0;
    inset: 5px 0;
    border: 1px solid var(--cizgi);
    border-radius: 30px;
    background: var(--beyaz);
    content: "";
  }

  .dil-secici.foto::before {
    inset: 0;
    border-color: var(--saydam);
  }

  .dil-secici > :global(svg),
  .yazi {
    position: relative;
    z-index: 1;
  }

  .sade { padding: 0; color: inherit; min-height: 44px; border-radius: 50%; background: var(--dil-zemin); }
  .sade::before { background: none; border: none; }

  .dil-secici:not(.sade) > :global(svg:last-of-type) {
    color: var(--ikincil);
  }

  /* Görünmez ama dokunulabilir: dokununca telefonun dil listesi açılır. */
  select {
    position: absolute;
    z-index: 2;
    inset: 0;
    width: 100%;
    height: 100%;
    opacity: 0;
    font-size: 16px;
    cursor: pointer;
  }

  .dil-secici:has(select:focus-visible)::before {
    outline: 2px solid var(--odak);
    outline-offset: 2px;
  }
</style>

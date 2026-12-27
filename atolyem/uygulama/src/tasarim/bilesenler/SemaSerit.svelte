<script lang="ts">
  import { t } from "../../cekirdek/dil";
  // Örgü şeması şeridi: yapılan ilmekler nane, sıradaki ilmek vurgu renginde, kalanlar soluk.
  import Simge from "./Simge.svelte";
  import { ISARET_ADI } from "../simgeler";
  import { semaPencere, type Sema } from "../../icerik/sema";

  let { sema, ilmek }: { sema: Sema; ilmek?: number } = $props();

  const p = $derived(semaPencere(sema, ilmek));
</script>

<div class="sema" role="img" aria-label={t("Şema: {okunus}", { okunus: sema.okunus }) + (sema.tekrar ? t(", {n} kez", { n: sema.tekrar }) : "")}>
  <div class="isaretler" aria-hidden="true">
    {#each p.isaretler as is, i}
      {#if i === p.simdi}
        <span class="simdi"><Simge isaret={is} boyut={23} kalinlik={2.4} /></span>
      {:else}
        <span class={{ yapildi: p.simdi === -1 || i < p.simdi }} title={t(ISARET_ADI[is])}><Simge isaret={is} boyut={23} kalinlik={2} /></span>
      {/if}
    {/each}
  </div>
  {#if sema.tekrar && ilmek == null}
    <span class="tekrar">{t("{n} KEZ", { n: sema.tekrar })}</span>
  {/if}
</div>

<style>
  .sema {
    display: flex;
    gap: 6px;
    align-items: center;
    min-width: 0;
    margin-top: 6px;
    padding: 6px 9px;
    border-radius: 22px;
    background: var(--alan);
  }
  .isaretler {
    display: flex;
    flex: 1;
    flex-wrap: wrap;
    min-width: 0;
    gap: 3px 0;
    justify-content: space-evenly;
  }
  .isaretler > span {
    display: grid;
    place-items: center;
    flex: 0 1 10%;
    min-width: 16px;
    max-width: 32px;
    height: 30px;
    color: var(--pasif);
  }
  .isaretler :global(svg) { max-width: 100%; }
  .isaretler .yapildi { color: var(--marka); }
  .isaretler .simdi {
    border-radius: 16px;
    background: var(--vurgu);
    color: var(--vurgu-koyu);
  }
  .tekrar {
    color: var(--ikincil);
    font-size: 14px;
    font-weight: 800;
    font-variant-numeric: tabular-nums;
    white-space: nowrap;
  }
  @media (prefers-reduced-motion: no-preference) {
    .simdi { animation: minik-sicrayis .42s ease-in-out; }
  }
</style>

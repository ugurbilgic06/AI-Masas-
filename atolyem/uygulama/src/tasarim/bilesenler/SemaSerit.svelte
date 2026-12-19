<script lang="ts">
  // Örgü şeması şeridi: yapılan ilmekler siyah, sıradaki ilmek projenin renginde, kalanlar soluk.
  import Simge from "./Simge.svelte";
  import { ISARET_ADI } from "../simgeler";
  import { semaPencere, type Sema } from "../../icerik/sema";

  let { sema, ilmek, hedef = null, sira }: { sema: Sema; ilmek?: number; hedef?: number | null; sira?: number } = $props();

  const p = $derived(semaPencere(sema, ilmek));
  const sayac = $derived(ilmek != null ? `${ilmek}${hedef ? "/" + hedef : ""} İLMEK` : sema.tekrar ? `${sema.tekrar} KEZ` : "");
</script>

<div class="sema" aria-label="Şema: {sema.okunus}{sema.tekrar ? `, ${sema.tekrar} kez` : ''}">
  <div class="isaretler" aria-hidden="true">
    {#each p.isaretler as is, i}
      {#if i === p.simdi}
        <span class="simdi"><Simge isaret={is} boyut={23} kalinlik={2.4} /></span>
      {:else}
        <span class={{ yapildi: p.simdi === -1 || i < p.simdi }} title={ISARET_ADI[is]}><Simge isaret={is} boyut={23} kalinlik={2} /></span>
      {/if}
    {/each}
  </div>
  <span class="sayi mono">
    {sayac}
    {#if sira != null}<small>SIRA {sira}</small>{/if}
  </span>
</div>

<style>
  .sema {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 9px 10px;
    border: 1px solid var(--cizgi);
    border-radius: 10px;
    min-height: 50px;
  }
  .isaretler {
    display: flex;
    align-items: center;
    gap: 4px;
    min-width: 0;
    overflow: hidden;
  }
  .isaretler > span {
    flex: none;
    color: var(--soluk);
  }
  .isaretler > span.yapildi {
    color: var(--murekkep);
  }
  .simdi {
    width: 31px;
    height: 31px;
    margin: 0 -2px;
    display: grid;
    place-items: center;
    border-radius: 8px;
    background: var(--vurgu-zemin);
    color: var(--vurgu-yazi) !important;
  }
  .sayi {
    margin-left: auto;
    padding-left: 4px;
    font-size: 11.5px;
    line-height: 1.3;
    color: var(--ikincil);
    white-space: nowrap;
    text-align: right;
  }
  .sayi small {
    display: block;
    font-size: 10.5px;
  }
</style>

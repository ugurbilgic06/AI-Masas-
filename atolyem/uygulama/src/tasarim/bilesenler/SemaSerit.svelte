<script lang="ts">
  import { t } from "../../cekirdek/dil";
  // Örgü şeması şeridi: yapılan ilmekler siyah, sıradaki ilmek projenin renginde, kalanlar soluk.
  import Simge from "./Simge.svelte";
  import { ISARET_ADI } from "../simgeler";
  import { semaPencere, type Sema } from "../../icerik/sema";

  let { sema, ilmek, hedef = null, sira }: { sema: Sema; ilmek?: number; hedef?: number | null; sira?: number } = $props();

  const p = $derived(semaPencere(sema, ilmek));
  const sayac = $derived(ilmek != null ? t("{sayi} İLMEK", { sayi: `${ilmek}${hedef ? "/" + hedef : ""}` }) : sema.tekrar ? t("{n} KEZ", { n: sema.tekrar }) : "");
</script>

<div class="sema" aria-label={t("Şema: {okunus}", { okunus: sema.okunus }) + (sema.tekrar ? t(", {n} kez", { n: sema.tekrar }) : "")}>
  <div class="isaretler" aria-hidden="true">
    {#each p.isaretler as is, i}
      {#if i === p.simdi}
        <span class="simdi"><Simge isaret={is} boyut={23} kalinlik={2.4} /></span>
      {:else}
        <span class={{ yapildi: p.simdi === -1 || i < p.simdi }} title={t(ISARET_ADI[is])}><Simge isaret={is} boyut={23} kalinlik={2} /></span>
      {/if}
    {/each}
  </div>
  <span class="sayi mono">
    {sayac}
    {#if sira != null}<small>{t("SIRA {sira}", { sira })}</small>{/if}
  </span>
</div>

<style>
  .sema {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    min-width: 0;
    min-height: 51px;
    padding: 7px 0;
    border-top: 1px solid var(--cizgi);
    container-type: inline-size;
  }

  .isaretler {
    display: flex;
    flex: 1 1 auto;
    flex-wrap: wrap;
    align-items: center;
    align-content: center;
    min-width: 0;
    row-gap: 3px;
  }

  .isaretler > span {
    display: grid;
    place-items: center;
    flex: none;
    width: clamp(22px, 6.8vw, 29px);
    width: clamp(19px, calc((100cqi - 118px) / 10), 29px); /* on ilmek sayacın yanında tek satıra sığsın */
    height: 32px;
    color: var(--cizgi-guclu);
  }

  .isaretler > span :global(svg) {
    max-width: 100%;
    max-height: 100%;
  }

  .isaretler > span.yapildi {
    color: var(--murekkep);
  }

  .isaretler > span.simdi {
    position: relative;
    border-radius: 3px;
    background: var(--vurgu-zemin);
    color: var(--murekkep);
    box-shadow: inset 0 0 0 1.5px var(--vurgu-yazi);
  }

  .simdi::after {
    content: "";
    position: absolute;
    right: 4px;
    bottom: 2px;
    left: 4px;
    height: 2px;
    background: var(--vurgu);
  }

  .sayi {
    flex: none;
    margin-left: auto;
    padding-left: 9px;
    border-left: 1px solid var(--cizgi);
    color: var(--murekkep);
    font-size: clamp(14px, 4vw, 17px);
    font-weight: 700;
    font-variant-numeric: tabular-nums;
    line-height: 1.25;
    letter-spacing: -0.035em;
    white-space: nowrap;
    text-align: right;
  }

  .sayi small {
    display: block;
    margin-top: 2px;
    color: var(--ikincil);
    font-size: 12px;
    font-weight: 550;
    line-height: 1.25;
    letter-spacing: 0;
  }

  @media (max-width: 359px) {
    .sema {
      gap: 5px;
    }

    .isaretler > span {
      height: 29px;
    }

    .isaretler > span :global(svg) {
      width: 21px;
      height: 21px;
    }

    .sayi {
      padding-left: 6px;
      font-size: 14px;
    }

    .sayi small {
      font-size: 11.5px;
    }
  }

  @media (max-height: 700px) {
    .sema {
      min-height: 46px;
      padding: 6px 0;
    }
  }
</style>

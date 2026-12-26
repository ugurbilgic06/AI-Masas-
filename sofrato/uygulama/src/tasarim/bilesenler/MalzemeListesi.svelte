<script lang="ts">
  import type { Tarif } from "../../icerik/tipler";
  import { malzemeNotu, miktarYaz, oran } from "../../icerik/olcu";

  let { tarif, kisi, kisa = false, satirIci = false }: { tarif: Tarif; kisi: number; kisa?: boolean; satirIci?: boolean } = $props();
  const olcek = $derived(oran(tarif, kisi));
  const satirlar = $derived(tarif.malzemeler.map((m) => ({
    ad: m.ad, miktar: miktarYaz(m, olcek), not: malzemeNotu(m, olcek)
  })));
</script>

{#if kisa}
  <span class="ozet">{satirlar.map(({ ad, miktar }) => [ad, miktar].filter(Boolean).join(" ")).join(" · ")}</span>
{:else}
  <ul class={["malzeme-listesi", { "satir-ici": satirIci }]}>
    {#each satirlar as { ad, miktar, not }}
      <li>
        <div class="malzeme-satir">
          <span class="malzeme-ad">{ad}{#if satirIci && miktar && not} <small>{not}</small>{/if}</span>
          {#if miktar}
            {#if !satirIci}<span class="nokta" aria-hidden="true"></span>{/if}
            <span class="miktar mono">{miktar}</span>
          {:else if satirIci && not}
            <small>{not}</small>
          {/if}
        </div>
        {#if !satirIci && not}
          <span class="malzeme-not">{not}</span>
        {/if}
      </li>
    {/each}
  </ul>
{/if}

<style>
  .ozet {
    display: -webkit-box;
    -webkit-box-orient: vertical;
    -webkit-line-clamp: 2;
    line-clamp: 2;
    overflow: hidden;
    overflow-wrap: anywhere;
  }

  .malzeme-listesi {
    margin-top: 12px;
  }

  .malzeme-listesi li {
    padding: 9px 0;
  }

  .malzeme-satir {
    display: flex;
    align-items: baseline;
    gap: 10px;
    font-size: 17px;
    line-height: 1.35;
  }

  .malzeme-ad {
    min-width: 0;
    font-weight: 520;
    overflow-wrap: anywhere;
  }

  .nokta {
    flex: 1;
    min-width: 12px;
    border-bottom: 1px dotted var(--soluk);
  }

  .miktar {
    flex-shrink: 0;
    max-width: 52%;
    color: var(--tarif-yazi, var(--vurgu-yazi));
    font-weight: 680;
    text-align: end;
    overflow-wrap: anywhere;
  }

  .malzeme-not {
    display: block;
    margin-top: 2px;
    overflow-wrap: anywhere;
    color: var(--ikincil);
    font-size: 14px;
    line-height: 1.4;
  }

  .satir-ici { margin-top: 0; }
  .satir-ici li {
    min-height: 46px;
    padding: 12px 0;
    border-bottom: 1px solid var(--cizgi);
  }
  .satir-ici .malzeme-satir { gap: 11px; font-size: 16px; }
  .satir-ici .malzeme-ad { flex: 1; font-weight: 545; }
  .satir-ici .malzeme-ad::first-letter { text-transform: uppercase; }
  .satir-ici small {
    color: var(--ikincil);
    font-size: 14px;
    font-weight: 500;
    max-width: 48%;
  }
  .satir-ici .malzeme-ad small { margin-inline-start: 4px; }
  .satir-ici .miktar {
    max-width: 48%;
    font-size: 15.5px;
    font-weight: 670;
    color: var(--marka-yazi);
    font-variant-numeric: normal;
  }

  @media (max-height: 730px) {
    .satir-ici li { padding-block: 7px; min-height: 37px; }
  }
</style>

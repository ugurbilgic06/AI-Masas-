<script lang="ts">
  import type { Tarif } from "../../icerik/tipler";
  import { malzemeNotu, miktarYaz, oran } from "../../icerik/olcu";

  let { tarif, kisi, kisa = false }: { tarif: Tarif; kisi: number; kisa?: boolean } = $props();
  const olcek = $derived(oran(tarif, kisi));
  const satirlar = $derived(tarif.malzemeler.map((m) => ({
    ad: m.ad, miktar: miktarYaz(m, olcek), not: malzemeNotu(m, olcek)
  })));
</script>

{#if kisa}
  <span class="ozet">{satirlar.map(({ ad, miktar }) => [ad, miktar].filter(Boolean).join(" ")).join(" · ")}</span>
{:else}
  <ul class="malzeme-listesi">
    {#each satirlar as { ad, miktar, not }}
      <li>
        <div class="malzeme-satir">
          <span class="malzeme-ad">{ad}</span>
          {#if miktar}
            <span class="nokta" aria-hidden="true"></span>
            <span class="miktar mono">{miktar}</span>
          {/if}
        </div>
        {#if not}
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
</style>

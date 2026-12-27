<script lang="ts">
  // Listelerde tek tarif: küçük fotoğraf, ad ve süre · seviye. Sağda isteğe bağlı eylem düğmeleri.
  import type { Snippet } from "svelte";
  import { t } from "../../dil/dil";
  import type { Tarif } from "../../icerik/tipler";
  import TarifGorsel from "./TarifGorsel.svelte";

  let {
    tarif,
    ac,
    bilgi,
    sag,
    kare = null,
    boyut = 72,
  }: { tarif: Tarif; ac?: () => void; bilgi?: Snippet; sag?: Snippet; kare?: string | null; boyut?: number } = $props();

  const meta = $derived([tarif.sure_dk ? t("{0} dk", tarif.sure_dk) : "", tarif.seviye ? t(tarif.seviye) : ""].filter(Boolean).join(" · "));
</script>

<div class="tarif-satiri">
  <button type="button" class="ac" onclick={ac} disabled={!ac}>
    <span class="resim" style:--boyut="{boyut}px" style:--tarif={tarif.renk || "var(--vurgu)"}>
      <TarifGorsel {tarif} {kare} />
    </span>
    <span class="metin">
      <span class="ad uzun-ad">{tarif.baslik}</span>
      {#if bilgi}
        {@render bilgi()}
      {:else if meta}
        <span class="meta">{meta}</span>
      {/if}
    </span>
  </button>
  {#if sag}
    <span class="sag">{@render sag()}</span>
  {/if}
</div>

<style>
  .tarif-satiri {
    display: flex;
    min-width: 0;
    align-items: center;
    gap: 8px;
  }

  .ac {
    display: flex;
    min-width: 0;
    flex: 1;
    align-items: center;
    gap: 14px;
    padding: 10px 0;
    color: var(--murekkep);
    text-align: start;
  }

  .ac:disabled {
    opacity: 1;
  }

  .resim {
    position: relative;
    display: block;
    overflow: hidden;
    width: var(--boyut);
    height: var(--boyut);
    flex: 0 0 var(--boyut);
    border-radius: 13px;
    background: var(--tarif);
  }

  .resim :global(.gorsel) {
    width: 100%;
    height: 100%;
  }

  .metin {
    display: flex;
    min-width: 0;
    flex: 1;
    flex-direction: column;
    align-items: flex-start;
    gap: 5px;
  }

  .ad {
    font-family: var(--baslik);
    font-size: 18px;
    font-weight: 550;
    line-height: 1.18;
    letter-spacing: -0.027em;
    overflow-wrap: anywhere;
  }

  .meta {
    color: var(--ikincil);
    font-size: 13px;
    font-weight: 600;
    line-height: 1.35;
  }

  .sag {
    display: flex;
    flex: none;
    align-items: center;
    gap: 2px;
  }
</style>

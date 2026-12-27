<script lang="ts">
  import { ui } from "../../cekirdek/uygulama.svelte";
  import { t } from "../../dil/dil";
  import type { aileTurleri } from "../../icerik/gruplar";
  import { enstrumanAdi } from "../../icerik/katalog";
  import { kartResmi } from "../resimler";
  import EnstrumanResmi from "./EnstrumanResmi.svelte";
  import Simge from "./Simge.svelte";

  let { aile, turler, toplam, ilkSecim }: { aile: string; turler: ReturnType<typeof aileTurleri>; toplam: number; ilkSecim?: boolean } = $props();
</script>

<div class="bolum-baslik">
  <h2 class="h2">{t("{0} alt tür", turler.length)}</h2>
  <button type="button" class="tumu" onclick={() => ui.git({ ad: "koleksiyon", ilkSecim, k: { tur: "aile", id: aile, tumu: true } })}>
    {t("Tümü")} · {toplam}<Simge ad="sag" boyut={15} />
  </button>
</div>
<ul class="turler">
  {#each turler as { tur, liste } (tur.id)}
    {const resim = $derived(kartResmi(liste))}
    {const adlar = $derived(resim ? [resim, ...liste.filter((e) => e !== resim)].slice(0, 2) : [])}
    <li>
      <button type="button" class="kart alt-tur" data-alttur={tur.id} onclick={() => ui.git({ ad: "koleksiyon", ilkSecim, k: { tur: "aile", id: aile, altTur: tur.id } })}>
        {#if resim}<span class="cizim"><EnstrumanResmi e={resim} /></span>{/if}
        <span class="dolgu">
          <b>{t(tur.ad)}</b>
          <small>{t("{0} çalgı", liste.length)} · {adlar.map(enstrumanAdi).join(", ")}</small>
        </span>
        <Simge ad="sag" boyut={16} />
      </button>
    </li>
  {/each}
</ul>

<style>
  .bolum-baslik { align-items: center; margin: 20px 0 8px; }
  .tumu, .alt-tur { display: flex; align-items: center; }
  .tumu { flex: none; color: var(--vurgu-yazi); gap: 4px; font-size: 14px; font-weight: 600; }
  .turler { display: grid; gap: 11px; }
  .alt-tur { width: 100%; text-align: start; padding: 10px; gap: 12px; }
  .cizim { flex: 0 0 29%; height: 84px; max-width: 110px; overflow: hidden; border-radius: 15px; }
  b { font: 600 20px/1.14 var(--baslik); letter-spacing: -0.5px; }
  .dolgu small { font-size: 12px; }
  .alt-tur > :global(svg:last-child) { color: var(--vurgu-yazi); }
</style>

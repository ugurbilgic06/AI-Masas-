<script lang="ts">
  import { ui } from "../../cekirdek/uygulama.svelte";
  import { t } from "../../dil/dil";
  import { enstrumanAdi } from "../../icerik/katalog";
  import { ulkeAdi } from "../../icerik/kesif";
  import type { ulkeGruplari } from "../../icerik/gruplar";
  import { ULKE_CALGISI } from "../alanlar";
  import { kapak, kartResmi } from "../resimler";
  import Bayrak from "./Bayrak.svelte";
  import EnstrumanResmi from "./EnstrumanResmi.svelte";
  import Simge from "./Simge.svelte";

  let { ulkeler }: { ulkeler: ReturnType<typeof ulkeGruplari> } = $props();
</script>

<ul class="ulkeler">
  {#each ulkeler as { kod, bolge, liste } (kod)}
    {const resim = $derived(kartResmi(liste, ULKE_CALGISI[kod]))}
    {const manzara = $derived(kapak(kod))}
    <li class={{ genis: !!manzara }}>
      <button type="button" class="kart ulke" data-ulke={kod} onclick={() => ui.git({ ad: "koleksiyon", k: { tur: "ulke", id: kod, bolge } })}>
        {#if manzara}
          <img class="kapak" src={manzara} alt="" />
        {:else if resim}
          <span class="cizim"><EnstrumanResmi e={resim} /></span>
        {/if}
        <span class="bilgi">
          <Bayrak {kod} />
          <span class="dolgu">
            <b>{ulkeAdi(kod)}</b>
            <small>{t("{0} çalgı", liste.length)}{#if manzara && resim}{" · "}{enstrumanAdi(resim)}{/if}</small>
          </span>
          {#if manzara}<Simge ad="sag" boyut={16} />{/if}
        </span>
      </button>
    </li>
  {/each}
</ul>

<style>
  .ulkeler { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 11px; margin-top: 16px; }
  .genis { grid-column: 1 / -1; }
  .ulke { width: 100%; height: 100%; display: flex; flex-direction: column; overflow: hidden; text-align: start; }
  .cizim { width: 100%; height: 101px; }
  .kapak { display: block; width: 100%; }
  .bilgi { width: 100%; display: flex; flex: 1; align-items: center; gap: 9px; padding: 11px; font-size: 14px; }
  .bilgi :global(svg) { color: var(--vurgu-yazi); }
  b { font: 600 18px/1.14 var(--baslik); letter-spacing: -0.5px; -webkit-hyphens: auto; hyphens: auto; }
  .genis b { font-size: 21px; }
  .bilgi small { font-size: 12px; margin-top: 1px; }
  @media (max-width: 360px) {
    .bilgi { gap: 6px; padding: 9px; font-size: 12px; }
    b { font-size: 16px; }
  }
</style>

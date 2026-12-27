<script lang="ts">
  import { ui } from "../../cekirdek/uygulama.svelte";
  import { t } from "../../dil/dil";
  import { aileTurleri, ulkeGruplari } from "../../icerik/gruplar";
  import { secenekKisa } from "../../icerik/kesif";
  import { AILE_CALGISI, BOLGE_ALAN } from "../alanlar";
  import { kartResmi } from "../resimler";
  import EnstrumanResmi from "./EnstrumanResmi.svelte";

  let { tur, raf = false }: { tur: "aile" | "bolge"; raf?: boolean } = $props();
  const k = $derived(ui.katalog);
  const ulkeler = $derived(tur === "bolge" ? ulkeGruplari(k) : []);
  const gruplar = $derived(tur === "aile" ? k.aileler : k.bolgeler);
</script>

<ul class={[tur === "aile" ? "aileler" : "bolgeler", { raf }]}>
  {#each gruplar as grup (grup.id)}
    {const id = $derived(grup.id)}
    {const liste = $derived(k.enstrumanlar.filter((e) => e[tur] === id))}
    {const alan = $derived(tur === "aile" ? id : (BOLGE_ALAN[id]?.alan ?? "telli"))}
    {const resim = $derived(kartResmi(liste, tur === "aile" ? AILE_CALGISI[id] : BOLGE_ALAN[id]?.resim))}
    {const sayi = $derived(tur === "aile" ? aileTurleri(k, id).length : ulkeler.filter((u) => u.bolge === id).length)}
    <li>
      <button type="button" class="{tur} alan aile-{alan}" data-grup={id} onclick={() => ui.git({ ad: "koleksiyon", k: { tur, id } })}>
        <b>{secenekKisa(grup)}</b>
        <small class="sayi">{#if sayi}{tur === "aile" ? t("{0} alt tür", sayi) : t("{0} ülke", sayi)}{" · "}{/if}{t("{0} çalgı", liste.length)}</small>
        {#if resim}<span class="cizim"><EnstrumanResmi e={resim} zemin={false} olcek={1} /></span>{/if}
      </button>
    </li>
  {/each}
</ul>

<style>
  ul { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 11px; }
  .raf {
    grid-template-columns: none;
    grid-auto-flow: column;
    grid-auto-columns: 45%;
    overflow-x: auto;
    scrollbar-width: none;
    margin-inline: calc(-1 * var(--kenar));
    padding: 2px var(--kenar) 7px;
    scroll-snap-type: x proximity;
    scroll-padding-inline: var(--kenar);
  }
  .raf::-webkit-scrollbar { display: none; }
  li { scroll-snap-align: start; }
  button {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    width: 100%;
    height: 100%;
    min-height: 156px;
    padding: 12px 12px 5px;
    border-radius: 18px;
    box-shadow: var(--golge-kart);
    text-align: start;
  }
  b { font: 600 19px/1.08 var(--baslik); letter-spacing: -0.5px; -webkit-hyphens: auto; hyphens: auto; }
  small { font-size: 12px; margin: 4px 0 3px; }
  .cizim { margin-top: auto; align-self: flex-end; width: 93%; height: 89px; margin-inline-end: -6px; }
</style>

<script lang="ts">
  // Enstrümanın rozeti: Tam okul enstrümanlarında çizgi simgesi, diğerlerinde adın baş harfi; zemin ailenin rengi.
  import type { Enstruman } from "../../icerik/tipler";
  import { enstrumanAdi } from "../../icerik/katalog";
  import { enstrumanSimgesi } from "../simgeler";
  import Simge from "./Simge.svelte";

  let { e, boyut = 52 }: { e: Enstruman; boyut?: number } = $props();
  const simge = $derived(enstrumanSimgesi(e.id));
  const harf = $derived(enstrumanAdi(e).trim().charAt(0).toLocaleUpperCase());
</script>

<span class="rozet" style:--renk={`var(--aile-${e.aile}, var(--vurgu))`} style:width="{boyut}px" style:height="{boyut}px" aria-hidden="true">
  {#if simge}
    <Simge ad={simge} boyut={Math.round(boyut * 0.62)} kalinlik={1.6} />
  {:else}
    <span class="harf" style:font-size="{Math.round(boyut * 0.56)}px">{harf}</span>
  {/if}
</span>

<style>
  .rozet {
    position: relative;
    display: inline-grid;
    flex: none;
    place-items: center;
    overflow: hidden;
    border-radius: 30%;
    background: color-mix(in srgb, var(--renk) 13%, var(--beyaz));
    color: var(--renk);
    box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--renk) 22%, transparent);
  }

  :global([data-gorunum="koyu"]) .rozet {
    background: color-mix(in srgb, var(--renk) 26%, var(--beyaz));
    color: color-mix(in srgb, var(--renk) 45%, white);
  }

  .harf {
    font-family: var(--baslik);
    line-height: 1;
    transform: translateY(0.04em);
  }
</style>

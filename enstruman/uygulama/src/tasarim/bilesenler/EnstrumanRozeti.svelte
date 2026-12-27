<script lang="ts">
  // Enstrümanın kare rozeti: aile renk alanında çizim (Tam okul) ya da aile resmi. Listeler ve küçük kartlar için.
  import type { Enstruman } from "../../icerik/tipler";
  import EnstrumanResmi from "./EnstrumanResmi.svelte";

  let { e, boyut = 52 }: { e: Enstruman; boyut?: number } = $props();
</script>

<span class="rozet-kare" style:width="{boyut}px" style:height="{boyut}px" style:border-radius="{Math.round(boyut * 0.22)}px">
  <EnstrumanResmi {e} olcek={0.96} />
</span>

<style>
  .rozet-kare {
    position: relative;
    display: inline-block;
    flex: none;
    overflow: hidden;
    isolation: isolate;
  }
</style>

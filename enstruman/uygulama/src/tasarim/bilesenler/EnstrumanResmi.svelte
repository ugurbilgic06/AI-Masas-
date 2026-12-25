<script lang="ts">
  // Sıra: SVG gravür (altı çalgı), yoksa webp çizim, yoksa aile simgesi.
  import type { Enstruman } from "../../icerik/tipler";
  import { AILE_RESIM, ENSTRUMAN_CIZIM } from "../resimler";

  // Kimlik = dosya adı (src/varliklar/cizim/<id>.webp).
  const WEBP = import.meta.glob<string>("../../varliklar/cizim/*.webp", { eager: true, query: "?url", import: "default" });

  let {
    e,
    olcek = 0.92,
    zemin = true,
  }: { e: Enstruman; olcek?: number; zemin?: boolean } = $props();
  const cizim = $derived(ENSTRUMAN_CIZIM[e.id]);
  const resim = $derived(WEBP[`../../varliklar/cizim/${e.id}.webp`]);
</script>

<span class={["alan", `aile-${e.aile}`, "resim", { zemin, tanis: e.katman === "tanis" }]} aria-hidden="true">
  {#if cizim}
    <svg class="nesne" viewBox="0 0 600 420" style:width="{olcek * 100}%" style:height="{olcek * 100}%">{@html cizim}</svg>
  {:else if resim}
    <img class="nesne" src={resim} alt="" decoding="async" style:width="{olcek * 100}%" style:height="{olcek * 100}%" />
  {:else}
    <svg
      class="aile"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width="1.5"
      stroke-linecap="round"
      stroke-linejoin="round">{@html AILE_RESIM[e.aile] ?? AILE_RESIM.telli}</svg
    >
  {/if}
</span>

<style>
  .resim {
    display: grid;
    place-items: center;
    grid-template: minmax(0, 1fr) / minmax(0, 1fr);
    width: 100%;
    height: 100%;
    background: transparent;
    color: #ffebbd;
  }
  .zemin {
    background: var(--parsomen);
    color: var(--bal-yazi);
  }
  .nesne {
    overflow: visible;
    object-fit: contain;
    filter: drop-shadow(-3px 4px 3px #49210359);
  }
  .aile {
    width: 50%;
    height: 50%;
  }
</style>

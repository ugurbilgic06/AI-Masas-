<script lang="ts">
  // Enstrümanın görsel alanı: ailenin renk alanı, üstünde Tam okul enstrümanlarında çizim, diğerlerinde aile resmi.
  // Fotoğraf ya da üretilmiş görsel olmadan da bitmiş görünür. Boyutu kapsayan öğe belirler (genişlik ve yükseklik %100).
  import type { Enstruman } from "../../icerik/tipler";
  import { AILE_RESIM, ENSTRUMAN_CIZIM, KIVILCIM } from "../resimler";

  let {
    e,
    kivilcim = false,
    olcek = 0.92,
    daire = true,
  }: { e: Enstruman; kivilcim?: boolean; olcek?: number; daire?: boolean } = $props();
  const cizim = $derived(ENSTRUMAN_CIZIM[e.id]);
</script>

<span class={["alan", `aile-${e.aile}`, "resim", { daire, tanis: e.katman === "tanis" }]} aria-hidden="true">
  {#if cizim}
    <svg class="nesne" viewBox="0 0 120 120" style:width="{olcek * 100}%" style:height="{olcek * 100}%">{@html cizim}</svg>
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
  {#if kivilcim}
    <svg class="kivilcim bas" viewBox="0 0 24 24" fill="currentColor">{@html KIVILCIM}</svg>
    <svg class="kivilcim son" viewBox="0 0 24 24" fill="currentColor">{@html KIVILCIM}</svg>
  {/if}
</span>

<style>
  .resim {
    display: grid;
    place-items: center;
    width: 100%;
    height: 100%;
  }

  /* Arkada yumuşak beyaz daire: çizime derinlik verir. */
  .daire::before {
    position: absolute;
    z-index: -1;
    width: 75%;
    aspect-ratio: 1;
    border-radius: 50%;
    background: rgb(255 255 255 / 26%);
    content: "";
    transform: translate(22%, 18%);
  }

  .tanis::after {
    position: absolute;
    z-index: -1;
    inset: 0;
    background: rgb(255 255 255 / 21%);
    content: "";
  }

  .nesne {
    position: relative;
    z-index: 1;
  }

  .aile {
    width: 50%;
    height: 50%;
  }

  .kivilcim {
    position: absolute;
    z-index: 2;
    width: 14%;
    max-width: 26px;
    height: auto;
    aspect-ratio: 1;
  }

  .kivilcim.bas {
    inset-block-start: 15%;
    inset-inline-start: 11%;
  }

  .kivilcim.son {
    width: 10%;
    max-width: 18px;
    inset-block-end: 12%;
    inset-inline-end: 10%;
  }
</style>

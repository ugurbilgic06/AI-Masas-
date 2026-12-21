<script lang="ts">
  // Rehberin yüzü: gece zemininde altın simge (ay, yıldız, kuyruklu yıldız). Konuşurken halka nefes alır.
  import type { Rehber } from "../../okuma/rehberler";
  import Simge from "./Simge.svelte";

  let { rehber, boyut = 44, konusuyor = false }: { rehber: Rehber; boyut?: number; konusuyor?: boolean } = $props();
</script>

<span class={["yuz", rehber.id, { konusuyor }]} style:--boyut={`${boyut}px`} aria-hidden="true">
  <Simge ad={rehber.simge} boyut={Math.round(boyut * 0.5)} kalinlik={1.7} />
</span>

<style>
  .yuz {
    position: relative;
    display: inline-grid;
    flex: 0 0 var(--boyut);
    place-items: center;
    width: var(--boyut);
    height: var(--boyut);
    border-radius: 50%;
    background: radial-gradient(circle at 32% 28%, #3b3156 0%, #1b1628 62%, #110e19 100%);
    box-shadow: inset 0 0 0 1px rgb(227 194 127 / 38%);
    color: #e9cc8e;
  }
  .orion {
    background: radial-gradient(circle at 32% 28%, #2a3a5a 0%, #161b2c 62%, #0e1019 100%);
  }
  .nova {
    background: radial-gradient(circle at 32% 28%, #4a2d4f 0%, #22162a 62%, #140e19 100%);
  }
  .yuz::after {
    position: absolute;
    inset: -4px;
    border: 2px solid rgb(227 194 127 / 70%);
    border-radius: 50%;
    content: "";
    opacity: 0;
    transform: scale(0.92);
    transition:
      opacity 200ms var(--egri),
      transform 200ms var(--egri);
  }
  .konusuyor::after {
    opacity: 1;
    animation: nefes 1.4s ease-in-out infinite;
  }
  @keyframes nefes {
    0%,
    100% {
      transform: scale(0.96);
      opacity: 0.55;
    }
    50% {
      transform: scale(1.06);
      opacity: 1;
    }
  }
</style>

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
  background: var(--selene);
  box-shadow: var(--rehber-golge);
  color: var(--gok-altin);
}

.orion {
  background: var(--orion);
}

.nova {
  background: var(--nova);
}

.yuz::before,
.yuz::after {
  position: absolute;
  border-radius: 50%;
  content: "";
  pointer-events: none;
}

.yuz::before {
  inset: 9%;
  border: 1px solid var(--gok-ince);
}

.yuz::after {
  inset: -5px;
  border: 2px solid var(--kamera-vurgu);
  opacity: 0;
  transform: scale(0.94);
  transition:
    opacity 200ms var(--egri),
    transform 200ms var(--egri);
}

.konusuyor::after {
  opacity: 1;
  transform: scale(1);
  animation: nefes 2s ease-in-out infinite;
}

@keyframes nefes {
  0%,
  100% {
    transform: scale(0.98);
    opacity: 0.58;
  }

  50% {
    transform: scale(1.07);
    opacity: 1;
  }
}

@media (prefers-reduced-motion: reduce) {
  .konusuyor::after {
    opacity: 1;
    transform: none;
  }
}
</style>

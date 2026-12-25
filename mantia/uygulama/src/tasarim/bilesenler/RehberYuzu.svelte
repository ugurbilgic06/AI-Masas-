<script lang="ts">
  // Rehberin yüzü: mine işli madalyon (ay, yıldız, kuyruklu yıldız); tasarim/nesneler/uret.py ile çizilir. Konuşurken halka nefes alır.
  import type { Rehber } from "../../okuma/rehberler";
  import { nesneResmi } from "./Nesne.svelte";

  let { rehber, boyut = 44, konusuyor = false }: { rehber: Rehber; boyut?: number; konusuyor?: boolean } = $props();
</script>

<span class={["yuz", rehber.id, { konusuyor }]} style:--boyut={`${boyut}px`} aria-hidden="true">
  <img src={nesneResmi(`rehber-${rehber.id}`, boyut <= 48)} alt="" draggable="false" />
</span>

<style>
.yuz {
  position: relative;
  display: inline-grid;
  flex: 0 0 var(--boyut);
  place-items: center;
  width: var(--boyut);
  height: var(--boyut);
}

/* Resimde madalyonun çevresinde gölge payı vardır: madalyonun kendisi kutuyu doldurur. */
img {
  width: 116%;
  max-width: none;
}

.yuz::after {
  position: absolute;
  border-radius: 50%;
  content: "";
  pointer-events: none;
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

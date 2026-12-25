<script lang="ts">
  // Tutulmanın kendisi: Güneş'in önüne geçen Ay (tam, halkalı, parçalı) ya da Dünya'nın gölgesinde kızaran, yarısı kararan
  // Ay. Boyu kabı verir; süstür, adı yanında yazar.
  import type { Tutulma } from "../../gok/gunluk";
  import { nesneResmi } from "./Nesne.svelte";

  let { x }: { x: Pick<Tutulma, "tur" | "cesit"> } = $props();
</script>

<span class={["tutulma", x.tur, x.cesit]} aria-hidden="true">
  {#if x.tur === "solar"}
    <i class="hale"></i>
    <i class="gunes"></i>
    <i class="golge"></i>
  {:else}
    <img src={nesneResmi("ay")} alt="" draggable="false" decoding="async" />
    <i class="ortu"></i>
  {/if}
</span>

<style>
.tutulma {
  position: relative;
  display: block;
  width: 100%;
  aspect-ratio: 1;
}

i,
img {
  position: absolute;
  inset: 0;
  border-radius: 50%;
}

img {
  width: 100%;
  height: 100%;
  background: var(--ay-karanlik);
  box-shadow: var(--ay-golge);
}

.hale {
  inset: -22%;
  background: var(--gunes-hale);
}

.gunes {
  background: var(--gunes-isik);
}

.golge {
  background: var(--tutulma-golge);
}

.annular .golge {
  inset: 8%;
}

.partial .golge {
  transform: translate(-34%, -20%);
}

/* Güneş'in dışında kalan Ay görünmez: parçalı tutulmada gölge Güneş'in kenarında kesilir. */
.solar.partial {
  overflow: hidden;
  border-radius: 50%;
  box-shadow: var(--ay-golge);
}

.solar.partial .hale {
  display: none;
}

.ortu {
  background: var(--tutulma-kizil);
}

.lunar.partial .ortu {
  background: var(--tutulma-yari);
}

.lunar.penumbral .ortu {
  background: var(--tutulma-los);
}
</style>

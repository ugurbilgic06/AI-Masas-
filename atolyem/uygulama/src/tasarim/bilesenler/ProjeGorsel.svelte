<script lang="ts">
  // Projenin fotoğrafı: önce kullanıcının son dersindeki kendi işi, yoksa projenin örnek fotoğrafı,
  // o da yoksa projenin renginde şema deseni.
  import Simge from "./Simge.svelte";
  import { projeFoto } from "../../icerik/gorseller";
  import type { Proje } from "../../icerik/tipler";

  let { proje, kare = null, konum = "50% 50%" }: { proje: Proje; kare?: string | null; konum?: string } = $props();
  const kaynak = $derived(kare ?? projeFoto(proje));
  // Sunucudan gelen fotoğraf açılamazsa (çevrimdışı) aynı adres bir daha denenmez, desen çizilir.
  let bozuk = $state<string | null>(null);
</script>

{#if kaynak && kaynak !== bozuk}
  <img src={kaynak} alt="" style:object-position={kare ? "50% 50%" : konum} draggable="false" onerror={() => (bozuk = kaynak)} />
{:else}
  <div class="desen" aria-hidden="true">
    {#each { length: 5 } as _}<Simge isaret="sik" boyut={26} kalinlik={2} />{/each}
  </div>
{/if}

<style>
  img,
  .desen {
    width: 100%;
    height: 100%;
    object-fit: cover;
  }

  .desen {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 7px;
    overflow: hidden;
    background-color: var(--vurgu-zemin);
    background-image: var(--kareli-kagit);
    background-position: center;
    color: var(--vurgu-yazi);
  }

  .desen :global(svg) {
    flex: none;
  }

  .desen :global(svg:nth-child(3)) {
    color: var(--murekkep);
  }
</style>

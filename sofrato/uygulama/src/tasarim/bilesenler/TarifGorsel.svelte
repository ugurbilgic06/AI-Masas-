<script lang="ts">
  // Tarifin fotoğrafı: önce kullanıcının son dersindeki kendi işi, yoksa tarifin örnek fotoğrafı,
  // o da yoksa tarifin renginde şema deseni.
  import { tarifFoto } from "../../icerik/gorseller";
  import type { Tarif } from "../../icerik/tipler";

  let { tarif, kare = null, konum = "50% 50%" }: { tarif: Tarif; kare?: string | null; konum?: string } = $props();
  const kaynak = $derived(kare ?? tarifFoto(tarif));
  // Sunucudan gelen fotoğraf açılamazsa (çevrimdışı) aynı adres bir daha denenmez, desen çizilir.
  let bozuk = $state<string | null>(null);
</script>

{#if kaynak && kaynak !== bozuk}
  <img src={kaynak} alt="" style:object-position={kare ? "50% 50%" : konum} draggable="false" onerror={() => (bozuk = kaynak)} />
{:else}
  <div class="desen" aria-hidden="true">
    <span class="harf">{tarif.baslik.charAt(0)}</span>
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
    gap: 6px;
    background: var(--vurgu-zemin);
    color: var(--vurgu-yazi);
  }
</style>

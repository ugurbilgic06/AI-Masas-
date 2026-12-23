<script lang="ts">
  import type { Proje } from "../../icerik/tipler";
  import { kareAl } from "../../cekirdek/depo";
  import ProjeKart from "./ProjeKart.svelte";

  let { liste, kare = false }: { liste: Proje[]; kare?: boolean } = $props();
</script>

<div class="izgara">
  {#each liste as p (p.id)}
    <ProjeKart proje={p} kare={kare ? kareAl(p.id) : null} />
  {/each}
</div>

<style>
  .izgara {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 17px 14px;
    margin-inline: var(--kenar);
  }
</style>

<script lang="ts">
  import HesapYollari from "./HesapYollari.svelte";
  import ServisUyarisi from "./ServisUyarisi.svelte";

  let { baslik }: { baslik: string } = $props();
</script>

<header class="ust-cubuk ust-marka">
  <h1 class="baslik">{baslik}</h1>
  <HesapYollari />
</header>
<ServisUyarisi />

<style>
  .ust-marka {
    flex-wrap: wrap;
    gap: 4px;
  }

  .baslik {
    font-size: clamp(28px, 8.7vw, 38px);
  }
</style>

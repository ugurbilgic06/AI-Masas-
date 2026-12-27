<script lang="ts">
  import { bayrak } from "../resimler";
  let { kod }: { kod: string } = $props();
</script>

{#if bayrak(kod)}
  <img src={bayrak(kod)} alt="" />
{/if}

<style>
  img { flex: none; width: 2em; height: 1.35em; border-radius: 4px; object-fit: cover; box-shadow: 0 0 0 1px #48220622; }
</style>

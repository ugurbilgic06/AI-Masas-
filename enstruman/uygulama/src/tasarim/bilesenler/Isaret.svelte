<script lang="ts">
  let { boyut = 32 }: { boyut?: number } = $props();
</script>

<svg width={boyut} height={boyut} aria-hidden="true" viewBox="0 0 50 50" style="filter:drop-shadow(0 2px 2px #28120455)">
  <use href="#atolye-isaret" />
</svg>

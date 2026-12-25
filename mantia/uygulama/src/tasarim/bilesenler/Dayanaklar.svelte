<script lang="ts">
  // Bir yorum bölümünün neye dayandığı: gezegen, açı ya da sayı etiketleri.
  import type { Etiket } from "../../icerik/dayanaklar";

  let { etiketler }: { etiketler: Etiket[] } = $props();
</script>

{#if etiketler.length}
  <ul class="dayanaklar">
    {#each etiketler as e (e.ad)}
      <li>{#if e.glif}<span class="isaret" aria-hidden="true">{e.glif}</span>{/if}{e.ad}</li>
    {/each}
  </ul>
{/if}

<style>
.dayanaklar {
  display: flex;
  flex-wrap: wrap;
  gap: 0.25rem 1rem;
}

li {
  display: inline-flex;
  align-items: baseline;
  gap: 0.375rem;
  max-width: 100%;
  color: var(--ikincil);
  font-size: 0.9375rem;
  font-weight: 620;
  line-height: 1.3;
  overflow-wrap: anywhere;
}

li .isaret {
  color: var(--vurgu-yazi);
  font-size: 1rem;
  font-weight: 700;
}
</style>

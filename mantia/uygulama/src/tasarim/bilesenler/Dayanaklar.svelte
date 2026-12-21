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
  gap: 0.375rem;
}

li {
  display: inline-flex;
  align-items: center;
  gap: 0.375rem;
  max-width: 100%;
  min-height: 1.75rem;
  padding: 0.1875rem 0.625rem;
  border: 1px solid var(--vurgu-sinir);
  border-radius: 99px;
  background: var(--vurgu-zemin);
  color: var(--vurgu-yazi);
  font-size: 0.875rem;
  font-weight: 640;
  line-height: 1.3;
  overflow-wrap: anywhere;
}

li .isaret {
  font-size: 0.9375rem;
  font-weight: 700;
}
</style>

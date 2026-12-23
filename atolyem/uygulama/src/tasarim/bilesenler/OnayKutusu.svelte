<script lang="ts">
  // Onay ve açık rıza kutusu: ilk açılıştaki rıza ekranı ve desen okuma kullanır.
  import type { Snippet } from "svelte";
  import Simge from "./Simge.svelte";

  let { checked = $bindable(false), children }: { checked?: boolean; children: Snippet } = $props();
</script>

<label class="kutu">
  <input type="checkbox" bind:checked />
  <span class="kare" aria-hidden="true"><Simge ad="tamam" boyut={16} kalinlik={2.6} /></span>
  <span>{@render children()}</span>
</label>

<style>
  .kutu {
    position: relative;
    display: grid;
    grid-template-columns: 25px minmax(0, 1fr);
    align-items: start;
    gap: 10px;
    min-height: 52px;
    padding: 12px 0;
    border-top: 1px solid var(--cizgi);
    color: var(--murekkep);
    font-size: 15px;
    font-weight: 600;
    line-height: 1.47;
    cursor: pointer;
    touch-action: manipulation;
  }

  .kutu input {
    position: absolute;
    top: 4px;
    left: -9px;
    width: 44px;
    height: 44px;
    opacity: 0;
  }

  .kutu > span:last-child {
    min-width: 0;
    overflow-wrap: anywhere;
  }

  .kutu :global(.bag) {
    color: var(--marka);
    font-weight: 800;
    line-height: inherit;
    text-align: inherit;
    vertical-align: baseline;
    margin-block: -10px;
  }

  .kare {
    pointer-events: none;
    display: grid;
    place-items: center;
    width: 25px;
    height: 25px;
    margin-top: 1px;
    border-radius: 7px;
    border: 2px solid var(--soluk);
    background: var(--alan);
    color: var(--saydam);
  }

  .kare :global(svg) {
    width: 19px;
    height: 19px;
    transform: scale(0.8);
    transition: transform var(--hizli) var(--egri);
  }

  .kutu input:checked + .kare {
    background: var(--marka);
    border-color: var(--marka);
    color: var(--marka-yazi);
  }

  .kutu input:checked + .kare :global(svg) {
    transform: scale(1);
  }

  .kutu input:focus-visible + .kare {
    outline: 2px solid var(--murekkep);
    outline-offset: 3px;
  }
</style>

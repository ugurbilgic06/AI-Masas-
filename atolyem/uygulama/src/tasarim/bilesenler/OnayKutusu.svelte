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
    grid-template-columns: 26px 1fr;
    gap: 12px;
    padding: 14px 0;
    border-top: 1px solid var(--cizgi);
    font-size: 15.5px;
    line-height: 1.45;
    cursor: pointer;
  }
  .kutu input {
    position: absolute;
    opacity: 0;
    width: 1px;
    height: 1px;
  }
  .kare {
    width: 24px;
    height: 24px;
    margin-top: 1px;
    display: grid;
    place-items: center;
    border-radius: 6px;
    box-shadow: inset 0 0 0 1.5px var(--murekkep);
    color: transparent;
    transition: background var(--hizli) var(--egri);
  }
  .kutu input:checked + .kare {
    background: var(--murekkep);
    color: var(--beyaz);
  }
  .kutu input:focus-visible + .kare {
    outline: 2px solid var(--murekkep);
    outline-offset: 3px;
  }
</style>

<script lang="ts">
  // Yerel onay kutusu klavyeyle ve ekran okuyucuyla kullanılabilir.
  import type { Snippet } from "svelte";
  import Simge from "./Simge.svelte";

  let { checked = $bindable(false), children }: { checked?: boolean; children: Snippet } = $props();
</script>

<label class="kutu">
  <input type="checkbox" bind:checked />
  <span class="kare" aria-hidden="true">
    <Simge ad="tamam" boyut={16} kalinlik={2.6} />
  </span>
  <span class="metin">{@render children()}</span>
</label>

<style>
  .kutu {
    position: relative;
    display: grid;
    grid-template-columns: 24px minmax(0, 1fr);
    align-items: start;
    gap: 12px;
    min-height: 44px;
    padding: 13px 0;
    box-sizing: border-box;
    color: var(--murekkep);
    font-family: var(--govde);
    font-size: 15px;
    font-weight: 480;
    line-height: 1.5;
    cursor: pointer;
    touch-action: manipulation;
  }

  input {
    position: absolute;
    top: 13px;
    left: 0;
    width: 1px;
    height: 1px;
    padding: 0;
    margin: 0;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }

  .kare {
    display: grid;
    place-items: center;
    width: 24px;
    height: 24px;
    box-sizing: border-box;
    border: 1.5px solid var(--ikincil);
    border-radius: 7px;
    background: var(--beyaz);
    color: var(--beyaz);
    transition:
      background-color var(--hizli) var(--egri),
      border-color var(--hizli) var(--egri);
  }

  .kare :global(svg) {
    opacity: 0;
    transform: scale(0.75);
    transition:
      opacity var(--hizli) var(--egri),
      transform var(--hizli) var(--egri);
  }

  input:checked + .kare {
    border-color: var(--vurgu);
    background: var(--vurgu);
  }

  input:checked + .kare :global(svg) {
    opacity: 1;
    transform: scale(1);
  }

  input:focus-visible + .kare {
    outline: 3px solid var(--odak);
    outline-offset: 3px;
  }

  .kutu:active .kare {
    border-color: var(--vurgu);
  }

  .metin {
    min-width: 0;
    overflow-wrap: anywhere;
  }

  .metin :global(b) {
    font-weight: 720;
  }
</style>

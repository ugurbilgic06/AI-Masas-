<script lang="ts">
  // Yerel onay kutusu klavyeyle ve ekran okuyucuyla kullanılabilir.
  import type { Snippet } from "svelte";
  import Simge from "./Simge.svelte";

  let { checked = $bindable(false), children }: { checked?: boolean; children: Snippet } = $props();
</script>

<label class="kutu">
  <input type="checkbox" bind:checked />
  <span class="kare" aria-hidden="true">
    <Simge ad="tamam" boyut={18} kalinlik={2.6} />
  </span>
  <span class="metin">{@render children()}</span>
</label>

<style>
.kutu {
  position: relative;
  display: grid;
  grid-template-columns: 1.75rem minmax(0, 1fr);
  align-items: start;
  gap: 0.8125rem;
  min-height: 44px;
  padding: 1rem 0;
  color: var(--murekkep);
  font-family: var(--govde);
  font-size: 1rem;
  font-weight: 480;
  line-height: 1.5;
  cursor: pointer;
  touch-action: manipulation;
}

input {
  position: absolute;
  top: 1rem;
  inset-inline-start: 0;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
}

.kare {
  display: grid;
  place-items: center;
  width: 1.75rem;
  height: 1.75rem;
  margin-top: -0.125rem;
  border: 1px solid var(--sinir);
  border-radius: var(--kucuk-yaricap);
  background: var(--oyuk-zemin);
  box-shadow: var(--oyuk);
  color: var(--eylem-yazi);
  transition: transform var(--hizli) var(--egri);
}

.kare :global(svg) {
  opacity: 0;
  transform: scale(0.72);
  transition:
    opacity var(--hizli) var(--egri),
    transform var(--hizli) var(--egri);
}

input:checked + .kare {
  border-color: transparent;
  background: var(--eylem-isik);
  box-shadow: var(--secim-golge);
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
  transform: translateY(2px);
}

.metin {
  min-width: 0;
  overflow-wrap: anywhere;
}
</style>

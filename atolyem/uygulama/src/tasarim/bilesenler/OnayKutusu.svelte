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
    grid-template-columns: 26px minmax(0, 1fr);
    align-items: start;
    gap: 12px;
    min-height: 52px;
    padding: 12px 0;
    border-top: 1px solid var(--cizgi);
    color: var(--murekkep);
    font-size: 15.5px;
    font-weight: 440;
    line-height: 1.47;
    cursor: pointer;
    touch-action: manipulation;
  }

  .kutu input {
    position: absolute;
    top: 0;
    left: 0;
    width: 1px;
    height: 1px;
    opacity: 0;
  }

  .kutu > span:last-child {
    min-width: 0;
    overflow-wrap: anywhere;
  }

  /* Cümle içindeki bağlantı satır akışını bozmaz (WCAG 2.5.8 satır içi istisnası).
     Düğme satır içinde de blok gibi davranır; dolguyu eksi pay dengeler,
     böylece dokunma alanı büyür ama satır yüksekliği değişmez. */
  .kutu :global(.bag) {
    display: inline-block;
    min-width: 0;
    min-height: 0;
    margin: -6px 0;
    padding: 6px 0;
    font-weight: 630;
    line-height: inherit;
    text-align: inherit;
    vertical-align: baseline;
  }

  .kare {
    display: grid;
    place-items: center;
    width: 25px;
    height: 25px;
    margin-top: 1px;
    border-radius: 5px;
    box-shadow: inset 0 0 0 1.5px var(--murekkep);
    background: var(--beyaz);
    color: var(--saydam);
  }

  .kare :global(svg) {
    width: 17px;
    height: 17px;
    transform: scale(0.8);
    transition: transform var(--hizli) var(--egri);
  }

  .kutu input:checked + .kare {
    background: var(--murekkep);
    color: var(--beyaz);
  }

  .kutu input:checked + .kare :global(svg) {
    transform: scale(1);
  }

  .kutu input:focus-visible + .kare {
    outline: 2px solid var(--murekkep);
    outline-offset: 3px;
  }

  @media (max-width: 359px) {
    .kutu {
      gap: 10px;
      font-size: 15px;
    }
  }
</style>

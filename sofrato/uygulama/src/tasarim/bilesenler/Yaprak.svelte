<script lang="ts">
  // Alttan açılan sayfa (ayarlar, adımlar, bildirim). Arka plana dokununca kapanır.
  import type { Snippet } from "svelte";
  import { fade, fly } from "svelte/transition";
  import { cubicOut } from "svelte/easing";
  import Simge from "./Simge.svelte";

  let { baslik, kapat, children }: { baslik: string; kapat: () => void; children: Snippet } = $props();
</script>

<div class="perde" transition:fade={{ duration: 160 }} onclick={kapat} role="presentation"></div>
<div class="yaprak" role="dialog" aria-modal="true" aria-label={baslik} transition:fly={{ y: 420, duration: 260, easing: cubicOut, opacity: 1 }}>
  <header>
    <h2>{baslik}</h2>
    <button class="ikon-dugme" onclick={kapat} aria-label="Kapat"><Simge ad="kapat" /></button>
  </header>
  <div class="govde">
    {@render children()}
  </div>
</div>

<style>
  .perde {
    position: fixed;
    inset: 0;
    z-index: 40;
    background: var(--perde);
  }
  .yaprak {
    position: fixed;
    left: 0;
    right: 0;
    bottom: 0;
    z-index: 41;
    max-height: calc(100dvh - var(--ust) - 24px);
    display: flex;
    flex-direction: column;
    background: var(--beyaz);
    color: var(--murekkep);
    border-radius: 22px 22px 0 0;
  }
  header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 10px 8px 4px var(--kenar);
  }
  h2 {
    font-size: 22px;
    font-weight: 740;
    font-stretch: 82%;
    letter-spacing: -0.01em;
  }
  .govde {
    overflow-y: auto;
    overscroll-behavior: contain;
    padding: 4px var(--kenar) calc(18px + var(--alt));
  }
</style>

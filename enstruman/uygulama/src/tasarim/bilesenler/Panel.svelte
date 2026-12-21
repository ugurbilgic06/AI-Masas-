<script lang="ts">
  // Alttan açılan panel: arka plana dokununca ya da Kapat'la kapanır.
  import type { Snippet } from "svelte";
  import { fade, fly } from "svelte/transition";
  import { t } from "../../dil/dil";
  import Simge from "./Simge.svelte";

  let { baslik, kapat, children }: { baslik: string; kapat: () => void; children: Snippet } = $props();
</script>

<div class="perde" role="presentation" onclick={kapat} transition:fade={{ duration: 140 }}></div>
<div class="panel" role="dialog" aria-modal="true" aria-label={baslik} transition:fly={{ y: 40, duration: 260 }}>
  <span class="tutamak" aria-hidden="true"></span>
  <div class="ust">
    <h2 class="h3">{baslik}</h2>
    <button type="button" class="ikon-dugme" aria-label={t("Kapat")} onclick={kapat}><Simge ad="kapat" /></button>
  </div>
  <div class="govde">{@render children()}</div>
</div>

<style>
  .perde {
    position: fixed;
    z-index: 60;
    inset: 0;
    background: var(--perde);
  }

  .panel {
    position: fixed;
    z-index: 61;
    inset: auto 0 0;
    display: flex;
    flex-direction: column;
    max-width: 640px;
    max-height: 86%;
    margin-inline: auto;
    padding-bottom: calc(16px + var(--alt));
    border-radius: var(--r-sayfa) var(--r-sayfa) 0 0;
    background: var(--kagit);
    box-shadow: var(--golge-sayfa);
  }

  .tutamak {
    display: block;
    width: 40px;
    height: 6px;
    margin: 8px auto 0;
    border-radius: 3px;
    background: var(--cizgi);
  }

  .ust {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    padding: 6px calc(var(--kenar) - 8px) 6px var(--kenar);
  }

  .govde {
    overflow-y: auto;
    padding: 4px var(--kenar) 8px;
  }
</style>

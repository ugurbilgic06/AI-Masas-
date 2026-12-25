<script lang="ts">
  // Alttan açılan panel: arka plana dokununca ya da Kapat'la kapanır. `ayak`: küçük ekranda da görünür kalan düğmeler
  // (metin kaydırılır, düğmeler yerinde durur).
  import type { Snippet } from "svelte";
  import { fade, fly } from "svelte/transition";
  import { t } from "../../dil/dil";
  import Simge from "./Simge.svelte";

  let { baslik, kapat, children, ayak }: { baslik: string; kapat: () => void; children: Snippet; ayak?: Snippet } = $props();
</script>

<div class="perde" role="presentation" onclick={kapat} transition:fade={{ duration: 140 }}></div>
<div class="panel" role="dialog" aria-modal="true" aria-label={baslik} transition:fly={{ y: 40, duration: 260 }}>
  <span class="tutamak" aria-hidden="true"></span>
  <div class="ust">
    <h2 class="h3">{baslik}</h2>
    <button type="button" class="ikon-dugme" aria-label={t("Kapat")} onclick={kapat}><Simge ad="kapat" /></button>
  </div>
  <div class="govde">{@render children()}</div>
  {#if ayak}<div class="ayak">{@render ayak()}</div>{/if}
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
    inset: auto var(--sag) 0 var(--sol);
    display: flex;
    flex-direction: column;
    max-width: 640px;
    border: 1px solid var(--cizgi);
    max-height: min(88%, calc(100% - var(--ust) - 20px));
    margin-inline: auto;
    padding-bottom: calc(16px + var(--alt));
    border-radius: var(--r-sayfa) var(--r-sayfa) 0 0;
    background: var(--kagit);
    color: var(--murekkep); /* koyu afişin içinden açılınca onun açık yazı rengini almasın */
    box-shadow: var(--golge-sayfa);
  }

  .ust, .tutamak { flex: none; }
  .ust .h3 { font: 500 24px/1.15 var(--baslik); }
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
    flex: 1 1 auto;
    min-height: 0;
    overflow-y: auto;
    padding: 4px var(--kenar) 8px;
  }

  .ayak {
    display: grid;
    flex: none;
    gap: 8px;
    padding: 12px var(--kenar) 0;
    border-top: 1px solid var(--cizgi);
  }
</style>

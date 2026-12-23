<script lang="ts">
  import { t } from "../../cekirdek/dil";
  // Alttan açılan sayfa (ayarlar, adımlar, bildirim). Arka plana dokununca kapanır.
  import type { Snippet } from "svelte";
  import { prefersReducedMotion } from "svelte/motion";
  import { fade, fly } from "svelte/transition";
  import { cubicOut } from "svelte/easing";
  import Simge from "./Simge.svelte";

  let { baslik, kapat, children }: { baslik: string; kapat: () => void; children: Snippet } = $props();

  /** Klavye açılınca sayfa, onunla yaprak kısalır: yazılan alan ve düğmesi görünür kalsın. Pencerenin resize olayı buna
   *  yetmez, iOS 27'de sayfanın boyu (dvh) ondan sonra değişir. */
  function yazilanGorunsun(govde: HTMLElement) {
    const goz = new ResizeObserver(() => {
      const alan = document.activeElement;
      if (!alan?.matches("input, textarea")) return;
      // Önce düğme, sonra alan: ikisi birden sığmazsa alan kalır. (Düğmenin payını scroll-margin ile vermek eski WebView'da
      // işlemiyor: 109 ve 133'te ölçüldü.)
      alan.nextElementSibling?.scrollIntoView({ block: "nearest" });
      alan.scrollIntoView({ block: "nearest" });
    });
    goz.observe(govde);
    return () => goz.disconnect();
  }
</script>

<div class="perde" transition:fade={{ duration: prefersReducedMotion.current ? 0 : 160 }} onclick={kapat} role="presentation"></div>
<div class="yaprak" role="dialog" aria-modal="true" aria-label={baslik} transition:fly={{ y: 80, duration: prefersReducedMotion.current ? 0 : 240, easing: cubicOut, opacity: 1 }}>
  <header>
    <h2>{baslik}</h2>
    <button class="ikon-dugme" onclick={kapat} aria-label={t("Kapat")}><Simge ad="kapat" /></button>
  </header>
  <div class="govde" {@attach yazilanGorunsun}>
    {@render children()}
  </div>
</div>

<style>
  .perde {
    position: fixed;
    inset: 0;
    z-index: 40;
    background: var(--perde);
    backdrop-filter: blur(5px);
  }

  .yaprak {
    position: fixed;
    right: 0;
    bottom: 0;
    left: 0;
    z-index: 41;
    display: flex;
    flex-direction: column;
    --kenar: clamp(16px, 5.13vw, 24px);
    width: min(100%, 560px);
    margin-inline: auto;
    max-height: calc(100dvh - var(--ust) - 16px);
    padding: 0 var(--sag) 0 var(--sol);
    overflow: hidden;
    border-radius: var(--sayfa-kose) var(--sayfa-kose) 0 0;
    background: var(--hazirlik);
    box-shadow: var(--hazirlik-kenar);
    color: var(--murekkep);
  }

  header {
    position: relative;
    display: flex;
    flex: none;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    min-height: 64px;
    padding: 21px var(--kenar) 4px;
  }

  header::before {
    content: "";
    position: absolute;
    top: 11px;
    left: calc(50% - 22px);
    width: 44px;
    height: 4px;
    border-radius: 4px;
    background: var(--hazirlik-kulp);
  }

  h2 { font-size: clamp(26px, 8vw, 34px); }

  .govde {
    min-height: 0;
    padding: 14px var(--kenar) calc(18px + var(--alt));
    overflow-y: auto;
    overscroll-behavior: contain;
    scroll-padding-bottom: calc(18px + var(--alt));
  }

  @media (max-height: 680px) {
    .yaprak {
      max-height: calc(100dvh - var(--ust) - 8px);
    }

    header {
      min-height: 58px;
      padding-top: 16px;
      padding-bottom: 1px;
    }

    .govde {
      padding-top: 14px;
      padding-bottom: calc(14px + var(--alt));
    }
  }
</style>

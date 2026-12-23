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
    min-width: 0;
    max-height: calc(100dvh - var(--ust) - 16px);
    padding: 0 var(--sag) 0 var(--sol);
    overflow: hidden;
    border-radius: var(--sayfa-kose) var(--sayfa-kose) 0 0;
    background: var(--kagit);
    box-shadow: var(--menu-golge);
    border-top: 1px solid var(--menu-kenar);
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
    padding: 12px var(--kenar) 8px;
  }

  header::after {
    content: "";
    position: absolute;
    right: var(--kenar);
    bottom: 0;
    left: var(--kenar);
    height: 1px;
    background: var(--cizgi);
  }

  h2 {
    min-width: 0;
    padding: 8px 0;
    color: var(--murekkep);
    font-size: clamp(25px, 7vw, 30px);
    font-weight: 600;
    line-height: 1.1;
    letter-spacing: -0.016em;
  }

  .govde {
    min-height: 0;
    padding: 18px var(--kenar) calc(18px + var(--alt));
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
      padding-top: 1px;
      padding-bottom: 1px;
    }

    .govde {
      padding-top: 14px;
      padding-bottom: calc(14px + var(--alt));
    }
  }
</style>

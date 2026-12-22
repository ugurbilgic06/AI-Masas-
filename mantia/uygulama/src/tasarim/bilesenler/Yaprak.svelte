<script lang="ts">
  import { t } from "../../dil/dil";
  // Alttan açılan sayfa. Arka plana dokununca veya geri tuşuyla kapanır.
  import type { Snippet } from "svelte";
  import { fade, fly } from "svelte/transition";
  import { cubicOut } from "svelte/easing";
  import Simge from "./Simge.svelte";

  let { baslik, kapat, children }: { baslik: string; kapat: () => void; children: Snippet } = $props();

  const hareketAz = typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Yerel dialog: odak içeride kalır, arka plan ekran okuyucuya kapanır.
  function ac(node: HTMLDialogElement) {
    node.showModal();
    return () => node.close();
  }
</script>

<dialog
  {@attach ac}
  aria-label={baslik}
  aria-modal="true"
  oncancel={(e) => {
    e.preventDefault();
    kapat();
  }}
>
  <div
    class="perde"
    transition:fade={{ duration: hareketAz ? 0 : 160 }}
    onclick={kapat}
    role="presentation"
  ></div>
  <div
    class="yaprak"
    transition:fly={{ y: hareketAz ? 0 : 420, duration: hareketAz ? 0 : 260, easing: cubicOut, opacity: 1 }}
  >
    <header>
      <span class="tutacak" aria-hidden="true"></span>
      <h2 class="h2">{baslik}</h2>
      <button class="ikon-dugme" onclick={kapat} aria-label={t("Close")}>
        <Simge ad="kapat" boyut={22} />
      </button>
    </header>
    <div class="govde">
      {@render children()}
    </div>
  </div>
</dialog>

<style>
dialog {
  position: fixed;
  inset: 0;
  width: 100%;
  max-width: none;
  height: 100vh;
  height: 100dvh;
  max-height: none;
  margin: 0;
  padding: 0 var(--sag) 0 var(--sol);
  overflow: hidden;
  border: 0;
  background: var(--saydam);
  color: var(--murekkep);
  overscroll-behavior: contain;
}

dialog[open] {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  align-items: end;
  justify-items: center;
}

dialog::backdrop {
  background: var(--saydam);
}

.perde {
  position: absolute;
  inset: 0;
  background: var(--perde);
  touch-action: none;
}

.yaprak {
  position: relative;
  display: flex;
  flex-direction: column;
  width: min(100%, 36rem);
  min-width: 0;
  max-height: min(90vh, calc(100vh - var(--ust) - 0.75rem));
  max-height: min(90dvh, calc(100dvh - var(--ust) - 0.75rem));
  min-height: 0;
  overflow: hidden;
  border: 1px solid var(--cizgi);
  border-bottom: 0;
  border-radius: 1.875rem 1.875rem 0 0;
  background: var(--kagit);
  box-shadow: var(--yuksek-golge);
}

header {
  position: relative;
  z-index: 1;
  display: flex;
  flex: none;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  padding: 1.5rem var(--kenar) 0.9375rem;
  border-bottom: 1px solid var(--cizgi);
  background: var(--kagit);
}

.tutacak {
  position: absolute;
  top: 0.625rem;
  left: 50%;
  width: 2.375rem;
  height: 0.25rem;
  border-radius: 99px;
  background: var(--soluk);
  transform: translateX(-50%);
}

h2 {
  min-width: 0;
  overflow-wrap: anywhere;
}

.ikon-dugme {
  flex: none;
  background: var(--keten);
  color: var(--murekkep);
}

.govde {
  min-height: 0;
  overflow-x: hidden;
  overflow-y: auto;
  padding: 1.25rem var(--kenar) calc(1.625rem + var(--alt));
  overscroll-behavior: contain;
  scroll-padding-block: 1rem calc(1.625rem + var(--alt));
  overflow-wrap: anywhere;
}

@media (min-width: 700px) and (min-height: 650px) {
  dialog[open] {
    align-items: center;
  }

  .yaprak {
    max-height: 85vh;
    max-height: 85dvh;
    border-bottom: 1px solid var(--cizgi);
    border-radius: 1.875rem;
  }
}
</style>

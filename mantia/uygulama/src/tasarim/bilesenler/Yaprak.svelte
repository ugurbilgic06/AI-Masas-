<script lang="ts">
  import { t } from "../../dil/dil";
  // Alttan açılan kâğıt. Arka plana dokununca, başlığından aşağı çekince ya da geri tuşuyla kapanır.
  import type { Snippet } from "svelte";
  import { fade, fly } from "svelte/transition";
  import { cubicOut } from "svelte/easing";
  import Simge from "./Simge.svelte";

  let { baslik, kapat, children }: { baslik: string; kapat: () => void; children: Snippet } = $props();

  const hareketAz = typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /** Başlıktan tutup aşağı çekme: 90 noktayı geçince ya da hızla savrulunca kapanır, yoksa yerine döner. */
  function cek(bas: HTMLElement) {
    const kagit = bas.parentElement!;
    let y0 = 0;
    let t0 = 0;
    let no: number | null = null;
    const basla = (e: PointerEvent) => {
      if ((e.target as Element).closest("button")) return;
      [no, y0, t0] = [e.pointerId, e.clientY, performance.now()];
      bas.setPointerCapture(e.pointerId);
      kagit.style.transition = "none";
    };
    const yurut = (e: PointerEvent) => {
      if (e.pointerId === no) kagit.style.translate = `0 ${Math.max(0, e.clientY - y0)}px`;
    };
    const birak = (e: PointerEvent) => {
      if (e.pointerId !== no) return;
      no = null;
      const yol = e.clientY - y0;
      if (e.type === "pointerup" && (yol > 90 || (yol > 24 && yol / (performance.now() - t0) > 0.6))) return kapat();
      kagit.style.transition = "";
      kagit.style.translate = "";
    };
    bas.addEventListener("pointerdown", basla);
    bas.addEventListener("pointermove", yurut);
    bas.addEventListener("pointerup", birak);
    bas.addEventListener("pointercancel", birak);
  }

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
    <header {@attach cek}>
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
  height: var(--ekran);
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
  max-height: min(calc(var(--ekran) * 0.9), calc(var(--ekran) - var(--ust) - 0.75rem));
  min-height: 0;
  overflow: hidden;
  border-radius: 1.125rem 1.125rem 0 0;
  background: var(--kart-isik);
  box-shadow: var(--yuksek-golge);
  transition: translate 260ms var(--egri);
}

header {
  position: relative;
  z-index: 1;
  display: flex;
  flex: none;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  padding: 1.375rem var(--kenar) 0.375rem;
  padding-inline-end: calc(var(--kenar) - 0.625rem);
  touch-action: none;
}

.tutacak {
  position: absolute;
  top: 0.625rem;
  left: 50%;
  width: 2.75rem;
  height: 5px;
  border-radius: 99px;
  background: var(--oyuk-zemin);
  box-shadow: var(--oyuk);
  transform: translateX(-50%);
}

h2 {
  min-width: 0;
  overflow-wrap: anywhere;
}

.ikon-dugme {
  flex: none;
  color: var(--murekkep);
}

.govde {
  min-height: 0;
  overflow-x: hidden;
  overflow-y: auto;
  padding: 0.625rem var(--kenar) calc(1.625rem + var(--alt));
  overscroll-behavior: contain;
  scroll-padding-block: 1rem calc(1.625rem + var(--alt));
  overflow-wrap: anywhere;
}

@media (min-width: 700px) and (min-height: 650px) {
  dialog[open] {
    align-items: center;
  }

  .yaprak {
    max-height: calc(var(--ekran) * 0.85);
    border-radius: var(--yaricap);
  }
}
</style>

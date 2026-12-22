<script lang="ts">
  import { t } from "../../dil/dil";
  import { onDestroy } from "svelte";
  import { prefersReducedMotion } from "svelte/motion";
  import { fade } from "svelte/transition";
  import type { Okuma } from "../../okuma/motor.svelte";
  import Simge from "./Simge.svelte";

  let { d }: { d: Okuma } = $props();

  let onayId = $state<number | null>(null);
  let onaySaati: ReturnType<typeof setTimeout> | undefined;
  let gecis = $derived(prefersReducedMotion.current ? 0 : 120);
  // Rehber bir zamanlayıcıyı beklerken o zamanlayıcı alttaki sayfada büyük gösterilir; kameranın üstünde yinelenmez.
  const gorunen = $derived(
    d.hal === "bekliyor" && d.bekleme ? d.zamanlayicilar.filter((z) => z.etiket !== d.bekleme!.etiket) : d.zamanlayicilar,
  );

  function sure(sn: number) {
    const dk = Math.floor(sn / 60);
    const ss = sn % 60;
    return `${String(dk).padStart(2, "0")}:${String(ss).padStart(2, "0")}`;
  }

  function onayiKapat() {
    if (onaySaati !== undefined) clearTimeout(onaySaati);
    onaySaati = undefined;
    onayId = null;
  }

  function dokun(id: number) {
    if (onayId === id) {
      onayiKapat();
      d.zamanlayiciSil(id);
      return;
    }

    onayiKapat();
    onayId = id;
    onaySaati = setTimeout(onayiKapat, 3000);
  }

  $effect(() => {
    if (
      onayId !== null &&
      !d.zamanlayicilar.some((z) => z.id === onayId)
    ) {
      onayiKapat();
    }
  });

  onDestroy(() => {
    if (onaySaati !== undefined) clearTimeout(onaySaati);
  });
</script>

{#if gorunen.length}
  <div
    class="zamanlayicilar"
    role="group"
    aria-label={t("Running timers")}
    transition:fade={{ duration: gecis }}
  >
    {#each gorunen as z (z.id)}
      {const sn = $derived(Math.max(0, Math.ceil((z.bitis - d.simdi) / 1000)))}
      {const onay = $derived(onayId === z.id)}
      <button
        class={["zaman", { son: sn <= 60, onay }]}
        aria-label={onay
          ? t("Tap again to cancel the {0} timer", z.etiket)
          : t("{0}, {1} left. Tap to cancel", z.etiket, sure(sn))}
        aria-pressed={onay}
        onclick={() => dokun(z.id)}
      >
        <Simge
          ad={onay ? "kapat" : "saat"}
          boyut={22}
          kalinlik={2}
        />
        <span class="zaman-etiket">{onay ? t("Cancel?") : z.etiket}</span>
        <span class="zaman-sure mono">{sure(sn)}</span>
      </button>
    {/each}
  </div>
{/if}

<style>
.zamanlayicilar {
  position: relative;
  display: flex;
  flex-shrink: 0;
  align-items: center;
  gap: 0.5625rem;
  width: 100%;
  overflow-x: auto;
  padding: 0.375rem calc(0.875rem + var(--yan-sag, 0px)) 0.5rem calc(0.875rem + var(--yan-sol, 0px));
  scroll-snap-type: x proximity;
  scroll-padding-inline: 0.875rem;
  overscroll-behavior-x: contain;
  scrollbar-width: none;
  --odak: var(--kamera-vurgu);
}

.zamanlayicilar::-webkit-scrollbar {
  display: none;
}

.zaman {
  display: inline-flex;
  flex: 0 0 auto;
  align-items: center;
  justify-content: center;
  gap: 0.625rem;
  min-height: 3rem;
  max-width: min(100%, 21rem);
  padding: 0.625rem 0.875rem;
  border: 1px solid var(--kamera-cizgi);
  border-radius: 1rem;
  background: var(--kamera-plaka);
  color: var(--kamera-yazi);
  line-height: 1.25;
  scroll-snap-align: start;
}

.zaman-etiket {
  min-width: 0;
  max-width: 10rem;
  overflow: hidden;
  font-size: 1rem;
  font-weight: 600;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.zaman-sure {
  flex-shrink: 0;
  padding-inline-start: 0.6875rem;
  border-inline-start: 1px solid var(--kamera-cizgi);
  color: var(--kamera-vurgu);
  font-size: 1.25rem;
  font-weight: 680;
  line-height: 1.1;
  letter-spacing: -0.018em;
}

.zaman.son {
  border-color: var(--kamera-zaman);
}

.son .zaman-sure {
  color: var(--kamera-zaman);
}

.zaman.onay {
  border-color: var(--kamera-vurgu);
  background: var(--kamera-tehlike);
  color: var(--kamera-yazi);
}

.onay .zaman-etiket {
  font-weight: 720;
}

.onay .zaman-sure {
  border-color: var(--kamera-vurgu);
  color: var(--kamera-yazi);
}

@media (max-width: 370px) {
  .zamanlayicilar {
    padding-right: calc(0.625rem + var(--yan-sag, 0px));
    padding-left: calc(0.625rem + var(--yan-sol, 0px));
  }

  .zaman {
    gap: 0.5rem;
    padding-inline: 0.75rem;
  }

  .zaman-etiket {
    max-width: 8rem;
  }
}
</style>

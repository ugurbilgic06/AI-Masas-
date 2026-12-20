<script lang="ts">
  import { t } from "../../dil/dil";
  import { onDestroy } from "svelte";
  import { prefersReducedMotion } from "svelte/motion";
  import { fade } from "svelte/transition";
  import type { Ders } from "../../ders/motor.svelte";
  import Simge from "./Simge.svelte";

  let { d }: { d: Ders } = $props();

  let onayId = $state<number | null>(null);
  let onaySaati: ReturnType<typeof setTimeout> | undefined;
  let gecis = $derived(prefersReducedMotion.current ? 0 : 120);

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

{#if d.zamanlayicilar.length}
  <div
    class="zamanlayicilar"
    role="group"
    aria-label={t("Çalışan zamanlayıcılar")}
    transition:fade={{ duration: gecis }}
  >
    {#each d.zamanlayicilar as z (z.id)}
      {const sn = $derived(Math.max(0, Math.ceil((z.bitis - d.simdi) / 1000)))}
      {const onay = $derived(onayId === z.id)}
      <button
        class={["zaman", { son: sn <= 60, onay }]}
        aria-label={onay
          ? t("{0} zamanlayıcısını iptal etmek için tekrar dokun", z.etiket)
          : t("{0}, {1} kaldı. İptal etmek için dokun", z.etiket, sure(sn))}
        aria-pressed={onay}
        onclick={() => dokun(z.id)}
      >
        <Simge
          ad={onay ? "kapat" : "saat"}
          boyut={22}
          kalinlik={2}
        />
        <span class="zaman-etiket">{onay ? t("İptal?") : z.etiket}</span>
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
    gap: 9px;
    width: 100%;
    overflow-x: auto;
    padding: 5px 12px 7px;
    scroll-snap-type: x proximity;
    scroll-padding-inline: 12px;
    overscroll-behavior-x: contain;
    -webkit-overflow-scrolling: touch;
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
    gap: 9px;
    min-height: 56px;
    max-width: min(100%, 330px);
    padding: 12px 16px;
    border: 1px solid var(--kamera-cizgi);
    border-radius: 16px;
    background: var(--kamera-plaka);
    color: var(--kamera-yazi);
    line-height: 1.2;
    scroll-snap-align: start;
  }

  .zaman-etiket {
    min-width: 0;
    max-width: 158px;
    overflow: hidden;
    font-size: 16px;
    font-weight: 610;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .zaman-sure {
    flex-shrink: 0;
    padding-inline-start: 10px;
    border-inline-start: 1px solid var(--kamera-cizgi);
    font-size: 22px;
    font-weight: 730;
    line-height: 1.1;
    letter-spacing: -0.025em;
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
    font-size: 18px;
    font-weight: 730;
  }

  .onay .zaman-sure {
    border-color: var(--kamera-vurgu);
    color: var(--kamera-yazi);
  }

  @media (max-width: 355px) {
    .zaman {
      gap: 7px;
      padding-inline: 12px;
    }

    .zaman-etiket {
      max-width: 125px;
    }

    .zaman-sure {
      font-size: 20px;
    }
  }
</style>

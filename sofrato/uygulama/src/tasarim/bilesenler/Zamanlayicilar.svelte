<script lang="ts">
  import { onDestroy } from "svelte";
  import { prefersReducedMotion } from "svelte/motion";
  import { fade } from "svelte/transition";
  import { t } from "../../dil/dil";
  import type { Ders } from "../../ders/motor.svelte";
  import Simge from "./Simge.svelte";

  let { d }: { d: Ders } = $props();

  let onayId = $state<number | null>(null);
  let onaySaati: ReturnType<typeof setTimeout> | undefined;
  let gecis = $derived(prefersReducedMotion.current ? 0 : 140);

  function sure(sn: number) {
    const dk = Math.floor(sn / 60);
    const ss = sn % 60;

    return `${String(dk).padStart(2, "0")}:${String(ss).padStart(2, "0")}`;
  }

  function onayiKapat() {
    if (onaySaati !== undefined) {
      clearTimeout(onaySaati);
    }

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
    if (onaySaati !== undefined) {
      clearTimeout(onaySaati);
    }
  });
</script>

{#if d.zamanlayicilar.length}
  <div
    class={[
      "zamanlayicilar",
      { kalabalik: d.zamanlayicilar.length > 2 }
    ]}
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
          ? t(
              "{0} zamanlayıcısını iptal etmek için tekrar dokun",
              z.etiket
            )
          : t(
              "{0}, {1} kaldı. İptal etmek için dokun",
              z.etiket,
              sure(sn)
            )}
        aria-pressed={onay}
        onclick={() => dokun(z.id)}
      >
        <span class="zaman-simge" aria-hidden="true">
          <Simge
            ad={onay ? "kapat" : "saat"}
            boyut={23}
            kalinlik={2}
          />
        </span>

        <span class="zaman-etiket">
          {onay ? t("İptal?") : z.etiket}
        </span>

        <span class="zaman-sure mono" dir="ltr">
          {sure(sn)}
        </span>
      </button>
    {/each}
  </div>
{/if}

<style>
  .zamanlayicilar {
    display: flex;
    flex: none;
    align-items: stretch;
    gap: 8px;
    min-inline-size: 0;
    max-inline-size: 100%;
    margin-block-start: 9px;
    padding-block: 2px;
    overflow: auto;
    overscroll-behavior-inline: contain;
    scroll-snap-type: inline proximity;
    scrollbar-width: none;
  }

  .zaman {
    display: grid;
    flex: 0 0 clamp(146px, calc(50% - 4px), 210px);
    grid-template-columns: 23px minmax(0, 1fr);
    grid-template-rows: auto auto;
    align-content: center;
    align-items: center;
    column-gap: 10px;
    row-gap: 2px;
    box-sizing: border-box;
    min-inline-size: 0;
    min-block-size: 68px;
    padding-block: 8px;
    padding-inline: 12px;
    border: 1px solid var(--kamera-cizgi);
    border-radius: 19px;
    background: var(--kamera-plaka);
    color: var(--kamera-yazi);
    font-family: var(--govde);
    text-align: start;
    scroll-snap-align: start;
    cursor: pointer;
    touch-action: manipulation;
    -webkit-tap-highlight-color: var(--saydam);
  }

  .zaman:only-child {
    flex-basis: clamp(180px, 65%, 248px);
  }

  .kalabalik .zaman {
    flex-basis: clamp(146px, 44%, 196px);
  }

  .zaman:focus-visible {
    outline: 3px solid var(--odak);
    outline-offset: -4px;
  }

  .zaman:active {
    opacity: 0.84;
  }

  .zaman-simge {
    display: grid;
    grid-column: 1;
    grid-row: 1 / span 2;
    place-items: center;
    color: var(--kamera-zaman);
  }

  .zaman-etiket {
    display: block;
    grid-column: 2;
    grid-row: 1;
    min-inline-size: 0;
    overflow: hidden;
    color: var(--kamera-yazi);
    font-size: 15px;
    font-weight: 650;
    line-height: 1.2;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .zaman-sure {
    display: block;
    grid-column: 2;
    grid-row: 2;
    justify-self: start;
    color: var(--kamera-zaman);
    font-family: var(--mono);
    font-size: clamp(27px, calc(var(--en) * .073), 32px);
    font-weight: 800;
    line-height: 1.05;
    font-variant-numeric: tabular-nums;
    white-space: nowrap;
  }

  /* Son dakika: koyu plakada koyu kırmızı yazı uzaktan okunmuyordu; kırmızı zemin, açık yazı. */
  .zaman.son {
    border-color: var(--kamera-tehlike);
    background: var(--kamera-tehlike);
  }

  .zaman.son .zaman-sure,
  .zaman.son .zaman-simge,
  .zaman.son .zaman-etiket {
    color: var(--kamera-yazi);
  }

  .zaman.onay {
    border-color: var(--kamera-vurgu);
    box-shadow: inset 0 0 0 1px var(--kamera-vurgu);
  }

  .zaman.onay .zaman-simge,
  .zaman.onay .zaman-etiket {
    color: var(--kamera-vurgu);
  }

  .zaman.son.onay .zaman-simge,
  .zaman.son.onay .zaman-etiket {
    color: var(--kamera-yazi);
  }

  .zaman.onay .zaman-etiket {
    font-weight: 800;
  }

  @media (height <= 760px) {
    .zamanlayicilar {
      margin-block-start: 6px;
    }

    .zaman {
      min-block-size: 64px;
      padding-block: 7px;
    }
  }

  @media (width <= 365px) {
    .zaman {
      column-gap: 8px;
      padding-inline: 10px;
    }

    .zaman-etiket {
      font-size: 14px;
    }

    .zaman-sure {
      font-size: 26px;
    }
  }
</style>

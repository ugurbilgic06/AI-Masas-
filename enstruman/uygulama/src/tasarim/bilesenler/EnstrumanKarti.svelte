<script lang="ts">
  // Enstrüman kartı. "buyuk": Keşfet rafları (görsel alanı, ad, köken, katman, zorluk); "satir": koleksiyon listesi.
  // Görsel yokken ailenin renk alanı ve rozeti kullanılır; Tam okul kartları dolu renkle daha canlı durur.
  import { t } from "../../dil/dil";
  import { ui } from "../../cekirdek/uygulama.svelte";
  import { enstrumanAdi } from "../../icerik/katalog";
  import { koken, katmanRozeti, telefonDuyar, zorlukAdi } from "../../icerik/kesif";
  import type { Enstruman } from "../../icerik/tipler";
  import EnstrumanRozeti from "./EnstrumanRozeti.svelte";
  import Simge from "./Simge.svelte";

  let { e, tur = "satir" }: { e: Enstruman; tur?: "buyuk" | "satir" } = $props();
  const tam = $derived(e.katman === "tam");
  const ac = () => ui.git({ ad: "enstruman", id: e.id });
</script>

{#if tur === "buyuk"}
  <button type="button" class={["kart-buyuk", { tam }]} style:--renk={`var(--aile-${e.aile}, var(--vurgu))`} onclick={ac}>
    <span class="gorsel" aria-hidden="true">
      <EnstrumanRozeti {e} boyut={68} />
      {#if telefonDuyar(e)}<span class="duyar" title={t("Telefon dinler")}><Simge ad="mik" boyut={14} kalinlik={2.2} /></span>{/if}
    </span>
    <span class="bilgi">
      <b class="ad">{enstrumanAdi(e)}</b>
      <small class="koken">{koken(ui.katalog, e)}</small>
      <span class="rozet-satir">
        <span class={["katman", e.katman]}>{katmanRozeti(ui.katalog, e)}</span>
      </span>
    </span>
  </button>
{:else}
  <button type="button" class={["kart-satir", { tam }]} style:--renk={`var(--aile-${e.aile}, var(--vurgu))`} onclick={ac}>
    <EnstrumanRozeti {e} boyut={56} />
    <span class="bilgi">
      <b class="ad">{enstrumanAdi(e)}</b>
      <small class="koken">{koken(ui.katalog, e)}</small>
      <span class="rozet-satir">
        <span class={["katman", e.katman]}>{katmanRozeti(ui.katalog, e)}</span>
        <span class="zorluk">{zorlukAdi(e.zorluk)}</span>
        {#if telefonDuyar(e)}<span class="duyar-yazi" aria-label={t("Telefon dinler")}><Simge ad="mik" boyut={13} kalinlik={2.2} /></span>{/if}
      </span>
    </span>
    <Simge ad="sag" boyut={18} />
  </button>
{/if}

<style>
  .kart-buyuk {
    display: flex;
    flex-direction: column;
    width: 100%;
    min-width: 0;
    overflow: hidden;
    border: 1px solid var(--cizgi);
    border-radius: 22px;
    background: var(--beyaz);
    color: var(--murekkep);
    text-align: start;
    transition: transform var(--hizli) var(--egri);
  }

  .kart-buyuk:active,
  .kart-satir:active {
    transform: scale(0.985);
  }

  .gorsel {
    position: relative;
    display: grid;
    place-items: center;
    aspect-ratio: 4 / 3;
    background: color-mix(in srgb, var(--renk) 16%, var(--beyaz));
  }

  .tam .gorsel {
    background:
      radial-gradient(circle at 70% 25%, color-mix(in srgb, var(--renk) 40%, transparent), transparent 60%),
      color-mix(in srgb, var(--renk) 26%, var(--beyaz));
  }

  .duyar {
    position: absolute;
    inset-block-start: 10px;
    inset-inline-end: 10px;
    display: grid;
    place-items: center;
    width: 26px;
    height: 26px;
    border-radius: 50%;
    background: var(--beyaz);
    color: var(--murekkep);
  }

  .bilgi {
    display: flex;
    flex-direction: column;
    gap: 3px;
    min-width: 0;
  }

  .kart-buyuk .bilgi {
    padding: 12px 14px 14px;
  }

  .ad {
    font-size: 17px;
    font-weight: 700;
    line-height: 1.25;
    overflow-wrap: anywhere;
  }

  .koken {
    color: var(--ikincil);
    font-size: 13.5px;
    line-height: 1.35;
  }

  .rozet-satir {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 6px;
    margin-top: 4px;
  }

  .katman {
    padding: 3px 8px;
    border-radius: 999px;
    background: var(--keten);
    color: var(--ikincil);
    font-size: 12.5px;
    font-weight: 600;
    line-height: 1.3;
  }

  .katman.tam {
    background: var(--vurgu);
    color: var(--ters);
  }

  .katman.baslangic {
    background: var(--vurgu-zemin);
    color: var(--vurgu-yazi);
  }

  .zorluk {
    color: var(--ikincil);
    font-size: 12.5px;
  }

  .duyar-yazi {
    display: inline-grid;
    color: var(--ikincil);
  }

  .kart-satir {
    display: flex;
    align-items: center;
    gap: 14px;
    width: 100%;
    min-height: 76px;
    padding: 10px 12px 10px 10px;
    border: 1px solid var(--cizgi);
    border-radius: 18px;
    background: var(--beyaz);
    color: var(--murekkep);
    text-align: start;
    transition: transform var(--hizli) var(--egri);
  }

  .kart-satir .bilgi {
    flex: 1;
  }

  .kart-satir > :global(svg:last-child) {
    flex: none;
    color: var(--ikincil);
  }

  .kart-satir.tam {
    border-color: color-mix(in srgb, var(--renk) 45%, var(--cizgi));
  }
</style>

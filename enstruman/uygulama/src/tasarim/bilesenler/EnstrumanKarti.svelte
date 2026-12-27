<script lang="ts">
  // Enstrüman kartı. "buyuk": Keşfet rafları (ailenin renk alanında çizim, ad, köken, katman, zorluk);
  // "satir": koleksiyon ve arama listesi (solda renk alanlı küçük resim). Telefonun iyi duyduğu enstrümanlarda ses dalgası.
  import { t } from "../../dil/dil";
  import { ui } from "../../cekirdek/uygulama.svelte";
  import { enstrumanAdi } from "../../icerik/katalog";
  import { koken, katmanRozeti, telefonDuyar, zorlukAdi } from "../../icerik/kesif";
  import type { Enstruman } from "../../icerik/tipler";
  import EnstrumanResmi from "./EnstrumanResmi.svelte";
  import Simge from "./Simge.svelte";

  let { e, tur = "satir", sec, ulke }: { e: Enstruman; ulke?: string; tur?: "buyuk" | "satir"; sec?: () => void } = $props();
  const tam = $derived(e.katman === "tam");
  const rozet = $derived(tam ? "tam" : e.katman === "baslangic" ? "yakinda" : "");
  const ac = () => (sec ? sec() : ui.git({ ad: "enstruman", id: e.id, ulke }));
</script>

{#if tur === "buyuk"}
  <button type="button" class="kart kart-buyuk" data-calgi={e.id} onclick={ac}>
    <span class="gorsel"><EnstrumanResmi {e} olcek={0.97} /></span>
    <span class="bilgi">
      <span class="ad-satir"><b class="ad">{enstrumanAdi(e)}</b>{#if telefonDuyar(e)}<span class="duyar" role="img" aria-label={t("Telefon dinler")}><Simge ad="dalga" boyut={18} /></span>{/if}</span>
      <small class="koken">{koken(ui.katalog, e, ulke)}</small>
      <span class={["rozet", rozet]}>{katmanRozeti(ui.katalog, e)}</span>
      <small class="zorluk">{t("Başlangıç: {0}", zorlukAdi(e.zorluk))}</small>
    </span>
  </button>
{:else}
  <button type="button" class="kart kart-satir" data-calgi={e.id} onclick={ac}>
    <span class="kucuk-resim"><EnstrumanResmi {e} olcek={0.9} /></span>
    <span class="bilgi">
      <span class="ad-satir"><b class="ad">{enstrumanAdi(e)}</b>{#if telefonDuyar(e)}<span class="duyar" role="img" aria-label={t("Telefon dinler")}><Simge ad="dalga" boyut={18} /></span>{:else}<span class="duyar"><Simge ad="sag" boyut={16} /></span>{/if}</span>
      <small class="koken">{koken(ui.katalog, e, ulke)}</small>
      <span class="alt-satir">
        <span class={["rozet", rozet]}>{katmanRozeti(ui.katalog, e)}</span>
        <small class="zorluk">{zorlukAdi(e.zorluk)}</small>
      </span>
    </span>
  </button>
{/if}

<style>
  .kart-buyuk,
  .kart-satir {
    overflow: hidden;
    color: var(--murekkep);
    text-align: start;
    transition: transform var(--hizli) var(--egri);
  }

  .kart-buyuk:active,
  .kart-satir:active {
    transform: scale(0.985);
  }

  .kart-buyuk {
    display: flex;
    flex-direction: column;
    width: 100%;
  }

  .gorsel {
    position: relative;
    display: block;
    flex: none;
    height: 130px;
    width: 100%;
  }

  .bilgi {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    min-width: 0;
  }

  .kart-buyuk .bilgi {
    flex: 1;
    padding: 11px 13px 13px;
  }

  .ad-satir {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    width: 100%;
  }

  .ad {
    min-width: 0;
    font-family: var(--baslik);
    font-size: 19px;
    font-weight: 600;
    line-height: 1.2;
    letter-spacing: -0.02em;
    overflow-wrap: anywhere;
  }

  .duyar {
    display: inline-grid;
    flex: none;
    color: var(--vurgu-yazi);
  }

  .koken {
    margin-top: 4px;
    color: var(--ikincil);
    font-size: 12.5px;
    line-height: 1.4;
  }

  .kart-buyuk .rozet {
    margin-top: 8px;
  }

  .zorluk {
    color: var(--ikincil);
    font-size: 12px;
    line-height: 1.35;
  }

  .kart-buyuk .zorluk {
    margin-top: 8px;
  }

  .kart-satir {
    display: flex;
    align-items: center;
    gap: 12px;
    width: 100%;
    padding: 10px;
  }

  .kucuk-resim {
    position: relative;
    display: block;
    flex: none;
    width: 29%;
    height: 90px;
    max-width: 110px;
    overflow: hidden;
    border-radius: 16px;
  }

  .kart-satir .bilgi {
    flex: 1;
  }

  .alt-satir {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 6px;
    width: 100%;
    margin-top: 8px;
  }

  .kart-satir .rozet {
    padding: 4px 7px;
    font-size: 12px;
  }
</style>

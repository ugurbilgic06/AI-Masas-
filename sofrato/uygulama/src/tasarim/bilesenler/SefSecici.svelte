<script lang="ts">
  import { kayit, panelAc } from "../../cekirdek/uygulama.svelte";
  import { sefBul } from "../../icerik/sefler";
  import { t } from "../../dil/dil";
  import { sefSuresi } from "../sefSuresi";
  import SefYuzu from "./SefYuzu.svelte";
  import Simge from "./Simge.svelte";

  let { tarif = false }: { tarif?: boolean } = $props();
  const sef = $derived(sefBul(kayit.ayar.sef));
  const bilgi = $derived(tarif ? sefSuresi() : sef.unvan());
</script>

<button class={["sef-secici", { kisa: tarif }]} aria-haspopup="dialog"
  aria-label={[t("Şefini seç"), sef.ad, bilgi].filter(Boolean).join(", ")}
  onclick={() => panelAc("sefSec")}>
  <SefYuzu {sef} boyut={tarif ? 40 : 50} hareketli={!tarif} />
  <span>
    <b>{sef.ad}<Simge ad="asagi" boyut={15} /></b>
    {#if bilgi}<small>{bilgi}</small>{/if}
  </span>
</button>

<style>
  .sef-secici {
    display: flex;
    align-items: center;
    gap: 12px;
    flex: 1;
    min-width: 0;
    min-height: 46px;
    line-height: 1.24;
    overflow-wrap: anywhere;
  }

  .sef-secici :global(.yuz) {
    border: none;
    outline: none;
  }

  b {
    display: flex;
    align-items: center;
    gap: 5px;
    font-family: var(--baslik);
    font-size: 21px;
    font-weight: 715;
    font-variation-settings: "opsz" 78;
    line-height: 1.1;
    letter-spacing: -.012em;
  }

  b :global(svg), small { color: var(--ikincil); }
  small {
    display: block;
    margin-top: 2px;
    font-size: 14px;
    font-weight: 500;
    line-height: 1.38;
  }

  .kisa {
    flex: 0 1 auto;
    max-width: 46%;
    gap: 7px;
  }

  .kisa b {
    font-family: var(--govde);
    line-height: 1.24;
    letter-spacing: normal;
  }

  .kisa small {
    font-size: 12.5px;
    font-weight: 600;
  }

  @media (max-width: 375px) {
    .kisa { gap: 5px; }
  }
  @media (max-height: 730px) {
    .sef-secici:not(.kisa) :global(.yuz) { inline-size: 46px; block-size: 46px; }
  }
  @media (max-width: 344px) {
    .kisa :global(.yuz) { inline-size: 34px; block-size: 34px; }
  }
</style>

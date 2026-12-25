<script lang="ts">
  import { t } from "../../dil/dil";
  import { ui, type Sekme } from "../../cekirdek/uygulama.svelte";
  import type { SimgeAdi } from "../simgeler";
  import Simge from "./Simge.svelte";

  const SEKMELER: { s: Sekme; ad: string; simge: SimgeAdi }[] = [
    { s: "calis", ad: t("Çalış"), simge: "calis" },
    { s: "kesfet", ad: t("Keşfet"), simge: "kesfet" },
    { s: "araclar", ad: t("Araçlar"), simge: "araclar" },
    { s: "hesap", ad: t("Ayarlar"), simge: "ayar" },
  ];
</script>

<nav class="alt-menu" aria-label={t("Ana menü")}>
  <div class="icerik">
    {#each SEKMELER as k (k.s)}
      {const etkin = $derived(ui.aktifSekme === k.s)}
      <button type="button" class={["sekme", { etkin }]} aria-current={etkin ? "page" : undefined} onclick={() => ui.sekme(k.s)}>
        <span class="kap"><Simge ad={k.simge} boyut={24} kalinlik={1.85} /></span>
        <span class="ad">{k.ad}</span>
      </button>
    {/each}
  </div>
</nav>

<style>
  .alt-menu {
    position: fixed;
    z-index: 40;
    inset: auto 0 0;
    height: var(--menu);
    padding: 0 var(--sag) var(--alt) var(--sol);
    border-top: 1px solid var(--cizgi);
    background: var(--serit);
    box-shadow: 0 -5px 17px #42291a0a;
  }

  .icerik {
    display: flex; /* uzun adlı sekme (Almanca "Einstellungen") bölünmeden yer alır */
    max-width: 560px;
    height: 100%;
    margin-inline: auto;
    padding-inline: 8px;
  }

  .sekme {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    position: relative;
    gap: 5px;
    flex: 1 1 auto;
    min-width: 0;
    color: var(--ikincil);
    font-size: 12px;
    font-weight: 600;
    line-height: 1.2;
  }

  .kap {
    display: grid;
    place-items: center;
    width: 48px;
    height: 31px;
    border-radius: 15px;
    transition: background-color var(--hizli) var(--egri);
  }

  .ad {
    max-width: 100%;
    overflow: hidden;
    text-align: center;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .sekme.etkin {
    color: var(--vurgu-yazi);
    font-weight: 750;
  }

  .sekme.etkin::before {
    content: "";
    position: absolute;
    top: -1px;
    width: 44px;
    height: 3px;
    border-radius: 0 0 6px 6px;
    background: var(--vurgu-yazi);
  }
</style>

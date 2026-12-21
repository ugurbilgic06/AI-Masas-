<script lang="ts">
  import { t } from "../../dil/dil";
  import { ui, type Sekme } from "../../cekirdek/uygulama.svelte";
  import type { SimgeAdi } from "../simgeler";
  import Simge from "./Simge.svelte";

  const SEKMELER: { s: Sekme; ad: string; simge: SimgeAdi }[] = [
    { s: "calis", ad: t("Çalış"), simge: "calis" },
    { s: "kesfet", ad: t("Keşfet"), simge: "kesfet" },
    { s: "araclar", ad: t("Araçlar"), simge: "akort" },
    { s: "hesap", ad: t("Hesap"), simge: "hesap" },
  ];
</script>

<nav class="alt-menu" aria-label={t("Ana menü")}>
  <div class="icerik">
    {#each SEKMELER as k (k.s)}
      {const etkin = $derived(ui.aktifSekme === k.s)}
      <button type="button" class={["sekme", { etkin }]} aria-current={etkin ? "page" : undefined} onclick={() => ui.sekme(k.s)}>
        <Simge ad={k.simge} boyut={24} kalinlik={etkin ? 2.1 : 1.7} />
        <span>{k.ad}</span>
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
    padding-bottom: var(--alt);
    border-top: 1px solid var(--cizgi);
    background: var(--beyaz);
  }

  .icerik {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    max-width: 560px;
    height: 100%;
    margin-inline: auto;
  }

  .sekme {
    position: relative;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 3px;
    min-width: 0;
    color: var(--ikincil);
    font-size: 12px;
    font-weight: 600;
  }

  .sekme::before {
    position: absolute;
    top: 0;
    left: 50%;
    width: 26px;
    height: 3px;
    border-radius: 0 0 4px 4px;
    background: var(--vurgu);
    content: "";
    opacity: 0;
    transform: translateX(-50%);
  }

  .sekme.etkin {
    color: var(--vurgu-yazi);
  }

  .sekme.etkin::before {
    opacity: 1;
  }
</style>

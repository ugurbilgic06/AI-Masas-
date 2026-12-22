<script lang="ts">
  // 2.0 sekme çubuğu: Keşfet, Atölyeler, Fotoğraftan yap, Projelerim. Fotoğraftan yap ortada, markanın
  // tek vurgu renginde durur; seçili sekme mürekkep rengi ve kalın yazıyla belli olur.
  import { t } from "../../cekirdek/dil";
  import Simge from "./Simge.svelte";
  import { sekme, sekmeAc, type Sekme } from "../../cekirdek/uygulama.svelte";
  import type { SimgeAdi } from "../simgeler";

  const SEKMELER: { id: Sekme; ad: string; simge: SimgeAdi }[] = [
    { id: "kesfet", ad: t("Keşfet"), simge: "kesfet" },
    { id: "atolyeler", ad: t("Atölyeler"), simge: "izgara" },
    { id: "fotograf", ad: t("Fotoğraftan yap"), simge: "foto" },
    { id: "projelerim", ad: t("Projelerim"), simge: "klasor" },
  ];
</script>

<nav class="sekmeler" aria-label={t("Bölümler")}>
  {#each SEKMELER as s (s.id)}
    <button class={["sekme", { secili: sekme.aktif === s.id, foto: s.id === "fotograf" }]} aria-current={sekme.aktif === s.id ? "page" : undefined} onclick={() => sekmeAc(s.id)}>
      <span class="simge"><Simge ad={s.simge} boyut={s.id === "fotograf" ? 22 : 23} kalinlik={s.id === "fotograf" ? 2 : 1.8} /></span>
      <span class="ad">{s.ad}</span>
    </button>
  {/each}
</nav>

<style>
  .sekmeler {
    position: fixed;
    left: 0;
    right: 0;
    bottom: 0;
    z-index: 20;
    display: grid;
    grid-template-columns: 1fr 1fr 1.25fr 1fr;
    padding: 6px calc(var(--kenar) - 14px + var(--sag)) calc(6px + var(--alt)) calc(var(--kenar) - 14px + var(--sol));
    background: var(--beyaz);
    border-top: 1px solid var(--cizgi);
  }

  .sekme {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 4px;
    min-width: 0;
    min-height: 54px;
    padding: 2px 2px 0;
    color: var(--ikincil);
    font-size: 11.5px;
    font-weight: 520;
    line-height: 1.15;
    text-align: center;
    transition: transform var(--hizli) var(--egri);
  }

  .sekme:active {
    transform: scale(0.95);
  }

  .simge {
    display: grid;
    place-items: center;
    width: 44px;
    height: 28px;
  }

  .ad {
    max-width: 100%;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .secili {
    color: var(--murekkep);
    font-weight: 700;
  }

  .foto {
    color: var(--marka);
    font-weight: 650;
  }

  .foto .simge {
    width: 46px;
    height: 30px;
    border-radius: 8px;
    background: var(--marka);
    color: var(--beyaz);
  }

  .foto.secili .ad {
    color: var(--murekkep);
  }
</style>

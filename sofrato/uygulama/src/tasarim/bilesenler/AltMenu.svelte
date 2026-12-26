<script lang="ts">
  import { t } from "../../dil/dil";
  import {
    SEKMELER,
    basaKaydir,
    git,
    type Sekme
  } from "../../cekirdek/uygulama.svelte";
  import { malzemeler } from "../../cekirdek/dolap.svelte";
  import Simge from "./Simge.svelte";

  let { aktif, yukseklik = $bindable(0) }: { aktif: Sekme; yukseklik?: number } = $props();

  const adlar: Record<Sekme, string> = {
    mutfak: t("Mutfak"),
    kesfet: t("Keşfet"),
    plan: t("Plan"),
    dolap: t("Dolap"),
    hesap: t("Hesap")
  };

  const malzemeSayisi = $derived(malzemeler().length);

  function sekmeAc(sekme: Sekme) {
    if (sekme === aktif) {
      basaKaydir(sekme);
      return;
    }

    git(sekme, null);
  }
</script>

<nav class="alt-menu" bind:offsetHeight={yukseklik} aria-label={t("Ana menü")}>
  <div class="menu-icerik">
    {#each SEKMELER as sekme (sekme)}
      <button
        type="button"
        class={["sekme", { etkin: sekme === aktif }]}
        aria-current={sekme === aktif ? "page" : undefined}
        aria-label={sekme === "dolap" && malzemeSayisi > 0
          ? t("Dolap, {0} malzeme", malzemeSayisi)
          : adlar[sekme]}
        onclick={() => sekmeAc(sekme)}
      >
        <Simge ad={sekme} boyut={22} kalinlik={sekme === aktif ? 2 : 1.8} />
        <span class="sekme-adi">{adlar[sekme]}</span>
        {#if sekme === "dolap" && malzemeSayisi > 0}
          <span class="sayac mono" aria-hidden="true">{malzemeSayisi}</span>
        {/if}
      </button>
    {/each}
  </div>
</nav>

<style>
  .alt-menu {
    position: fixed;
    z-index: 40;
    inset: auto 0 0;
    padding: 1px var(--sag) max(34px, var(--alt)) var(--sol);
    color: var(--ters);
    background: var(--menu-zemin);
  }

  .menu-icerik {
    display: grid;
    /* Eşit payı aşan adlar kadar yer aç, kalan sekmeleri eşit tut. */
    grid-template-columns: repeat(5, minmax(max-content, 1fr));
    max-width: 580px;
    min-height: 54px;
    padding-inline: 10px;
    margin-inline: auto;
  }

  .sekme {
    position: relative;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 3px;
    min-width: 44px;
    min-height: 44px;
    padding: 7px 2px 3px;
    font-size: clamp(10.5px, calc(var(--en) / 30), 12px);
    font-weight: 655;
    line-height: 14px;
    text-align: center;
  }

  .sekme.etkin {
    margin-block: -1px 5px;
    padding-top: 8px;
    border-radius: 0 0 9px 9px;
    background: var(--kagit);
    color: var(--marka-yazi);
  }

  .sekme-adi { white-space: nowrap; }

  .sayac {
    position: absolute;
    top: 1px;
    inset-inline-end: 0;
    min-width: 17px;
    padding-inline: 2px;
    border-radius: 11px;
    background: var(--kagit);
    color: var(--marka-yazi);
    font-size: 11px;
    font-weight: 780;
    line-height: 15px;
  }

  @media (max-width: 375px) {
    .menu-icerik { min-height: 50px; }
    .sekme { padding-block: 5px 1px; }
    .sekme.etkin { padding-top: 6px; }
  }

  @media (max-width: 359px) {
    .menu-icerik { padding-inline: 3px; }
    .sekme { padding-inline: 1px; }
  }
</style>

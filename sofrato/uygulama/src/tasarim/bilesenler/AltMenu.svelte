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

  let { aktif }: { aktif: Sekme } = $props();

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

<nav class="alt-menu" aria-label={t("Ana menü")}>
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
        <span class="simge-yeri" aria-hidden="true">
          <Simge
            ad={sekme}
            boyut={25}
            kalinlik={sekme === aktif ? 2.1 : 1.7}
          />

          {#if sekme === "dolap" && malzemeSayisi > 0}
            <span class="sayac mono">{malzemeSayisi}</span>
          {/if}
        </span>

        <span class="sekme-adi">{adlar[sekme]}</span>
      </button>
    {/each}
  </div>
</nav>

<style>
  .alt-menu {
    position: fixed;
    z-index: 40;
    inset: auto 0 0;
    box-sizing: border-box;
    height: var(--menu);
    padding: 0 var(--sag) var(--alt) var(--sol);
    background: var(--beyaz);
    border-top: 1px solid var(--cizgi);
  }

  .menu-icerik {
    display: grid;
    grid-template-columns: repeat(5, minmax(max-content, 1fr));
    width: 100%;
    max-width: 560px;
    height: 100%;
    margin-inline: auto;
  }

  .sekme {
    position: relative;
    display: flex;
    min-width: 0;
    min-height: 44px;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 3px;
    padding: 5px 0 3px;
    color: var(--ikincil);
    transition: color var(--hizli) var(--egri);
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
    transform: translateX(-50%) scaleX(0.6);
    transition:
      opacity var(--hizli) var(--egri),
      transform var(--hizli) var(--egri);
  }

  .sekme.etkin {
    color: var(--vurgu-yazi);
  }

  .sekme.etkin::before {
    opacity: 1;
    transform: translateX(-50%) scaleX(1);
  }

  .simge-yeri {
    position: relative;
    display: grid;
    width: 29px;
    height: 27px;
    place-items: center;
  }

  .sekme-adi {
    max-width: 100%;
    overflow: hidden;
    padding-inline: 2px;
    font-size: 12px;
    text-overflow: ellipsis;
    white-space: nowrap;
    font-weight: 650;
    line-height: 16px;
  }

  .sayac {
    position: absolute;
    top: -3px;
    inset-inline-start: 19px;
    display: grid;
    box-sizing: border-box;
    min-width: 18px;
    height: 18px;
    padding-inline: 3px;
    place-items: center;
    border: 1.5px solid var(--beyaz);
    border-radius: 10px;
    background: var(--vurgu-zemin);
    color: var(--vurgu-yazi);
    font-size: 10px;
    font-weight: 780;
    line-height: 1;
  }
</style>

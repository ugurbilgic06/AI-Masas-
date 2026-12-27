<script lang="ts">
  import { t } from "../../dil/dil";
  import {
    SEKMELER,
    kayit,
    basaKaydir,
    git,
    type Sekme
  } from "../../cekirdek/uygulama.svelte";
  import { malzemeler } from "../../cekirdek/dolap.svelte";
  import { planaGit } from "../../cekirdek/plan.svelte";
  import Simge from "./Simge.svelte";

  import { sefBul } from "../../icerik/sefler";
  import SefYuzu from "./SefYuzu.svelte";

  let { aktif }: { aktif: Sekme } = $props();
  const sef = $derived(sefBul(kayit.ayar.sef));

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

    if (aktif === "mutfak" && sekme === "plan") return planaGit("menu");
    git(sekme, null);
  }
</script>

<nav class="alt-menu" aria-label={t("Ana menü")}>
  <div class="menu-icerik">
    {#each SEKMELER as sekme (sekme)}
      <button
        type="button"
        class={["sekme", { etkin: sekme === aktif, merkez: sekme === "mutfak" }]}
        aria-current={sekme === aktif ? "page" : undefined}
        aria-label={sekme === "dolap" && malzemeSayisi > 0
          ? t("Dolap, {0} malzeme", malzemeSayisi)
          : adlar[sekme]}
        onclick={() => sekmeAc(sekme)}
      >
        {#if sekme === "mutfak" && aktif !== "mutfak"}
          <SefYuzu {sef} kemer boyut={45} />
        {:else}
          <Simge ad={sekme} boyut={sekme === "mutfak" ? 28 : 24} />
        {/if}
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
    position: sticky;
    top: var(--ust);
    z-index: 20;
    color: var(--menu-yazi);
    background: var(--menu-zemin);
  }
  .menu-icerik {
    display: grid;
    grid-template-columns: repeat(5, minmax(0, 1fr));
    gap: 1px;
    max-width: 640px;
    margin-inline: auto;
    padding: 4px 8px 8px;
  }
  .sekme {
    position: relative;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: flex-end;
    gap: 5px;
    min-width: 0;
    min-height: 66px;
    padding-bottom: 5px;
    font-size: 14px;
    font-weight: 720;
    line-height: 1.22;
    letter-spacing: -.18px;
    text-align: center;
    overflow-wrap: anywhere;
  }
  .sekme-adi { max-width: 100%; }
  .etkin { color: var(--menu-secili); }
  .etkin .sekme-adi {
    text-decoration: underline;
    text-decoration-thickness: 3px;
    text-underline-offset: 5px;
  }
  .merkez :global(.yuz), .merkez > :global(svg) {
    box-sizing: content-box;
    margin-block: -12px -4px;
    border: 3px solid var(--menu-zemin);
  }
  .merkez :global(.yuz) {
    border-radius: 50% 50% 14px 14px;
    outline: 2px solid var(--somon);
    outline-offset: -4px;
  }
  .merkez > :global(svg) {
    padding: 8px;
    background: var(--ters);
    border-radius: 50%;
    color: var(--marka);
  }
  .sayac {
    position: absolute;
    top: 1px;
    inset-inline-end: 4px;
    min-width: 19px;
    padding-inline: 3px;
    border-radius: 20px;
    background: var(--menu-sayac);
    color: var(--menu-zemin);
    font-size: 12px;
    font-weight: 850;
    line-height: 19px;
  }
  @media (max-width: 349px) {
    .menu-icerik { padding-inline: 5px; }
    .sekme { font-size: 13px; }
    .sayac { inset-inline-end: 0; }
  }
  @media (max-height: 690px) {
    .menu-icerik { padding-block: 1px 5px; }
    .sekme { min-height: 63px; }
  }
</style>

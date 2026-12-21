<script lang="ts">
  // Alt menü: beş sekme. Etkin sekmeye yeniden dokununca sayfa başa kayar.
  import { t } from "../../dil/dil";
  import { SEKMELER, basaKaydir, git, type Sekme } from "../../cekirdek/uygulama.svelte";
  import Simge from "./Simge.svelte";

  let { aktif }: { aktif: Sekme } = $props();

  const adlar: Record<Sekme, string> = {
    oku: t("Read"),
    bugun: t("Today"),
    harita: t("Chart"),
    defter: t("Journal"),
    sen: t("You"),
  };

  function sekmeAc(sekme: Sekme) {
    if (sekme === aktif) return basaKaydir(sekme);
    git(sekme);
  }
</script>

<nav class="alt-menu" aria-label={t("Main menu")}>
  <div class="menu-icerik">
    {#each SEKMELER as sekme (sekme)}
      <button
        type="button"
        class={["sekme", { etkin: sekme === aktif }]}
        aria-current={sekme === aktif ? "page" : undefined}
        onclick={() => sekmeAc(sekme)}
      >
        <span class="simge-yeri" aria-hidden="true">
          <Simge ad={sekme} boyut={25} kalinlik={sekme === aktif ? 2.1 : 1.7} />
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
    padding: 0 0 var(--alt);
    border-top: 1px solid var(--cizgi);
    background: color-mix(in srgb, var(--kagit) 92%, transparent);
    backdrop-filter: blur(14px);
    -webkit-backdrop-filter: blur(14px);
  }

  .menu-icerik {
    display: grid;
    grid-template-columns: repeat(5, minmax(0, 1fr));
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
    font-weight: 650;
    line-height: 16px;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
</style>

<script lang="ts">
  // Alt menü: beş sekme. Etkin sekmeye yeniden dokununca sayfa başa kayar.
  import { t } from "../../dil/dil";
  import { SEKMELER, basaKaydir, git, type Sekme } from "../../cekirdek/uygulama.svelte";
  import { sigdir } from "../sigdir";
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
  <div class="menu-icerik" {@attach sigdir(".sekme-adi")}>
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
  height: var(--menu);
  padding: 0 var(--sag) var(--alt) var(--sol);
  border-top: 1px solid var(--cizgi);
  background: var(--menu-zemin);
  box-shadow: var(--menu-golge);
}

.menu-icerik {
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  width: 100%;
  max-width: 37.5rem;
  height: 100%;
  margin-inline: auto;
  padding-inline: 0.25rem;
}

.sekme {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 0.25rem;
  min-width: 44px;
  min-height: 44px;
  padding: 0.375rem 0.125rem;
  border-radius: 1rem;
  color: var(--ikincil);
}

.sekme:focus-visible {
  outline-offset: -4px;
}

.sekme.etkin {
  color: var(--vurgu-yazi);
}

.simge-yeri {
  position: relative;
  isolation: isolate;
  display: grid;
  place-items: center;
  width: 3.125rem;
  max-width: 100%;
  height: 2.125rem;
}

.simge-yeri::before {
  position: absolute;
  z-index: -1;
  inset: 0;
  border: 1px solid var(--vurgu-sinir);
  border-radius: 1.25rem;
  background: var(--vurgu-zemin);
  content: "";
  opacity: 0;
  transform: scale(0.78);
  transition:
    opacity 180ms var(--egri),
    transform 180ms var(--egri);
}

.etkin .simge-yeri::before {
  opacity: 1;
  transform: scale(1);
}

.sekme-adi {
  width: 100%;
  overflow: hidden;
  font-size: 0.8125rem;
  font-weight: 580;
  line-height: 1.125rem;
  text-align: center;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.etkin .sekme-adi {
  font-weight: 730;
}

@media (max-width: 340px) {
  .sekme {
    padding-inline: 0;
  }
}

.sekme:not(:disabled):active {
  transform: scale(0.95);
  opacity: 1;
}
</style>

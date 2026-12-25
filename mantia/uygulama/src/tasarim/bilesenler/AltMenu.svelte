<script lang="ts">
  // Alt menü: beş sekme. Etkin sekmeye yeniden dokununca sayfa başa kayar.
  import { t } from "../../dil/dil";
  import { SEKMELER, basaKaydir, git, type Sekme } from "../../cekirdek/uygulama.svelte";
  import { sigdir } from "../sigdir";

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
  display: grid;
  place-items: center;
  min-width: 44px;
  padding: 0.375rem 0.1875rem;
  color: var(--ikincil);
}

.sekme:focus-visible {
  outline-offset: -4px;
}

.sekme-adi {
  position: relative;
  max-width: 100%;
  padding-block: 0.3125rem;
  overflow: hidden;
  font-size: 0.9375rem;
  font-weight: 560;
  line-height: 1.25rem;
  text-align: center;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.etkin {
  color: var(--murekkep);
}

.etkin .sekme-adi {
  font-weight: 740;
}

.etkin .sekme-adi::after {
  position: absolute;
  inset: auto 0 0;
  width: 1.75rem;
  height: 0.25rem;
  margin-inline: auto;
  background: var(--vurgu);
  content: "";
}

.sekme:not(:disabled):active {
  transform: scale(0.95);
  opacity: 1;
}
</style>

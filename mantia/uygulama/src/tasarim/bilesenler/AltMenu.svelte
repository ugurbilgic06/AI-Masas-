<script lang="ts">
  // Alt menü: masanın kenarındaki beş eşya (fincan, o günün Ay'ı, usturlap, defter, rehberin madalyonu). Seçilen eşya kalkar.
  // Etkin sekmeye yeniden dokununca sayfa başa kayar.
  import { t } from "../../dil/dil";
  import { SEKMELER, basaKaydir, git, kayit, ui, type Sekme } from "../../cekirdek/uygulama.svelte";
  import { rehberBul } from "../../okuma/rehberler";
  import { ayDurumu } from "../../gok/gunluk";
  import AyEvresi from "./AyEvresi.svelte";
  import Nesne from "./Nesne.svelte";
  import RehberYuzu from "./RehberYuzu.svelte";

  let { aktif }: { aktif: Sekme } = $props();

  const rehber = $derived(rehberBul(kayit.ayar.rehber));
  const ay = $derived(ayDurumu(new Date(ui.an)));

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
        <span class={["esya", sekme]} aria-hidden="true">
          {#if sekme === "bugun"}<AyEvresi aci={ay.aci} aydinlik={ay.aydinlik} boyut={27} />
          {:else if sekme === "sen"}<RehberYuzu {rehber} boyut={28} />
          {:else}<Nesne tur={sekme === "oku" ? "kahve" : sekme} kucuk />{/if}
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
  background: var(--menu-zemin);
  box-shadow: var(--menu-golge);
}

.menu-icerik {
  display: grid;
  /* Uzun ad yazısını küçültmez, sütununu genişletir. */
  grid-template-columns: repeat(5, minmax(min-content, 1fr));
  width: 100%;
  max-width: 37.5rem;
  height: 100%;
  margin-inline: auto;
  padding-inline: 0.25rem;
}

.sekme {
  position: relative;
  display: grid;
  grid-template-rows: 2.375rem auto;
  align-content: center;
  place-items: center;
  min-width: 44px;
  padding: 0.25rem 0.125rem;
  color: var(--murekkep);
}

.sekme:focus-visible {
  outline-offset: -4px;
}

.esya {
  display: grid;
  place-items: center;
  width: 2.625rem;
  filter: var(--esya-isik);
  transition: transform 320ms var(--egri);
}

.oku.esya {
  width: 3rem;
}

.etkin .esya {
  transform: translateY(-4px) scale(1.2);
}

.sekme-adi {
  position: relative;
  padding-block: 0.125rem 0.375rem;
  font-size: 0.8125rem;
  font-weight: 600;
  line-height: 1.125rem;
  text-align: center;
  white-space: nowrap;
}

.etkin .sekme-adi {
  font-weight: 740;
}

.etkin .sekme-adi::after {
  position: absolute;
  inset: auto 0 0;
  width: 1.125rem;
  height: 0.1875rem;
  border-radius: 99px;
  margin-inline: auto;
  background: var(--vurgu);
  content: "";
}

/* Dar telefon: beş uzun ad (Litvanca, Japonca) yazı küçülmeden yan yana sığar. */
@media (max-width: 340px) {
  .menu-icerik {
    padding-inline: 0.125rem;
  }

  .sekme {
    padding-inline: 1px;
  }

  .sekme-adi {
    font-stretch: 86%;
    letter-spacing: -0.045em;
  }

  :global(:root:not(:lang(ja), :lang(lt))) .sekme-adi {
    letter-spacing: -0.01em;
  }
}

.sekme:not(:disabled):active {
  transform: scale(0.95);
  opacity: 1;
}
</style>

<script lang="ts">
  // Tarif sayfasından "Menüye ekle": önümüzdeki yedi günden biri seçilir.
  import { t, yerel } from "../dil/dil";
  import Yaprak from "../tasarim/bilesenler/Yaprak.svelte";
  import Simge from "../tasarim/bilesenler/Simge.svelte";
  import { bildir, geri, ui } from "../cekirdek/uygulama.svelte";
  import { gunTarifleri, planaEkle, plandanCikar } from "../cekirdek/plan.svelte";
  import { gunAnahtari } from "../icerik/defter";
  import { EN_COK_GUNLUK } from "../icerik/plan";
  import type { Tarif } from "../icerik/tipler";

  const p = ui.tarif as Tarif;
  const simdi = new Date();
  const gunler = Array.from({ length: 7 }, (_, i) => new Date(simdi.getFullYear(), simdi.getMonth(), simdi.getDate() + i, 12));
  const gunBicim = new Intl.DateTimeFormat(yerel(), { weekday: "long" });
  const tarihBicim = new Intl.DateTimeFormat(yerel(), { day: "numeric", month: "short" });
  const buyuk = (s: string) => s.charAt(0).toLocaleUpperCase(yerel()) + s.slice(1);

  function sec(g: Date) {
    const a = gunAnahtari(g);
    const var_ = gunTarifleri(a).some((x) => x.id === p.id);
    if (var_) {
      plandanCikar(a, p.id);
      return;
    }
    planaEkle(a, p);
    ui.panel = null;
    bildir(t("{0} menüne eklendi.", p.baslik));
  }
</script>

<Yaprak baslik={t("Menüye ekle")} kapat={geri}>
  <p class="aciklama">{t("{0} hangi akşam pişsin?", p.baslik)}</p>
  <ul>
    {#each gunler as g, i (gunAnahtari(g))}
      {const yemekler = $derived(gunTarifleri(gunAnahtari(g)))}
      {const secili = $derived(yemekler.some((x) => x.id === p.id))}
      <li>
        <button class={["gun", { secili }]} onclick={() => sec(g)} disabled={!secili && yemekler.length >= EN_COK_GUNLUK} aria-pressed={secili}>
          <span class="dolgu">
            {i === 0 ? t("Bugün") : i === 1 ? t("Yarın") : buyuk(gunBicim.format(g))}
            <small>{tarihBicim.format(g)}{yemekler.length ? " · " + yemekler.map((x) => x.baslik).join(", ") : ""}</small>
          </span>
          <span class="isaret" aria-hidden="true"><Simge ad={secili ? "tamam" : "arti"} boyut={18} kalinlik={2.2} /></span>
        </button>
      </li>
    {/each}
  </ul>
</Yaprak>

<style>
  .aciklama {
    margin: -4px 0 8px;
    color: var(--ikincil);
  }

  ul {
    margin: 0;
    padding: 0;
    list-style: none;
  }

  li + li {
    border-top: 1px solid var(--cizgi);
  }

  .gun {
    display: flex;
    width: 100%;
    min-height: 62px;
    align-items: center;
    gap: 12px;
    padding: 10px 0;
    color: var(--murekkep);
    font-size: 16px;
    font-weight: 650;
    text-align: start;
  }

  .isaret {
    display: grid;
    width: 36px;
    height: 36px;
    flex: none;
    place-items: center;
    border: 1px solid var(--cizgi);
    border-radius: 50%;
    color: var(--vurgu-yazi);
  }

  .secili .isaret {
    border-color: var(--basari);
    background: var(--basari);
    color: var(--beyaz);
  }
</style>
